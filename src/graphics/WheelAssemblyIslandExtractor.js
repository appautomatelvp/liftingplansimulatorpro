// @purpose: Extract intact coaxial wheel assemblies (tire+rim+hub+lugs) from dequantized GLBs before mesh slicing
const TIRE_HINT_RE = /tire|tyre|rubber|wheel_rubber|tread/i;
const WHEEL_SKIP_RE = /glass|window|windshield|mirror|lamp|headlight|taillight/i;
const AXIS_GROUP_TOL_Z = 0.24;

export function dequantizeGeometryToFloat32(THREE, geo) {
  if (!geo?.attributes?.position) return geo;
  for (const name of Object.keys(geo.attributes)) {
    const attr = geo.attributes[name];
    if (!attr?.array || name === 'skinIndex') continue;
    if (!attr.normalized && attr.array instanceof Float32Array) continue;
    const isz = attr.itemSize || 3, out = new Float32Array(attr.count * isz);
    for (let i = 0; i < attr.count; i++) {
      const b = i * isz;
      out[b] = attr.getX(i);
      if (isz >= 2) out[b + 1] = attr.getY(i);
      if (isz >= 3) out[b + 2] = attr.getZ(i);
      if (isz >= 4) out[b + 3] = attr.getW(i);
    }
    if (name === 'normal' && isz === 3) {
      for (let i = 0; i < out.length; i += 3) {
        const len = Math.hypot(out[i], out[i + 1], out[i + 2]);
        if (len > 1e-6) { out[i] /= len; out[i + 1] /= len; out[i + 2] /= len; }
      }
    }
    geo.setAttribute(name, new THREE.BufferAttribute(out, isz));
  }
  return geo;
}

function buildMeshRootIslands(THREE, rootInvMat, mesh) {
  const geo = dequantizeGeometryToFloat32(THREE, mesh.geometry);
  const pos = geo.attributes.position;
  if (!pos || pos.count < 3) return [];
  mesh.updateMatrixWorld(true);
  const toRoot = new THREE.Matrix4().multiplyMatrices(rootInvMat, mesh.matrixWorld);
  const idx = geo.index, triCount = idx ? Math.floor(idx.count / 3) : Math.floor(pos.count / 3);
  if (triCount <= 0) return [];
  const pArr = new Float32Array(pos.count * 3), v = new THREE.Vector3(), keyToRep = new Map(), vertRep = new Int32Array(pos.count);
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i).applyMatrix4(toRoot);
    pArr[i * 3] = v.x; pArr[i * 3 + 1] = v.y; pArr[i * 3 + 2] = v.z;
    const ix = Math.round(v.x * 500) + 32768, iy = Math.round(v.y * 500) + 32768, iz = Math.round(v.z * 500) + 32768;
    const k = ix + iy * 65536 + iz * 4294967296;
    let rep = keyToRep.get(k);
    if (rep === undefined) { rep = i; keyToRep.set(k, i); }
    vertRep[i] = rep;
  }
  const adj = new Map(), parent = new Int32Array(triCount), rank = new Uint8Array(triCount);
  for (let t = 0; t < triCount; t++) parent[t] = t;
  const find = (a) => { while (parent[a] !== a) { parent[a] = parent[parent[a]]; a = parent[a]; } return a; };
  const union = (a, b) => {
    let ra = find(a), rb = find(b);
    if (ra === rb) return;
    if (rank[ra] < rank[rb]) { const tmp = ra; ra = rb; rb = tmp; }
    parent[rb] = ra;
    if (rank[ra] === rank[rb]) rank[ra]++;
  };
  for (let t = 0; t < triCount; t++) {
    for (let c = 0; c < 3; c++) {
      const r = vertRep[idx ? idx.getX(t * 3 + c) : t * 3 + c], prev = adj.get(r);
      if (prev === undefined) adj.set(r, t); else union(prev, t);
    }
  }
  const groups = new Map();
  for (let t = 0; t < triCount; t++) {
    const rt = find(t);
    let arr = groups.get(rt);
    if (!arr) { arr = []; groups.set(rt, arr); }
    arr.push(t);
  }
  const islands = [];
  for (const tris of groups.values()) {
    let minX = Infinity, minY = Infinity, minZ = Infinity, maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
    for (let k = 0; k < tris.length; k++) {
      const t = tris[k];
      for (let c = 0; c < 3; c++) {
        const vi = idx ? idx.getX(t * 3 + c) : t * 3 + c;
        const x = pArr[vi * 3], y = pArr[vi * 3 + 1], z = pArr[vi * 3 + 2];
        if (x < minX) minX = x; if (x > maxX) maxX = x;
        if (y < minY) minY = y; if (y > maxY) maxY = y;
        if (z < minZ) minZ = z; if (z > maxZ) maxZ = z;
      }
    }
    islands.push({
      mesh, tris, idx, pArr, toRoot, minX, minY, minZ, maxX, maxY, maxZ,
      dx: maxX - minX, dy: maxY - minY, dz: maxZ - minZ,
      cx: (minX + maxX) * 0.5, cy: (minY + maxY) * 0.5, cz: (minZ + maxZ) * 0.5, assigned: false,
    });
  }
  return islands;
}

function buildIslandBatchesMesh(THREE, batches, name, isTire, extraMeta = null) {
  const srcMesh = batches[0].mesh, srcGeo = srcMesh.geometry, subGeo = new THREE.BufferGeometry();
  const totalTris = batches.reduce((s, b) => s + b.tris.length, 0);
  const vCount = totalTris * 3, tmpV = new THREE.Vector3();
  for (const aName of Object.keys(srcGeo.attributes)) {
    const isz = srcGeo.attributes[aName].itemSize, out = new Float32Array(vCount * isz);
    let cursor = 0;
    for (const b of batches) {
      const bGeo = b.mesh.geometry, src = bGeo.attributes[aName], posAttr = bGeo.attributes.position, idx = b.idx;
      const mat4 = b.toRoot, e = mat4.elements;
      const isId = e[0] === 1 && e[5] === 1 && e[10] === 1 && e[12] === 0 && e[13] === 0 && e[14] === 0 && e[1] === 0 && e[2] === 0 && e[4] === 0 && e[6] === 0 && e[8] === 0 && e[9] === 0;
      const sArr = src?.array instanceof Float32Array ? src.array : null;
      const normalMat = !isId && aName === 'normal' ? new THREE.Matrix3().getNormalMatrix(mat4) : null;
      for (let ti = 0; ti < b.tris.length; ti++) {
        const t = b.tris[ti];
        for (let c = 0; c < 3; c++) {
          const vi = idx ? idx.getX(t * 3 + c) : t * 3 + c, dst = (cursor * 3 + c) * isz;
          if (isId && sArr) {
            const sb = vi * isz;
            for (let k = 0; k < isz; k++) out[dst + k] = sArr[sb + k];
          } else if (aName === 'position' && isz === 3) {
            tmpV.fromBufferAttribute(posAttr, vi).applyMatrix4(mat4);
            out[dst] = tmpV.x; out[dst + 1] = tmpV.y; out[dst + 2] = tmpV.z;
          } else if (aName === 'normal' && isz === 3 && src) {
            tmpV.fromBufferAttribute(src, vi).applyMatrix3(normalMat).normalize();
            out[dst] = tmpV.x; out[dst + 1] = tmpV.y; out[dst + 2] = tmpV.z;
          } else if (src) {
            out[dst] = src.getX(vi);
            if (isz >= 2) out[dst + 1] = src.getY(vi);
            if (isz >= 3) out[dst + 2] = src.getZ(vi);
            if (isz >= 4) out[dst + 3] = src.getW(vi);
          }
        }
        cursor++;
      }
    }
    subGeo.setAttribute(aName, new THREE.BufferAttribute(out, isz));
  }
  subGeo.computeBoundingBox(); subGeo.computeBoundingSphere();
  const outMesh = new THREE.Mesh(subGeo, srcMesh.material);
  outMesh.name = name; outMesh.castShadow = true; outMesh.receiveShadow = true;
  outMesh.userData = { isIntactWheelAssembly: true, wheelPartRole: isTire ? 'tire' : 'rim_hub', ...(extraMeta || {}) };
  return outMesh;
}

function isTireCandidate(isl) {
  const nm = `${isl.mesh.name || ''} ${(Array.isArray(isl.mesh.material) ? isl.mesh.material[0]?.name : isl.mesh.material?.name) || ''}`;
  if (WHEEL_SKIP_RE.test(nm) && !TIRE_HINT_RE.test(nm)) return false;
  if (isl.minY > 0.24 || isl.dy < 0.36 || isl.dy > 1.60 || isl.dx > 0.88 || isl.dx < 0.08 || Math.abs(isl.cx) < 0.36) return false;
  const aspect = isl.dy / Math.max(1e-4, isl.dz);
  return aspect >= 0.78 && aspect <= 1.28;
}

export function extractIntactWheelAssemblies(THREE, root) {
  root.updateMatrixWorld(true);
  const rootInv = root.matrixWorld.clone().invert(), sourceMeshes = [], allIslands = [];
  root.traverse((o) => { if (o.isMesh && o.geometry) sourceMeshes.push(o); });
  for (const m of sourceMeshes) allIslands.push(...buildMeshRootIslands(THREE, rootInv, m));
  const tires = allIslands.filter(isTireCandidate);
  if (!tires.length) { root.userData._extractedWheelAxles = []; return []; }
  tires.sort((a, b) => a.cz - b.cz || a.cx - b.cx);
  const axles = [];
  for (const t of tires) {
    let ax = axles.find((a) => Math.abs(a.centerZ - t.cz) <= AXIS_GROUP_TOL_Z);
    if (!ax) { ax = { centerZ: t.cz, tires: [], items: [] }; axles.push(ax); }
    ax.tires.push(t); ax.items.push({ island: t, isTire: true }); t.assigned = true;
    ax.centerZ = ax.tires.reduce((s, x) => s + x.cz, 0) / ax.tires.length;
  }
  for (const ax of axles) {
    ax.minY = Math.min(...ax.tires.map((t) => t.minY)); ax.maxY = Math.max(...ax.tires.map((t) => t.maxY));
    ax.centerY = (ax.minY + ax.maxY) * 0.5; ax.rawYDia = ax.maxY - ax.minY;
    ax.rawZDia = Math.max(...ax.tires.map((t) => t.dz)); ax.rawRadius = Math.max(0.20, ax.rawYDia * 0.5);
  }
  for (const isl of allIslands) {
    if (isl.assigned || isl.dx > 0.88 || isl.dy > 1.55 || isl.dz > 1.55 || Math.abs(isl.cx) < 0.34) continue;
    const nm = `${isl.mesh.name || ''} ${(Array.isArray(isl.mesh.material) ? isl.mesh.material[0]?.name : isl.mesh.material?.name) || ''}`;
    if (WHEEL_SKIP_RE.test(nm) && !TIRE_HINT_RE.test(nm)) continue;
    for (const ax of axles) {
      const tHit = ax.tires.find((t) => {
        if (isl.cx * t.cx <= 0 && Math.abs(isl.cx - t.cx) > 0.35) return false;
        const cDist = Math.hypot(isl.cy - ax.centerY, isl.cz - ax.centerZ);
        const cornerR = Math.hypot(Math.max(Math.abs(isl.minY - ax.centerY), Math.abs(isl.maxY - ax.centerY)), Math.max(Math.abs(isl.minZ - ax.centerZ), Math.abs(isl.maxZ - ax.centerZ)));
        return isl.minX >= t.minX - 0.14 && isl.maxX <= t.maxX + 0.14 && cDist <= Math.max(0.14, ax.rawRadius * 0.45) && cornerR <= ax.rawRadius * 1.04;
      });
      if (tHit) { ax.items.push({ island: isl, isTire: false, side: tHit.cx < 0 ? 'L' : 'R' }); isl.assigned = true; break; }
    }
  }
  const touched = new Map();
  const axleSummaries = axles.map((ax, axIdx) => {
    const bySide = { L: [], R: [] };
    for (const it of ax.items) {
      const side = it.side || (it.island.cx < 0 ? 'L' : 'R');
      bySide[side].push(it);
      let list = touched.get(it.island.mesh);
      if (!list) { list = []; touched.set(it.island.mesh, list); }
      list.push(it.island);
    }
    let hasAuthoredRimHub = false;
    for (const side of ['L', 'R']) {
      if (!bySide[side].length) continue;
      const wg = new THREE.Group(); wg.name = `WheelAssembly_Axle${axIdx}_${side}`;
      wg.userData = { isIntactWheelAssembly: true, axleIndex: axIdx, wheelSide: side };
      const merged = new Map(), mIdxMap = new Map();
      for (const it of bySide[side]) {
        if (!it.isTire) hasAuthoredRimHub = true;
        const isl = it.island, coaxial = !it.isTire && Math.hypot(isl.cy - ax.centerY, isl.cz - ax.centerZ) <= 0.025;
        const roleTag = it.isTire ? 'Tire' : (coaxial ? 'RimCoax' : 'RimSub');
        if (!mIdxMap.has(isl.mesh)) mIdxMap.set(isl.mesh, mIdxMap.size);
        const bKey = `${roleTag}_${mIdxMap.get(isl.mesh)}`;
        let bList = merged.get(bKey);
        if (!bList) { bList = { roleTag, isTire: it.isTire, items: [] }; merged.set(bKey, bList); }
        bList.items.push({ mesh: isl.mesh, tris: isl.tris, idx: isl.idx, toRoot: isl.toRoot });
      }
      let pIdx = 0;
      for (const grp of merged.values()) {
        wg.add(buildIslandBatchesMesh(THREE, grp.items, `${wg.name}_${grp.roleTag}_${pIdx++}`, grp.isTire, { axleIndex: axIdx, wheelSide: side, isCoaxialRim: grp.roleTag === 'RimCoax' }));
      }
      root.add(wg);
    }
    return {
      axleIndex: axIdx, centerZ: ax.centerZ, centerY: ax.centerY, minY: ax.minY, maxY: ax.maxY,
      rawRadius: ax.rawRadius, rawYDia: ax.rawYDia, rawZDia: ax.rawZDia,
      minAbsX: Math.min(...ax.tires.map((t) => Math.abs(t.cx))),
      maxAbsX: Math.max(...ax.tires.map((t) => Math.max(Math.abs(t.minX), Math.abs(t.maxX)))),
      hasAuthoredRimHub,
    };
  });
  for (const [mesh, taken] of touched.entries()) {
    const takenSet = new Set(); for (const isl of taken) for (const t of isl.tris) takenSet.add(t);
    const total = mesh.geometry.index ? Math.floor(mesh.geometry.index.count / 3) : Math.floor(mesh.geometry.attributes.position.count / 3);
    const keep = []; for (let t = 0; t < total; t++) if (!takenSet.has(t)) keep.push(t);
    if (!keep.length) { mesh.visible = false; mesh.parent?.remove(mesh); }
    else mesh.geometry = buildIslandBatchesMesh(THREE, [{ mesh, tris: keep, idx: mesh.geometry.index, toRoot: new THREE.Matrix4() }], mesh.name, false).geometry;
  }
  root.userData._extractedWheelAxles = axleSummaries;
  return axleSummaries;
}

export function copyWheelMetadataToClone(src, dst) {
  if (src?.userData?._extractedWheelAxles) dst.userData._extractedWheelAxles = src.userData._extractedWheelAxles.map((a) => ({ ...a }));
  const srcParts = new Map();
  src.traverse((o) => { if (o.userData?.isIntactWheelAssembly && o.name) srcParts.set(o.name, o.userData); });
  dst.traverse((o) => {
    if (o.isMesh && o.geometry) o.userData.isSharedTransportCache = true;
    const ud = srcParts.get(o.name);
    if (ud) Object.assign(o.userData, ud);
  });
  return dst;
}
