// @purpose: Cầu nối hàm thuần giữa 4 công cụ tính nhanh công khai và lõi tiêu chuẩn [LOCKED] (slingAngle, wireRope, chain, syntheticSling, GroundPressureEngine) + sinh đường dẫn mở thẳng vào Xưởng 3D /app/
import { lafOf, evaluateAngleStatus, computeLegTension } from '../core/standards/slingAngle.js';
import { computeWireRopeSpec } from '../core/standards/wireRope.js';
import { computeChainSpec } from '../core/standards/chain.js';
import { computeSyntheticSlingSpec } from '../core/standards/syntheticSling.js';
import { computeShackleSideDerate, computeShackleMassKg } from '../core/standards/hardware.js';
import { GroundPressureEngine, SOIL_BEARING_LIBRARY } from '../core/GroundPressureEngine.js';

export const SOIL_OPTIONS = Object.entries(SOIL_BEARING_LIBRARY).map(([key, s]) => ({
  key,
  id: s.id,
  name: s.name,
  capacityTPerM2: s.capacityTPerM2
}));

/**
 * 1. Sling Angle & Tension Calculator (Engineering Mechanics Reference)
 */
export function calcSlingTensionTool({
  loadT = 20,
  legs = 4,
  angleDeg = 60,
  kDyn = 1.1,
  slingWllT = 12
} = {}) {
  const mass = Math.max(0.1, Number(loadT) || 20);
  const nLegs = Math.max(1, Math.min(4, Math.round(Number(legs) || 4)));
  const alpha = Math.max(15, Math.min(90, Number(angleDeg) || 60));
  const dyn = Math.max(1.0, Math.min(2.0, Number(kDyn) || 1.1));
  const wll = Math.max(0.5, Number(slingWllT) || 12);

  // Conservative 4-leg rigid lift assumption: asymmetric load share (effective legs = 2.667)
  const effectiveLegs = nLegs === 4 ? 2.667 : nLegs;
  const staticShareT = mass / effectiveLegs;
  const laf = lafOf(alpha);
  const legTensionT = computeLegTension(staticShareT, dyn, alpha);
  const horizontalForceT = legTensionT * Math.cos((alpha * Math.PI) / 180);
  const utilizationPct = (legTensionT / wll) * 100;
  const angleEval = evaluateAngleStatus(alpha);
  const status = utilizationPct > 100 || angleEval.isCritical
    ? 'FAIL'
    : (utilizationPct >= 80 || angleEval.isWarning ? 'WARN' : 'SAFE');

  return {
    loadT: mass,
    legs: nLegs,
    angleDeg: alpha,
    laf: Math.round(laf * 1000) / 1000,
    staticShareT: Math.round(staticShareT * 100) / 100,
    legTensionT: Math.round(legTensionT * 100) / 100,
    horizontalForceT: Math.round(horizontalForceT * 100) / 100,
    utilizationPct: Math.round(utilizationPct * 10) / 10,
    angleStatus: angleEval.status,
    status
  };
}

/**
 * 2. Rigging Gear WLL / SWL Reference Lookup (Wire Rope, Alloy Chain G80/G100, Synthetic Webbing, Shackle)
 */
export function lookupRiggingWllTool({
  category = 'wire',
  sizeMm = 26,
  grade = '1960',
  parts = 1,
  sideAngleDeg = 0
} = {}) {
  const size = Math.max(6, Number(sizeMm) || 26);
  const p = Math.max(1, Math.min(4, Math.round(Number(parts) || 1)));

  if (category === 'chain') {
    const spec = computeChainSpec({ diameterMm: size, grade: String(grade || 'g80'), parts: p });
    return {
      category: 'chain',
      standard: spec.standard || 'Engineering Mechanics Reference (Alloy Chain 4:1)',
      wllT: Math.round((spec.wllT || 0) * 100) / 100,
      mblT: Math.round((spec.mblT || 0) * 100) / 100,
      safetyFactor: 4.0,
      isBlocked: Boolean(spec.isBlocked),
      note: spec.error || `Grade ${String(grade).toUpperCase()} alloy lifting chain`
    };
  }
  if (category === 'web' || category === 'round_sling') {
    const spec = computeSyntheticSlingSpec({ slingType: category, widthOrDiaMm: size, parts: p });
    return {
      category,
      standard: spec.standard || 'Engineering Mechanics Reference (Polyester Sling 7:1)',
      wllT: Math.round((spec.wllT || 0) * 100) / 100,
      mblT: Math.round((spec.mblT || 0) * 100) / 100,
      safetyFactor: 7.0,
      isBlocked: false,
      note: spec.colorLabel || 'Color-coded polyester lifting sling'
    };
  }
  if (category === 'shackle') {
    const nominalWll = Math.max(0.5, Number(sizeMm) || 17);
    const derate = computeShackleSideDerate('bow_shackle', Number(sideAngleDeg) || 0);
    const factor = Number(derate?.factor ?? derate?.derateFactor ?? 1.0);
    const effectiveWll = nominalWll * factor;
    return {
      category: 'shackle',
      standard: 'Engineering Mechanics Reference (Safety Bow Shackle 6:1)',
      wllT: Math.round(effectiveWll * 100) / 100,
      mblT: Math.round(nominalWll * 6.0 * 100) / 100,
      safetyFactor: 6.0,
      isBlocked: false,
      massKg: Math.round(computeShackleMassKg(nominalWll) * 10) / 10,
      note: factor < 1 ? `Side-load derated to ${Math.round(factor * 100)}%` : 'In-line rated (100% WLL)'
    };
  }
  const spec = computeWireRopeSpec({ diameterMm: size, tensileGrade: Number(grade) || 1960, parts: p });
  return {
    category: 'wire',
    standard: spec.standard,
    wllT: Math.round((spec.wllT || 0) * 100) / 100,
    mblT: Math.round((spec.mblT || 0) * 100) / 100,
    safetyFactor: 5.0,
    isBlocked: false,
    note: `6x36 IWRC · ${Number(grade) || 1960} N/mm²`
  };
}

/**
 * 3. Ground Bearing Pressure Reference Calculator (Dunnage / Support Pad)
 */
export function calcGroundPressureTool({
  outriggerLoadT = 35,
  matLengthM = 2.0,
  matWidthM = 2.0,
  soilKey = 'COMPACTED_GRAVEL'
} = {}) {
  const engine = new GroundPressureEngine({ soilType: soilKey });
  const areaM2 = Math.max(0.25, (Number(matLengthM) || 2) * (Number(matWidthM) || 2));
  const res = engine.evaluateSoilSafety(Number(outriggerLoadT) || 35, areaM2);
  return {
    outriggerLoadT: Math.max(0.1, Number(outriggerLoadT) || 35),
    matAreaM2: Math.round(areaM2 * 100) / 100,
    pressureTPerM2: Math.round(res.pressureTPerM2 * 100) / 100,
    pressureKPa: Math.round(res.pressureKPa * 10) / 10,
    allowableTPerM2: res.allowableTPerM2,
    utilizationPct: res.soilUtilizationPct,
    requiredMatAreaM2: res.requiredMatAreaM2,
    recommendedMatName: res.recommendedMat?.name || 'Steel Mat',
    soilName: engine.selectedSoil.name,
    status: res.status === 'SAFE' ? 'SAFE' : (res.status === 'WARNING_SOIL' ? 'WARN' : 'FAIL')
  };
}

/**
 * 4. Center of Gravity (CoG) & 4-Point Asymmetric Load Split Checker (Reference Mechanics)
 */
export function calcCogAsymmetricTool({
  loadT = 24,
  lengthM = 12,
  widthM = 2.44,
  cogX = 0.8,
  cogZ = 0.15
} = {}) {
  const mass = Math.max(0.1, Number(loadT) || 24);
  const L = Math.max(1.0, Number(lengthM) || 12);
  const W = Math.max(0.6, Number(widthM) || 2.44);
  const halfL = L * 0.5;
  const halfW = W * 0.5;
  const x = Math.max(-halfL * 0.85, Math.min(halfL * 0.85, Number(cogX) || 0));
  const z = Math.max(-halfW * 0.85, Math.min(halfW * 0.85, Number(cogZ) || 0));

  // Static reaction shares for 4 symmetrical corner lugs (±L/2, ±W/2)
  const rxPos = (halfL + x) / L;
  const rxNeg = (halfL - x) / L;
  const rzPos = (halfW + z) / W;
  const rzNeg = (halfW - z) / W;

  const shares = [
    mass * rxNeg * rzNeg,
    mass * rxPos * rzNeg,
    mass * rxPos * rzPos,
    mass * rxNeg * rzPos
  ].map((v) => Math.round(v * 100) / 100);

  const maxCornerT = Math.max(...shares);
  const minCornerT = Math.min(...shares);
  const diagonalSkewT = Math.round(maxCornerT * 1.35 * 100) / 100;
  const skewPct = Math.round(((Math.abs(x) / halfL) + (Math.abs(z) / halfW)) * 50 * 10) / 10;
  const status = skewPct > 25 ? 'FAIL' : (skewPct > 10 ? 'WARN' : 'SAFE');

  return {
    loadT: mass,
    lengthM: L,
    widthM: W,
    cogX: x,
    cogZ: z,
    cornersT: shares,
    maxCornerT,
    minCornerT,
    diagonalSkewT,
    skewPct,
    status
  };
}

/**
 * Builds a clean /app/ URL that pre-populates SafeLift3D with calculator or sample values.
 */
export function buildLaunch3dUrl(params = {}) {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') qs.set(k, String(v));
  });
  const qStr = qs.toString();
  return qStr ? `/app/?${qStr}` : '/app/';
}

export function parseLaunch3dParams(search = '') {
  const qs = new URLSearchParams(search || '');
  const num = (k) => (qs.has(k) && Number.isFinite(Number(qs.get(k))) ? Number(qs.get(k)) : null);
  return {
    fromTool: qs.get('fromTool') || null,
    sample: qs.get('sample') || null,
    loadT: num('load'),
    L: num('L'),
    W: num('W'),
    H: num('H'),
    cogX: num('cogX'),
    cogZ: num('cogZ'),
    slingType: qs.get('slingType') || null,
    angleDeg: num('angle')
  };
}
