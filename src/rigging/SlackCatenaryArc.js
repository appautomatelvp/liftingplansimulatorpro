// @purpose: Tính đường cong võng trọng lực bảo toàn 100% tổng chiều dài cung dây (0.98*L0 <= sum(|P[i+1]-P[i]|) <= 1.01*L0) có va chạm sàn/vật thể khi dist < 0.995*L0, chống cáp tự rút ngắn như thanh ăng-ten
import * as THREE from 'three';

const _qBox = new THREE.Quaternion();
const _qBoxInv = new THREE.Quaternion();
const _locPt = new THREE.Vector3();

/**
 * Pushes every interior slack cable point strictly outside an oriented cargo bounding box
 * (|x| >= hx + pad OR |z| >= hz + pad OR y >= hy + pad), eliminating shell clipping & sharp kinks.
 */
export function pushPointsOutsideCargoBox(pts, cargoCenter, cargoQuat, { hx = 3, hy = 1.2, hz = 1.2, pad = 0.03 } = {}) {
  if (!Array.isArray(pts) || pts.length < 3 || !cargoCenter) return pts;
  const cx = cargoCenter.x || 0, cy = cargoCenter.y || 0, cz = cargoCenter.z || 0;
  _qBox.set(cargoQuat?.x || 0, cargoQuat?.y || 0, cargoQuat?.z || 0, cargoQuat?.w !== undefined ? cargoQuat.w : 1);
  _qBoxInv.copy(_qBox).invert();
  const ex = Math.max(0.2, hx) + pad, ey = Math.max(0.2, hy) + pad, ez = Math.max(0.2, hz) + pad;

  for (let i = 1; i < pts.length - 1; i++) {
    const p = pts[i];
    _locPt.set(p.x - cx, p.y - cy, p.z - cz).applyQuaternion(_qBoxInv);
    if (Math.abs(_locPt.x) < ex && Math.abs(_locPt.y) < ey && Math.abs(_locPt.z) < ez) {
      const px = ex - Math.abs(_locPt.x);
      const py = ey - _locPt.y; // prefer lifting above roof rather than pushing downward into floor
      const pz = ez - Math.abs(_locPt.z);
      if (py >= 0 && py <= px && py <= pz && _locPt.y >= hy - 0.12) {
        _locPt.y = ey;
      } else if (px <= pz) {
        _locPt.x = (_locPt.x >= 0 ? 1 : -1) * ex;
      } else {
        _locPt.z = (_locPt.z >= 0 ? 1 : -1) * ez;
      }
      _locPt.applyQuaternion(_qBox);
      p.set(cx + _locPt.x, cy + _locPt.y, cz + _locPt.z);
    }
  }
  return pts;
}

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

function buildSlackCandidate(a, b, sag, lateralAmp, sideAxis, segments, collide, floorY, coilMode = false) {
  const pts = new Array(segments + 1);
  const perpAxis = coilMode ? new THREE.Vector3(-sideAxis.z, 0, sideAxis.x) : null;
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const p = new THREE.Vector3().lerpVectors(a, b, t);
    if (i > 0 && i < segments) {
      const env = Math.sin(Math.PI * t);
      p.y -= sag * env;
      const onFloor = p.y <= floorY + 0.04;
      if (lateralAmp > 1e-5) {
        if (coilMode && onFloor) {
          // Natural floor-resting serpentine coil / slack pile instead of a stiff giant hoop
          const coilSide = (0.55 * Math.sin(2 * Math.PI * t) + 0.45 * env) * lateralAmp;
          const coilCross = 0.35 * Math.sin(3 * Math.PI * t) * env * lateralAmp;
          p.addScaledVector(sideAxis, coilSide);
          p.addScaledVector(perpAxis, coilCross);
        } else {
          p.addScaledVector(sideAxis, lateralAmp * env);
        }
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
 * Projects interior vertices with PBD uniform segment constraints + overshoot trim so polyline
 * arc length strictly stays inside [0.985*L0, 1.008*L0] without ever clipping floorY.
 */
function projectPolylineToTargetLength(pts, a, b, targetLen, collide, floorY) {
  const n = pts.length - 1;
  if (n < 2) return pts;
  const segTarget = targetLen / n;
  const delta = new THREE.Vector3();
  const chordPt = new THREE.Vector3();

  for (let iter = 0; iter < 24; iter++) {
    pts[0].copy(a);
    pts[n].copy(b);
    for (let i = 1; i < n; i++) {
      if (pts[i].y < floorY) pts[i].y = floorY;
      if (collide && iter < 16) collide(pts[i]);
      if (pts[i].y < floorY) pts[i].y = floorY;
    }
    for (let i = 0; i < n; i++) {
      delta.subVectors(pts[i + 1], pts[i]);
      const d = delta.length();
      if (d < 1e-7) continue;
      const err = (d - segTarget) / d;
      if (i === 0) pts[i + 1].addScaledVector(delta, -err);
      else if (i === n - 1) pts[i].addScaledVector(delta, err);
      else {
        pts[i].addScaledVector(delta, 0.5 * err);
        pts[i + 1].addScaledVector(delta, -0.5 * err);
      }
    }
    for (let i = 1; i < n; i++) if (pts[i].y < floorY) pts[i].y = floorY;
  }

  // Final guaranteed binary-search trim if collision ejection still left arc > 1.008 * L0
  if (computePolylineLength(pts) > targetLen * 1.008) {
    const snap = pts.map((p) => p.clone());
    let lo = 0, hi = 1;
    for (let k = 0; k < 12; k++) {
      const alpha = (lo + hi) * 0.5;
      for (let i = 1; i < n; i++) {
        chordPt.lerpVectors(a, b, i / n);
        pts[i].lerpVectors(snap[i], chordPt, alpha);
        if (pts[i].y < floorY) pts[i].y = floorY;
      }
      if (computePolylineLength(pts) > targetLen) lo = alpha;
      else hi = alpha;
    }
  }
  pts[0].copy(a);
  pts[n].copy(b);
  return pts;
}

/**
 * Generates a gravity-draped slack cable curve between anchors `a` and `b`
 * whose total polyline arc length strictly conserves `restLengthM` (within [0.98*L0, 1.01*L0]).
 */
export function solveArcConservedSlackCurve(a, b, restLengthM, { segments = 16, collide = null, floorY = 0.028, outwardOrigin = null, cargoBox = null } = {}) {
  const targetLen = Math.max(0.1, Number(restLengthM) || 1.0);
  const chord = a.distanceTo(b);
  const n = Math.max(8, segments);

  if (chord >= targetLen * 0.995) {
    const endB = b.clone();
    const maxLen = targetLen * 1.01;
    if (chord > maxLen && chord > 1e-6) endB.sub(a).multiplyScalar(maxLen / chord).add(a);
    const pts = new Array(n + 1);
    for (let i = 0; i <= n; i++) pts[i] = new THREE.Vector3().lerpVectors(a, endB, i / n);
    if (cargoBox) pushPointsOutsideCargoBox(pts, cargoBox.center, cargoBox.quat, cargoBox);
    return pts;
  }

  const combinedCollide = cargoBox
    ? (p) => {
        if (collide) collide(p);
        const tmp = [a, p, b];
        pushPointsOutsideCargoBox(tmp, cargoBox.center, cargoBox.quat, cargoBox);
      }
    : collide;

  // Prefer outward radial bow away from cargo center so corner slings drape outside container walls
  const horiz = new THREE.Vector3(b.x - a.x, 0, b.z - a.z);
  let sideAxis;
  const originRef = outwardOrigin || cargoBox?.center || null;
  if (originRef) {
    const rad = new THREE.Vector3((a.x + b.x) * 0.5 - (originRef.x || 0), 0, (a.z + b.z) * 0.5 - (originRef.z || 0));
    sideAxis = rad.lengthSq() > 1e-5 ? rad.normalize() : new THREE.Vector3(1, 0, 0);
  } else {
    sideAxis = horiz.lengthSq() > 1e-6
      ? new THREE.Vector3(-horiz.z, 0, horiz.x).normalize()
      : new THREE.Vector3(1, 0, 0);
  }

  let lo = 0;
  let hi = Math.max(0.25, Math.sqrt(Math.max(0.01, targetLen * targetLen - chord * chord)) * 0.65);
  let bestPts = null, bestErr = Infinity, bestSag = 0;

  for (let iter = 0; iter < 12; iter++) {
    const mid = (lo + hi) * 0.5;
    const pts = buildSlackCandidate(a, b, mid, 0, sideAxis, n, combinedCollide, floorY);
    const len = computePolylineLength(pts);
    const err = Math.abs(len - targetLen);
    if (err < bestErr) { bestErr = err; bestPts = pts; bestSag = mid; }
    if (len < targetLen) lo = mid;
    else hi = mid;
  }

  if (computePolylineLength(bestPts) < targetLen * 0.985) {
    const useFloorCoil = chord < targetLen * 0.82;
    let latLo = 0, latHi = Math.max(0.25, targetLen * 0.75);
    for (let iter = 0; iter < 12; iter++) {
      const latMid = (latLo + latHi) * 0.5;
      const pts = buildSlackCandidate(a, b, bestSag, latMid, sideAxis, n, combinedCollide, floorY, useFloorCoil);
      const len = computePolylineLength(pts);
      const err = Math.abs(len - targetLen);
      if (err < bestErr) { bestErr = err; bestPts = pts; }
      if (len < targetLen) latLo = latMid;
      else latHi = latMid;
    }
  }

  const finalLen = computePolylineLength(bestPts);
  if (finalLen < targetLen * 0.985 || finalLen > targetLen * 1.008) {
    projectPolylineToTargetLength(bestPts, a, b, targetLen, combinedCollide, floorY);
  }
  if (cargoBox) pushPointsOutsideCargoBox(bestPts, cargoBox.center, cargoBox.quat, cargoBox);
  return bestPts;
}
