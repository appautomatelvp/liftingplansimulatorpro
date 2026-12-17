// @purpose: Cầu nối Demo hạ đặt Container 4 pha (bãi đất) vs 7 pha (rơ-moóc xương), điều khiển Headblock/Spreader Over-Travel, Landing Pin LED, góc máy CHASSIS_BOLSTER_SIGHTLINE & nhún 2 giai đoạn
import {
  sampleChassisLandingProfile,
  computeSeededLandingMisalignment,
  resolveSpreaderMassKg,
  LANDING_PROFILE_DEFAULTS
} from '../../../core/demo/ChassisLandingProfile.js';
import { resolveLiftDatumMode, computeControlOffsetAboveRoof } from '../../../core/UnifiedLiftDatumSolver.js';
import {
  createStsLandingPinState,
  stepStsLandingPinAndSlack,
  applyStsLandingSlackVisuals
} from '../../../rigging/StsLandingPinAndSlackController.js';
import { isDirectRigidStsMode } from './PhysicsDrivenDemoAdapter.js';
import { createDemoMechanicalAudioCues } from './DemoMechanicalAudioCues.js';
import { getTransportDeckSupportY } from '../../../graphics/TransportRigBuilder.js';

/** Resolves whether target landing surface is a skeleton/flatbed trailer ('trailer') or flat quay yard ('ground'). */
export function resolveLandingTargetType(state = {}, toSlot = null) {
  const mode = String(state?.transportMode || 'none').toLowerCase();
  if (mode === 'trailer_to_trailer' || mode === 'ground_to_trailer') return 'trailer';
  if (mode === 'trailer_to_ground' || mode === 'none') return 'ground';
  return toSlot ? 'trailer' : 'ground';
}

function getActiveStsSuite(win) {
  const sg = win?.spreaderRootGroup || win?.__LIFTING_RUNTIME__?.spreaderRootGroup || null;
  return sg?.userData?.stsSuiteHandle || sg?.userData?.isoStsHandle || null;
}

export function createChassisLandingDemoBridge({ getState, getPhy, getWin, audioCues = null } = {}) {
  let job = null;
  let activePhase = 'idle';
  let camOverride = null;
  const landingCtrl = createStsLandingPinState();
  let ownedAudio = null;

  const getAudio = () => {
    if (audioCues) return audioCues;
    if (!ownedAudio) ownedAudio = createDemoMechanicalAudioCues({ win: getWin?.() || (typeof window !== 'undefined' ? window : null) });
    return ownedAudio;
  };

  const cancel = () => {
    job = null;
    activePhase = 'idle';
    camOverride = null;
    const phy = getPhy?.();
    if (phy) {
      phy._v83DemoLandingActive = false;
      phy._demoCameraPresetOverride = null;
    }
  };

  const startLanding = ({
    targetType = null,
    pointB = null,
    toSlot = null,
    durSec = null,
    seed = null,
    onSeatLock = null
  } = {}) => {
    const st = getState?.(), phy = getPhy?.();
    if (!phy?.hookTarget || !phy?.hookPos) return false;
    const resolvedType = targetType === 'ground' || targetType === 'trailer'
      ? targetType
      : resolveLandingTargetType(st, toSlot);
    const H = Number(st?.H) || 2.591;
    const effH = Math.max(H, (st?.oogHasCargo !== false && Number(st?.oogCargoH) > 0) ? (0.78 + Number(st.oogCargoH)) : H);
    const datumMode = resolveLiftDatumMode(st);
    const hookAboveBottom = datumMode === 'hook'
      ? Math.max(effH + 0.55, (Number(phy.hookPos.y) || 6) - Math.max(0, (Number(phy.cargoPos?.y) || H * 0.5) - H * 0.5))
      : (effH + computeControlOffsetAboveRoof({ mode: datumMode, cableDropH: Math.max(0.8, st?.lowerSlingLength || 2.0) }));

    const pB = {
      x: Number(pointB?.x ?? phy.hookTarget.x) || 0,
      y: Math.max(0, Number(pointB?.y ?? 0) || 0),
      z: Number(pointB?.z ?? phy.hookTarget.z) || 0
    };
    const cargoMassKg = Math.max(4000, (Number(st?.weight) || 24) * 1000);
    const spreaderMassKg = resolveSpreaderMassKg({ stsSizeFt: st?.stsSizeFt, stsTwinLift: st?.stsTwinLift });
    const defaultDur = resolvedType === 'trailer'
      ? LANDING_PROFILE_DEFAULTS.trailerDurationSec
      : LANDING_PROFILE_DEFAULTS.groundDurationSec;

    job = {
      targetType: resolvedType,
      pointB: pB,
      toSlot: resolvedType === 'trailer' ? (toSlot || (st?.transportMode === 'trailer_to_trailer' ? 'B' : 'A')) : null,
      hookAboveBottom,
      cargoH: H,
      cargoMassKg,
      spreaderMassKg,
      misalignment: computeSeededLandingMisalignment(seed ?? st?.transportSeed ?? 101),
      elapsed: 0,
      duration: Math.max(2.5, Number(durSec) || defaultDur),
      playedPhases: new Set(),
      stage1Applied: false,
      stage2Applied: false,
      stage3Applied: false,
      onSeatLock
    };
    phy._v83DemoLandingActive = true;
    phy._setDownActive = false;
    phy.autoHoistActive = true;
    activePhase = resolvedType === 'trailer' ? 'APPROACH_MISALIGNED' : 'APPROACH_CLEAN';
    camOverride = resolvedType === 'trailer' ? 'CHASSIS_BOLSTER_SIGHTLINE' : 'BOLSTER_SIGHTLINE_PRECISION';
    return true;
  };

  const step = (dt = 1 / 60) => {
    if (!job) return { active: false, phase: activePhase, camPresetOverride: camOverride };
    const safeDt = Math.max(0.001, Math.min(0.05, dt));
    const st = getState?.(), phy = getPhy?.(), win = getWin?.();
    if (!phy?.hookTarget || !phy?.hookPos) { cancel(); return { active: false, phase: 'idle', camPresetOverride: null }; }

    job.elapsed = Math.min(job.duration, job.elapsed + safeDt);
    const u = job.elapsed / job.duration;
    const sample = sampleChassisLandingProfile(u, {
      targetType: job.targetType,
      durationSec: job.duration,
      cargoMassKg: job.cargoMassKg,
      spreaderMassKg: job.spreaderMassKg,
      misalignment: job.misalignment
    });

    activePhase = sample.phase;
    camOverride = sample.cameraShot;
    phy._demoMotionPhase = sample.phase;
    phy._demoCameraPresetOverride = sample.cameraShot;

    const directSts = isDirectRigidStsMode(st);
    const liveSeatY = job.targetType === 'trailer'
      ? (getTransportDeckSupportY(job.pointB.x, job.pointB.z, st) || job.pointB.y)
      : job.pointB.y;
    const cargoBottomY = liveSeatY + sample.cargoClearanceM;
    const hookY = cargoBottomY + job.hookAboveBottom + sample.spreaderClearanceAboveRoofM - sample.headblockOverTravelM;

    phy.hookTarget.x = job.pointB.x + sample.headblockOffsetX;
    phy.hookTarget.y = hookY;
    phy.hookTarget.z = job.pointB.z + sample.headblockOffsetZ;
    phy.hoistSpeed = 0;

    if (directSts) {
      if (st) {
        st.cargoYawDeg = +sample.cargoYawDeg.toFixed(3);
        st.stsTwistlocksLocked = Boolean(sample.stsLocked);
      }
      if (!phy.hoist?.kin) {
        phy.hookPos.x = phy.hookTarget.x;
        phy.hookPos.y = phy.hookTarget.y;
        phy.hookPos.z = phy.hookTarget.z;
      }
      if (phy.cargoPos) {
        phy.cargoPos.x = job.pointB.x + sample.cargoOffsetX;
        phy.cargoPos.y = cargoBottomY + job.cargoH * 0.5;
        phy.cargoPos.z = job.pointB.z + sample.cargoOffsetZ;
        phy.groundClearance = Math.max(0, sample.cargoClearanceM);
      }
      if (phy.cargoQuat?.set) {
        const rx = (sample.cargoRollDeg * Math.PI) / 360;
        const rz = (sample.cargoPitchDeg * Math.PI) / 360;
        phy.cargoQuat.set(Math.sin(rx), 0, Math.sin(rz), Math.cos(rx) * Math.cos(rz));
      }
      const b0 = phy.beams?.[0];
      if (b0?.x) {
        const datumMode = resolveLiftDatumMode(st);
        const ohfExtra = datumMode === 'sts_ohf' ? 2.0 : 0;
        b0.x.x = job.pointB.x + sample.headblockOffsetX;
        b0.x.y = cargoBottomY + job.cargoH + 0.34 + ohfExtra + sample.spreaderClearanceAboveRoofM;
        b0.x.z = job.pointB.z + sample.headblockOffsetZ;
      }
      const suite = getActiveStsSuite(win);
      if (suite?.setState) {
        suite.setState({ locked: Boolean(sample.stsLocked), landed: Boolean(sample.landingPinsPressed) }, false);
      }
    }

    const ctrlOut = stepStsLandingPinAndSlack(landingCtrl, {
      gapM: sample.spreaderClearanceAboveRoofM,
      spreaderMassKg: job.spreaderMassKg,
      stsLocked: sample.stsLocked,
      profileSample: sample
    }, safeDt);
    applyStsLandingSlackVisuals({ state: st, phy, win, ctrl: ctrlOut, rigId: job.toSlot });

    // Trigger CC0 audio cues once per phase
    if (sample.audioCue && !job.playedPhases.has(sample.phase)) {
      job.playedPhases.add(sample.phase);
      getAudio().play(sample.audioCue, { massKg: job.cargoMassKg });
    }

    // 3-Stage Trailer Suspension Interactions (Graze -> Stage 1 Drop -> Stage 2 Spreader Seat -> Stage 3 Rebound)
    const tp = win?.__SAFELIFT_TRANSPORT_PHYSICS__;
    if (job.toSlot && tp) {
      if (sample.phase === 'GRAZING_TOUCH' && !job.playedPhases.has('_graze_phys')) {
        job.playedPhases.add('_graze_phys');
        tp.notifyTwistlockGraze?.(job.toSlot, sample.grazeForceT || 5.2, job.misalignment.misalignX * 20, job.misalignment.misalignZ * 12);
      }
      if (sample.phase === 'PIN_IN_SOCKET_DROP' && sample.cargoSeatedOnTrailer && !job.stage1Applied) {
        job.stage1Applied = true;
        tp.notifyCombinedLoadChange?.(job.toSlot, { cargoMassKg: job.cargoMassKg, spreaderSeatedMassKg: 0, impactVyMps: -0.28 });
        if (typeof job.onSeatLock === 'function') job.onSeatLock();
      }
      if (sample.phase === 'OVER_TRAVEL_SLACK_OFF' && sample.landingPinsPressed && !job.stage2Applied) {
        job.stage2Applied = true;
        tp.notifyCombinedLoadChange?.(job.toSlot, { cargoMassKg: job.cargoMassKg, spreaderSeatedMassKg: job.spreaderMassKg, impactVyMps: -0.06 });
      }
      if (sample.phase === 'SEPARATION_AND_REBOUND' && !job.stage3Applied) {
        job.stage3Applied = true;
        tp.notifyCombinedLoadChange?.(job.toSlot, { cargoMassKg: job.cargoMassKg, spreaderSeatedMassKg: 0, impactVyMps: 0.04 });
      }
    }

    if (u >= 1) {
      phy.autoHoistActive = false;
      phy._v83DemoLandingActive = false;
      phy._demoCameraPresetOverride = null;
      camOverride = null;
      job = null;
    }
    return { active: Boolean(job), phase: activePhase, camPresetOverride: camOverride };
  };

  return {
    startLanding, step, cancel,
    isActive: () => Boolean(job),
    getActivePhase: () => activePhase,
    getCameraPresetOverride: () => camOverride,
    getLandingState: () => landingCtrl
  };
}
