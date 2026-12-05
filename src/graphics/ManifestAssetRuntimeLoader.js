// @purpose: Bộ nạp tài sản chuẩn Lego (model.glb + manifest.json) vào /app/ từ URL hoặc kho IndexedDB của Xưởng /studio/, gắn thẻ vật liệu dent_*/fragile_* & cổng nối PORT_* 0mm xuyên

import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { validateAssetManifest } from '../core/AssetManifestSchema.js';
import { buildCollidersFromAssetManifest } from '../core/physics-world/RiggingCompoundColliders.js';
import { normalizeLegacyRiggingId } from '../core/NeutralBrandAliases.js';

const STUDIO_DB_NAME = 'SafeLift3D_StudioAssets';
const STUDIO_STORE_NAME = 'assets';

function openStudioDb() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(STUDIO_DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STUDIO_STORE_NAME)) {
        db.createObjectStore(STUDIO_STORE_NAME, { keyPath: 'assetId' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function saveStudioAssetToIndexedDb(manifest, glbArrayBuffer) {
  const check = validateAssetManifest(manifest);
  if (!check.valid) throw new Error(`Manifest không hợp lệ: ${check.errors.join('; ')}`);
  const db = await openStudioDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STUDIO_STORE_NAME, 'readwrite');
    tx.objectStore(STUDIO_STORE_NAME).put({
      assetId: manifest.assetId,
      manifest,
      glbBuffer: glbArrayBuffer,
      updatedAt: Date.now()
    });
    tx.oncomplete = () => resolve(manifest.assetId);
    tx.onerror = () => reject(tx.error);
  });
}

export async function listStudioAssetsFromIndexedDb() {
  try {
    const db = await openStudioDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STUDIO_STORE_NAME, 'readonly');
      const req = tx.objectStore(STUDIO_STORE_NAME).getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });
  } catch (err) {
    console.error('❌ [ManifestAssetRuntimeLoader - listStudioAssetsFromIndexedDb]: không đọc được kho Studio', err);
    return [];
  }
}

function matchGlobPattern(name, pattern) {
  const esc = String(pattern || '').replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*');
  return new RegExp(`^${esc}$`, 'i').test(String(name || ''));
}

export function applyManifestMetadataToObject3D(root, manifest) {
  const check = validateAssetManifest(manifest);
  if (!check.valid) throw new Error(`Manifest không hợp lệ: ${check.errors.join('; ')}`);

  const overrides = Array.isArray(manifest.materialOverrides) ? manifest.materialOverrides : [];
  root.traverse((child) => {
    if (!child.isMesh) return;
    child.castShadow = true;
    child.receiveShadow = true;
    const matched = overrides.find((o) => matchGlobPattern(child.name, o.meshPattern));
    if (matched) {
      child.userData.materialClass = matched.materialClass;
      child.userData.yieldStrengthMPa = matched.yieldStrengthMPa || 250;
      child.userData.deformable = Boolean(matched.deformable);
      child.userData.detachable = Boolean(matched.detachable);
      if (Number.isFinite(matched.breakForceT)) child.userData.breakForceT = matched.breakForceT;
    }
  });

  const anchors = manifest.ports.map((p) => ({
    id: p.id,
    type: p.type,
    gender: p.gender,
    localPos: new THREE.Vector3(p.position[0], p.position[1], p.position[2]),
    pullAxis: new THREE.Vector3(p.pullAxis[0], p.pullAxis[1], p.pullAxis[2]).normalize(),
    bearingRadiusMm: p.bearingRadiusMm || 0,
    pinDiaMm: p.pinDiaMm,
    holeDiaMm: p.holeDiaMm,
    wllT: p.wllT,
    jointType: p.jointType || 'ball_socket'
  }));

  const colliders = buildCollidersFromAssetManifest(manifest);
  root.userData.assetManifest = manifest;
  root.userData.anchors = anchors;
  root.userData.compoundColliders = colliders;
  root.userData.neutralAssetId = normalizeLegacyRiggingId(manifest.assetId);
  return { root, manifest, anchors, colliders };
}

export async function loadManifestAssetFromBuffer(manifest, glbBuffer) {
  const loader = new GLTFLoader();
  const gltf = await new Promise((resolve, reject) => {
    loader.parse(glbBuffer, '', resolve, reject);
  });
  const root = gltf.scene || new THREE.Group();
  root.name = manifest.assetId;
  return applyManifestMetadataToObject3D(root, manifest);
}

export async function loadManifestAssetFromUrl(manifestUrl) {
  try {
    const res = await fetch(manifestUrl);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const manifest = await res.json();
    const baseDir = manifestUrl.slice(0, manifestUrl.lastIndexOf('/') + 1);
    const glbRes = await fetch(`${baseDir}${manifest.glbFile}`);
    if (!glbRes.ok) throw new Error(`GLB HTTP ${glbRes.status}`);
    const buf = await glbRes.arrayBuffer();
    return await loadManifestAssetFromBuffer(manifest, buf);
  } catch (err) {
    console.error('❌ [ManifestAssetRuntimeLoader - loadManifestAssetFromUrl]: lỗi nạp tài sản manifest', err);
    throw err;
  }
}
