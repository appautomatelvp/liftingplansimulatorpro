// @purpose: Bộ nạp Lazy-Load Meshopt & cache LRU (tối đa 4 mẫu) cho 13 mô hình .glb Ngáng chụp STS Fleet CAD
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

const MAX_CACHE = 4;
const _loader = new GLTFLoader();
_loader.setMeshoptDecoder(MeshoptDecoder);

const _cache = new Map();
const _inflight = new Map();

function isBrowserHttp() {
  return typeof window !== 'undefined' && /^https?:$/i.test(window.location?.protocol || '');
}

function disposeObjectTree(root) {
  if (!root) return;
  root.traverse((obj) => {
    if (!obj.isMesh && !obj.isLine) return;
    obj.geometry?.dispose?.();
    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
    mats.forEach((m) => {
      if (!m) return;
      for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap']) {
        m[k]?.dispose?.();
      }
      m.dispose?.();
    });
  });
}

function touchLru(url, scene) {
  _cache.delete(url);
  _cache.set(url, scene);
  while (_cache.size > MAX_CACHE) {
    const oldestKey = _cache.keys().next().value;
    disposeObjectTree(_cache.get(oldestKey));
    _cache.delete(oldestKey);
  }
}

function normalizeStsScene(rawScene) {
  const root = new THREE.Group();
  root.name = 'StsFleetCadRoot';
  root.add(rawScene);
  root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(root);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  if (size.z > size.x * 1.12) {
    rawScene.rotation.y = Math.PI * 0.5;
    root.updateMatrixWorld(true);
    box.setFromObject(root);
  }
  box.getCenter(center);
  rawScene.position.sub(center);
  root.updateMatrixWorld(true);
  return root;
}

export function getCachedStsCadClone(url) {
  const entry = _cache.get(url);
  if (!entry) return null;
  touchLru(url, entry);
  return entry.clone(true);
}

export async function loadStsFleetCadGlb(url) {
  if (!url) return null;
  const cached = getCachedStsCadClone(url);
  if (cached) return cached;

  let pending = _inflight.get(url);
  if (!pending) {
    pending = _loader.loadAsync(url).then((gltf) => {
      const normalized = normalizeStsScene(gltf.scene);
      touchLru(url, normalized);
      return normalized;
    }).finally(() => _inflight.delete(url));
    _inflight.set(url, pending);
  }

  const proto = await pending;
  return proto.clone(true);
}

function prepareCalibratedStsCad(cad, { RIG, targetOuterL, targetOuterW, endBeamBottomY = -0.34 }) {
  if (RIG?.calibrateStsCadToIsoEnvelope) {
    RIG.calibrateStsCadToIsoEnvelope(cad, {
      outerLength: targetOuterL,
      outerWidth: targetOuterW,
      endBeamBottomY
    });
  } else {
    cad.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(cad);
    const sz = new THREE.Vector3();
    const c = new THREE.Vector3();
    box.getSize(sz);
    box.getCenter(c);
    cad.position.sub(c);
    cad.scale.set(targetOuterL / Math.max(0.5, sz.x), 1, targetOuterW / Math.max(0.5, sz.z));
    const box2 = new THREE.Box3().setFromObject(cad);
    cad.position.y -= (box2.min.y - endBeamBottomY);
  }
  cad.traverse((o) => {
    const n = `${o.name || ''} ${o.material?.name || ''}`.toLowerCase();
    if (n.includes('twistlock')) { o.visible = false; return; }
    if (!o.isMesh) return;
    o.castShadow = true;
    o.receiveShadow = true;
    o.userData.gearKind = 'member';
    o.userData.memberId = 'spreader_main';
    o.userData.memberBody = true;
  });
  cad.userData.gearKind = 'member';
  cad.userData.memberId = 'spreader_main';
  cad.userData.memberBody = true;
  return cad;
}

export function mountStsFleetCadIntoGroup({ spreaderRootGroup, fleetEntry, RIG, targetOuterL, targetOuterW, fallbackBuilder }) {
  const holder = new THREE.Group();
  holder.name = 'STS_Fleet_CAD_Holder';
  spreaderRootGroup.add(holder);

  const cached = fleetEntry?.url ? getCachedStsCadClone(fleetEntry.url) : null;
  if (cached) {
    holder.add(prepareCalibratedStsCad(cached, { RIG, targetOuterL, targetOuterW }));
    spreaderRootGroup.userData.hasRealStsCad = true;
    return true;
  }

  spreaderRootGroup.userData.hasRealStsCad = false;
  if (typeof fallbackBuilder === 'function') fallbackBuilder(holder);
  if (fleetEntry?.url && isBrowserHttp()) {
    const stamp = `${fleetEntry.id}:${targetOuterL.toFixed(3)}:${targetOuterW.toFixed(3)}`;
    holder.userData._stsStamp = stamp;
    loadStsFleetCadGlb(fleetEntry.url).then((cad) => {
      if (!cad || !holder.parent || holder.userData._stsStamp !== stamp) return;
      while (holder.children.length > 0) holder.remove(holder.children[0]);
      holder.add(prepareCalibratedStsCad(cad, { RIG, targetOuterL, targetOuterW }));
      const acc = spreaderRootGroup.getObjectByName?.('Bromma_Industrial_Accents');
      if (acc) acc.visible = false;
      spreaderRootGroup.userData.hasRealStsCad = true;
      if (typeof window !== 'undefined') {
        window.sceneRenderer?.invalidateShadows?.();
        window.sceneRenderer?.render?.(1 / 60);
      }
    }).catch((err) => {
      console.error('❌ [STS_FLEET_CAD - LOAD]: Không thể nạp model STS .glb', fleetEntry.url, err);
    });
  }
  return false;
}

export function clearStsFleetCadCache() {
  for (const s of _cache.values()) disposeObjectTree(s);
  _cache.clear();
}
