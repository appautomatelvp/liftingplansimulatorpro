// @purpose: Đạo diễn Studio Cinema khớp Beat nhạc thực (80-85% Bao Quát Toàn Cảnh đảo hướng 45-120°, tối đa 20% Trung Cận thoáng >=4.2m, 6 phong cách × 360° Raycast)
import { resolveSimulationTraits } from '../../../core/demo/EntityTraitRegistry.js';
import { isWideOverviewMovement } from '../../../core/demo/StudioDirectorArchetypes.js';
import { getMusicalClockState, MEASURED_TRACK_SPEC } from '../../../core/demo/DemoBeatGridSpec.js';
import { createBeatSyncedShotSequencer } from '../studio/BeatSyncedShotSequencer.js';

export const MIN_SHOT_HOLD_SEC = 2.4;
export const WIDE_FRUSTUM_MARGIN = 1.24;
export const MAX_BEAT_WAIT_SEC = 1.6;
export const MAX_CINEMA_YAW_RATE = 0.22;

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

export function computeFullAssemblyFrustumDistance({ sphereRadius = 8.0, fovDeg = 45, aspect = 16 / 9, margin = 1.24 } = {}) {
  const r = Math.max(2.0, Number(sphereRadius) || 8.0);
  const vFov = clamp((Number(fovDeg) || 45) * (Math.PI / 180), 0.35, 1.45);
  const hFov = 2 * Math.atan(Math.tan(vFov * 0.5) * clamp(Number(aspect) || (16 / 9), 0.75, 2.5));
  return +((r * Math.max(1.1, Number(margin) || 1.24)) / Math.max(0.18, Math.sin(Math.min(vFov, hFov) * 0.5))).toFixed(3);
}

export function resolveAdaptiveCinemaProfile(snapshotOrTraits = {}) {
  const traits = snapshotOrTraits?.cargo && snapshotOrTraits?.rigging ? snapshotOrTraits : resolveSimulationTraits(snapshotOrTraits);
  const { cargo, rigging, source, target, branch } = traits;
  const isStsTruck = (branch === 'A_STS_DIRECT' || branch === 'B_STS_OHF') && (source.hasTrailerTwistlocks || target.hasTrailerTwistlocks);
  const isOpenYardSafe = !source.active && !target.active;
  const isTank = cargo.cargoClass === 'iso_tank' || cargo.sloshSensitive;
  const isOhfOog = branch === 'B_STS_OHF' || cargo.hasOog;
  const isTipper = Boolean(source.hasTipperHydraulics || target.hasTipperHydraulics);

  let climaxType = 'ACTIVE_ANTI_SWAY_STORM';
  if (isStsTruck) climaxType = 'JAMMED_CORNER_RR_AND_7PHASE_LANDING';
  else if (isOpenYardSafe && rigging.hasFlexibleSlings && !isTank) climaxType = 'BEAT_DROP_XPBD_CABLE_SNAP';
  else if (branch === 'D_DUAL_HOOK_UPEND') climaxType = 'DUAL_HOOK_90DEG_UPEND';

  const highlights = [];
  if (isTipper) highlights.push('TIPPER_ZERO_DEG_VERIFY');
  if (isOhfOog) highlights.push('OHF_2M_HEADROOM_SHOWCASE');
  if (isTank) highlights.push('TANK_ANTI_SLOSH_SMOOTH_GLIDE');
  if (isStsTruck) highlights.push('STAGGERED_UNLOCK_AND_CHASSIS_LANDING_7P');
  if (climaxType === 'BEAT_DROP_XPBD_CABLE_SNAP') highlights.push('OPEN_YARD_DROP_CABLE_CUT_6DOF');
  if (rigging.hasRamshornSwivel) highlights.push('RAMSHORN_SWIVEL_ALIGNMENT');
  if (!highlights.length) highlights.push('QUAYSIDE_SOP_SHOWCASE');

  return Object.freeze({
    branch, climaxType, allowBeatDropCableCut: climaxType === 'BEAT_DROP_XPBD_CABLE_SNAP',
    usesChassisLanding7Phase: Boolean(target.active || source.active),
    sloshSmoothFactor: isTank ? 0.60 : 1.0, beatDollyStrength: isTank ? 0.008 : 0.014,
    highlights: Object.freeze(highlights)
  });
}

export function createDemoBeatCinemaDirector({ minHoldSec = MIN_SHOT_HOLD_SEC, frustumMargin = WIDE_FRUSTUM_MARGIN, maxBeatWaitSec = MAX_BEAT_WAIT_SEC } = {}) {
  const holdFloor = Math.max(2.0, Number(minHoldSec) || MIN_SHOT_HOLD_SEC);
  const sequencer = createBeatSyncedShotSequencer();
  let profile = resolveAdaptiveCinemaProfile({});
  let activeShotId = 'FULL_RIG_HERO_CONTEXT', queuedShotId = null, queuedWaitSec = 0, holdElapsedSec = 0, smoothBass = 0;
  let lastTelemetry = null;
  const _out = { shotId: 'FULL_RIG_HERO_CONTEXT', didCut: false, beatDollyScale: 1.0, minWideDistM: 18.0, yawRateLimit: MAX_CINEMA_YAW_RATE, isWideShot: true, mode: 'HERO_WIDE_ESTABLISHING', fovDeg: 46 };

  const reset = (snapshotOrTraits = {}, opts = {}) => {
    profile = resolveAdaptiveCinemaProfile(snapshotOrTraits);
    const res = sequencer.reset(snapshotOrTraits, opts);
    activeShotId = res.shotPlan?.shots?.[0]?.anchorId || 'FULL_RIG_HERO_CONTEXT';
    queuedShotId = null; queuedWaitSec = 0; holdElapsedSec = 0; smoothBass = 0; lastTelemetry = null;
    return profile;
  };

  const step = ({ dt = 1 / 60, desiredShotId = null, beat = null, sphereRadius = 8.0, fovDeg = 42, aspect = 16 / 9, userOverriding = false, durationSec = MEASURED_TRACK_SPEC.durationSec } = {}) => {
    const safeDt = clamp(Number(dt) || (1 / 60), 0.001, 0.05);
    holdElapsedSec += safeDt;
    const bass = clamp(Number(beat?.bass) || 0, 0, 1);
    smoothBass += (bass - smoothBass) * (1 - Math.exp(-6.0 * safeDt));
    const hasTrackTime = Number.isFinite(beat?.timeSec) && beat.timeSec > 0;
    const clk = getMusicalClockState(beat?.timeSec || 0, durationSec);
    const isStrongBeat = hasTrackTime ? clk.isStrongBeatWindow : Boolean(beat?.isBeatHit || bass >= 0.58 || Number(beat?.energy) >= 0.72);
    if (desiredShotId && desiredShotId !== activeShotId) {
      if (queuedShotId !== desiredShotId) { queuedShotId = desiredShotId; queuedWaitSec = 0; }
      else if (holdElapsedSec >= holdFloor) queuedWaitSec += safeDt;
    } else if (desiredShotId === activeShotId) { queuedShotId = null; queuedWaitSec = 0; }
    let didCut = false;
    if (!userOverriding && queuedShotId && holdElapsedSec >= holdFloor && (isStrongBeat || (!hasTrackTime && queuedWaitSec >= maxBeatWaitSec))) {
      activeShotId = queuedShotId; holdElapsedSec = 0; queuedShotId = null; queuedWaitSec = 0; didCut = true;
    }
    const isWide = activeShotId === 'ESTABLISHING_HERO' || activeShotId === 'FULL_RIG_HERO_CONTEXT' || isWideOverviewMovement(lastTelemetry?.mode);
    _out.shotId = activeShotId; _out.didCut = didCut;
    _out.mode = isWide ? (lastTelemetry?.mode || 'HERO_WIDE_ESTABLISHING') : 'MOTIVATED_CLOSE';
    _out.isWideShot = isWide;
    _out.fovDeg = isWide ? clamp(fovDeg, 40, 48) : 36;
    _out.beatDollyScale = userOverriding ? 1.0 : +(1.0 - smoothBass * Math.min(0.015, profile.beatDollyStrength)).toFixed(4);
    _out.minWideDistM = isWide ? computeFullAssemblyFrustumDistance({ sphereRadius, fovDeg: _out.fovDeg, aspect, margin: frustumMargin }) : 0;
    _out.yawRateLimit = MAX_CINEMA_YAW_RATE;
    return _out;
  };

  const applyCameraFrame = (params = {}) => {
    const out = sequencer.applyCameraFrame(params);
    lastTelemetry = out;
    if (out?.shotId) activeShotId = out.shotId;
    return out;
  };

  return {
    reset, step, applyCameraFrame,
    syncFromCamera: (camera, controls) => sequencer.syncFromCamera(camera, controls),
    triggerImpactShake: (amp, durSec) => sequencer.triggerImpactShake(amp, durSec),
    shouldTriggerDropClimax: (beat = null) => profile.allowBeatDropCableCut && Boolean(beat?.isBeatHit && (Number(beat?.bass) || 0) >= 0.50),
    cycleArchetype: (opts) => sequencer.cycleArchetype(opts),
    setArchetype: (styleId, opts) => sequencer.setArchetype(styleId, opts),
    getActiveArchetype: () => sequencer.getActiveArchetype(),
    getSceneDna: () => sequencer.getSceneDna(),
    getShotPlan: () => sequencer.getShotPlan(),
    getActiveShotTelemetry: () => lastTelemetry,
    getProfile: () => profile,
    getCutLog: () => sequencer.getCutLog(),
    getLastEnvelope: () => sequencer.getLastEnvelope(),
    getQuadrantCounts: () => sequencer.getQuadrantCounts(),
    getState: () => ({ ...sequencer.getState(), minHoldSec: holdFloor, climaxType: profile.climaxType, lastFov: lastTelemetry?.fovDeg ?? 46, lastSurfaceClearanceM: lastTelemetry?.surfaceClearanceM ?? 0 })
  };
}
