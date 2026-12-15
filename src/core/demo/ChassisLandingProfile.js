// @purpose: Hồ sơ cơ học hạ đặt Container chuẩn SI (4 pha hạ bãi đất vs 7 pha hạ rơ-moóc xương, trễ quán tính 2-DOF Headblock↔Container, Over-Travel Slack-Off & Landing Pin) — 0 DOM/Three.js

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const s5 = (t) => { const u = clamp(t, 0, 1); return u * u * u * (u * (u * 6 - 15) + 10); };
const easeOut = (t) => { const u = clamp(t, 0, 1); return 1 - (1 - u) * (1 - u); };

export const GROUND_LANDING_PHASES = Object.freeze([
  'APPROACH_CLEAN', 'CREEP_TOUCHDOWN', 'OVER_TRAVEL_SLACK_OFF', 'UNLOCK_AND_SEPARATE'
]);

export const TRAILER_LANDING_PHASES = Object.freeze([
  'APPROACH_MISALIGNED', 'GRAZING_TOUCH', 'LOW_HOVER_MICRO_JOG', 'PIN_IN_SOCKET_DROP',
  'OVER_TRAVEL_SLACK_OFF', 'UNLOCK_AND_BACKLASH', 'SEPARATION_AND_REBOUND'
]);

export const LANDING_PROFILE_DEFAULTS = Object.freeze({
  approachStartClearanceM: 0.85, hoverMinM: 0.045, hoverMaxM: 0.068,
  dropStrokeM: 0.048, overTravelMaxM: 0.046, backlashTakeupM: 0.025,
  headblockMaxTiltDeg: 1.35, spreaderMassKg: 11200, separationHeightM: 1.35,
  trailerDurationSec: 12.5, groundDurationSec: 6.4
});

/** Deterministic seeded misalignment within port crane tolerances: ΔX ±5..9cm, ΔZ ±7..11cm, ΔYaw ±1.2..2.0°. */
export function computeSeededLandingMisalignment(seed = 101) {
  const s1 = (Math.abs(Math.floor(Number(seed) || 101)) * 9301 + 49297) % 233280;
  const s2 = (s1 * 9301 + 49297) % 233280;
  const s3 = (s2 * 9301 + 49297) % 233280;
  const r1 = s1 / 233280, r2 = s2 / 233280, r3 = s3 / 233280;
  return Object.freeze({
    misalignX: +((r1 >= 0.5 ? 1 : -1) * (0.055 + ((r1 * 2) % 1) * 0.032)).toFixed(4),
    misalignZ: +((r2 >= 0.5 ? -1 : 1) * (0.072 + ((r2 * 2) % 1) * 0.035)).toFixed(4),
    misalignYawDeg: +((r3 >= 0.5 ? 1 : -1) * (1.25 + ((r3 * 2) % 1) * 0.70)).toFixed(3)
  });
}

/** Resolves STS Spreader deadweight (9.5t .. 12.2t) by container length / twin-lift mode. */
export function resolveSpreaderMassKg({ stsSizeFt = 40, stsTwinLift = false, spreaderMassKg = null } = {}) {
  if (Number.isFinite(spreaderMassKg) && spreaderMassKg >= 9000) return clamp(spreaderMassKg, 9500, 12200);
  if (stsTwinLift) return 12200;
  const ft = Number(stsSizeFt) || 40;
  return ft <= 20 ? 9800 : (ft >= 45 ? 12000 : LANDING_PROFILE_DEFAULTS.spreaderMassKg);
}

function evalHeadblockJogCommand(p, mis) {
  const t = clamp(p, 0, 1);
  const frac = 1.0 - 0.58 * s5(t / 0.34) - 0.28 * s5((t - 0.34) / 0.34) - 0.14 * s5((t - 0.68) / 0.22);
  const kickX = 0.008 * Math.sin(Math.PI * clamp(t / 0.34, 0, 1)) * Math.sign(mis.misalignX || 1);
  const kickZ = -0.009 * Math.sin(Math.PI * clamp((t - 0.34) / 0.34, 0, 1)) * Math.sign(mis.misalignZ || -1);
  return { x: mis.misalignX * frac + kickX, z: mis.misalignZ * frac + kickZ, yawDeg: mis.misalignYawDeg * frac };
}

/** Deterministic 2-DOF damped inertia-lag solver between Headblock and Heavy Container (20–30t, lag ~0.10–0.14s). */
function solveTwoDofInertiaLag(p, jogDurSec, mis, cargoMassKg = 24000) {
  const lagTauSec = clamp(0.115 * Math.sqrt(clamp((Number(cargoMassKg) || 24000) / 24000, 0.72, 1.38)), 0.10, 0.14);
  const omega = 1.75 / lagTauSec, k = omega * omega, c = 2 * 0.56 * omega;
  const totalT = clamp(p, 0, 1) * jogDurSec;
  const steps = Math.max(1, Math.ceil(totalT / 0.01)), dt = totalT / steps;
  let cx = mis.misalignX, vx = 0, cz = mis.misalignZ, vz = 0, cyaw = mis.misalignYawDeg, vyaw = 0;

  for (let i = 1; i <= steps; i++) {
    const cmd = evalHeadblockJogCommand((i * dt) / jogDurSec, mis);
    vx += (k * (cmd.x - cx) - c * vx) * dt; cx += vx * dt;
    vz += (k * (cmd.z - cz) - c * vz) * dt; cz += vz * dt;
    vyaw += (k * 0.85 * (cmd.yawDeg - cyaw) - c * 1.1 * vyaw) * dt; cyaw += vyaw * dt;
  }
  const head = evalHeadblockJogCommand(p, mis);
  const settle = p > 0.92 ? s5((p - 0.92) / 0.08) : 0;
  const outX = cx * (1 - settle), outZ = cz * (1 - settle);
  return {
    headblockX: head.x * (1 - settle), headblockZ: head.z * (1 - settle),
    cargoX: outX, cargoZ: outZ, cargoYawDeg: cyaw * (1 - settle),
    cargoRollDeg: clamp(-(vz * 2.1 + (head.z - outZ) * 14.0), -1.4, 1.4) * (1 - settle),
    cargoPitchDeg: clamp((vx * 1.6 + (head.x - outX) * 10.0), -1.0, 1.0) * (1 - settle),
    headblockLagSec: +lagTauSec.toFixed(4)
  };
}

function makeBaseSample(u, targetType) {
  return {
    u, targetType, phaseCount: targetType === 'ground' ? GROUND_LANDING_PHASES.length : TRAILER_LANDING_PHASES.length,
    cargoOffsetX: 0, cargoOffsetZ: 0, cargoClearanceM: 0, cargoYawDeg: 0, cargoRollDeg: 0, cargoPitchDeg: 0,
    headblockOffsetX: 0, headblockOffsetZ: 0, headblockLagSec: 0, headblockOverTravelM: 0, headblockTiltDeg: 0,
    hoistCableSlackM: 0, backlashTakeupM: 0, spreaderClearanceAboveRoofM: 0, landingPinsPressed: false,
    hoistTensionRatio: 1.0, spreaderSeatedMassKg: 0, cargoSeatedOnTrailer: false, cargoSeatedOnGround: false,
    stsLocked: true, grazeForceT: 0, touchdownImpactVyMps: 0,
    audioCue: null, cameraShot: targetType === 'ground' ? 'BOLSTER_SIGHTLINE_PRECISION' : 'CHASSIS_BOLSTER_SIGHTLINE'
  };
}

function sampleGroundLanding(u, opts, spreaderMassKg) {
  const startH = Number(opts.approachStartClearanceM) || LANDING_PROFILE_DEFAULTS.approachStartClearanceM;
  const overMax = Number(opts.overTravelMaxM) || LANDING_PROFILE_DEFAULTS.overTravelMaxM;
  const backlashMax = Number(opts.backlashTakeupM) || LANDING_PROFILE_DEFAULTS.backlashTakeupM;
  const sepH = Number(opts.separationHeightM) || LANDING_PROFILE_DEFAULTS.separationHeightM;
  const base = makeBaseSample(u, 'ground');

  if (u <= 0.28) return { ...base, phase: 'APPROACH_CLEAN', phaseIndex: 0, cargoClearanceM: +(startH + (0.12 - startH) * easeOut(u / 0.28)).toFixed(4) };
  if (u <= 0.52) {
    const p = (u - 0.28) / 0.24, seated = p >= 0.96;
    return { ...base, phase: 'CREEP_TOUCHDOWN', phaseIndex: 1, cargoClearanceM: seated ? 0 : +(0.12 * (1 - easeOut(p))).toFixed(4), cargoSeatedOnGround: seated, touchdownImpactVyMps: seated ? -0.18 : 0, audioCue: seated ? 'air_suspension_hiss' : null };
  }
  if (u <= 0.74) {
    const p = (u - 0.52) / 0.22, ot = overMax * s5(p), pins = ot >= 0.022;
    return {
      ...base, phase: 'OVER_TRAVEL_SLACK_OFF', phaseIndex: 2, cargoSeatedOnGround: true,
      headblockOverTravelM: +ot.toFixed(4), headblockTiltDeg: +((ot / overMax) * 1.15).toFixed(3),
      hoistCableSlackM: +ot.toFixed(4), hoistTensionRatio: +(1 - clamp(ot / (overMax * 0.7), 0, 0.95)).toFixed(3),
      landingPinsPressed: pins, spreaderSeatedMassKg: pins ? spreaderMassKg : Math.round(spreaderMassKg * p),
      audioCue: pins ? 'landing_pin_seat' : null
    };
  }
  const p = (u - 0.74) / 0.26, taking = p < 0.35;
  const otRem = taking ? overMax * (1 - s5(p / 0.35)) : 0;
  return {
    ...base, phase: 'UNLOCK_AND_SEPARATE', phaseIndex: 3, cargoSeatedOnGround: true, stsLocked: false,
    headblockOverTravelM: +otRem.toFixed(4), hoistCableSlackM: +otRem.toFixed(4),
    backlashTakeupM: +(taking ? backlashMax * s5(p / 0.35) : backlashMax).toFixed(4),
    spreaderClearanceAboveRoofM: +(taking ? 0 : sepH * s5((p - 0.35) / 0.65)).toFixed(4),
    landingPinsPressed: taking && otRem > 0.015, hoistTensionRatio: taking ? +(0.15 + 0.55 * (p / 0.35)).toFixed(3) : 1.0,
    spreaderSeatedMassKg: taking ? Math.round(spreaderMassKg * (1 - p / 0.35)) : 0,
    audioCue: p < 0.15 ? 'twistlock_clack' : null, cameraShot: 'DEPARTURE_PULLBACK'
  };
}

/** Samples exact SI landing profile for either 'ground' (4 phases) or 'trailer' (7 phases). */
export function sampleChassisLandingProfile(uRaw, opts = {}) {
  const u = clamp(Number(uRaw) || 0, 0, 1);
  const targetType = opts.targetType === 'ground' ? 'ground' : 'trailer';
  const spreaderMassKg = resolveSpreaderMassKg(opts);
  if (targetType === 'ground') return sampleGroundLanding(u, opts, spreaderMassKg);

  const cargoMassKg = Math.max(4000, Number(opts.cargoMassKg) || 24000);
  const durSec = Math.max(6, Number(opts.durationSec) || LANDING_PROFILE_DEFAULTS.trailerDurationSec);
  const mis = opts.misalignment || computeSeededLandingMisalignment(opts.seed ?? 101);
  const startH = Number(opts.approachStartClearanceM) || LANDING_PROFILE_DEFAULTS.approachStartClearanceM;
  const hoverH = clamp(Number(opts.hoverClearanceM) || 0.056, LANDING_PROFILE_DEFAULTS.hoverMinM, LANDING_PROFILE_DEFAULTS.hoverMaxM);
  const overMax = Number(opts.overTravelMaxM) || LANDING_PROFILE_DEFAULTS.overTravelMaxM;
  const backlashMax = Number(opts.backlashTakeupM) || LANDING_PROFILE_DEFAULTS.backlashTakeupM;
  const maxTilt = Number(opts.headblockMaxTiltDeg) || LANDING_PROFILE_DEFAULTS.headblockMaxTiltDeg;
  const sepH = Number(opts.separationHeightM) || LANDING_PROFILE_DEFAULTS.separationHeightM;
  const base = makeBaseSample(u, 'trailer');

  if (u <= 0.14) {
    return {
      ...base, phase: 'APPROACH_MISALIGNED', phaseIndex: 0,
      cargoOffsetX: mis.misalignX, cargoOffsetZ: mis.misalignZ, cargoYawDeg: mis.misalignYawDeg,
      headblockOffsetX: mis.misalignX, headblockOffsetZ: mis.misalignZ,
      cargoClearanceM: +(startH + (0.032 - startH) * easeOut(u / 0.14)).toFixed(4)
    };
  }
  if (u <= 0.24) {
    const gw = Math.sin(Math.PI * ((u - 0.14) / 0.10));
    return {
      ...base, phase: 'GRAZING_TOUCH', phaseIndex: 1,
      cargoOffsetX: mis.misalignX, cargoOffsetZ: mis.misalignZ, cargoYawDeg: mis.misalignYawDeg,
      headblockOffsetX: mis.misalignX, headblockOffsetZ: mis.misalignZ,
      cargoClearanceM: +(0.032 - 0.022 * gw).toFixed(4),
      cargoRollDeg: +(0.55 * gw * Math.sign(mis.misalignZ || -1)).toFixed(3),
      cargoPitchDeg: +(0.32 * gw * Math.sign(mis.misalignX || 1)).toFixed(3),
      grazeForceT: +((cargoMassKg / 1000) * 0.22 * gw).toFixed(2), audioCue: 'steel_bolster_graze'
    };
  }
  if (u <= 0.56) {
    const p = (u - 0.24) / 0.32;
    const lag = solveTwoDofInertiaLag(p, durSec * 0.32, mis, cargoMassKg);
    return {
      ...base, phase: 'LOW_HOVER_MICRO_JOG', phaseIndex: 2,
      cargoOffsetX: +lag.cargoX.toFixed(4), cargoOffsetZ: +lag.cargoZ.toFixed(4),
      cargoYawDeg: +lag.cargoYawDeg.toFixed(3), cargoRollDeg: +lag.cargoRollDeg.toFixed(3), cargoPitchDeg: +lag.cargoPitchDeg.toFixed(3),
      headblockOffsetX: +lag.headblockX.toFixed(4), headblockOffsetZ: +lag.headblockZ.toFixed(4),
      headblockLagSec: lag.headblockLagSec, cargoClearanceM: +clamp(hoverH + 0.008 * Math.sin(Math.PI * p), 0.04, 0.075).toFixed(4)
    };
  }
  if (u <= 0.67) {
    const p = (u - 0.56) / 0.11, seated = p >= 0.92;
    return {
      ...base, phase: 'PIN_IN_SOCKET_DROP', phaseIndex: 3, cargoClearanceM: seated ? 0 : +(hoverH * (1 - easeOut(p))).toFixed(4),
      cargoSeatedOnTrailer: seated, touchdownImpactVyMps: seated ? -0.28 : 0, audioCue: seated ? 'air_suspension_hiss' : null
    };
  }
  if (u <= 0.79) {
    const p = (u - 0.67) / 0.12, ot = overMax * s5(p), pins = ot >= 0.018;
    return {
      ...base, phase: 'OVER_TRAVEL_SLACK_OFF', phaseIndex: 4, cargoSeatedOnTrailer: true,
      headblockOverTravelM: +ot.toFixed(4), headblockTiltDeg: +((ot / overMax) * maxTilt).toFixed(3),
      hoistCableSlackM: +ot.toFixed(4), hoistTensionRatio: +clamp(1 - ot / (overMax * 0.65), 0.04, 1.0).toFixed(3),
      landingPinsPressed: pins, spreaderSeatedMassKg: pins ? spreaderMassKg : Math.round(spreaderMassKg * s5(p)),
      audioCue: pins ? 'landing_pin_seat' : null
    };
  }
  if (u <= 0.89) {
    const p = (u - 0.79) / 0.10, unlockDone = p >= 0.42;
    const tp = unlockDone ? (p - 0.42) / 0.58 : 0, otRem = overMax * (1 - s5(tp));
    return {
      ...base, phase: 'UNLOCK_AND_BACKLASH', phaseIndex: 5, cargoSeatedOnTrailer: true, stsLocked: !unlockDone,
      headblockOverTravelM: +otRem.toFixed(4), headblockTiltDeg: +((otRem / overMax) * maxTilt).toFixed(3),
      hoistCableSlackM: +otRem.toFixed(4), backlashTakeupM: +(backlashMax * s5(tp)).toFixed(4),
      hoistTensionRatio: +(0.05 + 0.60 * s5(tp)).toFixed(3), landingPinsPressed: !unlockDone || otRem > 0.014,
      spreaderSeatedMassKg: Math.round(spreaderMassKg * (1 - 0.65 * s5(tp))), audioCue: unlockDone ? 'twistlock_clack' : null
    };
  }
  const p = (u - 0.89) / 0.11;
  return {
    ...base, phase: 'SEPARATION_AND_REBOUND', phaseIndex: 6, cargoSeatedOnTrailer: true, stsLocked: false,
    backlashTakeupM: backlashMax, spreaderClearanceAboveRoofM: +(sepH * s5(p)).toFixed(4),
    landingPinsPressed: false, hoistTensionRatio: 1.0, spreaderSeatedMassKg: 0, cameraShot: 'DEPARTURE_PULLBACK'
  };
}
