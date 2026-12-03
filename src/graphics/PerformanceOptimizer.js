// @purpose: Tối ưu hiệu năng 60 FPS & dọn dẹp bộ nhớ GPU/VRAM: disposeObject3D chống rò rỉ geometry/material/texture, createDomThrottle tiết lưu cập nhật DOM HUD (15-20 Hz), và createAdaptivePerfGovernor giảm tải bóng đổ & DPR khi FPS < 50

const TEXTURE_SLOTS = [
  'map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap',
  'emissiveMap', 'alphaMap', 'bumpMap', 'envMap', 'lightMap', 'displacementMap', 'specularMap'
];

/**
 * Recursively disposes every unique Geometry, Material & Texture in an Object3D subtree
 * to eliminate GPU/VRAM leaks when rebuilding cargos, spreaders, or environment meshes.
 */
export function disposeObject3D(root, { removeFromParent = false } = {}) {
  const stats = { geometries: 0, materials: 0, textures: 0 };
  if (!root) return stats;

  const seenGeo = new Set();
  const seenMat = new Set();
  const seenTex = new Set();

  const disposeMat = (mat) => {
    if (!mat || seenMat.has(mat)) return;
    seenMat.add(mat);
    for (let i = 0; i < TEXTURE_SLOTS.length; i++) {
      const tex = mat[TEXTURE_SLOTS[i]];
      if (tex && typeof tex.dispose === 'function' && !seenTex.has(tex)) {
        seenTex.add(tex);
        tex.dispose();
        stats.textures += 1;
      }
    }
    if (typeof mat.dispose === 'function') {
      mat.dispose();
      stats.materials += 1;
    }
  };

  const visit = (node) => {
    if (!node) return;
    if (node.geometry && typeof node.geometry.dispose === 'function' && !seenGeo.has(node.geometry)) {
      seenGeo.add(node.geometry);
      node.geometry.dispose();
      stats.geometries += 1;
    }
    if (Array.isArray(node.material)) {
      for (let i = 0; i < node.material.length; i++) disposeMat(node.material[i]);
    } else if (node.material) {
      disposeMat(node.material);
    }
  };

  if (typeof root.traverse === 'function') root.traverse(visit);
  else visit(root);

  if (removeFromParent && root.parent && typeof root.parent.remove === 'function') {
    root.parent.remove(root);
  }
  return stats;
}

/**
 * Throttles high-frequency 60 Hz DOM/HUD updates down to 15-20 Hz (default 55 ms -> <= 19 calls/sec)
 * while supporting immediate .flush() on critical events (cable cut / reset).
 */
export function createDomThrottle(fn, intervalMs = 55, { now = null } = {}) {
  const stepMs = Math.max(16, Number(intervalMs) || 55);
  const clock = typeof now === 'function'
    ? now
    : () => (typeof performance !== 'undefined' && typeof performance.now === 'function' ? performance.now() : Date.now());

  let lastRunMs = -Infinity;
  let callCount = 0;

  const invoke = (args) => {
    lastRunMs = clock();
    callCount += 1;
    return fn(...args);
  };

  const throttled = (...args) => {
    const t = clock();
    if (t - lastRunMs < stepMs) return false;
    invoke(args);
    return true;
  };
  throttled.flush = (...args) => invoke(args);
  throttled.reset = () => { lastRunMs = -Infinity; callCount = 0; };
  throttled.getCallCount = () => callCount;
  return throttled;
}

/**
 * Zero-allocation frame governor: automatically lowers shadow update cadence & shadowMap resolution
 * when rolling FPS dips below targetFps (50 FPS) and recovers cleanly when FPS >= 57.
 */
export function createAdaptivePerfGovernor({
  renderer = null,
  envManager = null,
  targetFps = 50,
  recoverFps = 57,
  windowFrames = 40
} = {}) {
  let frames = 0;
  let elapsed = 0;
  let healthyWindows = 0;
  let shadowStride = 1;
  let renderTick = 0;
  let lastAvgFps = 60;

  const setShadowResolution = (size) => {
    const light = envManager?.sunLight;
    if (!light?.shadow?.mapSize) return;
    if (light.shadow.mapSize.x === size) return;
    light.shadow.mapSize.set(size, size);
    if (light.shadow.map) {
      light.shadow.map.dispose();
      light.shadow.map = null;
    }
    if (renderer?.shadowMap) renderer.shadowMap.needsUpdate = true;
  };

  const onBeforeRender = (dtSeconds = 1 / 60) => {
    renderTick += 1;
    if (renderer?.shadowMap && renderer.shadowMap.enabled) {
      if (shadowStride > 1) {
        renderer.shadowMap.autoUpdate = false;
        if (renderTick % shadowStride === 0) renderer.shadowMap.needsUpdate = true;
      } else if (!renderer.shadowMap.autoUpdate) {
        renderer.shadowMap.autoUpdate = true;
      }
    }

    if (!Number.isFinite(dtSeconds) || dtSeconds <= 0 || dtSeconds > 0.25) return false;
    frames += 1;
    elapsed += dtSeconds;
    if (frames < windowFrames) return false;

    const avgFps = frames / elapsed;
    lastAvgFps = avgFps;
    frames = 0;
    elapsed = 0;

    if (avgFps < targetFps) {
      healthyWindows = 0;
      shadowStride = 2;
      const curSize = envManager?.sunLight?.shadow?.mapSize?.x || 2048;
      if (curSize > 1024) setShadowResolution(curSize >= 4096 ? 2048 : 1024);
      return true;
    }
    if (avgFps >= recoverFps) {
      healthyWindows += 1;
      if (healthyWindows >= 2 && shadowStride > 1) {
        shadowStride = 1;
        healthyWindows = 0;
        if (renderer?.shadowMap) renderer.shadowMap.autoUpdate = true;
        return true;
      }
    } else {
      healthyWindows = 0;
    }
    return false;
  };

  return {
    onBeforeRender,
    getState: () => ({ shadowStride, lastAvgFps }),
    dispose() {
      if (renderer?.shadowMap) renderer.shadowMap.autoUpdate = true;
    }
  };
}

export function runThrottledHud(phy, publishFn, intervalMs = 55) {
  if (!phy || typeof publishFn !== 'function') return false;
  if (!phy._hudThrottle) phy._hudThrottle = createDomThrottle(() => publishFn(), intervalMs);
  const brokenNow = (phy.cables || []).reduce((acc, c) => acc + (c?.broken ? 1 : 0), 0);
  const forceNow = brokenNow !== (phy._lastHudBrokenCount || 0);
  phy._lastHudBrokenCount = brokenNow;
  if (forceNow) { phy._hudThrottle.flush(); return true; }
  return phy._hudThrottle();
}

if (typeof window !== 'undefined') {
  window.SafeLiftPerf = { disposeObject3D, createDomThrottle, createAdaptivePerfGovernor, runThrottledHud };
}
