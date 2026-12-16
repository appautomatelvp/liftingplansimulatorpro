// @purpose: Bộ điều phối Seamless Hybrid Handover phân tách trạng thái normal_hoist (Kéo/Hạ chuẩn xác, warm-sync Rapier3D) và dynamic_event (bàn giao 1:1 < 1mm sang Rapier3D 6-DOF khi đứt cáp/quá tải/gãy chi tiết/rơi tự do)

function cloneVec(v, fallback = { x: 0, y: 0, z: 0 }) {
  return v ? { x: Number(v.x) || 0, y: Number(v.y) || 0, z: Number(v.z) || 0 } : { ...fallback };
}

function cloneQuat(q) {
  return q
    ? { x: Number(q.x) || 0, y: Number(q.y) || 0, z: Number(q.z) || 0, w: q.w !== undefined ? Number(q.w) : 1 }
    : { x: 0, y: 0, z: 0, w: 1 };
}

function computeCableAngleDeg(a, b) {
  const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z;
  const dist = Math.hypot(dx, dy, dz);
  if (dist < 1e-6) return 90;
  return (Math.asin(Math.max(0, Math.min(1, Math.abs(dy) / dist))) * 180) / Math.PI;
}

/**
 * Evaluates whether the live simulation has entered a real dynamic incident requiring full 6-DOF Rapier3D takeover.
 * Normal vertical hoisting/lowering stays in `normal_hoist` (zero tilt jitter, exact 42 deg cable angle, immutable L0).
 */
export function detectDynamicEvent({ state, phy, structuralDamageSummary = null } = {}) {
  // v7.0 Unreal AAA Continuous 6-DOF Sandbox Mode: run full Rapier3D N-body dynamics from frame 1
  if (state?.autonomousSandboxMode === true) {
    return { triggered: true, reason: 'autonomous_6dof_sandbox' };
  }

  const anyGearBroken = (state?.gear?.uppers || []).some((u) => Boolean(u?.broken))
    || (state?.gear?.legs || []).some((l) => Boolean(l?.broken));
  const anyCableBroken = (phy?.cables || []).some((c) => Boolean(c?.broken));
  if (anyGearBroken || anyCableBroken) {
    return { triggered: true, reason: 'cable_rupture' };
  }

  const anyOverloadRupture = (phy?.cables || []).some((c) => c && !c.broken && Number(c.mblT) > 0 && Number(c.tensionT) >= Number(c.mblT));
  if (anyOverloadRupture) {
    return { triggered: true, reason: 'overload_rupture' };
  }

  if (structuralDamageSummary?.hasDamage) {
    return { triggered: true, reason: 'structural_fracture' };
  }

  if (phy?.freeFall || phy?.beamFreeFall) {
    return { triggered: true, reason: 'free_fall' };
  }

  if (phy?.oogState?.strapsBroken) {
    return { triggered: true, reason: 'oog_lashing_failure' };
  }

  // Extreme asymmetric CoG on direct bridle once airborne -> hand over to Rapier3D 6-DOF for genuine plumb-line tilt!
  const isDirectBridle = !state?.beamType || state.beamType === 'none';
  const cogEccX = Math.abs(Number(state?.cogX) || 0) / Math.max(0.5, Number(state?.L) || 6);
  const cogEccZ = Math.abs(Number(state?.cogZ) || 0) / Math.max(0.5, Number(state?.W) || 2.4);
  if (isDirectBridle && (cogEccX > 0.18 || cogEccZ > 0.18) && (Number(phy?.groundClearance) || 0) > 0.1) {
    return { triggered: true, reason: 'asymmetric_cog' };
  }

  // Storm wind gust (>= 14 m/s) while cleanly airborne on cables -> hand over to Rapier3D 6-DOF (never mid-lift on rigid STS_Direct)
  const isStsDirect = state?.beamType === 'container_spreader' && (state?.stsAttachMode || 'direct') !== 'cable';
  const stormWind = Math.max(Number(state?.windSpeed) || 0, Number(state?.wind?.speedMps) || 0, Number(phy?.liveWindMs) || 0);
  if (!isStsDirect && stormWind >= 14.0 && (Number(phy?.groundClearance) || 0) > 1.2) {
    return { triggered: true, reason: 'storm_wind_gust' };
  }

  // Cylindrical cargo resting unrestrained on a sloped ramp (>= 1.5 deg) -> hand over to Rapier3D for real downhill roll!
  const isCylinder = /pipe|coil|cylind|tank|vessel|drum|reel|spool|tube|log/i.test(String(state?.cargoType || ''));
  const allLegsSlack = Array.isArray(phy?.legSlacks) && phy.legSlacks.length > 0 && phy.legSlacks.every(Boolean);
  if (isCylinder && Math.abs(Number(state?.groundSlopeDeg) || 0) >= 1.5 && allLegsSlack && !state?.poseLock) {
    return { triggered: true, reason: 'cylindrical_slope_roll' };
  }

  // v5.1 Real Multibody Transport Physics: when trailer twistlocks are locked and crane pulls up,
  // hand over seamlessly to 6-DOF Rapier3D (lifts trailer + bends kingpin + lifts tractor rear axles!)
  // v8.7.1: an UNLOCKED empty STS Direct spreader rising off a container cannot pull the container or trailer.
  if (state?.transportMode && state.transportMode !== 'none' && typeof window !== 'undefined') {
    const emptyUnlockedSts = isStsDirect && state?.stsTwistlocksLocked === false;
    const tw = emptyUnlockedSts ? null : window.__SAFELIFT_TWISTLOCK_INTERLOCK__?.checkLiftAllowed?.({ state, phy });
    const H = Number(state?.H) || 2.591;
    const ohfExtra = (state?.stsAttachMode === 'ohf' || state?.stsOhfEnabled || state?.ohfEnabled) ? 2.438 : 0;
    const seatedHookY = ((Number(phy?.cargoPos?.y) || (H * 0.5)) + H * 0.5) + 0.56 + ohfExtra;
    const risingUp = (phy?.hoistSpeed || 0) > 0.02 || (phy?.hookVel && phy.hookVel.y > 0.04)
      || (phy?.hookTarget && phy?.hookPos && phy.hookTarget.y > phy.hookPos.y + 0.06);
    const stsCommandingLift = !isStsDirect || ((Number(phy?.hookTarget?.y) || 0) > seatedHookY + 0.12);
    const legs = (phy?.cables || []).filter((c) => c && !c.broken && c.role === 'leg');
    const hasTautLeg = legs.length === 0 || legs.some((c) => !c.slack || (Number(c.tensionT) || 0) > 0.25);
    const pullingUp = isStsDirect
      ? (stsCommandingLift && (risingUp || Boolean(phy?._trialLiftActive)))
      : ((risingUp || Boolean(phy?.autoHoistActive) || Boolean(phy?._trialLiftActive)) && (hasTautLeg || (Number(phy?.groundClearance) || 0) > 0.02 || Boolean(phy?._trialLiftActive)));
    if (tw && !tw.allowed && pullingUp) {
      return { triggered: true, reason: 'twistlock_locked_lift' };
    }
  }

  return { triggered: false, reason: null };
}

/**
 * Captures a read-only 1:1 pose & cable-length snapshot from the live simulator without mutating any state.
 */
export function captureExactPoseSnapshot({ state, phy, attachWorld = null } = {}) {
  const b0 = Array.isArray(phy?.beams) && phy.beams[0] ? phy.beams[0] : null;
  const cables = [];
  if (Array.isArray(phy?.cables) && typeof attachWorld === 'function') {
    phy.cables.forEach((c, idx) => {
      if (!c?.a || !c?.b) return;
      const wA = attachWorld(c.a);
      const wB = attachWorld(c.b);
      if (!wA || !wB) return;
      cables.push({
        id: `${c.role}_${c.index != null ? c.index : idx}`,
        role: c.role,
        index: c.index != null ? c.index : idx,
        L0: Number(c.L0) || Math.hypot(wB.x - wA.x, wB.y - wA.y, wB.z - wA.z),
        worldA: cloneVec(wA),
        worldB: cloneVec(wB),
        angleDeg: computeCableAngleDeg(wA, wB)
      });
    });
  }
  return {
    hookPos: cloneVec(phy?.hookPos),
    beamPos: b0?.x ? cloneVec(b0.x) : null,
    beamQuat: b0?.q ? cloneQuat(b0.q) : null,
    cargoPos: cloneVec(phy?.cargoPos),
    cargoQuat: cloneQuat(phy?.cargoQuat),
    cargoVel: cloneVec(phy?.cargoVel),
    beamType: state?.beamType || 'none',
    cables
  };
}

/**
 * Verifies < 1mm position continuity and < 0.5 deg cable-angle continuity at handover into Rapier3D.
 */
export function verifyHandoverContinuity(snapshot, bridge, coupler = null) {
  let maxPosErrM = 0;
  const checkPos = (bodyId, expected) => {
    if (!expected || !bridge?.bodyIds?.has(bodyId)) return;
    const tf = bridge.getTransform(bodyId);
    const err = Math.hypot(tf.position.x - expected.x, tf.position.y - expected.y, tf.position.z - expected.z);
    if (err > maxPosErrM) maxPosErrM = err;
  };
  checkPos('hook_block', snapshot.hookPos);
  checkPos('spreader_beam', snapshot.beamPos);
  checkPos('cargo', snapshot.cargoPos);

  let maxAngleErrDeg = 0;
  let maxL0ErrM = 0;
  if (coupler && Array.isArray(snapshot.cables)) {
    for (const c of snapshot.cables) {
      const link = coupler.links?.get(c.id);
      if (!link) continue;
      const l0Err = Math.abs(link.restLengthM - c.L0);
      if (l0Err > maxL0ErrM) maxL0ErrM = l0Err;
      const wA = bridge.localToWorld(link.bodyA, link.localAnchorA);
      const wB = bridge.localToWorld(link.bodyB, link.localAnchorB);
      const angErr = Math.abs(computeCableAngleDeg(wA, wB) - c.angleDeg);
      if (angErr > maxAngleErrDeg) maxAngleErrDeg = angErr;
    }
  }
  return { maxPosErrM, maxAngleErrDeg, maxL0ErrM };
}
