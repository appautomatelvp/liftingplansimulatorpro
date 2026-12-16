// @purpose: Mô hình hệ số nảy đàn-dẻo Thornton/Johnson theo ứng suất & động năng (thuần SI, 0 DOM, 0 Three.js) triệt tiêu nảy đồ chơi cho kiện nặng và tính vùng móp dẻo
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

export const YIELD_STRENGTH_MPA_SI = Object.freeze({
  forged_steel: 450,
  concrete_quay: 260,
  ship_tanktop: 235,
  sheet_steel: 180,
  timber_dunnage: 60,
  wood_crate: 45,
  brittle_part: 45,
  soft_soil: 25
});

export const ELASTIC_MODULUS_GPA_SI = Object.freeze({
  forged_steel: 210,
  concrete_quay: 32,
  ship_tanktop: 205,
  sheet_steel: 200,
  timber_dunnage: 11,
  wood_crate: 9.5,
  brittle_part: 18,
  soft_soil: 0.4
});

export function computeElastoplasticRestitution({
  massAKg = 1000,
  massBKg = Infinity,
  normalSpeedMps = 0,
  materialA = 'sheet_steel',
  materialB = 'concrete_quay',
  baseRestitution = 0.16,
  contactRadiusM = 0.35
} = {}) {
  const mA = Math.max(0.05, Number.isFinite(massAKg) ? massAKg : 1000);
  const mB = Number.isFinite(massBKg) && massBKg > 0 ? massBKg : Infinity;
  const mEff = Number.isFinite(mB) ? (mA * mB) / (mA + mB) : mA;
  const v = Math.max(0, Math.abs(Number(normalSpeedMps) || 0));

  const yA = YIELD_STRENGTH_MPA_SI[materialA] || 180;
  const yB = YIELD_STRENGTH_MPA_SI[materialB] || 260;
  const eA = (ELASTIC_MODULUS_GPA_SI[materialA] || 200) * 1e9;
  const eB = (ELASTIC_MODULUS_GPA_SI[materialB] || 32) * 1e9;
  const eStar = 1 / ((1 / eA) + (1 / eB));
  const sigmaY = Math.min(yA, yB);
  const r = clamp(Number(contactRadiusM) || 0.35, 0.04, 1.2);
  const kineticEnergyJ = 0.5 * mEff * v * v;

  // Dynamic Thornton contact stress proxy (MPa)
  const sigmaImpactMpa = v > 0.01
    ? Math.sqrt((2 * eStar * kineticEnergyJ) / (Math.max(1e-4, r * r * r))) / 1e6
    : 0;

  let restitution = clamp(Number(baseRestitution) || 0.16, 0.01, 0.35);
  if (v < 0.16) {
    restitution = 0;
  } else if (mEff <= 80 && sigmaImpactMpa <= sigmaY * 1.15 && (materialA === 'forged_steel' || materialB === 'forged_steel' || materialB === 'ship_tanktop')) {
    const hardwareBias = 1 - Math.min(1, mEff / 80);
    restitution = clamp(0.14 + 0.08 * hardwareBias, 0.14, 0.22);
  } else if (sigmaImpactMpa > sigmaY || mEff >= 5000) {
    const stressRatio = sigmaY / Math.max(sigmaY, sigmaImpactMpa);
    const heavyScale = clamp((mEff - 2000) / 22000, 0, 1);
    const thorntonE = 0.24 * Math.pow(stressRatio, 0.55) * (1 - 0.55 * heavyScale);
    restitution = clamp(thorntonE, 0.008, mEff >= 8000 ? 0.032 : 0.065);
  } else {
    const t = clamp(Math.log10(Math.max(80, mEff) / 80) / Math.log10(5000 / 80), 0, 1);
    restitution = restitution * (1 - t) + 0.035 * t;
  }

  const plasticFraction = v >= 0.16 ? (1 - restitution * restitution) : 0;
  const plasticEnergyJ = kineticEnergyJ * plasticFraction;
  const shareA = yB / (yA + yB);
  const shareB = 1 - shareA;
  const targetSigmaPa = sigmaY * 1e6;
  const dentRadiusM = plasticEnergyJ > 100
    ? clamp(0.62 * Math.cbrt(plasticEnergyJ / Math.max(1e6, targetSigmaPa)), 0.16, 1.75)
    : 0;
  const baseDepthM = plasticEnergyJ > 100
    ? clamp(Math.sqrt(plasticEnergyJ / 1e6) * 0.145, 0.015, 0.28)
    : 0;

  return {
    restitution: +restitution.toFixed(4),
    mEffKg: +mEff.toFixed(2),
    kineticEnergyJ: +kineticEnergyJ.toFixed(1),
    plasticEnergyJ: +plasticEnergyJ.toFixed(1),
    plasticAbsorptionPct: +(plasticFraction * 100).toFixed(2),
    sigmaImpactMpa: +sigmaImpactMpa.toFixed(1),
    sigmaYieldMpa: sigmaY,
    yielded: sigmaImpactMpa > sigmaY,
    dentRadiusM: +dentRadiusM.toFixed(3),
    dentDepthAM: +(baseDepthM * shareA).toFixed(4),
    dentDepthBM: +(baseDepthM * shareB).toFixed(4),
    slideFrictionBoost: plasticEnergyJ > 50000 ? 1.25 : 1.0
  };
}
