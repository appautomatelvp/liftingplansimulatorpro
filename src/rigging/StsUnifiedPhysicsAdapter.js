// @purpose: Bộ thích ứng vật lý STS (Gắp trực tiếp 0.000m, Khung quá khổ OHF +2.438m tĩnh không 2.00m, Đấu cáp 4 nhánh & khóa chống xuyên nóc)
import { isStsOhfActive, OHF_STACK_HEIGHT_M } from '../core/OhfSpecs.js';
import { STS_ISO, computeStsLiftingPointsLocal } from '../core/StsSpreaderIsoSpecs.js';

export const STS_TWISTLOCK_OFFSET = 0.34;
export const isStsSpreaderBeam = (state) => state?.beamType === 'container_spreader' || state?.beamType === 'sts_spreader';
export const isStsDirectMode = (state) => isStsSpreaderBeam(state) && (state?.stsAttachMode || 'direct') !== 'cable';

/** Computes exact spreader center Y where 4 lower slings of length L0 become taut above cargoRoofY. */
export function computeStsCableTautBeamY({ cargoRoofY = 2.591, lowerSlingL0 = 2.0, twistlockOffset = STS_TWISTLOCK_OFFSET, horizDx = 0, horizDz = 0 } = {}) {
  const L0 = Math.max(0.25, Number(lowerSlingL0) || 2.0);
  const vertDrop = Math.sqrt(Math.max(0.04, L0 * L0 - horizDx * horizDx - horizDz * horizDz));
  return cargoRoofY + vertDrop + Math.max(0.20, Number(twistlockOffset) || STS_TWISTLOCK_OFFSET);
}

/** Seats STS Spreader rigid body flush on top of container roof (or +2.438m on OHF top receivers). */
export function adjustStsNonPenetratingPose({ beamSpec, cargoPos, cargoH, L, W, directMode = false, ohfMode = false }) {
  if (!beamSpec) return beamSpec;
  const safeL = Math.max(4.0, beamSpec.L || L || 12.192);
  const safeW = Math.min(2.438, Math.max(2.2, beamSpec.W || W || 2.438));
  const safeH = Math.max(STS_TWISTLOCK_OFFSET * 2, beamSpec.H || STS_TWISTLOCK_OFFSET * 2);
  const ohfLift = ohfMode ? OHF_STACK_HEIGHT_M : 0;
  const exactFlushY = (cargoPos?.y || 1.3) + (cargoH || 2.591) * 0.5 + safeH * 0.5 + ohfLift + 0.002;
  const curPos = beamSpec.pos || { x: cargoPos?.x || 0, y: exactFlushY, z: cargoPos?.z || 0 };
  const targetY = directMode ? exactFlushY : Math.max(curPos.y, exactFlushY);
  return { ...beamSpec, L: safeL, W: safeW, H: safeH, pos: { x: directMode ? (cargoPos?.x || 0) : curPos.x, y: targetY, z: directMode ? (cargoPos?.z || 0) : curPos.z } };
}

function hasAnyBrokenStsCable(state, phy) {
  return (phy?.cables || []).some((c) => Boolean(c?.broken))
    || (state?.gear?.legs || []).some((l) => Boolean(l?.broken))
    || (state?.gear?.uppers || []).some((u) => Boolean(u?.broken));
}

/** Hard roof-containment & Direct-Twistlock 0.000 m flush lock (or empty hoist when unlocked). */
export function enforceStsRoofContainment({ state, phy, cargoRoofY = null, stsHalfH = STS_TWISTLOCK_OFFSET } = {}) {
  if (!isStsSpreaderBeam(state) || !phy) return false;
  const b = Array.isArray(phy.beams) && phy.beams[0] ? phy.beams[0] : null;
  if (!b || !b.x) return false;

  const cargoH = Math.max(0.5, Number(state.H) || 2.591);
  const baseRoofY = (phy.cargoPos ? phy.cargoPos.y : cargoH * 0.5) + cargoH * 0.5;
  const ohfOn = isStsOhfActive(state);
  const oogExtra = (!ohfOn && state.cargoType === 'flatrack' && state.oogHasCargo !== false) ? Math.max(0, Number(state.oogOh) || 0) : 0;
  const roofY = ohfOn ? baseRoofY : (Number.isFinite(cargoRoofY) ? Math.max(baseRoofY + oogExtra, cargoRoofY) : (baseRoofY + oogExtra));
  const halfH = Math.max(STS_TWISTLOCK_OFFSET, Number(stsHalfH) || STS_TWISTLOCK_OFFSET) + (ohfOn ? OHF_STACK_HEIGHT_M : 0);
  const minCenterY = roofY + halfH;

  // Direct Twistlock mode: zero air gap when locked; when unlocked (0 deg), allow empty spreader to hoist freely above roof!
  const twistlocksLocked = state.stsTwistlocksLocked !== false;
  if (isStsDirectMode(state) && !hasAnyBrokenStsCable(state, phy)) {
    if (phy.cargoPos) { b.x.x = phy.cargoPos.x; b.x.z = phy.cargoPos.z; }
  if (b.group?.position && b.x) b.group.position.copy(b.x);
    if (!twistlocksLocked) {
      if (b.x.y < minCenterY) { b.x.y = minCenterY; if (b.v && b.v.y < 0) b.v.y = 0; }
      b.isRestingOnCargo = Math.abs(b.x.y - minCenterY) <= 0.02;
      if (b.group?.position) b.group.position.copy(b.x);
      return true;
    }
    b.x.y = minCenterY;
    if (b.v && phy.cargoVel) b.v.y = phy.cargoVel.y;
    else if (b.v && b.v.y < 0) b.v.y = 0;
    if (phy.cargoQuat && b.q?.copy) b.q.copy(phy.cargoQuat);
    b.isRestingOnCargo = (phy.groundClearance || 0) <= 0.05;
    if (b.group?.position) b.group.position.copy(b.x);
    if (phy.cargoQuat && b.group?.quaternion?.copy) b.group.quaternion.copy(phy.cargoQuat);
    return true;
  }

  if (b.x.y <= minCenterY + 0.002) {
    if (b.x.y < minCenterY) b.x.y = minCenterY;
    if (b.v && b.v.y < 0) b.v.y = 0;
    b.isRestingOnCargo = true;
    if (b.group?.position) b.group.position.y = b.x.y;
    return true;
  }
  if (b.x.y > minCenterY + 0.04) b.isRestingOnCargo = false;
  return false;
}

function extractYawRad(q) { return q ? Math.atan2(2 * (q.w * q.y + q.x * q.z), 1 - 2 * (q.y * q.y + q.z * q.z)) : 0; }
function wrapAngleRad(rad) { let a = rad; while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; }

/** Keeps vertical STS hoisting/lowering dead-level (< 0.1 deg) & locks Y-axis yaw (< 1 deg). */
export function stabilizeStsVerticalHoist({ state, phy } = {}) {
  if (!isStsSpreaderBeam(state) || !phy) return false;
  if (hasAnyBrokenStsCable(state, phy)) return false;
  if (Math.abs(Number(state.cogX) || 0) >= 0.05 || Math.abs(Number(state.cogZ) || 0) >= 0.05) return false;

  const targetYaw = ((Number(state.cargoYawDeg) || 0) * Math.PI) / 180;
  const qy = Math.sin(targetYaw * 0.5), qw = Math.cos(targetYaw * 0.5);
  if (phy.cargoQuat?.set) phy.cargoQuat.set(0, qy, 0, qw);
  if (phy.cargoOmega) { phy.cargoOmega.x = 0; phy.cargoOmega.y = 0; phy.cargoOmega.z = 0; }
  if (phy.cargoVel) {
    phy.cargoVel.x = Math.abs(phy.cargoVel.x) < 0.01 ? 0 : Math.max(-0.2, Math.min(0.2, phy.cargoVel.x * 0.25));
    phy.cargoVel.z = Math.abs(phy.cargoVel.z) < 0.01 ? 0 : Math.max(-0.2, Math.min(0.2, phy.cargoVel.z * 0.25));
  }
  const b = Array.isArray(phy.beams) && phy.beams[0] ? phy.beams[0] : null;
  if (b) {
    if (b.q?.set) b.q.set(0, qy, 0, qw);
    if (b.w) { b.w.x = 0; b.w.y = 0; b.w.z = 0; }
    if (b.v) { b.v.x = Math.max(-0.2, Math.min(0.2, b.v.x * 0.25)); b.v.z = Math.max(-0.2, Math.min(0.2, b.v.z * 0.25)); }
    if (!isStsDirectMode(state) && phy.hookPos && b.x) {
      b.x.x += (phy.hookPos.x - b.x.x) * 0.18;
      b.x.z += (phy.hookPos.z - b.x.z) * 0.18;
    }
    if (b.group?.position && b.x) b.group.position.copy(b.x);
    if (b.group?.quaternion?.set) b.group.quaternion.set(0, qy, 0, qw);
  }
  return true;
}

/**
 * Registers 4 parallel vertical Trolley-to-Spreader RopeJoints, 8-fall horizontal crane-axis centering
 * (preventing lateral drift > 1.5 m even after a leg cut), and Direct Twistlock FixedJoint / 4 Cable Legs.
 */
export function registerStsLinksAndTwistlocks({ bridge, coupler, state, phy, L = 12.192, W = 2.438, H = 2.591 }) {
  const beamId = bridge.bodyIds.has('spreader_beam') ? 'spreader_beam' : (bridge.beamBodyIds?.[0] || null);
  if (!beamId || !bridge.bodyIds.has('hook_block') || !bridge.bodyIds.has('cargo')) return false;

  const bMeta = bridge.bodyMeta.get(beamId);
  const bDims = bMeta?.dims || { l: L, h: STS_TWISTLOCK_OFFSET * 2, w: W };
  const bHx = Math.max(1.2, bDims.l * 0.44);
  const bHy = Math.max(STS_TWISTLOCK_OFFSET, bDims.h * 0.5);
  const bHz = Math.max(0.75, bDims.w * 0.42);
  const mblBaseN = Math.max(250000, (state?.wllPerLeg || 25) * 5 * 9810);

  const ohfLift = isStsOhfActive(state) ? OHF_STACK_HEIGHT_M : 0;
  const minRoofHoistY = (bridge.floorY || 0) + H + bHy * 2 + ohfLift + 0.12;
  bridge.setMinHoistY?.(minRoofHoistY);

  // 1. Upper suspension: 4 PARALLEL VERTICAL RopeJoints anchored to trolley axis (x, z)
  const upperHost = bridge.bodyIds.has('hoist_anchor') ? 'hoist_anchor' : 'hook_block';
  const trolleyCorners = [
    [bHx * 0.58, bHz * 0.68], [-bHx * 0.58, bHz * 0.68],
    [-bHx * 0.58, -bHz * 0.68], [bHx * 0.58, -bHz * 0.68]
  ];
  trolleyCorners.forEach(([cx, cz], i) => {
    const anchorA = { x: cx, y: 0, z: cz };
    const anchorB = { x: cx, y: bHy, z: cz };
    const pA = bridge.localToWorld(upperHost, anchorA);
    const pB = bridge.localToWorld(beamId, anchorB);
    const span = Math.max(0.18, Math.hypot(pB.x - pA.x, pB.y - pA.y, pB.z - pA.z));
    coupler.registerCableLink({
      id: `upper_${i}`, bodyA: upperHost, localAnchorA: anchorA, bodyB: beamId, localAnchorB: anchorB,
      restLengthM: span, jointMaxLength: span + 0.002, material: 'wire', mblN: mblBaseN * 3
    });
  });

  // 2. Substep 8-fall crane-axis anti-drift, anti-twist yaw lock (< 1 deg) & Headblock uprighting
  const targetYaw = ((Number(state?.cargoYawDeg) || 0) * Math.PI) / 180;
  bridge.addSubstepListener(() => {
    const allLinks = coupler.getAllLinks();
    const anyUpperBroken = allLinks.some((l) => l.id.startsWith('upper_') && l.broken);
    const anyLowerBroken = allLinks.some((l) => l.id.startsWith('leg_') && l.broken);
    const cogBalanced = Math.abs(Number(state?.cogX) || 0) < 0.05 && Math.abs(Number(state?.cogZ) || 0) < 0.05;

    const bMetaNow = bridge.bodyMeta.get(beamId);
    if (bMetaNow?.massKg && !anyUpperBroken) {
      const hTf = bridge.getTransform(upperHost);
      const bTf = bridge.getTransform(beamId);
      const dx = bTf.position.x - hTf.position.x, dz = bTf.position.z - hTf.position.z;
      bridge.backend.addForceAtPoint(beamId, {
        x: -bMetaNow.massKg * (18 * dx + 7.5 * bTf.linvel.x), y: 0,
        z: -bMetaNow.massKg * (18 * dz + 7.5 * bTf.linvel.z)
      }, bTf.position);
    }

    const applyLevelAndAntiTwist = (id, spanX, spanZ, kTilt, kDamp, dampHoriz, lockYaw) => {
      const meta = bridge.bodyMeta.get(id);
      if (!meta || !meta.massKg) return;
      const tf = bridge.getTransform(id), q = tf.quaternion, av = tf.angvel, p = tf.position, lv = tf.linvel;
      const upX = 2 * (q.x * q.y - q.w * q.z), upZ = 2 * (q.y * q.z + q.w * q.x);
      const fyX = meta.massKg * spanX * (kTilt * upX - kDamp * av.z);
      const fyZ = meta.massKg * spanZ * (kTilt * upZ + kDamp * av.x);
      if (Math.abs(fyX) > 1e-2) {
        bridge.backend.addForceAtPoint(id, { x: 0, y: fyX, z: 0 }, { x: p.x + 1, y: p.y, z: p.z });
        bridge.backend.addForceAtPoint(id, { x: 0, y: -fyX, z: 0 }, { x: p.x - 1, y: p.y, z: p.z });
      }
      if (Math.abs(fyZ) > 1e-2) {
        bridge.backend.addForceAtPoint(id, { x: 0, y: fyZ, z: 0 }, { x: p.x, y: p.y, z: p.z + 1 });
        bridge.backend.addForceAtPoint(id, { x: 0, y: -fyZ, z: 0 }, { x: p.x, y: p.y, z: p.z - 1 });
      }
      if (lockYaw) {
        const yawErr = wrapAngleRad(extractYawRad(q) - targetYaw);
        const fYaw = -meta.massKg * spanX * (22 * yawErr + 8.0 * av.y);
        if (Math.abs(fYaw) > 1e-2) {
          bridge.backend.addForceAtPoint(id, { x: fYaw, y: 0, z: 0 }, { x: p.x, y: p.y, z: p.z + 1 });
          bridge.backend.addForceAtPoint(id, { x: -fYaw, y: 0, z: 0 }, { x: p.x, y: p.y, z: p.z - 1 });
        }
      }
      if (dampHoriz && (Math.abs(lv.x) > 1e-3 || Math.abs(lv.z) > 1e-3)) {
        bridge.backend.addForceAtPoint(id, { x: -meta.massKg * 12 * lv.x, y: 0, z: -meta.massKg * 12 * lv.z }, p);
      }
    };

    if (!anyUpperBroken) {
      if (!anyLowerBroken && cogBalanced) applyLevelAndAntiTwist(beamId, bDims.l, bDims.w, 38, 10, true, true);
      else if (anyLowerBroken) applyLevelAndAntiTwist(beamId, bDims.l, bDims.w, 26, 9.5, false, true);
    }
    if (!anyUpperBroken && !anyLowerBroken && cogBalanced && !isStsDirectMode(state)) {
      applyLevelAndAntiTwist('cargo', L, W, 38, 10, true, true);
    }
  });

  // 3. Lower connection: flush Twistlock FixedJoint (2 mm solver margin, zero initial joint shock) OR 4 Cable Legs
  if (isStsDirectMode(state)) {
    if (state.stsTwistlocksLocked === false || phy?.freeFall) return true;
    const bTf = bridge.getTransform(beamId);
    const cTf = bridge.getTransform('cargo');
    const dy = Math.max(bHy + H * 0.5 + 0.002, bTf.position.y - cTf.position.y);
    bridge.createJoint({
      id: 'joint_sts_twistlock', type: 'fixed', bodyA: beamId, bodyB: 'cargo',
      anchorA: { x: 0, y: -dy * 0.5, z: 0 }, anchorB: { x: 0, y: dy * 0.5, z: 0 }
    });
    return true;
  }

  const lugs = Array.isArray(state?.lugs) && state.lugs.length >= 4 ? state.lugs : [
    { x: bHx, y: H * 0.5, z: bHz }, { x: -bHx, y: H * 0.5, z: bHz }, { x: -bHx, y: H * 0.5, z: -bHz }, { x: bHx, y: H * 0.5, z: -bHz }
  ];
  const padPoints = Array.isArray(state?.stsLiftingPointsLocal) && state.stsLiftingPointsLocal.length >= 4
    ? state.stsLiftingPointsLocal
    : computeStsLiftingPointsLocal({ mode: state?.stsIsoMode || (state?.stsTwinLift ? '2x20ft_cell' : (state?.stsSizeFt || 40)), hasTwinLift: true }, STS_ISO.APP_SEATING_OFFSET_Y);
  const fallbackL0 = Math.max(0.25, Number(state?.lowerSlingLength) || 2.0);
  lugs.slice(0, 4).forEach((lug, i) => {
    const sx = (lug.x ?? 1) >= 0 ? 1 : -1, sz = (lug.z ?? 1) >= 0 ? 1 : -1;
    const pad = padPoints.find((p) => p.xSide === sx && p.zSide === sz);
    const anchorA = pad ? { x: pad.x, y: pad.y, z: pad.z } : { x: sx * bHx, y: -bHy, z: sz * bHz };
    const anchorB = { x: lug.x, y: lug.y, z: lug.z };
    const pA = bridge.localToWorld(beamId, anchorA), pB = bridge.localToWorld('cargo', anchorB);
    const span = Math.max(0.25, Math.hypot(pB.x - pA.x, pB.y - pA.y, pB.z - pA.z));
    const simLeg = (phy?.cables || []).find((c) => c.role === 'leg' && c.index === i);
    const restLen = Math.max(0.25, Number(simLeg?.L0) > 0.2 ? Number(simLeg.L0) : (Number(state?.lowerSlingLength) > 0.2 ? fallbackL0 : span));
    coupler.registerCableLink({
      id: `leg_${i}`, bodyA: beamId, localAnchorA: anchorA, bodyB: 'cargo', localAnchorB: anchorB,
      restLengthM: restLen, jointMaxLength: Math.max(restLen, span + 0.002), material: state?.slingType || 'wire', mblN: mblBaseN
    });
  });
  return true;
}
