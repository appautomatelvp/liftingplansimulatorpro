// @purpose: Bộ chạy Demo tự phối hợp hướng tập tính SOP v7.2 (60 FPS Zero-Alloc, phụ đề VI/EN <=10Hz, âm thanh cơ khí CC0, phục hồi 100% khi dừng/Esc)
import { resolveSimulationTraits } from '../../../core/demo/EntityTraitRegistry.js';
import { compilePortDemoChoreography } from '../../../core/demo/PortSopChoreographyCompiler.js';
import { getCachedTransferLayout } from '../../../graphics/TransportRigBuilder.js';
import { createDemoActuatorInterpolator } from './DemoActuatorInterpolator.js';
import { createDemoMechanicalAudioCues } from './DemoMechanicalAudioCues.js';
import { resolveDemoShotCue } from './DemoShotGrammar.js';
import { createPhysicsDrivenDemoAdapter, buildTraitAwareHudChapters } from './PhysicsDrivenDemoAdapter.js';
import { resolveLandingTargetType } from './ChassisLandingDemoBridge.js';

export function createTraitDrivenDemoRunner({ getState, getPhy, getWin, sceneActions, isMuted = null } = {}) {
  const audioCues = createDemoMechanicalAudioCues({ isMuted, win: getWin?.() || (typeof window !== 'undefined' ? window : null) });
  const actuators = createDemoActuatorInterpolator({ getState, getPhy, getWin, audioCues });
  const physicsAdapter = createPhysicsDrivenDemoAdapter({ getState, getPhy, getWin });

  let compiled = null;
  let activePhase = null;
  let activePhaseIdx = -1;
  let preDemoActuatorSnap = null;
  let pendingJammedReleaseSec = -1;
  let pendingFlipperRetractSec = -1;
  let lastCaptionEmitMs = 0;

  const buildSnapshot = () => {
    const st = getState?.() || {};
    const layout = getCachedTransferLayout(st);
    return { ...st, layout };
  };

  const prepareForStart = (totalDurationSec = 165.0) => {
    actuators.cancelAll();
    pendingJammedReleaseSec = -1;
    pendingFlipperRetractSec = -1;
    preDemoActuatorSnap = actuators.captureSnapshot();
    physicsAdapter.sanitizeDemoContextBeforeStart();
    const traits = resolveSimulationTraits(buildSnapshot());
    compiled = compilePortDemoChoreography(traits, totalDurationSec);
    activePhase = compiled.phases[0] || null;
    activePhaseIdx = activePhase ? 0 : -1;
    return compiled;
  };

  const executePhase = (phase) => {
    if (!phase) return false;
    activePhase = phase;
    const st = getState?.();
    const win = getWin?.();
    const p = phase.params || {};
    const massKg = compiled?.traits?.cargo?.massKg || ((Number(st?.weight) || 24) * 1000);
    const act = phase.actionType;

    switch (act) {
      case 'ESTABLISH_SCENE':
      case 'SLACK_DRAPE_INSPECT':
        sceneActions?.execute?.('cinemaReveal', p);
        break;
      case 'TIPPER_LOWER_VERIFY':
        win?.__SAFELIFT_TRANSPORT_PHYSICS__?.setTipperAngle?.(0, p.rigId || 'A');
        break;
      case 'APPROACH_WITH_FLIPPERS_DOWN':
        actuators.setStsLandedAmber(false);
        actuators.startFlippers(p.flippersTargetDeg ?? 0, p.flippersDurSec || 1.2);
        sceneActions?.execute?.('demoStsDockContainer', { durSec: 4.8, misalignX: 0.09, misalignZ: -0.06 });
        break;
      case 'MICRO_JOG_AND_SEAT':
        actuators.setStsLandedAmber(true);
        break;
      case 'OHF_CLEARANCE_INSPECT':
        sceneActions?.execute?.('setVisualOverlays', { ruler: true, cog: true, vectors: false });
        break;
      case 'STS_LOCK_AND_FLIPPERS_RETRACT':
        actuators.startStsLock(true, p.lockDurSec || 0.85);
        pendingFlipperRetractSec = 0.72;
        break;
      case 'SOURCE_UNLOCK_INTERLOCK':
        actuators.scheduleStaggeredTrailerLocks({ rigId: p.rigId || 'A', targetLocked: false, staggerSec: p.staggerSec || 0.22 });
        if (p.ensureTargetOpenRigId) actuators.scheduleStaggeredTrailerLocks({ rigId: p.ensureTargetOpenRigId, targetLocked: false, staggerSec: 0.15 });
        break;
      case 'JAMMED_CORNER_RR_RECOVERY':
        actuators.triggerJammedCornerDrill({ rigId: p.rigId || 'A', cornerId: p.jammedCorner || 'RR' });
        pendingJammedReleaseSec = 1.65;
        break;
      case 'CHECK_LIFT_WEIGHT_FEEL':
      case 'CHECK_LIFT_COG_AND_BETA':
        audioCues.play('air_suspension_hiss', { massKg });
        sceneActions?.execute?.('trialLift', { durationSec: Math.max(2.0, 2.8 / Math.max(0.45, p.accelScale || 1)), ...p });
        break;
      case 'PRETENSION_TAKEUP':
      case 'DUAL_PRETENSION':
        audioCues.play('sling_tension_creak');
        sceneActions?.execute?.('pretension', { durationSec: Math.max(1.8, 2.6 / Math.max(0.45, p.accelScale || 1)) });
        break;
      case 'PARABOLIC_TRANSFER':
      case 'TAGLINE_AND_SWIVEL_TRANSFER':
        if (p.ramshornSwivelDeg) actuators.startRamshornSwivel(p.ramshornSwivelDeg, 2.6);
        if (compiled?.traits?.laneCount > 0) {
          sceneActions?.execute?.('transportParabolicTransferCycle', { arcHeightM: p.arcHeightM || 4.3, durSec: 18.0, fromSlot: p.fromSlot, toSlot: p.toSlot });
        } else {
          sceneActions?.execute?.('demoParabolicLiftAndSeat', { arcHeightM: p.arcHeightM || 4.3, targetX: 0, targetZ: 4.8, targetSupportY: 0, durSec: 16.0 });
        }
        break;
      case 'TARGET_APPROACH_MICRO_SEAT':
      case 'PRECISION_TOUCHDOWN': {
        const landingType = resolveLandingTargetType(st, p.toSlot);
        if (compiled?.traits?.rigging?.hasFlippers) actuators.startFlippers(0, 1.0);
        audioCues.play(landingType === 'trailer' ? 'steel_bolster_graze' : 'air_suspension_hiss', { massKg });
        sceneActions?.execute?.('transportPrecisionSetDown', { rigId: p.toSlot || null, targetType: landingType, durSec: landingType === 'trailer' ? 10.5 : 5.2 });
        break;
      }
      case 'TARGET_LOCK_AND_STS_RELEASE':
        if (p.lockTargetRigId) actuators.scheduleStaggeredTrailerLocks({ rigId: p.lockTargetRigId, targetLocked: true, staggerSec: 0.22 });
        actuators.startStsLock(false, 0.75);
        actuators.startFlippers(p.flippersTargetDeg ?? 180, 1.2);
        sceneActions?.execute?.('demoStsReleaseSpreader', { durSec: 3.0 });
        break;
      case 'TARGET_LOCK_AND_SLACK_OFF':
      case 'TAIL_HOOK_SLACK_OFF':
        if (p.lockTargetRigId) actuators.scheduleStaggeredTrailerLocks({ rigId: p.lockTargetRigId, targetLocked: true, staggerSec: 0.22 });
        sceneActions?.execute?.('transportSmoothSetDown', { durSec: 3.5 });
        break;
      case 'WIND_GUST_STABILITY':
        sceneActions?.execute?.('setWeatherAndSway', { windMs: p.windMs || 16, gust: true, rainMmH: p.rainMmH || 20, rampSec: 2.2 });
        break;
      case 'WIND_AND_CABLE_EVENT':
        sceneActions?.execute?.('setWeatherAndSway', { windMs: p.windMs || 19, gust: true, rainMmH: p.rainMmH || 45, rampSec: 2.0 });
        physicsAdapter.triggerOpenYardCableEvent();
        break;
      case 'DUAL_LIFT_CLEAR':
      case 'UPEND_0_TO_90_TAIL_CLEAR':
        sceneActions?.execute?.('trialLift', { durationSec: 3.0 });
        break;
      default:
        break;
    }
    return true;
  };

  const step = (dt = 1 / 60, timeSec = 0) => {
    const safeDt = Math.max(0.001, Math.min(0.05, dt));
    const actState = actuators.step(safeDt);

    if (pendingFlipperRetractSec > 0) {
      pendingFlipperRetractSec -= safeDt;
      if (pendingFlipperRetractSec <= 0) {
        pendingFlipperRetractSec = -1;
        actuators.startFlippers(180, 1.2);
      }
    }
    if (pendingJammedReleaseSec > 0) {
      pendingJammedReleaseSec -= safeDt;
      if (pendingJammedReleaseSec <= 0) {
        pendingJammedReleaseSec = -1;
        actuators.scheduleStaggeredTrailerLocks({ rigId: 'A', targetLocked: false, staggerSec: 0.08 });
      }
    }

    if (compiled?.phases?.length && Number.isFinite(timeSec)) {
      let idx = activePhaseIdx;
      while (idx + 1 < compiled.phases.length && timeSec >= (compiled.phases[idx + 1].preRollTriggerSec ?? compiled.phases[idx + 1].tStart)) idx++;
      if (idx !== activePhaseIdx && compiled.phases[idx]) {
        activePhaseIdx = idx;
        executePhase(compiled.phases[idx]);
      }
    }
    const phyNow = getPhy?.();
    if (phyNow?._demoMotionPhase === 'sts_dock_lock_stow' && compiled?.phases?.length) {
      const lockPh = compiled.phases.find((p) => p.actionType === 'STS_LOCK_AND_FLIPPERS_RETRACT');
      if (lockPh) activePhase = lockPh;
    }
    return { activePhase, activePhaseIdx, actState };
  };

  const getCurrentShotOverride = ({ userOverriding = false } = {}) => {
    if (!activePhase?.cameraShot) return null;
    const st = getState?.() || {};
    return resolveDemoShotCue(activePhase.cameraShot, {
      state: st, phy: getPhy?.() || null, layout: getCachedTransferLayout(st),
      phaseParams: activePhase.params, userOverriding
    });
  };

  const getThrottledCaption = (isVi = true, nowMs = Date.now()) => {
    if (!activePhase) return null;
    if (nowMs - lastCaptionEmitMs < 100) return null;
    lastCaptionEmitMs = nowMs;
    return isVi ? activePhase.captionVi : activePhase.captionEn;
  };

  const jumpToPhaseByAct = (actIndex) => {
    if (!compiled?.phases?.length) return null;
    const idx = compiled.phases.findIndex((p) => p.actIndex === actIndex);
    if (idx < 0) return null;
    activePhaseIdx = idx;
    executePhase(compiled.phases[idx]);
    return compiled.phases[idx];
  };

  const stopAndRestore = () => {
    pendingJammedReleaseSec = -1;
    pendingFlipperRetractSec = -1;
    actuators.restoreSnapshot(preDemoActuatorSnap);
    physicsAdapter.restoreDemoContextAfterStop();
    preDemoActuatorSnap = null;
    activePhase = null;
    activePhaseIdx = -1;
  };

  const syncFromDirectorCue = (cue) => {
    if (!cue || !compiled?.traits) return false;
    const { cargo, rigging, source, target } = compiled.traits;
    const act = String(cue.action || '');
    const massKg = cargo.massKg || 24000;
    const matched = compiled.phases.find((p) => p.actIndex === (cue.chapter ?? 0)) || activePhase;
    if (matched) activePhase = matched;
    if (act === 'demoStsDockContainer' && rigging.hasFlippers) { actuators.setStsLandedAmber(false); actuators.startFlippers(0, 1.2); }
    else if (act === 'demoStsReleaseSpreader' && rigging.hasFlippers) { actuators.startStsLock(false, 0.75); actuators.startFlippers(180, 1.2); }
    else if (act === 'transportUnlockTwistlocks' && source.hasTrailerTwistlocks) {
      const rigSt = getWin?.()?.__SAFELIFT_TWISTLOCK_INTERLOCK__?.getState?.()?.rigs?.[cue.params?.rigId || 'A'];
      if (rigSt && rigSt.status === 'LOCKED') actuators.scheduleStaggeredTrailerLocks({ rigId: cue.params?.rigId || 'A', targetLocked: false, staggerSec: 0.22 });
    }
    else if (act === 'transportParabolicTransferCycle' || act === 'demoParabolicLiftAndSeat') {
      if (rigging.hasFlippers) { actuators.startStsLock(true, 0.85); pendingFlipperRetractSec = 0.72; }
      if (rigging.hasRamshornSwivel) actuators.startRamshornSwivel(90, 2.4);
      audioCues.play('air_suspension_hiss', { massKg });
    } else if (act === 'pretension' || act === 'pretensionSmooth') audioCues.play('sling_tension_creak');
    else if (act === 'transportPrecisionSetDown' && target.has3DofSuspension) audioCues.play('air_suspension_hiss', { massKg });
    return true;
  };

  return {
    prepareForStart, executePhase, syncFromDirectorCue, step, jumpToPhaseByAct,
    getCurrentShotOverride, getThrottledCaption, stopAndRestore,
    resolveHudChapters: (baseChapters) => buildTraitAwareHudChapters(baseChapters, getState?.()),
    getCompiled: () => compiled,
    getActivePhase: () => activePhase,
    getAudioCues: () => audioCues,
    getActuators: () => actuators,
    getPhysicsAdapter: () => physicsAdapter
  };
}
