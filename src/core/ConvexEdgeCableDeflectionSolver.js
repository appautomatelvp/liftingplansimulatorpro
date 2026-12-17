// @purpose: Bộ giải thuần SI tính đường cáp gãy khúc tì đè mép ngoài mọi khối rắn OBB (gồm hàng OOG FlatRack & vòm bạt OpenTop), ma sát bám mép μs (0 DOM / 0 Three.js)
import { resolveOpenTopTarpDomeEnvelopeSI } from './CargoTarpAndBeamObstacleHelper.js';
const clamp = (v, lo, hi) => (v < lo ? lo : (v > hi ? hi : v));
const dist3 = (a, b) => Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);
function rotateByQuat(v, q, inv = false) {
  const { x, y, z } = v, qx = inv ? -q.x : q.x, qy = inv ? -q.y : q.y, qz = inv ? -q.z : q.z, qw = q.w;
  const ix = qw * x + qy * z - qz * y, iy = qw * y + qz * x - qx * z, iz = qw * z + qx * y - qy * x, iw = -qx * x - qy * y - qz * z;
  return { x: ix * qw - iw * qx - iy * qz + iz * qy, y: iy * qw - iw * qy - iz * qx + ix * qz, z: iz * qw - iw * qz - ix * qy + iy * qx };
}
const worldToLocal = (pt, obb) => rotateByQuat({ x: pt.x - obb.center.x, y: pt.y - obb.center.y, z: pt.z - obb.center.z }, obb.quat, true);
const localToWorld = (loc, obb) => { const r = rotateByQuat(loc, obb.quat, false); return { x: obb.center.x + r.x, y: obb.center.y + r.y, z: obb.center.z + r.z }; };

function segmentIntersectsBox(a, b, hx, hy, hz, eps = 1e-4) {
  let tMin = 0, tMax = 1;
  const ax = [a.x, a.y, a.z], bx = [b.x, b.y, b.z], lim = [hx - eps, hy - eps, hz - eps];
  for (let i = 0; i < 3; i++) {
    const d = bx[i] - ax[i];
    if (Math.abs(d) < 1e-9) {
      if (ax[i] < -lim[i] || ax[i] > lim[i]) return false;
    } else {
      let t1 = (-lim[i] - ax[i]) / d, t2 = (lim[i] - ax[i]) / d;
      if (t1 > t2) { const t = t1; t1 = t2; t2 = t; }
      tMin = Math.max(tMin, t1); tMax = Math.min(tMax, t2);
      if (tMin > tMax) return false;
    }
  }
  return tMax > 0.005 && tMin < 0.995;
}

/** Collects active solid obstacles in world SI coordinates (cargo shell, cargo_oog, beams, trailers). */
export function collectActiveSolidObstaclesSI({ state = {}, phy = {}, extraObstacles = null } = {}) {
  const obs = [];
  const L = Math.max(0.5, Number(state.L) || 6.0), W = Math.max(0.5, Number(state.W) || 2.4), H = Math.max(0.4, Number(state.H) || 2.5);
  const cPos = phy.cargoPos ? { x: phy.cargoPos.x || 0, y: phy.cargoPos.y || 0, z: phy.cargoPos.z || 0 } : { x: 0, y: H * 0.5, z: 0 };
  const cQuat = phy.cargoQuat ? { x: phy.cargoQuat.x || 0, y: phy.cargoQuat.y || 0, z: phy.cargoQuat.z || 0, w: phy.cargoQuat.w !== undefined ? phy.cargoQuat.w : 1 } : { x: 0, y: 0, z: 0, w: 1 };
  const ct = String(state.cargoType || 'container').toLowerCase();
  const isFlat = /flatrack/.test(ct), isPlat = /platform/.test(ct);
  const isOpen = /opentop|halfheight/.test(ct) || (/hardtop/.test(ct) && state.isoVariant === 'openRoof');
  const pushLoc = (id, role, lx, ly, lz, hx, hy, hz, materialClass, yieldStrengthMPa) => {
    obs.push({ id, role, center: localToWorld({ x: lx, y: ly, z: lz }, { center: cPos, quat: cQuat }), quat: cQuat, halfExtents: { x: hx, y: hy, z: hz }, materialClass, yieldStrengthMPa });
  };

  if (isFlat || isPlat) {
    const minDeck = isPlat ? 0.646 : (L < 8 ? 0.365 : 0.650);
    const deckH = Math.max(minDeck, Number.isFinite(state.measuredDeckTopY) ? state.measuredDeckTopY : minDeck);
    const deckTopLocalY = -H * 0.5 + Math.min(H, deckH);
    pushLoc('cargo_deck', 'cargo_shell', 0, -H * 0.5 + deckH * 0.5, 0, L * 0.5, deckH * 0.5, W * 0.5, 'ship_tanktop', 235);
    if (!isPlat && state.isoVariant !== 'collapsed') {
      pushLoc('cargo_wall_pos', 'cargo_shell', L * 0.5 - 0.135, 0, 0, 0.135, H * 0.5, W * 0.5, 'sheet_steel', 180);
      pushLoc('cargo_wall_neg', 'cargo_shell', -L * 0.5 + 0.135, 0, 0, 0.135, H * 0.5, W * 0.5, 'sheet_steel', 180);
    }
    const oogSt = phy.oogState?.status || 'secured';
    if (state.oogHasCargo !== false && oogSt !== 'falling' && oogSt !== 'grounded') {
      const cL = clamp(Number(state.oogCargoL) || L * 0.72, 0.6, 24.0), cW = clamp(Number(state.oogCargoW) || W * 1.28, 0.6, 8.0), cH = clamp(Number(state.oogCargoH) || H * 1.08, 0.4, 8.0);
      const ox = (Number(state.oogCargoOffsetX) || 0) + (oogSt === 'sliding' && phy.oogState?.localPos ? phy.oogState.localPos.x : 0), oz = (Number(state.oogCargoOffsetZ) || 0) + (oogSt === 'sliding' && phy.oogState?.localPos ? phy.oogState.localPos.z : 0);
      const matCls = state.oogMaterialClass === 'sheet_steel' ? 'sheet_steel' : 'wood_crate';
      pushLoc('cargo_oog', 'cargo_oog', ox, deckTopLocalY + 0.13 + (cH + 0.015) * 0.5, oz, cL * 0.5 + 0.03, (cH + 0.015) * 0.5, cW * 0.5 + 0.03, matCls, matCls === 'sheet_steel' ? 180 : 45);
    }
  } else if (isOpen) {
    pushLoc('cargo_shell', 'cargo_shell', 0, 0, 0, L * 0.5, H * 0.5, W * 0.5, 'sheet_steel', 180);
    if (state.oogHasCargo !== false) {
      const dm = resolveOpenTopTarpDomeEnvelopeSI(state);
      pushLoc('cargo_tarp_dome', 'cargo_shell', dm.cx, dm.domeCenterY, dm.cz, dm.domeHx, dm.domeHy, dm.domeHz, dm.hasTarp ? 'wood_crate' : 'sheet_steel', 45);
    }
  } else {
    const isWood = /crate|wood/.test(ct);
    pushLoc('cargo_shell', 'cargo_shell', 0, 0, 0, L * 0.5, H * 0.5, W * 0.5, isWood ? 'wood_crate' : 'sheet_steel', isWood ? 45 : 180);
  }
  for (const b of phy.beams || []) {
    if (!b?.x || !b?.q) continue;
    const isZ = b.axis === 'z', isFrm = b.axis === 'frame', bLen = (b.len || b.length || state.beamLength || L) * 0.5, bRad = Math.max(0.14, Number(b.radius) || 0.18);
    obs.push({ id: `beam:${b.id}`, role: 'beam', center: { x: b.x.x, y: b.x.y, z: b.x.z }, quat: { x: b.q.x, y: b.q.y, z: b.q.z, w: b.q.w }, halfExtents: { x: isZ ? bRad : bLen, y: bRad, z: isZ ? bLen : (isFrm ? W * 0.5 : bRad) }, materialClass: 'forged_steel', yieldStrengthMPa: 450 });
  }
  if (Array.isArray(extraObstacles)) for (const ex of extraObstacles) if (ex?.center && ex?.halfExtents) obs.push(ex);
  return obs;
}
function planeWrapCorners2D(uA, vA, uB, vB, hu, hv, signV) {
  const dirU = uB >= uA ? 1 : -1, c1 = { u: -dirU * hu, v: signV * hv }, c2 = { u: dirU * hu, v: signV * hv }, turnSign = -dirU * signV;
  const cross2 = (p, q, r) => (q.u - p.u) * (r.v - p.v) - (q.v - p.v) * (r.u - p.u), hull = [{ u: uA, v: vA }];
  const uMin = Math.min(uA, uB) - hu * 2, uMax = Math.max(uA, uB) + hu * 2;
  for (const pt of [c1, c2, { u: uB, v: vB }]) {
    if (pt !== hull[0] && (pt.u < uMin || pt.u > uMax)) continue;
    while (hull.length >= 2 && cross2(hull[hull.length - 2], hull[hull.length - 1], pt) * turnSign <= 1e-7) hull.pop();
    hull.push(pt);
  }
  return hull.slice(1, -1);
}
const AXES_LIST = [
  ['z', 'y', 'x', 1, 'roof_alongX'], ['x', 'y', 'z', 1, 'roof_alongZ'],
  ['y', 'z', 'x', 1, 'flank_posZ'], ['y', 'z', 'x', -1, 'flank_negZ'], ['y', 'x', 'z', 1, 'end_posX'], ['y', 'x', 'z', -1, 'end_negX'],
  ['x', 'z', 'y', 1, 'vert_posZ'], ['x', 'z', 'y', -1, 'vert_negZ'], ['z', 'x', 'y', 1, 'vert_posX'], ['z', 'x', 'y', -1, 'vert_negX']
];
function tryBuildCandidate(locA, locB, obb, pad, axes, dentGrooves, prevStiction, frictionMuS) {
  const [uKey, vKey, wKey, signV, edgeTag] = axes;
  const he = { x: obb.halfExtents.x + pad, y: obb.halfExtents.y + pad, z: obb.halfExtents.z + pad };
  const corners2D = planeWrapCorners2D(locA[uKey], locA[vKey], locB[uKey], locB[vKey], he[uKey], he[vKey], signV);
  if (!corners2D.length) return null;
  let maxGroove = 0; const kLocs = [], edgeIds = [];
  for (let i = 0; i < corners2D.length; i++) {
    const c = corners2D[i], eId = `${edgeTag}_${i}`; edgeIds.push(eId);
    const groove = Math.min(0.055, Number(dentGrooves?.get?.(`${obb.id}:${eId}`)) || Number(dentGrooves?.get?.(`${obb.id}:${edgeTag}`)) || 0);
    if (groove > maxGroove) maxGroove = groove;
    const vVal = Math.sign(c.v) * Math.max(obb.halfExtents[vKey] + 0.002, Math.abs(c.v) - groove);
    const dA = Math.hypot(locA[uKey] - c.u, locA[vKey] - vVal), dB = Math.hypot(locB[uKey] - c.u, locB[vKey] - vVal);
    let wOpt = clamp((dB * locA[wKey] + dA * locB[wKey]) / Math.max(1e-6, dA + dB), -he[wKey], he[wKey]);
    if (corners2D.length === 1 && prevStiction?.has?.(`${obb.id}:${eId}`)) {
      const wPrev = clamp(prevStiction.get(`${obb.id}:${eId}`), -he[wKey], he[wKey]), pPrev = { [uKey]: c.u, [vKey]: vVal, [wKey]: wPrev };
      const du = { x: locA.x - pPrev.x, y: locA.y - pPrev.y, z: locA.z - pPrev.z }, dd = { x: locB.x - pPrev.x, y: locB.y - pPrev.y, z: locB.z - pPrev.z };
      const lu = Math.hypot(du.x, du.y, du.z) || 1, ld = Math.hypot(dd.x, dd.y, dd.z) || 1;
      const sum = { x: du.x / lu + dd.x / ld, y: du.y / lu + dd.y / ld, z: du.z / lu + dd.z / ld };
      const fTan = Math.abs(sum[wKey]), fNorm = Math.hypot(sum[uKey], sum[vKey]);
      if (fNorm > 1e-5 && fTan <= frictionMuS * fNorm) wOpt = wPrev;
    }
    kLocs.push({ [uKey]: c.u, [vKey]: vVal, [wKey]: wOpt });
  }
  const polyLoc = [locA, ...kLocs, locB], chkPad = Math.max(0.002, pad - maxGroove * 1.05);
  for (let i = 0; i < polyLoc.length - 1; i++) if (segmentIntersectsBox(polyLoc[i], polyLoc[i + 1], obb.halfExtents.x + chkPad, obb.halfExtents.y + chkPad, obb.halfExtents.z + chkPad, 0.003)) return null;
  let len = 0; for (let i = 0; i < polyLoc.length - 1; i++) len += dist3(polyLoc[i], polyLoc[i + 1]);
  return { len, kLocs, edgeIds, wKey };
}

/** Solves shortest exterior geodesic edge-kink path around active solid OBBs (0.0mm penetration + edge stiction). */
export function solveConvexEdgeCableDeflection({
  anchorA, anchorB, obstacles = [], cableRadiusM = 0.012, clearanceM = 0.002,
  dentGrooves = null, prevStictionState = null, frictionMuS = 0.32, skipObstacleIds = null
} = {}) {
  const pad = Math.max(0.006, Number(cableRadiusM) || 0.012) + Math.max(0, Number(clearanceM) || 0.002);
  let anyHit = false;
  for (let idx = 0; idx < obstacles.length; idx++) {
    const obb = obstacles[idx];
    if (!obb || skipObstacleIds?.has?.(obb.id)) continue;
    if (segmentIntersectsBox(worldToLocal(anchorA, obb), worldToLocal(anchorB, obb), obb.halfExtents.x + pad, obb.halfExtents.y + pad, obb.halfExtents.z + pad, 0.002)) {
      anyHit = true; break;
    }
  }
  if (!anyHit) {
    return { deflected: false, points: [anchorA, anchorB], kinkIndices: [], kinks: [], geometricLengthM: dist3(anchorA, anchorB), stictionState: prevStictionState };
  }
  const pts = [{ x: anchorA.x, y: anchorA.y, z: anchorA.z }, { x: anchorB.x, y: anchorB.y, z: anchorB.z }];
  const kinks = [], nextStiction = new Map();

  for (const obb of obstacles) {
    if (!obb || skipObstacleIds?.has?.(obb.id)) continue;
    const updated = [pts[0]];
    for (let s = 0; s < pts.length - 1; s++) {
      const a = pts[s], b = pts[s + 1];
      const locA = worldToLocal(a, obb), locB = worldToLocal(b, obb);
      if (!segmentIntersectsBox(locA, locB, obb.halfExtents.x + pad, obb.halfExtents.y + pad, obb.halfExtents.z + pad, 0.002)) {
        updated.push(b); continue;
      }
      let best = null;
      for (const ax of AXES_LIST) {
        const cand = tryBuildCandidate(locA, locB, obb, pad, ax, dentGrooves, prevStictionState, frictionMuS);
        if (cand && (!best || cand.len < best.len)) best = cand;
      }
      if (!best) { updated.push(b); continue; }
      for (let i = 0; i < best.kLocs.length; i++) {
        const kl = best.kLocs[i], eId = best.edgeIds[i], wPt = localToWorld(kl, obb), wBefore = updated[updated.length - 1];
        const uUp = { x: wBefore.x - wPt.x, y: wBefore.y - wPt.y, z: wBefore.z - wPt.z };
        const lu = Math.hypot(uUp.x, uUp.y, uUp.z) || 1;
        uUp.x /= lu; uUp.y /= lu; uUp.z /= lu;
        const nLoc = {
          x: Math.abs(kl.x) >= obb.halfExtents.x ? -Math.sign(kl.x) : 0,
          y: Math.abs(kl.y) >= obb.halfExtents.y ? -Math.sign(kl.y) : 0,
          z: Math.abs(kl.z) >= obb.halfExtents.z ? -Math.sign(kl.z) : 0
        };
        const nl = Math.hypot(nLoc.x, nLoc.y, nLoc.z) || 1;
        nextStiction.set(`${obb.id}:${eId}`, kl[best.wKey]);
        kinks.push({
          obstacleId: obb.id, edgeId: eId, materialClass: obb.materialClass || 'sheet_steel',
          yieldStrengthMPa: Number(obb.yieldStrengthMPa) || 180, worldPoint: wPt, localPoint: kl,
          inwardNormal: rotateByQuat({ x: nLoc.x / nl, y: nLoc.y / nl, z: nLoc.z / nl }, obb.quat, false),
          uUp, uDown: null, bendAngleRad: 0, bendAngleDeg: 0, pointIndex: updated.length
        });
        updated.push(wPt);
      }
      updated.push(b);
    }
    pts.length = 0; pts.push(...updated);
  }
  for (const k of kinks) {
    const nxt = pts[Math.min(pts.length - 1, k.pointIndex + 1)];
    const uDn = { x: nxt.x - k.worldPoint.x, y: nxt.y - k.worldPoint.y, z: nxt.z - k.worldPoint.z };
    const ld = Math.hypot(uDn.x, uDn.y, uDn.z) || 1;
    k.uDown = { x: uDn.x / ld, y: uDn.y / ld, z: uDn.z / ld };
    k.bendAngleRad = Math.acos(clamp(-(k.uUp.x * k.uDown.x + k.uUp.y * k.uDown.y + k.uUp.z * k.uDown.z), -1, 1));
    k.bendAngleDeg = +(k.bendAngleRad * 180 / Math.PI).toFixed(2);
  }
  let geometricLengthM = 0;
  for (let i = 1; i < pts.length; i++) geometricLengthM += dist3(pts[i - 1], pts[i]);
  return { deflected: kinks.length > 0, points: pts, kinkIndices: kinks.map((k) => k.pointIndex), kinks, geometricLengthM, stictionState: nextStiction };
}

/** Splits any slack/broken polyline sub-segment slicing through solid OBB edges (0.0mm interior clip). */
export function deflectSlackPolylineOutsideObstaclesSI(points, obstacles = [], cableRadiusM = 0.012, skipObstacleIds = null) {
  if (!Array.isArray(points) || points.length < 2 || !obstacles.length) return points || [];
  let minX = Infinity, minY = Infinity, minZ = Infinity, maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
  for (let i = 0; i < points.length; i++) {
    const p = points[i];
    if (p.x < minX) minX = p.x; if (p.x > maxX) maxX = p.x;
    if (p.y < minY) minY = p.y; if (p.y > maxY) maxY = p.y;
    if (p.z < minZ) minZ = p.z; if (p.z > maxZ) maxZ = p.z;
  }
  const margin = (Number(cableRadiusM) || 0.012) + 0.02;
  let mayOverlap = false;
  for (let i = 0; i < obstacles.length; i++) {
    const obb = obstacles[i];
    if (!obb || skipObstacleIds?.has?.(obb.id)) continue;
    const r = Math.hypot(obb.halfExtents.x, obb.halfExtents.y, obb.halfExtents.z) + margin;
    if (obb.center.x + r >= minX && obb.center.x - r <= maxX && obb.center.y + r >= minY && obb.center.y - r <= maxY && obb.center.z + r >= minZ && obb.center.z - r <= maxZ) {
      mayOverlap = true; break;
    }
  }
  if (!mayOverlap) return points;
  const out = [{ x: points[0].x, y: points[0].y, z: points[0].z }];
  for (let i = 0; i < points.length - 1; i++) {
    const res = solveConvexEdgeCableDeflection({ anchorA: points[i], anchorB: points[i + 1], obstacles, cableRadiusM, clearanceM: 0.002, skipObstacleIds });
    for (let j = 1; j < res.points.length; j++) out.push(res.points[j]);
  }
  return out;
}

/** Resamples polyline while preserving every exact kink vertex P_kink as an explicit node (never rounding corners). */
export function resamplePolylinePreservingKinksSI(points, kinkIndices = [], targetSegments = 16) {
  if (!Array.isArray(points) || points.length < 2) return points || [];
  const anchors = Array.from(new Set([0, ...kinkIndices.filter((idx) => idx > 0 && idx < points.length - 1), points.length - 1])).sort((a, b) => a - b);
  let total = 0;
  const spanLens = [];
  for (let s = 0; s < anchors.length - 1; s++) {
    let sl = 0;
    for (let i = anchors[s]; i < anchors[s + 1]; i++) sl += dist3(points[i], points[i + 1]);
    spanLens.push(sl); total += sl;
  }
  const out = [];
  for (let s = 0; s < anchors.length - 1; s++) {
    const pStart = points[anchors[s]], pEnd = points[anchors[s + 1]];
    const nSub = Math.max(1, Math.round((spanLens[s] / Math.max(1e-6, total)) * targetSegments));
    if (s === 0) out.push({ ...pStart });
    for (let k = 1; k < nSub; k++) {
      const f = k / nSub;
      out.push({ x: pStart.x + (pEnd.x - pStart.x) * f, y: pStart.y + (pEnd.y - pStart.y) * f, z: pStart.z + (pEnd.z - pStart.z) * f });
    }
    out.push({ ...pEnd });
  }
  return out;
}
