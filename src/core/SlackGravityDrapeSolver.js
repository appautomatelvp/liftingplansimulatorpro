// @purpose: Bộ giải thuần SI chống vồng ngược cáp chùng (-Y catenary chuẩn trọng lực) & rủ ôm vật cản OBB không xuyên khối (0 DOM / 0 Three.js)

const dist3 = (a, b) => Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);

function rotateVecByQuat(v, q, inv = false) {
  const qx = inv ? -(q?.x || 0) : (q?.x || 0);
  const qy = inv ? -(q?.y || 0) : (q?.y || 0);
  const qz = inv ? -(q?.z || 0) : (q?.z || 0);
  const qw = q?.w !== undefined ? q.w : 1;
  const x = v.x, y = v.y, z = v.z;
  const ix = qw * x + qy * z - qz * y;
  const iy = qw * y + qz * x - qx * z;
  const iz = qw * z + qx * y - qy * x;
  const iw = -qx * x - qy * y - qz * z;
  return {
    x: ix * qw - iw * qx - iy * qz + iz * qy,
    y: iy * qw - iw * qy - iz * qx + ix * qz,
    z: iz * qw - iw * qz - ix * qy + iy * qx
  };
}

function toObbLocal(pt, obb) {
  return rotateVecByQuat(
    { x: pt.x - obb.center.x, y: pt.y - obb.center.y, z: pt.z - obb.center.z },
    obb.quat,
    true
  );
}

function toObbWorld(loc, obb) {
  const r = rotateVecByQuat(loc, obb.quat, false);
  return { x: obb.center.x + r.x, y: obb.center.y + r.y, z: obb.center.z + r.z };
}

function isNearAnySupportSI(pt, obstacles, skipObstacleIds, floorY, supportPadM) {
  if (pt.y <= floorY + supportPadM) return true;
  if (!Array.isArray(obstacles)) return false;
  for (let i = 0; i < obstacles.length; i++) {
    const obb = obstacles[i];
    if (!obb?.center || !obb?.halfExtents || skipObstacleIds?.has?.(obb.id)) continue;
    const loc = toObbLocal(pt, obb);
    const hx = obb.halfExtents.x, hy = obb.halfExtents.y, hz = obb.halfExtents.z;
    if (
      Math.abs(loc.x) <= hx + supportPadM &&
      Math.abs(loc.z) <= hz + supportPadM &&
      loc.y >= -hy - supportPadM &&
      loc.y <= hy + supportPadM
    ) {
      return true;
    }
  }
  return false;
}

function measureArcSI(pts) {
  let acc = 0;
  for (let i = 1; i < pts.length; i++) acc += dist3(pts[i - 1], pts[i]);
  return acc;
}

/** Detects non-physical upward convex arching (y > free-span chord) or upside-down sag on a slack polyline. */
export function detectAntiGravitySlackArchSI(
  pts,
  pointA,
  pointB,
  obstacles = [],
  { floorY = 0.025, supportPadM = 0.095, chordTolM = 0.014, skipObstacleIds = null } = {}
) {
  if (!Array.isArray(pts) || pts.length < 3 || !pointA || !pointB) {
    return { hasUpwardArch: false, maxArchAboveChordM: 0, worstIndex: -1 };
  }
  const n = pts.length - 1;
  const supported = new Uint8Array(n + 1);
  supported[0] = 1;
  supported[n] = 1;
  for (let i = 1; i < n; i++) {
    if (isNearAnySupportSI(pts[i], obstacles, skipObstacleIds, floorY, supportPadM)) supported[i] = 1;
  }

  let maxArch = 0;
  let worstIndex = -1;
  let minDroop = Infinity;
  let s = 0;
  while (s < n) {
    let e = s + 1;
    while (e < n && !supported[e]) e++;
    if (e - s >= 2) {
      const pS = s === 0 ? pointA : pts[s];
      const pE = e === n ? pointB : pts[e];
      const spanDist = dist3(pS, pE);
      const spanArc = measureArcSI(pts.slice(s, e + 1));
      const hSpan = Math.hypot(pE.x - pS.x, pE.z - pS.z);
      let accSub = 0;
      for (let i = s + 1; i < e; i++) {
        accSub += dist3(pts[i - 1], pts[i]);
        const fracH = hSpan > 0.05
          ? ((pts[i].x - pS.x) * (pE.x - pS.x) + (pts[i].z - pS.z) * (pE.z - pS.z)) / (hSpan * hSpan)
          : (spanArc > 1e-6 ? accSub / spanArc : (i - s) / (e - s));
        const t = Math.max(0, Math.min(1, Number.isFinite(fracH) ? fracH : (i - s) / (e - s)));
        const linY = pS.y + (pE.y - pS.y) * t;
        const arch = pts[i].y - linY;
        if (arch > maxArch) { maxArch = arch; worstIndex = i; }
        const droop = linY - pts[i].y;
        if (i === Math.floor((s + e) * 0.5) && droop < minDroop) minDroop = droop;
      }
      if (s === 0 && e === n && spanArc > spanDist * 1.005 && minDroop < 0.002 && Math.min(pS.y, pE.y) > floorY + 0.08) {
        maxArch = Math.max(maxArch, chordTolM + 0.02);
        if (worstIndex < 0) worstIndex = Math.floor(n * 0.5);
      }
    }
    s = e;
  }
  return { hasUpwardArch: maxArch > chordTolM, maxArchAboveChordM: maxArch, worstIndex };
}

function buildVerticalDroopPtsSI(pointA, pointB, targetLenM, segments, floorY) {
  const n = Math.max(8, segments | 0);
  const pts = new Array(n + 1);
  const chord = dist3(pointA, pointB);
  const L0 = Math.max(chord, targetLenM || chord);
  let lo = 0;
  let hi = Math.max(0.06, (L0 - chord) * 2.1 + 0.35);
  for (let it = 0; it < 22; it++) {
    const mid = 0.5 * (lo + hi);
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const rawY = pointA.y + (pointB.y - pointA.y) * t - mid * Math.sin(Math.PI * t);
      pts[i] = {
        x: pointA.x + (pointB.x - pointA.x) * t,
        y: (i === 0 || i === n) ? rawY : Math.max(floorY, rawY),
        z: pointA.z + (pointB.z - pointA.z) * t
      };
    }
    if (measureArcSI(pts) < L0) lo = mid; else hi = mid;
  }
  pts[0] = { x: pointA.x, y: pointA.y, z: pointA.z };
  pts[n] = { x: pointB.x, y: pointB.y, z: pointB.z };
  return pts;
}

function pushOutFromObbListSI(pt, obstacles, skipObstacleIds, padM, floorY, canLiftToRoof) {
  let out = { x: pt.x, y: pt.y, z: pt.z };
  let touched = false;
  for (let i = 0; i < obstacles.length; i++) {
    const obb = obstacles[i];
    if (!obb?.center || !obb?.halfExtents || skipObstacleIds?.has?.(obb.id)) continue;
    const loc = toObbLocal(out, obb);
    const ex = obb.halfExtents.x + padM, ey = obb.halfExtents.y + padM, ez = obb.halfExtents.z + padM;
    const dx = ex - Math.abs(loc.x), dyTop = ey - loc.y, dyBot = loc.y + ey, dz = ez - Math.abs(loc.z);
    if (dx <= 0 || dyTop <= 0 || dyBot <= 0 || dz <= 0) continue;
    touched = true;
    const sideMin = Math.min(dx, dz);
    if (canLiftToRoof && (dyTop <= sideMin * 1.65 || loc.y >= obb.halfExtents.y * 0.25)) {
      loc.y = ey + 0.004;
    } else if (dx <= dz) {
      loc.x = (loc.x >= 0 ? 1 : -1) * (ex + 0.004);
    } else {
      loc.z = (loc.z >= 0 ? 1 : -1) * (ez + 0.004);
    }
    out = toObbWorld(loc, obb);
    if (out.y < floorY) out.y = floorY;
  }
  return { point: out, touched };
}

/** Generates a strict downward-drooping (-Y) slack cable curve draped over solid OBB obstacles (0mm upward arch & 0mm clip). */
export function solveObstacleAwareGravityDrapeSI(
  pointA,
  pointB,
  targetLenM,
  { segments = 24, obstacles = [], skipObstacleIds = null, padM = 0.032, floorY = 0.025 } = {}
) {
  const n = Math.max(8, segments | 0);
  const chord = dist3(pointA, pointB);
  const L0 = Math.max(chord, Number(targetLenM) || chord);
  const pts = buildVerticalDroopPtsSI(pointA, pointB, L0, n, floorY);
  if (L0 <= chord * 1.003 || !Array.isArray(obstacles) || !obstacles.length) return pts;

  const canLift = Math.max(pointA.y, pointB.y) > floorY + 0.2;
  const pinned = new Uint8Array(n + 1);
  pinned[0] = 1;
  pinned[n] = 1;
  for (let pass = 0; pass < 3; pass++) {
    for (let i = 1; i < n; i++) {
      const res = pushOutFromObbListSI(pts[i], obstacles, skipObstacleIds, padM, floorY, canLift);
      if (res.touched) { pts[i] = res.point; pinned[i] = 1; }
      else if (pts[i].y <= floorY + 0.004) { pts[i].y = floorY; pinned[i] = 1; }
    }
  }

  // Relax every unsupported free-air span so no unsupported node ever arches above its span chord
  let s = 0;
  while (s < n) {
    let e = s + 1;
    while (e < n && !pinned[e]) e++;
    if (e - s >= 2) {
      const pS = pts[s], pE = pts[e];
      for (let i = s + 1; i < e; i++) {
        const t = (i - s) / (e - s);
        const linX = pS.x + (pE.x - pS.x) * t;
        const linY = pS.y + (pE.y - pS.y) * t;
        const linZ = pS.z + (pE.z - pS.z) * t;
        pts[i].x = linX;
        pts[i].z = linZ;
        if (pts[i].y > linY) pts[i].y = linY;
      }
    }
    s = e;
  }

  // Deepen downward (-Y) catenary sag strictly on unsupported nodes if obstacle wrapping left arc shorter than L0
  let arc = measureArcSI(pts);
  if (arc < L0 * 0.992) {
    let freeCount = 0;
    for (let i = 1; i < n; i++) if (!pinned[i]) freeCount++;
    if (freeCount > 0) {
      const baseY = pts.map((p) => p.y);
      let lo = 0, hi = Math.max(0.25, (L0 - arc) * 2.2);
      for (let it = 0; it < 16; it++) {
        const sag = 0.5 * (lo + hi);
        for (let i = 1; i < n; i++) {
          if (pinned[i]) continue;
          const t = i / n;
          pts[i].y = Math.max(floorY, baseY[i] - sag * Math.sin(Math.PI * t));
          const res = pushOutFromObbListSI(pts[i], obstacles, skipObstacleIds, padM, floorY, canLift);
          if (res.touched) pts[i] = res.point;
        }
        if (measureArcSI(pts) < L0) lo = sag; else hi = sag;
      }
    }
  }
  pts[0] = { x: pointA.x, y: pointA.y, z: pointA.z };
  pts[n] = { x: pointB.x, y: pointB.y, z: pointB.z };
  return pts;
}
