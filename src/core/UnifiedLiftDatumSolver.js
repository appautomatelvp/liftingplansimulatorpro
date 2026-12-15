// @purpose: Bộ giải điểm nâng thống nhất Cargo-Centric chuẩn SI (đồng nhất chuyển động kiện hàng giữa Hook, STS Direct, STS+OHF & STS Cable, 0 DOM/Three.js)
import { OHF_STACK_HEIGHT_M, isStsOhfActive } from './OhfSpecs.js';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

export const LIFT_DATUM_DEFAULTS = Object.freeze({
  stsHalfHeightM: 0.34,
  stsStructuralH: 0.68,
  stsHeadblockDropGapM: 0.22,
  ohfStackHeightM: OHF_STACK_HEIGHT_M,
  defaultTrolleyHeightM: 28.0,
  baseHoistSpeedMps: 0.85,
  hookMasterOffsetM: 0.56
});

/** Resolves unified rigging datum mode from simulation state. */
export function resolveLiftDatumMode(state = {}) {
  const beamType = String(state?.beamType || 'none');
  if (beamType === 'container_spreader' || beamType === 'sts_spreader') {
    const family = String(state?.stsFleetFamily || '');
    const attach = String(state?.stsAttachMode || 'direct');
    if (family === 'hook_beam') return 'hook_beam';
    if (attach === 'cable') return 'sts_cable';
    if (attach === 'ohf' || isStsOhfActive(state)) return 'sts_ohf';
    return 'sts_direct';
  }
  return 'hook';
}

/**
 * Computes exact vertical distance from cargo roof up to the primary control point
 * so `controlY = baseSupportY + targetLiftY + cargoH + stackOffsetM`.
 */
export function computeControlOffsetAboveRoof({
  mode = 'hook',
  riggingStackH = 3.2,
  cableDropH = 2.0,
  spreaderHalfH = LIFT_DATUM_DEFAULTS.stsHalfHeightM,
  headblockDropGap = LIFT_DATUM_DEFAULTS.stsHeadblockDropGapM
} = {}) {
  const halfH = Math.max(0.2, Number(spreaderHalfH) || LIFT_DATUM_DEFAULTS.stsHalfHeightM);
  const hbGap = Math.max(0.1, Number(headblockDropGap) || LIFT_DATUM_DEFAULTS.stsHeadblockDropGapM);
  if (mode === 'sts_direct') return halfH + hbGap;
  if (mode === 'sts_ohf') return LIFT_DATUM_DEFAULTS.ohfStackHeightM + halfH + hbGap;
  if (mode === 'sts_cable' || mode === 'hook_beam') {
    return Math.max(0.35, Number(cableDropH) || 2.0) + halfH + hbGap;
  }
  return Math.max(0.4, Number(riggingStackH) || 3.2);
}

/**
 * Cargo-Centric Forward Solver:
 * Takes unified cargo clearance `targetLiftY` above `baseSupportY` and computes exact SI elevations
 * for cargo, spreader twistlocks, OHF, pad-eyes, headblock, trolley ropes and unified `hookY`.
 *
 * Safety interlock: in `sts_direct` / `sts_ohf`, when `stsTwistlocksLocked === false` (0 deg),
 * hoisting raises ONLY the empty spreader/OHF; cargo remains stationary on `baseSupportY`.
 */
export function solveLiftDatumFromCargoBottom({
  mode = 'hook',
  baseSupportY = 0,
  targetLiftY = 0,
  cargoH = 2.591,
  riggingStackH = 3.2,
  cableDropH = 2.0,
  spreaderHalfH = LIFT_DATUM_DEFAULTS.stsHalfHeightM,
  spreaderStructuralH = LIFT_DATUM_DEFAULTS.stsStructuralH,
  headblockDropGap = LIFT_DATUM_DEFAULTS.stsHeadblockDropGapM,
  trolleyHeightY = LIFT_DATUM_DEFAULTS.defaultTrolleyHeightM,
  stsTwistlocksLocked = true
} = {}) {
  const supY = Number(baseSupportY) || 0;
  const H = Math.max(0.25, Number(cargoH) || 2.591);
  const liftY = Math.max(0, Number(targetLiftY) || 0);
  const halfH = Math.max(0.2, Number(spreaderHalfH) || LIFT_DATUM_DEFAULTS.stsHalfHeightM);
  const structH = Math.max(halfH * 2, Number(spreaderStructuralH) || LIFT_DATUM_DEFAULTS.stsStructuralH);
  const hbGap = Math.max(0.1, Number(headblockDropGap) || LIFT_DATUM_DEFAULTS.stsHeadblockDropGapM);
  const trolleyY = Math.max(supY + H + 4.0, Number(trolleyHeightY) || LIFT_DATUM_DEFAULTS.defaultTrolleyHeightM);

  const isDirectLockMode = mode === 'sts_direct' || mode === 'sts_ohf';
  const cargoDetached = isDirectLockMode && stsTwistlocksLocked === false;
  const cargoBottomY = cargoDetached ? supY : (supY + liftY);
  const cargoCenterY = cargoBottomY + H * 0.5;
  const cargoRoofY = cargoBottomY + H;
  const targetRoofY = supY + liftY + H;

  if (mode === 'sts_direct') {
    const spreaderTwistlockY = targetRoofY;
    const spreaderCenterY = spreaderTwistlockY + halfH;
    const headblockY = spreaderTwistlockY + structH + hbGap;
    const hookY = spreaderCenterY + hbGap;
    return {
      mode, baseSupportY: supY, targetLiftY: liftY, cargoDetached,
      cargoBottomY, cargoCenterY, cargoRoofY,
      spreaderTwistlockY, spreaderCenterY, ohfBottomTwistlockY: null,
      spreaderPadeyeY: spreaderCenterY, headblockY, hookY,
      trolleyRopeLengthM: Math.max(0.5, trolleyY - headblockY)
    };
  }

  if (mode === 'sts_ohf') {
    const ohfBottomTwistlockY = targetRoofY;
    const spreaderTwistlockY = ohfBottomTwistlockY + LIFT_DATUM_DEFAULTS.ohfStackHeightM;
    const spreaderCenterY = spreaderTwistlockY + halfH;
    const headblockY = spreaderTwistlockY + structH + hbGap;
    const hookY = spreaderCenterY + hbGap;
    return {
      mode, baseSupportY: supY, targetLiftY: liftY, cargoDetached,
      cargoBottomY, cargoCenterY, cargoRoofY,
      spreaderTwistlockY, spreaderCenterY, ohfBottomTwistlockY,
      spreaderPadeyeY: spreaderCenterY, headblockY, hookY,
      trolleyRopeLengthM: Math.max(0.5, trolleyY - headblockY)
    };
  }

  if (mode === 'sts_cable' || mode === 'hook_beam') {
    const drop = Math.max(0.35, Number(cableDropH) || 2.0);
    const spreaderPadeyeY = targetRoofY + drop;
    const spreaderCenterY = spreaderPadeyeY + halfH;
    const spreaderTwistlockY = spreaderCenterY - halfH;
    const headblockY = spreaderTwistlockY + structH + hbGap;
    const hookY = spreaderCenterY + hbGap;
    return {
      mode, baseSupportY: supY, targetLiftY: liftY, cargoDetached: false,
      cargoBottomY, cargoCenterY, cargoRoofY,
      spreaderTwistlockY, spreaderCenterY, ohfBottomTwistlockY: null,
      spreaderPadeyeY, headblockY, hookY,
      trolleyRopeLengthM: Math.max(0.5, trolleyY - headblockY)
    };
  }

  const stackH = Math.max(0.4, Number(riggingStackH) || 3.2);
  const hookY = targetRoofY + stackH;
  return {
    mode: 'hook', baseSupportY: supY, targetLiftY: liftY, cargoDetached: false,
    cargoBottomY, cargoCenterY, cargoRoofY,
    spreaderTwistlockY: null, spreaderCenterY: null, ohfBottomTwistlockY: null,
    spreaderPadeyeY: null, headblockY: null, hookY,
    trolleyRopeLengthM: Math.max(0.5, trolleyY - hookY)
  };
}

/** Inverse Solver: converts control elevation (`hookY`) back to cargo lift clearance. */
export function solveCargoBottomFromControlY({
  mode = 'hook',
  controlY = 6.0,
  baseSupportY = 0,
  cargoH = 2.591,
  riggingStackH = 3.2,
  cableDropH = 2.0,
  spreaderHalfH = LIFT_DATUM_DEFAULTS.stsHalfHeightM,
  headblockDropGap = LIFT_DATUM_DEFAULTS.stsHeadblockDropGapM,
  stsTwistlocksLocked = true
} = {}) {
  const supY = Number(baseSupportY) || 0;
  const H = Math.max(0.25, Number(cargoH) || 2.591);
  const offset = computeControlOffsetAboveRoof({ mode, riggingStackH, cableDropH, spreaderHalfH, headblockDropGap });
  const targetLiftY = Math.max(0, (Number(controlY) || 0) - supY - H - offset);
  const detached = (mode === 'sts_direct' || mode === 'sts_ohf') && stsTwistlocksLocked === false;
  return {
    targetLiftY,
    cargoBottomY: detached ? supY : (supY + targetLiftY),
    cargoDetached: detached
  };
}

/**
 * Recalibrates `hookY` when switching between Hook / STS Direct / STS+OHF / STS Cable
 * so the cargo maintains the EXACT same elevation (`0.000 m` jump).
 */
export function recalibrateControlYOnModeSwitch({
  toMode = 'sts_direct',
  currentCargoBottomY = 0,
  baseSupportY = 0,
  cargoH = 2.591,
  riggingStackH = 3.2,
  cableDropH = 2.0,
  spreaderHalfH = LIFT_DATUM_DEFAULTS.stsHalfHeightM,
  headblockDropGap = LIFT_DATUM_DEFAULTS.stsHeadblockDropGapM,
  stsTwistlocksLocked = true
} = {}) {
  const supY = Number(baseSupportY) || 0;
  const liftY = Math.max(0, (Number(currentCargoBottomY) || 0) - supY);
  return solveLiftDatumFromCargoBottom({
    mode: toMode, baseSupportY: supY, targetLiftY: liftY, cargoH,
    riggingStackH, cableDropH, spreaderHalfH, headblockDropGap, stsTwistlocksLocked
  });
}

/**
 * Uniform S-Curve rate-limited lift velocity shared by BOTH Hook and STS Spreader
 * (`0.85 m/s * speedScale`), ensuring identical cargo acceleration & vertical speed.
 */
export function stepUniformSCurveLiftY({
  currentLiftY = 0,
  targetLiftY = 0,
  dt = 1 / 60,
  speedScale = 1.0,
  maxSpeedMps = LIFT_DATUM_DEFAULTS.baseHoistSpeedMps,
  rampBandM = 0.45
} = {}) {
  const safeDt = clamp(Number(dt) || (1 / 60), 0.001, 0.05);
  const cur = Number(currentLiftY) || 0;
  const tgt = Math.max(0, Number(targetLiftY) || 0);
  const err = tgt - cur;
  if (Math.abs(err) <= 1e-4) return { nextLiftY: tgt, velocityMps: 0, arrived: true };
  const vmax = Math.max(0.05, (Number(maxSpeedMps) || LIFT_DATUM_DEFAULTS.baseHoistSpeedMps) * Math.max(0.1, Number(speedScale) || 1.0));
  const band = rampBandM === 0 ? 0 : Math.max(0.001, Number(rampBandM) || 0.45);
  let speed = vmax;
  if (band > 0 && Math.abs(err) < band) {
    const u = clamp(Math.abs(err) / band, 0.12, 1.0);
    speed = vmax * Math.max(0.18, u * u * (3 - 2 * u));
  }
  const maxStep = speed * safeDt;
  const step = clamp(err, -maxStep, maxStep);
  const nextLiftY = cur + step;
  return { nextLiftY, velocityMps: step / safeDt, arrived: Math.abs(tgt - nextLiftY) <= 1e-4 };
}
