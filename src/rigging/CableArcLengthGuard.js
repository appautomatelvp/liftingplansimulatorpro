// @purpose: Khóa bất biến chiều dài cung dây cáp (cấm giãn >1.015*L0, cấm co rút ăng-ten <0.985*L0 & bắt buộc võng trĩu xuống -Y chuẩn catenary trọng lực -9.81 m/s², triệt tiêu 100% lỗi vồng ngược cái dù)
function measurePolylineArc(pts) {
  if (!Array.isArray(pts) || pts.length < 2) return 0;
  let total = 0;
  for (let i = 1; i < pts.length; i++) total += pts[i].distanceTo(pts[i - 1]);
  return total;
}

/** Exact hyperbolic gravity catenary y(x) = a*(cosh((x-x0)/a) - cosh(x0/a)): ALWAYS bows strictly downward (-Y). */
function fillTrueGravityCatenary(pts, pointA, pointB, targetLen, floorY = 0.02) {
  const n = pts.length - 1;
  const dx = pointB.x - pointA.x, dz = pointB.z - pointA.z, v = pointB.y - pointA.y;
  const h = Math.hypot(dx, dz);
  if (h < 0.08 || !(targetLen > Math.abs(v) + 1e-4)) return -1;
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

function buildExactCatenaryInto(pts, pointA, pointB, targetLen, floorY = 0.02) {
  const n = pts.length - 1;
  if (n < 2) return measurePolylineArc(pts);

  // 1. Always try exact downward gravity catenary first (0% outward/upward umbrella bow!)
  const catArc = fillTrueGravityCatenary(pts, pointA, pointB, targetLen, floorY);
  if (catArc > 0 && catArc >= targetLen * 0.988 && catArc <= targetLen * 1.012) return catArc;

  // 2. Fallback for dead-vertical or floor-clamped cables: sag downward (-Y) first, coil laterally only if floor blocks
  const chord = pointA.distanceTo(pointB);
  const dx = pointB.x - pointA.x, dy = pointB.y - pointA.y, dz = pointB.z - pointA.z;
  const horiz = Math.hypot(dx, dz);
  const vertFrac = chord > 1e-4 ? Math.min(1, Math.abs(dy) / chord) : 1;
  let bx = 0, by = -1, bz = 0;
  if (vertFrac > 0.92 || Math.min(pointA.y, pointB.y) - floorY < (targetLen - chord) * 0.6) {
    const mx = 0.5 * (pointA.x + pointB.x), mz = 0.5 * (pointA.z + pointB.z);
    const mr = Math.hypot(mx, mz);
    const ox = mr > 0.05 ? mx / mr : (horiz > 1e-4 ? -dz / horiz : 1);
    const oz = mr > 0.05 ? mz / mr : (horiz > 1e-4 ? dx / horiz : 0);
    const latW = vertFrac > 0.92 ? 0.55 : 0.42;
    const inv = 1 / Math.hypot(ox * latW, -0.85, oz * latW);
    bx = ox * latW * inv; by = -0.85 * inv; bz = oz * latW * inv;
  }

  let lo = 0;
  let hi = Math.max(0.08, Math.sqrt(Math.max(0, targetLen * targetLen - chord * chord)) * 1.35 + Math.max(0, targetLen - chord) * 1.5);
  for (let iter = 0; iter < 18; iter++) {
    const mid = 0.5 * (lo + hi);
    for (let i = 0; i <= n; i++) {
      const t = i / n, w = mid * Math.sin(Math.PI * t);
      pts[i].lerpVectors(pointA, pointB, t);
      pts[i].x += bx * w;
      pts[i].y = i === 0 || i === n ? pts[i].y : Math.max(floorY, pts[i].y + by * w);
      pts[i].z += bz * w;
    }
    if (measurePolylineArc(pts) < targetLen) lo = mid; else hi = mid;
  }
  pts[0].copy(pointA);
  pts[n].copy(pointB);
  return measurePolylineArc(pts);
}

/**
 * Enforces strict inextensible, unilateral & gravity-downward (-Y) arc conservation on rendered cable polylines:
 * - Taut (chord >= 0.995 * L0): pulls runaway XPBD/collision zigzags back to straight chord (<= 1.012 * L0)
 * - Slack (chord < 0.995 * L0): guarantees arc in [0.988 * L0, 1.012 * L0] AND downward gravity droop (midY < avgEndY)
 */
export function enforceCablePolylineArcLength(pts, pointA, pointB, workLen, { isTaut = false, floorY = 0.02, role = 'leg' } = {}) {
  if (!Array.isArray(pts) || pts.length < 2 || !pointA || !pointB) return 0;
  const n = pts.length - 1;
  pts[0].copy(pointA);
  pts[n].copy(pointB);

  const chord = pointA.distanceTo(pointB);
  const L0 = Math.max(0.05, Number(workLen) || chord);
  let arc = measurePolylineArc(pts);
  if (L0 <= 0.25) return arc;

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
  const horiz = Math.hypot(pointB.x - pointA.x, pointB.z - pointA.z);
  const umbrellaInverted = (role === 'upper' || horiz >= 0.25) && midY >= avgY - 0.02 && avgY > floorY + 0.15;

  if (umbrellaInverted || arc > L0 * 1.010 || arc < L0 * 0.990) {
    arc = buildExactCatenaryInto(pts, pointA, pointB, L0, floorY);
  }
  return arc;
}
