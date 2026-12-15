// @purpose: Khóa bất biến chiều dài cung dây cáp (cấm giãn >1.015*L0 do collision và cấm co rút ăng-ten <0.985*L0 cho cả cáp ngang lẫn cáp đứng)
function measurePolylineArc(pts) {
  if (!Array.isArray(pts) || pts.length < 2) return 0;
  let total = 0;
  for (let i = 1; i < pts.length; i++) total += pts[i].distanceTo(pts[i - 1]);
  return total;
}

function buildExactCatenaryInto(pts, pointA, pointB, targetLen, floorY = 0.02) {
  const n = pts.length - 1;
  if (n < 2) return measurePolylineArc(pts);
  const chord = pointA.distanceTo(pointB);
  const dx = pointB.x - pointA.x, dy = pointB.y - pointA.y, dz = pointB.z - pointA.z;
  const horiz = Math.hypot(dx, dz);
  // Steep/vertical cables cannot gain arc length from pure -Y droop: bow outward perpendicularly in XZ + gravity droop!
  const vertFrac = chord > 1e-4 ? Math.min(1, Math.abs(dy) / chord) : 1;
  let bx = 0, by = -1, bz = 0;
  if (vertFrac > 0.65) {
    // Outward radial direction away from cargo center (0,*,0) so slack bows cleanly outside container
    const mx = 0.5 * (pointA.x + pointB.x), mz = 0.5 * (pointA.z + pointB.z);
    const mr = Math.hypot(mx, mz);
    const ox = mr > 0.05 ? mx / mr : (horiz > 1e-4 ? dx / horiz : 1);
    const oz = mr > 0.05 ? mz / mr : (horiz > 1e-4 ? dz / horiz : 0);
    const latW = Math.min(1, (vertFrac - 0.5) * 2.0);
    const inv = 1 / Math.hypot(ox * latW, -(1 - latW * 0.85), oz * latW);
    bx = ox * latW * inv; by = -(1 - latW * 0.85) * inv; bz = oz * latW * inv;
  }

  let lo = 0;
  let hi = Math.max(0.08, Math.sqrt(Math.max(0, targetLen * targetLen - chord * chord)) * 1.25 + Math.max(0, targetLen - chord) * 1.5);
  for (let iter = 0; iter < 16; iter++) {
    const mid = 0.5 * (lo + hi);
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const w = mid * Math.sin(Math.PI * t);
      pts[i].lerpVectors(pointA, pointB, t);
      pts[i].x += bx * w;
      pts[i].y = Math.max(floorY, pts[i].y + by * w);
      pts[i].z += bz * w;
    }
    if (measurePolylineArc(pts) < targetLen) lo = mid;
    else hi = mid;
  }
  pts[0].copy(pointA);
  pts[n].copy(pointB);
  return measurePolylineArc(pts);
}

/**
 * Enforces strict inextensible & unilateral arc-length conservation on the final rendered cable polyline:
 * - Taut (chord >= 0.995 * L0): pulls runaway XPBD/collision zigzags back to straight chord (<= 1.012 * L0)
 * - Slack (chord < 0.995 * L0): guarantees arc in [0.985 * L0, 1.012 * L0] for all angles (0° horizontal to 90° vertical)
 */
export function enforceCablePolylineArcLength(pts, pointA, pointB, workLen, { isTaut = false, floorY = 0.02 } = {}) {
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

  if (arc > L0 * 1.010 || arc < L0 * 0.990) {
    arc = buildExactCatenaryInto(pts, pointA, pointB, L0, floorY);
  }
  return arc;
}
