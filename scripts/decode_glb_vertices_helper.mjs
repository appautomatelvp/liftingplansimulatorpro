// @purpose: Giải mã đỉnh tam giác thật từ .glb nén EXT_meshopt_compression + KHR_mesh_quantization, đo mốc 3D Kingpin/Apron/CabRear và cắt lát Sutherland-Hodgman khớp 1:1 SSOT ISO-Datum
import fs from 'node:fs';
import crypto from 'node:crypto';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

const r4 = (v) => Math.round(v * 10000) / 10000;

function mul4(a, b) {
  const o = new Float64Array(16);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) {
    o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
  }
  return o;
}

function localMat4(n) {
  if (Array.isArray(n.matrix) && n.matrix.length === 16) return Float64Array.from(n.matrix);
  const [tx, ty, tz] = n.translation || [0, 0, 0], [qx, qy, qz, qw] = n.rotation || [0, 0, 0, 1], [sx, sy, sz] = n.scale || [1, 1, 1];
  const x2 = qx + qx, y2 = qy + qy, z2 = qz + qz;
  const xx = qx * x2, xy = qx * y2, xz = qx * z2, yy = qy * y2, yz = qy * z2, zz = qz * z2, wx = qw * x2, wy = qw * y2, wz = qw * z2;
  return Float64Array.from([
    (1 - (yy + zz)) * sx, (xy + wz) * sx, (xz - wy) * sx, 0,
    (xy - wz) * sy, (1 - (xx + zz)) * sy, (yz + wx) * sy, 0,
    (xz + wy) * sz, (yz - wx) * sz, (1 - (xx + yy)) * sz, 0, tx, ty, tz, 1
  ]);
}

function clipPoly1D(poly, axis, bound, keepGreater) {
  if (!poly.length) return [];
  const out = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length];
    const inA = keepGreater ? a[axis] >= bound : a[axis] <= bound, inB = keepGreater ? b[axis] >= bound : b[axis] <= bound;
    const lerpPt = () => {
      const t = (bound - a[axis]) / ((b[axis] - a[axis]) || 1e-12);
      return [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1]), a[2] + t * (b[2] - a[2])];
    };
    if (inA && inB) out.push(b);
    else if (inA && !inB) out.push(lerpPt());
    else if (!inA && inB) out.push(lerpPt(), b);
  }
  return out;
}

export const ensureMeshoptReady = () => MeshoptDecoder.ready;

/** Decodes grounded (minY = 0, X/Z origin preserved) triangles & exact bounds from any Meshopt/standard GLB. */
export function decodeGroundedGlbGeometry(filePath, uniformScale = 1.0) {
  const buf = fs.readFileSync(filePath), hash = crypto.createHash('sha256').update(buf).digest('hex').slice(0, 16);
  const jl = buf.readUInt32LE(12), json = JSON.parse(buf.subarray(20, 20 + jl).toString('utf8')), bin = buf.subarray(28 + jl);
  const bvs = (json.bufferViews || []).map((bv) => {
    const ext = bv.extensions?.EXT_meshopt_compression;
    if (!ext) { const bo = bv.byteOffset || 0; return { buf: bin.subarray(bo, bo + bv.byteLength), stride: bv.byteStride || 0 }; }
    const eo = ext.byteOffset || 0, dst = new Uint8Array(ext.count * ext.byteStride);
    MeshoptDecoder.decodeGltfBuffer(dst, ext.count, ext.byteStride, bin.subarray(eo, eo + ext.byteLength), ext.mode, ext.filter || 'NONE');
    return { buf: dst, stride: bv.byteStride || ext.byteStride };
  });
  const accs = json.accessors || [], nodes = json.nodes || [], meshes = json.meshes || [];
  const readAcc = (ai) => {
    const a = accs[ai], bv = bvs[a.bufferView], ao = a.byteOffset || 0, cnt = a.count;
    const nC = a.type === 'VEC3' ? 3 : (a.type === 'VEC2' ? 2 : (a.type === 'VEC4' ? 4 : 1));
    const cS = a.componentType === 5126 || a.componentType === 5125 ? 4 : (a.componentType === 5123 || a.componentType === 5122 ? 2 : 1);
    const st = bv.stride || (nC * cS), dv = new DataView(bv.buf.buffer, bv.buf.byteOffset + ao, bv.buf.byteLength - ao), out = new Float64Array(cnt * nC);
    for (let i = 0; i < cnt; i++) for (let c = 0; c < nC; c++) {
      const bo = i * st + c * cS;
      let v = a.componentType === 5126 ? dv.getFloat32(bo, true) : (a.componentType === 5123 ? dv.getUint16(bo, true) : (a.componentType === 5122 ? dv.getInt16(bo, true) : (a.componentType === 5125 ? dv.getUint32(bo, true) : (a.componentType === 5121 ? dv.getUint8(bo) : dv.getInt8(bo)))));
      if (a.normalized) v = a.componentType === 5123 ? v / 65535 : (a.componentType === 5122 ? Math.max(-1, v / 32767) : (a.componentType === 5121 ? v / 255 : Math.max(-1, v / 127)));
      out[i * nC + c] = v;
    }
    return out;
  };
  const parentOf = new Map();
  nodes.forEach((n, i) => (n.children || []).forEach((ch) => parentOf.set(ch, i)));
  const roots = nodes.map((_, i) => i).filter((i) => !parentOf.has(i));
  const tris = [];
  let minY = Infinity;
  const visit = (idx, pM) => {
    const n = nodes[idx]; if (!n) return;
    const wM = mul4(pM, localMat4(n));
    if (n.mesh !== undefined && meshes[n.mesh]) {
      for (const pr of (meshes[n.mesh].primitives || [])) {
        if (pr.attributes?.POSITION === undefined) continue;
        const pos = readAcc(pr.attributes.POSITION), ind = pr.indices !== undefined ? readAcc(pr.indices) : null, wPos = new Float64Array(pos.length);
        for (let i = 0; i < pos.length / 3; i++) {
          const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2];
          const wx = (wM[0] * x + wM[4] * y + wM[8] * z + wM[12]) * uniformScale, wy = (wM[1] * x + wM[5] * y + wM[9] * z + wM[13]) * uniformScale, wz = (wM[2] * x + wM[6] * y + wM[10] * z + wM[14]) * uniformScale;
          wPos[i * 3] = wx; wPos[i * 3 + 1] = wy; wPos[i * 3 + 2] = wz;
          if (wy < minY) minY = wy;
        }
        const tCnt = ind ? Math.floor(ind.length / 3) : Math.floor(wPos.length / 9);
        for (let t = 0; t < tCnt; t++) {
          const i0 = ind ? ind[t * 3] : t * 3, i1 = ind ? ind[t * 3 + 1] : t * 3 + 1, i2 = ind ? ind[t * 3 + 2] : t * 3 + 2;
          tris.push([[wPos[i0 * 3], wPos[i0 * 3 + 1], wPos[i0 * 3 + 2]], [wPos[i1 * 3], wPos[i1 * 3 + 1], wPos[i1 * 3 + 2]], [wPos[i2 * 3], wPos[i2 * 3 + 1], wPos[i2 * 3 + 2]]]);
        }
      }
    }
    for (const ch of (n.children || [])) visit(ch, wM);
  };
  roots.forEach((r) => visit(r, Float64Array.from([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1])));
  let minX = Infinity, maxX = -Infinity, maxY = -Infinity, minZ = Infinity, maxZ = -Infinity;
  for (const tri of tris) for (const v of tri) {
    v[1] -= minY;
    if (v[0] < minX) minX = v[0]; if (v[0] > maxX) maxX = v[0];
    if (v[1] > maxY) maxY = v[1];
    if (v[2] < minZ) minZ = v[2]; if (v[2] > maxZ) maxZ = v[2];
  }
  return { hash, tris, bounds: { minX, maxX, minY: 0, maxY, minZ, maxZ } };
}

/** Measures true unscaled tractor rear-cab Z & rear-deck top Y, or trailer Kingpin pin Z, true strut-clipped landingGearFrontZ & apronUndersideY. */
export function extractCalibratedVehicleMetrics(kind, rawTris, rawBounds, rawSpec) {
  if (kind === 'tractor') {
    const cabCutRawY = 1.25;
    let cabRearZ = rawBounds.maxZ;
    for (const tri of rawTris) {
      const poly = clipPoly1D(tri, 1, cabCutRawY, true);
      for (const p of poly) if (p[2] < cabRearZ) cabRearZ = p[2];
    }
    let rawRearDeckTopY = 0;
    for (const tri of rawTris) {
      const poly = clipPoly1D(tri, 2, cabRearZ - 0.06, false);
      for (const p of poly) if (p[1] > rawRearDeckTopY) rawRearDeckTopY = p[1];
    }
    return { realCabRearZ: r4(cabRearZ), rawRearDeckTopY: r4(rawRearDeckTopY || (rawSpec?.anchorM?.[1] ?? 1.18)) };
  }
  const maxZ = rawBounds.maxZ;
  // Measure front apron underside over the front-most 1.35 m tongue (excluding central 2" kingpin pin)
  let apronY = Infinity;
  const tongueStartZ = maxZ - Math.min(1.45, Math.max(0.45, (maxZ - rawBounds.minZ) * 0.18));
  for (const tri of rawTris) {
    const poly = clipPoly1D(tri, 2, tongueStartZ, true);
    for (const p of poly) if (Math.abs(p[0]) > 0.18 && p[1] < apronY) apronY = p[1];
  }
  if (!Number.isFinite(apronY)) apronY = Number(rawSpec?.kp?.[1]) || 1.18;

  // Find true forward-most Z (including diagonal landing-gear struts!) where outer surface drops below 0.88m
  let lgFrontZ = rawBounds.minZ;
  const strutCutY = 0.88;
  for (const tri of rawTris) {
    if (Math.min(tri[0][1], tri[1][1], tri[2][1]) >= strutCutY) continue;
    const txMax = Math.max(Math.abs(tri[0][0]), Math.abs(tri[1][0]), Math.abs(tri[2][0]));
    if (txMax <= 0.18 && Math.min(tri[0][1], tri[1][1], tri[2][1]) > 0.65) continue;
    const poly = clipPoly1D(tri, 1, strutCutY, false);
    for (const p of poly) {
      if (Math.abs(p[0]) > 0.18 && p[2] < maxZ - 0.20 && p[2] > lgFrontZ) lgFrontZ = p[2];
    }
  }
  // Advance lgFrontZ by +0.36m past the 0.88m foot so diagonal landing-gear / lowboy step gussets stay behind the gooseneck cut
  lgFrontZ = Math.min(maxZ - 0.55, lgFrontZ + 0.36);
  // Re-verify exact minimum apronY across the entire clear gooseneck [lgFrontZ + 0.03 .. maxZ]
  const pinCeilY = Math.max(Number(rawSpec?.deckY) || 1.48, apronY + 0.22);
  let verifiedApronY = apronY;
  for (const tri of rawTris) {
    const txMax = Math.max(Math.abs(tri[0][0]), Math.abs(tri[1][0]), Math.abs(tri[2][0]));
    if (txMax < 0.18 && Math.min(tri[0][1], tri[1][1], tri[2][1]) > 0.65 && Math.max(tri[0][1], tri[1][1], tri[2][1]) < pinCeilY) continue;
    const poly = clipPoly1D(tri, 2, lgFrontZ + 0.03, true);
    for (const p of poly) if (Math.abs(p[0]) > 0.18 && p[1] < verifiedApronY) verifiedApronY = p[1];
  }

  let pinZSum = 0, pinCnt = 0;
  for (const tri of rawTris) {
    for (const v of tri) {
      if (v[2] > lgFrontZ + 0.15 && Math.abs(v[0]) <= 0.15 && v[1] < verifiedApronY - 0.04 && v[1] > 0.65) {
        pinZSum += v[2]; pinCnt++;
      }
    }
  }
  const realPinZ = pinCnt >= 3 ? r4(pinZSum / pinCnt) : null;
  return { landingGearFrontZ: r4(lgFrontZ), apronUndersideY: r4(verifiedApronY), realPinZ };
}

/** Builds tight Sutherland-Hodgman surface-clipped compound box parts with exact structural step Z-cuts at cabRearZ & landingGearFrontZ. */
export function buildDecodedVehicleColliderParts(kind, scaledTris, bounds, spec) {
  const rotYNeg90 = kind !== 'ohf';
  const sc = Number(spec?._uniformScale) || 1.0;
  const deckY = Number(spec?.deckY) || 1.45;
  const zCuts = [bounds.minZ];
  if (kind === 'tractor') {
    const cabCut = Number.isFinite(spec?.realCabRearZ) ? (spec.realCabRearZ * sc - 0.06 * sc) : 0;
    const nRear = 4, nFront = 4;
    if (cabCut > bounds.minZ + 0.3 && cabCut < bounds.maxZ - 0.3) {
      for (let i = 1; i <= nRear; i++) zCuts.push(bounds.minZ + ((cabCut - bounds.minZ) * i) / nRear);
      for (let i = 1; i <= nFront; i++) zCuts.push(cabCut + ((bounds.maxZ - cabCut) * i) / nFront);
    } else {
      for (let i = 1; i <= 8; i++) zCuts.push(bounds.minZ + ((bounds.maxZ - bounds.minZ) * i) / 8);
    }
  } else if (kind === 'trailer') {
    const lgCut = Number.isFinite(spec?.landingGearFrontZ) ? (spec.landingGearFrontZ + 0.03) : (bounds.maxZ - 2.5);
    if (lgCut > bounds.minZ + 0.5 && lgCut < bounds.maxZ - 0.25) {
      for (let i = 1; i <= 9; i++) zCuts.push(bounds.minZ + ((lgCut - bounds.minZ) * i) / 9);
      for (let i = 1; i <= 4; i++) zCuts.push(lgCut + ((bounds.maxZ - lgCut) * i) / 4);
    } else {
      for (let i = 1; i <= 12; i++) zCuts.push(bounds.minZ + ((bounds.maxZ - bounds.minZ) * i) / 12);
    }
  } else {
    for (let i = 1; i <= 3; i++) zCuts.push(bounds.minZ + ((bounds.maxZ - bounds.minZ) * i) / 3);
  }

  const ySplits = kind === 'tractor'
    ? [[0, 0.90 * sc, 'wheels', true], [0.90 * sc, 1.24, 'chassis', false], [1.24, bounds.maxY + 0.05, 'cab', false]]
    : (kind === 'trailer'
      ? [[0, 0.86, 'wheels', true], [0.86, Math.max(1.30, deckY + 0.05), 'deck_bolsters', false], [Math.max(1.30, deckY + 0.05), bounds.maxY + 0.05, 'headboard', false]]
      : [[0, bounds.maxY - 0.34, 'corner_columns', false], [bounds.maxY - 0.34, bounds.maxY + 0.05, 'top_receiver_frame', false]]);
  const parts = [];
  for (let zi = 0; zi < zCuts.length - 1; zi++) {
    const z0 = zCuts[zi], z1 = zi === zCuts.length - 2 ? zCuts[zi + 1] + 1e-4 : zCuts[zi + 1];
    for (const [y0, y1, role, movable] of ySplits) {
      if (y1 <= y0 + 0.005) continue;
      let bMin = [Infinity, Infinity, Infinity], bMax = [-Infinity, -Infinity, -Infinity], has = false;
      for (const tri of scaledTris) {
        const tzMin = Math.min(tri[0][2], tri[1][2], tri[2][2]), tzMax = Math.max(tri[0][2], tri[1][2], tri[2][2]);
        if (tzMax < z0 || tzMin > z1) continue;
        const tyMin = Math.min(tri[0][1], tri[1][1], tri[2][1]), tyMax = Math.max(tri[0][1], tri[1][1], tri[2][1]);
        if (tyMax < y0 || tyMin > y1) continue;
        const txMax = Math.max(Math.abs(tri[0][0]), Math.abs(tri[1][0]), Math.abs(tri[2][0]));
        const pinCeil = Math.max(deckY, (Number(spec?.apronUndersideY) || 1.2) + 0.22);
        if (kind === 'trailer' && txMax < 0.18 && tyMin > 0.65 && tyMax < pinCeil && tzMin > bounds.maxZ - 2.65) continue;
        let poly = clipPoly1D(tri, 2, z0, true);
        poly = clipPoly1D(poly, 2, z1, false);
        poly = clipPoly1D(poly, 1, y0, true);
        poly = clipPoly1D(poly, 1, y1, false);
        for (const p of poly) {
          has = true;
          if (p[0] < bMin[0]) bMin[0] = p[0]; if (p[0] > bMax[0]) bMax[0] = p[0];
          if (p[1] < bMin[1]) bMin[1] = p[1]; if (p[1] > bMax[1]) bMax[1] = p[1];
          if (p[2] < bMin[2]) bMin[2] = p[2]; if (p[2] > bMax[2]) bMax[2] = p[2];
        }
      }
      if (!has || (bMax[1] - bMin[1]) < 0.006 || (bMax[2] - bMin[2]) < 0.006 || (bMax[0] - bMin[0]) < 0.006) continue;
      const c = rotYNeg90 ? [(bMin[2] + bMax[2]) * 0.5, (bMin[1] + bMax[1]) * 0.5, -(bMin[0] + bMax[0]) * 0.5] : [(bMin[0] + bMin[0] + (bMax[0] - bMin[0])) * 0.5, (bMin[1] + bMax[1]) * 0.5, (bMin[2] + bMax[2]) * 0.5];
      const h = rotYNeg90 ? [(bMax[2] - bMin[2]) * 0.5, (bMax[1] - bMin[1]) * 0.5, (bMax[0] - bMin[0]) * 0.5] : [(bMax[0] - bMin[0]) * 0.5, (bMax[1] - bMin[1]) * 0.5, (bMax[2] - bMin[2]) * 0.5];
      parts.push({
        partId: `${role}_${zi}`, nodeName: `${role}_zone_${zi}`, role, shape: 'box',
        center: [r4(c[0]), r4(c[1]), r4(c[2])],
        halfExtents: [r4(Math.max(0.01, h[0])), r4(Math.max(0.01, h[1])), r4(Math.max(0.01, h[2]))],
        movable
      });
    }
  }
  return parts;
}
