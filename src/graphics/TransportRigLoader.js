// @purpose: Bộ nạp Lazy-Load Meshopt & cache LRU an toàn (không dispose nhầm GPU buffer dùng chung của prototype khi đổi xe) kèm dọn sạch VRAM triệt để
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

const MAX_TRACTOR_CACHE = 4;
const MAX_TRAILER_CACHE = 4;

const _loader = new GLTFLoader();
_loader.setMeshoptDecoder(MeshoptDecoder);

const _tractorCache = new Map();
const _trailerCache = new Map();
const _inflight = new Map();

export function disposeTransportObjectTree(root, { forceDisposeShared = false } = {}) {
  if (!root) return;
  root.traverse((obj) => {
    if (!obj.isMesh && !obj.isLine && !obj.isLineSegments) return;
    if (obj.userData?.isSharedTransportCache && !forceDisposeShared) return;
    obj.geometry?.dispose?.();
    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
    mats.forEach((m) => {
      if (!m) return;
      for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap']) {
        m[k]?.dispose?.();
      }
      m.dispose?.();
    });
  });
}

function touchCache(map, maxEntries, url, scene) {
  map.delete(url);
  map.set(url, scene);
  while (map.size > maxEntries) {
    const oldest = map.keys().next().value;
    disposeTransportObjectTree(map.get(oldest), { forceDisposeShared: true });
    map.delete(oldest);
  }
}

function normalizeGroundedScene(rawScene, roleTag) {
  const root = new THREE.Group();
  root.name = `Transport_${roleTag}_Root`;
  root.add(rawScene);
  root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(root);
  if (Number.isFinite(box.min.y)) {
    rawScene.position.y -= box.min.y;
  }
  root.updateMatrixWorld(true);
  root.traverse((obj) => {
    if (!obj.isMesh) return;
    obj.castShadow = true;
    obj.receiveShadow = true;
    obj.userData.isTransportVehicle = true;
    obj.userData.isSharedTransportCache = true;
    obj.userData.noCADEdge = true;
  });
  return root;
}

export async function loadTransportVehicleGlb(url, kind = 'trailer') {
  if (!url) return null;
  const cacheMap = kind === 'tractor' ? _tractorCache : _trailerCache;
  const maxEntries = kind === 'tractor' ? MAX_TRACTOR_CACHE : MAX_TRAILER_CACHE;

  if (cacheMap.has(url)) {
    const cached = cacheMap.get(url);
    touchCache(cacheMap, maxEntries, url, cached);
    return cached.clone(true);
  }

  let pending = _inflight.get(url);
  if (!pending) {
    pending = _loader.loadAsync(url).then((gltf) => {
      const normalized = normalizeGroundedScene(gltf.scene, kind);
      touchCache(cacheMap, maxEntries, url, normalized);
      return normalized;
    }).finally(() => _inflight.delete(url));
    _inflight.set(url, pending);
  }

  const proto = await pending;
  return proto.clone(true);
}

export function clearTransportRigCaches() {
  for (const s of _tractorCache.values()) disposeTransportObjectTree(s, { forceDisposeShared: true });
  for (const s of _trailerCache.values()) disposeTransportObjectTree(s, { forceDisposeShared: true });
  _tractorCache.clear();
  _trailerCache.clear();
}
