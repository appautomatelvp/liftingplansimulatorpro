// @purpose: Tiền nạp đồng bộ GLB/Shader, chống cắt cụt Frustum Culling cho STS/Xe/Cáp, khóa độ nét DPR >=1.0 (chống out-net) và bộ đệm Box3/Sphere zero-alloc cho Demo 60 FPS
import * as THREE from 'three';

const DYNAMIC_ROOT_PATTERN = /spreader|sts|headblock|ohf|trailer|tractor|rig_|cargo|container|sling|cable|shackle|beam|transport/i;
const DEMO_DPR_MIN = 1.0;
const DEMO_DPR_MAX = 1.25;
const DEMO_CAMERA_NEAR = 0.25;
const DEMO_CAMERA_FAR = 650;
const DEMO_BLOOM_THRESHOLD_MIN = 0.92;

/** Disables frustum culling & refreshes bounding spheres on all dynamic assemblies (STS, Headblock, OHF, Trucks, Slings). */
export function applyAntiCullAndBounds(root, { forceAll = false } = {}) {
  let touched = 0;
  if (!root) return touched;
  const visit = (obj, inheritedMatch) => {
    if (!obj) return;
    const isDynamic = forceAll || inheritedMatch || DYNAMIC_ROOT_PATTERN.test(String(obj.name || ''));
    if (obj.isMesh || obj.isInstancedMesh || obj.isLine || obj.isLineSegments || obj.isPoints) {
      if (isDynamic || obj.isInstancedMesh) {
        obj.frustumCulled = false;
        if (obj.geometry && typeof obj.geometry.computeBoundingSphere === 'function') {
          try { obj.geometry.computeBoundingSphere(); } catch (_) { /* ignore custom buffer */ }
        }
        touched += 1;
      }
    }
    const kids = obj.children;
    if (Array.isArray(kids)) {
      for (let i = 0; i < kids.length; i++) visit(kids[i], isDynamic);
    }
  };
  visit(root, forceAll);
  return touched;
}

/** Collects active dynamic assembly roots from scene & window runtime (Zero-Alloc reuse array). */
export function collectDemoDynamicRoots(scene = null, win = null, out = []) {
  out.length = 0;
  const seen = new Set();
  const push = (obj) => { if (obj && !seen.has(obj)) { seen.add(obj); out.push(obj); } };
  push(win?.cargoRootGroup || win?.__LIFTING_RUNTIME__?.cargoRootGroup);
  push(win?.spreaderRootGroup || win?.__LIFTING_RUNTIME__?.spreaderRootGroup);
  push(win?.riggingGroup || win?.__LIFTING_RUNTIME__?.riggingGroup);
  if (scene?.children) {
    for (let i = 0; i < scene.children.length; i++) {
      const ch = scene.children[i];
      if (ch && DYNAMIC_ROOT_PATTERN.test(String(ch.name || ''))) push(ch);
    }
  }
  return out;
}

/** Locks crisp rendering during Demo: DPR in [1.0, 1.25], Bloom threshold >= 0.92, camera near/far safe. */
export function applyDemoSharpnessLocks({ renderer = null, sceneRenderer = null, camera = null, win = null } = {}) {
  const ren = renderer || sceneRenderer?.renderer || win?.sceneRenderer?.renderer || null;
  const sr = sceneRenderer || win?.sceneRenderer || null;
  const cam = camera || sr?.camera || null;

  const snap = {
    prevDpr: ren?.getPixelRatio?.() ?? 1.0,
    prevCeiling: sr?.dprController?.getCeilingDpr?.() ?? 1.5,
    prevNear: cam?.near ?? 0.25,
    prevFar: cam?.far ?? 650,
    prevFov: cam?.fov ?? 45,
    prevBloomThreshold: sr?.bloomPass?.threshold ?? null,
    prevShadowSize: sr?.envManager?.sunLight?.shadow?.mapSize?.x ?? null,
    instancedShadowRestore: []
  };

  const hwDpr = Math.max(1.0, Number(win?.devicePixelRatio) || 1.0);
  const targetDpr = Math.max(DEMO_DPR_MIN, Math.min(DEMO_DPR_MAX, hwDpr));

  if (sr?.dprController?.setBounds) {
    sr.dprController.setBounds({ minDpr: DEMO_DPR_MIN, maxDpr: DEMO_DPR_MAX, devicePixelRatio: hwDpr });
  }
  if (ren?.setPixelRatio) ren.setPixelRatio(targetDpr);
  if (sr?.bloomPass && typeof sr.bloomPass.threshold === 'number') {
    sr.bloomPass.threshold = Math.max(DEMO_BLOOM_THRESHOLD_MIN, sr.bloomPass.threshold);
  }
  const sun = sr?.envManager?.sunLight;
  if (sun?.shadow?.mapSize && sun.shadow.mapSize.x > 2048) {
    sun.shadow.mapSize.set(2048, 2048);
    if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; }
  }
  sr?.scene?.traverse?.((o) => {
    if (o?.isInstancedMesh && o.castShadow && (o.count > 40 || o.instanceMatrix?.count >= 200)) {
      snap.instancedShadowRestore.push(o);
      o.castShadow = false;
    }
  });
  if (cam) {
    cam.near = DEMO_CAMERA_NEAR;
    cam.far = Math.max(DEMO_CAMERA_FAR, Number(cam.far) || DEMO_CAMERA_FAR);
    cam.updateProjectionMatrix?.();
  }
  if (win) win.__SAFELIFT_DEMO_ACTIVE_NO_REBUILD__ = true;
  return { snap, lockedDpr: targetDpr, near: cam?.near ?? DEMO_CAMERA_NEAR, far: cam?.far ?? DEMO_CAMERA_FAR };
}

/** Restores original DPR bounds, bloom threshold, camera planes and clears Demo rebuild guard. */
export function restoreDemoSharpnessLocks(snap, { renderer = null, sceneRenderer = null, camera = null, win = null } = {}) {
  const ren = renderer || sceneRenderer?.renderer || win?.sceneRenderer?.renderer || null;
  const sr = sceneRenderer || win?.sceneRenderer || null;
  const cam = camera || sr?.camera || null;
  if (win) win.__SAFELIFT_DEMO_ACTIVE_NO_REBUILD__ = false;
  if (!snap) return false;
  if (sr?.dprController?.setBounds) {
    sr.dprController.setBounds({ minDpr: 1.0, maxDpr: Math.max(1.0, snap.prevCeiling || 1.5) });
  }
  if (ren?.setPixelRatio && Number.isFinite(snap.prevDpr)) ren.setPixelRatio(snap.prevDpr);
  if (sr?.bloomPass && snap.prevBloomThreshold !== null) sr.bloomPass.threshold = snap.prevBloomThreshold;
  const sun = sr?.envManager?.sunLight;
  if (sun?.shadow?.mapSize && snap.prevShadowSize && sun.shadow.mapSize.x !== snap.prevShadowSize) {
    sun.shadow.mapSize.set(snap.prevShadowSize, snap.prevShadowSize);
    if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; }
  }
  (snap.instancedShadowRestore || []).forEach((o) => { if (o) o.castShadow = true; });
  if (cam) {
    if (Number.isFinite(snap.prevNear)) cam.near = snap.prevNear;
    if (Number.isFinite(snap.prevFar)) cam.far = snap.prevFar;
    if (Number.isFinite(snap.prevFov)) cam.fov = snap.prevFov;
    cam.updateProjectionMatrix?.();
  }
  return true;
}

/** Waits briefly for active GLB assemblies to finish attaching meshes before frame 1, then compiles shaders once. */
export async function prepareDemoSceneBeforeStart({
  scene = null, camera = null, renderer = null, sceneRenderer = null, win = null, maxWaitMs = 800
} = {}) {
  const sr = sceneRenderer || win?.sceneRenderer || null;
  const sc = scene || sr?.scene || null;
  const cam = camera || sr?.camera || null;
  const ren = renderer || sr?.renderer || null;

  const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const hasMeshChild = (g) => {
    let found = false;
    g?.traverse?.((o) => { if (o?.isMesh) found = true; });
    return found;
  };
  if (sc && maxWaitMs > 0) {
    const cargoG = win?.cargoRootGroup || win?.__LIFTING_RUNTIME__?.cargoRootGroup;
    while (cargoG && !hasMeshChild(cargoG)) {
      const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
      if (now - t0 >= maxWaitMs) break;
      await new Promise((r) => setTimeout(r, 16));
    }
  }

  const roots = collectDemoDynamicRoots(sc, win);
  let touchedMeshes = 0;
  for (let i = 0; i < roots.length; i++) touchedMeshes += applyAntiCullAndBounds(roots[i], { forceAll: true });
  if (sc) touchedMeshes += applyAntiCullAndBounds(sc, { forceAll: false });

  const lockInfo = applyDemoSharpnessLocks({ renderer: ren, sceneRenderer: sr, camera: cam, win });

  let compiled = false;
  if (ren?.compile && sc && cam) {
    try { ren.compile(sc, cam); compiled = true; } catch (_) { compiled = false; }
  }
  return { compiled, touchedMeshes, rootCount: roots.length, ...lockInfo };
}

/** Zero-Alloc O(1) Assembly BoundingSphere cache (0 Box3.setFromObject vertex traversals in 60 Hz loop). */
export function createThrottledAssemblyBoundsCache({ strideFrames = 10 } = {}) {
  const _sphere = new THREE.Sphere(new THREE.Vector3(0, 2, 0), 8);
  let frameCounter = 0;
  let dirty = true;

  return {
    markDirty() { dirty = true; },
    sample(scene, win, force = false) {
      frameCounter += 1;
      if (!force && !dirty && frameCounter < strideFrames) return _sphere;
      frameCounter = 0;
      dirty = false;
      const rt = win?.__LIFTING_RUNTIME__;
      const st = rt?.state || rt?.api?.getState?.() || null;
      const phy = rt?.phy || rt?.api?.getPhy?.() || null;
      const hasTr = Boolean(st?.transportMode && st.transportMode !== 'none');
      const isDual = st?.transportMode === 'trailer_to_trailer';
      const L = hasTr ? Math.max(Number(st?.L) || 12.2, 20.5) : Math.max(Number(st?.L) || 6.0, Number(st?.beamL) || 0);
      const W = hasTr ? (isDual ? 9.6 : 4.6) : Math.max(Number(st?.W) || 2.4, 3.0);
      const H = Math.max(2.6, Number(st?.H) || 2.6);
      const cx = Number(phy?.cargoPos?.x) || 0;
      const cy = Number(phy?.cargoPos?.y) || (H * 0.5);
      const cz = Number(phy?.cargoPos?.z) || 0;
      const hy = Math.max(cy + H * 0.5 + 2.5, Number(phy?.hookPos?.y) || (cy + 6.0));
      _sphere.center.set(cx + (hasTr ? 1.8 : 0), Math.max(1.5, hy * 0.48), cz + (isDual ? 2.2 : 0));
      _sphere.radius = Math.max(3.5, 0.5 * Math.hypot(L, hy, W));
      return _sphere;
    }
  };
}
