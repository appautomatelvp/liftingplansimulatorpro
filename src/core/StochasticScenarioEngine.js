// @purpose: Bộ sinh hàng trăm tình huống nâng hạ ngẫu nhiên tái lập 100% theo hạt giống Seed (Mulberry32 PRNG) + Hộp đen Chấm điểm Kỹ thuật chuẩn SI (0 DOM/Three.js)
import { ISO_CONTAINER_CATALOG } from './IsoContainerCatalog.js';
import { computeTransferScenarioLayout } from './TractorTrailerCoupler.js';
import {
  resolveRealisticIsoContainerMassAndCog,
  resolveRealisticProjectCargoSpec,
  computeTrueSuspendedMassChain,
  selectMatchedRiggingAndTransport
} from './RealisticMassAndLoadChainPolicy.js';

const ISO_SPECS_LIST = Object.freeze(Array.isArray(ISO_CONTAINER_CATALOG) ? ISO_CONTAINER_CATALOG : Object.values(ISO_CONTAINER_CATALOG || {}));
const CORNERS = Object.freeze(['FL', 'FR', 'RL', 'RR']);
const BEAUFORT_WIND_MPS = Object.freeze([0.3, 1.2, 2.8, 4.8, 7.2, 9.8, 12.6, 15.8, 19.2, 23.0]);

export const PROJECT_CARGO_SANDBOX_POOL = Object.freeze([
  { id: 'transformer', vi: 'Máy biến áp 3 pha OOG', en: '3-Phase OOG Transformer', L: 5.4, W: 2.35, H: 2.75, massT: 32 },
  { id: 'pressure_vessel', vi: 'Bồn áp lực công nghiệp', en: 'Industrial Pressure Vessel', L: 8.6, W: 2.40, H: 2.45, massT: 26 },
  { id: 'steel_coil', vi: 'Cuộn thép cán nóng', en: 'Hot-Rolled Steel Coil', L: 2.4, W: 2.10, H: 2.10, massT: 24 },
  { id: 'steel_pipe', vi: 'Ống thép dẫn dầu OOG', en: 'Offshore Steel Line Pipe', L: 11.8, W: 1.55, H: 1.55, massT: 18 },
  { id: 'machinery_crate', vi: 'Kiện máy CNC đóng gỗ', en: 'Timber-Crated CNC Machine', L: 5.8, W: 2.30, H: 2.40, massT: 19 },
  { id: 'generator_skid', vi: 'Tổ máy phát điện công nghiệp', en: 'Industrial Generator Skid', L: 6.2, W: 2.25, H: 2.55, massT: 22 },
  { id: 'wind_nacelle', vi: 'Cụm truyền động tua-bin gió', en: 'Wind Turbine Gearbox Unit', L: 7.4, W: 2.50, H: 2.65, massT: 36 },
  { id: 'concrete_girder', vi: 'Dầm cầu bê tông đúc sẵn', en: 'Precast Concrete Girder', L: 11.5, W: 1.45, H: 1.85, massT: 28 }
]);

/** Deterministic Mulberry32 PRNG (100% reproducible across sessions & Monte-Carlo tests). */
export function createMulberry32(seed = 1) {
  let a = (Number(seed) >>> 0) || 1;
  return function nextRand() {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pickFrom(rng, arr) {
  return arr[Math.floor(rng() * arr.length) % arr.length];
}

function roundTo(val, digits = 3) {
  const p = Math.pow(10, digits);
  return Math.round(val * p) / p;
}

/**
 * Generates a reproducible, physics-valid random maritime/heavy-haul lifting scenario from integer `seed`.
 */
export function generateStochasticScenario(seed = 1, opts = {}) {
  const safeSeed = Math.max(1, Math.floor(Math.abs(Number(seed) || 1)));
  const rng = createMulberry32(safeSeed);
  const mode = opts.mode === 'stress_test' ? 'stress_test' : 'realistic_ops';
  const isStress = mode === 'stress_test';

  const useIso = opts.forceIso !== undefined ? Boolean(opts.forceIso) : rng() < 0.72;
  let cargo;
  let loadRegime = 'heavy';
  let realisticCog = { x: 0, y: 0, z: 0 };
  if (useIso && ISO_SPECS_LIST.length) {
    const spec = pickFrom(rng, ISO_SPECS_LIST);
    const regimeRoll = rng();
    loadRegime = isStress && regimeRoll < 0.45
      ? 'overload_test'
      : (regimeRoll < 0.16 ? 'empty' : (regimeRoll < 0.44 ? 'light' : 'heavy'));
    const massSpec = resolveRealisticIsoContainerMassAndCog({ isoCode: spec.isoCode, regime: loadRegime, rng, allowOverload: isStress });
    realisticCog = massSpec.cogOffsetM;
    cargo = {
      isIsoContainer: true, isoCode: spec.isoCode, cargoType: spec.legacyType || 'iso40', category: spec.category || 'dry',
      labelVi: `${spec.isoCode} · ${spec.nameVi || spec.isoCode}`, labelEn: `${spec.isoCode} · ${spec.nameEn || spec.isoCode}`,
      L: Number(spec.ext?.L) || 12.192, W: Number(spec.ext?.W) || 2.438, H: Number(spec.ext?.H) || 2.591,
      massT: massSpec.massT, tareKg: massSpec.tareKg, maxGrossKg: massSpec.maxGrossKg, loadRegime
    };
  } else {
    const p = pickFrom(rng, PROJECT_CARGO_SANDBOX_POOL);
    const projSpec = resolveRealisticProjectCargoSpec({ cargoType: p.id, L: p.L, W: p.W, H: p.H, rng, allowOverload: isStress });
    realisticCog = projSpec.cogOffsetM;
    loadRegime = isStress ? 'overload_test' : 'project_density';
    cargo = {
      isIsoContainer: false, isoCode: null, cargoType: p.id, category: 'project',
      labelVi: p.vi, labelEn: p.en, L: p.L, W: p.W, H: p.H,
      massT: projSpec.massT, bulkDensityKgM3: projSpec.bulkDensityKgM3, materialClass: projSpec.materialClass, loadRegime
    };
  }

  const matched = selectMatchedRiggingAndTransport({
    cargoType: cargo.cargoType, isoCode: cargo.isoCode || '', isIsoContainer: cargo.isIsoContainer,
    L: cargo.L, W: cargo.W, grossMassKg: Math.round(cargo.massT * 1000), mode, rng
  });

  const modes = cargo.isIsoContainer
    ? ['trailer_to_trailer', 'trailer_to_ground', 'ground_to_trailer', 'none']
    : ['trailer_to_ground', 'ground_to_trailer', 'none'];
  const transportMode = opts.transportMode || pickFrom(rng, modes);
  const layout = computeTransferScenarioLayout({
    mode: transportMode,
    isIsoContainer: cargo.isIsoContainer,
    isoCode: cargo.isoCode || '',
    L: cargo.L, W: cargo.W, H: cargo.H,
    preferredTrailerA: matched.preferredTrailerA,
    preferredTractorA: matched.preferredTractorA,
    seed: safeSeed * 31 + 17
  });

  // Randomized Hidden CoG eccentricity bounded inside physical internal cavity (forces 0.3m Check-Lift!)
  const hasHiddenCog = rng() < 0.78;
  const cogX = hasHiddenCog ? realisticCog.x : 0;
  const cogZ = hasHiddenCog ? realisticCog.z : 0;

  // Randomized Jammed Twistlocks (1/4 or 2/4 corners stuck on Rig A or B)
  const hasJammedLock = cargo.isIsoContainer && transportMode !== 'none' && rng() < 0.62;
  const jammedCount = hasJammedLock ? (rng() < 0.65 ? 1 : 2) : 0;
  const shuffledCorners = [...CORNERS].sort(() => rng() - 0.5);
  const jammedCorners = shuffledCorners.slice(0, jammedCount);
  const jammedRigId = (transportMode === 'trailer_to_trailer' && rng() < 0.35) ? 'B' : 'A';

  // Randomized Weather (Beaufort 0..9 + Rain reducing Coulomb friction mu)
  const beaufort = Math.floor(rng() * 10);
  const windSpeedMps = roundTo(BEAUFORT_WIND_MPS[beaufort] * (0.9 + rng() * 0.2), 1);
  const windAzimuthDeg = Math.round(rng() * 360);
  const rainMmH = rng() < 0.42 ? roundTo(6 + rng() * 24, 1) : 0;
  const isWet = rainMmH > 5;
  const frictionMu = isWet ? 0.25 : 0.42;

  // Sharp edges without corner protector (D/d derating) + dunnage/slope
  const sharpEdgeNoProtector = rng() < 0.40;
  const ddDeratingFactor = sharpEdgeNoProtector ? (rng() < 0.5 ? 0.65 : 0.80) : 1.0;
  const dunnageMisalignedM = roundTo((rng() * 2 - 1) * 0.22, 3);
  const groundSlopeDeg = transportMode === 'none' ? roundTo(rng() * 4.5, 2) : 0;

  const dt = layout?.dropTarget || { x: 0, y: 0, z: 5.4 };
  const missionTarget = {
    x: roundTo(Number(dt.x) || 0, 3),
    y: roundTo(Number(dt.y) || 0, 3),
    z: roundTo(Number(dt.z) || 0, 3),
    yawDeg: transportMode === 'none' ? Math.round((rng() * 2 - 1) * 15) : 0,
    toleranceM: 0.015
  };

  const recommendedRigging = matched.beamType;
  const massChain = computeTrueSuspendedMassChain({
    cargoType: cargo.cargoType, isoCode: cargo.isoCode || '', weight: cargo.massT, L: cargo.L,
    beamType: recommendedRigging, stsFleetFamily: matched.stsFleet,
    stsSizeFt: cargo.L >= 13 ? 45 : (cargo.L >= 9 ? 40 : 20)
  });

  return {
    seed: safeSeed, randomMode: mode, loadRegime, cargo, transportMode, recommendedRigging,
    beamType: matched.beamType, stsModelId: matched.stsModelId, stsFleet: matched.stsFleet,
    wllT: matched.wllT, slingDiaMm: matched.slingDiaMm,
    preferredTrailerA: matched.preferredTrailerA, preferredTractorA: matched.preferredTractorA,
    massChain, layout,
    hazards: {
      hiddenCogOffsetM: { x: cogX, z: cogZ },
      significantCogHazard: Math.abs(cogX) >= 0.30 || Math.abs(cogZ) >= 0.15,
      jammedTwistlocks: { active: jammedCount > 0, rigId: jammedRigId, jammedCorners },
      weather: { beaufort, windSpeedMps, windAzimuthDeg, rainMmH, isWet, frictionMu },
      sharpEdgeNoProtector,
      ddDeratingFactor,
      dunnageMisalignedM,
      groundSlopeDeg
    },
    missionTarget,
    summaryVi: `Seed #${safeSeed} · ${cargo.labelVi} (${cargo.massT}t) · Gió cấp ${beaufort} (${windSpeedMps} m/s)${isWet ? ` · Mưa ${rainMmH} mm/h` : ''}`,
    summaryEn: `Seed #${safeSeed} · ${cargo.labelEn} (${cargo.massT}t) · Beaufort ${beaufort} (${windSpeedMps} m/s)${isWet ? ` · Rain ${rainMmH} mm/h` : ''}`
  };
}

/**
 * Engineering Telemetry Black-Box Scorer (0..100 + Incident Root-Cause Report).
 */
export function evaluateSandboxTelemetryBlackBox({ scenario, telemetry = {} } = {}) {
  let score = 100;
  const penalties = [];
  const tolM = Number(scenario?.missionTarget?.toleranceM) || 0.015;
  const seatErrM = Math.max(0, Number(telemetry.seatErrorM) || 0);
  const maxTiltDeg = Math.abs(Number(telemetry.maxTiltDeg) || 0);
  const maxUtilPct = Math.max(0, Number(telemetry.maxWllUtilPct) || 0);
  const collisions = Math.max(0, Math.floor(Number(telemetry.collisionCount) || 0));

  if (seatErrM > tolM) {
    const p = Math.min(25, Math.round(((seatErrM - tolM) / 0.05) * 15));
    score -= p;
    penalties.push({ code: 'SEAT_ACCURACY', pts: -p, msgVi: `Lệch tâm đặt gù ${(seatErrM * 1000).toFixed(0)} mm (> 15 mm)`, msgEn: `Seat offset ${(seatErrM * 1000).toFixed(0)} mm (> 15 mm)` });
  }
  if (maxTiltDeg > 4.0) {
    const p = Math.min(20, Math.round((maxTiltDeg - 4.0) * 3));
    score -= p;
    penalties.push({ code: 'EXCESS_TILT', pts: -p, msgVi: `Góc nghiêng cực đại ${maxTiltDeg.toFixed(1)}° (> 4° — cần Nhớm cáp 0.3 m kiểm tra CoG)`, msgEn: `Max tilt ${maxTiltDeg.toFixed(1)}° (> 4° — perform 0.3 m Check-Lift)` });
  }
  if (maxUtilPct > 100) {
    const p = Math.min(35, Math.round((maxUtilPct - 100) * 1.2));
    score -= p;
    penalties.push({ code: 'WLL_OVERLOAD', pts: -p, msgVi: `Quá tải dây cáp ${maxUtilPct.toFixed(0)}% WLL`, msgEn: `Sling overload ${maxUtilPct.toFixed(0)}% WLL` });
  }
  if (collisions > 0) {
    const p = Math.min(25, collisions * 6);
    score -= p;
    penalties.push({ code: 'COLLISION_EVENTS', pts: -p, msgVi: `${collisions} lần cạ gù / va chạm hiện trường`, msgEn: `${collisions} collision / twistlock graze events` });
  }

  const criticalFailures = [];
  if (telemetry.cableSnapped) criticalFailures.push('CABLE_RUPTURE');
  if (telemetry.kingpinSheared) criticalFailures.push('KINGPIN_SHEAR');
  if (telemetry.cargoTipped) criticalFailures.push('CARGO_TIPOVER');
  if (criticalFailures.length > 0) score = Math.min(score, 20);

  score = Math.max(0, Math.min(100, Math.round(score)));
  const grade = criticalFailures.length > 0 || score < 50 ? 'FAIL' : (score >= 88 ? 'A' : (score >= 72 ? 'B' : 'C'));
  return {
    seed: scenario?.seed || 1,
    score,
    grade,
    passed: grade !== 'FAIL',
    penalties,
    criticalFailures,
    incidentReport: criticalFailures.length > 0
      ? `INCIDENT [${criticalFailures.join(', ')}] on Seed #${scenario?.seed || 1}: Check jammed twistlocks, hidden CoG & D/d sharp-edge derating before full hoist.`
      : `SAFE COMPLETION (Score ${score}/100, Grade ${grade}) on Seed #${scenario?.seed || 1}.`
  };
}
