// @purpose: Bộ nạp mặc định 100% 13 mô hình .glb Ngáng STS Fleet CAD (?v=v56, cache LRU an toàn buffer, đo twistlockBottomY & headblockAttachY thực)
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { getStsFleetGlbUrl } from '../core/StsFleetCatalog.js';

const MAX_CACHE = 6;
const _loader = new GLTFLoader();
_loader.setMeshoptDecoder(MeshoptDecoder);

const _cache = new Map();
const _inflight = new Map();

function isBrowserHttp() {
  return typeof window !== 'undefined' && /^https?:$/i.test(window.location?.protocol || '');
}

export function disposeStsObjectTree(root, { force = false } = {}) {
  if (!root) return;
  root.traverse((obj) => {
    if (!obj.isMesh && !obj.isLine) return;
    if (!force && obj.userData?.isSharedStsCache) return;
    obj.geometry?.dispose?.();
    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
    mats.forEach((m) => {
      if (!m) return;
      for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap']) m[k]?.dispose?.();
      m.dispose?.();
    });
  });
}

function touchLru(url, scene) {
  _cache.delete(url);
  _cache.set(url, scene);
  while (_cache.size > MAX_CACHE) {
    const oldestKey = _cache.keys().next().value;
    disposeStsObjectTree(_cache.get(oldestKey), { force: true });
    _cache.delete(oldestKey);
  }
}

function normalizeStsScene(rawScene) {
  const root = new THREE.Group();
  root.name = 'StsFleetCadRoot';
  root.add(rawScene);
  root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(root);
  const size = new THREE.Vector3(), center = new THREE.Vector3();
  box.getSize(size);
  if (size.z > size.x * 1.12) {
    rawScene.rotation.y = Math.PI * 0.5;
    root.updateMatrixWorld(true);
    box.setFromObject(root);
  }
  box.getCenter(center);
  rawScene.position.sub(center);
  root.updateMatrixWorld(true);
  root.traverse((o) => { if (o.isMesh) o.userData.isSharedStsCache = true; });
  return root;
}

export function getCachedStsCadClone(url) {
  const entry = _cache.get(url);
  if (!entry) return null;
  touchLru(url, entry);
  return entry.clone(true);
}

export async function loadStsFleetCadGlb(urlOrEntry) {
  const url = typeof urlOrEntry === 'string' ? urlOrEntry : getStsFleetGlbUrl(urlOrEntry);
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

export function calibrateStsFleetCadMesh(cad, { RIG, targetOuterL, targetOuterW, endBeamBottomY = -0.34, fleetEntry = null }) {
  cad.updateMatrixWorld(true);
  const rawBox = new THREE.Box3().setFromObject(cad);
  const rawSz = new THREE.Vector3(), rawCenter = new THREE.Vector3();
  rawBox.getSize(rawSz); rawBox.getCenter(rawCenter);
  const isWideMulti = targetOuterW > 3.2;

  if (RIG?.calibrateStsCadToIsoEnvelope && !isWideMulti && fleetEntry?.mode !== 'hook_beam') {
    RIG.calibrateStsCadToIsoEnvelope(cad, { outerLength: targetOuterL, outerWidth: targetOuterW, endBeamBottomY });
  } else {
    cad.position.sub(rawCenter);
    const sx = targetOuterL / Math.max(0.5, rawSz.x);
    const sz = targetOuterW / Math.max(0.5, rawSz.z);
    const sy = Math.min(1.25, Math.max(0.75, (sx + sz) * 0.5));
    cad.scale.set(sx, sy, sz);
    cad.updateMatrixWorld(true);
    const box2 = new THREE.Box3().setFromObject(cad);
    cad.position.y -= (box2.min.y - endBeamBottomY);
  }

  cad.updateMatrixWorld(true);
  const finalBox = new THREE.Box3().setFromObject(cad);
  const twistlockBottomY = +finalBox.min.y.toFixed(4);
  const headblockAttachY = +finalBox.max.y.toFixed(4);

  cad.traverse((o) => {
    const n = `${o.name || ''} ${o.material?.name || ''}`.toLowerCase();
    if (n.includes('twistlock_tip_legacy')) { o.visible = false; return; }
    if (!o.isMesh) return;
    o.castShadow = true; o.receiveShadow = true;
    o.userData.gearKind = 'member'; o.userData.memberId = 'spreader_main'; o.userData.memberBody = true;
    o.userData.isStsCadModel = true; o.userData.isSharedStsCache = true;
  });
  cad.userData = {
    ...cad.userData, gearKind: 'member', memberId: 'spreader_main', memberBody: true,
    isStsCadModel: true, stsFleetId: fleetEntry?.id || 'twin_40', twistlockBottomY, headblockAttachY
  };
  return cad;
}

function hideLegacyStsOverlays(spreaderRootGroup) {
  for (const nm of ['Bromma_Industrial_Accents', 'STS_OuterCornerPads']) {
    const node = spreaderRootGroup.getObjectByName?.(nm);
    if (node) node.visible = false;
  }
}

export function mountStsFleetCadIntoGroup({ spreaderRootGroup, fleetEntry, RIG, targetOuterL, targetOuterW, fallbackBuilder }) {
  const holder = new THREE.Group();
  holder.name = 'STS_Fleet_CAD_Holder';
  spreaderRootGroup.add(holder);

  const loadUrl = getStsFleetGlbUrl(fleetEntry);
  const applyLoadedCad = (cad) => {
    while (holder.children.length > 0) {
      const ch = holder.children[0];
      holder.remove(ch);
      disposeStsObjectTree(ch);
    }
    const calibrated = calibrateStsFleetCadMesh(cad, { RIG, targetOuterL, targetOuterW, endBeamBottomY: -0.34, fleetEntry });
    holder.add(calibrated);
    hideLegacyStsOverlays(spreaderRootGroup);
    spreaderRootGroup.userData.hasRealStsCad = true;
    spreaderRootGroup.userData.isStsCadModel = true;
    spreaderRootGroup.userData.stsFleetId = fleetEntry?.id || 'twin_40';
    spreaderRootGroup.userData.twistlockBottomY = calibrated.userData.twistlockBottomY;
    spreaderRootGroup.userData.headblockAttachY = calibrated.userData.headblockAttachY;
    return calibrated;
  };

  const cached = loadUrl ? getCachedStsCadClone(loadUrl) : null;
  if (cached) { applyLoadedCad(cached); return true; }

  spreaderRootGroup.userData.hasRealStsCad = false;
  spreaderRootGroup.userData.isStsCadModel = false;
  spreaderRootGroup.userData.stsFleetId = fleetEntry?.id || 'twin_40';
  if (typeof fallbackBuilder === 'function') fallbackBuilder(holder);

  if (loadUrl && isBrowserHttp()) {
    const stamp = `${fleetEntry.id}:${targetOuterL.toFixed(3)}:${targetOuterW.toFixed(3)}`;
    holder.userData._stsStamp = stamp;
    loadStsFleetCadGlb(loadUrl).then((cad) => {
      if (!cad || !holder.parent || holder.userData._stsStamp !== stamp) return;
      applyLoadedCad(cad);
      if (typeof window !== 'undefined') {
        window.sceneRenderer?.invalidateShadows?.();
        window.sceneRenderer?.render?.(1 / 60);
      }
    }).catch((err) => {
      console.error('❌ [STS_FLEET_CAD - LOAD]: Không thể nạp model STS .glb', loadUrl, err);
    });
  }
  return false;
}

export function clearStsFleetCadCache() {
  for (const s of _cache.values()) disposeStsObjectTree(s, { force: true });
  _cache.clear();
}
