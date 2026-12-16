// @purpose: Bộ chạy Máy trạng thái STS Direct/OHF có Guard + Load-Centric Datum Driver chống teleport (chỉ điều khiển hookTarget, 0 ghi b0.x, 0 đổi mode cable)
import { resolveLoadCentricDatumOffsetM, computeHookTargetFromLoadRef, createKinematicRateLimiter, sampleStsPortalTransferProfile } from '../../../core/demo/LoadCentricDatumDriver.js';
import { createStsDemoStateMachine, evaluateStsTransitionGuard } from '../../../core/demo/StsDemoStateMachine.js';
import { sampleStsSpreaderDockSequence, sampleStsSpreaderReleaseSequence } from '../../../core/DemoCraneMotionProfile.js';
import { resolveLiftDatumMode } from '../../../core/UnifiedLiftDatumSolver.js';
import { isStsDirectRig } from '../../../rigging/StsTransformAuthority.js';

export function isRigTwistlockStatus(win, rigId, wantStatus) {
  if (!rigId) return true;
  const rig = win?.__SAFELIFT_TWISTLOCK_INTERLOCK__?.getState?.()?.rigs?.[rigId];
  return !rig || rig.status === wantStatus;
}

export function createStsDemoStateRunner({ getState, getPhy, getWin, applyStsRigPose, playMetalTap } = {}) {
  const fsm = createStsDemoStateMachine();
  const limiter = createKinematicRateLimiter({ maxSpeedMps: 2.2, maxAccelMps2: 2.0, maxJerkMps3: 12.0 });
  let job = null;
  let activePhase = 'idle';
  let camPresetOverride = null;
  let measuredSeatedDatumM = null;

  const cancel = () => {
    job = null; activePhase = 'idle'; camPresetOverride = null;
    const phy = getPhy?.();
    if (phy) { phy._demoMotionPhase = 'idle'; phy._demoCameraPresetOverride = null; phy.autoHoistActive = false; phy.hoistSpeed = 0; }
  };

  const syncLimiterFromHook = (phy) => {
    if (!phy?.hookPos) return;
    limiter.reset({ x: phy.hookPos.x, y: phy.hookPos.y, z: phy.hookPos.z });
  };

  const applyHookTargetSmooth = (phy, targetHook, dt) => {
    const stepped = limiter.stepToward(targetHook, dt);
    const prevY = Number(phy.hookPos.y) || stepped.pos.y;
    phy.hookTarget.x = stepped.pos.x; phy.hookTarget.y = stepped.pos.y; phy.hookTarget.z = stepped.pos.z;
    if (phy.hookVel?.set) phy.hookVel.set(stepped.vel.x, stepped.vel.y, stepped.vel.z);
    phy.hoistSpeed = 0;
    phy.autoHoistActive = (stepped.vel.y > 0.03) || (targetHook.y > prevY + 0.06);
    if (!phy.hoist?.kin) { phy.hookPos.x = stepped.pos.x; phy.hookPos.y = stepped.pos.y; phy.hookPos.z = stepped.pos.z; }
    return stepped;
  };

  const startDock = ({ durSec = 5.4, misalignX = 0.08, misalignZ = -0.05 } = {}) => {
    const st = getState?.(), phy = getPhy?.();
    if (!phy?.hookTarget || !phy?.hookPos || !isStsDirectRig(st)) return false;
    const H = Number(st.H) || 2.591;
    const datumM = resolveLoadCentricDatumOffsetM({ state: st, cargoH: H });
    const supportY = phy.cargoPos ? Math.max(0, phy.cargoPos.y - H * 0.5) : (Number(st.transportSupportY) || 0);
    const seatedHookY = supportY + datumM;
    measuredSeatedDatumM = datumM;
    const curHookY = Number(phy.hookPos.y ?? seatedHookY);
    const startHeightAboveRoofM = Math.max(0, curHookY - seatedHookY);
    st.poseLock = false;
    syncLimiterFromHook(phy);
    fsm.reset('APPROACH');
    applyStsRigPose?.(false, startHeightAboveRoofM < 0.12 ? 180 : 0);
    job = {
      kind: 'dock', baseX: Number(phy.cargoPos?.x ?? phy.hookPos.x) || 0, baseZ: Number(phy.cargoPos?.z ?? phy.hookPos.z) || 0,
      supportY, datumM, startHeightAboveRoofM, misalignX, misalignZ,
      elapsed: 0, duration: Math.max(2.0, Number(durSec) || 5.4), lockedPlayed: false
    };
    activePhase = 'sts_dock_approach';
    return true;
  };

  const startTransfer = ({ pointA, pointB, arcHeightM = 3.4, durSec = 21.0, misalignX = 0.08, misalignZ = -0.05, fromSlot = 'A', toSlot = 'B', onSeatLock = null } = {}) => {
    const st = getState?.(), phy = getPhy?.();
    if (!phy?.hookTarget || !phy?.hookPos || !isStsDirectRig(st)) return false;
    const H = Number(st.H) || 2.591;
    const datumM = resolveLoadCentricDatumOffsetM({ state: st, cargoH: H, measuredSeatedOffsetM: measuredSeatedDatumM });
    const pA = pointA || { x: Number(phy.cargoPos?.x) || 0, y: Math.max(0, (Number(phy.cargoPos?.y) || H * 0.5) - H * 0.5), z: Number(phy.cargoPos?.z) || 0 };
    const pB = pointB || { x: 0, y: 0, z: 5.84 };
    st.poseLock = false; st.holdCableLength = false; st.heldCableL0 = null;
    phy._setDownActive = false; phy.autoHoistActive = true; phy.hoistSpeed = 0;
    syncLimiterFromHook(phy);
    fsm.requestTransition('UNLOCK_SOURCE', { stsLocked: st.stsTwistlocksLocked !== false });
    job = {
      kind: 'transfer', pointA: pA, pointB: pB, clearHeightM: Math.max(2.6, Math.min(4.8, Number(arcHeightM) || 3.4)),
      datumM, misalignX, misalignZ, fromSlot, toSlot, onSeatLock,
      elapsed: 0, duration: Math.max(6.0, Number(durSec) || 21.0),
      liftedNotified: false, tapPlayed: false, seatPlayed: false, guardHolding: false
    };
    activePhase = 'check_lift';
    return true;
  };

  const queueOrStartRelease = ({ durSec = 3.2, relockRigId = null } = {}) => {
    if (job?.kind === 'transfer') { job.pendingRelease = { durSec, relockRigId }; return true; }
    return startRelease({ durSec, relockRigId });
  };

  const startRelease = ({ durSec = 3.2, relockRigId = null } = {}) => {
    const st = getState?.(), phy = getPhy?.();
    if (!phy?.hookTarget || !phy?.hookPos || !isStsDirectRig(st)) return false;
    st.poseLock = false;
    syncLimiterFromHook(phy);
    const H = Number(st.H) || 2.591;
    const supportY = phy.cargoPos ? Math.max(0, phy.cargoPos.y - H * 0.5) : 0;
    const datumM = resolveLoadCentricDatumOffsetM({ state: st, cargoH: H, measuredSeatedOffsetM: measuredSeatedDatumM });
    job = {
      kind: 'release', baseX: Number(phy.hookPos.x) || 0, baseZ: Number(phy.hookPos.z) || 0,
      baseY: Math.max(supportY + datumM, Number(phy.hookPos.y) || (supportY + datumM)),
      relockRigId, elapsed: 0, duration: Math.max(1.5, Number(durSec) || 3.2), unlockedPlayed: false
    };
    activePhase = 'sts_release_unlock';
    return true;
  };

  const startSmoothRecovery = ({ durSec = 3.0 } = {}) => {
    const st = getState?.(), phy = getPhy?.();
    if (!phy?.hookTarget || !phy?.hookPos || !isStsDirectRig(st)) return false;
    st.poseLock = false;
    syncLimiterFromHook(phy);
    const H = Number(st.H) || 2.591;
    const supportY = phy.cargoPos ? Math.max(0, phy.cargoPos.y - H * 0.5) : 0;
    const datumM = resolveLoadCentricDatumOffsetM({ state: st, cargoH: H, measuredSeatedOffsetM: measuredSeatedDatumM });
    const roofY = supportY + H + 0.34 + (resolveLiftDatumMode(st) === 'sts_ohf' ? 2.438 : 0);
    const targetHook = { x: Number(phy.cargoPos?.x) || 0, y: supportY + datumM, z: Number(phy.cargoPos?.z) || 0 };
    job = { kind: 'recover', targetHook, roofY, elapsed: 0, duration: Math.max(1.2, Number(durSec) || 3.0) };
    fsm.requestTransition('RECOVER_SMOOTH', {});
    activePhase = 'sts_recover_smooth';
    return true;
  };

  const step = (dt = 1 / 60) => {
    if (!job) return { active: false, phase: activePhase, camPresetOverride, fsmState: fsm.getState() };
    const st = getState?.(), phy = getPhy?.(), win = getWin?.();
    if (!phy?.hookTarget || !phy?.hookPos) return { active: false, phase: activePhase, camPresetOverride, fsmState: fsm.getState() };

    if (job.kind === 'dock') {
      job.elapsed = Math.min(job.duration, job.elapsed + dt);
      const u = job.elapsed / job.duration;
      const sample = sampleStsSpreaderDockSequence(u, { misalignX: job.misalignX, misalignZ: job.misalignZ, startHeightAboveRoofM: job.startHeightAboveRoofM });
      const wantHook = computeHookTargetFromLoadRef({ loadRef: { x: job.baseX + sample.offsetX, y: job.supportY + sample.heightAboveRoofM, z: job.baseZ + sample.offsetZ }, datumOffsetM: job.datumM });
      const stepped = applyHookTargetSmooth(phy, wantHook, dt);
      const b0 = phy.beams?.[0];
      const roofY = job.supportY + (Number(st?.H) || 2.591) + 0.34 + (resolveLiftDatumMode(st) === 'sts_ohf' ? 2.438 : 0);
      const pinErr = b0?.x ? Math.hypot(b0.x.x - job.baseX, b0.x.z - job.baseZ) : Math.hypot(stepped.pos.x - job.baseX, stepped.pos.z - job.baseZ);
      const hErr = b0?.x ? Math.abs(b0.x.y - roofY) : Math.abs(stepped.pos.y - wantHook.y);
      const lockGuard = sample.locked ? evaluateStsTransitionGuard(fsm.getState(), 'LOCK', { pinErrorM: pinErr, heightAboveRoofM: hErr }) : { allowed: false };
      const allowLock = Boolean(sample.locked && lockGuard.allowed);
      applyStsRigPose?.(allowLock, sample.flippersDeg, sample.landed ?? (hErr <= 0.02));
      if (allowLock && !job.lockedPlayed) { job.lockedPlayed = true; fsm.requestTransition('LOCK', { pinErrorM: pinErr, heightAboveRoofM: hErr }); playMetalTap?.(win, true); }
      activePhase = sample.phase; camPresetOverride = sample.cameraHint;
      phy._demoMotionPhase = activePhase; phy._demoCameraPresetOverride = camPresetOverride;
      if (u >= 1 && (job.lockedPlayed || hErr <= 0.015)) {
        if (!job.lockedPlayed) applyStsRigPose?.(true, 180, true);
        job = null; camPresetOverride = null; phy._demoCameraPresetOverride = null;
      }
      return { active: Boolean(job), phase: activePhase, camPresetOverride, fsmState: fsm.getState() };
    }

    if (job.kind === 'transfer') {
      const srcUnlocked = isRigTwistlockStatus(win, job.fromSlot, 'UNLOCKED');
      const guard = evaluateStsTransitionGuard(fsm.getState(), 'CHECK_LIFT', {
        stsLocked: st?.stsTwistlocksLocked !== false, sourceHasTwistlocks: Boolean(job.fromSlot), sourceTrailerUnlocked: srcUnlocked
      });
      if (job.elapsed === 0 && !guard.allowed) {
        if (job.fromSlot && !srcUnlocked) win?.__SAFELIFT_TWISTLOCK_INTERLOCK__?.toggleRigLock?.(job.fromSlot, false, { trailerMinY: 0 });
        if (st && st.stsTwistlocksLocked === false) applyStsRigPose?.(true, 180);
        job.guardHolding = true;
        return { active: true, phase: 'guard_hold_unlock_source', camPresetOverride: 'TWISTLOCK_MACRO', fsmState: fsm.getState() };
      }
      job.guardHolding = false;
      job.elapsed = Math.min(job.duration, job.elapsed + dt);
      const u = job.elapsed / job.duration;
      const sample = sampleStsPortalTransferProfile(u, { pointA: job.pointA, pointB: job.pointB, clearHeightM: job.clearHeightM, misalignX: job.misalignX, misalignZ: job.misalignZ });
      const wantHook = computeHookTargetFromLoadRef({ loadRef: { x: sample.x, y: sample.y, z: sample.z }, datumOffsetM: job.datumM });
      const stepped = applyHookTargetSmooth(phy, wantHook, dt);
      if (u > 0.05 && !job.liftedNotified) { job.liftedNotified = true; if (job.fromSlot) win?.__SAFELIFT_TRANSPORT_PHYSICS__?.notifyCargoLoadChange?.(job.fromSlot, 0, 0); }
      if (sample.contactTap && !job.tapPlayed) { job.tapPlayed = true; playMetalTap?.(win, false); }
      if (sample.seated && !job.seatPlayed && stepped.distRemaining <= 0.05) {
        job.seatPlayed = true; playMetalTap?.(win, true);
        if (job.toSlot) win?.__SAFELIFT_TRANSPORT_PHYSICS__?.notifyCargoLoadChange?.(job.toSlot, Number(st?.weight) || 24, -0.35);
        job.onSeatLock?.();
      }
      activePhase = sample.phase; camPresetOverride = sample.cameraHint;
      phy._demoMotionPhase = activePhase; phy._demoCameraPresetOverride = camPresetOverride;
      if (u >= 1 && stepped.distRemaining <= 0.025) {
        if (!job.seatPlayed) { job.seatPlayed = true; if (job.toSlot) win?.__SAFELIFT_TRANSPORT_PHYSICS__?.notifyCargoLoadChange?.(job.toSlot, Number(st?.weight) || 24, -0.35); job.onSeatLock?.(); }
        const pendingRel = job.pendingRelease || null;
        job = null; phy.autoHoistActive = false; camPresetOverride = null; phy._demoCameraPresetOverride = null;
        if (pendingRel) startRelease(pendingRel);
      }
      return { active: Boolean(job), phase: activePhase, camPresetOverride, fsmState: fsm.getState() };
    }

    if (job.kind === 'release') {
      // HARD INTERLOCK: NEVER unlock STS twistlocks while container is airborne (prevents floating mid-air container!)
      if ((phy.groundClearance || 0) > 0.06) {
        applyStsRigPose?.(true, 180, false);
        return { active: true, phase: 'guard_hold_wait_seated', camPresetOverride: 'TOUCHDOWN_PRECISION', fsmState: fsm.getState() };
      }
      const tgtLocked = isRigTwistlockStatus(win, job.relockRigId, 'LOCKED');
      if (job.relockRigId && !tgtLocked && job.elapsed === 0) {
        win?.__SAFELIFT_TWISTLOCK_INTERLOCK__?.toggleRigLock?.(job.relockRigId, true, { trailerMinY: 0 });
        return { active: true, phase: 'guard_hold_lock_target', camPresetOverride: 'TWISTLOCK_MACRO', fsmState: fsm.getState() };
      }
      job.elapsed = Math.min(job.duration, job.elapsed + dt);
      const u = job.elapsed / job.duration;
      const sample = sampleStsSpreaderReleaseSequence(u);
      applyStsRigPose?.(false, sample.flippersDeg, u <= 0.30);
      if (!job.unlockedPlayed) { job.unlockedPlayed = true; playMetalTap?.(win, false); }
      const liftGuard = evaluateStsTransitionGuard(fsm.getState(), 'RAISE_EMPTY', { stsLocked: st?.stsTwistlocksLocked !== false, targetHasTwistlocks: Boolean(job.relockRigId), targetTrailerLocked: tgtLocked });
      const liftH = liftGuard.allowed ? sample.heightAboveRoofM : 0;
      const stepped = applyHookTargetSmooth(phy, { x: job.baseX, y: job.baseY + liftH, z: job.baseZ }, dt);
      activePhase = sample.phase; camPresetOverride = sample.cameraHint;
      phy._demoMotionPhase = activePhase; phy._demoCameraPresetOverride = camPresetOverride;
      if (u >= 1 && stepped.distRemaining <= 0.02) { job = null; phy.autoHoistActive = false; camPresetOverride = null; phy._demoCameraPresetOverride = null; }
      return { active: Boolean(job), phase: activePhase, camPresetOverride, fsmState: fsm.getState() };
    }

    if (job.kind === 'recover') {
      job.elapsed = Math.min(job.duration, job.elapsed + dt);
      const stepped = applyHookTargetSmooth(phy, job.targetHook, dt);
      activePhase = 'sts_recover_smooth';
      phy._demoMotionPhase = activePhase;
      const b0 = phy.beams?.[0];
      const hErr = b0?.x ? Math.abs(b0.x.y - job.roofY) : 0;
      const pinErr = b0?.x ? Math.hypot(b0.x.x - job.targetHook.x, b0.x.z - job.targetHook.z) : 0;
      if (job.elapsed >= job.duration && stepped.distRemaining < 0.02 && hErr <= 0.015 && pinErr <= 0.015) {
        applyStsRigPose?.(true, 180);
        job = null; phy.autoHoistActive = false;
      }
      return { active: Boolean(job), phase: activePhase, camPresetOverride: null, fsmState: fsm.getState() };
    }

    return { active: false, phase: activePhase, camPresetOverride, fsmState: fsm.getState() };
  };

  return {
    startDock, startTransfer, startRelease, queueOrStartRelease, startSmoothRecovery, step, cancel,
    isActive: () => Boolean(job),
    isTransferActive: () => job?.kind === 'transfer',
    getActivePhase: () => activePhase,
    getCameraPresetOverride: () => camPresetOverride,
    getFsmState: () => fsm.getState(),
    getFsmHistory: () => fsm.getHistory()
  };
}
