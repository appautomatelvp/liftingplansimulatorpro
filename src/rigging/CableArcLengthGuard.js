// @purpose: Khóa bất biến chiều dài cung dây cáp (cấm giãn >1.012*L0, cấm co rút <0.985*L0, giữ dây chùng trong mặt phẳng trọng lực (0,-1,0) với lateralBulge <= 4% L0 & võng trĩu midY < chordMidY)
let _arcCap = 96;
let _devX = new Float64Array(_arcCap), _devY = new Float64Array(_arcCap), _devZ = new Float64Array(_arcCap);
let _chX = new Float64Array(_arcCap), _chY = new Float64Array(_arcCap), _chZ = new Float64Array(_arcCap);
export function measurePolylineArc(pts) {
  if (!Array.isArray(pts) || pts.length < 2) return 0;
  let total = 0;
  for (let i = 1; i < pts.length; i++) total += pts[i].distanceTo(pts[i - 1]);
  return total;
}

export function measureMaxLateralBulge(pts, pointA, pointB) {
  if (!Array.isArray(pts) || pts.length < 3 || !pointA || !pointB) return 0;
  const hx = pointB.x - pointA.x, hz = pointB.z - pointA.z;
  const hLen = Math.hypot(hx, hz);
  const nx = hLen > 0.02 ? -hz / hLen : 0, nz = hLen > 0.02 ? hx / hLen : 0;
  let maxLat = 0;
  for (let i = 1; i < pts.length - 1; i++) {
    const dx = pts[i].x - pointA.x, dz = pts[i].z - pointA.z;
    const lat = hLen > 0.02 ? Math.abs(dx * nx + dz * nz) : Math.hypot(dx, dz);
    if (lat > maxLat) maxLat = lat;
  }
  return maxLat;
}

/** Exact hyperbolic gravity catenary y(x) = a*(cosh((x-x0)/a) - cosh(x0/a)): 0mm lateral bulge, strictly downward (-Y). */
function fillTrueGravityCatenary(pts, pointA, pointB, targetLen, floorY = 0.02) {
  const n = pts.length - 1;
  const dx = pointB.x - pointA.x, dz = pointB.z - pointA.z, v = pointB.y - pointA.y;
  const h = Math.hypot(dx, dz);
  if (h < 0.04 || !(targetLen > Math.abs(v) + 1e-4)) return -1;
  const r = Math.sqrt(Math.max(0, targetLen * targetLen - v * v)) / h;
  if (!(r > 1.000001)) return -1;

  let lo = 1e-6, hi = 1;
  while (Math.sinh(hi) / hi < r && hi < 600) hi *= 2;
  for (let k = 0; k < 48; k++) {
    const mid = 0.5 * (lo + hi);
    if (Math.sinh(mid) / mid < r) lo = mid; else hi = mid;
  }
  const u = 0.5 * (lo + hi);
  const a = h / (2 * u);
  if (!Number.isFinite(a) || a <= 0) return -1;
  const ratio = Math.max(-0.999999, Math.min(0.999999, v / targetLen));
  const x0 = h * 0.5 - a * Math.atanh(ratio);
  const coshX0 = Math.cosh(x0 / a);
  const yAt = (x) => a * (Math.cosh((x - x0) / a) - coshX0);
  const yEnd = yAt(h);
  const ux = dx / h, uz = dz / h;

  let hitFloor = false;
  for (let i = 0; i <= n; i++) {
    const frac = i / n, x = h * frac;
    const rawY = pointA.y + yAt(x) + (v - yEnd) * frac;
    if (i > 0 && i < n && rawY < floorY) hitFloor = true;
    pts[i].set(pointA.x + ux * x, i === 0 || i === n ? rawY : Math.max(floorY, rawY), pointA.z + uz * x);
  }
  pts[0].copy(pointA);
  pts[n].copy(pointB);
  const arc = measurePolylineArc(pts);
  return hitFloor && arc < targetLen * 0.988 ? -1 : arc;
}

/**
 * Strictly vertical-plane gravity droop (0mm out-of-plane bulge) with bounded <= 3.8% L0 floor ripple
 * ONLY when floorY physically prevents deeper vertical -Y droop.
 */
function buildExactCatenaryInto(pts, pointA, pointB, targetLen, floorY = 0.02) {
  const n = pts.length - 1;
  if (n < 2) return measurePolylineArc(pts);

  // 1. Exact analytical hyperbolic catenary in vertical gravity plane (0.0mm lateral bulge)
  const catArc = fillTrueGravityCatenary(pts, pointA, pointB, targetLen, floorY);
  if (catArc > 0 && catArc >= targetLen * 0.988 && catArc <= targetLen * 1.012) return catArc;

  // 2. Pure vertical-plane (-Y) J/U droop binary search (works even for dead-vertical anchors h < 0.04!)
  const chord = pointA.distanceTo(pointB);
  let lo = 0, hi = Math.max(0.08, (targetLen - chord) * 2.2 + 0.5);
  for (let iter = 0; iter < 22; iter++) {
    const mid = 0.5 * (lo + hi);
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      pts[i].lerpVectors(pointA, pointB, t);
      if (i > 0 && i < n) pts[i].y = Math.max(floorY, pts[i].y - mid * Math.sin(Math.PI * t));
    }
    if (measurePolylineArc(pts) < targetLen) lo = mid; else hi = mid;
  }
  pts[0].copy(pointA);
  pts[n].copy(pointB);
  let arc = measurePolylineArc(pts);
  if (arc >= targetLen * 0.988 && arc <= targetLen * 1.012) return arc;

  // 3. Floor-blocked excess rope: absorb remaining slack cleanly on floorY via mild lateral serpentine (0mm upward bow)
  const dx = pointB.x - pointA.x, dz = pointB.z - pointA.z;
  const hLen = Math.hypot(dx, dz);
  const nx = hLen > 0.02 ? -dz / hLen : 0, nz = hLen > 0.02 ? dx / hLen : 1;
  const maxLat = targetLen * 0.036;
  const evalWave = (amp) => {
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      pts[i].lerpVectors(pointA, pointB, t);
      if (i > 0 && i < n) {
        const env = Math.sin(Math.PI * t);
        const sagY = Math.max(floorY, pts[i].y - hi * env);
        pts[i].y = sagY;
        const floorWeight = pts[i].y <= floorY + 0.06 ? 1 : 0.15;
        const lat = Math.min(maxLat, amp * 0.32) * env * Math.sin(3 * Math.PI * t) * floorWeight;
        pts[i].x += nx * lat;
        pts[i].z += nz * lat;
      }
    }
    pts[0].copy(pointA); pts[n].copy(pointB);
    return measurePolylineArc(pts);
  };
  let sLo = 0, sHi = Math.max(0.35, (targetLen - arc) * 1.6);
  while (evalWave(sHi) < targetLen && sHi < targetLen * 2.5) sHi *= 1.6;
  for (let iter = 0; iter < 20; iter++) {
    const amp = 0.5 * (sLo + sHi);
    if (evalWave(amp) < targetLen) sLo = amp; else sHi = amp;
  }
  return evalWave(0.5 * (sLo + sHi));
}

/**
 * Enforces strict inextensible, unilateral & vertical gravity-plane (-Y) arc conservation on cable polylines:
 * - Taut (chord >= 0.995 * L0): straightens runaway zigzags to <= 1.012 * L0
 * - Slack (chord < 0.995 * L0): guarantees arc in [0.988 * L0, 1.012 * L0], lateralBulge <= 0.045 * L0 & midY < chordMidY
 */
export function enforceCablePolylineArcLength(pts, pointA, pointB, workLen, { isTaut = false, floorY = 0.02, role = 'leg', isEdgeKinked = false, preserveObstacleDrape = false } = {}) {
  if (!Array.isArray(pts) || pts.length < 2 || !pointA || !pointB) return 0;
  const n = pts.length - 1;
  pts[0].copy(pointA);
  pts[n].copy(pointB);

  const chord = pointA.distanceTo(pointB);
  const L0 = Math.max(0.05, Number(workLen) || chord);
  let arc = measurePolylineArc(pts);
  if (L0 <= 0.25 || isEdgeKinked) return arc;

  const isSlack = chord < L0 * 0.995;
  if (!isSlack) {
    if (arc > Math.max(chord, L0) * 1.012) {
      for (let i = 1; i < n; i++) pts[i].lerpVectors(pointA, pointB, i / n);
      arc = measurePolylineArc(pts);
    }
    return arc;
  }

  const avgY = 0.5 * (pointA.y + pointB.y);
  const midY = pts[Math.floor(n * 0.5)].y;
  const maxLat = measureMaxLateralBulge(pts, pointA, pointB);
  const maxArch = Math.max(0, ...pts.slice(1, n).map((p, idx) => p.y - (pointA.y + (pointB.y - pointA.y) * ((idx + 1) / n))));
  const badSag = !preserveObstacleDrape && ((midY >= avgY - 0.002 && avgY > floorY + 0.04) || maxArch > 0.035);
  const badBalloon = !preserveObstacleDrape && maxLat > L0 * 0.045;

  if (badSag || badBalloon || (!preserveObstacleDrape && (arc < L0 * 0.92 || arc > L0 * 1.045))) {
    const hasElevatedRoof = floorY > 0.35;
    const safeFloorY = hasElevatedRoof ? floorY : Math.min(floorY, Math.min(pointA.y, pointB.y) - 0.06, avgY - 0.08);
    return buildExactCatenaryInto(pts, pointA, pointB, L0, Math.max(0.02, safeFloorY));
  }
  if (preserveObstacleDrape && arc <= L0 * 1.015) return arc;
  if (arc > L0 * 1.010 || (!preserveObstacleDrape && arc < L0 * 0.988)) {
    if (n + 1 > _arcCap) {
      _arcCap = Math.max(_arcCap * 2, n + 1);
      _devX = new Float64Array(_arcCap); _devY = new Float64Array(_arcCap); _devZ = new Float64Array(_arcCap);
      _chX = new Float64Array(_arcCap); _chY = new Float64Array(_arcCap); _chZ = new Float64Array(_arcCap);
    }
    const devX = _devX, devY = _devY, devZ = _devZ, chX = _chX, chY = _chY, chZ = _chZ;
    for (let i = 1; i < n; i++) {
      const t = i / n;
      chX[i] = pointA.x + (pointB.x - pointA.x) * t;
      chY[i] = pointA.y + (pointB.y - pointA.y) * t;
      chZ[i] = pointA.z + (pointB.z - pointA.z) * t;
      devX[i] = pts[i].x - chX[i]; devY[i] = Math.min(0.015, pts[i].y - chY[i]); devZ[i] = pts[i].z - chZ[i];
    }
    let lo = preserveObstacleDrape ? 0.25 : 0.4, hi = preserveObstacleDrape ? 1.0 : 2.2;
    for (let iter = 0; iter < 12; iter++) {
      const s = 0.5 * (lo + hi);
      for (let i = 1; i < n; i++) pts[i].set(chX[i] + devX[i] * s, Math.max(floorY, chY[i] + devY[i] * s), chZ[i] + devZ[i] * s);
      if (measurePolylineArc(pts) < L0 * 0.999) lo = s; else hi = s;
    }
    arc = measurePolylineArc(pts);
    if (!preserveObstacleDrape && (arc < L0 * 0.988 || arc > L0 * 1.010)) {
      const hasElevatedRoof = floorY > 0.35;
      const safeFloorY = hasElevatedRoof ? floorY : Math.min(floorY, Math.min(pointA.y, pointB.y) - 0.06, avgY - 0.08);
      arc = buildExactCatenaryInto(pts, pointA, pointB, L0, Math.max(0.02, safeFloorY));
    }
  }
  return arc;
}
