// @purpose: Tách lưới GLB lõm/chữ L theo tọa độ root-space chuẩn SI (+Y lên, +Z trước) cho Đầu kéo, Rơ-moóc, Corner Castings 8 góc & vỏ 5 mặt Open Top (0 hộp rỗng bao không khí)

function splitMeshByRootBuckets(THREE, rootObj, mesh, classifyRootPt) {
  const geo = mesh?.geometry;
  if (!geo?.attributes?.position) return false;
  const pos = geo.attributes.position;
  const idxAttr = geo.index;
  const triCount = idxAttr ? Math.floor(idxAttr.count / 3) : Math.floor(pos.count / 3);
  if (triCount < 2 || triCount > 150000) return false;

  const invRoot = new THREE.Matrix4().copy(rootObj.matrixWorld).invert();
  const toRoot = new THREE.Matrix4().multiplyMatrices(invRoot, mesh.matrixWorld);
  const v0 = new THREE.Vector3(), v1 = new THREE.Vector3(), v2 = new THREE.Vector3();
  const buckets = new Map();

  for (let t = 0; t < triCount; t++) {
    const i0 = idxAttr ? idxAttr.getX(t * 3) : t * 3;
    const i1 = idxAttr ? idxAttr.getX(t * 3 + 1) : t * 3 + 1;
    const i2 = idxAttr ? idxAttr.getX(t * 3 + 2) : t * 3 + 2;
    v0.fromBufferAttribute(pos, i0).applyMatrix4(toRoot);
    v1.fromBufferAttribute(pos, i1).applyMatrix4(toRoot);
    v2.fromBufferAttribute(pos, i2).applyMatrix4(toRoot);
    const key = classifyRootPt((v0.x + v1.x + v2.x) / 3, (v0.y + v1.y + v2.y) / 3, (v0.z + v1.z + v2.z) / 3);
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
      const itemSize = src.itemSize;
      const outArr = new Float32Array(vCount * itemSize);
      for (let k = 0; k < vCount; k++) {
        const vi = tris[k];
        const base = k * itemSize;
        if (itemSize === 2) { outArr[base] = src.getX(vi); outArr[base + 1] = src.getY(vi); }
        else if (itemSize === 3) { outArr[base] = src.getX(vi); outArr[base + 1] = src.getY(vi); outArr[base + 2] = src.getZ(vi); }
        else if (itemSize === 4) { outArr[base] = src.getX(vi); outArr[base + 1] = src.getY(vi); outArr[base + 2] = src.getZ(vi); outArr[base + 3] = src.getW(vi); }
        else { outArr[base] = src.getX(vi); }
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

/** Splits L-shaped tractor meshes in root-space (+Y up, +Z forward) into cab_upper / chassis_mid / wheels_low. */
export function decomposeTractorMeshes(THREE, tractorRoot) {
  if (!THREE || !tractorRoot) return 0;
  tractorRoot.updateMatrixWorld(true);
  const targets = [];
  const sz = new THREE.Vector3();
  tractorRoot.traverse((o) => {
    if (!o.isMesh || !o.geometry) return;
    const rb = getRootSpaceMeshBox(THREE, tractorRoot, o);
    rb.getSize(sz);
    if (sz.y > 0.70 || Math.max(sz.x, sz.z) > 1.5) targets.push({ mesh: o, rb });
  });
  let splitCount = 0;
  for (const { mesh, rb } of targets) {
    const midZ = (rb.min.z + rb.max.z) * 0.5;
    const ok = splitMeshByRootBuckets(THREE, tractorRoot, mesh, (_x, y, z) => {
      if (y > 1.32) return z >= midZ ? 'cab_up_f' : 'cab_up_r';
      if (y >= 0.56) return z >= midZ ? 'fw_mid_f' : 'fw_mid_r';
      return z >= midZ ? 'low_f' : 'low_r';
    });
    if (ok) splitCount++;
  }
  return splitCount;
}

/** Splits trailer meshes in root-space into headboard_upper (> deckY+0.06), deck_mid, and intact bogie wheels (low_*) WITHOUT slicing tires in half! */
export function decomposeTrailerMeshes(THREE, trailerRoot, deckY = 1.48) {
  if (!THREE || !trailerRoot) return 0;
  trailerRoot.updateMatrixWorld(true);
  const targets = [];
  const sz = new THREE.Vector3();
  trailerRoot.traverse((o) => {
    if (!o.isMesh || !o.geometry) return;
    const rb = getRootSpaceMeshBox(THREE, trailerRoot, o);
    rb.getSize(sz);
    if (sz.y > 0.70 || Math.max(sz.x, sz.z) > 2.8) targets.push({ mesh: o, rb });
  });
  let splitCount = 0;
  const wheelCutY = Math.max(0.96, Math.min(1.24, (Number(deckY) || 1.48) - 0.16));
  for (const { mesh, rb } of targets) {
    const z1 = rb.min.z + (rb.max.z - rb.min.z) * 0.33;
    const z2 = rb.min.z + (rb.max.z - rb.min.z) * 0.67;
    const headY = Math.max(1.52, deckY + 0.06);
    const ok = splitMeshByRootBuckets(THREE, trailerRoot, mesh, (x, y, z) => {
      const zBand = z < z1 ? 'r' : (z > z2 ? 'f' : 'm');
      if (y > headY) return `head_${zBand}`;
      // Keep full circular tires & rear bogie axles (y < wheelCutY) intact in low_r/low_m so suspension NEVER slices a tire in half!
      if (y < wheelCutY && (z < z2 && Math.abs(x) > 0.45 || y < 0.42)) return `low_${zBand}`;
      return `deck_${zBand}`;
    });
    if (ok) splitCount++;
  }
  return splitCount;
}

/** Splits Corner_Castings_Mesh into 8 true 178mm octant blocks & hollow OpenTop shells into 5 true slabs in root-space. */
export function decomposeHollowContainerMeshes(THREE, containerRoot, isOpenTop = false) {
  if (!THREE || !containerRoot) return 0;
  containerRoot.updateMatrixWorld(true);
  const targets = [];
  const sz = new THREE.Vector3();
  containerRoot.traverse((o) => {
    if (!o.isMesh || !o.geometry) return;
    const nm = String(o.name || '');
    const rb = getRootSpaceMeshBox(THREE, containerRoot, o);
    rb.getSize(sz);
    if (/corner_casting/i.test(nm) && Math.max(sz.x, sz.z) > 2.0) {
      targets.push({ mesh: o, mode: 'octants', rb });
    } else if (isOpenTop && Math.max(sz.x, sz.z) > 3.5 && sz.y > 1.2 && !/tarp|bow|door|seal|decal/i.test(nm)) {
      targets.push({ mesh: o, mode: 'hollow5', rb });
    }
  });
  let splitCount = 0;
  for (const { mesh, mode, rb } of targets) {
    const cx0 = (rb.min.x + rb.max.x) * 0.5, cy0 = (rb.min.y + rb.max.y) * 0.5, cz0 = (rb.min.z + rb.max.z) * 0.5;
    const hx = (rb.max.x - rb.min.x) * 0.5, hy = (rb.max.y - rb.min.y) * 0.5, hz = (rb.max.z - rb.min.z) * 0.5;
    if (mode === 'octants') {
      if (splitMeshByRootBuckets(THREE, containerRoot, mesh, (x, y, z) => `c${x >= cx0 ? 1 : 0}${y >= cy0 ? 1 : 0}${z >= cz0 ? 1 : 0}`)) splitCount++;
    } else {
      const longIsX = hx >= hz;
      if (splitMeshByRootBuckets(THREE, containerRoot, mesh, (x, y, z) => {
        const dx = (x - cx0) / Math.max(0.1, hx), dy = (y - cy0) / Math.max(0.1, hy), dz = (z - cz0) / Math.max(0.1, hz);
        if (dy < -0.78) return 'floor';
        if (longIsX) return Math.abs(dz) > 0.72 ? (dz >= 0 ? 'wall_posZ' : 'wall_negZ') : (dx >= 0 ? 'wall_posX' : 'wall_negX');
        return Math.abs(dx) > 0.72 ? (dx >= 0 ? 'wall_posX' : 'wall_negX') : (dz >= 0 ? 'wall_posZ' : 'wall_negZ');
      })) splitCount++;
    }
  }
  return splitCount;
}

/** Ensures tractor upper fifth-wheel lip clears trailer overhead deck by >= 18mm without ever crushing tires/axles/chassis. */
export function enforceTractorRearUnderClearance(THREE, tractorObj, trailerObj, clearanceM = 0.018) {
  if (!THREE || !tractorObj || !trailerObj) return 0;
  tractorObj.updateMatrixWorld(true); trailerObj.updateMatrixWorld(true);
  const trBoxes = [];
  trailerObj.traverse((o) => {
    if (!o.isMesh || !o.visible || !o.geometry || o.userData?.isTwistlockHardware) return;
    if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
    const wb = o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld);
    // Only consider overhead gooseneck/deck underside (>= 0.98m); ignore landing gear legs, axles & bumpers!
    if (wb.min.y >= 0.98 && wb.max.y >= 1.10) trBoxes.push(wb);
  });
  if (!trBoxes.length) return 0;
  let trimmed = 0;
  const invM = new THREE.Matrix4(), v = new THREE.Vector3();
  const safeFloorY = 1.02;
  tractorObj.traverse((o) => {
    if (!o.isMesh || !o.visible || !o.geometry?.attributes?.position) return;
    // Never deform rear drive tires, axles or main chassis rails (low_r)
    if (!/fw_mid/i.test(o.name || '')) return;
    if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
    const tb = o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld);
    let maxCapY = Infinity;
    for (const rb of trBoxes) {
      const ox = Math.min(tb.max.x, rb.max.x) - Math.max(tb.min.x, rb.min.x);
      const oz = Math.min(tb.max.z, rb.max.z) - Math.max(tb.min.z, rb.min.z);
      if (ox > 0.01 && oz > 0.01 && tb.max.y > rb.min.y - clearanceM && tb.min.y < rb.max.y) {
        const cap = Math.max(safeFloorY, rb.min.y - clearanceM);
        if (cap < maxCapY) maxCapY = cap;
      }
    }
    if (!Number.isFinite(maxCapY) || maxCapY >= tb.max.y) return;
    const clampedCapY = Math.max(safeFloorY, tb.max.y - 0.04, maxCapY);
    if (clampedCapY >= tb.max.y - 0.002) return;
    if (o.userData?.isSharedTransportCache) { o.geometry = o.geometry.clone(); o.userData.isSharedTransportCache = false; }
    const pos = o.geometry.attributes.position;
    invM.copy(o.matrixWorld).invert();
    let changed = false;
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld);
      if (v.y > clampedCapY && v.y > safeFloorY) { v.y = clampedCapY; v.applyMatrix4(invM); pos.setXYZ(i, v.x, v.y, v.z); changed = true; }
    }
    if (changed) { pos.needsUpdate = true; o.geometry.computeBoundingBox(); o.geometry.computeBoundingSphere(); trimmed++; }
  });
  return trimmed;
}
