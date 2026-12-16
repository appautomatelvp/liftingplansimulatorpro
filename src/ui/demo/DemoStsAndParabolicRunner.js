// @purpose: Điều phối quỹ đạo Parabol 5 pha (lệch → nhớm → micro-jog → ngồi khít) & chu trình Chụp/Nhả Ngáng STS Spreader trong Demo 3D 60 FPS
import {
  sampleParabolicCraneCycle,
  sampleStsSpreaderDockSequence,
  sampleStsSpreaderReleaseSequence
} from '../../core/DemoCraneMotionProfile.js';
import { resolveLiftDatumMode, computeControlOffsetAboveRoof } from '../../core/UnifiedLiftDatumSolver.js';
import { applyHookDrivenMotionStep } from './choreography/PhysicsDrivenDemoAdapter.js';
import { createChassisLandingDemoBridge } from './choreography/ChassisLandingDemoBridge.js';
import { applyAntiCullAndBounds } from './choreography/DemoPrewarmAndAntiCull.js';
import { createStsDemoStateRunner } from './choreography/StsDemoStateRunner.js';
import { isStsDirectRig } from '../../rigging/StsTransformAuthority.js';
import { clampDemoHookCeilingY, clampParabolicCargoBottomForCeiling } from '../../core/demo/FlexibleDemoMotionGuard.js';
import { snapshotAndSizeDemoGear, unlockTrailerRigsImmediate } from './choreography/FlexibleRigDemoStabilizer.js';

function getActiveStsSuite(win, phy = null) {
  const b0Grp = phy?.beams?.[0]?.group || null;
  if (b0Grp?.userData?.stsSuiteHandle) return b0Grp.userData.stsSuiteHandle;
  const sg = win?.spreaderRootGroup || win?.__LIFTING_RUNTIME__?.spreaderRootGroup
    || win?.sceneRenderer?.scene?.children?.find?.((o) => o?.userData?.stsSuiteHandle || o?.userData?.isoStsHandle) || null;
  return sg?.userData?.stsSuiteHandle || sg?.userData?.isoStsHandle || null;
}

function playSubtleMetalTap(win, strong = false) {
  try {
    const audio = win?.simAudio || win?.__SAFELIFT_CC0_AUDIO__ || null;
    if (typeof audio?.playMetalTap === 'function') audio.playMetalTap(strong ? 0.55 : 0.25);
    else if (typeof audio?.playClick === 'function') audio.playClick(strong ? 0.5 : 0.25);
  } catch (_) {}
}

export function createDemoStsAndParabolicRunner({ getState, getPhy, getWin, computeTautHookY = null } = {}) {
  const chassisLanding = createChassisLandingDemoBridge({ getState, getPhy, getWin });
  let parabolicJob = null;
  let stsDockJob = null;
  let stsReleaseJob = null;
  let camPresetOverride = null;
  let activePhase = 'idle';

  const applyStsRigPose = (locked, flippersDeg, landed = null) => {
    const st = getState?.(), phy = getPhy?.(), win = getWin?.();
    const suite = getActiveStsSuite(win, phy);
    if (st) { st.stsTwistlocksLocked = Boolean(locked); st.stsFlippersDown = flippersDeg < 90; }
    if (suite?.setState) {
      const patch = { locked: Boolean(locked), flippers: flippersDeg };
      if (landed !== null) patch.landed = Boolean(landed);
      suite.setState(patch, true);
      applyAntiCullAndBounds(phy?.beams?.[0]?.group || win?.spreaderRootGroup, { forceAll: true });
    }
  };
  const stsRunner = createStsDemoStateRunner({ getState, getPhy, getWin, applyStsRigPose, playMetalTap: playSubtleMetalTap });

  const cancelAll = () => {
    parabolicJob = null; stsDockJob = null; stsReleaseJob = null; chassisLanding.cancel(); stsRunner.cancel();
    camPresetOverride = null; activePhase = 'idle';
    const phy = getPhy?.();
    if (phy) { phy._demoCameraPresetOverride = null; phy._demoMotionPhase = 'idle'; }
  };

  const startParabolicTransferCycle = ({
    pointA, pointB, arcHeightM = 3.2, durSec = 26.0,
    misalignX = 0.11, misalignZ = -0.08, misalignYawDeg = 1.4,
    fromSlot = 'A', toSlot = 'B', onSeatLock = null
  } = {}) => {
    const st = getState?.(), phy = getPhy?.(), win = getWin?.();
    if (!phy?.hookTarget || !phy?.hookPos) return false;
    if (isStsDirectRig(st)) {
      cancelAll();
      return stsRunner.startTransfer({ pointA, pointB, arcHeightM, durSec, misalignX, misalignZ, fromSlot, toSlot, onSeatLock });
    }
    unlockTrailerRigsImmediate({ state: st, phy, win, rigIds: ['A', 'B'] });
    snapshotAndSizeDemoGear({ state: st, phy, captureBackup: false });
    const H = Number(st?.H) || 2.591;
    const datumMode = resolveLiftDatumMode(st);
    const curHookY = Number(phy.hookPos.y ?? phy.hookTarget.y) || 8.0;
    const curCargoBottomY = phy.cargoPos ? (Number(phy.cargoPos.y) - H * 0.5) : (Number(pointA?.y) || 0);
    const tautHookY = datumMode === 'hook' && typeof computeTautHookY === 'function'
      ? clampDemoHookCeilingY(Math.max(curHookY, computeTautHookY({ state: st, phy }))) : curHookY;
    const hookAboveBottom = datumMode === 'hook'
      ? Math.max(H + 0.55, tautHookY - curCargoBottomY)
      : (H + computeControlOffsetAboveRoof({ mode: datumMode, cableDropH: Math.max(0.8, st?.lowerSlingLength || 2.0) }));
    if (datumMode === 'hook' && phy._demoSnapHookToTaut) {
      phy._demoSnapHookToTaut = false;
      if (phy.hookPos.y < tautHookY) { phy.hookPos.y = tautHookY; phy.hookTarget.y = tautHookY; }
    }

    const pA = pointA || { x: Number(phy.hookTarget.x) || 0, y: Math.max(0, curCargoBottomY), z: Number(phy.hookTarget.z) || 0 };
    const pB = pointB || { x: 0, y: 0, z: 6.2 };
    if (st) { st.poseLock = false; st.holdCableLength = false; st.heldCableL0 = null; }
    phy._setDownActive = false; phy.autoHoistActive = true; phy.hoistSpeed = 0;

    stsDockJob = null; stsReleaseJob = null;
    parabolicJob = {
      pointA: pA, pointB: pB, arcHeightM, misalignX, misalignZ, misalignYawDeg,
      fromSlot, toSlot, hookAboveBottom, cargoH: H, elapsed: 0, duration: Math.max(4.0, Number(durSec) || 26.0),
      liftedNotified: false, tapPlayed: false, seatPlayed: false, onSeatLock
    };
    activePhase = 'check_lift';
    return true;
  };

  const startStsSpreaderDock = ({ durSec = 5.6, misalignX = 0.09, misalignZ = -0.06 } = {}) => {
    const st = getState?.(), phy = getPhy?.();
    if (!phy?.hookTarget || !phy?.hookPos || !isStsDirectRig(st)) return false;
    cancelAll();
    return stsRunner.startDock({ durSec, misalignX, misalignZ });
  };

  const startStsSpreaderRelease = ({ durSec = 3.2, relockRigId = null } = {}) => {
    const st = getState?.(), phy = getPhy?.();
    if (!phy?.hookTarget || !phy?.hookPos || !isStsDirectRig(st)) return false;
    // v8.7.2: NEVER cancel an in-flight STS transfer mid-air! Queue release until container seats flush on target!
    if (stsRunner.isTransferActive?.()) return stsRunner.queueOrStartRelease({ durSec, relockRigId });
    cancelAll();
    return stsRunner.startRelease({ durSec, relockRigId });
  };

  const startStsSmoothRecovery = (opts = {}) => { cancelAll(); return stsRunner.startSmoothRecovery(opts); };

  const step = (dt = 1 / 60) => {
    const safeDt = Math.max(0.001, Math.min(0.05, dt));
    if (stsRunner.isActive()) { const res = stsRunner.step(safeDt); activePhase = res.phase; camPresetOverride = res.camPresetOverride; return res; }
    if (chassisLanding.isActive()) { const res = chassisLanding.step(safeDt); activePhase = res.phase; camPresetOverride = res.camPresetOverride; return res; }
    const st = getState?.(), phy = getPhy?.(), win = getWin?.();

    if (parabolicJob && phy?.hookTarget && phy?.hookPos) {
      parabolicJob.elapsed = Math.min(parabolicJob.duration, parabolicJob.elapsed + safeDt);
      const u = parabolicJob.elapsed / parabolicJob.duration;
      const sample = sampleParabolicCraneCycle(u, {
        pointA: parabolicJob.pointA, pointB: parabolicJob.pointB,
        arcHeightM: parabolicJob.arcHeightM, cycleDurationSec: parabolicJob.duration,
        misalignX: parabolicJob.misalignX, misalignZ: parabolicJob.misalignZ,
        misalignYawDeg: parabolicJob.misalignYawDeg
      });
      activePhase = sample.phase;
      camPresetOverride = sample.cameraHint;
      phy._demoMotionPhase = sample.phase;
      phy._demoCameraPresetOverride = sample.cameraHint;

      const clampedY = clampParabolicCargoBottomForCeiling({
        sampleY: sample.y, hookAboveBottom: parabolicJob.hookAboveBottom,
        pointAY: parabolicJob.pointA.y || 0, pointBY: parabolicJob.pointB.y || 0
      });
      applyHookDrivenMotionStep({
        state: st, phy, sample: clampedY === sample.y ? sample : { ...sample, y: clampedY },
        hookAboveBottom: parabolicJob.hookAboveBottom, cargoH: parabolicJob.cargoH, pointBY: parabolicJob.pointB.y || 0
      });
      if (u > 0.04 && !parabolicJob.liftedNotified) {
        parabolicJob.liftedNotified = true;
        if (parabolicJob.fromSlot) win?.__SAFELIFT_TRANSPORT_PHYSICS__?.notifyCargoLoadChange?.(parabolicJob.fromSlot, 0, 0);
      }
      if (sample.contactTap && !parabolicJob.tapPlayed) {
        parabolicJob.tapPlayed = true;
        playSubtleMetalTap(win, false);
        if (parabolicJob.toSlot) {
          win?.__SAFELIFT_TRANSPORT_PHYSICS__?.notifyTwistlockGraze?.(parabolicJob.toSlot, (Number(st?.weight) || 24) * 0.25, parabolicJob.misalignX, parabolicJob.misalignZ);
        }
      }
      if (sample.seated && !parabolicJob.seatPlayed) {
        parabolicJob.seatPlayed = true; playSubtleMetalTap(win, true);
        if (parabolicJob.toSlot) win?.__SAFELIFT_TRANSPORT_PHYSICS__?.notifyCargoLoadChange?.(parabolicJob.toSlot, Number(st?.weight) || 24, -0.35);
        const seatedLow = (Number(phy.groundClearance) || 0) <= 0.10;
        if (typeof parabolicJob.onSeatLock === 'function' && seatedLow) parabolicJob.onSeatLock();
      }
      if (u >= 1) {
        phy.autoHoistActive = false; phy._demoCameraPresetOverride = null;
        camPresetOverride = null; parabolicJob = null;
      }
      return { active: true, phase: activePhase, camPresetOverride };
    }

    if (stsDockJob && phy?.hookTarget && phy?.hookPos) {
      stsDockJob.elapsed = Math.min(stsDockJob.duration, stsDockJob.elapsed + safeDt);
      const u = stsDockJob.elapsed / stsDockJob.duration;
      const sample = sampleStsSpreaderDockSequence(u, { misalignX: stsDockJob.misalignX, misalignZ: stsDockJob.misalignZ });
      activePhase = sample.phase; camPresetOverride = sample.cameraHint;
      phy._demoMotionPhase = sample.phase; phy._demoCameraPresetOverride = sample.cameraHint;
      phy.hookTarget.x = stsDockJob.baseX + sample.offsetX;
      phy.hookTarget.y = stsDockJob.baseY + sample.heightAboveRoofM;
      phy.hookTarget.z = stsDockJob.baseZ + sample.offsetZ;
      if (!phy.hoist?.kin || stsDockJob.keepFlush) {
        phy.hookPos.x = phy.hookTarget.x; phy.hookPos.y = phy.hookTarget.y; phy.hookPos.z = phy.hookTarget.z;
      }
      if (stsDockJob.keepFlush && phy.cargoPos) {
        phy.cargoPos.y = stsDockJob.supportY + stsDockJob.cargoH * 0.5;
        if (phy.cargoVel?.set) phy.cargoVel.set(0, 0, 0);
        phy.groundClearance = 0;
        const b0 = phy.beams?.[0];
        if (b0?.x) { b0.x.x = phy.hookPos.x; b0.x.y = stsDockJob.supportY + stsDockJob.cargoH + 0.34 + stsDockJob.ohfExtra + sample.heightAboveRoofM; b0.x.z = phy.hookPos.z; }
      }
      applyStsRigPose(sample.locked, sample.flippersDeg);
      if (sample.locked && !stsDockJob.lockedPlayed) { stsDockJob.lockedPlayed = true; playSubtleMetalTap(win, true); }
      if (u >= 1) { phy._demoCameraPresetOverride = null; camPresetOverride = null; stsDockJob = null; }
      return { active: true, phase: activePhase, camPresetOverride };
    }

    if (stsReleaseJob && phy?.hookTarget && phy?.hookPos) {
      stsReleaseJob.elapsed = Math.min(stsReleaseJob.duration, stsReleaseJob.elapsed + safeDt);
      const u = stsReleaseJob.elapsed / stsReleaseJob.duration;
      const sample = sampleStsSpreaderReleaseSequence(u);
      activePhase = sample.phase; camPresetOverride = sample.cameraHint;
      phy._demoMotionPhase = sample.phase; phy._demoCameraPresetOverride = sample.cameraHint;
      phy.hookTarget.y = stsReleaseJob.baseY + sample.heightAboveRoofM;
      if (!phy.hoist?.kin) phy.hookPos.y = phy.hookTarget.y;
      applyStsRigPose(sample.locked, sample.flippersDeg);
      if (!stsReleaseJob.unlockedPlayed) { stsReleaseJob.unlockedPlayed = true; playSubtleMetalTap(win, false); }
      if (u >= 1) { phy._demoCameraPresetOverride = null; camPresetOverride = null; stsReleaseJob = null; }
      return { active: true, phase: activePhase, camPresetOverride };
    }

    return { active: false, phase: activePhase, camPresetOverride };
  };

  const syncStsForEccentricCogTilt = ({ cogXFraction = 0, tiltDeg = 0 } = {}) => {
    const st = getState?.(), phy = getPhy?.(), win = getWin?.();
    if (!st || !phy) return { mode: 'none', cablesConnected: 0 };
    const isSts = st.beamType === 'container_spreader' || st.beamType === 'sts_spreader';
    const isTilting = Math.abs(Number(cogXFraction) || 0) > 0.01 || Math.abs(Number(tiltDeg) || 0) >= 2;
    if (!isSts) return { mode: 'hook', cablesConnected: (phy.cables || []).filter((c) => c.role === 'leg' && !c.broken).length };

    // v8.7.1: NEVER hot-swap STS Direct to 'cable' mid-air! Keep 'direct' & tilt naturally on hoist ropes.
    if (isStsDirectRig(st)) {
      return { mode: 'direct', attachMode: 'direct', cablesConnected: 4, modeSwapBlocked: true };
    }
    if (isTilting) {
      return { mode: 'cable', attachMode: 'cable', cablesConnected: Math.max(4, (phy.cables || []).filter((c) => c.role === 'leg' && !c.broken).length) };
    }
    return { mode: st.stsAttachMode || 'direct', attachMode: st.stsAttachMode || 'direct', cablesConnected: 4 };
  };

  return {
    startParabolicTransferCycle, startStsSpreaderDock, startStsSpreaderRelease, startStsSmoothRecovery,
    startChassisLanding: (opts) => { cancelAll(); return chassisLanding.startLanding(opts); },
    syncStsForEccentricCogTilt,
    step, cancelAll,
    isActive: () => Boolean(parabolicJob || stsDockJob || stsReleaseJob || chassisLanding.isActive() || stsRunner.isActive()),
    getActivePhase: () => activePhase,
    getCameraPresetOverride: () => camPresetOverride,
    getStsFsmState: () => stsRunner.getFsmState()
  };
}
