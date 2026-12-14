// @purpose: Điều phối quỹ đạo Parabol 5 pha (lệch → nhớm → micro-jog → ngồi khít) & chu trình Chụp/Nhả Ngáng STS Spreader trong Demo 3D 60 FPS
import {
  sampleParabolicCraneCycle,
  sampleStsSpreaderDockSequence,
  sampleStsSpreaderReleaseSequence
} from '../../core/DemoCraneMotionProfile.js';
import { resolveLiftDatumMode, computeControlOffsetAboveRoof } from '../../core/UnifiedLiftDatumSolver.js';

function getActiveStsSuite(win) {
  const sg = win?.spreaderRootGroup || win?.__LIFTING_RUNTIME__?.spreaderRootGroup || null;
  return sg?.userData?.stsSuiteHandle || sg?.userData?.isoStsHandle || null;
}

function playSubtleMetalTap(win, strong = false) {
  try {
    const audio = win?.simAudio || win?.__SAFELIFT_CC0_AUDIO__ || null;
    if (typeof audio?.playMetalTap === 'function') audio.playMetalTap(strong ? 0.55 : 0.25);
    else if (typeof audio?.playClick === 'function') audio.playClick(strong ? 0.5 : 0.25);
  } catch (_) {}
}

export function createDemoStsAndParabolicRunner({ getState, getPhy, getWin } = {}) {
  let parabolicJob = null;
  let stsDockJob = null;
  let stsReleaseJob = null;
  let camPresetOverride = null;
  let activePhase = 'idle';

  const cancelAll = () => {
    parabolicJob = null; stsDockJob = null; stsReleaseJob = null;
    camPresetOverride = null; activePhase = 'idle';
    const phy = getPhy?.();
    if (phy) { phy._demoCameraPresetOverride = null; phy._demoMotionPhase = 'idle'; }
  };

  const applyStsRigPose = (locked, flippersDeg) => {
    const st = getState?.();
    const win = getWin?.();
    if (st) {
      st.stsTwistlocksLocked = Boolean(locked);
      st.stsFlippersDown = flippersDeg < 90;
    }
    const suite = getActiveStsSuite(win);
    if (suite?.setState) {
      suite.setState({ locked: Boolean(locked), flippers: flippersDeg }, true);
    }
  };

  const startParabolicTransferCycle = ({
    pointA, pointB, arcHeightM = 3.2, durSec = 26.0,
    misalignX = 0.11, misalignZ = -0.08, misalignYawDeg = 1.4,
    fromSlot = 'A', toSlot = 'B', onSeatLock = null
  } = {}) => {
    const st = getState?.(), phy = getPhy?.();
    if (!phy?.hookTarget || !phy?.hookPos) return false;
    const H = Number(st?.H) || 2.591;
    const datumMode = resolveLiftDatumMode(st);
    const curHookY = Number(phy.hookTarget.y ?? phy.hookPos.y) || 8.0;
    const curCargoBottomY = phy.cargoPos ? (Number(phy.cargoPos.y) - H * 0.5) : (Number(pointA?.y) || 0);
    // Cargo-Centric Datum Parity (v6.1): exact control offset for Hook vs STS Direct / OHF / Cable
    const hookAboveBottom = datumMode === 'hook'
      ? Math.max(H + 0.55, curHookY - curCargoBottomY)
      : (H + computeControlOffsetAboveRoof({ mode: datumMode, cableDropH: Math.max(0.8, st?.lowerSlingLength || 2.0) }));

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
    if (!phy?.hookTarget || !phy?.hookPos) return false;
    if (st?.beamType !== 'container_spreader') return false;
    const baseHookY = Number(phy.hookTarget.y ?? phy.hookPos.y) || 6.0;
    const baseX = Number(phy.hookTarget.x ?? phy.hookPos.x) || 0;
    const baseZ = Number(phy.hookTarget.z ?? phy.hookPos.z) || 0;
    parabolicJob = null; stsReleaseJob = null;
    stsDockJob = { baseX, baseY: baseHookY, baseZ, misalignX, misalignZ, elapsed: 0, duration: Math.max(1.5, Number(durSec) || 5.6), lockedPlayed: false };
    applyStsRigPose(false, 0);
    activePhase = 'sts_dock_approach';
    return true;
  };

  const startStsSpreaderRelease = ({ durSec = 3.2 } = {}) => {
    const st = getState?.(), phy = getPhy?.();
    if (!phy?.hookTarget || !phy?.hookPos) return false;
    if (st?.beamType !== 'container_spreader') return false;
    const baseHookY = Number(phy.hookTarget.y ?? phy.hookPos.y) || 6.0;
    parabolicJob = null; stsDockJob = null;
    stsReleaseJob = { baseY: baseHookY, elapsed: 0, duration: Math.max(1.0, Number(durSec) || 3.2), unlockedPlayed: false };
    applyStsRigPose(false, 180);
    activePhase = 'sts_release_unlock';
    return true;
  };

  const step = (dt = 1 / 60) => {
    const safeDt = Math.max(0.001, Math.min(0.05, dt));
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

      const nextHookY = sample.y + parabolicJob.hookAboveBottom;
      phy.hookTarget.x = sample.x; phy.hookTarget.y = nextHookY; phy.hookTarget.z = sample.z;
      phy.hoistSpeed = 0; phy.autoHoistActive = true;
      if (st) st.cargoYawDeg = +sample.offsetYawDeg.toFixed(3);
      if (!phy.hoist?.kin) {
        phy.hookPos.x = sample.x; phy.hookPos.y = nextHookY; phy.hookPos.z = sample.z;
        if (phy.cargoPos) {
          phy.cargoPos.x = sample.x; phy.cargoPos.y = sample.y + parabolicJob.cargoH * 0.5; phy.cargoPos.z = sample.z;
          phy.groundClearance = Math.max(0, sample.y - (parabolicJob.pointB.y || 0));
        }
      }
      if (phy.cargoQuat?.set && Math.abs(sample.swayRollDeg) > 0.001) {
        const halfR = (sample.swayRollDeg * Math.PI) / 360;
        phy.cargoQuat.set(Math.sin(halfR), 0, 0, Math.cos(halfR));
      }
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
        if (typeof parabolicJob.onSeatLock === 'function') parabolicJob.onSeatLock();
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
      if (!phy.hoist?.kin) {
        phy.hookPos.x = phy.hookTarget.x; phy.hookPos.y = phy.hookTarget.y; phy.hookPos.z = phy.hookTarget.z;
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

    if (isTilting) {
      if (!phy._demoPreCogStsAttachMode) phy._demoPreCogStsAttachMode = st.stsAttachMode || 'direct';
      if (st.stsAttachMode !== 'cable') {
        st.stsAttachMode = 'cable';
        st.lowerSlingLength = Math.max(2.2, Number(st.lowerSlingLength) || 2.6);
        st.upperSlingLength = Math.max(3.0, Number(st.upperSlingLength) || 3.4);
        if (typeof win?.applyStsAttachMode === 'function') {
          win.applyStsAttachMode('cable');
        }
      }
      (phy.cables || []).forEach((c) => {
        if (c.role === 'leg') { c.broken = false; c.slack = false; if ((c.L0 || 0) < 1.0) c.L0 = st.lowerSlingLength || 2.6; }
      });
      return { mode: 'cable', attachMode: st.stsAttachMode, cablesConnected: Math.max(4, (phy.cables || []).filter((c) => c.role === 'leg' && !c.broken).length) };
    }

    if (phy._demoPreCogStsAttachMode && st.stsAttachMode !== phy._demoPreCogStsAttachMode) {
      const prev = phy._demoPreCogStsAttachMode;
      phy._demoPreCogStsAttachMode = null;
      if (typeof win?.applyStsAttachMode === 'function') win.applyStsAttachMode(prev);
      else st.stsAttachMode = prev;
    }
    return { mode: st.stsAttachMode || 'direct', attachMode: st.stsAttachMode || 'direct', cablesConnected: 4 };
  };

  return {
    startParabolicTransferCycle, startStsSpreaderDock, startStsSpreaderRelease,
    syncStsForEccentricCogTilt,
    step, cancelAll,
    isActive: () => Boolean(parabolicJob || stsDockJob || stsReleaseJob),
    getActivePhase: () => activePhase,
    getCameraPresetOverride: () => camPresetOverride
  };
}
