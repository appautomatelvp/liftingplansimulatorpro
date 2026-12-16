// @purpose: Bộ bảo vệ cơ học thuần SI cho Cinema Demo nhánh Cáp mềm + Dầm ngáng + Flat Rack OOG: khóa trần cao độ móc <=21.2m, giới hạn v/a/jerk hookTarget, nội suy mượt CoG <=0.28 m/s & định cỡ WLL/MBL tổng tải động (0 DOM, 0 Three.js)
import { createKinematicRateLimiter } from './LoadCentricDatumDriver.js';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

export const DEMO_HOOK_CEILING_M = 21.2;
export const DEMO_HOOK_MIN_Y_M = 1.0;
export const DEMO_COG_MAX_SPEED_MPS = 0.28;
export const DEMO_HOOK_MAX_SPEED_MPS = 2.4;
export const DEMO_HOOK_MAX_ACCEL_MPS2 = 2.2;
export const DEMO_HOOK_MAX_JERK_MPS3 = 14.0;

/** Clamps commanded crane hook elevation strictly within safe physical travel [1.0m .. 21.2m] (<= 22.0m). */
export function clampDemoHookCeilingY(rawHookY, { minHookY = DEMO_HOOK_MIN_Y_M, maxHookY = DEMO_HOOK_CEILING_M } = {}) {
  const y = Number(rawHookY);
  if (!Number.isFinite(y)) return clamp(8.0, minHookY, maxHookY);
  return clamp(y, minHookY, maxHookY);
}

/**
 * Computes safe Demo hoist target & parabolic cargo-bottom apex so tall 40ft/45ft 2-tier sling stacks
 * NEVER push `hookTarget.y` above `maxHookY` (<= 21.2m) while preserving clean deck clearance.
 */
export function computeSafeDemoLiftEnvelope({
  tautHookY = 10.0,
  supportY = 0,
  desiredLiftClearM = 2.4,
  maxHookY = DEMO_HOOK_CEILING_M
} = {}) {
  const safeTaut = clampDemoHookCeilingY(tautHookY, { maxHookY: maxHookY - 0.35 });
  const maxLiftDeltaM = Math.max(0.35, maxHookY - safeTaut);
  const effectiveLiftClearM = Math.min(Math.max(0.35, Number(desiredLiftClearM) || 2.2), maxLiftDeltaM);
  const targetHookY = clampDemoHookCeilingY(safeTaut + effectiveLiftClearM, { maxHookY });
  const maxCargoBottomY = Math.max(Number(supportY) || 0, (Number(supportY) || 0) + maxLiftDeltaM);
  return {
    safeTautHookY: +safeTaut.toFixed(4),
    targetHookY: +targetHookY.toFixed(4),
    effectiveLiftClearM: +effectiveLiftClearM.toFixed(4),
    maxCargoBottomY: +maxCargoBottomY.toFixed(4)
  };
}

/** Scales parabolic cargo-bottom elevation smoothly when tall rigging stacks approach the 21.2m hook ceiling. */
export function clampParabolicCargoBottomForCeiling({
  sampleY = 0,
  hookAboveBottom = 6.0,
  pointAY = 0,
  pointBY = 0,
  maxHookY = DEMO_HOOK_CEILING_M
} = {}) {
  const stackM = Math.max(0.5, Number(hookAboveBottom) || 6.0);
  const rawHookY = (Number(sampleY) || 0) + stackM;
  if (rawHookY <= maxHookY) return Number(sampleY) || 0;
  const baseY = Math.max(Number(pointAY) || 0, Number(pointBY) || 0);
  const maxAllowedBottomY = Math.max(baseY + 0.25, maxHookY - stackM);
  return Math.min(Number(sampleY) || 0, maxAllowedBottomY);
}

/** Resolves true active upper-bridle branch count for the active beam topology (2 for Spreader/LiftingBeam, 4 for H-Beam/Basket). */
export function resolveActiveUpperBranchCount(beamType = 'spreader') {
  const b = String(beamType || 'none').toLowerCase();
  if (b === 'none' || b === 'bridle_sling') return 0;
  if (b === 'frame' || b === 'h_beam' || b === 'basket' || b === 'basket_spreader' || b === 'container_spreader' || b === 'sts_spreader') {
    return 4;
  }
  return 2;
}

function roundUpEvenTon(val, minTon = 4) {
  return Math.ceil(Math.max(minTon, Number(val) || minTon) / 2) * 2;
}

/**
 * Sizes WLL & MBL across upper/lower/hanger slings for full gross suspended mass
 * (FlatRack Tare + OOG Payload + Beam Mass) × Parabolic/Storm DAF × Act 4 CoG asymmetry × Hitch & D/d derating.
 */
export function computeDemoSafeGearRatings({
  cargoWeightT = 24,
  tareT = 0,
  oogMassT = 0,
  beamMassT = 1.8,
  beamType = 'spreader',
  slingType = 'wire',
  nLegs = 4,
  hitchFactor = 1.0,
  edgeEta = 1.0,
  dynamicFactor = 1.35,
  eccentricFactor = 1.28
} = {}) {
  const netCargoT = Math.max(4, Number(cargoWeightT) || 24, (Number(tareT) || 0) + (Number(oogMassT) || 0));
  const grossT = netCargoT + Math.max(0, Number(beamMassT) || 1.8);
  const st = String(slingType || 'wire').toLowerCase();
  const sf = (st === 'web' || st === 'round_sling') ? 7 : 5;
  const derate = Math.max(0.35, Math.min(1.0, (Number(hitchFactor) || 1.0) * (Number(edgeEta) || 1.0)));

  const nU = Math.max(1, resolveActiveUpperBranchCount(beamType) || 2);
  const nL = Math.max(1, Number(nLegs) || 4);
  const sinBetaWorst = 0.58; // ~35.5° realistic working sling angle

  const peakUpperDemandT = ((grossT * dynamicFactor * eccentricFactor) / nU / sinBetaWorst) / derate;
  const legSin = (String(beamType || 'none') === 'none') ? sinBetaWorst : 0.72;
  const peakLegDemandT = ((netCargoT * dynamicFactor * eccentricFactor) / nL / legSin) / derate;
  const peakHangerDemandT = ((grossT * dynamicFactor * 1.25) / 2 / 0.72) / derate;

  const minUpperSwlT = roundUpEvenTon(peakUpperDemandT * 1.15, 14);
  const minLegSwlT = roundUpEvenTon(peakLegDemandT * 1.15, 12);
  const minHangerSwlT = roundUpEvenTon(peakHangerDemandT * 1.15, 14);

  return {
    grossT: +grossT.toFixed(3),
    sf,
    minUpperSwlT,
    minUpperMblT: minUpperSwlT * sf,
    minLegSwlT,
    minLegMblT: minLegSwlT * sf,
    minHangerSwlT,
    minHangerMblT: minHangerSwlT * sf
  };
}

/**
 * Caps Act 4 Demo eccentric CoG offset to physical deck-cargo safe tilt envelope (6°..12°, strictly < 18° lashing break).
 */
export function computeSafeDemoEccentricCogX({ cargoLengthM = 6.058, cogXFraction = 0, hasDeckOog = false } = {}) {
  const frac = Number(cogXFraction) || 0;
  if (Math.abs(frac) < 1e-4) return 0;
  const L = Math.max(1.0, Number(cargoLengthM) || 6.058);
  const maxSafeAbsM = hasDeckOog ? 0.92 : 1.05;
  return +clamp(L * frac, -maxSafeAbsM, maxSafeAbsM).toFixed(3);
}

/**
 * Rate-limited smooth CoG interpolation (|v_cog| <= 0.28 m/s <= 0.30 m/s) for Act 4 Eccentric CoG Tilt.
 * Eliminates 1-frame CoG steps that inject artificial velocity spikes into XPBD / Rapier3D RopeJoints.
 */
export function stepSmoothCogOffset({
  currentCogX = 0,
  targetCogX = 0,
  dt = 1 / 60,
  maxSpeedMps = DEMO_COG_MAX_SPEED_MPS
} = {}) {
  const cur = Number(currentCogX) || 0;
  const tgt = Number(targetCogX) || 0;
  const safeDt = clamp(Number(dt) || (1 / 60), 0.001, 0.05);
  const diff = tgt - cur;
  if (Math.abs(diff) <= 1e-4) return { cogX: +tgt.toFixed(4), done: true, speedMps: 0 };

  const maxStep = Math.max(0.02, Number(maxSpeedMps) || DEMO_COG_MAX_SPEED_MPS) * safeDt;
  // Soft deceleration inside final 0.12 m so tilt settles without oscillation
  const softGain = Math.min(1.0, Math.max(0.18, Math.abs(diff) / 0.12));
  const step = Math.sign(diff) * Math.min(Math.abs(diff), maxStep * softGain);
  const next = cur + step;
  const done = Math.abs(tgt - next) <= 1e-4;
  return {
    cogX: +(done ? tgt : next).toFixed(4),
    done,
    speedMps: +(Math.abs(step) / safeDt).toFixed(4)
  };
}

/** Creates a ceiling-clamped v/a/jerk kinematic rate-limiter for `phy.hookTarget` on flexible-rig Demo runs. */
export function createFlexibleDemoHookLimiter({
  initialPos = { x: 0, y: 8, z: 0 },
  maxHookY = DEMO_HOOK_CEILING_M
} = {}) {
  const lim = createKinematicRateLimiter({
    pos: {
      x: Number(initialPos?.x) || 0,
      y: clampDemoHookCeilingY(initialPos?.y ?? 8, { maxHookY }),
      z: Number(initialPos?.z) || 0
    },
    maxSpeedMps: DEMO_HOOK_MAX_SPEED_MPS,
    maxAccelMps2: DEMO_HOOK_MAX_ACCEL_MPS2,
    maxJerkMps3: DEMO_HOOK_MAX_JERK_MPS3
  });
  return {
    reset(pos) {
      lim.reset({
        x: Number(pos?.x) || 0,
        y: clampDemoHookCeilingY(pos?.y ?? 8, { maxHookY }),
        z: Number(pos?.z) || 0
      });
    },
    stepToward(target, dt = 1 / 60) {
      const clampedTarget = {
        x: Number(target?.x) || 0,
        y: clampDemoHookCeilingY(target?.y ?? 8, { maxHookY }),
        z: Number(target?.z) || 0
      };
      const out = lim.stepToward(clampedTarget, dt);
      out.pos.y = clampDemoHookCeilingY(out.pos.y, { maxHookY });
      return out;
    },
    getPos: () => lim.getPos()
  };
}
