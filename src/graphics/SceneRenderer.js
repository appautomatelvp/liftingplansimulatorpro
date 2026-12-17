// @purpose: Bộ dựng cảnh 3D & EffectComposer HDR (GTAOPass, Selective UnrealBloomPass >= 0.92, SMAAPass, Tight-Focus Shadow 2048 & bộ khóa độ nét >= 40 FPS)
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { SSAOPass } from 'three/examples/jsm/postprocessing/SSAOPass.js';
import { SMAAPass } from 'three/examples/jsm/postprocessing/SMAAPass.js';
import { EnvironmentManager } from './EnvironmentManager.js';
import { PBRMaterialFactory } from './PBRMaterialFactory.js';
import { applyToneSettingsToCanvas, loadSavedToneSettings } from './GraphicsToneHelper.js';
import { createAdaptiveDprController } from './StudioLightingRig.js';
import { createAdaptivePerfGovernor, disposeObject3D } from './PerformanceOptimizer.js';
import { createShadowFreezeController, detectGpuHardwareProfile } from './ShadowFreezeAndGpuProfile.js';
import { syncCameraProjectionSize } from './OrthoCameraBridge.js';
import {
    collectInvisibleGizmoMaskTargets,
    createAaaFrameBudgetAndSharpnessGovernor,
    resolveAaa40FpsBootProfile,
    resolveSharpnessLockedDpr
} from './AaaFrameBudgetAndSharpnessGovernor.js';
import { configureIndustrialGtaoPass } from './TightFocusShadowAndGtaoRig.js';
import { resolveNative1080pPixelBudgetDpr, createNative1080p58FpsPacer } from './Native1080p60FpsBudgetHelper.js';
import { isTransportRigLoadInFlight } from './TransportRigLoader.js';

export { disposeObject3D };

export const QUALITY_TIERS = {
    ultra: {
        id: 'ultra', name: 'Ultra (AAA Photoreal)', shadowMapSize: 4096, shadowType: 'soft',
        aoEnabled: true, aoType: 'gtao', bloomEnabled: true, smaaEnabled: true, msaaSamples: 2, maxDPR: 1.5
    },
    // v9.2 Default AAA >= 40 FPS tier — GTAO + 2048 Tight-Focus Sun Shadows + Selective Bloom + DPR >= 1.0 on iGPU & dGPU
    high: {
        id: 'high', name: 'High (1080p AAA / >= 40 FPS)', shadowMapSize: 4096, shadowType: 'soft',
        aoEnabled: true, aoType: 'gtao', bloomEnabled: true, smaaEnabled: true,
        antialias: true, msaaSamples: 0, maxDPR: 1.5, bypassComposer: false
    },
    studio: {
        id: 'studio', name: 'CAD / Industrial Studio (Sắc Nét)', shadowMapSize: 2048, shadowType: 'pcf',
        aoEnabled: false, bloomEnabled: false, smaaEnabled: false,
        antialias: true, msaaSamples: 4, maxDPR: 2.0, bypassComposer: true
    },
    performance: {
        id: 'performance', name: 'Performance (Tiết Kiệm Pin / 60 FPS)', shadowMapSize: 1024, shadowType: 'basic',
        aoEnabled: false, bloomEnabled: false, smaaEnabled: false,
        antialias: true, msaaSamples: 0, maxDPR: 1.0, bypassComposer: true
    }
};

export class SceneRenderer {
    /**
     * @param {HTMLElement} container DOM element to append canvas to
     * @param {THREE.Scene} scene
     * @param {THREE.PerspectiveCamera} camera
     * @param {Object} [options]
     */
    constructor(container, scene, camera, options = {}) {
        this.container = container;
        this.scene = scene;
        this.camera = camera;
        this.options = options;

        this.currentQuality = options.quality || 'high';

        // 1. Initialize WebGLRenderer
        this.initRenderer();

        // 2. Initialize PBR Engine & Environment Manager
        this.pbrFactory = new PBRMaterialFactory(this.renderer);
        this.envManager = new EnvironmentManager(this.scene, this.renderer);
        if (this.envManager.sunLight) {
            const q0 = QUALITY_TIERS[this.currentQuality] || QUALITY_TIERS.high;
            this.envManager.sunLight.userData.isSoftwareShadow = Boolean(this.gpuProfile?.isSoftware);
            const cappedShadow = this.gpuProfile?.isSoftware ? 512 : (this.currentQuality === 'ultra' ? q0.shadowMapSize : 2048);
            this.envManager.sunLight.shadow.mapSize.set(cappedShadow, cappedShadow);
        }
        this.perfGovernor = createAdaptivePerfGovernor({ renderer: this.renderer, envManager: this.envManager, targetFps: 38, recoverFps: 46 });
        this.shadowFreeze = createShadowFreezeController({ renderer: this.renderer, envManager: this.envManager, isIntegrated: Boolean(this.gpuProfile?.isIntegrated) });
        this.aaaGovernor = createAaaFrameBudgetAndSharpnessGovernor({
            renderer: this.renderer, scene: this.scene, gpuProfile: this.gpuProfile,
            getAoPass: () => this.aoPass,
            getViewportSize: () => ({ width: this.container.clientWidth || window.innerWidth, height: this.container.clientHeight || window.innerHeight }),
            getDevicePixelRatio: () => resolveNative1080pPixelBudgetDpr({ width: this.container.clientWidth || window.innerWidth, height: this.container.clientHeight || window.innerHeight, requestedDpr: window.devicePixelRatio || 1, isSoftware: Boolean(this.gpuProfile?.isSoftware) })
        });
        this._gizmoSig = '';
        this._gizmoNodes = [];

        // 3. Initialize Post-Processing EffectComposer
        this.composer = null;
        this.renderPass = null;
        this.aoPass = null;
        this.bloomPass = null;
        this.outputPass = null;
        this.smaaPass = null;
        this.fps58Pacer = createNative1080p58FpsPacer();
        this.initComposer();
    }

    /**
     * Configures the main WebGLRenderer with modern color spaces and tone mapping.
     */
    initRenderer() {
        const quality = QUALITY_TIERS[this.currentQuality] || QUALITY_TIERS.high;

        this.renderer = new THREE.WebGLRenderer({
            // Native MSAA keeps cables/edges smooth (no răng cưa). Cheap at DPR≤1 / 1080p.
            antialias: quality.antialias !== false,
            powerPreference: 'high-performance',
            stencil: false,
            depth: true,
            logarithmicDepthBuffer: false
        });

        const width = this.container.clientWidth || window.innerWidth;
        const height = this.container.clientHeight || window.innerHeight;
        const isTabletTouch = typeof window !== 'undefined' && (
            window.matchMedia?.('(pointer: coarse)')?.matches
            || ((navigator?.maxTouchPoints || 0) > 0 && window.innerWidth <= 1366)
        );
        this._isTabletTouch = isTabletTouch;
        this.gpuProfile = detectGpuHardwareProfile(this.renderer);
        if (this.gpuProfile.isSoftware && typeof document !== 'undefined') document.body?.classList?.add('software-webgl');
        const isSw = Boolean(this.gpuProfile.isSoftware);
        const lockedDpr = resolveNative1080pPixelBudgetDpr({ width, height, requestedDpr: resolveSharpnessLockedDpr({ devicePixelRatio: window.devicePixelRatio || 1, isSoftware: isSw, minDpr: 1.0, maxDpr: Math.min(1.5, quality.maxDPR || 1.5) }), isSoftware: isSw });
        this.dprController = createAdaptiveDprController({
            minDpr: isSw ? 0.5 : 1.0, maxDpr: isSw ? 0.5 : Math.min(1.5, quality.maxDPR || 1.5),
            devicePixelRatio: window.devicePixelRatio || 1, isTablet: isTabletTouch, targetFps: 38, recoverFps: 46, windowFrames: 90
        });
        this.renderer.setSize(width, height);
        this.renderer.setPixelRatio(lockedDpr);

        // Color Management & Tone Mapping (Three.js r152+)
        this.renderer.outputColorSpace = THREE.SRGBColorSpace;
        this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
        this.renderer.toneMappingExposure = 1.18;

        // Shadow Map Setup — soft shadows only on Ultra; high/1080p uses cheaper PCF
        this.renderer.shadowMap.enabled = true;
        this.applyShadowType(quality.shadowType || 'pcf');

        this.container.appendChild(this.renderer.domElement);
        this.toneSettings = applyToneSettingsToCanvas(this.renderer.domElement, loadSavedToneSettings());
    }

    applyShadowType(shadowType) {
        if (shadowType === 'soft') this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        else if (shadowType === 'basic') this.renderer.shadowMap.type = THREE.BasicShadowMap;
        else this.renderer.shadowMap.type = THREE.PCFShadowMap;
        this.renderer.shadowMap.needsUpdate = true;
        this.shadowFreeze?.invalidate?.(4);
    }

    /**
     * Sets up the 16-bit Linear Half-Float Post-Processing Pipeline.
     */
    initComposer() {
        const width = this.container.clientWidth || window.innerWidth;
        const height = this.container.clientHeight || window.innerHeight;
        const quality = QUALITY_TIERS[this.currentQuality] || QUALITY_TIERS.high;

        const bootAaa = resolveAaa40FpsBootProfile(this.gpuProfile, typeof window !== 'undefined' ? (window.devicePixelRatio || 1) : 1);
        if (quality.bypassComposer || bootAaa.isSoftware) {
            this.composer = null;
            this.aoPass = null;
            this.bloomPass = null;
            return;
        }

        const pr = this.renderer.getPixelRatio();
        const rtW = Math.max(1, Math.round(width * pr));
        const rtH = Math.max(1, Math.round(height * pr));
        const renderTarget = new THREE.WebGLRenderTarget(rtW, rtH, {
            type: THREE.HalfFloatType, format: THREE.RGBAFormat, colorSpace: THREE.LinearSRGBColorSpace,
            samples: quality.msaaSamples || bootAaa.msaaSamples || 0, depthBuffer: true
        });
        this.composer = new EffectComposer(this.renderer, renderTarget);
        this.composer.setPixelRatio(pr);
        this.composer.setSize(width, height);
        this.renderPass = new RenderPass(this.scene, this.camera);
        this.composer.addPass(this.renderPass);

        if (quality.aoEnabled) {
            const aoScale = bootAaa.isIntegrated ? Math.min(0.50, this.aaaGovernor?.getState?.().aoScale || bootAaa.aoBaseScale) : (this.aaaGovernor?.getState?.().aoScale || bootAaa.aoBaseScale);
            try {
                this.aoPass = new GTAOPass(this.scene, this.camera, width, height);
            } catch (err) {
                console.warn('[SceneRenderer] GTAOPass fallback to SSAOPass:', err);
                this.aoPass = new SSAOPass(this.scene, this.camera, width, height);
            }
            this.composer.addPass(this.aoPass);
            configureIndustrialGtaoPass(this.aoPass, { THREE, width, height, aoScale, temporalHalfRate: Boolean(bootAaa.isIntegrated) });
        }

        if (quality.bloomEnabled) {
            this.bloomPass = new UnrealBloomPass(
                new THREE.Vector2(Math.max(128, Math.round(rtW * 0.5)), Math.max(128, Math.round(rtH * 0.5))),
                bootAaa.bloomStrength,
                bootAaa.bloomRadius,
                bootAaa.bloomThreshold
            );
            this.composer.addPass(this.bloomPass);
        }

        // Pass 4: OutputPass (Final ACES Filmic Tone Mapping + sRGB transfer)
        this.outputPass = new OutputPass();
        this.composer.addPass(this.outputPass);

        // Pass 5: SMAAPass runs at physical device pixels after OutputPass on both iGPU and dGPU
        if (quality.smaaEnabled && bootAaa.smaaEnabled) {
            this.smaaPass = new SMAAPass(rtW, rtH);
            this.composer.addPass(this.smaaPass);
        } else {
            this.smaaPass = null;
        }
    }

    /**
     * Executes the rendering loop for each frame.
     * Automatically handles gizmo layer isolation to avoid ambient occlusion artifacts.
     */
    render(dt = 0.016, { force = false, state = null, phy = null } = {}) {
        if (!force && typeof document !== 'undefined' && (document.body?.classList?.contains('saas-locked') || document.getElementById('saas-workspace-backdrop'))) {
            return;
        }
        if (this.envManager && typeof this.envManager.syncFrameAtmosphere === 'function') {
            this.envManager.syncFrameAtmosphere(dt);
        }
        if (this.dprController && !force) {
            this.aaaGovernor?.sampleFrame(dt);
            if (dt > 0.001 && typeof window !== 'undefined' && window.SafeLiftGraphics?.reportFrameFps) {
                const gRes = window.SafeLiftGraphics.reportFrameFps(1 / dt, dt);
                if (gRes?.downgraded && gRes.tier !== this.currentQuality) this.setQuality(gRes.tier);
            }
        }
        const quality = QUALITY_TIERS[this.currentQuality] || QUALITY_TIERS.high;
        const midFleetLoad = !force && !state?.demoActive && isTransportRigLoadInFlight();
        if (this.shadowFreeze) {
            if (force) {
                this.shadowFreeze.invalidate(1);
                if (this.aoPass) { this.aoPass._forceFullBake = true; if (quality.aoEnabled) this.aoPass.enabled = true; }
            }
            const pace = this.fps58Pacer ? this.fps58Pacer.sampleFrame(dt) : null;
            if (!force && this.aoPass && !state?.demoActive) {
                if (pace?.ecoBypassAo || midFleetLoad) this.aoPass.enabled = false;
                else if (pace && !pace.pacingActive && quality.aoEnabled) this.aoPass.enabled = true;
            }
            this._ecoBypassComposer = false;
            this.shadowFreeze.onBeforeRender(state && phy ? { state, phy, shadowStride: pace?.shadowStride } : null);
        }
        const useComposer = Boolean(this.composer && !quality.bypassComposer);
        const needGizmoMask = Boolean(useComposer && quality.aoEnabled && (!this.aoPass || this.aoPass.enabled !== false));

        if (needGizmoMask) this.isolateNonPhysicalGizmos(true);

        if (useComposer) {
            this.composer.render(dt);
        } else {
            this.renderer.render(this.scene, this.camera);
        }

        if (needGizmoMask) this.isolateNonPhysicalGizmos(false);
    }

    isolateNonPhysicalGizmos(maskOut) {
        if (maskOut) {
            const sig = `${this.scene?.children?.length || 0}`;
            if (this._gizmoNodes.length === 0 || (sig !== this._gizmoSig && (this._gizmoRefreshCooldown || 0) <= 0)) {
                this._gizmoSig = sig;
                this._gizmoRefreshCooldown = 30;
                this._gizmoNodes = collectInvisibleGizmoMaskTargets(this.scene);
            } else if ((this._gizmoRefreshCooldown || 0) > 0) {
                this._gizmoRefreshCooldown -= 1;
            }
        }
        for (let i = 0; i < this._gizmoNodes.length; i++) {
            const node = this._gizmoNodes[i];
            if (maskOut) { node.userData._prevVisible = node.visible; node.visible = false; }
            else if (node.userData._prevVisible !== undefined) node.visible = node.userData._prevVisible;
        }
    }

    requestWakeRender(frames = 2) {
        this.shadowFreeze?.invalidate?.(frames);
        this._gizmoSig = '';
        this._gizmoRefreshCooldown = 0;
        if (this.aoPass) this.aoPass._forceFullBake = true;
        if (typeof window !== 'undefined') window.__SAFELIFT_IDLE_GOVERNOR__?.wake?.();
    }

    setCamera(nextCamera) {
        if (!nextCamera) return;
        this.camera = nextCamera;
        if (this.renderPass) this.renderPass.camera = nextCamera;
        if (this.aoPass && 'camera' in this.aoPass) this.aoPass.camera = nextCamera;
    }

    /**
     * Resizes renderer, camera, composer, and all post-processing passes.
     */
    setSize(width, height) {
        syncCameraProjectionSize(this.camera, width, height);

        this.renderer.setSize(width, height);

        if (this.composer) {
            this.composer.setSize(width, height);
            this.aaaGovernor?.resizeAoBuffer?.();
            const pr = this.renderer.getPixelRatio();
            if (this.smaaPass) this.smaaPass.setSize(width * pr, height * pr);
        }
    }

    /**
     * Changes graphics quality preset dynamically without page refresh.
     */
    setQuality(qualityKey) {
        if (!QUALITY_TIERS[qualityKey]) return;
        this.currentQuality = qualityKey;
        const q = QUALITY_TIERS[qualityKey];

        const isSw = Boolean(this.gpuProfile?.isSoftware);
        const capDpr = isSw ? 0.5 : Math.min(1.5, q.maxDPR || 1.5);
        const nextDpr = resolveNative1080pPixelBudgetDpr({ width: this.container.clientWidth || window.innerWidth, height: this.container.clientHeight || window.innerHeight, requestedDpr: resolveSharpnessLockedDpr({ devicePixelRatio: window.devicePixelRatio || 1, isSoftware: isSw, minDpr: 1.0, maxDpr: capDpr }), isSoftware: isSw });
        this.dprController?.setBounds({ minDpr: isSw ? 0.5 : 1.0, maxDpr: capDpr, devicePixelRatio: window.devicePixelRatio || 1, isTablet: this._isTabletTouch });
        this.renderer.setPixelRatio(nextDpr);
        this.applyShadowType(q.shadowType || 'pcf');
        if (this.envManager && this.envManager.sunLight) {
            const capSh = isSw ? 512 : (qualityKey === 'ultra' ? q.shadowMapSize : (qualityKey === 'performance' ? 1024 : 2048));
            this.envManager.sunLight.shadow.mapSize.set(capSh, capSh);
            if (this.envManager.sunLight.shadow.map) {
                this.envManager.sunLight.shadow.map.dispose();
                this.envManager.sunLight.shadow.map = null;
            }
        }
        this.shadowFreeze?.invalidate?.(4);

        // Rebuild composer pipeline with new passes
        this.initComposer();
        if (typeof window !== 'undefined') window.SafeLiftGraphics?.setQualityTier?.(qualityKey, { fromRenderer: true });
        console.info(`[SceneRenderer] Graphics Quality Tier set to: ${q.name}`);
    }

    /**
     * Applies game-style viewport Brightness & Contrast to the WebGL canvas.
     */
    setToneSettings(settings) {
        this.toneSettings = applyToneSettingsToCanvas(this.renderer?.domElement, settings);
        return this.toneSettings;
    }

    getToneSettings() {
        return { ...(this.toneSettings || { brightness: 1.0, contrast: 1.0 }) };
    }

    /**
     * Captures high-resolution clean screenshot for 3D Lift Plan reference report.
     */
    captureScreenshot(width = 1920, height = 1080) {
        const dom = this.renderer?.domElement;
        if (!dom) return null;
        const rect = typeof dom.getBoundingClientRect === 'function' ? dom.getBoundingClientRect() : null;
        const curW = Math.max(1, Math.round(rect?.width || dom.clientWidth || width));
        const curH = Math.max(1, Math.round(rect?.height || dom.clientHeight || height));
        const prevDpr = typeof this.renderer.getPixelRatio === 'function' ? this.renderer.getPixelRatio() : 1;

        try {
            if (typeof this.renderer.setPixelRatio === 'function') this.renderer.setPixelRatio(1);
            this.setSize(width, height);
            this.render(0.016, { force: true });
            return dom.toDataURL('image/jpeg', 0.92);
        } finally {
            if (typeof this.renderer.setPixelRatio === 'function') this.renderer.setPixelRatio(prevDpr);
            this.setSize(curW, curH);
            this.render(0.016, { force: true });
        }
    }
}
