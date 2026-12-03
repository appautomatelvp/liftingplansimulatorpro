// @purpose: Bộ giải va chạm liên tục (Node + Segment Midpoint CCD) hỗ trợ cả OBB hộp lẫn Hình Trụ (Bồn áp lực/Ống thép) với biên radius+0.03m, Post-Solve Surface Guard, nảy e=0.30, ma sát mu=0.45 & ngủ
import * as THREE from 'three';

export const BROKEN_CABLE_CCD_MARGIN = 0.03;
export const BROKEN_CABLE_RESTITUTION = 0.30;
export const BROKEN_CABLE_SLIDE_MU = 0.45;
export const BROKEN_CABLE_SLEEP_SPEED = 0.04;

const CYLINDER_CARGO_TYPES = new Set(['vessel', 'pressure_vessel', 'pipe', 'steel_pipe', 'cylindrical']);

export function resolveCargoColliderShapeType(cargoType) {
  return CYLINDER_CARGO_TYPES.has(String(cargoType || '').toLowerCase()) ? 'cylinder' : 'box';
}

const _invQ = new THREE.Quaternion();
const _local = new THREE.Vector3();
const _tmpN = new THREE.Vector3();
const _midPrev = new THREE.Vector3();
const _midCurr = new THREE.Vector3();
const _ccdStart = new THREE.Vector3();
const _ccdStep = new THREE.Vector3();
const _ccdCur = new THREE.Vector3();
const _ccdHitN = new THREE.Vector3();
const _ccdNorm = new THREE.Vector3();

function pushPointOutOfCylinderLocal(point, margin, shape, normalOut) {
  const half = shape.half || shape.halfExtents;
  if (!shape?.center || !half || !shape?.quat) return 0;
  _invQ.copy(shape.quat).invert();
  _local.copy(point).sub(shape.center).applyQuaternion(_invQ);

  const hx = half.x ?? half.hx ?? 1.0;
  const hy = half.y ?? half.hy ?? 0.5;
  const hz = half.z ?? half.hz ?? 0.5;
  const cylR = Number(shape.radius) > 0.05 ? Number(shape.radius) : Math.max(hy, hz);
  const bodyHalfX = Number(shape.halfLen) > 0.05 ? Number(shape.halfLen) : Math.max(0.05, hx - cylR * 0.45);
  const clampedX = THREE.MathUtils.clamp(_local.x, -bodyHalfX, bodyHalfX);
  const dx = _local.x - clampedX;
  const radial = Math.hypot(_local.y, _local.z);
  const distToAxis = Math.hypot(dx, radial);
  const effR = cylR + margin;

  // Finite capped cylinder / capsule test along local X axis (matches Pressure Vessel & Pipe)
  if (Math.abs(_local.x) <= bodyHalfX) {
    if (radial >= effR) return 0;
    const depth = effR - radial;
    if (radial > 1e-6) _tmpN.set(0, _local.y / radial, _local.z / radial);
    else _tmpN.set(0, 1, 0);
    normalOut.copy(_tmpN).applyQuaternion(shape.quat).normalize();
    point.addScaledVector(normalOut, depth);
    return depth;
  }
  if (distToAxis >= effR) return 0;
  const depth = effR - distToAxis;
  if (distToAxis > 1e-6) _tmpN.set(dx / distToAxis, _local.y / distToAxis, _local.z / distToAxis);
  else _tmpN.set(Math.sign(_local.x) || 1, 0, 0);
  normalOut.copy(_tmpN).applyQuaternion(shape.quat).normalize();
  point.addScaledVector(normalOut, depth);
  return depth;
}

function pushPointOutOfSolid(point, margin, shape, normalOut) {
  if (!shape) return 0;
  if (shape.shapeType === 'cylinder') return pushPointOutOfCylinderLocal(point, margin, shape, normalOut);
  const half = shape.half || shape.halfExtents;
  if (!shape.center || !half || !shape.quat) return 0;
  _invQ.copy(shape.quat).invert();
  _local.copy(point).sub(shape.center).applyQuaternion(_invQ);

  const hx = half.x ?? half.hx ?? 0.1;
  const hy = half.y ?? half.hy ?? 0.1;
  const hz = half.z ?? half.hz ?? 0.1;
  const cx = THREE.MathUtils.clamp(_local.x, -hx, hx);
  const cy = THREE.MathUtils.clamp(_local.y, -hy, hy);
  const cz = THREE.MathUtils.clamp(_local.z, -hz, hz);
  const dx = _local.x - cx, dy = _local.y - cy, dz = _local.z - cz;
  const distSq = dx * dx + dy * dy + dz * dz;
  if (distSq >= margin * margin) return 0;

  let depth = 0;
  if (distSq > 1e-12) {
    const dist = Math.sqrt(distSq);
    depth = margin - dist;
    _tmpN.set(dx / dist, dy / dist, dz / dist);
  } else {
    const penX = hx - Math.abs(_local.x);
    const penY = hy - Math.abs(_local.y);
    const penZ = hz - Math.abs(_local.z);
    if (penY <= penX && penY <= penZ) { _tmpN.set(0, _local.y >= 0 ? 1 : -1, 0); depth = penY + margin; }
    else if (penX <= penZ) { _tmpN.set(_local.x >= 0 ? 1 : -1, 0, 0); depth = penX + margin; }
    else { _tmpN.set(0, 0, _local.z >= 0 ? 1 : -1); depth = penZ + margin; }
  }
  normalOut.copy(_tmpN).applyQuaternion(shape.quat).normalize();
  point.addScaledVector(normalOut, depth);
  return depth;
}

/** Swept CCD check (`prevPos -> nextPos`) against Box OBB & Cylinder colliders + ground plane (`margin = r + 0.03m`). */
export function resolveSweptCableNodeCCD(prevPos, nextPos, cableRadius = 0.016, colliders = [], groundY = 0) {
  const margin = Math.max(0.012, cableRadius) + BROKEN_CABLE_CCD_MARGIN;
  _ccdStart.copy(prevPos || nextPos);
  const travel = nextPos.distanceTo(_ccdStart);
  const steps = Math.max(1, Math.min(8, Math.ceil(travel / Math.max(0.03, margin * 0.85))));
  _ccdStep.subVectors(nextPos, _ccdStart).multiplyScalar(1 / steps);
  _ccdCur.copy(_ccdStart);
  _ccdNorm.set(0, 1, 0);
  let collided = false, maxDepth = 0;
  const minY = (Number.isFinite(groundY) ? groundY : 0) + margin;

  for (let s = 0; s < steps; s++) {
    _ccdCur.add(_ccdStep);
    for (let i = 0; i < colliders.length; i++) {
      const depth = pushPointOutOfSolid(_ccdCur, margin, colliders[i], _ccdHitN);
      if (depth > 0) { collided = true; maxDepth = Math.max(maxDepth, depth); _ccdNorm.copy(_ccdHitN); }
    }
    if (_ccdCur.y < minY) { maxDepth = Math.max(maxDepth, minY - _ccdCur.y); _ccdCur.y = minY; collided = true; _ccdNorm.set(0, 1, 0); }
  }
  return { position: collided ? _ccdCur.clone() : nextPos, collided, normal: collided ? _ccdNorm.clone() : _ccdNorm, depth: maxDepth, margin };
}

/** Elastic bounce (e ≈ 0.30) + Coulomb sliding friction (μ ≈ 0.45) + sleep guard (< 0.04 m/s). */
export function applyBrokenCableBounceAndFriction(vel, normal, {
  restitution = BROKEN_CABLE_RESTITUTION,
  muKinetic = BROKEN_CABLE_SLIDE_MU,
  sleepSpeed = BROKEN_CABLE_SLEEP_SPEED
} = {}) {
  const n = normal.clone().normalize();
  const vn = vel.dot(n);
  const out = vel.clone();
  if (vn < 0) {
    const e = Math.abs(vn) < 0.08 ? 0 : restitution;
    const tangent = out.clone().addScaledVector(n, -vn);
    if (tangent.length() > 1e-6) {
      tangent.multiplyScalar(Math.max(0, 1 - muKinetic * Math.min(1, Math.abs(vn) * 0.65 + 0.45)));
    }
    out.copy(tangent).addScaledVector(n, -e * vn);
  }
  const sleeping = out.length() < sleepSpeed;
  if (sleeping) out.set(0, 0, 0);
  return { velocity: out, sleeping };
}

/** Segment-Midpoint Swept CCD across every segment (i, i+1) so straight links never clip corners or curved hulls. */
export function resolveBranchSegmentMidpointsCCD(branch, cableRadius, colliders = [], groundY = 0) {
  if (!branch?.positions || branch.positions.length < 2) return 0;
  const { positions, previous, invMasses } = branch;
  let corrections = 0;
  for (let i = 0; i < positions.length - 1; i++) {
    const wa = invMasses[i], wb = invMasses[i + 1], wSum = wa + wb;
    if (wSum <= 0) continue;
    _midPrev.addVectors(previous[i], previous[i + 1]).multiplyScalar(0.5);
    _midCurr.addVectors(positions[i], positions[i + 1]).multiplyScalar(0.5);
    const hit = resolveSweptCableNodeCCD(_midPrev, _midCurr, cableRadius, colliders, groundY);
    if (hit.collided) {
      const cx = hit.position.x - _midCurr.x, cy = hit.position.y - _midCurr.y, cz = hit.position.z - _midCurr.z;
      const fa = wa / wSum, fb = wb / wSum;
      if (fa > 0) { positions[i].x += cx * fa * 1.15; positions[i].y += cy * fa * 1.15; positions[i].z += cz * fa * 1.15; }
      if (fb > 0) { positions[i + 1].x += cx * fb * 1.15; positions[i + 1].y += cy * fb * 1.15; positions[i + 1].z += cz * fb * 1.15; }
      corrections++;
    }
  }
  return corrections;
}

/**
 * Post-Solve Hard Surface Guard immediately prior to Three.js rendering:
 * projects every free node and segment midpoint strictly outside ALL box OBB & cylinder colliders.
 */
export function enforcePostSolveSurfaceGuard(positions, cableRadius = 0.016, colliders = [], groundY = 0, pinFirst = true) {
  if (!Array.isArray(positions) || positions.length < 2) return 0;
  const margin = Math.max(0.012, cableRadius) + BROKEN_CABLE_CCD_MARGIN;
  const floorAt = typeof groundY === 'function'
    ? (x, z) => (Number(groundY(x, z)) || 0) + margin
    : () => (Number.isFinite(groundY) ? groundY : 0) + margin;
  let fixes = 0;
  for (let pass = 0; pass < 2; pass++) {
    for (let i = pinFirst ? 1 : 0; i < positions.length; i++) {
      const p = positions[i];
      for (let c = 0; c < colliders.length; c++) {
        if (pushPointOutOfSolid(p, margin, colliders[c], _ccdHitN) > 0) fixes++;
      }
      const minY = floorAt(p.x, p.z);
      if (p.y < minY) { p.y = minY; fixes++; }
    }
    for (let i = 0; i < positions.length - 1; i++) {
      _midCurr.addVectors(positions[i], positions[i + 1]).multiplyScalar(0.5);
      const origX = _midCurr.x, origY = _midCurr.y, origZ = _midCurr.z;
      let pushed = false;
      for (let c = 0; c < colliders.length; c++) {
        if (pushPointOutOfSolid(_midCurr, margin, colliders[c], _ccdHitN) > 0) pushed = true;
      }
      const midMinY = floorAt(_midCurr.x, _midCurr.z);
      if (_midCurr.y < midMinY) { _midCurr.y = midMinY; pushed = true; }
      if (pushed) {
        const dx = _midCurr.x - origX, dy = _midCurr.y - origY, dz = _midCurr.z - origZ;
        const canA = !(pinFirst && i === 0);
        if (canA) { positions[i].x += dx * 0.55; positions[i].y += dy * 0.55; positions[i].z += dz * 0.55; }
        positions[i + 1].x += dx * (canA ? 0.55 : 1.05);
        positions[i + 1].y += dy * (canA ? 0.55 : 1.05);
        positions[i + 1].z += dz * (canA ? 0.55 : 1.05);
        fixes++;
      }
    }
  }
  return fixes;
}

/** Damps micro-jitter to exact zero when the resting cable chain is below sleepSpeed (< 0.04 m/s). */
export function settleBranchSleepIfCalm(branch, subDt, contactCount, sleepSpeed = BROKEN_CABLE_SLEEP_SPEED) {
  if (!branch?.positions || !(subDt > 0)) return false;
  let freeNodes = 0, maxSpdSq = 0;
  const threshSq = sleepSpeed * sleepSpeed;
  for (let i = 0; i < branch.positions.length; i++) {
    if (branch.invMasses[i] === 0) continue;
    freeNodes++;
    const spdSq = branch.positions[i].distanceToSquared(branch.previous[i]) / (subDt * subDt);
    if (spdSq > maxSpdSq) maxSpdSq = spdSq;
  }
  if (freeNodes > 0 && contactCount >= Math.max(1, Math.floor(freeNodes * 0.35)) && maxSpdSq < threshSq) {
    for (let i = 0; i < branch.positions.length; i++) if (branch.invMasses[i] !== 0) branch.previous[i].copy(branch.positions[i]);
    return true;
  }
  return false;
}
