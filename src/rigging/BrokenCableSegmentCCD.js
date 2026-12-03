// @purpose: Bộ giải va chạm liên tục (Node + Segment Midpoint CCD) chống xuyên góc OBB kiện hàng/dầm cho cáp đứt, kèm phản xạ đàn hồi (e=0.28), ma sát trượt (mu=0.45) và ngủ chống vi rung (<0.04 m/s)
import * as THREE from 'three';

export const BROKEN_CABLE_CCD_MARGIN = 0.025;
export const BROKEN_CABLE_RESTITUTION = 0.28;
export const BROKEN_CABLE_SLIDE_MU = 0.45;
export const BROKEN_CABLE_SLEEP_SPEED = 0.04;

const _invQ = new THREE.Quaternion();
const _local = new THREE.Vector3();
const _tmpN = new THREE.Vector3();
const _midPrev = new THREE.Vector3();
const _midCurr = new THREE.Vector3();

function pushPointOutOfObbLocal(point, margin, box, normalOut) {
  if (!box?.center || !box?.half || !box?.quat) return 0;
  _invQ.copy(box.quat).invert();
  _local.copy(point).sub(box.center).applyQuaternion(_invQ);

  const hx = box.half.x ?? box.half.hx ?? 0.1;
  const hy = box.half.y ?? box.half.hy ?? 0.1;
  const hz = box.half.z ?? box.half.hz ?? 0.1;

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
    if (penY <= penX && penY <= penZ) {
      _tmpN.set(0, _local.y >= 0 ? 1 : -1, 0);
      depth = penY + margin;
    } else if (penX <= penZ) {
      _tmpN.set(_local.x >= 0 ? 1 : -1, 0, 0);
      depth = penX + margin;
    } else {
      _tmpN.set(0, 0, _local.z >= 0 ? 1 : -1);
      depth = penZ + margin;
    }
  }
  normalOut.copy(_tmpN).applyQuaternion(box.quat).normalize();
  point.addScaledVector(normalOut, depth);
  return depth;
}

/**
 * Swept CCD check for a single point (`prevPos -> nextPos`) against OBB array & ground plane
 * using expanded safety margin (`cableRadius + 0.025 m`) to eliminate corner tunneling.
 */
export function resolveSweptCableNodeCCD(prevPos, nextPos, cableRadius = 0.016, obbBoxes = [], groundY = 0) {
  const margin = Math.max(0.012, cableRadius) + BROKEN_CABLE_CCD_MARGIN;
  const start = prevPos ? prevPos.clone() : nextPos.clone();
  const target = nextPos.clone();
  const travel = target.distanceTo(start);
  const steps = Math.max(1, Math.min(28, Math.ceil(travel / Math.max(0.012, margin * 0.45))));
  const stepVec = target.clone().sub(start).multiplyScalar(1 / steps);

  const cur = start.clone();
  const normal = new THREE.Vector3(0, 1, 0);
  const hitN = new THREE.Vector3();
  let collided = false;
  let maxDepth = 0;

  for (let s = 0; s < steps; s++) {
    cur.add(stepVec);
    for (let i = 0; i < obbBoxes.length; i++) {
      const depth = pushPointOutOfObbLocal(cur, margin, obbBoxes[i], hitN);
      if (depth > 0) {
        collided = true;
        maxDepth = Math.max(maxDepth, depth);
        normal.copy(hitN);
      }
    }
    const minY = (Number.isFinite(groundY) ? groundY : 0) + margin;
    if (cur.y < minY) {
      maxDepth = Math.max(maxDepth, minY - cur.y);
      cur.y = minY;
      collided = true;
      normal.set(0, 1, 0);
    }
  }
  return { position: cur, collided, normal, depth: maxDepth, margin };
}

/**
 * Elastic metallic/concrete bounce (e ≈ 0.28) + Coulomb sliding friction (μ ≈ 0.45) + sleep guard (< 0.04 m/s).
 */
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
    const vt = tangent.length();
    if (vt > 1e-6) {
      const damp = Math.max(0, 1 - muKinetic * Math.min(1, Math.abs(vn) * 0.65 + 0.45));
      tangent.multiplyScalar(damp);
    }
    out.copy(tangent).addScaledVector(n, -e * vn);
  }
  const sleeping = out.length() < sleepSpeed;
  if (sleeping) out.set(0, 0, 0);
  return { velocity: out, sleeping };
}

/**
 * Enforces Segment-Midpoint Swept CCD across every segment (i, i+1) in a broken cable branch
 * so straight links between two outside nodes NEVER clip through sharp cargo/beam OBB corners.
 */
export function resolveBranchSegmentMidpointsCCD(branch, cableRadius, obbBoxes = [], groundY = 0) {
  if (!branch?.positions || branch.positions.length < 2) return 0;
  const { positions, previous, invMasses } = branch;
  let corrections = 0;

  for (let i = 0; i < positions.length - 1; i++) {
    const wa = invMasses[i], wb = invMasses[i + 1];
    const wSum = wa + wb;
    if (wSum <= 0) continue;

    _midPrev.addVectors(previous[i], previous[i + 1]).multiplyScalar(0.5);
    _midCurr.addVectors(positions[i], positions[i + 1]).multiplyScalar(0.5);
    const hit = resolveSweptCableNodeCCD(_midPrev, _midCurr, cableRadius, obbBoxes, groundY);
    if (hit.collided) {
      const corrX = hit.position.x - _midCurr.x;
      const corrY = hit.position.y - _midCurr.y;
      const corrZ = hit.position.z - _midCurr.z;
      const fa = wa / wSum;
      const fb = wb / wSum;
      if (fa > 0) {
        positions[i].x += corrX * fa * 1.15;
        positions[i].y += corrY * fa * 1.15;
        positions[i].z += corrZ * fa * 1.15;
      }
      if (fb > 0) {
        positions[i + 1].x += corrX * fb * 1.15;
        positions[i + 1].y += corrY * fb * 1.15;
        positions[i + 1].z += corrZ * fb * 1.15;
      }
      corrections++;
    }
  }
  return corrections;
}

/** Damps micro-jitter to exact zero when the whole resting cable chain is below sleepSpeed (< 0.04 m/s). */
export function settleBranchSleepIfCalm(branch, subDt, contactCount, sleepSpeed = BROKEN_CABLE_SLEEP_SPEED) {
  if (!branch?.positions || !(subDt > 0)) return false;
  let freeNodes = 0;
  let maxSpdSq = 0;
  const threshSq = sleepSpeed * sleepSpeed;
  for (let i = 0; i < branch.positions.length; i++) {
    if (branch.invMasses[i] === 0) continue;
    freeNodes++;
    const spdSq = branch.positions[i].distanceToSquared(branch.previous[i]) / (subDt * subDt);
    if (spdSq > maxSpdSq) maxSpdSq = spdSq;
  }
  if (freeNodes > 0 && contactCount >= Math.max(1, Math.floor(freeNodes * 0.35)) && maxSpdSq < threshSq) {
    for (let i = 0; i < branch.positions.length; i++) {
      if (branch.invMasses[i] !== 0) branch.previous[i].copy(branch.positions[i]);
    }
    return true;
  }
  return false;
}
