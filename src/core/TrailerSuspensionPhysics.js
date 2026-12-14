// @purpose: Lõi vật lý hệ thống treo khí nén & nhíp rơ-moóc bậc 2 chuẩn SI (m*y'' + c*y' + k*(y-yEq) = 0, nhấc nảy +5..10cm, hạ lún -5..10cm, 0 DOM/Three.js)

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

export const TRAILER_SUSPENSION_DEFAULTS = Object.freeze({
  naturalFreqHz: 1.45,
  dampingRatio: 0.28,
  mmPerTonne: 1.88,
  maxStaticStrokeM: 0.075,
  maxDynamicStrokeM: 0.105,
  maxPitchRad: 0.022
});

export function computeStaticSuspensionEqM(loadT, referenceLoadT = 0, opts = {}) {
  const mmPerT = Number(opts.mmPerTonne) || TRAILER_SUSPENSION_DEFAULTS.mmPerTonne;
  const maxSt = Number(opts.maxStaticStrokeM) || TRAILER_SUSPENSION_DEFAULTS.maxStaticStrokeM;
  const deltaT = clamp(Number(loadT) || 0, 0, 45) - clamp(Number(referenceLoadT) || 0, 0, 45);
  return clamp((-deltaT * mmPerT) / 1000, -maxSt, maxSt);
}

export function createTrailerSuspensionState({
  initialLoadT = 0,
  naturalFreqHz = TRAILER_SUSPENSION_DEFAULTS.naturalFreqHz,
  dampingRatio = TRAILER_SUSPENSION_DEFAULTS.dampingRatio,
  mmPerTonne = TRAILER_SUSPENSION_DEFAULTS.mmPerTonne,
  trailerLengthM = 12.2
} = {}) {
  const refT = clamp(Number(initialLoadT) || 0, 0, 45);
  const fn = clamp(Number(naturalFreqHz) || 1.45, 0.8, 3.0);
  const zeta = clamp(Number(dampingRatio) || 0.28, 0.12, 0.75);
  return {
    referenceLoadT: refT,
    targetLoadT: refT,
    cogOffsetXM: 0,
    trailerLengthM: Math.max(4.0, Number(trailerLengthM) || 12.2),
    naturalFreqHz: fn,
    dampingRatio: zeta,
    mmPerTonne: clamp(Number(mmPerTonne) || 1.88, 1.0, 3.2),
    offsetY: 0,
    velY: 0,
    eqY: 0,
    pitchRad: 0,
    pitchVel: 0,
    eqPitchRad: 0,
    peakReboundM: 0,
    peakCompressionM: 0,
    lastEvent: 'idle'
  };
}

export function setTrailerSuspensionLoad(state, loadT, { cogOffsetXM = 0, impactVyMps = 0 } = {}) {
  if (!state) return null;
  const nextT = clamp(Number(loadT) || 0, 0, 45);
  const prevT = state.targetLoadT;
  state.targetLoadT = nextT;
  state.cogOffsetXM = Number(cogOffsetXM) || 0;
  state.eqY = computeStaticSuspensionEqM(nextT, state.referenceLoadT, state);
  const cogFrac = clamp(state.cogOffsetXM / Math.max(2.0, state.trailerLengthM * 0.5), -0.6, 0.6);
  state.eqPitchRad = clamp(cogFrac * (nextT / 30) * 0.016, -TRAILER_SUSPENSION_DEFAULTS.maxPitchRad, TRAILER_SUSPENSION_DEFAULTS.maxPitchRad);

  if (Math.abs(impactVyMps) > 0.05) {
    state.velY += clamp(impactVyMps * 0.18, -0.35, 0.25);
  }
  if (nextT < prevT - 0.5) state.lastEvent = 'unload_rebound';
  else if (nextT > prevT + 0.5) state.lastEvent = 'load_compression';
  return state;
}

export function stepTrailerSuspension(state, dt = 1 / 60) {
  if (!state) return { offsetY: 0, pitchRad: 0, settling: false };
  const safeDt = clamp(Number(dt) || (1 / 60), 0.001, 0.05);
  const omega = 2 * Math.PI * state.naturalFreqHz;
  const k = omega * omega;
  const c = 2 * state.dampingRatio * omega;
  const substeps = 4;
  const h = safeDt / substeps;
  const maxDyn = TRAILER_SUSPENSION_DEFAULTS.maxDynamicStrokeM;

  for (let i = 0; i < substeps; i++) {
    const accY = -k * (state.offsetY - state.eqY) - c * state.velY;
    state.velY += accY * h;
    state.offsetY = clamp(state.offsetY + state.velY * h, -maxDyn, maxDyn);

    const accP = -k * 0.85 * (state.pitchRad - state.eqPitchRad) - c * 1.15 * state.pitchVel;
    state.pitchVel += accP * h;
    state.pitchRad = clamp(state.pitchRad + state.pitchVel * h, -TRAILER_SUSPENSION_DEFAULTS.maxPitchRad, TRAILER_SUSPENSION_DEFAULTS.maxPitchRad);
  }

  if (state.offsetY > state.peakReboundM) state.peakReboundM = state.offsetY;
  if (state.offsetY < state.peakCompressionM) state.peakCompressionM = state.offsetY;

  const errY = Math.abs(state.offsetY - state.eqY);
  const settling = errY > 0.0005 || Math.abs(state.velY) > 0.002;
  if (!settling) {
    state.offsetY = state.eqY;
    state.velY = 0;
  }
  return { offsetY: state.offsetY, pitchRad: state.pitchRad, eqY: state.eqY, settling };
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
  const inX = cargoX >= deckFootprint.minX - 0.35 && cargoX <= deckFootprint.maxX + 0.35;
  const inZ = cargoZ >= deckFootprint.minZ - 0.35 && cargoZ <= deckFootprint.maxZ + 0.35;
  if (!inX || !inZ) return 0;
  return cargoBottomY <= supportTopY + toleranceM ? Math.max(0, Number(cargoMassT) || 0) : 0;
}
