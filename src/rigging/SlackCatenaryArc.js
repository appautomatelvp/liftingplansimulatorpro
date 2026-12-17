// @purpose: Tính đường cong võng trọng lực (0,-1,0) bảo toàn 100% chiều dài cung [0.988..1.012]*L0, chống phình ngang quá 4% L0 (anti-balloon) & chống đâm vỏ hàng
import * as THREE from 'three';
import { enforceCablePolylineArcLength, measurePolylineArc, measureMaxLateralBulge } from './CableArcLengthGuard.js';
import { detectAntiGravitySlackArchSI, solveObstacleAwareGravityDrapeSI } from '../core/SlackGravityDrapeSolver.js';

const _qBox = new THREE.Quaternion();
const _qBoxInv = new THREE.Quaternion();
const _locPt = new THREE.Vector3();

/**
 * Pushes every interior slack cable point strictly outside an oriented cargo bounding box
 * without introducing giant sideways balloons.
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
      const py = ey - _locPt.y;
      const pz = ez - Math.abs(_locPt.z);
      if (py >= 0 && py <= px && py <= pz && _locPt.y >= hy - 0.12) _locPt.y = ey;
      else if (px <= pz) _locPt.x = (_locPt.x >= 0 ? 1 : -1) * ex;
      else _locPt.z = (_locPt.z >= 0 ? 1 : -1) * ez;
      _locPt.applyQuaternion(_qBox);
      p.set(cx + _locPt.x, cy + _locPt.y, cz + _locPt.z);
    }
  }
  return pts;
}

export function computePolylineLength(pts) {
  return measurePolylineArc(pts);
}

/**
 * Generates a strict vertical-plane gravity-draped slack cable curve between anchors `a` and `b`
 * whose total polyline arc length strictly stays in [0.988*L0, 1.012*L0] with lateralBulge <= 4.5% L0.
 */
export function solveArcConservedSlackCurve(a, b, restLengthM, { segments = 16, collide = null, floorY = 0.028, cargoBox = null, obstacles = [] } = {}) {
  const targetLen = Math.max(0.1, Number(restLengthM) || 1.0);
  const chord = a.distanceTo(b);
  const n = Math.max(8, segments);
  const pts = new Array(n + 1);
  for (let i = 0; i <= n; i++) pts[i] = new THREE.Vector3().lerpVectors(a, b, i / n);

  if (chord >= targetLen * 0.995) {
    const endB = b.clone();
    const maxLen = targetLen * 1.01;
    if (chord > maxLen && chord > 1e-6) endB.sub(a).multiplyScalar(maxLen / chord).add(a);
    for (let i = 0; i <= n; i++) pts[i].lerpVectors(a, endB, i / n);
    if (cargoBox) pushPointsOutsideCargoBox(pts, cargoBox.center, cargoBox.quat, cargoBox);
    return pts;
  }

  enforceCablePolylineArcLength(pts, a, b, targetLen, { isTaut: false, floorY });

  if (collide || cargoBox || obstacles.length) {
    for (let i = 1; i < n; i++) {
      if (collide) collide(pts[i]);
      if (pts[i].y < floorY) pts[i].y = floorY;
    }
    if (cargoBox) pushPointsOutsideCargoBox(pts, cargoBox.center, cargoBox.quat, cargoBox);
    const arch = detectAntiGravitySlackArchSI(pts, a, b, obstacles, { floorY });
    const arc = measurePolylineArc(pts);
    const lat = measureMaxLateralBulge(pts, a, b);
    const avgY = 0.5 * (a.y + b.y);
    if (arch.hasUpwardArch || arc < targetLen * 0.986 || arc > targetLen * 1.012 || lat > targetLen * 0.045 || pts[Math.floor(n * 0.5)].y >= avgY - 0.002) {
      if (obstacles.length) {
        const fixed = solveObstacleAwareGravityDrapeSI(a, b, targetLen, { segments: n, obstacles, floorY });
        for (let i = 0; i <= n && i < fixed.length; i++) pts[i].set(fixed[i].x, fixed[i].y, fixed[i].z);
      } else {
        enforceCablePolylineArcLength(pts, a, b, targetLen, { isTaut: false, floorY });
      }
    }
  }
  pts[0].copy(a);
  pts[n].copy(b);
  return pts;
}
