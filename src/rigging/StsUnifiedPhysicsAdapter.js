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
 */
export function adjustStsNonPenetratingPose({ beamSpec, cargoPos, cargoH, L, W }) {
  if (!beamSpec) return beamSpec;
  const safeL = Math.max(4.0, beamSpec.L || L || 12.192);
  const safeW = Math.max(2.2, beamSpec.W || W || 2.438);
  const safeH = Math.max(0.42, beamSpec.H || 0.44);
  const cargoTopY = (cargoPos?.y || 1.3) + (cargoH || 2.591) * 0.5;
  const minCenterY = cargoTopY + safeH * 0.5 + 0.008;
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

  // 1. Upper suspension: 4 PARALLEL VERTICAL RopeJoints from 4 trolley corners -> 4 spreader corners
  const trolleyCorners = [
    [bHx * 0.58, bHz * 0.68],
    [-bHx * 0.58, bHz * 0.68],
    [-bHx * 0.58, -bHz * 0.68],
    [bHx * 0.58, -bHz * 0.68]
  ];
  trolleyCorners.forEach(([cx, cz], i) => {
    const anchorA = { x: cx, y: 0, z: cz };
    const anchorB = { x: cx, y: bHy, z: cz };
    const pA = bridge.localToWorld('hook_block', anchorA);
    const pB = bridge.localToWorld(beamId, anchorB);
    const span = Math.max(0.18, Math.hypot(pB.x - pA.x, pB.y - pA.y, pB.z - pA.z));
    coupler.registerCableLink({
      id: `upper_${i}`,
      bodyA: 'hook_block',
      localAnchorA: anchorA,
      bodyB: beamId,
      localAnchorB: anchorB,
      restLengthM: span,
      jointMaxLength: span + 0.002,
      material: 'wire',
      mblN: mblBaseN * 3
    });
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
