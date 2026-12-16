// @purpose: Nguồn chân lý thuần SI (0 DOM/Three.js) cho chuỗi khối lượng thực tế (Container ISO, Hàng dự án theo thể tích×tỷ trọng, Ten-xơ rỗng/đặc, chuỗi thiết bị dưới móc & ghép cặp xe/cáp hợp lý)
import { getIsoContainerSpec } from './IsoContainerCatalog.js';
import { getStsEquipmentMassSummary, normalizeStsFleet } from './sts/StsSuiteSpecs.js';
import { getOhfSpecForFt, isStsOhfActive } from './OhfSpecs.js';
import { listContainerTrailers, listGeneralCargoTrailers, listCompatibleTractorsForTrailer } from './TransportFleetCatalog.js';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const roundTo = (v, d = 3) => Math.round(v * Math.pow(10, d)) / Math.pow(10, d);

export const ISO_LOAD_REGIMES = Object.freeze({
  empty: { id: 'empty', labelVi: 'Rỗng (Tare)', labelEn: 'Empty (Tare)', minPayFrac: 0, maxPayFrac: 0 },
  light: { id: 'light', labelVi: 'Tải nhẹ (25–45%)', labelEn: 'Light Load (25–45%)', minPayFrac: 0.25, maxPayFrac: 0.45 },
  heavy: { id: 'heavy', labelVi: 'Đầy tải (75–100%)', labelEn: 'Heavy Full Load (75–100%)', minPayFrac: 0.75, maxPayFrac: 1.00 },
  overload_test: { id: 'overload_test', labelVi: 'Thử quá tải (105–130%)', labelEn: 'Overload Test (105–130%)', minGrossFrac: 1.05, maxGrossFrac: 1.30 }
});

export const PROJECT_CARGO_DENSITY_PROFILES = Object.freeze({
  coil: { rhoMin: 7600, rhoMax: 7850, fillMin: 0.48, fillMax: 0.72, minKg: 8000, maxKg: 32000, matClass: 'forged_steel' },
  steel_coil: { rhoMin: 7600, rhoMax: 7850, fillMin: 0.48, fillMax: 0.72, minKg: 8000, maxKg: 32000, matClass: 'forged_steel' },
  transformer: { rhoMin: 2050, rhoMax: 3050, fillMin: 0.45, fillMax: 0.65, minKg: 15000, maxKg: 55000, matClass: 'forged_steel' },
  pipe: { rhoMin: 7750, rhoMax: 7850, fillMin: 0.08, fillMax: 0.20, minKg: 1800, maxKg: 28000, matClass: 'forged_steel' },
  steel_pipe: { rhoMin: 7750, rhoMax: 7850, fillMin: 0.08, fillMax: 0.20, minKg: 1800, maxKg: 28000, matClass: 'forged_steel' },
  pressure_vessel: { rhoMin: 7750, rhoMax: 7850, fillMin: 0.14, fillMax: 0.28, minKg: 8500, maxKg: 38000, matClass: 'forged_steel' },
  car: { rhoMin: 420, rhoMax: 680, fillMin: 0.28, fillMax: 0.42, minKg: 1800, maxKg: 12500, matClass: 'sheet_steel' },
  machinery: { rhoMin: 1200, rhoMax: 2100, fillMin: 0.34, fillMax: 0.52, minKg: 2500, maxKg: 22000, matClass: 'forged_steel' },
  machinery_crate: { rhoMin: 850, rhoMax: 1550, fillMin: 0.42, fillMax: 0.65, minKg: 2500, maxKg: 22000, matClass: 'wood_crate' },
  wooden_crate: { rhoMin: 750, rhoMax: 1350, fillMin: 0.45, fillMax: 0.68, minKg: 2500, maxKg: 22000, matClass: 'wood_crate' },
  box: { rhoMin: 700, rhoMax: 1300, fillMin: 0.42, fillMax: 0.66, minKg: 2500, maxKg: 22000, matClass: 'wood_crate' },
  boat: { rhoMin: 580, rhoMax: 920, fillMin: 0.16, fillMax: 0.28, minKg: 2200, maxKg: 26000, matClass: 'brittle_part' },
  oog: { rhoMin: 1150, rhoMax: 2250, fillMin: 0.36, fillMax: 0.58, minKg: 4500, maxKg: 38000, matClass: 'forged_steel' },
  generator_skid: { rhoMin: 1150, rhoMax: 1950, fillMin: 0.40, fillMax: 0.60, minKg: 6000, maxKg: 32000, matClass: 'forged_steel' },
  wind_nacelle: { rhoMin: 1450, rhoMax: 2350, fillMin: 0.38, fillMax: 0.56, minKg: 12000, maxKg: 52000, matClass: 'forged_steel' },
  concrete_girder: { rhoMin: 2350, rhoMax: 2500, fillMin: 0.46, fillMax: 0.68, minKg: 12000, maxKg: 45000, matClass: 'concrete_quay' }
});

export function resolveRealisticIsoContainerMassAndCog({ isoCode = '22G1', regime = 'heavy', rng = Math.random, allowOverload = false } = {}) {
  const spec = getIsoContainerSpec(isoCode);
  const tareKg = Math.round((Number(spec.tareT) || 2.25) * 1000);
  const maxGrossKg = Math.round((Number(spec.maxGrossT) || 30.48) * 1000);
  const maxPayloadKg = Math.max(1000, maxGrossKg - tareKg);
  const intL = Number(spec.int?.L) || Math.max(2.5, (Number(spec.ext?.L) || 6.058) - 0.16);
  const intW = Number(spec.int?.W) || Math.max(2.0, (Number(spec.ext?.W) || 2.438) - 0.086);
  const intH = Number(spec.int?.H) || Math.max(1.0, (Number(spec.ext?.H) || 2.591) - 0.198);

  let effRegime = ISO_LOAD_REGIMES[regime] ? regime : 'heavy';
  if (effRegime === 'overload_test' && !allowOverload) effRegime = 'heavy';

  let grossMassKg = tareKg;
  if (effRegime === 'empty') {
    grossMassKg = tareKg;
  } else if (effRegime === 'overload_test') {
    const f = 1.05 + clamp(rng(), 0, 1) * 0.25;
    grossMassKg = Math.round(maxGrossKg * f);
  } else {
    const r = ISO_LOAD_REGIMES[effRegime];
    const payFrac = r.minPayFrac + clamp(rng(), 0, 1) * (r.maxPayFrac - r.minPayFrac);
    grossMassKg = Math.round(tareKg + maxPayloadKg * payFrac);
  }
  const payloadMassKg = Math.max(0, grossMassKg - tareKg);
  const payRatio = clamp(payloadMassKg / maxPayloadKg, 0, 1);
  const cogX = effRegime === 'empty'
    ? roundTo((rng() * 2 - 1) * 0.015 * intL, 3)
    : roundTo((rng() * 2 - 1) * Math.min(0.85, 0.34 * intL) * (0.25 + 0.75 * payRatio), 3);
  const cogZ = effRegime === 'empty'
    ? roundTo((rng() * 2 - 1) * 0.012 * intW, 3)
    : roundTo((rng() * 2 - 1) * Math.min(0.32, 0.28 * intW) * (0.25 + 0.75 * payRatio), 3);
  const cogY = effRegime === 'empty'
    ? roundTo(-0.04 * (Number(spec.ext?.H) || 2.591), 3)
    : roundTo((-0.24 + clamp(rng(), 0, 1) * 0.38) * intH * 0.5, 3);

  return {
    isoCode: spec.isoCode, regime: effRegime, tareKg, maxGrossKg, maxPayloadKg,
    grossMassKg, payloadMassKg, massT: roundTo(grossMassKg / 1000, 2),
    cogOffsetM: {
      x: clamp(cogX, -0.42 * intL, 0.42 * intL),
      y: clamp(cogY, -0.28 * intH, 0.20 * intH),
      z: clamp(cogZ, -0.36 * intW, 0.36 * intW)
    }
  };
}

export function computeContainerInertiaTensorSI({ isoCode = '22G1', grossMassKg = 24000, cogOffsetM = { x: 0, y: 0, z: 0 }, L, W, H } = {}) {
  const spec = isoCode ? getIsoContainerSpec(isoCode) : null;
  const extL = Math.max(0.5, Number(L) || Number(spec?.ext?.L) || 6.058);
  const extW = Math.max(0.5, Number(W) || Number(spec?.ext?.W) || 2.438);
  const extH = Math.max(0.4, Number(H) || Number(spec?.ext?.H) || 2.591);
  const tareKg = Math.max(500, Math.round((Number(spec?.tareT) || 2.25) * 1000));
  const totalKg = Math.max(100, Number(grossMassKg) || tareKg);
  const shellKg = Math.min(totalKg, tareKg);
  const payloadKg = Math.max(0, totalKg - shellKg);

  // Outer hollow shell (mass distributed at outer steel skin panels -> higher radius of gyration)
  const inL = Math.max(extL * 0.88, extL - 0.16), inW = Math.max(extW * 0.88, extW - 0.10), inH = Math.max(extH * 0.82, extH - 0.20);
  const areaWalls = 2 * (extL * extW + extL * extH + extW * extH);
  const shellFactor = 1.0 + clamp(0.42 * (inL * inW * inH) / (extL * extW * extH), 0.15, 0.42);
  const iShellX = (shellKg / 12) * (extH * extH + extW * extW) * shellFactor;
  const iShellY = (shellKg / 12) * (extL * extL + extW * extW) * shellFactor;
  const iShellZ = (shellKg / 12) * (extL * extL + extH * extH) * shellFactor;

  const pL = inL * 0.78, pW = inW * 0.78, pH = inH * 0.65;
  const dx = Number(cogOffsetM?.x) || 0, dy = Number(cogOffsetM?.y) || 0, dz = Number(cogOffsetM?.z) || 0;
  const d2 = dx * dx + dy * dy + dz * dz;
  const iPayX = payloadKg > 0 ? (payloadKg / 12) * (pH * pH + pW * pW) + payloadKg * (d2 - dx * dx) : 0;
  const iPayY = payloadKg > 0 ? (payloadKg / 12) * (pL * pL + pW * pW) + payloadKg * (d2 - dy * dy) : 0;
  const iPayZ = payloadKg > 0 ? (payloadKg / 12) * (pL * pL + pH * pH) + payloadKg * (d2 - dz * dz) : 0;

  return {
    massKg: totalKg, shellKg, payloadKg, areaWallsM2: roundTo(areaWalls, 2),
    ixx: iShellX + iPayX, iyy: iShellY + iPayY, izz: iShellZ + iPayZ,
    ixy: -payloadKg * dx * dy, ixz: -payloadKg * dx * dz, iyz: -payloadKg * dy * dz,
    radiusGyrationXM: Math.sqrt((iShellX + iPayX) / totalKg),
    radiusGyrationYM: Math.sqrt((iShellY + iPayY) / totalKg),
    radiusGyrationZM: Math.sqrt((iShellZ + iPayZ) / totalKg)
  };
}

export function resolveRealisticProjectCargoSpec({ cargoType = 'machinery', L = 5.4, W = 2.2, H = 2.4, wallThicknessM = null, rng = Math.random, allowOverload = false } = {}) {
  const key = String(cargoType || 'machinery').toLowerCase();
  const prof = PROJECT_CARGO_DENSITY_PROFILES[key] || PROJECT_CARGO_DENSITY_PROFILES.machinery;
  const cL = Math.max(0.8, Number(L) || 5.4), cW = Math.max(0.6, Number(W) || 2.2), cH = Math.max(0.5, Number(H) || 2.4);
  const t = clamp(clamp(rng(), 0, 1), 0, 1);
  const rho = prof.rhoMin + t * (prof.rhoMax - prof.rhoMin);
  const fill = prof.fillMin + clamp(rng(), 0, 1) * (prof.fillMax - prof.fillMin);

  let rawMassKg;
  if (key === 'pipe' || key === 'steel_pipe') {
    const od = Math.min(cW, cH);
    const wall = clamp(Number(wallThicknessM) || (0.014 + clamp(rng(), 0, 1) * 0.024), 0.010, od * 0.2);
    const steelArea = Math.PI * (od - wall) * wall;
    rawMassKg = steelArea * cL * 7850;
  } else if (key === 'coil' || key === 'steel_coil') {
    const od = Math.min(cW, cH);
    const id = od * 0.36;
    rawMassKg = 0.25 * Math.PI * (od * od - id * id) * cL * 7850 * 0.88;
  } else {
    rawMassKg = cL * cW * cH * fill * rho;
  }

  const ceilingKg = allowOverload ? prof.maxKg * 1.25 : prof.maxKg;
  const grossMassKg = Math.round(clamp(rawMassKg, prof.minKg, ceilingKg));
  const envelopeVol = cL * cW * cH;
  return {
    cargoType: key, L: cL, W: cW, H: cH, grossMassKg, massT: roundTo(grossMassKg / 1000, 2),
    bulkDensityKgM3: roundTo(grossMassKg / envelopeVol, 1),
    materialClass: prof.matClass,
    cogOffsetM: { x: roundTo((rng() * 2 - 1) * Math.min(0.45, cL * 0.08), 3), y: roundTo(-0.08 * cH, 3), z: roundTo((rng() * 2 - 1) * Math.min(0.22, cW * 0.08), 3) }
  };
}

export function computeTrueSuspendedMassChain(state = {}) {
  const cargoMassKg = Math.max(100, Number(state.cargoMassKg) || (Number(state.weight) || 22) * 1000);
  const isFlatRack = /^22P|^42P|^45P|^L5P|^29P|flatrack|platform/i.test(String(state.isoCode || state.cargoType || ''));
  const hasOog = isFlatRack && state.oogHasCargo !== false && (Number(state.oogOh) > 0 || Number(state.oogCargoWeightT) > 0);
  const oogSkidLashingKg = hasOog ? Math.round(clamp(cargoMassKg * 0.035, 180, 1450)) : 0;

  let spreaderOrBeamKg = 0;
  let ohfFrameKg = 0;
  const bt = state.beamType || 'none';
  if (bt === 'container_spreader' || bt === 'sts_spreader') {
    const rawFleet = state.stsFleetFamily ? normalizeStsFleet(state.stsFleetFamily) : (state.stsTwinLift ? 'twin_sts' : 'single_sts');
    const isOhf = isStsOhfActive(state) || rawFleet === 'ohf';
    const spreaderFleet = rawFleet === 'ohf' ? 'twin_sts' : rawFleet;
    const mode = state.stsIsoMode || (state.stsTwinLift ? '2x20ft_cell' : `${state.stsSizeFt || 40}ft`);
    spreaderOrBeamKg = Math.round(getStsEquipmentMassSummary(spreaderFleet, mode, state.stsIncludeHeadblock !== false).totalTareT * 1000);
    if (isOhf) ohfFrameKg = Math.round(getOhfSpecForFt(state.stsSizeFt || 40).tareT * 1000);
  } else if (bt !== 'none') {
    spreaderOrBeamKg = Math.round((Number(state.gear?.beam?.massT) || (Number(state.L) >= 10 ? 1.85 : 0.95)) * 1000);
  }

  const slingsKg = Math.round(Number(state.slingsMassKg) || ((Number(state.slingsMassT) || 0.24) * 1000));
  const shacklesKg = Math.round(Number(state.shacklesMassKg) || ((Number(state.shacklesMassT) || 0.08) * 1000));
  const slingsAndShacklesKg = slingsKg + shacklesKg;
  const hookBlockKg = Math.round(Number(state.gear?.hook?.massKg) || 480);
  const belowHookMassKg = cargoMassKg + oogSkidLashingKg + spreaderOrBeamKg + ohfFrameKg + slingsAndShacklesKg;
  const craneTipMassKg = belowHookMassKg + hookBlockKg;

  return {
    cargoMassKg, oogSkidLashingKg, spreaderOrBeamKg, ohfFrameKg, slingsAndShacklesKg, hookBlockKg,
    belowHookMassKg, belowHookMassT: roundTo(belowHookMassKg / 1000, 3),
    craneTipMassKg, craneTipMassT: roundTo(craneTipMassKg / 1000, 3)
  };
}

export function selectMatchedRiggingAndTransport({ cargoType = 'iso40', isoCode = '', isIsoContainer = true, L = 12.192, W = 2.438, grossMassKg = 24000, mode = 'realistic_ops', rng = Math.random } = {}) {
  const massT = grossMassKg / 1000;
  const isStress = mode === 'stress_test';
  const beamType = isIsoContainer
    ? (rng() < 0.72 || isStress ? 'container_spreader' : 'spreader')
    : (L >= 8.0 || massT >= 20 ? (rng() < 0.5 ? 'spreader' : 'lifting_beam') : 'none');
  const legCount = beamType === 'lifting_beam' ? 2 : 4;
  const nominalLegT = (massT / (legCount * Math.sin((58 * Math.PI) / 180) * 0.85));
  const wllT = isStress
    ? Math.max(2, roundTo(nominalLegT * (0.52 + clamp(rng(), 0, 1) * 0.28), 1))
    : Math.max(4, Math.ceil((nominalLegT * 1.35) / 2) * 2);
  const slingDiaMm = Math.max(14, Math.min(48, Math.ceil(Math.sqrt(wllT / 0.0163) / 2) * 2));

  const ft = L >= 13.0 ? 45 : (L >= 9.0 ? 40 : 20);
  const isTank = /^22T|^42T/i.test(String(isoCode || ''));
  const isFlat = /^22P|^42P|^45P|^L5P|^29P/i.test(String(isoCode || ''));
  let trailers = isIsoContainer
    ? listContainerTrailers(ft, { isoCode, isTank, isFlatRack: isFlat })
    : listGeneralCargoTrailers({ lengthM: L, widthM: W });

  if (!isStress && trailers.length > 1) {
    const heavyIds = new Set(['LOWBED_5AXLE_RAMPS', 'RGN_LOWBOY_4AXLE', 'SPMT_6AXLE_PPU', 'FLATBED_STD_40FT', 'SKELETON_40FT_STRAIGHT', 'EXTENDABLE_COMBI_EU', 'GOOSENECK_40FT_HC']);
    const filtered = massT >= 26
      ? trailers.filter((t) => heavyIds.has(t.id) || (Number(t.dimsM?.L) || 0) >= 11)
      : (ft <= 20 && massT <= 24 ? trailers.filter((t) => /20FT|DROPFRAME|FLATBED|SLIDER/i.test(t.id)) : trailers);
    if (filtered.length) trailers = filtered;
  } else if (isStress && trailers.length > 1 && ft <= 20) {
    const light = trailers.filter((t) => t.id === 'SKELETON_20FT_2AXLE');
    if (light.length) trailers = light;
  }

  const pickedTrailer = trailers.length ? trailers[Math.floor(clamp(rng(), 0, 0.9999) * trailers.length)] : null;
  const tractors = pickedTrailer ? listCompatibleTractorsForTrailer(pickedTrailer) : [];
  const pickedTractor = tractors.length ? tractors[Math.floor(clamp(rng(), 0, 0.9999) * tractors.length)] : null;

  const stsFleet = isFlat ? 'ohf' : (massT > 32 ? 'twin_sts' : 'single_sts');
  const stsModelId = isFlat ? 'SL-OHF50' : (stsFleet === 'twin_sts' ? 'SL-TL65' : 'SL-SL41');
  return {
    mode: isStress ? 'stress_test' : 'realistic_ops', beamType, stsFleet, stsModelId,
    wllT, slingDiaMm,
    preferredTrailerA: pickedTrailer?.id || null,
    preferredTractorA: pickedTractor?.id || null
  };
}
