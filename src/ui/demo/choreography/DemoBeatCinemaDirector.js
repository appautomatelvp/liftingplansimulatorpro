// @purpose: Đạo diễn điện ảnh khớp nhịp Beat nhạc & thích ứng 100% mọi tổ hợp Random (Frustum-Fit 1.28x chống cắt cụt, giữ cảnh >=2.8s, Beat-Drop & Subtle Bass Dolly)
import { resolveSimulationTraits } from '../../../core/demo/EntityTraitRegistry.js';

export const MIN_SHOT_HOLD_SEC = 2.8;
export const WIDE_FRUSTUM_MARGIN = 1.28;
export const MAX_BEAT_WAIT_SEC = 1.6;
export const MAX_CINEMA_YAW_RATE = 0.22;

const WIDE_SHOT_IDS = new Set([
  'ESTABLISHING_HERO', 'PARABOLIC_CHASE', 'STORM_DRAMATIC', 'DEPARTURE_PULLBACK'
]);

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

/** Computes exact camera distance so the entire assembly BoundingSphere fits 100% inside 1920x1080 with safety margin. */
export function computeFullAssemblyFrustumDistance({
  sphereRadius = 8.0,
  fovDeg = 45,
  aspect = 16 / 9,
  margin = WIDE_FRUSTUM_MARGIN
} = {}) {
  const r = Math.max(2.0, Number(sphereRadius) || 8.0);
  const vFovRad = clamp((Number(fovDeg) || 45) * (Math.PI / 180), 0.35, 1.45);
  const asp = clamp(Number(aspect) || (16 / 9), 0.75, 2.5);
  const hFovRad = 2 * Math.atan(Math.tan(vFovRad * 0.5) * asp);
  const limHalfFov = Math.min(vFovRad, hFovRad) * 0.5;
  const sinHalf = Math.max(0.18, Math.sin(limHalfFov));
  return +((r * Math.max(1.1, Number(margin) || WIDE_FRUSTUM_MARGIN)) / sinHalf).toFixed(3);
}

/** Resolves 100% trait-adaptive climax, special highlights & dolly sensitivity for ANY random combo. */
export function resolveAdaptiveCinemaProfile(snapshotOrTraits = {}) {
  const traits = snapshotOrTraits?.cargo && snapshotOrTraits?.rigging
    ? snapshotOrTraits
    : resolveSimulationTraits(snapshotOrTraits);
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
    branch,
    climaxType,
    allowBeatDropCableCut: climaxType === 'BEAT_DROP_XPBD_CABLE_SNAP',
    usesChassisLanding7Phase: Boolean(target.active || source.active),
    sloshSmoothFactor: isTank ? 0.60 : 1.0,
    beatDollyStrength: isTank ? 0.018 : 0.042,
    highlights: Object.freeze(highlights)
  });
}

export function createDemoBeatCinemaDirector({
  minHoldSec = MIN_SHOT_HOLD_SEC,
  frustumMargin = WIDE_FRUSTUM_MARGIN,
  maxBeatWaitSec = MAX_BEAT_WAIT_SEC
} = {}) {
  const holdFloor = Math.max(2.8, Number(minHoldSec) || MIN_SHOT_HOLD_SEC);
  let activeShotId = 'ESTABLISHING_HERO';
  let queuedShotId = null;
  let queuedWaitSec = 0;
  let holdElapsedSec = 0;
  let smoothBass = 0;
  let totalCuts = 0;
  let profile = resolveAdaptiveCinemaProfile({});

  const _out = {
    shotId: 'ESTABLISHING_HERO',
    didCut: false,
    beatDollyScale: 1.0,
    minWideDistM: 18.0,
    yawRateLimit: MAX_CINEMA_YAW_RATE,
    isWideShot: true
  };

  const reset = (snapshotOrTraits = {}) => {
    profile = resolveAdaptiveCinemaProfile(snapshotOrTraits);
    activeShotId = 'ESTABLISHING_HERO';
    queuedShotId = null;
    queuedWaitSec = 0;
    holdElapsedSec = 0;
    smoothBass = 0;
    totalCuts = 0;
    return profile;
  };

  const step = ({
    dt = 1 / 60,
    desiredShotId = null,
    beat = null,
    sphereRadius = 8.0,
    fovDeg = 45,
    aspect = 16 / 9,
    userOverriding = false
  } = {}) => {
    const safeDt = clamp(Number(dt) || (1 / 60), 0.001, 0.05);
    holdElapsedSec += safeDt;

    const bass = clamp(Number(beat?.bass) || 0, 0, 1);
    const isStrongBeat = Boolean(beat?.isBeatHit || bass >= 0.58 || Number(beat?.energy) >= 0.72);
    smoothBass += (bass - smoothBass) * (1 - Math.exp(-6.0 * safeDt));

    if (desiredShotId && desiredShotId !== activeShotId) {
      if (queuedShotId !== desiredShotId) {
        queuedShotId = desiredShotId;
        queuedWaitSec = 0;
      } else if (holdElapsedSec >= holdFloor) {
        queuedWaitSec += safeDt;
      }
    } else if (desiredShotId === activeShotId) {
      queuedShotId = null;
      queuedWaitSec = 0;
    }

    let didCut = false;
    if (!userOverriding && queuedShotId && holdElapsedSec >= holdFloor) {
      if (isStrongBeat || queuedWaitSec >= maxBeatWaitSec) {
        activeShotId = queuedShotId;
        queuedShotId = null;
        queuedWaitSec = 0;
        holdElapsedSec = 0;
        totalCuts += 1;
        didCut = true;
      }
    }

    const isWide = WIDE_SHOT_IDS.has(activeShotId);
    const minWideDistM = isWide
      ? computeFullAssemblyFrustumDistance({ sphereRadius, fovDeg, aspect, margin: frustumMargin })
      : 0;
    const beatDollyScale = userOverriding ? 1.0 : +(1.0 - smoothBass * profile.beatDollyStrength).toFixed(4);

    _out.shotId = activeShotId;
    _out.didCut = didCut;
    _out.beatDollyScale = beatDollyScale;
    _out.minWideDistM = minWideDistM;
    _out.yawRateLimit = MAX_CINEMA_YAW_RATE;
    _out.isWideShot = isWide;
    return _out;
  };

  const shouldTriggerDropClimax = (beat = null) => {
    if (!profile.allowBeatDropCableCut) return false;
    return Boolean(beat?.isBeatHit && (Number(beat?.bass) || 0) >= 0.50);
  };

  return {
    reset,
    step,
    shouldTriggerDropClimax,
    getProfile: () => profile,
    getState: () => ({
      activeShotId, queuedShotId, holdElapsedSec: +holdElapsedSec.toFixed(2),
      totalCuts, minHoldSec: holdFloor, climaxType: profile.climaxType
    })
  };
}
