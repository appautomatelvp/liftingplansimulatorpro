// @purpose: Vật lý bung 2 cánh cửa Container ISO v7.7 khóa cứng điều kiện chạm sàn (cấm bung trên không >0.08m, ngưỡng Ek>=120kJ & rơi>=0.8m, khóa kẹt cánh dưới khi lật nghiêng & giới hạn góc mở 0mm đâm xuyên sàn)
import * as THREE from 'three';
import { applyLocalMeshDent } from '../DynamicMeshDentingEngine.js';
import { playPhysicsImpactSound } from '../../sim/PhysicsImpactAudio.js';
import { stepRigidDebrisBody } from './RigidDebrisCollisionAndSleep.js';
import { isIsoTankContainer } from './OpenTopRoofBreachPhysics.js';
import { evaluateImpactEnergyTier } from '../../core/ImpactEnergyDamageModel.js';
import { evaluateGravityDoorSelection } from './DoorClearanceAndCrushedSpillHelper.js';

const MAX_DOOR_OPEN_RAD = (210 * Math.PI) / 180;
const MIN_DOOR_BURST_ENERGY_J = 120000; // 120 kJ strict threshold
const MIN_DOOR_BURST_DROP_M = 0.80;
const HINGE_FRICTION = 1.85, SIDEWALL_REBOUND = 0.28;
const _vCenter = new THREE.Vector3(), _wPos = new THREE.Vector3(), _wQuat = new THREE.Quaternion();
const _localDown = new THREE.Vector3(), _invQ = new THREE.Quaternion(), _box = new THREE.Box3(), _mBox = new THREE.Box3(), _eul = new THREE.Euler();

function disposeTree(obj) {
  if (!obj) return;
  obj.traverse((o) => {
    o.geometry?.dispose?.();
    if (Array.isArray(o.material)) o.material.forEach((m) => m?.dispose?.());
    else o.material?.dispose?.();
  });
}

function measureObjectMinY(root, skipRe = null) {
  if (!root) return 0;
  root.updateMatrixWorld(true);
  _box.makeEmpty();
  root.traverse((m) => {
    if (!m.isMesh || !m.visible || !m.geometry) return;
    if (skipRe && skipRe.test(String(m.name || ''))) return;
    if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
    if (m.geometry.boundingBox) _box.union(_mBox.copy(m.geometry.boundingBox).applyMatrix4(m.matrixWorld));
  });
  return _box.isEmpty() ? 0 : _box.min.y;
}

function detectOutwardSign(doorNode, fallbackSign) {
  const prevY = doorNode.rotation.y;
  doorNode.rotation.y = 0; doorNode.updateMatrixWorld(true);
  const invDoor = new THREE.Matrix4().copy(doorNode.matrixWorld).invert();
  const tmpBox = new THREE.Box3(), leafBox = new THREE.Box3();
  doorNode.traverse((m) => {
    if (!m.isMesh || !m.geometry) return;
    if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
    if (!m.geometry.boundingBox) return;
    tmpBox.copy(m.geometry.boundingBox).applyMatrix4(m.matrixWorld).applyMatrix4(invDoor);
    leafBox.union(tmpBox);
  });
  doorNode.rotation.y = prevY;
  if (leafBox.isEmpty()) return fallbackSign;
  leafBox.getCenter(_vCenter);
  return _vCenter.z >= 0 ? 1 : -1;
}

/** Clamps a swinging door leaf angle so none of its 4 world corners ever dip below floorY + 0.010m. */
function clampDoorAngleAboveFloor(lf, floorY = 0) {
  const baseY = lf.node.userData._origDoorRotY || 0;
  const safeMinY = floorY + 0.010;
  lf.node.rotation.y = baseY + lf.openSign * lf.angleRad;
  if (measureObjectMinY(lf.node) >= safeMinY) return false;
  // Binary search largest safe angle in [0, lf.angleRad] that keeps all 4 door corners >= floorY + 10mm
  let lo = 0, hi = lf.angleRad;
  lf.node.rotation.y = baseY;
  if (measureObjectMinY(lf.node) < safeMinY) { lf.angleRad = 0; lf.omega = 0; return true; }
  for (let i = 0; i < 10; i++) {
    const mid = 0.5 * (lo + hi);
    lf.node.rotation.y = baseY + lf.openSign * mid;
    if (measureObjectMinY(lf.node) >= safeMinY) lo = mid; else hi = mid;
  }
  lf.angleRad = lo;
  lf.node.rotation.y = baseY + lf.openSign * lo;
  lf.omega = 0;
  return true;
}

export function createContainerDoorBurstController({ scene } = {}) {
  const sealDebrisGroup = new THREE.Group(); sealDebrisGroup.name = 'SafeLiftDetachedSealDebrisGroup';
  if (scene) scene.add(sealDebrisGroup);
  const leaves = [], hiddenSeals = [], flyingSeals = [];
  let burst = false, boundRoot = null;

  const findDoorPivots = (cargoRootGroup) => {
    let left = null, right = null;
    cargoRootGroup?.traverse((o) => {
      const nm = String(o.name || '');
      if (!left && /door_left_pivot/i.test(nm)) left = o;
      if (!right && /door_right_pivot/i.test(nm)) right = o;
    });
    return { left, right };
  };

  const popAttachedSeals = (cargoRootGroup, impactSpeedMps) => {
    if (!cargoRootGroup) return;
    cargoRootGroup.updateMatrixWorld(true);
    const sealNodes = [];
    cargoRootGroup.traverse((o) => {
      if (!o.visible) return;
      const nm = String(o.name || '');
      if (/^seal_3d|BoltSeal|DoorSeal|HangingTag/i.test(nm) || o.userData?.isDoorAttachedTag) {
        if (o.parent && !/seal_3d|BoltSeal|DoorSeal|HangingTag/i.test(String(o.parent.name || ''))) sealNodes.push(o);
      }
    });
    sealNodes.forEach((sNode, idx) => {
      sNode.getWorldPosition(_wPos); sNode.getWorldQuaternion(_wQuat);
      hiddenSeals.push({ node: sNode, prevVisible: sNode.visible }); sNode.visible = false;
      const clone = sNode.clone(true);
      clone.visible = true; clone.position.copy(_wPos); clone.quaternion.copy(_wQuat);
      sealDebrisGroup.add(clone);
      flyingSeals.push({
        mesh: clone, hx: 0.035, hy: 0.045, hz: 0.035, halfY: 0.045, sleeping: false, resting: false,
        vel: new THREE.Vector3(1.6 + impactSpeedMps * 0.35, 1.3 + idx * 0.45, (idx % 2 === 0 ? 1 : -1) * 1.15),
        omega: new THREE.Vector3(9.5, -11.0, 8.2)
      });
    });
  };

  const dentCornerBody = (cargoRootGroup, depthOverride = null) => {
    if (!cargoRootGroup) return 0;
    cargoRootGroup.updateMatrixWorld(true);
    let dented = 0;
    const depth = Math.min(0.22, Math.max(0.02, Number(depthOverride) || 0.10));
    cargoRootGroup.traverse((m) => {
      if (dented >= 4 || !m.isMesh || !m.visible || !m.geometry?.attributes?.position) return;
      if (/door_|seal|decal|pad_eye|shackle|cog/i.test(String(m.name || '')) || m.geometry.attributes.position.count < 24) return;
      if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
      const bb = m.geometry.boundingBox; if (!bb) return;
      if (applyLocalMeshDent(m, new THREE.Vector3(bb.max.x - 0.25, bb.min.y + 0.18, bb.max.z - 0.15), depth, 0.92)) dented++;
    });
    return dented;
  };

  const evaluateImpact = ({
    cargoRootGroup, state = null, cargoQuat = null, impactSpeedMps = 0, dropHeightM = 0,
    massKg = 24000, floorY = 0, groundClearance = null, targetScene = null, energyInfo = null, contactImpacts = []
  } = {}) => {
    if (burst || !cargoRootGroup || isIsoTankContainer(state || {})) return false;

    // HARD RULE 1 (NO_AIRBORNE_DOOR_BURST): doors CANNOT burst while container is suspended above ground (> 0.08m)!
    const liveMinY = measureObjectMinY(cargoRootGroup, /cog|force_vector|decal|shackle|pad_eye/i);
    const effClr = groundClearance != null ? Math.min(Number(groundClearance), liveMinY - floorY) : (liveMinY - floorY);
    if (effClr > 0.08 || (liveMinY - floorY) > 0.08) return false;

    const energy = energyInfo || evaluateImpactEnergyTier({ massKg, impactSpeedMps, dropHeightM });
    if (!energy.doorBurst || energy.energyJ < MIN_DOOR_BURST_ENERGY_J || energy.effDropH < MIN_DOOR_BURST_DROP_M) {
      if (energy.effSpeedMps >= 0.8) {
        dentCornerBody(cargoRootGroup, energy.dentDepthM);
        playPhysicsImpactSound({ materialClass: 'sheet_steel', velocityMps: energy.effSpeedMps, kineticEnergyJ: energy.energyJ });
      }
      return false;
    }

    const gravSel = evaluateGravityDoorSelection({ cargoRootGroup, cargoQuat, contactImpacts });
    const { left, right } = gravSel.selectedPair || findDoorPivots(cargoRootGroup);
    if (!left && !right) return false;
    if (!gravSel.allowBurst) {
      dentCornerBody(cargoRootGroup, energy.dentDepthM);
      playPhysicsImpactSound({ materialClass: 'sheet_steel', velocityMps: energy.effSpeedMps, kineticEnergyJ: energy.energyJ });
      return false;
    }
    if (!sealDebrisGroup.parent && (targetScene || scene)) (targetScene || scene).add(sealDebrisGroup);
    boundRoot = cargoRootGroup; leaves.length = 0;

    // Detect heavy side roll (|roll| > 45°): floor pins the lower leaf shut (maxOpen = 0°)!
    let rollDeg = 0;
    if (cargoQuat) { _eul.setFromQuaternion(new THREE.Quaternion(cargoQuat.x, cargoQuat.y, cargoQuat.z, cargoQuat.w), 'XYZ'); rollDeg = Math.abs(_eul.x * (180 / Math.PI)); }
    const leftY = left ? left.getWorldPosition(new THREE.Vector3()).y : 99;
    const rightY = right ? right.getWorldPosition(new THREE.Vector3()).y : 99;
    const pinLeft = rollDeg > 45 && leftY < rightY - 0.15;
    const pinRight = rollDeg > 45 && rightY < leftY - 0.15;

    const maxOpenRad = Math.min(MAX_DOOR_OPEN_RAD, (energy.targetDoorMaxDeg * Math.PI) / 180);
    const eScale = Math.max(0.45, Math.min(2.1, energy.speedScale * 1.15));
    const registerLeaf = (node, side, fallbackSign, impulseMul, pinned) => {
      if (!node || pinned) return;
      const openSign = detectOutwardSign(node, fallbackSign);
      if (node.userData._origDoorRotY == null) node.userData._origDoorRotY = node.rotation.y;
      leaves.push({ side, node, openSign, maxOpenRad, angleRad: Math.abs(node.rotation.y - node.userData._origDoorRotY), omega: (2.8 + impulseMul * 1.55) * eScale, clanked: false });
    };
    // Bias left vs right door burst energy from real Rapier3D contactNormal.z (corner impact opens impacted side harder!)
    const hitNz = Number(contactImpacts?.[0]?.contactNormal?.z) || 0;
    const rightBias = hitNz < -0.2 ? 0.65 : (hitNz > 0.2 ? 1.25 : 1.0);
    const leftBias = hitNz > 0.2 ? 0.65 : (hitNz < -0.2 ? 1.25 : 0.78);
    registerLeaf(right, 'right', 1, rightBias, pinRight);
    if (energy.doorMode === 'both_leaves' || pinRight || hitNz < -0.2) registerLeaf(left, 'left', -1, leftBias, pinLeft);
    if (!leaves.length) return false;

    popAttachedSeals(cargoRootGroup, energy.effSpeedMps);
    dentCornerBody(cargoRootGroup, energy.dentDepthM);
    playPhysicsImpactSound({ materialClass: 'sheet_steel', velocityMps: energy.effSpeedMps, kineticEnergyJ: energy.energyJ });
    burst = true;
    return true;
  };

  const step = (dt = 1 / 60, { cargoQuat = null, floorY = 0 } = {}) => {
    const h = Math.max(0.001, Math.min(0.05, dt));
    if (burst && leaves.length) {
      let gx = 0, gz = 0;
      if (cargoQuat) { _invQ.set(cargoQuat.x, cargoQuat.y, cargoQuat.z, cargoQuat.w).invert(); _localDown.set(0, -1, 0).applyQuaternion(_invQ); gx = _localDown.x; gz = _localDown.z; }
      for (let i = 0; i < leaves.length; i++) {
        const lf = leaves[i];
        const gravTorque = 2.6 * (gx * Math.cos(lf.angleRad) + gz * lf.openSign * Math.sin(lf.angleRad) - 0.12 * lf.openSign * Math.cos(lf.angleRad));
        lf.omega = (lf.omega + gravTorque * h) * Math.max(0, 1 - HINGE_FRICTION * h);
        lf.angleRad += lf.omega * h;
        const capRad = lf.maxOpenRad || MAX_DOOR_OPEN_RAD;
        if (lf.angleRad >= capRad) {
          lf.angleRad = capRad;
          if (lf.omega > 0.35) { lf.omega = -lf.omega * SIDEWALL_REBOUND; if (!lf.clanked) { lf.clanked = true; playPhysicsImpactSound({ materialClass: 'sheet_steel', velocityMps: 1.6, kineticEnergyJ: 1000 }); } }
          else lf.omega = 0;
        } else if (lf.angleRad < 0) { lf.angleRad = 0; lf.omega = Math.abs(lf.omega) * 0.15; }
        // HARD RULE 2 (NO_DOOR_FLOOR_CLIP): clamp door swing angle so 0mm ever dips into floor
        clampDoorAngleAboveFloor(lf, floorY);
      }
    }
    for (let i = 0; i < flyingSeals.length; i++) stepRigidDebrisBody(flyingSeals[i], h, { floorY, restitution: 0.32, friction: 0.55 });
  };

  const reset = (cargoRootGroup = null) => {
    const target = cargoRootGroup || boundRoot;
    leaves.forEach((lf) => { if (lf.node) lf.node.rotation.y = lf.node.userData._origDoorRotY || 0; });
    if (target) { const { left, right } = findDoorPivots(target); [left, right].forEach((n) => { if (n) n.rotation.y = n.userData._origDoorRotY || 0; }); }
    hiddenSeals.forEach((hs) => { if (hs.node) hs.node.visible = hs.prevVisible; }); hiddenSeals.length = 0;
    while (sealDebrisGroup.children.length) { const ch = sealDebrisGroup.children[sealDebrisGroup.children.length - 1]; sealDebrisGroup.remove(ch); disposeTree(ch); }
    flyingSeals.length = 0; leaves.length = 0; burst = false; boundRoot = null;
  };

  const getDiagnostics = () => {
    const lDeg = +(leaves.find((l) => l.side === 'left')?.angleRad * 180 / Math.PI || 0).toFixed(1);
    const rDeg = +(leaves.find((l) => l.side === 'right')?.angleRad * 180 / Math.PI || 0).toFixed(1);
    let doorMinY = null;
    for (const lf of leaves) {
      const y = measureObjectMinY(lf.node);
      doorMinY = doorMinY == null ? y : Math.min(doorMinY, y);
    }
    return { burst, leftAngleDeg: lDeg, rightAngleDeg: rDeg, maxDoorAngleDeg: Math.max(lDeg, rDeg), doorMinY: doorMinY != null ? +doorMinY.toFixed(4) : null, detachedSealsCount: flyingSeals.length };
  };

  return { sealDebrisGroup, evaluateImpact, step, reset, getDiagnostics };
}
