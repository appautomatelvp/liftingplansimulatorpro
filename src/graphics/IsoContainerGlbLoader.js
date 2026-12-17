// @purpose: Bộ nạp Lazy-Load & cache LRU (tối đa 6 mẫu) cho 46 file .glb Container ISO v8.0: tự chuẩn hóa trục X, căn tâm, bù bản lề cửa bên, đo wood_deck maxY & dọn sạch VRAM
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { decomposeHollowContainerMeshes } from './ConcaveGlbSubMeshSplitter.js';
import { emitLoadingSignal } from './AsyncTimeSlicedPrewarmer.js';
import { sanitizeBakedIsoContainerMarkings } from './IsoBakedMarkingSanitizer.js';
import { unifyGlbShaderSignatures } from './GlbShaderSignatureUnifier.js';

const MAX_CACHE_ENTRIES = 6;
const GLB_ASSET_VERSION = 'v8';
const _loader = new GLTFLoader();
const _cache = new Map(); // url -> { scene, rawSize, rawMin, measuredDeckTopY }
const _inflight = new Map(); // url -> Promise

export function withGlbCacheBust(url) { return !url ? url : (url.includes('?') ? url : `${url}?v=${GLB_ASSET_VERSION}`); }

function disposeObjectTree(root) {
  if (!root) return;
  root.traverse((obj) => {
    if (!obj.isMesh) return;
    obj.geometry?.dispose?.();
    (Array.isArray(obj.material) ? obj.material : [obj.material]).forEach((m) => {
      if (!m) return;
      for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap']) if (m[k] && !m[k].userData?.isSharedNeutralTex) m[k].dispose();
      m.dispose?.();
    });
  });
}

function touchLru(url, entry) {
  _cache.delete(url); _cache.set(url, entry);
  while (_cache.size > MAX_CACHE_ENTRIES) {
    const oldestKey = _cache.keys().next().value, oldest = _cache.get(oldestKey);
    _cache.delete(oldestKey); disposeObjectTree(oldest?.scene);
  }
}

function measureWoodDeckTopY(root) {
  let maxY = -Infinity;
  const box = new THREE.Box3();
  root.updateMatrixWorld(true);
  root.traverse((obj) => {
    if (!obj.isMesh) return;
    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
    const isWood = mats.some((m) => String(m?.name || '').toLowerCase() === 'wood_deck');
    if (!isWood) return;
    box.setFromObject(obj);
    if (Number.isFinite(box.max.y)) maxY = Math.max(maxY, box.max.y);
  });
  return Number.isFinite(maxY) ? maxY : null;
}

const WEATHERING_TEXTURES = ['map', 'roughnessMap', 'metalnessMap', 'normalMap', 'aoMap'];

/**
 * Strips baked rust, grime, and dust weathering maps from ISO container GLBs
 * for a crisp factory-new studio finish and smoother 60 FPS GPU rendering.
 */
export function stripContainerWeathering(root, specOrUrl = null) {
  if (!root) return root;
  sanitizeBakedIsoContainerMarkings(root, specOrUrl);
  let cleanBodyColor = null;
  root.traverse((obj) => {
    if (!obj.isMesh || !obj.material) return;
    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
    mats.forEach((m) => {
      if (!m) return;
      const n = String(m.name || '').toLowerCase();
      if (n === 'corten_paint' && m.color) cleanBodyColor = m.color.clone();
      else if (n === 'reefer_cladding' && !cleanBodyColor && m.color) cleanBodyColor = m.color.clone();
    });
  });

  root.traverse((obj) => {
    if (!obj.isMesh || !obj.material) return;
    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
    mats.forEach((m) => {
      if (!m) return;
      const n = String(m.name || '').toLowerCase();
      if (n === 'corten_paint') {
        for (const k of WEATHERING_TEXTURES) {
          if (m[k]) { m[k].dispose?.(); m[k] = null; }
        }
        m.roughness = 0.38;
        m.metalness = 0.25;
        m.userData.weatheringStripped = true;
        m.needsUpdate = true;
      } else if (n === 'reefer_cladding') {
        for (const k of ['map', 'roughnessMap', 'metalnessMap', 'aoMap']) {
          if (m[k]) { m[k].dispose?.(); m[k] = null; }
        }
        m.roughness = 0.28;
        m.metalness = 0.30;
        m.userData.weatheringStripped = true;
        m.needsUpdate = true;
      } else if (n === 'bare_wear') {
        for (const k of WEATHERING_TEXTURES) {
          if (m[k]) { m[k].dispose?.(); m[k] = null; }
        }
        if (cleanBodyColor && m.color) m.color.copy(cleanBodyColor);
        m.roughness = 0.38;
        m.metalness = 0.28;
        m.userData.weatheringStripped = true;
        m.needsUpdate = true;
      }
    });
  });
  return root;
}

function normalizeParsedGlb(rawScene, url = '') {
  const root = new THREE.Group();
  root.name = 'IsoContainerGlbRoot';
  root.add(rawScene);
  stripContainerWeathering(root, url);
  unifyGlbShaderSignatures(THREE, root, { deduplicateMaterials: false });
  decomposeHollowContainerMeshes(THREE, rawScene, /OpenTop|22U1|42U1|45U1|28U1/i.test(String(url)));

  // Align long axis to X if model was exported along Z
  const initBox = new THREE.Box3().setFromObject(root);
  const initSize = initBox.getSize(new THREE.Vector3());
  if (initSize.z > initSize.x * 1.15) {
    rawScene.rotation.y = Math.PI / 2;
    root.updateMatrixWorld(true);
  }

  const box = new THREE.Box3().setFromObject(root);
  const center = box.getCenter(new THREE.Vector3());
  const rawSize = box.getSize(new THREE.Vector3());

  // Center horizontally (0,0) and seat bottom flush at y = 0.000m
  rawScene.position.x -= center.x;
  rawScene.position.z -= center.z;
  rawScene.position.y -= box.min.y;
  root.updateMatrixWorld(true);

  const measuredDeckTopY = measureWoodDeckTopY(root);
  root.traverse((obj) => {
    if (!obj.isMesh) return;
    obj.castShadow = true;
    obj.receiveShadow = true;
    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
    mats.forEach((m) => {
      if (!m || m.transparent) return;
      const isCavity = /cavity_steel|inner_lining/i.test(String(m.name || ''));
      const sideDirty = m.side !== THREE.DoubleSide || m.shadowSide !== THREE.FrontSide;
      m.side = THREE.DoubleSide;
      m.shadowSide = THREE.FrontSide;
      if (isCavity) { m.polygonOffset = true; m.polygonOffsetFactor = 2; m.polygonOffsetUnits = 2; }
      if (sideDirty || isCavity) m.needsUpdate = true;
    });
  });
  return { scene: root, rawSize, rawMin: new THREE.Vector3(-rawSize.x / 2, 0, -rawSize.z / 2), measuredDeckTopY };
}

function cloneWithIsolatedMaterials(entry, { targetL, targetW, targetH, isWithTarp = false, hingeOverhangZ = 0, centerVertically = true } = {}) {
  const clone = entry.scene.clone(true);
  clone.traverse((obj) => {
    if (!obj.isMesh || !obj.material) return;
    if (Array.isArray(obj.material)) obj.material = obj.material.map((m) => m.clone());
    else obj.material = obj.material.clone();
    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
    mats.forEach((m) => {
      if (!m || m.transparent) return;
      const isCavity = /cavity_steel|inner_lining/i.test(String(m.name || ''));
      const sideDirty = m.side !== THREE.DoubleSide || m.shadowSide !== THREE.FrontSide;
      m.side = THREE.DoubleSide;
      m.shadowSide = THREE.FrontSide;
      if (isCavity) { m.polygonOffset = true; m.polygonOffsetFactor = 2; m.polygonOffsetUnits = 2; }
      if (sideDirty || isCavity) m.needsUpdate = true;
    });
    obj.castShadow = true;
    obj.receiveShadow = true;
  });

  // For WithTarp models, rawSize includes +8mm X / +31mm Z / +22mm Y outer draped tarp skirt
  // For OpenSide models (22G3/45G3), rawSize Z includes +28mm external side-door hinge gear
  const extraZ = (isWithTarp ? 0.031 : 0) + (Number(hingeOverhangZ) || 0);
  const refX = isWithTarp ? Math.max(0.1, entry.rawSize.x - 0.008) : entry.rawSize.x;
  const refY = isWithTarp ? Math.max(0.1, entry.rawSize.y - 0.022) : entry.rawSize.y;
  const refZ = extraZ > 0 ? Math.max(0.1, entry.rawSize.z - extraZ) : entry.rawSize.z;

  const sx = (targetL > 0.1 && refX > 0.1) ? (targetL / refX) : 1;
  const sy = (targetH > 0.1 && refY > 0.1) ? (targetH / refY) : 1;
  const sz = (targetW > 0.1 && refZ > 0.1) ? (targetW / refZ) : 1;
  clone.scale.set(sx, sy, sz);

  // SafeLift3D cargo local frame is centered vertically at [-H/2 .. +H/2]
  const finalH = (targetH > 0.1) ? targetH : (entry.rawSize.y * sy);
  clone.position.y = centerVertically ? (-finalH * 0.5) : 0;
  clone.updateMatrixWorld(true);

  const scaledDeckTopY = Number.isFinite(entry.measuredDeckTopY) ? (entry.measuredDeckTopY * sy) : null;
  clone.userData.hasPhysicalForkliftPockets = Boolean(entry.scene?.userData?.hasPhysicalForkliftPockets);
  clone.userData.isoMarkingAudit = entry.scene?.userData?.isoMarkingAudit || null;
  clone.userData.isoGlbMeta = {
    measuredDeckTopY: scaledDeckTopY,
    hasPhysicalForkliftPockets: clone.userData.hasPhysicalForkliftPockets,
    scale: { x: sx, y: sy, z: sz },
    rawSize: { x: entry.rawSize.x, y: entry.rawSize.y, z: entry.rawSize.z }
  };
  return { root: clone, measuredDeckTopY: scaledDeckTopY };
}

export function getCachedIsoContainerClone(url, opts = {}) {
  const entry = _cache.get(url);
  if (!entry) return null;
  touchLru(url, entry);
  return cloneWithIsolatedMaterials(entry, opts);
}

export async function loadIsoContainerGlb(url, opts = {}) {
  if (!url) return null;
  const hit = getCachedIsoContainerClone(url, opts);
  if (hit) return hit;

  let promise = _inflight.get(url);
  if (!promise) {
    emitLoadingSignal('begin', { delayMs: 120, phaseKey: 'decode' });
    promise = new Promise((resolve, reject) => {
      _loader.load(withGlbCacheBust(url), (gltf) => {
        try {
          emitLoadingSignal('phase', { phaseKey: 'mesh', pct: 65 });
          const entry = normalizeParsedGlb(gltf.scene, url);
          touchLru(url, entry);
          resolve(entry);
        } catch (err) { reject(err); }
      }, undefined, reject);
    }).finally(() => { _inflight.delete(url); emitLoadingSignal('finish'); });
    _inflight.set(url, promise);
  }

  const entry = await promise;
  return cloneWithIsolatedMaterials(entry, opts);
}

export function clearIsoContainerGlbCache() {
  for (const entry of _cache.values()) disposeObjectTree(entry?.scene);
  _cache.clear();
}
