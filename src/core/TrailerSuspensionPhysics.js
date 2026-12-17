// @purpose: Lõi vật lý hệ thống treo khí nén & nhíp rơ-moóc 3-DOF (Heave + Pitch + Roll) chuẩn SI, cô lập từng xe A/B (0 DOM/Three.js)

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

export const TRAILER_SUSPENSION_DEFAULTS = Object.freeze({
  naturalFreqHz: 1.38,
  dampingRatio: 0.36,
  reboundDampingRatio: 1.00,
  mmPerTonne: 1.88,
  preloadSoftZoneT: 3.0,
  preloadSoftFactor: 1.65,
  spreaderStiffnessFactor: 0.60,
  maxLoadT: 58,
  maxStaticStrokeM: 0.095,
  maxDynamicStrokeM: 0.115,
  bumpStopStartM: 0.078,
  maxPitchRad: 0.028,
  maxRollRad: 0.032
});

function evalAirBellowsCurveM(loadT, mmPerT, maxSt) {
  const x = clamp(Number(loadT) || 0, 0, TRAILER_SUSPENSION_DEFAULTS.maxLoadT);
  const softT = TRAILER_SUSPENSION_DEFAULTS.preloadSoftZoneT;
  const softK = TRAILER_SUSPENSION_DEFAULTS.preloadSoftFactor;
  const mm = x <= softT ? x * mmPerT * softK : softT * mmPerT * softK + (x - softT) * mmPerT;
  return clamp(-mm / 1000, -maxSt, maxSt);
}

export function computeStaticSuspensionEqM(loadT, referenceLoadT = 0, opts = {}) {
  const mmPerT = Number(opts.mmPerTonne) || TRAILER_SUSPENSION_DEFAULTS.mmPerTonne;
  const maxSt = Number(opts.maxStaticStrokeM) || TRAILER_SUSPENSION_DEFAULTS.maxStaticStrokeM;
  const eq = evalAirBellowsCurveM(loadT, mmPerT, maxSt) - evalAirBellowsCurveM(referenceLoadT, mmPerT, maxSt);
  return eq === 0 ? 0 : clamp(eq, -maxSt, maxSt);
}

export function createTrailerSuspensionState({
  initialLoadT = 0,
  referenceLoadT = null,
  naturalFreqHz = TRAILER_SUSPENSION_DEFAULTS.naturalFreqHz,
  dampingRatio = TRAILER_SUSPENSION_DEFAULTS.dampingRatio,
  reboundDampingRatio = TRAILER_SUSPENSION_DEFAULTS.reboundDampingRatio,
  mmPerTonne = TRAILER_SUSPENSION_DEFAULTS.mmPerTonne,
  trailerLengthM = 12.2,
  trailerWidthM = 2.438,
  datum = 'relative'
} = {}) {
  const initT = clamp(Number(initialLoadT) || 0, 0, 45);
  const fn = clamp(Number(naturalFreqHz) || 1.38, 0.8, 3.0);
  const zeta = clamp(Number(dampingRatio) || TRAILER_SUSPENSION_DEFAULTS.dampingRatio, 0.12, 0.95);
  const reboundZeta = clamp(Number(reboundDampingRatio) || TRAILER_SUSPENSION_DEFAULTS.reboundDampingRatio, zeta, 1.25);
  const mmPerT = clamp(Number(mmPerTonne) || 1.88, 1.0, 3.2);
  const refT = (referenceLoadT !== null && Number.isFinite(Number(referenceLoadT)))
    ? clamp(Number(referenceLoadT), 0, 45)
    : (datum === 'unloaded' ? 0 : initT);
  const absEqY = computeStaticSuspensionEqM(initT, 0, { mmPerTonne: mmPerT });
  const startOffsetY = computeStaticSuspensionEqM(initT, refT, { mmPerTonne: mmPerT });

  return {
    datum,
    referenceLoadT: refT,
    targetLoadT: initT,
    cargoMassKg: initT * 1000,
    spreaderSeatedMassKg: 0,
    cogOffsetXM: 0,
    cogOffsetZM: 0,
    trailerLengthM: Math.max(4.0, Number(trailerLengthM) || 12.2),
    trailerWidthM: Math.max(1.8, Number(trailerWidthM) || 2.438),
    naturalFreqHz: fn,
    dampingRatio: zeta,
    reboundDampingRatio: reboundZeta,
    mmPerTonne: mmPerT,
    offsetY: startOffsetY,
    heaveY: absEqY,
    velY: 0,
    eqY: startOffsetY,
    absEqY,
    pitchRad: 0,
    pitchVel: 0,
    eqPitchRad: 0,
    rollRad: 0,
    rollVel: 0,
    eqRollRad: 0,
    peakReboundM: Math.max(0, startOffsetY),
    peakCompressionM: Math.min(0, startOffsetY),
    lastEvent: 'idle'
  };
}

export function setTrailerSuspensionLoad(state, loadT, { cogOffsetXM = 0, cogOffsetZM = 0, leverX = null, leverZ = null, impactVyMps = 0 } = {}) {
  if (!state) return null;
  const nextT = clamp(Number(loadT) || 0, 0, TRAILER_SUSPENSION_DEFAULTS.maxLoadT);
  const prevT = state.targetLoadT;
  state.targetLoadT = nextT;
  const lx = leverX !== null && leverX !== undefined ? Number(leverX) || 0 : (Number(cogOffsetXM) || 0);
  const lz = leverZ !== null && leverZ !== undefined ? Number(leverZ) || 0 : (Number(cogOffsetZM) || 0);
  state.cogOffsetXM = lx;
  state.cogOffsetZM = lz;
  state.eqY = computeStaticSuspensionEqM(nextT, state.referenceLoadT, state);
  state.absEqY = computeStaticSuspensionEqM(nextT, 0, state);

  const pitchHalfBaseM = Math.max(1.8, state.trailerLengthM * 0.26);
  const pitchFrac = clamp(lx / pitchHalfBaseM, -1.0, 1.0);
  const rollFrac = clamp(lz / Math.max(0.8, state.trailerWidthM * 0.5), -1.0, 1.0);
  const loadScale = clamp(nextT / 24, 0, 1.4);
  state.eqPitchRad = clamp(pitchFrac * loadScale * 0.026, -TRAILER_SUSPENSION_DEFAULTS.maxPitchRad, TRAILER_SUSPENSION_DEFAULTS.maxPitchRad);
  state.eqRollRad = clamp(rollFrac * loadScale * 0.024, -TRAILER_SUSPENSION_DEFAULTS.maxRollRad, TRAILER_SUSPENSION_DEFAULTS.maxRollRad);

  if (Math.abs(impactVyMps) > 0.05) {
    const minVy = impactVyMps < -1.0 ? -1.45 : -0.35;
    state.velY = clamp(state.velY + impactVyMps * 0.36, minVy, 0.35);
  }
  if (nextT < prevT - 0.5) state.lastEvent = 'unload_rebound';
  else if (nextT > prevT + 0.5) state.lastEvent = 'load_compression';
  return state;
}

/**
 * Sets 2-stage combined load (cargoMassKg + spreaderSeatedMassKg) using progressive air-spring stiffness:
 * - Stage 1 (Cargo drop): -6..8 cm compression
 * - Stage 2 (Spreader seated 9.5..12.2t): extra -1.2..1.8 cm compression
 * - Stage 3 (Spreader lift-off): +1.0..1.5 cm positive chassis rebound while wheels stay locked at Y = 0
 */
export function setTrailerCombinedLoad(state, {
  cargoMassKg = 0,
  spreaderSeatedMassKg = 0,
  cogOffsetXM = 0,
  cogOffsetZM = 0,
  leverX = null,
  leverZ = null,
  impactVyMps = 0
} = {}) {
  if (!state) return null;
  const cargoKg = Math.max(0, Number(cargoMassKg) || 0);
  const spreaderKg = Math.max(0, Number(spreaderSeatedMassKg) || 0);
  const prevSpreaderKg = Number(state.spreaderSeatedMassKg) || 0;
  state.cargoMassKg = cargoKg;
  state.spreaderSeatedMassKg = spreaderKg;
  const effLoadT = (cargoKg / 1000) + (spreaderKg / 1000) * TRAILER_SUSPENSION_DEFAULTS.spreaderStiffnessFactor;
  setTrailerSuspensionLoad(state, effLoadT, { cogOffsetXM, cogOffsetZM, leverX, leverZ, impactVyMps });
  if (spreaderKg > prevSpreaderKg + 500) state.lastEvent = 'spreader_seated_compression';
  else if (spreaderKg < prevSpreaderKg - 500 && cargoKg > 1000) state.lastEvent = 'spreader_separation_rebound';
  return state;
}

export function stepTrailerSuspension(state, dt = 1 / 60) {
  if (!state) return { offsetY: 0, heaveY: 0, pitchRad: 0, rollRad: 0, settling: false };
  const safeDt = clamp(Number(dt) || (1 / 60), 0.001, 0.05);
  const omega = 2 * Math.PI * state.naturalFreqHz;
  const k = omega * omega;
  const cPitch = 2 * Math.max(0.68, state.dampingRatio * 1.6) * omega;
  const cRoll = cPitch;
  const substeps = 4;
  const h = safeDt / substeps;
  const maxDyn = TRAILER_SUSPENSION_DEFAULTS.maxDynamicStrokeM;
  const refOffsetM = computeStaticSuspensionEqM(state.referenceLoadT, 0, state);

  for (let i = 0; i < substeps; i++) {
    const effZeta = state.velY > 0 ? (state.reboundDampingRatio || 1.0) : state.dampingRatio;
    const c = 2 * effZeta * omega;
    let accY = -k * (state.offsetY - state.eqY) - c * state.velY;
    const bsStart = -TRAILER_SUSPENSION_DEFAULTS.bumpStopStartM;
    if (state.offsetY < bsStart) {
      const bsPen = (bsStart - state.offsetY) / Math.max(0.01, maxDyn - TRAILER_SUSPENSION_DEFAULTS.bumpStopStartM);
      accY += k * 4.5 * bsPen * bsPen * (maxDyn - TRAILER_SUSPENSION_DEFAULTS.bumpStopStartM) - state.velY * omega * 1.4 * bsPen;
      state.bumpStopActive = true;
    } else if (i === 0) {
      state.bumpStopActive = false;
    }
    state.velY += accY * h;
    state.offsetY = clamp(state.offsetY + state.velY * h, -maxDyn, maxDyn);

    const accP = -k * 0.85 * (state.pitchRad - state.eqPitchRad) - cPitch * state.pitchVel;
    state.pitchVel += accP * h;
    state.pitchRad = clamp(state.pitchRad + state.pitchVel * h, -TRAILER_SUSPENSION_DEFAULTS.maxPitchRad, TRAILER_SUSPENSION_DEFAULTS.maxPitchRad);

    const accR = -k * 0.92 * (state.rollRad - state.eqRollRad) - cRoll * state.rollVel;
    state.rollVel += accR * h;
    state.rollRad = clamp(state.rollRad + state.rollVel * h, -TRAILER_SUSPENSION_DEFAULTS.maxRollRad, TRAILER_SUSPENSION_DEFAULTS.maxRollRad);
  }

  state.heaveY = state.datum === 'unloaded' ? state.offsetY : clamp(refOffsetM + state.offsetY, -maxDyn, maxDyn);
  if (state.offsetY > state.peakReboundM) state.peakReboundM = state.offsetY;
  if (state.offsetY < state.peakCompressionM) state.peakCompressionM = state.offsetY;

  const settling = Math.abs(state.offsetY - state.eqY) > 0.0004 || Math.abs(state.velY) > 0.002
    || Math.abs(state.pitchRad - state.eqPitchRad) > 0.0002 || Math.abs(state.rollRad - state.eqRollRad) > 0.0002;
  if (!settling) {
    state.offsetY = state.eqY;
    state.heaveY = state.absEqY;
    state.velY = 0;
    state.pitchRad = state.eqPitchRad;
    state.pitchVel = 0;
    state.rollRad = state.eqRollRad;
    state.rollVel = 0;
  }
  return { offsetY: state.offsetY, heaveY: state.heaveY, pitchRad: state.pitchRad, rollRad: state.rollRad, eqY: state.eqY, settling };
}

export function detectCargoOnTrailerLoad({
  cargoBottomY = 0,
  cargoX = 0,
  cargoZ = 0,
  cargoMassT = 24,
  deckFootprint = null,
  supportTopY = 1.45,
  toleranceM = 0.04
} = {}) {
  if (!deckFootprint) return 0;
  const inX = cargoX >= deckFootprint.minX - 0.18 && cargoX <= deckFootprint.maxX + 0.18;
  const inZ = cargoZ >= deckFootprint.minZ - 0.18 && cargoZ <= deckFootprint.maxZ + 0.18;
  if (!inX || !inZ) return 0;
  return cargoBottomY <= supportTopY + toleranceM ? Math.max(0, Number(cargoMassT) || 0) : 0;
}

/**
 * Pure-SI coupled semi-trailer suspension kinematics:
 * Rear bogie compresses by `offsetY` while front Kingpin at `frontLeverZM` is vertically supported by the tractor Fifth-Wheel
 * (`frontDeltaY >= -maxFrontDropM`), preventing front apron penetration into the tractor fifth-wheel / tires.
 */
export function resolveCoupledSuspensionPose({ offsetY = 0, pitchRad = 0, rollRad = 0 } = {}, {
  maxFrontDropM = Infinity,
  frontLeverZM = 5.0,
  safeMinSprungY = 0.35,
  maxSprungExtentZ = 6.1,
  maxSprungExtentX = 1.25
} = {}) {
  let effPitch = clamp(Number(pitchRad) || 0, -0.035, 0.035);
  const effRoll = clamp(Number(rollRad) || 0, -0.04, 0.04);
  const tiltDropY = Math.abs(Math.sin(effPitch)) * maxSprungExtentZ + Math.abs(Math.sin(effRoll)) * maxSprungExtentX;
  const minAllowedOffset = tiltDropY - safeMinSprungY + 0.004;
  let clampedY = Math.max(minAllowedOffset, Number(offsetY) || 0);
  if (Number.isFinite(maxFrontDropM)) {
    const cap = Math.max(0, maxFrontDropM);
    const zRef = Math.max(1.2, Number(frontLeverZM) || maxSprungExtentZ);
    const frontDeltaY = clampedY - zRef * Math.sin(effPitch);
    if (frontDeltaY < -cap) {
      const liftNeeded = (-cap) - frontDeltaY;
      const maxPitchBack = clampedY < 0 ? Math.min(0.035, (-clampedY + cap) / zRef) : 0;
      const pitchCorr = Math.min(0.035, maxPitchBack, liftNeeded / zRef);
      effPitch = clamp(effPitch - pitchCorr, -0.035, 0.035);
      const remDeltaY = clampedY - zRef * Math.sin(effPitch);
      if (remDeltaY < -cap) clampedY = Math.min(0, clampedY + (-cap - remDeltaY));
    }
  }
  return { clampedY, effPitch, effRoll };
}
