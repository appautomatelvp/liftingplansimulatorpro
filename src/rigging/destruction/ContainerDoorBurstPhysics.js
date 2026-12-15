// @purpose: Vật lý bung 2 cánh cửa Container ISO quanh khớp bản lề thật Door_Left/Right_Pivot (0..250°, ma sát bản lề, nảy mép hông, văng seal niêm phong & khôi phục 0.000 rad khi Reset)
import * as THREE from 'three';
import { applyLocalMeshDent } from '../DynamicMeshDentingEngine.js';
import { playPhysicsImpactSound } from '../../sim/PhysicsImpactAudio.js';

const MAX_DOOR_OPEN_RAD = (250 * Math.PI) / 180;
const MIN_BURST_IMPACT_MPS = 2.2, MIN_BURST_DROP_M = 1.5, HINGE_FRICTION = 1.85, SIDEWALL_REBOUND = 0.28, GRAVITY = -9.81;
const _vCenter = new THREE.Vector3(), _wPos = new THREE.Vector3(), _wQuat = new THREE.Quaternion(), _localDown = new THREE.Vector3(), _invQ = new THREE.Quaternion();

function disposeTree(obj) {
  if (!obj) return;
  obj.traverse((o) => {
    o.geometry?.dispose?.();
    if (Array.isArray(o.material)) o.material.forEach((m) => m?.dispose?.());
    else o.material?.dispose?.();
  });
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
      hiddenSeals.push({ node: sNode, prevVisible: sNode.visible });
      sNode.visible = false;
      const clone = sNode.clone(true);
      clone.visible = true; clone.position.copy(_wPos); clone.quaternion.copy(_wQuat);
      sealDebrisGroup.add(clone);
      flyingSeals.push({
        mesh: clone, halfY: 0.045, resting: false,
        vel: new THREE.Vector3(1.6 + impactSpeedMps * 0.35, 1.3 + idx * 0.45, (idx % 2 === 0 ? 1 : -1) * 1.15),
        omega: new THREE.Vector3(9.5, -11.0, 8.2)
      });
    });
  };

  const dentCornerBody = (cargoRootGroup, impactPos, impactSpeedMps) => {
    if (!cargoRootGroup) return 0;
    cargoRootGroup.updateMatrixWorld(true);
    let dented = 0;
    const depth = Math.min(0.22, 0.08 + impactSpeedMps * 0.022);
    cargoRootGroup.traverse((m) => {
      if (dented >= 4 || !m.isMesh || !m.visible || !m.geometry?.attributes?.position) return;
      if (/door_|seal|decal|pad_eye|shackle|cog/i.test(String(m.name || '')) || m.geometry.attributes.position.count < 24) return;
      if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
      const bb = m.geometry.boundingBox;
      if (!bb) return;
      // Aim dent directly at lower-rear corner of the steel shell so sheet-metal crush is clearly visible on impact
      const cornerPt = new THREE.Vector3(bb.max.x - 0.25, bb.min.y + 0.18, bb.max.z - 0.15);
      if (applyLocalMeshDent(m, cornerPt, depth, 0.92)) dented++;
    });
    return dented;
  };

  const evaluateImpact = ({ cargoRootGroup, impactSpeedMps = 0, dropHeightM = 0, massKg = 24000, impactPos = null, targetScene = null } = {}) => {
    if (burst || !cargoRootGroup) return false;
    if (impactSpeedMps < MIN_BURST_IMPACT_MPS && dropHeightM < MIN_BURST_DROP_M) return false;
    const { left, right } = findDoorPivots(cargoRootGroup);
    if (!left && !right) return false;
    if (!sealDebrisGroup.parent && (targetScene || scene)) (targetScene || scene).add(sealDebrisGroup);
    boundRoot = cargoRootGroup; leaves.length = 0;
    const effSpeed = Math.max(impactSpeedMps, Math.sqrt(Math.max(0, 2 * 9.81 * dropHeightM)));
    const eScale = Math.min(2.2, Math.max(0.85, effSpeed / 4.2));
    const registerLeaf = (node, side, fallbackSign, impulseMul) => {
      if (!node) return;
      const openSign = detectOutwardSign(node, fallbackSign);
      if (node.userData._origDoorRotY == null) node.userData._origDoorRotY = node.rotation.y;
      leaves.push({ side, node, openSign, angleRad: Math.abs(node.rotation.y - node.userData._origDoorRotY), omega: (3.6 + impulseMul * 1.45) * eScale, clanked: false });
    };
    registerLeaf(right, 'right', 1, 1.0);
    registerLeaf(left, 'left', -1, 0.72);
    popAttachedSeals(cargoRootGroup, effSpeed);
    dentCornerBody(cargoRootGroup, impactPos, effSpeed);
    playPhysicsImpactSound({ materialClass: 'sheet_steel', velocityMps: effSpeed, kineticEnergyJ: 0.5 * massKg * effSpeed * effSpeed });
    burst = true;
    return true;
  };

  const step = (dt = 1 / 60, { cargoQuat = null, floorY = 0 } = {}) => {
    const h = Math.max(0.001, Math.min(0.05, dt));
    if (burst && leaves.length) {
      let gx = 0, gz = 0;
      if (cargoQuat) {
        _invQ.set(cargoQuat.x, cargoQuat.y, cargoQuat.z, cargoQuat.w).invert();
        _localDown.set(0, -1, 0).applyQuaternion(_invQ);
        gx = _localDown.x; gz = _localDown.z;
      }
      for (let i = 0; i < leaves.length; i++) {
        const lf = leaves[i];
        const gravTorque = 2.6 * (gx * Math.cos(lf.angleRad) + gz * lf.openSign * Math.sin(lf.angleRad) - 0.12 * lf.openSign * Math.cos(lf.angleRad));
        lf.omega = (lf.omega + gravTorque * h) * Math.max(0, 1 - HINGE_FRICTION * h);
        lf.angleRad += lf.omega * h;
        if (lf.angleRad >= MAX_DOOR_OPEN_RAD) {
          lf.angleRad = MAX_DOOR_OPEN_RAD;
          if (lf.omega > 0.35) {
            lf.omega = -lf.omega * SIDEWALL_REBOUND;
            if (!lf.clanked) { lf.clanked = true; playPhysicsImpactSound({ materialClass: 'sheet_steel', velocityMps: 1.8, kineticEnergyJ: 1200 }); }
          } else lf.omega = 0;
        } else if (lf.angleRad < 0) { lf.angleRad = 0; lf.omega = Math.abs(lf.omega) * 0.15; }
        lf.node.rotation.y = (lf.node.userData._origDoorRotY || 0) + lf.openSign * lf.angleRad;
      }
    }
    for (let i = 0; i < flyingSeals.length; i++) {
      const s = flyingSeals[i]; if (s.resting) continue;
      s.vel.y += GRAVITY * h; s.mesh.position.addScaledVector(s.vel, h);
      s.mesh.rotation.x += s.omega.x * h; s.mesh.rotation.y += s.omega.y * h; s.mesh.rotation.z += s.omega.z * h;
      const minY = floorY + s.halfY;
      if (s.mesh.position.y <= minY) {
        s.mesh.position.y = minY;
        if (s.vel.y < -0.3) { s.vel.y = -s.vel.y * 0.32; s.vel.x *= 0.65; s.vel.z *= 0.65; }
        else { s.vel.set(0, 0, 0); s.omega.set(0, 0, 0); s.resting = true; }
      }
    }
  };

  const reset = (cargoRootGroup = null) => {
    const target = cargoRootGroup || boundRoot;
    leaves.forEach((lf) => { if (lf.node) lf.node.rotation.y = lf.node.userData._origDoorRotY || 0; });
    if (target) { const { left, right } = findDoorPivots(target); [left, right].forEach((n) => { if (n) n.rotation.y = n.userData._origDoorRotY || 0; }); }
    hiddenSeals.forEach((hs) => { if (hs.node) hs.node.visible = hs.prevVisible; });
    hiddenSeals.length = 0;
    while (sealDebrisGroup.children.length) { const ch = sealDebrisGroup.children[sealDebrisGroup.children.length - 1]; sealDebrisGroup.remove(ch); disposeTree(ch); }
    flyingSeals.length = 0; leaves.length = 0; burst = false; boundRoot = null;
  };

  const getDiagnostics = () => {
    const lDeg = +(leaves.find((l) => l.side === 'left')?.angleRad * 180 / Math.PI || 0).toFixed(1);
    const rDeg = +(leaves.find((l) => l.side === 'right')?.angleRad * 180 / Math.PI || 0).toFixed(1);
    return { burst, leftAngleDeg: lDeg, rightAngleDeg: rDeg, maxDoorAngleDeg: Math.max(lDeg, rDeg), detachedSealsCount: flyingSeals.length };
  };

  return { sealDebrisGroup, evaluateImpact, step, reset, getDiagnostics };
}
