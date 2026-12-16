// @purpose: Bộ ổn định cơ học & tái định vị đa vật thể sạch 100% cho Cinema Demo nhánh Cáp mềm + Dầm ngáng + Flat Rack OOG (định cỡ WLL/MBL đủ tải động, mở 4/4 gù trước nâng, mượt CoG <=0.28 m/s & nhảy Hồi Act 1..8 không văng)
import { healAllBrokenCablesAndResetFlags } from '../../../sim/session/modules/FullResetHealHelper.js';
import { computeSharpEdgeDerating } from '../../../core/MaterialFrictionMatrix.js';
import {
  clampDemoHookCeilingY, computeDemoSafeGearRatings, stepSmoothCogOffset
} from '../../../core/demo/FlexibleDemoMotionGuard.js';

function zeroMultiBodyVelocities(phy, resetBeamQuat = false) {
  if (!phy) return;
  phy.autoHoistActive = false; phy.hoistSpeed = 0; phy._trialLiftActive = false; phy._setDownActive = false;
  phy.cargoVel?.set?.(0, 0, 0); phy.cargoOmega?.set?.(0, 0, 0); phy.hookVel?.set?.(0, 0, 0);
  if (phy.hoist) { phy.hoist.vel?.set?.(0, 0, 0); phy.hoist.off?.set?.(0, 0, 0); phy.hoist.offLP?.set?.(0, 0, 0); }
  (phy.beams || []).forEach((b) => { b?.v?.set?.(0, 0, 0); b?.w?.set?.(0, 0, 0); if (resetBeamQuat) b?.q?.set?.(0, 0, 0, 1); });
}

function resetDemoOogAndHoldFlags(phy, win) {
  if (!phy) return;
  if (Array.isArray(phy.breakHold)) phy.breakHold.fill(0);
  if (Array.isArray(phy.upperBreakHold)) phy.upperBreakHold.fill(0);
  if (Array.isArray(phy.hangerBreakHold)) phy.hangerBreakHold.fill(0);
  phy.damagePct = 0; phy.shock = 1; phy.shockFrames = 0; phy.effectiveCargoWeightT = null;
  if (phy.oogState) {
    phy.oogState.status = 'secured'; phy.oogState.strapsBroken = false; phy.oogState.strapStress = 0;
    phy.oogState.localPos?.set?.(0, 0, 0); phy.oogState.localVel?.set?.(0, 0, 0);
    phy.oogState.worldVel?.set?.(0, 0, 0); phy.oogState.worldOmega?.set?.(0, 0, 0);
    if (phy.oogState.lashing) phy.oogState.lashing.isIntact = true;
  }
  const scene = win?.sceneRenderer?.scene;
  const oogGrp = scene?.getObjectByName?.('flatRackOogCargo');
  if (oogGrp) { oogGrp.position.set(0, 0, 0); oogGrp.quaternion.set(0, 0, 0, 1); oogGrp.visible = true; }
  const lashGrp = scene?.getObjectByName?.('flatRackLashingStraps');
  if (lashGrp) lashGrp.visible = true;
  const brkGrp = scene?.getObjectByName?.('flatRackBrokenStraps');
  if (brkGrp) brkGrp.visible = false;
}

/** Captures pre-Demo gear ratings & bumps upper/leg/hanger SWL + MBL for full Tare + OOG + Beam + DAF + CoG load. */
export function snapshotAndSizeDemoGear({ state, phy, captureBackup = true } = {}) {
  if (!state?.gear) return null;
  const snapArr = (arr) => (arr || []).map((r) => (r ? { swlT: r.swlT, mblT: r.mblT, sf: r.sf, lengthM: r.lengthM, userSet: r.userSet } : null));
  const backup = captureBackup ? {
    uppers: snapArr(state.gear.uppers), legs: snapArr(state.gear.legs), hangers: snapArr(state.gear.hangers),
    wllPerLeg: state.wllPerLeg, cables: (phy?.cables || []).map((c) => (c ? { swlT: c.swlT, mblT: c.mblT } : null))
  } : null;

  const tareT = Number(state.tareT) || 0;
  const cargoWeightT = Math.max(4, Number(phy?.massBreakdown?.cargoMassT) || Number(state.weight) || 24);
  const oogMassT = state.oogHasCargo !== false && tareT > 0 ? Math.max(0, cargoWeightT - tareT) : 0;
  const beamMassT = Math.max(Number(phy?.massBreakdown?.beamMassT) || 0, Number(state.beamMassT) || 1.8);
  const hitchMode = String(state.hitchMode || 'direct').toLowerCase();
  const hitchFactor = hitchMode === 'choker' ? 0.75 : 1.0;
  const edgeEta = computeSharpEdgeDerating({
    bendRatioDd: state.sharpEdgeDd ?? (hitchMode !== 'direct' ? 2.0 : 6.0),
    cornerProtector: state.cornerProtectors !== false,
    slingType: state.slingType || 'wire'
  }).eta;

  const ratings = computeDemoSafeGearRatings({
    cargoWeightT, tareT, oogMassT, beamMassT,
    beamType: state.beamType || 'spreader', slingType: state.slingType || 'wire',
    nLegs: (state.gear.legs || []).length || 4, hitchFactor, edgeEta
  });
  const bumpRecs = (arr, minSwl) => (arr || []).forEach((r) => {
    if (!r) return;
    const sf = Math.max(Number(r.sf) || ratings.sf, ratings.sf);
    if ((Number(r.swlT) || 0) < minSwl) r.swlT = minSwl;
    r.sf = sf; r.mblT = Math.max(Number(r.mblT) || 0, r.swlT * sf);
  });
  bumpRecs(state.gear.uppers, ratings.minUpperSwlT);
  bumpRecs(state.gear.legs, ratings.minLegSwlT);
  bumpRecs(state.gear.hangers, ratings.minHangerSwlT);
  state.wllPerLeg = Math.max(Number(state.wllPerLeg) || 14, ratings.minLegSwlT);

  (phy?.cables || []).forEach((c) => {
    if (!c) return;
    const minSwl = c.role === 'upper' ? ratings.minUpperSwlT : (c.role === 'hanger' ? ratings.minHangerSwlT : ratings.minLegSwlT);
    if ((Number(c.swlT) || 0) < minSwl) c.swlT = minSwl;
    c.mblT = Math.max(Number(c.mblT) || 0, c.swlT * ratings.sf);
    c._isFlashing = false; c._hasFlashedForAngle = false; c._angleDanger = false; c._alarmZone = 1;
  });
  if (Array.isArray(phy?.breakHold)) phy.breakHold.fill(0);
  if (Array.isArray(phy?.upperBreakHold)) phy.upperBreakHold.fill(0);
  if (Array.isArray(phy?.hangerBreakHold)) phy.hangerBreakHold.fill(0);
  return backup;
}

export function restoreDemoGearSnapshot({ state, phy, gearBackup } = {}) {
  if (!gearBackup || !state?.gear) return;
  const rest = (arr, bk) => (bk || []).forEach((v, i) => {
    if (v && arr?.[i]) { arr[i].swlT = v.swlT; arr[i].mblT = v.mblT; if (v.sf) arr[i].sf = v.sf; arr[i].lengthM = v.lengthM; arr[i].userSet = v.userSet; }
  });
  rest(state.gear.uppers, gearBackup.uppers); rest(state.gear.legs, gearBackup.legs); rest(state.gear.hangers, gearBackup.hangers);
  if (gearBackup.wllPerLeg !== undefined) state.wllPerLeg = gearBackup.wllPerLeg;
  (phy?.cables || []).forEach((c, i) => {
    const bc = gearBackup.cables?.[i];
    if (c && bc) { c.swlT = bc.swlT; if (bc.mblT !== undefined) c.mblT = bc.mblT; }
  });
}

/** Immediately unlocks all 4/4 corners on requested trailer rigs so upward hoist NEVER pulls against an UNLOCKING cone. */
export function unlockTrailerRigsImmediate({ state, phy, win, rigIds = ['A', 'B'] } = {}) {
  const ctrl = win?.__SAFELIFT_TWISTLOCK_INTERLOCK__;
  const cur = ctrl?.getState?.();
  for (const rid of rigIds) {
    if (!rid) continue;
    ctrl?.toggleRigLock?.(rid, false, { trailerMinY: 0 });
    const r = cur?.rigs?.[rid];
    if (!r) continue;
    r.status = 'UNLOCKED'; r.angleRad = 0; r.targetAngleRad = 0; r.progress = 1;
    for (const c of Object.values(r.locks || {})) { c.status = 'UNLOCKED'; c.angleRad = 0; c.targetAngleRad = 0; c.progress = 1; }
  }
  if (phy) phy._twistlockPinned = false;
  if (state) state._trailerTwistlocksLockedActive = false;
}

/** Smooth CoG interpolator (<= 0.28 m/s) eliminating 1-frame CoG steps in Act 4 Eccentric CoG Tilt. */
export function createSmoothDemoCogRamp({ getState } = {}) {
  let targetCogX = null;
  return {
    start(nextCogX) { targetCogX = Number.isFinite(Number(nextCogX)) ? Number(nextCogX) : 0; return true; },
    cancel() { targetCogX = null; },
    isActive: () => targetCogX !== null,
    step(dt = 1 / 60) {
      if (targetCogX === null) return false;
      const st = getState?.();
      if (!st) { targetCogX = null; return false; }
      const out = stepSmoothCogOffset({ currentCogX: st.cogX || 0, targetCogX, dt });
      st.cogX = out.cogX;
      if (out.done) targetCogX = null;
      return true;
    }
  };
}

/** In-place zero-teleport multi-body settle & taut re-seed when scrubbing to ANY Act 1..8 on `#demo-cinema-hud`. */
export function settleRigForDemoChapterJump({ chapterIndex = 0, state, phy, win, isDirectSts = false, computeTautHookY = null } = {}) {
  if (!state || !phy) return false;
  const hadBroken = (phy.cables || []).some((c) => Boolean(c?.broken))
    || (state.gear?.legs || []).some((l) => Boolean(l?.broken))
    || (state.gear?.uppers || []).some((u) => Boolean(u?.broken))
    || Boolean(phy.oogState?.strapsBroken);

  if (hadBroken || win?.SafeLiftUnifiedPhysics?.isControlling?.()) {
    healAllBrokenCablesAndResetFlags({ state, phy, preservePositions: true });
    win?.SafeLiftDestructionFx?.reset?.();
    win?.SafeLiftStructuralDamage?.reset?.();
    win?.SafeLiftUnifiedPhysics?.reset?.();
  }
  resetDemoOogAndHoldFlags(phy, win);
  if (!isDirectSts) snapshotAndSizeDemoGear({ state, phy, captureBackup: false });
  zeroMultiBodyVelocities(phy, hadBroken);

  const H = Number(state.H) || 2.591, L = Number(state.L) || 6.058, W = Number(state.W) || 2.438;
  const hasTransport = Boolean(state.transportMode && state.transportMode !== 'none');
  if (hasTransport && chapterIndex >= 1 && chapterIndex <= 5) {
    unlockTrailerRigsImmediate({ state, phy, win, rigIds: ['A', 'B'] });
  }
  if (chapterIndex !== 3) {
    if (hadBroken) state.cogX = 0;
    else if (Math.abs(Number(state.cogX) || 0) > 0.005) phy._demoPendingSmoothCogZero = true;
  }

  if (isDirectSts) {
    if (chapterIndex === 1) {
      state.stsTwistlocksLocked = false;
      const seatedY = Number(state.transportSupportY) + H * 0.5;
      if (phy.cargoPos && hasTransport && Number.isFinite(state.transportSupportY) && Math.abs(phy.cargoPos.y - seatedY) <= 0.30) {
        phy.cargoPos.y = seatedY; phy.groundClearance = 0;
      }
    } else if (chapterIndex >= 2) {
      state.stsTwistlocksLocked = true; state.stsFlippersDown = false;
    }
    return true;
  }

  if (chapterIndex >= 2 && chapterIndex <= 5) state.poseLock = false;
  if (!hadBroken) {
    if (phy.hookPos && phy.hookTarget) {
      const safeHy = clampDemoHookCeilingY(phy.hookPos.y);
      phy.hookPos.y = safeHy;
      phy.hookTarget.x = phy.hookPos.x; phy.hookTarget.y = safeHy; phy.hookTarget.z = phy.hookPos.z;
      if (phy.hoist?.kin) { phy.hoist.kin.x = phy.hookPos.x; phy.hoist.kin.y = safeHy - (phy.hoist.off?.y || 0); phy.hoist.kin.z = phy.hookPos.z; }
    }
    win?.relieveCableOverstretch?.({ rising: false, margin: 0.012, persistToState: false });
    return true;
  }

  // Post-cut recovery jump only: level cargo & beams together in-place (0.000m cargo jump) and re-seed taut elevation
  phy.cargoQuat?.set?.(0, 0, 0, 1);
  const cx = Number(phy.cargoPos?.x) || 0, cz = Number(phy.cargoPos?.z) || 0;
  const rawTautY = typeof computeTautHookY === 'function' ? computeTautHookY({ state, phy }) : ((Number(phy.cargoPos?.y) || H * 0.5) + H * 0.5 + 4.0);
  const finalHookY = clampDemoHookCeilingY(chapterIndex <= 1 ? Math.max(H + 1.2, rawTautY - 0.12) : rawTautY);

  if (phy.hookPos) { phy.hookPos.x = cx; phy.hookPos.y = finalHookY; phy.hookPos.z = cz; }
  if (phy.hookTarget) { phy.hookTarget.x = cx; phy.hookTarget.y = finalHookY; phy.hookTarget.z = cz; }
  if (phy.hoist?.kin) { phy.hoist.kin.x = cx; phy.hoist.kin.y = finalHookY - (phy.hoist.off?.y || 0); phy.hoist.kin.z = cz; }

  if (Array.isArray(phy.beams) && phy.beams.length && phy.cargoPos) {
    const uppers = (phy.cables || []).filter((c) => c && !c.broken && c.role === 'upper');
    const horizU = (state.beamType === 'frame' || state.beamType === 'basket' || state.beamType === 'container_spreader')
      ? Math.hypot(L * 0.39, W * 0.39) : Math.max(0.35, L * 0.39);
    let upperDrop = 1.6;
    if (uppers.length) {
      upperDrop = 0;
      for (const u of uppers) {
        const l0 = Number(u.L0) || 3.5, hE = Math.min(l0 * 0.95, horizU);
        upperDrop = Math.max(upperDrop, Math.sqrt(Math.max(0.04, l0 * l0 - hE * hE)));
      }
    }
    const spreaderCenterY = Math.max(phy.cargoPos.y + H * 0.5 + 0.48, (finalHookY - 0.56) - upperDrop - 0.22);
    phy.beams.forEach((b) => {
      if (!b?.x) return;
      b.x.x = cx + (b.origin?.x || 0); b.x.y = spreaderCenterY + (b.origin?.y || 0); b.x.z = cz + (b.origin?.z || 0);
      b.isRestingOnCargo = false;
    });
    win?.relieveCableOverstretch?.({ rising: false, margin: 0.012, persistToState: false });
  }
  return true;
}
