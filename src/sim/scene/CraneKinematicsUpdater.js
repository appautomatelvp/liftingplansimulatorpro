// @purpose: Cập nhật động học quay toa, nâng cần, xi-lanh thủy lực, xe con cầu trục, puly móc cẩu quay theo ΔhookY và 4 nhánh cáp tời bám theo vị trí móc cẩu
import { updateHookBlockMechanicalKinematics } from '../../graphics/rigging/HookBlockLatchAndMasterLinkRig.js';

// Updates the 3D Crane Boom / Trolley & 4-Part Hoist Ropes to dynamically track `phy.hookPos`
export function updateCraneKinematics(deps) {
  const { THREE, phy, hookAssemblyGroup, craneDynamicParts } = deps;
  if (typeof window !== 'undefined') window._craneDynamicParts = craneDynamicParts;
  const hookNow = phy.hookPos;
  // The crane structure (trolley / boom nose) sits over the winch-driven
  // suspension point; the physical hook block hangs from it on the elastic
  // hoist rope and may sway (dynamics.js). Fall back to the hook itself
  // whenever the hoist state is not in sync (fresh teleport, rigid mode).
  let hp = hookNow;
  const hoist = phy.hoist;
  if (hoist && hoist.kin && hoist.off) {
    const expected = hoist.kin.clone().add(hoist.off);
    if (expected.distanceToSquared(hookNow) < 0.05 * 0.05) hp = hoist.kin;
  }
  const ropeTopOffset = 0.54; // Top of hook block sheaves relative to hookPos
  const upAxis = new THREE.Vector3(0, 1, 0);
  const invHookQuat = hookAssemblyGroup.getWorldQuaternion(new THREE.Quaternion()).invert();
  const upperTensionT = Array.isArray(phy?.cables) ? phy.cables.reduce((s, c) => s + ((c && !c.broken && (c.role === 'upper' || (deps.state?.beamType === 'none' && c.role === 'leg'))) ? (Number(c.tensionT) || 0) : 0), 0) : null;
  updateHookBlockMechanicalKinematics(hookAssemblyGroup, { hookY: hookNow?.y, upperTensionT, hasSubLinks: (deps.state?.numLegs || 4) >= 3 && deps.state?.beamType === 'none' });

  const updateHoistFalls = (topY) => {
    // Sheave crown (hook-local) -> suspension point (hook-local): the falls
    // tilt when the block swings under the boom nose.
    const toTop = new THREE.Vector3(hp.x - hookNow.x, topY - (hookNow.y + ropeTopOffset), hp.z - hookNow.z).applyQuaternion(invHookQuat);
    if (toTop.y < 0.4) toTop.y = 0.4;
    const ropeLen = toTop.length();
    const dir = toTop.clone().normalize();
    const q = new THREE.Quaternion().setFromUnitVectors(upAxis, dir);
    const mid = toTop.clone().multiplyScalar(0.5);
    mid.y += ropeTopOffset;
    const fallOffsets = [
      [-0.275, 0],
      [-0.025, 0],
      [ 0.025, 0],
      [ 0.275, 0]
    ];
    let hasFourFalls = false;
    for (let idx = 0; idx < 4; idx++) {
      const fall = hookAssemblyGroup.getObjectByName('hoistFall' + idx);
      if (fall) {
        hasFourFalls = true;
        fall.scale.set(1, ropeLen, 1);
        fall.position.set(fallOffsets[idx][0] + mid.x, mid.y, fallOffsets[idx][1] + mid.z);
        fall.quaternion.copy(q);
      }
    }
    const ropeL = hookAssemblyGroup.getObjectByName('hoistRopeL');
    const ropeR = hookAssemblyGroup.getObjectByName('hoistRopeR');
    if (ropeL && ropeR) {
      ropeL.visible = !hasFourFalls;
      ropeR.visible = !hasFourFalls;
      if (!hasFourFalls) {
        ropeL.scale.set(1, ropeLen, 1);
        ropeL.position.set(-0.15 + mid.x, mid.y, mid.z);
        ropeL.quaternion.copy(q);
        ropeR.scale.set(1, ropeLen, 1);
        ropeR.position.set(0.15 + mid.x, mid.y, mid.z);
        ropeR.quaternion.copy(q);
      }
    }
  };

  if (craneDynamicParts.type === 'gantry') {
    craneDynamicParts.trolleyGroup.position.x = hp.x;
    craneDynamicParts.trolleyGroup.position.z = hp.z;
    updateHoistFalls(craneDynamicParts.girderY);

  } else if (craneDynamicParts.type === 'bridge_gantry') {
    craneDynamicParts.bridgeGroup.position.z = hp.z;
    craneDynamicParts.trolleyGroup.position.x = hp.x;
    craneDynamicParts.trolleyGroup.position.z = hp.z;
    updateHoistFalls(craneDynamicParts.girderY);

  } else if (craneDynamicParts.type === 'slewing_telescopic') {
    const slewOrg = craneDynamicParts.slewOrigin;
    const dx = hp.x - slewOrg.x;
    const dz = hp.z - slewOrg.z;
    const slewAngle = Math.atan2(dx, dz);
    craneDynamicParts.slewGroup.rotation.y = slewAngle;

    const horizFromSlew = Math.hypot(dx, dz);
    const pivotZ = craneDynamicParts.pivotLocal.z; // -0.65
    const horizFromPivot = Math.max(2.5, horizFromSlew - pivotZ);
    const baseLen = craneDynamicParts.boomLen || 22.0;
    const boomLen = Math.max(12, Number(deps.state?.craneBoomLengthM) || baseLen);
    craneDynamicParts.boomPivot.scale.y = THREE.MathUtils.clamp(boomLen / baseLen, 0.55, 3.2);
    const clampedR = Math.min(boomLen * 0.90, horizFromPivot);
    const tiltFromVert = Math.asin(clampedR / boomLen);
    craneDynamicParts.boomPivot.rotation.x = tiltFromVert;

    // Orient hydraulic luffing cylinder from luffLocal toward boom attachment pin (6.2m along boom)
    if (craneDynamicParts.luffBase && craneDynamicParts.luffRod) {
      const attachDist = 6.2;
      const pinLocalY = craneDynamicParts.pivotLocal.y + attachDist * Math.cos(tiltFromVert);
      const pinLocalZ = craneDynamicParts.pivotLocal.z + attachDist * Math.sin(tiltFromVert);
      const vy = pinLocalY - craneDynamicParts.luffLocal.y;
      const vz = pinLocalZ - craneDynamicParts.luffLocal.z;
      const cylLen = Math.hypot(vy, vz);
      craneDynamicParts.luffBase.rotation.x = Math.atan2(vz, vy);
      const rodExt = Math.max(0.5, cylLen - 2.7);
      craneDynamicParts.luffRod.position.y = 2.7 + rodExt / 2;
      craneDynamicParts.luffRod.scale.set(1, rodExt / 5.4, 1);
    }

    const tipY = slewOrg.y + craneDynamicParts.pivotLocal.y + boomLen * Math.cos(tiltFromVert);
    updateHoistFalls(tipY);

  } else if (craneDynamicParts.type === 'slewing') {
    const base = craneDynamicParts.basePos;
    const dx = hp.x - base.x;
    const dz = hp.z - base.z;
    const horizDist = Math.hypot(dx, dz);
    craneDynamicParts.slewGroup.rotation.y = Math.atan2(dx, dz);

    const baseLen = craneDynamicParts.boomLen || 22.0;
    const boomLen = Math.max(12, Number(deps.state?.craneBoomLengthM) || baseLen);
    craneDynamicParts.boomPivot.scale.y = THREE.MathUtils.clamp(boomLen / baseLen, 0.55, 3.4);
    const clampedR = Math.min(boomLen * 0.92, Math.max(2.5, horizDist));
    const tiltFromVert = Math.asin(clampedR / boomLen);
    craneDynamicParts.boomPivot.rotation.x = tiltFromVert;

    const tipY = base.y + boomLen * Math.cos(tiltFromVert);
    updateHoistFalls(tipY);

  } else if (craneDynamicParts.type === 'custom_static') {
    updateHoistFalls(craneDynamicParts.topY);
  }

  // Real physical crane tipping pitch when chart utilization exceeds 100% + solid cabin collision guard
  const RIG = typeof window !== 'undefined' ? window.RIG : null;
  if (RIG?.applyCraneTippingVisual && deps.craneVehicleGroup) {
    RIG.applyCraneTippingVisual({ craneVehicleGroup: deps.craneVehicleGroup, craneDynamicParts, phy, state: deps.state });
  }
  if (RIG?.enforceCraneCargoCollisionGuard && deps.state && !window.SafeLiftUnifiedPhysics?.isControlling?.()) {
    RIG.enforceCraneCargoCollisionGuard({ craneDynamicParts, state: deps.state, phy });
  }
}
