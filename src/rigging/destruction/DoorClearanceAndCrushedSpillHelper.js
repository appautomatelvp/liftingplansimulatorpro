// @purpose: Kiểm tra hướng cửa hướng xuống chịu trọng lực, đo kẹt cửa chạm sàn vs mở thông kéo lên để đổ hàng & làm móp hộp trong ruột công
import * as THREE from 'three';

const _vW = new THREE.Vector3();
const _vA = new THREE.Vector3();
const _vB = new THREE.Vector3();
const _invQ = new THREE.Quaternion();
const _qW = new THREE.Quaternion();

/** Finds rear (+X) and optional front (-X, double-end 22G2) door pivot pairs on cargoRootGroup. */
export function findAllDoorPairs(cargoRootGroup) {
  const rear = { end: 'rear', localSignX: 1, left: null, right: null };
  const front = { end: 'front', localSignX: -1, left: null, right: null };
  cargoRootGroup?.traverse?.((o) => {
    const nm = String(o.name || '');
    if (!nm) return;
    if (/front_door.*left|door_front.*left/i.test(nm)) { if (!front.left) front.left = o; }
    else if (/front_door.*right|door_front.*right/i.test(nm)) { if (!front.right) front.right = o; }
    else if (/door_left_pivot/i.test(nm)) { if (!rear.left) rear.left = o; }
    else if (/door_right_pivot/i.test(nm)) { if (!rear.right) rear.right = o; }
  });
  const pairs = [];
  if (rear.left || rear.right) pairs.push(rear);
  if (front.left || front.right) pairs.push(front);
  return pairs;
}

/**
 * Selects which door end faces downward under payload gravity and whether gravity pushes cargo against it.
 */
export function evaluateGravityDoorSelection({ cargoRootGroup, cargoQuat = null, contactImpacts = [] } = {}) {
  const pairs = findAllDoorPairs(cargoRootGroup);
  if (!pairs.length) return { selectedPair: null, gravityDotDown: 0, allowBurst: false, doorOutWorldY: 0 };

  if (cargoQuat) _qW.set(cargoQuat.x, cargoQuat.y, cargoQuat.z, cargoQuat.w);
  else if (cargoRootGroup) cargoRootGroup.getWorldQuaternion(_qW);
  else _qW.identity();

  const hitX = Number(contactImpacts?.[0]?.contactNormal?.x) || 0;
  let best = null;

  for (let i = 0; i < pairs.length; i++) {
    const p = pairs[i];
    _vW.set(p.localSignX, 0, 0).applyQuaternion(_qW).normalize();
    const downwardDot = -_vW.y; // +1 = pointing straight down into ground, -1 = pointing up at sky
    // Prefer the end pointing downward; break ties toward rear doors or impacted end
    const score = downwardDot + (p.end === 'rear' ? 0.02 : 0) + (Math.sign(hitX) === -p.localSignX ? 0.15 : 0);
    if (!best || score > best.score) best = { pair: p, downwardDot, outY: _vW.y, score };
  }

  // If the selected door end points distinctly UPWARD toward sky (> +16° above horizontal),
  // payload weight presses toward the opposite closed end, NOT against this door!
  const allowBurst = best.outY <= 0.28 || Math.abs(hitX) >= 0.45;
  return {
    selectedPair: best.pair,
    gravityDotDown: +best.downwardDot.toFixed(4),
    doorOutWorldY: +best.outY.toFixed(4),
    allowBurst
  };
}

/**
 * Measures real floor-blocking state at the doorway:
 * - Blocked when the door leaves are pinned below ~28 deg against ground or tilted straight down on floor.
 * - Unblocked once the container is hoisted / rotated clear so doors swing >= 28 deg with >= 0.36m clearance.
 */
export function measureDoorwayGroundClearance({
  maxDoorAngleDeg = 0,
  frame = null,
  floorY = 0
} = {}) {
  const angle = Math.max(0, Number(maxDoorAngleDeg) || 0);
  const outY = Number(frame?.outDir?.y) || 0;
  const centerY = Number(frame?.doorCenter?.y);
  const sillY = Number(frame?.sillY);
  const refY = Number.isFinite(centerY) ? centerY : (Number.isFinite(sillY) ? sillY : floorY + 0.2);
  const verticalGapM = Math.max(0, refY - floorY);
  const downwardFacing = outY < -0.18;
  const upwardFacing = outY > 0.22;

  const isBlockedByGround = angle < 28 || (downwardFacing && verticalGapM < 0.42);
  const canBulkTrickle = angle >= 6 && (!downwardFacing || verticalGapM >= 0.06);
  const canPourBoxes = !upwardFacing && !isBlockedByGround && angle >= 28;

  return {
    angleDeg: angle,
    verticalGapM: +verticalGapM.toFixed(4),
    downwardFacing,
    upwardFacing,
    isBlockedByGround,
    canBulkTrickle,
    canPourBoxes
  };
}

/**
 * Visually crushes & jumbles interior boxes inside SafeLiftContainerInteriorCargo when ground blocks
 * the burst door from swinging open (realistic internal impact crushing instead of floor ghost-spill!).
 */
export function crushInteriorBoxesInPlace(interiorGroup, severity = 1.0) {
  if (!interiorGroup) return false;
  if (interiorGroup.userData?.crushedInside) return true;
  const sev = Math.max(0.35, Math.min(1.4, Number(severity) || 1.0));
  let idx = 0;
  interiorGroup.traverse((o) => {
    if (!o.isMesh || o === interiorGroup) return;
    // Skip static 5-face interior shell panels (large thin slabs)
    const p = o.geometry?.parameters;
    if (p && (p.width > 1.8 || p.depth > 1.8)) return;
    idx++;
    const squashY = Math.max(0.62, 1 - 0.22 * sev - (idx % 3) * 0.04);
    const bulgeXZ = 1 + 0.08 * sev;
    o.scale.set(bulgeXZ, squashY, bulgeXZ);
    o.position.y -= (1 - squashY) * 0.24;
    o.rotation.z += ((idx % 2 === 0 ? 1 : -1) * 0.14 * sev);
    o.rotation.x += (((idx % 3) - 1) * 0.09 * sev);
    if (o.material?.color && !o.userData?._crushTint) {
      if (!o.userData) o.userData = {};
      o.userData._crushTint = true;
      o.material = o.material.clone();
      o.material.color.multiplyScalar(0.84);
    }
  });
  interiorGroup.userData = { ...(interiorGroup.userData || {}), crushedInside: true };
  return true;
}

/** Resolves world position & 3D outward vector of the active door frame. */
export function resolve3DDoorOutDir(cargoRootGroup, left, right, rootPos, rootQ, L = 12.192, H = 2.591) {
  if (left && right) {
    left.getWorldPosition(_vA);
    right.getWorldPosition(_vB);
    const doorCenter = _vA.clone().add(_vB).multiplyScalar(0.5);
    _invQ.copy(rootQ).invert();
    const localMid = doorCenter.clone().sub(rootPos).applyQuaternion(_invQ);
    const doorSignX = localMid.x >= 0 ? 1 : -1;
    const outDir = new THREE.Vector3(doorSignX, 0, 0).applyQuaternion(rootQ).normalize();
    const rightAxis = new THREE.Vector3(0, 1, 0).cross(outDir);
    if (rightAxis.lengthSq() < 1e-6) rightAxis.set(0, 0, 1).applyQuaternion(rootQ);
    rightAxis.normalize();
    const minCornerY = Math.min(_vA.y, _vB.y);
    return { doorCenter, outDir, rightAxis, doorSignX, sillY: Math.max(0.02, Math.min(minCornerY, rootPos.y - H * 0.12)) };
  }
  const outDir = new THREE.Vector3(1, 0, 0).applyQuaternion(rootQ).normalize();
  const rightAxis = new THREE.Vector3(0, 1, 0).cross(outDir);
  if (rightAxis.lengthSq() < 1e-6) rightAxis.set(0, 0, 1).applyQuaternion(rootQ);
  rightAxis.normalize();
  return {
    doorCenter: rootPos.clone().addScaledVector(outDir, L * 0.49),
    outDir,
    rightAxis,
    doorSignX: 1,
    sillY: Math.max(0.02, rootPos.y - H * 0.5 + 0.18)
  };
}
