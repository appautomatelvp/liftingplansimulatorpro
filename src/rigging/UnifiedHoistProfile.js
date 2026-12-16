// @purpose: Quy chuẩn tốc độ nâng/hạ theo tải trọng, khóa trần hành trình tời thực tế (maxCargoClearance = 18 m) và chống giật bắn cho mọi phương án cáp & STS Spreader
import { computeLoadCoupledHoistKinematics } from '../core/AerodynamicDragAndHoistInertiaSolver.js';

export const UNIFIED_BASE_HOIST_SPEED_MPS = 0.85;
export const STS_HEADBLOCK_GAP_M = 0.22;
export const DEFAULT_MAX_CARGO_CLEARANCE_M = 18.0;
export const HOIST_DECEL_BAND_M = 1.5;

function clampScale(scale) {
  const n = Number(scale);
  if (!Number.isFinite(n)) return 1.0;
  return Math.max(0.25, Math.min(2.0, n));
}

/**
 * Returns symmetrical up/down hoisting rate in m/s independent of cargo weight or spreader type.
 */
export function computeUnifiedHoistRates(speedScale = 1.0, opts = null) {
  const baseV = UNIFIED_BASE_HOIST_SPEED_MPS * clampScale(speedScale);
  if (opts?.suspendedMassKg > 0 && !opts.demoActive) {
    const k = computeLoadCoupledHoistKinematics({
      suspendedMassKg: opts.suspendedMassKg,
      ratedCapacityKg: opts.ratedCapacityKg || 45000,
      targetSpeedMps: baseV,
      currentSpeedMps: baseV,
      dt: 1 / 60
    });
    return { up: k.maxSpeedMps, down: k.maxSpeedMps, loadRatio: k.loadRatio, hoistAccelMps2: k.hoistAccelMps2 };
  }
  return { up: baseV, down: baseV };
}

/**
 * Computes realistic hoist ceiling limits based on crane/trolley height & rigging geometry
 * (default maxCargoClearance = 18.0 m — prevents runaway hoisting to 50-60 m).
 */
export function computeHoistCeilingLimits({ state = {}, phy = {} } = {}) {
  const isSts = state?.beamType === 'container_spreader' || state?.beamType === 'sts_spreader';
  const isDirect = isSts && (state?.stsAttachMode || 'direct') !== 'cable';
  const cargoH = Math.max(0.5, Number(state?.H) || 2.591);
  const lowerSpan = isDirect ? 0.34 : Math.max(0.5, Number(state?.lowerSlingLength) || 2.5);
  const upperSpan = isSts ? 1.8 : Math.max(0.5, Number(state?.upperSlingLength) || 3.5);

  const explicitTip = Number(state?.craneTipHeightM) || Number(state?.trolleyHeightM) || Number(phy?.craneTipY) || 0;
  const maxCargoClearance = Number(state?.maxCargoClearanceM) > 2
    ? Math.min(30.0, Number(state.maxCargoClearanceM))
    : DEFAULT_MAX_CARGO_CLEARANCE_M;

  const nominalMaxHookY = Math.min(28.0, maxCargoClearance + cargoH + lowerSpan + upperSpan);
  const maxHookY = explicitTip > 6 ? Math.min(nominalMaxHookY, Math.max(8.0, explicitTip - 1.5)) : nominalMaxHookY;
  return { maxCargoClearance, maxHookY, decelBandM: HOIST_DECEL_BAND_M };
}

/**
 * Advances hoist target Y with smooth ceiling deceleration (final 1.5 m) and automatic stop at maxHoistY.
 */
export function stepClampedHoistTarget({
  currentY = 4.0,
  hoistSpeed = 0,
  groundClearance = 0,
  maxCargoClearance = DEFAULT_MAX_CARGO_CLEARANCE_M,
  maxHookY = 24.0,
  minHookY = 0.8,
  dt = 1 / 60,
  suspendedMassKg = 0,
  ratedCapacityKg = 45000,
  currentWinchSpeedMps = null,
  demoActive = false
} = {}) {
  const dtSec = Math.max(1e-4, Number(dt) || 1 / 60);
  let v = Number(hoistSpeed) || 0;
  if (suspendedMassKg > 0 && !demoActive && Math.abs(v) > 1e-4) {
    const kin = computeLoadCoupledHoistKinematics({
      suspendedMassKg, ratedCapacityKg, targetSpeedMps: v,
      currentSpeedMps: Number.isFinite(currentWinchSpeedMps) ? currentWinchSpeedMps : v, dt: dtSec
    });
    v = kin.rampedSpeedMps;
  }
  if (v > 0) {
    const remClear = maxCargoClearance - (Number(groundClearance) || 0);
    const remHook = maxHookY - currentY;
    const rem = Math.min(remClear, remHook);
    if (rem <= 0.02) {
      return { nextY: Math.min(currentY, maxHookY), nextSpeed: 0, hitCeiling: true };
    }
    const decelFactor = Math.min(1.0, Math.max(0.08, rem / HOIST_DECEL_BAND_M));
    const effSpeed = v * decelFactor;
    const nextY = Math.min(maxHookY, currentY + effSpeed * dtSec);
    if (nextY >= maxHookY - 0.005 || rem - effSpeed * dtSec <= 0.015) {
      return { nextY: Math.min(maxHookY, nextY), nextSpeed: 0, hitCeiling: true };
    }
    return { nextY, nextSpeed: effSpeed, hitCeiling: false };
  }
  const nextY = Math.max(minHookY, Math.min(maxHookY, currentY + v * dtSec));
  return { nextY, nextSpeed: nextY <= minHookY + 1e-4 && v < 0 ? 0 : v, hitCeiling: false };
}

/**
 * Advances `currentY` toward `targetY` with strict rate cap `maxSpeedMps * dt` (zero teleport spikes).
 */
export function stepRateLimitedY(currentY, targetY, maxSpeedMps, dt = 1 / 60) {
  const stepMax = Math.max(0, Number(maxSpeedMps) || 0) * Math.max(1e-4, Number(dt) || 1 / 60);
  const delta = targetY - currentY;
  if (Math.abs(delta) <= stepMax) return targetY;
  return currentY + Math.sign(delta) * stepMax;
}

/**
 * Computes the next vertical coordinate for STS Spreader tracking trolley hook without gap or bounce.
 */
export function computeStsHeadblockFollow({
  hookPosY,
  beamY,
  roofContactY,
  maxSpeedMps,
  dt = 1 / 60
} = {}) {
  const headY = (Number(hookPosY) || 0) - STS_HEADBLOCK_GAP_M;
  const targetY = Math.max(Number(roofContactY) || 0, headY);
  const nextY = stepRateLimitedY(Number(beamY) || targetY, targetY, (Number(maxSpeedMps) || UNIFIED_BASE_HOIST_SPEED_MPS) * 1.05, dt);
  return Math.max(Number(roofContactY) || 0, nextY);
}

/**
 * Distributes static hoist & twistlock tensions for STS Direct when XPBD is bypassed cleanly.
 */
export function populateStsDirectTensions(cables, cargoWeightT = 20, gearWeightT = 9.5, carryingLoad = false) {
  if (!Array.isArray(cables) || !cables.length) return;
  const intactLegs = cables.filter((c) => c && c.role === 'leg' && !c.broken);
  const intactUppers = cables.filter((c) => c && c.role === 'upper' && !c.broken);
  const legShare = carryingLoad && intactLegs.length ? cargoWeightT / intactLegs.length : 0;
  const upShare = intactUppers.length ? ((carryingLoad ? cargoWeightT : 0) + gearWeightT) / intactUppers.length : 0;
  for (const c of cables) {
    if (!c || c.broken) continue;
    if (c.role === 'leg') {
      c.tensionT = legShare;
      c.slack = !carryingLoad;
    } else if (c.role === 'upper') {
      c.tensionT = upShare;
      c.slack = false;
    }
  }
}
