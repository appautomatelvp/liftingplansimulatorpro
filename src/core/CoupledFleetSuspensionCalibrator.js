// @purpose: Bộ hiệu chỉnh thuần SI cho độ nhún đầm nguyên khối Rơ-moóc (12-28 mm, zeta=0.78) & phản lực mâm kéo Fifth-Wheel cầu sau Đầu kéo (10-20 mm)
import { TRAILER_SUSPENSION_DEFAULTS } from './TrailerSuspensionPhysics.js';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

export const COUPLED_FLEET_SUSPENSION_PROFILE = Object.freeze({
  naturalFreqHz: 1.42,
  dampingRatio: 0.78,
  reboundDampingRatio: 1.08,
  mmPerTonne: 1.18
});

/** Inverts 2-slope air-bellows static curve (-heaveM -> effective load in tonnes). */
export function invertSuspensionHeaveToLoadT(heaveY = 0, mmPerTonne = TRAILER_SUSPENSION_DEFAULTS.mmPerTonne) {
  const mmPerT = Math.max(0.8, Number(mmPerTonne) || TRAILER_SUSPENSION_DEFAULTS.mmPerTonne);
  const compMm = Math.max(0, -(Number(heaveY) || 0) * 1000);
  if (compMm <= 0.05) return 0;
  const softT = TRAILER_SUSPENSION_DEFAULTS.preloadSoftZoneT;
  const softK = TRAILER_SUSPENSION_DEFAULTS.preloadSoftFactor;
  const softKneeMm = softT * mmPerT * softK;
  if (compMm <= softKneeMm) {
    return clamp(compMm / (mmPerT * softK), 0, softT);
  }
  return clamp(softT + (compMm - softKneeMm) / mmPerT, 0, TRAILER_SUSPENSION_DEFAULTS.maxLoadT);
}

/**
 * Pure-SI coupled tractor Fifth-Wheel squat:
 * Rear drive axles squat smoothly (10-20 mm under 16-30t cargo) and front steer springs absorb ~26% pitch transfer,
 * while all tractor and trailer wheels remain locked on ground plane Y = 0.000 m.
 */
export function computeCoupledTractorSquatSI(trState = null, { wheelbaseWorldM = 3.6 } = {}) {
  const mmPerT = Math.max(0.8, Number(trState?.mmPerTonne) || TRAILER_SUSPENSION_DEFAULTS.mmPerTonne);
  const liveHeaveM = Number(trState?.heaveY);
  const fallbackLoadT = Math.max(0, Number(trState?.targetLoadT) || 0)
    + Math.max(0, (Number(trState?.spreaderSeatedMassKg) || 0) / 1000) * TRAILER_SUSPENSION_DEFAULTS.spreaderStiffnessFactor;
  const liveLoadT = Number.isFinite(liveHeaveM) ? invertSuspensionHeaveToLoadT(liveHeaveM, mmPerT) : fallbackLoadT;
  const lenM = Math.max(6.0, Number(trState?.trailerLengthM) || 12.2);
  const cogShift = clamp((Number(trState?.cogOffsetXM) || 0) / lenM, -0.25, 0.25);
  const fifthWheelReactionT = liveLoadT * (0.42 + cogShift * 0.35);
  const rearSquatWorldM = liveLoadT <= 0.1
    ? 0
    : -clamp(fifthWheelReactionT * 0.00148, 0.003, 0.022);
  const frontSquatWorldM = +(rearSquatWorldM * 0.26).toFixed(5);
  const wb = Math.max(2.2, Number(wheelbaseWorldM) || 3.6);
  const pitchRad = Math.asin(clamp((rearSquatWorldM - frontSquatWorldM) / wb, -0.035, 0.01));
  return {
    liveLoadT: +liveLoadT.toFixed(3),
    fifthWheelReactionT: +fifthWheelReactionT.toFixed(3),
    rearSquatWorldM: +rearSquatWorldM.toFixed(5),
    frontSquatWorldM,
    pitchRad
  };
}
