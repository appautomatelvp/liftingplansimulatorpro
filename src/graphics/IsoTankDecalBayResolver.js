// @purpose: Lọc sạch tấm kim cương đen nướng sẵn trong Tank_Fittings & chọn khoang thân bồn ISO Tank thoáng 0% đè vòng inox / trụ khung
/**
 * Strips baked outer diamond placard backing plates from Tank_Fittings `dark_steel` meshes in-memory
 * using `invRoot * mesh.matrixWorld` so detection is invariant to world position/trailer offset.
 */
export function stripIsoTankBakedPlacardPlates(THREE, mesh, invRoot = null, frameBounds = {}) {
  const geo = mesh?.geometry;
  const pos = geo?.attributes?.position;
  if (!THREE || !pos || mesh.userData?._v99PlacardPlatesStripped) return 0;
  const frameHalfL = Math.max(2.6, Number(frameBounds.frameHalfL) || 3.029);
  const frameHalfW = Math.max(1.1, Number(frameBounds.frameHalfW) || 1.219);
  const yMin = (Number(frameBounds.frameMinY) || 0) + 0.80;
  const yMax = (Number(frameBounds.frameMaxY) || 2.591) - 0.32;
  const toRoot = new THREE.Matrix4();
  if (invRoot && mesh.matrixWorld) toRoot.copy(invRoot).multiply(mesh.matrixWorld);
  const v = new THREE.Vector3();

  const isPlateVert = (idx) => {
    v.fromBufferAttribute(pos, idx).applyMatrix4(toRoot);
    if (v.y < yMin || v.y > yMax) return false;
    if (Math.abs(v.z) >= frameHalfW - 0.085 && Math.abs(v.x) <= 0.36) return true;
    if (Math.abs(v.x) >= frameHalfL - 0.085 && Math.abs(v.z) <= 1.04) return true;
    return false;
  };

  let removed = 0;
  const idx = geo.index;
  if (idx) {
    const arr = idx.array;
    const kept = [];
    for (let i = 0; i < arr.length; i += 3) {
      const a = arr[i], b = arr[i + 1], c = arr[i + 2];
      if (isPlateVert(a) && isPlateVert(b) && isPlateVert(c)) { removed++; continue; }
      kept.push(a, b, c);
    }
    if (removed > 0) {
      const cloned = geo.clone();
      cloned.setIndex(kept);
      cloned.computeBoundingBox();
      cloned.computeBoundingSphere();
      mesh.geometry = cloned;
    }
  } else {
    const keepCount = Math.floor(pos.count / 3);
    const killFlags = new Uint8Array(keepCount);
    for (let t = 0; t < keepCount; t++) {
      const a = t * 3;
      if (isPlateVert(a) && isPlateVert(a + 1) && isPlateVert(a + 2)) { killFlags[t] = 1; removed++; }
    }
    if (removed > 0) {
      const cloned = geo.clone();
      const cPos = cloned.attributes.position;
      for (let t = 0; t < keepCount; t++) {
        if (!killFlags[t]) continue;
        const a = t * 3;
        cPos.setXYZ(a + 1, cPos.getX(a), cPos.getY(a), cPos.getZ(a));
        cPos.setXYZ(a + 2, cPos.getX(a), cPos.getY(a), cPos.getZ(a));
      }
      cPos.needsUpdate = true;
      cloned.computeBoundingBox();
      mesh.geometry = cloned;
    }
  }
  mesh.userData._v99PlacardPlatesStripped = true;
  return removed;
}

function mergeXIntervals(raw, pad = 0.04) {
  if (!raw.length) return [];
  const sorted = raw.map(([a, b]) => [Math.min(a, b) - pad, Math.max(a, b) + pad]).sort((u, v) => u[0] - v[0]);
  const out = [sorted[0]];
  for (let i = 1; i < sorted.length; i++) {
    const prev = out[out.length - 1];
    if (sorted[i][0] <= prev[1] + 0.04) prev[1] = Math.max(prev[1], sorted[i][1]);
    else out.push(sorted[i]);
  }
  return out;
}

/** Collects local-space X-bands of circumferential `stainless` ribs and side/middle vertical `Tank_Frame` bars. */
export function collectIsoTankRingAndPostBands(THREE, vesselMeshes = [], frameMeshes = [], invRoot = null, tankBounds = {}) {
  const ringPts = [], postPts = [];
  const v = THREE ? new THREE.Vector3() : null;
  const toRoot = THREE ? new THREE.Matrix4() : null;
  const rApprox = Math.max(0.75, Number(tankBounds.radiusM) || 1.07);
  const fL = Math.max(2.5, Number(tankBounds.frameHalfL) || 3.029);
  const midY = Number(tankBounds.midY) || 1.32;
  const sideMinZ = rApprox * 0.72;

  for (const m of vesselMeshes) {
    const mats = Array.isArray(m.material) ? m.material : [m.material];
    if (!mats.some((mat) => /stainless/i.test(String(mat?.name || ''))) || !m.geometry?.attributes?.position) continue;
    if (toRoot && invRoot && m.matrixWorld) toRoot.copy(invRoot).multiply(m.matrixWorld);
    else if (toRoot) toRoot.identity();
    const pos = m.geometry.attributes.position;
    const step = pos.count > 2000 ? 2 : 1;
    const bkts = new Map();
    for (let i = 0; i < pos.count; i += step) {
      if (v) v.fromBufferAttribute(pos, i).applyMatrix4(toRoot);
      const x = v ? v.x : pos.getX(i), y = v ? v.y : pos.getY(i), z = v ? v.z : pos.getZ(i);
      if (Math.abs(x) > fL - 0.15) continue;
      if (Math.abs(z) < sideMinZ && Math.abs(y - midY) < sideMinZ) continue;
      const b = Math.round(x * 16) / 16;
      const cur = bkts.get(b) || [x, x, 0];
      cur[0] = Math.min(cur[0], x); cur[1] = Math.max(cur[1], x); cur[2]++;
      bkts.set(b, cur);
    }
    for (const [, span] of bkts) {
      if (span[2] >= 3 && span[1] - span[0] <= 0.25) ringPts.push([span[0], span[1]]);
    }
  }

  for (const m of frameMeshes) {
    const pos = m.geometry?.attributes?.position;
    if (!pos) continue;
    if (toRoot && invRoot && m.matrixWorld) toRoot.copy(invRoot).multiply(m.matrixWorld);
    else if (toRoot) toRoot.identity();
    const bkts = new Map();
    for (let i = 0; i < pos.count; i++) {
      if (v) v.fromBufferAttribute(pos, i).applyMatrix4(toRoot);
      const x = v ? v.x : pos.getX(i), y = v ? v.y : pos.getY(i), z = v ? v.z : pos.getZ(i);
      if (Math.abs(x) >= fL - 0.35 || Math.abs(z) < 0.92 || y < midY - 0.65 || y > midY + 0.65) continue;
      const b = Math.round(x * 16) / 16;
      const cur = bkts.get(b) || [x, x, 0];
      cur[0] = Math.min(cur[0], x); cur[1] = Math.max(cur[1], x); cur[2]++;
      bkts.set(b, cur);
    }
    for (const [, span] of bkts) {
      if (span[2] >= 2 && span[1] - span[0] <= 0.25) postPts.push([span[0], span[1]]);
    }
  }
  return mergeXIntervals([...ringPts, ...postPts], 0.045);
}

/** Picks a barrel X center where [x - halfW, x + halfW] clears all stainless rings & side frame bars. */
export function pickClearTankBayX({ role = 'primary', tankGeo = {}, widthM = 0.34 } = {}) {
  const blocked = Array.isArray(tankGeo.blockedSideXBands) ? tankGeo.blockedSideXBands : [];
  const halfSpan = Math.max(1.2, (Number(tankGeo.cylLengthM) || 3.8) * 0.5 - 0.20);
  const hw = Math.max(0.14, widthM * 0.5 + 0.03);
  const is40 = (Number(tankGeo.frameHalfL) || 3.03) > 4.2;

  const prefs = role === 'orange'
    ? (is40 ? [2.52, -2.52, 1.05, -1.05, 1.32, 0.38] : [1.36, -1.36, 0.36, -0.36, 0.98])
    : role === 'sub'
      ? (is40 ? [-0.82, 0.82, -2.52, 2.52, -0.45] : [-1.36, -0.34, 1.36, -0.96, 0.34])
      : (is40 ? [0.82, -0.82, 2.48, -2.48, 0.42] : [0.0, 1.34, -1.34, 0.34, -0.34]);

  const clears = (x) => {
    if (x - hw < -halfSpan || x + hw > halfSpan) return false;
    for (const [bMin, bMax] of blocked) {
      if (x + hw > bMin && x - hw < bMax) return false;
    }
    return true;
  };
  for (const cand of prefs) if (clears(cand)) return +cand.toFixed(3);
  for (let step = 0; step <= 48; step++) {
    const x = (step % 2 === 0 ? 1 : -1) * Math.floor(step / 2) * 0.14;
    if (clears(x)) return +x.toFixed(3);
  }
  return prefs[0];
}
