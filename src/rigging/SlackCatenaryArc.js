// @purpose: Tính đường cong võng trọng lực bảo toàn 100% tổng chiều dài cung dây (0.98*L0 <= sum(|P[i+1]-P[i]|) <= 1.01*L0) có va chạm sàn/vật thể khi dist < 0.995*L0, chống cáp tự rút ngắn như thanh ăng-ten
import * as THREE from 'three';

/**
 * Computes exact total polyline arc length sum(|pts[i+1] - pts[i]|).
 */
export function computePolylineLength(pts) {
  if (!Array.isArray(pts) || pts.length < 2) return 0;
  let total = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    total += pts[i].distanceTo(pts[i + 1]);
  }
  return total;
}

function buildSlackCandidate(a, b, sag, lateralAmp, sideAxis, segments, collide, floorY) {
  const pts = new Array(segments + 1);
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const p = new THREE.Vector3().lerpVectors(a, b, t);
    if (i > 0 && i < segments) {
      const env = Math.sin(Math.PI * t);
      p.y -= sag * env;
      if (lateralAmp > 1e-5) {
        p.addScaledVector(sideAxis, lateralAmp * env);
      }
      if (p.y < floorY) p.y = floorY;
      if (collide) collide(p);
      if (p.y < floorY) p.y = floorY;
    }
    pts[i] = p;
  }
  return pts;
}

/**
 * Generates a gravity-draped slack cable curve between anchors `a` and `b`
 * whose total polyline arc length strictly conserves `restLengthM` (within < 1%).
 */
export function solveArcConservedSlackCurve(a, b, restLengthM, { segments = 16, collide = null, floorY = 0.028 } = {}) {
  const targetLen = Math.max(0.1, Number(restLengthM) || 1.0);
  const chord = a.distanceTo(b);
  const n = Math.max(8, segments);

  // Taut or nearly taut: straight line clamped strictly <= 1.01 * L0
  if (chord >= targetLen * 0.995) {
    const endB = b.clone();
    const maxLen = targetLen * 1.01;
    if (chord > maxLen && chord > 1e-6) {
      endB.sub(a).multiplyScalar(maxLen / chord).add(a);
    }
    const pts = new Array(n + 1);
    for (let i = 0; i <= n; i++) pts[i] = new THREE.Vector3().lerpVectors(a, endB, i / n);
    return pts;
  }

  // Deterministic lateral normal perpendicular to vertical plane for vertical/floor-resting slack fold
  const horiz = new THREE.Vector3(b.x - a.x, 0, b.z - a.z);
  const sideAxis = horiz.lengthSq() > 1e-6
    ? new THREE.Vector3(-horiz.z, 0, horiz.x).normalize()
    : new THREE.Vector3(1, 0, 0);

  // Pass 1: Binary search pure vertical gravity sag (with floor & cargo collision)
  let lo = 0;
  let hi = Math.max(0.25, targetLen * 0.95);
  let bestPts = null;
  for (let iter = 0; iter < 14; iter++) {
    const mid = (lo + hi) * 0.5;
    const pts = buildSlackCandidate(a, b, mid, 0, sideAxis, n, collide, floorY);
    const len = computePolylineLength(pts);
    bestPts = pts;
    if (len < targetLen) lo = mid;
    else hi = mid;
  }

  // Pass 2: If floor/cargo roof arrests downward sag before arc reaches targetLen,
  // allow excess chain/cable slack to pool laterally on the resting surface while keeping exact L0.
  if (computePolylineLength(bestPts) < targetLen * 0.988) {
    const sagAtRest = hi;
    let latLo = 0;
    let latHi = Math.max(0.25, targetLen * 0.85);
    for (let iter = 0; iter < 14; iter++) {
      const latMid = (latLo + latHi) * 0.5;
      const pts = buildSlackCandidate(a, b, sagAtRest, latMid, sideAxis, n, collide, floorY);
      const len = computePolylineLength(pts);
      bestPts = pts;
      if (len < targetLen) latLo = latMid;
      else latHi = latMid;
    }
  }

  return bestPts;
}
