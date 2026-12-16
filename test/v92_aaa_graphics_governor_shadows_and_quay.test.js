// @purpose: Kiểm toán định lượng Chặng 4 SafeLift3D v9.2 (Governor >= 40 FPS khóa DPR >= 1.0 + Anisotropy 16x + trễ 38 FPS/2.5s chỉ hạ AO 0.5x, bóng Mặt trời 2048 Texel-Snapping, GTAO gầm xe, bãi cảng bê tông PBR + mưa ướt, lưới 3D <= 0.10 & sương > 80m)
import * as THREE from 'three';
import { describe, it, expect, vi } from 'vitest';
import {
  resolveSharpnessLockedDpr,
  resolveAaa40FpsBootProfile,
  enforceSceneTextureAnisotropy,
  collectInvisibleGizmoMaskTargets,
  createAaaFrameBudgetAndSharpnessGovernor
} from '../src/graphics/AaaFrameBudgetAndSharpnessGovernor.js';
import {
  computeTightFocusActiveBounds,
  snapSunShadowFrustumToTexels,
  configureIndustrialGtaoPass
} from '../src/graphics/TightFocusShadowAndGtaoRig.js';
import {
  PORT_FOG_MIN_NEAR_M,
  SELECTIVE_BLOOM_MIN_THRESHOLD,
  createPortQuayPbrMaterial,
  syncPortQuayRainWetness,
  resolveTechGrid3DOpacity
} from '../src/graphics/PortQuayPbrGroundBuilder.js';
import { createTechGridFloor } from '../src/graphics/TechGridFloor.js';
import { resolveGtaVietnamAtmosphere, GTA_SKY_FRAGMENT_SHADER } from '../src/graphics/GtaAtmosphericSky.js';
import { getOrCreateSkyCloudNoiseTexture, getSmoothWindCloudTexture } from '../src/graphics/SmoothSkyCloudGenerator.js';
import { prewarmSpawnedSubtree, notifyAssetSwapTransition, consumeAssetSwapFrameBudget, resetAssetSwapTransitionForTest } from '../src/graphics/AssetSpawnPrewarmAndSpikeGuard.js';
import { buildPortQuayConcreteMaps as buildCachedQuayMaps } from '../src/graphics/PortQuayPbrGroundBuilder.js';

describe('SafeLift3D v9.2 Stage 4 — AAA >= 40 FPS Sharpness Governor, Texel-Snapped 2048 Shadows, GTAO & PBR Port Quay', () => {
  it('1. Unblocks iGPU AAA stack, hard-locks DPR in [1.0, 1.5], enforces 16x Anisotropy & scales ONLY internal AO below 38 FPS after 2.5s', () => {
    const arcBoot = resolveAaa40FpsBootProfile({ isIntegrated: true, isSoftware: false }, 1.25);
    expect(arcBoot.aoEnabled).toBe(true);
    expect(arcBoot.bloomEnabled).toBe(true);
    expect(arcBoot.bloomThreshold).toBeGreaterThanOrEqual(SELECTIVE_BLOOM_MIN_THRESHOLD);
    expect(arcBoot.shadowMapSize).toBe(2048);
    expect(arcBoot.dpr).toBe(1.25);

    // Zero-Blur Guarantee: real GPU NEVER drops DPR < 1.0 even if OS reports 0.8 or 2.25
    expect(resolveSharpnessLockedDpr({ devicePixelRatio: 0.8, isSoftware: false })).toBe(1.0);
    expect(resolveSharpnessLockedDpr({ devicePixelRatio: 2.25, isSoftware: false })).toBe(1.5);

    const scene = new THREE.Scene();
    const stencilTex = new THREE.DataTexture(new Uint8Array(16), 2, 2);
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ map: stencilTex }));
    scene.add(mesh);

    let liveDpr = 1.25;
    const fakeRenderer = {
      capabilities: { getMaxAnisotropy: () => 16 },
      getPixelRatio: () => liveDpr,
      setPixelRatio: (v) => { liveDpr = v; }
    };
    const aoResizeSpy = vi.fn();
    const fakeAoPass = { setSize: aoResizeSpy };

    const gov = createAaaFrameBudgetAndSharpnessGovernor({
      renderer: fakeRenderer,
      scene,
      gpuProfile: { isIntegrated: false, isSoftware: false },
      getAoPass: () => fakeAoPass,
      getViewportSize: () => ({ width: 1920, height: 1080 }),
      getDevicePixelRatio: () => 1.25
    });

    const aniso = enforceSceneTextureAnisotropy(scene, fakeRenderer, 16);
    expect(aniso.anisotropy).toBe(16);
    expect(stencilTex.anisotropy).toBe(16);

    // 42 FPS cruising (> 38 FPS): zero downgrade, 100% base AO scale (0.75) & DPR 1.25 intact
    for (let i = 0; i < 120; i++) gov.sampleFrame(1 / 42);
    expect(aoResizeSpy).not.toHaveBeenCalled();
    expect(gov.getState().aoScale).toBe(0.75);
    expect(liveDpr).toBe(1.25);

    // Sustained 32 FPS (< 38 FPS): no flicker at 1.5s, triggers internal AO 0.45x scale only after >= 2.5s while DPR stays 1.25!
    for (let i = 0; i < 48; i++) gov.sampleFrame(1 / 32); // 1.5s
    expect(aoResizeSpy).not.toHaveBeenCalled();
    for (let i = 0; i < 40; i++) gov.sampleFrame(1 / 32); // > 2.6s total
    expect(aoResizeSpy).toHaveBeenCalledWith(864, 486);
    expect(gov.getState().aoScale).toBe(0.45);
    expect(liveDpr).toBe(1.25);

    // Recover >= 46 FPS for >= 2.6s restores AO buffer cleanly
    for (let i = 0; i < 150; i++) gov.sampleFrame(1 / 55);
    expect(gov.getState().aoScale).toBe(0.75);
  });

  it('2. Tight-Focus 2048x2048 Sun Shadows clamp active radius to [26, 32]m, lock Texel-Snapping (0mm sub-texel jitter) & calibrate GTAO', () => {
    const scene = new THREE.Scene();
    const fleet = new THREE.Group();
    fleet.name = 'SafeLiftTransportFleetGroup';
    const rigA = new THREE.Group(); rigA.position.set(-4.5, 0, -2.0);
    const rigB = new THREE.Group(); rigB.position.set(4.5, 0, 2.5);
    fleet.add(rigA, rigB);
    scene.add(fleet);

    const bounds = computeTightFocusActiveBounds(THREE, {
      scene,
      phy: { cargoPos: { x: 0, y: 2.4, z: 0 }, hookPos: { x: 0, y: 9.5, z: 0 } },
      state: { L: 12.192, W: 2.438 }
    });
    expect(bounds.radiusM).toBeGreaterThanOrEqual(26);
    expect(bounds.radiusM).toBeLessThanOrEqual(32);

    const sun = new THREE.DirectionalLight(0xfffdf5, 2.75);
    sun.position.set(22, 36, -16);
    scene.add(sun, sun.target);

    const s1 = snapSunShadowFrustumToTexels(THREE, sun, new THREE.Vector3(1.200, 1.5, -0.800), { radiusM: 28, shadowMapSize: 2048 });
    const pos1 = sun.target.position.clone();
    // Sub-texel micro-orbit jitter (+3 mm < ~27.3 mm/texel) MUST NOT shift the shadow frustum at all!
    const s2 = snapSunShadowFrustumToTexels(THREE, sun, new THREE.Vector3(1.203, 1.5, -0.798), { radiusM: 28, shadowMapSize: 2048 });
    expect(s1.shadowMapSize).toBe(2048);
    expect(sun.target.position.distanceTo(pos1)).toBeLessThan(1e-6);
    expect(s2.worldUnitsPerTexel).toBeCloseTo(56 / 2048, 5);

    const mockGtao = {
      blendIntensity: 1.0,
      updateGtaoMaterial: vi.fn(),
      updatePdMaterial: vi.fn(),
      setSize: vi.fn()
    };
    const gtaoCfg = configureIndustrialGtaoPass(mockGtao, { width: 1920, height: 1080, aoScale: 0.6 });
    expect(mockGtao.blendIntensity).toBeCloseTo(0.58, 2);
    expect(mockGtao.updateGtaoMaterial).toHaveBeenCalled();
    expect(gtaoCfg.aoWidth).toBe(1152);
    expect(gtaoCfg.aoHeight).toBe(648);
  });

  it('3. Multi-Layer PBR Concrete Port Quay reflects wet rain puddles, dims 3D fwidth grid <= 0.10 & keeps 0..80m crystal-clear of orange fog', () => {
    const quayMat = createPortQuayPbrMaterial(THREE, { maxAnisotropy: 16, rainMmH: 0 });
    expect(quayMat.userData.isPortQuayPbr).toBe(true);
    expect(quayMat.map.anisotropy).toBe(16);
    expect(quayMat.normalMap.anisotropy).toBe(16);
    expect(quayMat.roughness).toBeCloseTo(0.90, 2);

    // Rain > 0 activates reflective wet concrete puddle sheen (roughness drops to <= 0.20, envMapIntensity rises > 1.7)
    const wet = syncPortQuayRainWetness(quayMat, 28);
    expect(wet.wetFactor).toBe(1);
    expect(quayMat.roughness).toBeLessThanOrEqual(0.20);
    expect(quayMat.envMapIntensity).toBeGreaterThan(1.7);

    // Realistic 3D fwidth grid <= 0.10, full 0.64 in Light Blueprint / 2D CAD / Ruler
    expect(resolveTechGrid3DOpacity({ themeKey: 'quay', is2dCad: false, showRuler: false })).toBeLessThanOrEqual(0.10);
    const grid = createTechGridFloor(THREE, { theme: 'quay' });
    expect(grid.material.uniforms.uOpacity.value).toBeLessThanOrEqual(0.10);
    expect(grid.syncOverlayVisibility({ is2dCad: true, showRuler: false })).toBeGreaterThan(0.60);
    expect(grid.syncOverlayVisibility({ is2dCad: false, showRuler: false })).toBeLessThanOrEqual(0.10);
    grid.dispose();

    // Fog start > 80m across all daytime/golden/night bands & zero muddy orange fog (0xd9b08c / 0xdfbaa0) on industrial_daylight
    for (const band of ['dawn', 'morning', 'day', 'golden', 'dusk', 'night']) {
      const atm = resolveGtaVietnamAtmosphere({ id: 'industrial_daylight' }, { band, t: 16.5 });
      expect(atm.near).toBeGreaterThan(80);
      expect(atm.near).toBeGreaterThanOrEqual(PORT_FOG_MIN_NEAR_M);
      expect(atm.fog).not.toBe(0xd9b08c);
      expect(atm.fog).not.toBe(0xdfbaa0);
    }
  });

  it('4. SmoothSkyCloudGenerator delivers seamless trilinear FBM clouds, zero-alpha wind borders & IGN shader dither (no float24 sin tiles)', () => {
    const cloudTex = getOrCreateSkyCloudNoiseTexture(THREE, 256);
    expect(cloudTex.wrapS).toBe(THREE.RepeatWrapping);
    expect(cloudTex.wrapT).toBe(THREE.RepeatWrapping);
    expect(cloudTex.minFilter).toBe(THREE.LinearMipmapLinearFilter);
    expect(cloudTex.magFilter).toBe(THREE.LinearFilter);
    expect(cloudTex.generateMipmaps).toBe(true);
    const { data, width: s, height: h } = cloudTex.image;
    let maxSeamDelta = 0;
    for (let y = 0; y < h; y++) {
      for (let c = 0; c < 4; c++) {
        maxSeamDelta = Math.max(maxSeamDelta, Math.abs(data[(y * s) * 4 + c] - data[(y * s + s - 1) * 4 + c]));
      }
    }
    expect(maxSeamDelta).toBeLessThanOrEqual(12);

    const windTex = getSmoothWindCloudTexture(THREE, 256);
    expect(windTex.colorSpace).toBe(THREE.SRGBColorSpace);
    expect(windTex.minFilter).toBe(THREE.LinearMipmapLinearFilter);
    const wd = windTex.image.data;
    for (let x = 0; x < 256; x++) {
      expect(wd[x * 4 + 3]).toBe(0);
      expect(wd[((255 * 256) + x) * 4 + 3]).toBe(0);
    }
    expect(GTA_SKY_FRAGMENT_SHADER).toContain('uCloudNoiseMap');
    expect(GTA_SKY_FRAGMENT_SHADER).toContain('52.9829189');
    expect(GTA_SKY_FRAGMENT_SHADER).not.toContain('43758.5453');
  });

  it('5. Enforces SMAA + >=0.52 AO on iGPU, strips sky/decals ONLY inside GTAOPass & avoids shake-induced 60Hz ghost/spike', () => {
    const igpuBoot = resolveAaa40FpsBootProfile({ isIntegrated: true, isSoftware: false }, 1.25);
    const dgpuBoot = resolveAaa40FpsBootProfile({ isIntegrated: false, isSoftware: false }, 1.25);
    expect(igpuBoot.dpr).toBe(1.25);
    expect(igpuBoot.aoBaseScale).toBeGreaterThanOrEqual(0.52);
    expect(igpuBoot.smaaEnabled).toBe(true);
    expect(dgpuBoot.smaaEnabled).toBe(true);

    const gtaoScene = new THREE.Scene();
    const skyDome = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial());
    skyDome.userData.excludeFromGtao = true;
    const tagMesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial());
    tagMesh.userData.isMaritimeTag = true;
    gtaoScene.add(skyDome, tagMesh);
    // RenderPass keeps sky & decals visible (must NOT be masked by collectInvisibleGizmoMaskTargets!)
    expect(collectInvisibleGizmoMaskTargets(gtaoScene)).toEqual([]);

    let skyVisibleInGtao = true, tagVisibleInGtao = true;
    const origRenderSpy = vi.fn(() => {
      skyVisibleInGtao = skyDome.visible;
      tagVisibleInGtao = tagMesh.visible;
    });
    const clipSpy = vi.fn();
    let pdParams = null;
    const cam = new THREE.PerspectiveCamera(45, 16 / 9, 0.1, 500);
    const mockAo = {
      blendIntensity: 1.0, camera: cam, scene: gtaoScene,
      copyMaterial: { uniforms: { tDiffuse: { value: null } }, blending: 0 },
      blendMaterial: { uniforms: { intensity: { value: 0 }, tDiffuse: { value: null } } }, pdRenderTarget: { texture: {} },
      updateGtaoMaterial: vi.fn(), updatePdMaterial: (p) => { pdParams = p; }, setSize: vi.fn(),
      setSceneClipBox: clipSpy, renderPass: vi.fn(), render: origRenderSpy
    };
    configureIndustrialGtaoPass(mockAo, { THREE, width: 1920, height: 1080, aoScale: 0.54, temporalHalfRate: true });
    expect(clipSpy).toHaveBeenCalledTimes(1);
    expect(pdParams.rings).toBe(2);
    expect(pdParams.samples).toBeGreaterThanOrEqual(8);

    for (let f = 0; f < 6; f++) {
      cam.position.set(f * 0.5, 4, 12); cam.updateMatrixWorld(true);
      mockAo.render({}, {}, { texture: {} }, 0.016, false);
    }
    expect(skyVisibleInGtao).toBe(false);
    expect(tagVisibleInGtao).toBe(false);
    expect(skyDome.visible).toBe(true);
    expect(tagMesh.visible).toBe(true);
    expect(origRenderSpy).toHaveBeenCalledTimes(6); // Large camera moves force full 60Hz GTAO
    for (let f = 0; f < 4; f++) {
      cam.position.set(2.5 + (f % 2) * 0.005, 4, 12); cam.updateMatrixWorld(true);
      mockAo.render({ _shadowBakedThisFrame: (f % 2) === 0 }, {}, { texture: {} }, 0.016, false);
    }
    expect(origRenderSpy).toHaveBeenCalledTimes(8); // Micro 5mm camera shake keeps 30Hz shadow-interleaved bake!
    for (let f = 0; f < 4; f++) mockAo.render({}, {}, { texture: {} }, 0.016, false);
    expect(origRenderSpy).toHaveBeenCalledTimes(10); // Stationary odd frames reuse cached pdRenderTarget (30Hz G-Buffer save)
    mockAo._forceFullBake = true;
    mockAo.render({}, {}, { texture: {} }, 0.016, false);
    expect(origRenderSpy).toHaveBeenCalledTimes(11);

    const fakeRenderer = { capabilities: { getMaxAnisotropy: () => 16 }, compileAsync: vi.fn(() => Promise.resolve()) };
    const subtree = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ map: new THREE.DataTexture(new Uint8Array(4), 1, 1) }));
    const p1 = prewarmSpawnedSubtree(subtree, { renderer: fakeRenderer, camera: cam, scene: new THREE.Scene(), maxAnisotropy: 16 });
    const p2 = prewarmSpawnedSubtree(subtree, { renderer: fakeRenderer, camera: cam, scene: new THREE.Scene(), maxAnisotropy: 16 });
    expect(p1.updatedTextures).toBe(1);
    expect(p2.updatedTextures).toBe(0);
    expect(fakeRenderer.compileAsync).toHaveBeenCalled();

    const maps1 = buildCachedQuayMaps(256);
    const maps2 = buildCachedQuayMaps(256);
    expect(maps1).toBe(maps2);

    resetAssetSwapTransitionForTest();
    notifyAssetSwapTransition(2);
    const b1 = consumeAssetSwapFrameBudget(0.048, 1 / 60, 2);
    expect(b1.isSwapTransition).toBe(true);
    expect(b1.dt).toBeCloseTo(1 / 60, 6);
    expect(b1.maxCatchUp).toBeCloseTo(1 / 60, 6);
  });
});
