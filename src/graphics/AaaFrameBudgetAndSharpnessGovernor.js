// @purpose: Bộ điều phối ngân sách >= 40 FPS (25ms/frame) & khóa độ nét Zero-Blur (DPR = clamp(devicePixelRatio, 1.0, 1.5), anisotropy = min(16, maxAnisotropy), mở AAA GTAO/SMAA/Bloom/Shadow 2048 trên cả iGPU & dGPU)
import { getActiveTransportFleetRoot } from './TransportRigBuilder.js';

export const AAA_FLOOR_FPS = 40;
export const AAA_INTERVENTION_FPS = 38;
export const AAA_RECOVER_FPS = 46;
export const AAA_HYSTERESIS_SEC = 2.5;

const ANISO_TEXTURE_SLOTS = ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap', 'alphaMap', 'bumpMap'];

/** Real browser GPUs hard-lock DPR in [1.0, 1.5] (NEVER < 1.0); CI software GL permits 0.5 fallback. */
export function resolveSharpnessLockedDpr({ devicePixelRatio = 1.0, isSoftware = false, minDpr = 1.0, maxDpr = 1.5 } = {}) {
  if (isSoftware) return Math.min(1.0, Math.max(0.5, Number(maxDpr) || 0.5));
  const floor = Math.max(1.0, Number(minDpr) || 1.0);
  const ceil = Math.max(floor, Math.min(1.5, Number(maxDpr) || 1.5));
  return Math.round(Math.min(ceil, Math.max(floor, Math.max(1.0, Number(devicePixelRatio) || 1.0))) * 100) / 100;
}

/** Unblocks GTAO + 2048 Tight-Focus Sun Shadows + Selective Bloom (>= 0.92) + IBL on both iGPU and dGPU. */
export function resolveAaa40FpsBootProfile(gpuProfile = {}, devicePixelRatio = 1.0) {
  const isSoftware = Boolean(gpuProfile?.isSoftware);
  const isIntegrated = Boolean(gpuProfile?.isIntegrated) && !isSoftware;
  const dpr = resolveSharpnessLockedDpr({ devicePixelRatio, isSoftware, minDpr: 1.0, maxDpr: 1.5 });
  return {
    floorFps: AAA_FLOOR_FPS, interventionFps: AAA_INTERVENTION_FPS, hysteresisSec: AAA_HYSTERESIS_SEC,
    isSoftware, isIntegrated, dpr, minDpr: isSoftware ? 0.5 : 1.0, maxDpr: isSoftware ? 0.5 : 1.5,
    shadowMapSize: isSoftware ? 512 : 2048, aoEnabled: !isSoftware,
    aoBaseScale: isSoftware ? 0.5 : (isIntegrated ? 0.54 : 0.75), aoMinScale: 0.45,
    bloomEnabled: !isSoftware, bloomThreshold: 0.95, bloomStrength: 0.18, bloomRadius: 0.32,
    smaaEnabled: !isSoftware, msaaSamples: isSoftware ? 0 : 2, targetAnisotropy: 16
  };
}

/**
 * Traverses any Scene / Object3D / Material and locks anisotropy = min(16, maxAnisotropy)
 * on 100% of floor, ISO stencil, maritime tag, conformal decal, and PBR textures.
 */
export function enforceSceneTextureAnisotropy(root, renderer = null, targetMax = 16) {
  const hwMax = Number(renderer?.capabilities?.getMaxAnisotropy?.()) || 16;
  const targetAniso = Math.max(1, Math.min(Number(targetMax) || 16, hwMax));
  if (!root) return { updatedTextures: 0, inspectedTextures: 0, anisotropy: targetAniso };

  const seenMat = new Set();
  const seenTex = new Set();
  let updatedTextures = 0;

  const upgradeMaterial = (mat) => {
    if (!mat || seenMat.has(mat)) return;
    seenMat.add(mat);
    for (let i = 0; i < ANISO_TEXTURE_SLOTS.length; i++) {
      const tex = mat[ANISO_TEXTURE_SLOTS[i]];
      if (!tex || seenTex.has(tex)) continue;
      seenTex.add(tex);
      if ((tex.userData?._lockedAniso || 0) >= targetAniso && (Number(tex.anisotropy) || 1) >= targetAniso) continue;
      let dirty = false;
      if ((Number(tex.anisotropy) || 1) < targetAniso) {
        tex.anisotropy = targetAniso;
        dirty = true;
      }
      if (!tex.isDataTexture && !tex.isRenderTargetTexture && !tex.isCompressedTexture && tex.generateMipmaps !== false && tex.minFilter !== 1008) {
        tex.minFilter = 1008; // THREE.LinearMipmapLinearFilter
        tex.magFilter = 1006; // THREE.LinearFilter
        dirty = true;
      }
      if (!tex.userData) tex.userData = {};
      tex.userData._lockedAniso = targetAniso;
      if (dirty) {
        tex.needsUpdate = true;
        updatedTextures += 1;
      }
    }
  };

  const visit = (node) => {
    if (!node) return;
    if (node.isMaterial) { upgradeMaterial(node); return; }
    if (Array.isArray(node.material)) {
      for (let i = 0; i < node.material.length; i++) upgradeMaterial(node.material[i]);
    } else if (node.material) {
      upgradeMaterial(node.material);
    }
  };

  if (typeof root.traverse === 'function') root.traverse(visit);
  else visit(root);

  return { updatedTextures, inspectedTextures: seenTex.size, anisotropy: targetAniso };
}

/**
 * Collects invisible interaction hit-sphere meshes once per scene graph mutation
 * so GTAO G-buffer masking avoids 2 full scene.traverse() walks per frame.
 */
export function collectInvisibleGizmoMaskTargets(scene) {
  const targets = [];
  if (!scene || typeof scene.traverse !== 'function') return targets;
  scene.traverse((node) => {
    if (!node?.isMesh || !node.material) return;
    const mat = Array.isArray(node.material) ? node.material[0] : node.material;
    if (mat && (mat.visible === false || (mat.transparent && mat.opacity === 0))) {
      targets.push(node);
    }
  });
  return targets;
}

/**
 * Smooth >= 40 FPS & Zero-Blur Runtime Governor:
 * - Never drops main render DPR below 1.0 on real GPUs.
 * - Holds 100% quality across 40..60 FPS.
 * - Only if FPS < 38 sustained >= 2.5s, lowers internal AO buffer scale to 0.5x; recovers at >= 46 FPS.
 */
export function createAaaFrameBudgetAndSharpnessGovernor({
  renderer = null,
  scene = null,
  gpuProfile = {},
  getAoPass = () => null,
  getViewportSize = () => ({ width: 1920, height: 1080 }),
  getDevicePixelRatio = () => (typeof window !== 'undefined' ? (window.devicePixelRatio || 1.0) : 1.0),
  interventionFps = AAA_INTERVENTION_FPS,
  recoverFps = AAA_RECOVER_FPS,
  hysteresisSec = AAA_HYSTERESIS_SEC
} = {}) {
  const boot = resolveAaa40FpsBootProfile(gpuProfile, getDevicePixelRatio());
  let currentAoScale = boot.aoBaseScale;
  let lowFpsSec = 0;
  let highFpsSec = 0;
  let lastAvgFps = 60;
  let frames = 0;
  let accumSec = 0;
  let lastGraphSig = '';
  let graphCheckCooldownSec = 0;
  let lastAnisotropy = boot.targetAnisotropy;

  const resizeAoBuffer = (scale) => {
    const aoPass = getAoPass?.();
    if (!aoPass || typeof aoPass.setSize !== 'function') return false;
    const { width, height } = getViewportSize();
    const w = Math.max(64, Math.round((Number(width) || 1920) * scale));
    const h = Math.max(64, Math.round((Number(height) || 1080) * scale));
    aoPass.setSize(w, h);
    return true;
  };

  const enforceSharpnessNow = (targetRoot = scene) => {
    const lockedDpr = resolveSharpnessLockedDpr({ devicePixelRatio: getDevicePixelRatio(), isSoftware: boot.isSoftware, minDpr: boot.minDpr, maxDpr: boot.maxDpr });
    if (renderer && typeof renderer.getPixelRatio === 'function' && typeof renderer.setPixelRatio === 'function') {
      const cur = renderer.getPixelRatio();
      if ((!boot.isSoftware && cur < 1.0) || Math.abs(cur - lockedDpr) > 0.01) renderer.setPixelRatio(lockedDpr);
    }
    const anisoRes = enforceSceneTextureAnisotropy(targetRoot, renderer, boot.targetAnisotropy);
    lastAnisotropy = anisoRes.anisotropy;
    return { dpr: lockedDpr, ...anisoRes };
  };

  const sampleFrame = (dtSec = 1 / 60) => {
    const validDt = Number.isFinite(dtSec) && dtSec > 0 && dtSec <= 0.25;
    if (graphCheckCooldownSec > 0 && validDt) graphCheckCooldownSec = Math.max(0, graphCheckCooldownSec - dtSec);
    if (scene?.children && graphCheckCooldownSec <= 0) {
      const fleet = getActiveTransportFleetRoot(scene);
      const sig = `${scene.children.length}|${fleet?.children?.length || 0}`;
      if (sig !== lastGraphSig) {
        lastGraphSig = sig;
        graphCheckCooldownSec = 1.2;
        enforceSharpnessNow(scene);
      }
    }
    if (!validDt) {
      return { changedAo: false, aoScale: currentAoScale, dpr: boot.dpr, avgFps: lastAvgFps };
    }
    frames += 1;
    accumSec += dtSec;
    if (accumSec < 0.10) {
      return { changedAo: false, aoScale: currentAoScale, dpr: renderer?.getPixelRatio?.() || boot.dpr, avgFps: lastAvgFps };
    }
    const fps = frames / accumSec, winSec = accumSec;
    lastAvgFps = fps; frames = 0; accumSec = 0;

    let changedAo = false;
    if (fps < interventionFps) {
      lowFpsSec += winSec;
      highFpsSec = 0;
      if (lowFpsSec >= hysteresisSec && currentAoScale > boot.aoMinScale) {
        currentAoScale = boot.aoMinScale;
        lowFpsSec = 0;
        changedAo = resizeAoBuffer(currentAoScale);
      }
    } else if (fps >= recoverFps) {
      highFpsSec += winSec;
      lowFpsSec = Math.max(0, lowFpsSec - winSec * 0.5);
      if (highFpsSec >= hysteresisSec && currentAoScale < boot.aoBaseScale) {
        currentAoScale = boot.aoBaseScale;
        highFpsSec = 0;
        changedAo = resizeAoBuffer(currentAoScale);
      }
    } else {
      // 38..46 FPS cruising band: hold steady, decay transient counters smoothly
      lowFpsSec = Math.max(0, lowFpsSec - winSec * 0.5);
      highFpsSec = 0;
    }

    if (!boot.isSoftware && renderer?.getPixelRatio?.() < 1.0) {
      renderer.setPixelRatio(boot.dpr);
    }
    return { changedAo, aoScale: currentAoScale, dpr: renderer?.getPixelRatio?.() || boot.dpr, avgFps: lastAvgFps };
  };

  return {
    bootProfile: boot,
    sampleFrame,
    enforceSharpnessNow,
    resizeAoBuffer: () => resizeAoBuffer(currentAoScale),
    getState: () => ({
      aoScale: currentAoScale,
      baseAoScale: boot.aoBaseScale,
      dpr: renderer?.getPixelRatio?.() || boot.dpr,
      anisotropy: lastAnisotropy,
      lastAvgFps,
      interventionFps,
      hysteresisSec
    })
  };
}
