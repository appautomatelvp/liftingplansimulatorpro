// @purpose: Tiền biên dịch shader ngầm (compileAsync), khóa anisotropy riêng từng cây con vừa spawn & kẹp bước simAccumulator sau khi đổi khối 3D để triệt tiêu khựng frame
import { enforceSceneTextureAnisotropy } from './AaaFrameBudgetAndSharpnessGovernor.js';

let _assetSwapGuardFrames = 0;

/**
 * Prewarms textures & shaders strictly within the newly spawned/swapped Object3D subtree
 * without triggering full-scene traversal or redundant mat.needsUpdate recompilations.
 */
export function prewarmSpawnedSubtree(root, {
  renderer = null,
  camera = null,
  scene = null,
  maxAnisotropy = 16,
  skipCompile = false
} = {}) {
  if (!root) return { warmedMeshes: 0, updatedTextures: 0, asyncCompileTriggered: false };

  let warmedMeshes = 0;
  let updatedTextures = 0;
  const anisoRes = enforceSceneTextureAnisotropy(root, renderer, maxAnisotropy);
  updatedTextures = anisoRes.updatedTextures || 0;

  if (typeof root.traverse === 'function') {
    root.traverse((obj) => {
      if (!obj?.isMesh) return;
      warmedMeshes += 1;
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (let i = 0; i < mats.length; i++) {
        const m = mats[i];
        if (!m || m.userData?._prewarmedStamp) continue;
        if (!m.userData) m.userData = {};
        m.userData._prewarmedStamp = 1;
      }
    });
  }

  let asyncCompileTriggered = false;
  if (!skipCompile && renderer && typeof renderer.compileAsync === 'function' && camera && scene) {
    asyncCompileTriggered = true;
    try {
      Promise.resolve(renderer.compileAsync(root, camera, scene)).catch(() => {});
    } catch (_) {
      asyncCompileTriggered = false;
    }
  }
  if (root.userData) root.userData._subtreePrewarmed = true;
  return { warmedMeshes, updatedTextures, asyncCompileTriggered };
}

/**
 * Marks upcoming animation frames as an asset-swap transition window so MainAnimationLoop
 * caps physics catch-up to 1 fixed step (avoiding double Rapier+XPBD simulation stall on spawn frame)
 * and wakes IdleFrameGovernor cleanly.
 */
export function notifyAssetSwapTransition(frames = 2) {
  const n = Math.max(1, Math.min(6, Math.round(Number(frames) || 2)));
  _assetSwapGuardFrames = Math.max(_assetSwapGuardFrames, n);
  if (typeof window !== 'undefined') {
    window.sceneRenderer?.requestWakeRender?.(2);
  }
  return _assetSwapGuardFrames;
}

/**
 * Returns clamped dt & maxCatchUp for MainAnimationLoop; caps catch-up to 1 SIM_STEP right after asset swap.
 */
export function consumeAssetSwapFrameBudget(dtSec, simStep = 1 / 60, perfLevel = 2) {
  const rawDt = Math.max(0, Number(dtSec) || simStep);
  if (_assetSwapGuardFrames > 0) {
    _assetSwapGuardFrames -= 1;
    return {
      dt: Math.min(simStep, rawDt),
      maxCatchUp: simStep,
      isSwapTransition: true
    };
  }
  return {
    dt: Math.min(0.05, rawDt),
    maxCatchUp: perfLevel < 2 ? simStep : simStep * 1.25,
    isSwapTransition: false
  };
}

export function resetAssetSwapTransitionForTest() {
  _assetSwapGuardFrames = 0;
}
