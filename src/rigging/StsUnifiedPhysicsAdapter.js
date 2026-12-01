// @purpose: Bộ thích ứng vật lý Rapier3D chuẩn cho STS Container Spreader (4 dây treo song song thẳng đứng từ 4 góc Trolley, khóa Twistlock FixedJoint không chồng lấn ở chế độ Gắp trực tiếp, chống lật 90° & chống văng mất tích)

/**
 * Recognizes STS Container Spreader across both internal ('container_spreader') and alias ('sts_spreader') names.
 */
export function isStsSpreaderBeam(state) {
  const t = state?.beamType;
  return t === 'container_spreader' || t === 'sts_spreader';
}

/**
 * Returns true when STS Container Spreader is operating in Direct Twistlock mode ("Gắp trực tiếp").
 */
export function isStsDirectMode(state) {
  return isStsSpreaderBeam(state) && (state?.stsAttachMode || 'direct') !== 'cable';
}

/**
 * Ensures the STS Spreader rigid body sits flush on top of the container roof without overlapping colliders.
 * Matches visual endBeamBottomY = -0.34 m (total solid height >= 0.68 m) so bottom stops at exact cargoRoofY.
 */
export function adjustStsNonPenetratingPose({ beamSpec, cargoPos, cargoH, L, W }) {
  if (!beamSpec) return beamSpec;
  const safeL = Math.max(4.0, beamSpec.L || L || 12.192);
  const safeW = Math.max(2.2, beamSpec.W || W || 2.438);
  const safeH = Math.max(0.68, beamSpec.H || 0.68);
  const cargoTopY = (cargoPos?.y || 1.3) + (cargoH || 2.591) * 0.5;
  const minCenterY = cargoTopY + safeH * 0.5 + 0.004;
  const curPos = beamSpec.pos || { x: cargoPos?.x || 0, y: minCenterY, z: cargoPos?.z || 0 };
  return {
    ...beamSpec,
    L: safeL,
    W: safeW,
    H: safeH,
    pos: { x: curPos.x, y: Math.max(curPos.y, minCenterY), z: curPos.z }
  };
}

/**
 * Hard roof-containment guard for STS Spreader in BOTH normal_hoist and dynamic_event (direct & cable):
 * guarantees spreaderBottomY >= cargoRoofY (0.000 m clipping even when operator keeps lowering past ground).
 */
export function enforceStsRoofContainment({ state, phy, cargoRoofY = null, stsHalfH = 0.34 } = {}) {
  if (!isStsSpreaderBeam(state) || !phy) return false;
  const b = Array.isArray(phy.beams) && phy.beams[0] ? phy.beams[0] : null;
  if (!b || !b.x) return false;

  const cargoH = Math.max(0.5, Number(state.H) || 2.591);
  const baseRoofY = (phy.cargoPos ? phy.cargoPos.y : cargoH * 0.5) + cargoH * 0.5;
  const oogExtra = (state.cargoType === 'flatrack' && state.oogHasCargo !== false) ? Math.max(0, Number(state.oogOh) || 0) : 0;
  const roofY = Number.isFinite(cargoRoofY) ? Math.max(baseRoofY + oogExtra, cargoRoofY) : (baseRoofY + oogExtra);
  const halfH = Math.max(0.34, Number(stsHalfH) || 0.34);
  const minCenterY = roofY + halfH;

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

/**
 * Eliminates spurious 2.4-2.6 deg roll/pitch wobble during straight vertical STS hoisting/lowering
 * (both direct & cable modes) when no cable is broken and CoG is balanced (|cogX|, |cogZ| < 0.05 m).
 */
export function stabilizeStsVerticalHoist({ state, phy } = {}) {
  if (!isStsSpreaderBeam(state) || !phy) return false;
  const anyBroken = (phy.cables || []).some((c) => Boolean(c?.broken))
    || (state.gear?.legs || []).some((l) => Boolean(l?.broken))
    || (state.gear?.uppers || []).some((u) => Boolean(u?.broken));
  if (anyBroken) return false;
  if (Math.abs(Number(state.cogX) || 0) >= 0.05 || Math.abs(Number(state.cogZ) || 0) >= 0.05) return false;

  const q = phy.cargoQuat;
  const sinY = q ? 2 * (q.w * q.y + q.x * q.z) : 0;
  const cosY = q ? 1 - 2 * (q.y * q.y + q.z * q.z) : 1;
  const yaw = Math.atan2(sinY, cosY);
  const qy = Math.sin(yaw * 0.5), qw = Math.cos(yaw * 0.5);

  if (phy.cargoQuat?.set) phy.cargoQuat.set(0, qy, 0, qw);
  if (phy.cargoOmega) { phy.cargoOmega.x = 0; phy.cargoOmega.z = 0; }
  const b = Array.isArray(phy.beams) && phy.beams[0] ? phy.beams[0] : null;
  if (b) {
    if (b.q?.set) b.q.set(0, qy, 0, qw);
    if (b.w) { b.w.x = 0; b.w.z = 0; }
    if (b.group?.quaternion?.set) b.group.quaternion.set(0, qy, 0, qw);
  }
  return true;
}

/**
 * Registers 4 parallel vertical Trolley-to-Spreader RopeJoints (eliminating single-point 90 deg tipping)
 * plus a rigid non-penetrating Twistlock FixedJoint in Direct mode (or 4 lower corner legs in Cable mode).
 */
export function registerStsLinksAndTwistlocks({ bridge, coupler, state, phy, L = 12.192, W = 2.438, H = 2.591 }) {
  const beamId = bridge.bodyIds.has('spreader_beam') ? 'spreader_beam' : (bridge.beamBodyIds?.[0] || null);
  if (!beamId || !bridge.bodyIds.has('hook_block') || !bridge.bodyIds.has('cargo')) return false;

  const bMeta = bridge.bodyMeta.get(beamId);
  const bDims = bMeta?.dims || { l: L, h: 0.44, w: W };
  const bHx = Math.max(1.2, bDims.l * 0.44);
  const bHy = Math.max(0.20, bDims.h * 0.5);
  const bHz = Math.max(0.75, bDims.w * 0.42);
  const mblBaseN = Math.max(250000, (state?.wllPerLeg || 25) * 5 * 9810);

  // Prevent kinematic trolley/headblock from ever driving below the grounded container roof & dragging spreader downward
  const minRoofHoistY = (bridge.floorY || 0) + H + bHy * 2 + 0.12;
  bridge.setMinHoistY?.(minRoofHoistY);

  // 1. Upper suspension: 4 PARALLEL VERTICAL RopeJoints from 4 trolley corners -> 4 spreader corners
  const upperHost = bridge.bodyIds.has('hoist_anchor') ? 'hoist_anchor' : 'hook_block';
  const trolleyCorners = [
    [bHx * 0.58, bHz * 0.68],
    [-bHx * 0.58, bHz * 0.68],
    [-bHx * 0.58, -bHz * 0.68],
    [bHx * 0.58, -bHz * 0.68]
  ];
  trolleyCorners.forEach(([cx, cz], i) => {
    const anchorA = { x: cx, y: 0, z: cz };
    const anchorB = { x: cx, y: bHy, z: cz };
    const pA = bridge.localToWorld(upperHost, anchorA);
    const pB = bridge.localToWorld(beamId, anchorB);
    const span = Math.max(0.18, Math.hypot(pB.x - pA.x, pB.y - pA.y, pB.z - pA.z));
    coupler.registerCableLink({
      id: `upper_${i}`,
      bodyA: upperHost,
      localAnchorA: anchorA,
      bodyB: beamId,
      localAnchorB: anchorB,
      restLengthM: span,
      jointMaxLength: span + 0.002,
      material: 'wire',
      mblN: mblBaseN * 3
    });
  });

  // Active 4-corner STS Anti-Sway Leveling & zero-clipping roof support (auto-disengages on cable cut or eccentric CoG)
  bridge.addSubstepListener(() => {
    const anyBroken = coupler.getAllLinks().some((l) => l.broken);
    if (anyBroken || Math.abs(Number(state?.cogX) || 0) >= 0.05 || Math.abs(Number(state?.cogZ) || 0) >= 0.05) return;
    const applyLevelCouple = (id, spanX, spanZ) => {
      const meta = bridge.bodyMeta.get(id);
      if (!meta || !meta.massKg) return;
      const tf = bridge.getTransform(id), q = tf.quaternion, av = tf.angvel, p = tf.position;
      const upX = 2 * (q.x * q.y - q.w * q.z), upZ = 2 * (q.y * q.z + q.w * q.x);
      const fyX = meta.massKg * spanX * (38 * upX - 10 * av.z);
      const fyZ = meta.massKg * spanZ * (38 * upZ + 10 * av.x);
      if (Math.abs(fyX) > 1e-2) {
        bridge.backend.addForceAtPoint(id, { x: 0, y: fyX, z: 0 }, { x: p.x + 1, y: p.y, z: p.z });
        bridge.backend.addForceAtPoint(id, { x: 0, y: -fyX, z: 0 }, { x: p.x - 1, y: p.y, z: p.z });
      }
      if (Math.abs(fyZ) > 1e-2) {
        bridge.backend.addForceAtPoint(id, { x: 0, y: fyZ, z: 0 }, { x: p.x, y: p.y, z: p.z + 1 });
        bridge.backend.addForceAtPoint(id, { x: 0, y: -fyZ, z: 0 }, { x: p.x, y: p.y, z: p.z - 1 });
      }
    };
    applyLevelCouple(beamId, bDims.l, bDims.w);
    if (!isStsDirectMode(state)) applyLevelCouple('cargo', L, W);
  });

  // 2. Lower connection: Direct Twistlock FixedJoint OR 4 vertical corner RopeJoints (Cable mode)
  if (isStsDirectMode(state)) {
    const bTf = bridge.getTransform(beamId);
    const cTf = bridge.getTransform('cargo');
    const dy = Math.max(bHy + H * 0.5 + 0.004, bTf.position.y - cTf.position.y);
    bridge.createJoint({
      id: 'joint_sts_twistlock',
      type: 'fixed',
      bodyA: beamId,
      bodyB: 'cargo',
      anchorA: { x: 0, y: -dy * 0.5, z: 0 },
      anchorB: { x: 0, y: dy * 0.5, z: 0 }
    });
    return true;
  }

  const lugs = Array.isArray(state?.lugs) && state.lugs.length >= 4 ? state.lugs : [
    { x: bHx, y: H * 0.5, z: bHz }, { x: -bHx, y: H * 0.5, z: bHz },
    { x: -bHx, y: H * 0.5, z: -bHz }, { x: bHx, y: H * 0.5, z: -bHz }
  ];
  lugs.slice(0, 4).forEach((lug, i) => {
    const anchorA = { x: Math.sign(lug.x || 1) * bHx, y: -bHy, z: Math.sign(lug.z || 1) * bHz };
    const anchorB = { x: lug.x, y: lug.y, z: lug.z };
    const pA = bridge.localToWorld(beamId, anchorA);
    const pB = bridge.localToWorld('cargo', anchorB);
    const span = Math.max(0.25, Math.hypot(pB.x - pA.x, pB.y - pA.y, pB.z - pA.z));
    const simLeg = (phy?.cables || []).find((c) => c.role === 'leg' && c.index === i);
    const restLen = Math.max(0.25, Number(simLeg?.L0) > 0.2 ? Number(simLeg.L0) : span);
    coupler.registerCableLink({
      id: `leg_${i}`,
      bodyA: beamId,
      localAnchorA: anchorA,
      bodyB: 'cargo',
      localAnchorB: anchorB,
      restLengthM: restLen,
      jointMaxLength: Math.max(restLen, span + 0.002),
      material: state?.slingType || 'wire',
      mblN: mblBaseN
    });
  });
  return true;
}
