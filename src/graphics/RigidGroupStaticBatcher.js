// @purpose: Batch static sibling meshes sharing identical materials with strict OBB union-volume safety guard (<= 1.28x sum)
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const DYNAMIC_OR_DEFORM_RX = /twistlock|flipper|rotary|pin|wheel|tire|rim|hub|bellow|leaf|rod|arm|chain|door|hinge|wall|tipper|ramp|hook|sheave|rope|cable|sling|dunnage|dent|deform|carriage|dropbox|headblock|cargo|container|marker|decal|stencil|padeye/i;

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

function isStaticBatchCandidate(obj, excludeSet) {
  if (!obj || !obj.isMesh || !obj.visible || excludeSet.has(obj)) return false;
  if (obj.isInstancedMesh || obj.isSkinnedMesh || obj.morphTargetInfluences) return false;
  if (obj.userData?.noBatch || obj.userData?.isMicroLodDetail || obj.userData?.isDentable) return false;
  if (obj.userData?.isWheelAssemblyMesh || obj.userData?.wheelAssemblyId != null || obj.userData?.isBatchedStatic) return false;
  if (Array.isArray(obj.material)) return false;
  if (!obj.material || !obj.geometry?.attributes?.position) return false;
  if (DYNAMIC_OR_DEFORM_RX.test(String(obj.name || ''))) return false;
  return true;
}

function prepareCompatibleNonIndexed(geo, matrix) {
  const base = geo.index ? geo.toNonIndexed() : geo.clone();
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

export function batchStaticSiblingMeshes(group, { THREE, excludeSet = new Set(), maxVolumeRatio = 1.28, additiveSlack = 0.015 } = {}) {
  if (!THREE || !group) return { batchedGroups: 0, mergedMeshes: 0 };
  group.updateMatrixWorld?.(true);
  const buckets = new Map();

  for (let i = 0; i < group.children.length; i++) {
    const child = group.children[i];
    if (!isStaticBatchCandidate(child, excludeSet)) continue;
    child.updateMatrix();
    const hasUv = Boolean(child.geometry.attributes.uv);
    let matBuckets = buckets.get(child.material);
    if (!matBuckets) {
      matBuckets = { uv: [], noUv: [] };
      buckets.set(child.material, matBuckets);
    }
    (hasUv ? matBuckets.uv : matBuckets.noUv).push(child);
  }

  let batchedGroups = 0;
  let mergedMeshes = 0;

  const processBucket = (material, items) => {
    if (items.length < 2) return;
    const unionBox = new THREE.Box3();
    const itemBox = new THREE.Box3();
    let sumVol = 0;
    const prepared = [];
    for (let i = 0; i < items.length; i++) {
      const m = items[i];
      if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
      if (!m.geometry.boundingBox) return;
      itemBox.copy(m.geometry.boundingBox).applyMatrix4(m.matrix);
      sumVol += boxVolume(itemBox);
      unionBox.union(itemBox);
    }
    const unionVol = boxVolume(unionBox);
    if (unionVol > maxVolumeRatio * sumVol + additiveSlack) return;

    let anyCast = false;
    let anyRecv = false;
    for (let i = 0; i < items.length; i++) {
      const m = items[i];
      if (m.castShadow) anyCast = true;
      if (m.receiveShadow) anyRecv = true;
      prepared.push(prepareCompatibleNonIndexed(m.geometry, m.matrix));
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
    mergedMesh.userData = {
      isBatchedStatic: true,
      mergedFromCount: items.length,
      noCADEdge: true
    };
    items.forEach((m) => {
      group.remove(m);
      if (!m.userData?.isSharedTransportCache) m.geometry?.dispose?.();
    });
    group.add(mergedMesh);
    batchedGroups += 1;
    mergedMeshes += items.length;
  };

  buckets.forEach((matBuckets, material) => {
    processBucket(material, matBuckets.uv);
    processBucket(material, matBuckets.noUv);
  });
  return { batchedGroups, mergedMeshes };
}
