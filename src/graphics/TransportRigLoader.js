// @purpose: Bộ nạp Lazy-Load Meshopt & cache LRU an toàn (không dispose nhầm GPU buffer dùng chung của prototype khi đổi xe) kèm dọn sạch VRAM triệt để
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { decomposeTractorMeshes, decomposeTrailerMeshes } from './ConcaveGlbSubMeshSplitter.js';
import { extractIntactWheelAssemblies, copyWheelMetadataToClone } from './WheelAssemblyIslandExtractor.js';
import { sealVehicleSheetMetalAndGlass } from './SolidShellSealer.js';
import { unifyGlbShaderSignatures } from './GlbShaderSignatureUnifier.js';
import { emitLoadingSignal } from './AsyncTimeSlicedPrewarmer.js';
import { optimizeAssetPolygonsAndCulling } from './InteriorPolygonPrunerAndCuller.js';
import { batchStaticSiblingMeshes } from './RigidGroupStaticBatcher.js';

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
        if (m[k] && !m[k].userData?.isSharedNeutralTex) m[k].dispose?.();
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

export function normalizeTransportVehicleScene(rawScene, roleTag, deckY = 1.48) {
  const root = new THREE.Group();
  root.name = `Transport_${roleTag}_Root`;
  root.add(rawScene);
  root.updateMatrixWorld(true);
  let minY = Infinity;
  const tmpBox = new THREE.Box3(), sz = new THREE.Vector3();
  root.traverse((obj) => {
    if (!obj.isMesh || !obj.geometry) return;
    if (!obj.geometry.boundingBox) obj.geometry.computeBoundingBox();
    if (!obj.geometry.boundingBox) return;
    tmpBox.copy(obj.geometry.boundingBox).applyMatrix4(obj.matrixWorld);
    if (tmpBox.min.y < minY) minY = tmpBox.min.y;
  });
  if (Number.isFinite(minY)) rawScene.position.y -= minY;
  root.updateMatrixWorld(true);
  extractIntactWheelAssemblies(THREE, root);
  if (roleTag === 'tractor') decomposeTractorMeshes(THREE, rawScene);
  else if (roleTag === 'trailer') decomposeTrailerMeshes(THREE, rawScene, deckY);
  sealVehicleSheetMetalAndGlass(THREE, root);
  unifyGlbShaderSignatures(THREE, root, { deduplicateMaterials: true });
  optimizeAssetPolygonsAndCulling(THREE, root, { roleTag });
  rawScene.traverse((g) => {
    if (!g || g.isMesh || g.userData?.isIntactWheelAssembly || /_Parts$/i.test(g.name || '')) return;
    batchStaticSiblingMeshes(g, { THREE, maxVolumeRatio: 1.18, additiveSlack: 0.006 });
  });
  root.updateMatrixWorld(true);
  root.traverse((obj) => {
    if (!obj.isMesh) return;
    const bb = obj.geometry?.boundingBox;
    if (bb) bb.getSize(sz);
    const maxDim = bb ? Math.max(sz.x, sz.y, sz.z) : 1.0;
    obj.castShadow = maxDim >= 1.2 && obj.castShadow !== false;
    obj.receiveShadow = true;
    obj.userData.isTransportVehicle = true;
    obj.userData.isSharedTransportCache = true;
    obj.userData.noCADEdge = true;
  });
  return root;
}

export async function loadTransportVehicleGlb(url, kind = 'trailer', deckY = 1.48) {
  if (!url) return null;
  const cacheMap = kind === 'tractor' ? _tractorCache : _trailerCache;
  const maxEntries = kind === 'tractor' ? MAX_TRACTOR_CACHE : MAX_TRAILER_CACHE;

  if (cacheMap.has(url)) {
    const cached = cacheMap.get(url);
    touchCache(cacheMap, maxEntries, url, cached);
    return copyWheelMetadataToClone(cached, cached.clone(true));
  }

  let pending = _inflight.get(url);
  if (!pending) {
    emitLoadingSignal('begin', { delayMs: 120, phaseKey: 'decode' });
    pending = _loader.loadAsync(url).then((gltf) => {
      emitLoadingSignal('phase', { phaseKey: 'mesh', pct: 62 });
      const normalized = normalizeTransportVehicleScene(gltf.scene, kind, deckY);
      touchCache(cacheMap, maxEntries, url, normalized);
      return normalized;
    }).finally(() => {
      _inflight.delete(url);
      emitLoadingSignal('finish');
    });
    _inflight.set(url, pending);
  }

  const proto = await pending;
  return copyWheelMetadataToClone(proto, proto.clone(true));
}

export function clearTransportRigCaches() {
  for (const s of _tractorCache.values()) disposeTransportObjectTree(s, { forceDisposeShared: true });
  for (const s of _trailerCache.values()) disposeTransportObjectTree(s, { forceDisposeShared: true });
  _tractorCache.clear();
  _trailerCache.clear();
}
