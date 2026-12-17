// @purpose: Quản lý ánh sáng IBL, sương mù chân trời GTA 6, cụm Đèn Pha Cao Áp Khu Vực Làm Việc và đồng bộ Giờ Việt Nam cho cảnh 3D
import * as THREE from 'three';
import { RGBELoader } from 'three/examples/jsm/loaders/RGBELoader.js';
import { EXRLoader } from 'three/examples/jsm/loaders/EXRLoader.js';
import { LIGHTING_PRESETS, createHorizonSkyDome, getVietnamHorizonBand, getVietnamTimeInfo, resolveAtmosphereConfig, updateHorizonSkyDome } from './HorizonSkyDome.js';
import { ensureWorkZoneLightingRig } from './GtaAtmosphericSky.js';
import { createStudioSoftboxEnvMap, drawStudioSoftboxHighlightsOnCanvas } from './StudioLightingRig.js';

export { LIGHTING_PRESETS, getVietnamTimeInfo, getVietnamHorizonBand };

const STUDIO_SKY_BAND_OVERRIDES = {
  morning: [0x1464b4, 0xcbe4f6],
  day: [0x0f5faf, 0xcfe7f8],
  golden: [0x1b3f7a, 0xd9b08c],
  dawn: [0x1e4378, 0xdfbaa0],
  dusk: [0x102040, 0x3b4d70],
  night: [0x0b162c, 0x1b2d4d]
};

export class EnvironmentManager {
  constructor(scene, renderer) {
    this.scene = scene;
    this.renderer = renderer;
    this.rgbeLoader = new RGBELoader();
    this.exrLoader = new EXRLoader();
    this.pmremGenerator = new THREE.PMREMGenerator(renderer);
    this.pmremGenerator.compileEquirectangularShader();
    this.currentPresetId = 'industrial_daylight';
    this.currentHDREnvMap = null;
    this._proceduralEnvCache = new Map();
    this.sunLight = null;
    this.fillLight = null;
    this.ambientLight = null;
    this.workZoneLightIntensity = 0.35;
    this.skyDome = null;
    this._baseFogColor = new THREE.Color(0xcfe7f8);
    this._baseFogNear = 76;
    this._baseFogFar = 225;
    this.initLights();
    this.ensureSkyDome();
    this.applyPreset('industrial_daylight');
    this.startRealtimeClock();
  }

  ensureSkyDome() {
    if (!this.skyDome) this.skyDome = createHorizonSkyDome(this.scene);
    return this.skyDome;
  }

  updateSkyDome(opts) {
    updateHorizonSkyDome(this.ensureSkyDome(), this.scene, this.sunLight, opts);
  }

  startRealtimeClock() {
    if (this._realtimeTimer) clearInterval(this._realtimeTimer);
    this._realtimeTimer = setInterval(() => {
      if (typeof window !== 'undefined' && window.state?.demoActive) return;
      const preset = LIGHTING_PRESETS[this.currentPresetId];
      if (preset && preset.solidBackground !== undefined) {
        const prevBand = this._vietnamHorizonBand;
        const newBand = this.applyVietnamHorizonAtmosphere(preset);
        if (prevBand && prevBand !== newBand && !this.currentHDREnvMap) this.generateProceduralSkyHDR(preset);
      }
    }, 30000);
  }

  initLights() {
    this.sunLight = new THREE.DirectionalLight(0xfffdf5, 2.75);
    this.sunLight.position.set(22, 36, -16);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(2048, 2048);
    this.sunLight.shadow.camera.near = 1.5;
    this.sunLight.shadow.camera.far = 150.0;
    this.sunLight.shadow.camera.left = -26;
    this.sunLight.shadow.camera.right = 26;
    this.sunLight.shadow.camera.top = 26;
    this.sunLight.shadow.camera.bottom = -26;
    this.sunLight.shadow.bias = -0.00025;
    this.sunLight.shadow.normalBias = 0.024;
    this.sunLight.shadow.radius = 2.4;
    this.scene.add(this.sunLight, this.sunLight.target);

    this.fillLight = new THREE.DirectionalLight(0x90c6f8, 0.68);
    this.fillLight.position.set(-22, 20, 18);
    this.ambientLight = new THREE.AmbientLight(0xfcfdff, 0.46);
    this.scene.add(this.fillLight, this.ambientLight);
  }

  updateShadowFrustum(focusPoint) {
    if (!this.sunLight || !focusPoint) return;
    if (this.sunLight.target.position.distanceToSquared(focusPoint) > 0.09) {
      this.sunLight.target.position.copy(focusPoint);
      this.sunLight.target.updateMatrixWorld();
    }
  }

  applyMatchedHorizonFog(bgColor, near = 240, far = 1020, opts) {
    const fogColor = (bgColor && bgColor.isColor) ? bgColor.clone() : new THREE.Color(bgColor != null ? bgColor : 0xcfe7f8);
    this._baseFogColor.copy(fogColor);
    this._baseFogNear = near;
    this._baseFogFar = far;
    if (!(opts && opts.setBackground === false)) this.scene.background = fogColor.clone();
    if (this.scene.fog && this.scene.fog.isFog) {
      this.scene.fog.color.copy(fogColor);
      this.scene.fog.near = near;
      this.scene.fog.far = far;
    } else {
      this.scene.fog = new THREE.Fog(fogColor.getHex(), near, far);
    }
    if (this.skyDome?.material?.uniforms?.uHorizonColor) this.skyDome.material.uniforms.uHorizonColor.value.copy(fogColor);
    return this.scene.fog;
  }

  syncFrameAtmosphere(dt = 0.016) {
    if (this.scene?.fog?.isFog && this._baseFogColor) {
      this.scene.fog.color.copy(this._baseFogColor);
      this.scene.fog.near = this._baseFogNear;
      this.scene.fog.far = this._baseFogFar;
    }
    const u = this.skyDome?.material?.uniforms;
    if (u) {
      if (this._baseFogColor) u.uHorizonColor.value.copy(this._baseFogColor);
      if (u.uTime) u.uTime.value += Math.min(0.1, Math.max(0, dt));
    }
  }

  applyVietnamHorizonAtmosphere(basePreset, customDate = null) {
    const preset = basePreset || LIGHTING_PRESETS[this.currentPresetId] || LIGHTING_PRESETS.industrial_daylight;
    const timeInfo = getVietnamTimeInfo(customDate || new Date());
    const cfg = resolveAtmosphereConfig(preset, timeInfo);
    const applyLight = (light, spec) => {
      if (!light || !spec) return;
      light.color.setHex(spec[0]);
      light.intensity = spec[1];
      if (spec[2]) light.position.set(...spec[2]);
    };
    applyLight(this.sunLight, cfg.sun);
    applyLight(this.fillLight, cfg.fill);
    applyLight(this.ambientLight, cfg.amb);
    if (this.renderer) this.renderer.toneMappingExposure = cfg.exposure;

    const wz = ensureWorkZoneLightingRig(THREE, this.scene, { workZoneLightIntensity: cfg.workZoneLightIntensity });
    this.workZoneLightIntensity = wz.workZoneLightIntensity;

    const fogColor = new THREE.Color(cfg.fog);
    this.applyMatchedHorizonFog(fogColor, cfg.near, cfg.far);
    this.updateSkyDome({
      horizonColor: fogColor, midSkyColor: cfg.mid, skyColor: cfg.sky,
      cloudLightColor: cfg.cloudLight, cloudShadeColor: cfg.cloudShade,
      sunGlow: cfg.glow, horizonHaze: cfg.haze, cloudOpacity: cfg.cloudOpacity ?? 0.68, visible: true
    });
    this._vietnamHorizonBand = preset.id === 'dark_studio' ? 'studio' : (preset.id === 'print_plan' ? 'day' : timeInfo.band);
    return this._vietnamHorizonBand;
  }

  applyPreset(presetKey) {
    const preset = LIGHTING_PRESETS[presetKey] || LIGHTING_PRESETS.overcast;
    this.currentPresetId = preset.id;
    this.sunLight.color.setHex(preset.sunColor);
    this.sunLight.intensity = preset.sunIntensity;
    this.sunLight.position.set(...preset.sunPosition);
    this.fillLight.color.setHex(preset.fillColor);
    this.fillLight.intensity = preset.fillIntensity;
    this.renderer.toneMappingExposure = preset.exposure;
    this.scene.environmentIntensity = preset.envIntensity;

    if (!this.currentHDREnvMap) {
      const isStudio = preset.id === 'dark_studio' || preset.id === 'print_plan';
      const softboxTex = isStudio ? createStudioSoftboxEnvMap(THREE, this.renderer, this.pmremGenerator, preset.id === 'print_plan' ? 'light' : 'dark') : null;
      if (softboxTex) this.scene.environment = softboxTex;
      else this.generateProceduralSkyHDR(preset);
    } else if (preset.solidBackground === undefined) {
      if (this.skyDome) this.skyDome.visible = false;
      this.scene.background = this.currentHDREnvMap;
      this.scene.backgroundBlurriness = preset.backgroundBlur || 0.0;
    }
    this.applyVietnamHorizonAtmosphere(preset);
    if (this.renderer?.shadowMap) this.renderer.shadowMap.needsUpdate = true;
    if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
      const isDark = preset.id === 'dark_studio' || preset.id === 'night';
      window.dispatchEvent(new CustomEvent('safelift:env-preset-changed', {
        detail: { presetId: preset.id, isDark }
      }));
    }
  }

  isDarkBackground() {
    return this.currentPresetId === 'dark_studio' || this.currentPresetId === 'night';
  }

  async loadHDREnvironment(source, options = {}) {
    const isBlobUrl = source instanceof Blob || source instanceof File;
    const url = isBlobUrl ? URL.createObjectURL(source) : source;
    const fileName = typeof source === 'string' ? source : source.name || 'custom.hdr';
    const ext = fileName.split('?')[0].split('.').pop().toLowerCase();
    try {
      const texture = await (ext === 'exr' ? this.exrLoader : this.rgbeLoader).loadAsync(url);
      const envMap = this.pmremGenerator.fromEquirectangular(texture).texture;
      texture.dispose();
      if (isBlobUrl) URL.revokeObjectURL(url);
      this.currentHDREnvMap = envMap;
      this.scene.environment = envMap;
      const preset = LIGHTING_PRESETS[this.currentPresetId];
      if (preset && preset.solidBackground !== undefined) this.applyVietnamHorizonAtmosphere(preset);
      else {
        if (this.skyDome) this.skyDome.visible = false;
        this.scene.background = envMap;
        this.scene.backgroundBlurriness = options.blurriness || (preset && preset.backgroundBlur) || 0.0;
        if (preset) this.applyMatchedHorizonFog(preset.horizonColor || 0xe4e2d8, preset.fogNear ?? 240, preset.fogFar ?? 1020, { setBackground: false });
      }
      return envMap;
    } catch (err) {
      if (isBlobUrl) URL.revokeObjectURL(url);
      console.warn(`[EnvironmentManager] Failed to load external HDR "${fileName}":`, err.message);
      this.generateProceduralSkyHDR(LIGHTING_PRESETS[this.currentPresetId]);
      throw err;
    }
  }

  generateProceduralSkyHDR(preset) {
    const { band } = getVietnamTimeInfo();
    const cacheKey = `${preset.id}_${band}`;
    let envMap = this._proceduralEnvCache?.get(cacheKey) || null;
    if (!envMap) {
      const cvs = document.createElement('canvas');
      cvs.width = 512; cvs.height = 256;
      const ctx = cvs.getContext('2d');
      const skyGrad = ctx.createLinearGradient(0, 0, 0, cvs.height);
      const hexToStr = (h) => '#' + new THREE.Color(h).getHexString();

      let skyTop = preset.skyColor;
      let skyHorizon = preset.horizonColor;
      if (preset.id === 'liebherr_studio' && STUDIO_SKY_BAND_OVERRIDES[band]) {
        [skyTop, skyHorizon] = STUDIO_SKY_BAND_OVERRIDES[band];
      }
      skyGrad.addColorStop(0.0, hexToStr(skyTop));
      skyGrad.addColorStop(0.48, hexToStr(skyHorizon));
      skyGrad.addColorStop(0.50, '#334155');
      skyGrad.addColorStop(0.52, '#1e293b');
      skyGrad.addColorStop(1.0, '#0f172a');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, cvs.width, cvs.height);

      const sunPos = this.sunLight ? this.sunLight.position.toArray() : preset.sunPosition;
      const sunX = (sunPos[0] / 50 + 0.5) * cvs.width;
      const sunY = (1.0 - (sunPos[1] / 60)) * (cvs.height * 0.5);
      const sunColor = this.sunLight ? this.sunLight.color.getHex() : preset.sunColor;
      const sunGlow = ctx.createRadialGradient(sunX, sunY, 2, sunX, sunY, 90);
      sunGlow.addColorStop(0.0, 'rgba(255, 255, 255, 1.0)');
      sunGlow.addColorStop(0.10, hexToStr(sunColor));
      sunGlow.addColorStop(0.36, 'rgba(254, 224, 190, 0.35)');
      sunGlow.addColorStop(1.0, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = sunGlow;
      ctx.fillRect(0, 0, cvs.width, cvs.height);
      drawStudioSoftboxHighlightsOnCanvas(ctx, cvs.width, cvs.height, 0.22);

      const canvasTexture = new THREE.CanvasTexture(cvs);
      canvasTexture.mapping = THREE.EquirectangularReflectionMapping;
      canvasTexture.colorSpace = THREE.SRGBColorSpace;
      envMap = this.pmremGenerator.fromEquirectangular(canvasTexture).texture;
      canvasTexture.dispose();
      this._proceduralEnvCache?.set(cacheKey, envMap);
    }
    this._proceduralEnvMap = envMap;

    this.scene.environment = envMap;
    if (preset.solidBackground !== undefined) this.applyVietnamHorizonAtmosphere(preset);
    else {
      this.scene.background = envMap;
      this.scene.backgroundBlurriness = preset.backgroundBlur || 0.0;
      this.applyMatchedHorizonFog(preset.horizonColor || 0xe4e2d8, preset.fogNear ?? 85, preset.fogFar ?? 230, { setBackground: false });
    }
    return envMap;
  }
}
