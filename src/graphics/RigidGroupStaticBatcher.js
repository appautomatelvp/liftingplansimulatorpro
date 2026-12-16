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

const ZONE_SUFFIX_RX = /_(cab_up|fw_mid|head|deck_kp_pin|deck|low)(?:_\d+)?$/i;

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
  const clean = new geo.constructor();
  clean.setAttribute('position', base.attributes.position);
  if (base.attributes.normal) clean.setAttribute('normal', base.attributes.normal);
  if (base.attributes.uv) clean.setAttribute('uv', base.attributes.uv);
  base.dispose();
  clean.applyMatrix4(matrix);
  clean.computeBoundingBox();
  clean.computeBoundingSphere();
  return clean;
}

function boxVolume(box) {
  const dx = Math.max(0, box.max.x - box.min.x);
  const dy = Math.max(0, box.max.y - box.min.y);
  const dz = Math.max(0, box.max.z - box.min.z);
  return dx * dy * dz;
}

export function batchStaticSiblingMeshes(group, { THREE, excludeSet = new Set(), maxVolumeRatio = 1.28, additiveSlack = 0.015, allowWheelTrim = false, allowStaticVehicleParts = false } = {}) {
  if (!THREE || !group) return { batchedGroups: 0, mergedMeshes: 0 };
  group.updateMatrixWorld?.(true);
  const buckets = new Map();

  for (let i = 0; i < group.children.length; i++) {
    const child = group.children[i];
    if (!isStaticBatchCandidate(child, excludeSet, allowWheelTrim, allowStaticVehicleParts)) continue;
    child.updateMatrix();
    const bKey = `${resolveStructuralBatchZone(child)}|${child.geometry.attributes.uv ? 1 : 0}`;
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
    const prepared = [];
    for (let i = 0; i < items.length; i++) {
      const m = items[i];
      if (m.castShadow) anyCast = true;
      if (m.receiveShadow) anyRecv = true;
      prepared.push(prepareCompatibleNonIndexed(THREE, m.geometry, m.matrix));
    }
    const mergedGeo = mergeGeometries(prepared, false);
    prepared.forEach((g) => g.dispose());
    if (!mergedGeo) return;
    mergedGeo.computeBoundingBox();
    mergedGeo.computeBoundingSphere();
    const mergedMesh = new THREE.Mesh(mergedGeo, material);
    mergedMesh.name = `${group.name || 'StaticGroup'}_Batched_${batchedGroups}`;
    mergedMesh.castShadow = anyCast;
    mergedMesh.receiveShadow = anyRecv;
    mergedMesh.userData = { isBatchedStatic: true, mergedFromCount: items.length, noCADEdge: true };
    items.forEach((m) => {
      group.remove(m);
      if (!m.userData?.isSharedTransportCache) m.geometry?.dispose?.();
    });
    group.add(mergedMesh);
    batchedGroups += 1;
    mergedMeshes += items.length;
  };

  const processBucket = (material, items) => {
    if (items.length < 2) return;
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
