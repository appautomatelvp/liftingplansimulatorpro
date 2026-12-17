// @purpose: Chia nhóm mặt tam giác thuần túy (0 dịch đỉnh, 0 xóa/bóp méo biên bao) theo vùng kết cấu root-space chuẩn SI (+Y lên, +Z trước) cho Đầu kéo, Rơ-moóc & Container ISO
import { dequantizeGeometryToFloat32 } from './WheelAssemblyIslandExtractor.js';

function splitMeshByRootTriBuckets(THREE, rootObj, mesh, classifyRootTri) {
  const geo = dequantizeGeometryToFloat32(THREE, mesh?.geometry);
  if (!geo?.attributes?.position) return false;
  const pos = geo.attributes.position;
  const idxAttr = geo.index;
  const triCount = idxAttr ? Math.floor(idxAttr.count / 3) : Math.floor(pos.count / 3);
  if (triCount < 2 || triCount > 150000) return false;

  const invRoot = new THREE.Matrix4().copy(rootObj.matrixWorld).invert();
  const toRoot = new THREE.Matrix4().multiplyMatrices(invRoot, mesh.matrixWorld);
  const v0 = new THREE.Vector3(), v1 = new THREE.Vector3(), v2 = new THREE.Vector3();
  const buckets = new Map();
  const rootPos = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    v0.fromBufferAttribute(pos, i).applyMatrix4(toRoot);
    rootPos[i * 3] = v0.x; rootPos[i * 3 + 1] = v0.y; rootPos[i * 3 + 2] = v0.z;
  }

  for (let t = 0; t < triCount; t++) {
    const i0 = idxAttr ? idxAttr.getX(t * 3) : t * 3;
    const i1 = idxAttr ? idxAttr.getX(t * 3 + 1) : t * 3 + 1;
    const i2 = idxAttr ? idxAttr.getX(t * 3 + 2) : t * 3 + 2;
    v0.set(rootPos[i0 * 3], rootPos[i0 * 3 + 1], rootPos[i0 * 3 + 2]);
    v1.set(rootPos[i1 * 3], rootPos[i1 * 3 + 1], rootPos[i1 * 3 + 2]);
    v2.set(rootPos[i2 * 3], rootPos[i2 * 3 + 1], rootPos[i2 * 3 + 2]);
    const key = classifyRootTri(v0, v1, v2);
    let arr = buckets.get(key);
    if (!arr) { arr = []; buckets.set(key, arr); }
    arr.push(i0, i1, i2);
  }
  if (buckets.size <= 1) return false;

  const parent = mesh.parent;
  if (!parent) return false;
  const attrNames = Object.keys(geo.attributes);
  const group = new THREE.Group();
  group.name = `${mesh.name || 'SplitMesh'}_Parts`;
  group.position.copy(mesh.position);
  group.quaternion.copy(mesh.quaternion);
  group.scale.copy(mesh.scale);
  group.userData = { ...mesh.userData };

  for (const [key, tris] of buckets.entries()) {
    const subGeo = new THREE.BufferGeometry();
    const vCount = tris.length;
    for (const aName of attrNames) {
      const src = geo.attributes[aName];
      const itemSize = src.itemSize, outArr = new Float32Array(vCount * itemSize), sArr = src.array instanceof Float32Array ? src.array : null;
      if (sArr) {
        for (let k = 0; k < vCount; k++) {
          const sb = tris[k] * itemSize, db = k * itemSize;
          for (let d = 0; d < itemSize; d++) outArr[db + d] = sArr[sb + d];
        }
      } else {
        for (let k = 0; k < vCount; k++) {
          const vi = tris[k], base = k * itemSize;
          if (itemSize === 2) { outArr[base] = src.getX(vi); outArr[base + 1] = src.getY(vi); }
          else if (itemSize === 3) {
            let x = src.getX(vi), y = src.getY(vi), z = src.getZ(vi);
            if (aName === 'normal') { const len = Math.hypot(x, y, z); if (len > 1e-6) { x /= len; y /= len; z /= len; } }
            outArr[base] = x; outArr[base + 1] = y; outArr[base + 2] = z;
          }
          else if (itemSize === 4) { outArr[base] = src.getX(vi); outArr[base + 1] = src.getY(vi); outArr[base + 2] = src.getZ(vi); outArr[base + 3] = src.getW(vi); }
          else { outArr[base] = src.getX(vi); }
        }
      }
      subGeo.setAttribute(aName, new THREE.BufferAttribute(outArr, itemSize));
    }
    subGeo.computeBoundingBox();
    subGeo.computeBoundingSphere();
    const subMesh = new THREE.Mesh(subGeo, mesh.material);
    subMesh.name = `${mesh.name || 'part'}_${key}`;
    subMesh.castShadow = mesh.castShadow;
    subMesh.receiveShadow = mesh.receiveShadow;
    subMesh.userData = { ...mesh.userData };
    group.add(subMesh);
  }

  parent.add(group);
  parent.remove(mesh);
  geo.dispose?.();
  return true;
}

function getRootSpaceMeshBox(THREE, rootObj, mesh) {
  if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
  const invRoot = new THREE.Matrix4().copy(rootObj.matrixWorld).invert();
  const toRoot = new THREE.Matrix4().multiplyMatrices(invRoot, mesh.matrixWorld);
  return mesh.geometry.boundingBox.clone().applyMatrix4(toRoot);
}

/** Partitions L-shaped tractor meshes into cab_up_*, fw_mid_*, and low_* without mutating any vertex. */
export function decomposeTractorMeshes(THREE, tractorRoot) {
  if (!THREE || !tractorRoot) return 0;
  tractorRoot.updateMatrixWorld(true);
  const targets = [], sz = new THREE.Vector3();
  let gMinZ = Infinity, gMaxZ = -Infinity;
  tractorRoot.traverse((o) => {
    if (!o.isMesh || !o.geometry) return;
    const rb = getRootSpaceMeshBox(THREE, tractorRoot, o);
    rb.getSize(sz);
    if (rb.min.z < gMinZ) gMinZ = rb.min.z;
    if (rb.max.z > gMaxZ) gMaxZ = rb.max.z;
    if (!o.userData?.isIntactWheelAssembly && (sz.y > 0.60 || Math.max(sz.x, sz.z) > 1.4)) targets.push({ mesh: o });
  });
  const spanZ = Math.max(0.5, gMaxZ - gMinZ), nZ = 4;
  let splitCount = 0;
  for (const { mesh } of targets) {
    const ok = splitMeshByRootTriBuckets(THREE, tractorRoot, mesh, (v0, v1, v2) => {
      const tMinY = Math.min(v0.y, v1.y, v2.y), tMaxY = Math.max(v0.y, v1.y, v2.y);
      const cz = (v0.z + v1.z + v2.z) / 3;
      const zi = Math.min(nZ - 1, Math.max(0, Math.floor(((cz - gMinZ) / spanZ) * nZ)));
      if (tMaxY > 1.32) return `cab_up_${zi}`;
      if (tMinY >= 0.88) return `fw_mid_${zi}`;
      return `low_${zi}`;
    });
    if (ok) splitCount++;
  }
  return splitCount;
}

/** Partitions trailer meshes into kp_pin, head_*, deck_*, and intact unsprung low_* without slicing tires or mutating vertices. */
export function decomposeTrailerMeshes(THREE, trailerRoot, deckY = 1.48) {
  if (!THREE || !trailerRoot) return 0;
  trailerRoot.updateMatrixWorld(true);
  const targets = [], sz = new THREE.Vector3();
  let gMinZ = Infinity, gMaxZ = -Infinity;
  trailerRoot.traverse((o) => {
    if (!o.isMesh || !o.geometry) return;
    const rb = getRootSpaceMeshBox(THREE, trailerRoot, o);
    rb.getSize(sz);
    if (rb.min.z < gMinZ) gMinZ = rb.min.z;
    if (rb.max.z > gMaxZ) gMaxZ = rb.max.z;
    if (!o.userData?.isIntactWheelAssembly && (sz.y > 0.60 || Math.max(sz.x, sz.z) > 2.4)) targets.push({ mesh: o });
  });
  const spanZ = Math.max(0.5, gMaxZ - gMinZ), nZ = 6;
  const headY = Math.max(1.52, (Number(deckY) || 1.48) + 0.06);
  let splitCount = 0;
  for (const { mesh } of targets) {
    const ok = splitMeshByRootTriBuckets(THREE, trailerRoot, mesh, (v0, v1, v2) => {
      const tMinY = Math.min(v0.y, v1.y, v2.y), tMaxY = Math.max(v0.y, v1.y, v2.y);
      const maxAbsX = Math.max(Math.abs(v0.x), Math.abs(v1.x), Math.abs(v2.x));
      const cz = (v0.z + v1.z + v2.z) / 3;
      if (maxAbsX < 0.20 && tMinY > 0.68 && tMaxY < (Number(deckY) || 1.48) && cz > gMaxZ - 2.6) {
        return 'deck_kp_pin';
      }
      const zi = Math.min(nZ - 1, Math.max(0, Math.floor(((cz - gMinZ) / spanZ) * nZ)));
      if (tMinY >= 1.18 && tMaxY > headY) return `head_${zi}`;
      if (tMinY < 0.86) return `low_${zi}`;
      return `deck_${zi}`;
    });
    if (ok) splitCount++;
  }
  return splitCount;
}

/** Splits Corner_Castings_Mesh into 8 true 178mm octants & hollow OpenTop shells into 5 true slabs in root-space. */
export function decomposeHollowContainerMeshes(THREE, containerRoot, isOpenTop = false) {
  if (!THREE || !containerRoot) return 0;
  containerRoot.updateMatrixWorld(true);
  const targets = [], sz = new THREE.Vector3();
  containerRoot.traverse((o) => {
    if (!o.isMesh || !o.geometry) return;
    const nm = String(o.name || '');
    const rb = getRootSpaceMeshBox(THREE, containerRoot, o);
    rb.getSize(sz);
    if (/corner_casting/i.test(nm) && Math.max(sz.x, sz.z) > 2.0) targets.push({ mesh: o, mode: 'octants', rb });
    else if (isOpenTop && Math.max(sz.x, sz.z) > 3.5 && sz.y > 1.2 && !/tarp|bow|door|seal|decal/i.test(nm)) targets.push({ mesh: o, mode: 'hollow5', rb });
  });
  let splitCount = 0;
  for (const { mesh, mode, rb } of targets) {
    const cx0 = (rb.min.x + rb.max.x) * 0.5, cy0 = (rb.min.y + rb.max.y) * 0.5, cz0 = (rb.min.z + rb.max.z) * 0.5;
    const hx = (rb.max.x - rb.min.x) * 0.5, hy = (rb.max.y - rb.min.y) * 0.5, hz = (rb.max.z - rb.min.z) * 0.5;
    if (mode === 'octants') {
      if (splitMeshByRootTriBuckets(THREE, containerRoot, mesh, (v0, v1, v2) => {
        const x = (v0.x + v1.x + v2.x) / 3, y = (v0.y + v1.y + v2.y) / 3, z = (v0.z + v1.z + v2.z) / 3;
        return `c${x >= cx0 ? 1 : 0}${y >= cy0 ? 1 : 0}${z >= cz0 ? 1 : 0}`;
      })) splitCount++;
    } else {
      const longIsX = hx >= hz;
      if (splitMeshByRootTriBuckets(THREE, containerRoot, mesh, (v0, v1, v2) => {
        const x = (v0.x + v1.x + v2.x) / 3, y = (v0.y + v1.y + v2.y) / 3, z = (v0.z + v1.z + v2.z) / 3;
        const dx = (x - cx0) / Math.max(0.1, hx), dy = (y - cy0) / Math.max(0.1, hy), dz = (z - cz0) / Math.max(0.1, hz);
        if (dy < -0.78) return 'floor';
        if (longIsX) return Math.abs(dz) > 0.72 ? (dz >= 0 ? 'wall_posZ' : 'wall_negZ') : (dx >= 0 ? 'wall_posX' : 'wall_negX');
        return Math.abs(dx) > 0.72 ? (dx >= 0 ? 'wall_posX' : 'wall_negX') : (dz >= 0 ? 'wall_posZ' : 'wall_negZ');
      })) splitCount++;
    }
  }
  return splitCount;
}

/** Pure read-only no-op (v9.1 ISO-Datum SSOT forbids post-bake mesh-only vertex crushing; clearance is guaranteed by 4-Gate SSOT). */
export function enforceTractorRearUnderClearance(_THREE, tractorObj, trailerObj) {
  tractorObj?.updateMatrixWorld?.(true);
  trailerObj?.updateMatrixWorld?.(true);
  return 0;
}
