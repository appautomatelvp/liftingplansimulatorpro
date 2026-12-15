// @purpose: Mô hình phá hủy theo động năng thực Ek = 0.5*m*v² (thuần SI, 0 DOM, 0 Three.js) phân 3 cấp va chạm Nhẹ / Trung bình / Nặng để xóa kịch bản đóng hộp (SafeLift3D v7.6)

const G_SI = 9.81;
export const IMPACT_ENERGY_LIGHT_MAX_J = 90000;   // 90 kJ
export const IMPACT_ENERGY_SEVERE_MIN_J = 280000; // 280 kJ
export const LIGHT_DROP_HEIGHT_MAX_M = 0.75;
export const SEVERE_DROP_HEIGHT_MIN_M = 2.5;

/**
 * Evaluates physical kinetic energy Ek = 0.5 * m * v² and returns deterministic 3-tier damage scaling:
 * - 'light'    (dropH < 0.75 m OR Ek < 90 kJ): small corner dent only; doors stay closed (0°), crate intact, 0 spill.
 * - 'moderate' (dropH >= 0.75 m AND (dropH < 2.5 m OR Ek < 280 kJ)): single-leaf door crack (20-80°), 4-10 cartons, 3-5 planks.
 * - 'severe'   (dropH >= 2.5 m AND Ek >= 280 kJ): full dual-leaf door burst (110-210°), 14-20 cartons, 8-10 planks.
 */
export function evaluateImpactEnergyTier({
  massKg = 20000,
  impactSpeedMps = 0,
  dropHeightM = 0,
  tiltDeg = 0
} = {}) {
  const safeMass = Math.max(100, Number(massKg) || 20000);
  const rawSpeed = Math.max(0, Number(impactSpeedMps) || 0);
  const rawDropH = Math.max(0, Number(dropHeightM) || 0);
  const speedFromDrop = rawDropH > 0 ? Math.sqrt(2 * G_SI * rawDropH) : 0;
  const effSpeedMps = rawDropH > 0 && rawDropH < LIGHT_DROP_HEIGHT_MAX_M
    ? Math.min(Math.max(rawSpeed, speedFromDrop), Math.sqrt(2 * G_SI * (rawDropH + 0.08)))
    : Math.max(rawSpeed, speedFromDrop);
  const effDropH = rawDropH > 0 ? rawDropH : ((effSpeedMps * effSpeedMps) / (2 * G_SI));

  const energyJ = 0.5 * safeMass * effSpeedMps * effSpeedMps;
  const rawIntensity = (energyJ - IMPACT_ENERGY_LIGHT_MAX_J) / (IMPACT_ENERGY_SEVERE_MIN_J - IMPACT_ENERGY_LIGHT_MAX_J);
  const intensity = Math.max(0, Math.min(1, rawIntensity));
  const tiltBoost = Math.min(0.25, Math.max(0, Math.abs(Number(tiltDeg) || 0) / 90));

  let tier = 'light';
  if (effDropH < LIGHT_DROP_HEIGHT_MAX_M || energyJ < IMPACT_ENERGY_LIGHT_MAX_J) {
    tier = 'light';
  } else if (effDropH >= SEVERE_DROP_HEIGHT_MIN_M && energyJ >= IMPACT_ENERGY_SEVERE_MIN_J) {
    tier = 'severe';
  } else {
    tier = 'moderate';
  }

  if (tier === 'light') {
    return {
      tier,
      energyJ: +energyJ.toFixed(1),
      energyKj: +(energyJ / 1000).toFixed(2),
      effSpeedMps: +effSpeedMps.toFixed(3),
      effDropH: +effDropH.toFixed(3),
      intensity: 0,
      doorBurst: false,
      doorMode: 'none',
      targetDoorMaxDeg: 0,
      crateBreach: false,
      openTopBreach: false,
      cartonSpillCount: 0,
      plankCount: 0,
      bulkReachScale: 0,
      speedScale: 0,
      dentDepthM: Math.min(0.06, 0.02 + effSpeedMps * 0.01)
    };
  }

  if (tier === 'moderate') {
    const t = Math.max(0.15, Math.min(0.95, intensity + tiltBoost * 0.5));
    return {
      tier,
      energyJ: +energyJ.toFixed(1),
      energyKj: +(energyJ / 1000).toFixed(2),
      effSpeedMps: +effSpeedMps.toFixed(3),
      effDropH: +effDropH.toFixed(3),
      intensity: +t.toFixed(3),
      doorBurst: true,
      doorMode: 'single_leaf',
      targetDoorMaxDeg: +(20 + 60 * t).toFixed(1),
      crateBreach: true,
      openTopBreach: true,
      cartonSpillCount: Math.round(4 + 6 * t),
      plankCount: Math.round(3 + 2 * t),
      bulkReachScale: +(0.48 + 0.32 * t).toFixed(3),
      speedScale: +(0.58 + 0.35 * t).toFixed(3),
      dentDepthM: +(0.07 + 0.06 * t).toFixed(3)
    };
  }

  const s = Math.max(0.55, Math.min(1.0, intensity + tiltBoost));
  return {
    tier: 'severe',
    energyJ: +energyJ.toFixed(1),
    energyKj: +(energyJ / 1000).toFixed(2),
    effSpeedMps: +effSpeedMps.toFixed(3),
    effDropH: +effDropH.toFixed(3),
    intensity: +s.toFixed(3),
    doorBurst: true,
    doorMode: 'both_leaves',
    targetDoorMaxDeg: +(110 + 100 * s).toFixed(1),
    crateBreach: true,
    openTopBreach: true,
    cartonSpillCount: Math.round(14 + 6 * s),
    plankCount: Math.round(8 + 2 * s),
    bulkReachScale: +(0.88 + 0.16 * s).toFixed(3),
    speedScale: +(1.0 + 0.45 * s).toFixed(3),
    dentDepthM: +(0.14 + 0.08 * s).toFixed(3)
  };
}
