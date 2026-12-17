// @purpose: Batch static sibling meshes sharing identical materials with strict OBB union-volume safety guard (<= 1.28x sum)
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { dequantizeGeometryToFloat32 } from './WheelAssemblyIslandExtractor.js';

const DYNAMIC_OR_DEFORM_RX = /twistlock|flipper|rotary|pin|wheel|tire|rim|hub|bellow|leaf|rod|arm|chain|door|hinge|wall|tipper|ramp|hook|sheave|rope|cable|sling|dunnage|dent|deform|carriage|dropbox|headblock|cargo|container|marker|decal|stencil|padeye/i;
const VEHICLE_DYNAMIC_RX = /twistlock|flipper|rotary|bellow|leaf|tipper|dent|deform|marker|decal|stencil|padeye/i;

export function collectDynamicExcludeSet(rootOrEntries, targetSet = new Set()) {
  const visit = (item) => {
    if (!item) return;
    if (Array.isArray(item)) { item.forEach(visit); return; }
    if (item.isObject3D || typeof item.traverse === 'function') {
      item.traverse((o) => targetSet.add(o));
      return;
    }
    if (typeof item === 'object') {
      if (item.grp || item.root || item.group || item.rotaryPivot || item.landingPin || item.lockFlag) {
        visit(item.grp || item.root || item.group);
        visit(item.rotaryPivot);
        visit(item.landingPin);
        visit(item.lockFlag);
        return;
      }
      Object.values(item).forEach(visit);
    }
  };
  visit(rootOrEntries);
  return targetSet;
}

const ZONE_SUFFIX_RX = /_(cab_up|fw_mid|head|deck_kp_pin|deck|low_r|low_f|low)(?:_\d+)?$/i;

function resolveStructuralBatchZone(obj) {
  if (obj?.userData?.batchZone) return String(obj.userData.batchZone);
  const m = ZONE_SUFFIX_RX.exec(String(obj?.name || ''));
  return m ? m[1].toLowerCase() : 'default';
}

function isStaticBatchCandidate(obj, excludeSet, allowWheelTrim = false, allowStaticVehicleParts = false) {
  if (!obj || !obj.isMesh || !obj.visible || excludeSet.has(obj)) return false;
  if (obj.isInstancedMesh || obj.isSkinnedMesh || obj.morphTargetInfluences) return false;
  if (obj.userData?.noBatch || obj.userData?.isMicroLodDetail || obj.userData?.isDentable) return false;
  if (obj.userData?.isWheelAssemblyMesh || obj.userData?.wheelAssemblyId != null || obj.userData?.isBatchedStatic) return false;
  if (Array.isArray(obj.material)) return false;
  if (!obj.material || !obj.geometry?.attributes?.position) return false;
  if (allowWheelTrim && obj.userData?.isFleetWheelDetail) return true;
  const rx = allowStaticVehicleParts ? VEHICLE_DYNAMIC_RX : DYNAMIC_OR_DEFORM_RX;
  if (rx.test(String(obj.name || ''))) return false;
  return true;
}

function prepareCompatibleNonIndexed(THREE, geo, matrix) {
  const base = geo.index ? geo.toNonIndexed() : geo.clone();
  dequantizeGeometryToFloat32(THREE, base);
  if (!base.attributes.normal) base.computeVertexNormals();
  const clean = new THREE.BufferGeometry();
  clean.setAttribute('position', base.attributes.position);
  if (base.attributes.normal) clean.setAttribute('normal', base.attributes.normal);
  if (base.attributes.uv) clean.setAttribute('uv', base.attributes.uv);
  if (base.attributes.uv1) clean.setAttribute('uv1', base.attributes.uv1);
  base.dispose();
  clean.applyMatrix4(matrix);
  return clean;
}

const _batchedGeoCache = new Map();
function touchBatchCache(key, entry) {
  if (!key) return;
  if (_batchedGeoCache.size >= 128) _batchedGeoCache.delete(_batchedGeoCache.keys().next().value);
  _batchedGeoCache.set(key, entry);
}

function boxVolume(box) {
  const dx = Math.max(0, box.max.x - box.min.x);
  const dy = Math.max(0, box.max.y - box.min.y);
  const dz = Math.max(0, box.max.z - box.min.z);
  return dx * dy * dz;
}

export function batchStaticSiblingMeshes(group, { THREE, excludeSet = new Set(), maxVolumeRatio = 1.28, additiveSlack = 0.015, allowWheelTrim = false, allowStaticVehicleParts = false, preserveSubMeshBoxes = false, cacheScope = '' } = {}) {
  if (!THREE || !group) return { batchedGroups: 0, mergedMeshes: 0 };
  group.updateMatrixWorld?.(true);
  const buckets = new Map();

  for (let i = 0; i < group.children.length; i++) {
    const child = group.children[i];
    if (!isStaticBatchCandidate(child, excludeSet, allowWheelTrim, allowStaticVehicleParts)) continue;
    child.updateMatrix();
    const zone = resolveStructuralBatchZone(child);
    const bKey = `${zone}|${child.geometry.attributes.uv ? 1 : 0}|${child.geometry.attributes.uv1 ? 1 : 0}`;
    let matBuckets = buckets.get(child.material);
    if (!matBuckets) {
      matBuckets = new Map();
      buckets.set(child.material, matBuckets);
    }
    let arr = matBuckets.get(bKey);
    if (!arr) { arr = []; matBuckets.set(bKey, arr); }
    arr.push(child);
  }

  let batchedGroups = 0;
  let mergedMeshes = 0;

  const mergeCluster = (material, items) => {
    if (items.length < 2) return;
    let anyCast = false, anyRecv = false;
    for (let i = 0; i < items.length; i++) {
      if (items[i].castShadow) anyCast = true;
      if (items[i].receiveShadow) anyRecv = true;
    }
    const zone = resolveStructuralBatchZone(items[0]);
    const zoneTag = zone && zone !== 'default' ? `_${zone}` : '';
    const cKey = cacheScope ? `${cacheScope}|S|${group.name}|${zone}|${material.name || ''}|${items.length}|${items[0].name}|${items[items.length - 1].name}` : '';
    let cached = cKey ? _batchedGeoCache.get(cKey) : null;
    if (!cached) {
      const prepared = [];
      const subMeshLocalBoxes = preserveSubMeshBoxes ? [] : null;
      for (let i = 0; i < items.length; i++) {
        const m = items[i];
        if (subMeshLocalBoxes) {
          if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
          if (m.geometry.boundingBox) subMeshLocalBoxes.push({ name: m.name || 'part', box: new THREE.Box3().copy(m.geometry.boundingBox).applyMatrix4(m.matrix) });
        }
        prepared.push(prepareCompatibleNonIndexed(THREE, m.geometry, m.matrix));
      }
      const mergedGeo = mergeGeometries(prepared, false);
      prepared.forEach((g) => g.dispose());
      if (!mergedGeo) return;
      mergedGeo.computeBoundingBox(); mergedGeo.computeBoundingSphere();
      cached = { geo: mergedGeo, subMeshLocalBoxes };
      touchBatchCache(cKey, cached);
    }
    const mergedMesh = new THREE.Mesh(cached.geo, material);
    mergedMesh.name = `${group.name || 'StaticGroup'}${zoneTag}_Batched_${batchedGroups}`;
    mergedMesh.castShadow = anyCast; mergedMesh.receiveShadow = anyRecv;
    mergedMesh.userData = { isBatchedStatic: true, mergedFromCount: items.length, noCADEdge: true, isSharedTransportCache: Boolean(cKey) };
    if (cached.subMeshLocalBoxes?.length) mergedMesh.userData.subMeshLocalBoxes = cached.subMeshLocalBoxes;
    mergedMesh.updateMatrix(); mergedMesh.matrixAutoUpdate = false;
    items.forEach((m) => { group.remove(m); if (!m.userData?.isSharedTransportCache) m.geometry?.dispose?.(); });
    group.add(mergedMesh);
    batchedGroups += 1; mergedMeshes += items.length;
  };

  const processBucket = (material, items) => {
    if (items.length < 2) return;
    if (preserveSubMeshBoxes) { mergeCluster(material, items); return; }
    const clusters = [];
    for (let i = 0; i < items.length; i++) {
      const m = items[i];
      if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
      if (!m.geometry.boundingBox) return;
      const box = new THREE.Box3().copy(m.geometry.boundingBox).applyMatrix4(m.matrix);
      clusters.push({ items: [m], box, vol: boxVolume(box) });
    }
    const uBox = new THREE.Box3();
    let mergedAny = true;
    while (mergedAny && clusters.length > 1) {
      mergedAny = false;
      for (let i = 0; i < clusters.length; i++) {
        for (let j = i + 1; j < clusters.length; j++) {
          uBox.copy(clusters[i].box).union(clusters[j].box);
          if (boxVolume(uBox) <= maxVolumeRatio * (clusters[i].vol + clusters[j].vol) + additiveSlack) {
            clusters[i].items.push(...clusters[j].items);
            clusters[i].box.copy(uBox);
            clusters[i].vol += clusters[j].vol;
            clusters.splice(j, 1);
            mergedAny = true;
            break;
          }
        }
        if (mergedAny) break;
      }
    }
    for (let c = 0; c < clusters.length; c++) mergeCluster(material, clusters[c].items);
  };

  buckets.forEach((matBuckets, material) => {
    matBuckets.forEach((items) => processBucket(material, items));
  });
  return { batchedGroups, mergedMeshes };
}

export function batchWheelAndSuspensionGroups(THREE, { wheelsGroup = null, chassisSprungGroup = null, excludeSet = new Set(), cacheScope = '' } = {}) {
  if (!THREE) return { batchedGroups: 0, mergedMeshes: 0 };
  let batchedGroups = 0, mergedMeshes = 0;
  for (const host of [wheelsGroup, chassisSprungGroup]) {
    if (!host?.children) continue;
    for (const sub of host.children) {
      if (/^Suspension(?:Un)?sprung_/i.test(sub?.name || '')) {
        const res = batchStaticSiblingMeshes(sub, { THREE, excludeSet, preserveSubMeshBoxes: true, allowStaticVehicleParts: true, cacheScope });
        batchedGroups += res.batchedGroups; mergedMeshes += res.mergedMeshes;
      }
    }
  }
  if (wheelsGroup?.children?.length) {
    wheelsGroup.updateMatrixWorld?.(true);
    const wBuckets = new Map();
    for (const m of wheelsGroup.children) {
      if (!m?.isMesh || !m.visible || excludeSet.has(m) || m.isInstancedMesh || Array.isArray(m.material) || !m.material || !m.geometry?.attributes?.position) continue;
      m.updateMatrix();
      const ud = m.userData || {};
      const wKey = `${ud.axleIndex ?? 'na'}|${ud.wheelSide || 'C'}|${ud.wheelPartRole || 'part'}|${ud.isCoaxialRim === false ? 0 : 1}|${m.geometry.attributes.uv ? 1 : 0}|${m.geometry.attributes.uv1 ? 1 : 0}`;
      let matMap = wBuckets.get(m.material);
      if (!matMap) { matMap = new Map(); wBuckets.set(m.material, matMap); }
      let arr = matMap.get(wKey);
      if (!arr) { arr = []; matMap.set(wKey, arr); }
      arr.push(m);
    }
    wBuckets.forEach((matMap, material) => {
      matMap.forEach((items, wKey) => {
        if (items.length < 2) return;
        const wcKey = cacheScope ? `${cacheScope}|W|${wKey}|${items.length}|${items[0].name}` : '';
        let mergedGeo = wcKey ? _batchedGeoCache.get(wcKey)?.geo : null;
        if (!mergedGeo) {
          const prepared = items.map((m) => prepareCompatibleNonIndexed(THREE, m.geometry, m.matrix));
          mergedGeo = mergeGeometries(prepared, false);
          prepared.forEach((g) => g.dispose());
          if (!mergedGeo) return;
          mergedGeo.computeBoundingBox(); mergedGeo.computeBoundingSphere();
          touchBatchCache(wcKey, { geo: mergedGeo });
        }
        const merged = new THREE.Mesh(mergedGeo, material);
        merged.name = `${wheelsGroup.name || 'Wheels'}_Batched_${batchedGroups}`;
        merged.castShadow = items.some((x) => x.castShadow); merged.receiveShadow = true;
        merged.userData = { ...(items[0].userData || {}), isBatchedStatic: true, mergedFromCount: items.length, noCADEdge: true, isSharedTransportCache: Boolean(wcKey) };
        merged.updateMatrix(); merged.matrixAutoUpdate = false;
        items.forEach((m) => { wheelsGroup.remove(m); if (!m.userData?.isSharedTransportCache) m.geometry?.dispose?.(); });
        wheelsGroup.add(merged);
        batchedGroups += 1; mergedMeshes += items.length;
      });
    });
  }
  return { batchedGroups, mergedMeshes };
}
