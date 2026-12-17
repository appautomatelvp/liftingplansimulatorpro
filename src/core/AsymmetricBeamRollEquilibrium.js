// @purpose: Giải cân bằng mô-men vặn nghiêng ngang thuần SI khi cắt 1-2 nhánh cáp bên hông trên ngáng chữ H / Lifting Beam
const G_SI = 9.81;

/**
 * Computes transverse asymmetry, self-weight chain torque around beam X-axis,
 * loaded equilibrium roll angle, and extra hoist take-up needed on cut H-beams.
 * Pure SI units (m, kg, N, rad), 0 DOM, 0 Three.js.
 */
export function computeAsymmetricBeamRollMetricsSI({
  beamType = 'lifting_beam',
  upperAnchorsLocal = [],
  lowerLegs = [],
  defaultChainMassKg = 34
} = {}) {
  const empty = {
    isWideCrossbar: false,
    hasAsymmetricCut: false,
    intactCount: 0,
    brokenCount: 0,
    loadedSideSignZ: 0,
    unloadedChainTorqueNm: 0,
    loadedEquilibriumRollRad: 0,
    extraSnugTakeupM: 0
  };
  const isWide = beamType === 'lifting_beam' || beamType === 'h_beam' || beamType === 'spreader';
  if (!isWide || !Array.isArray(lowerLegs) || lowerLegs.length < 2) return empty;

  let maxAbsUpZ = 0;
  let meanUpY = 0.24;
  if (Array.isArray(upperAnchorsLocal) && upperAnchorsLocal.length > 0) {
    let sy = 0;
    for (let i = 0; i < upperAnchorsLocal.length; i++) {
      const a = upperAnchorsLocal[i];
      maxAbsUpZ = Math.max(maxAbsUpZ, Math.abs(Number(a?.z) || 0));
      sy += Number(a?.y) || 0.24;
    }
    meanUpY = sy / upperAnchorsLocal.length;
  }

  let intactSumZ = 0;
  let intactAbsZ = 0;
  let intactCount = 0;
  let brokenCount = 0;
  let meanLowY = -0.22;
  let lowYSum = 0;
  let chainTorqueNm = 0;

  for (let i = 0; i < lowerLegs.length; i++) {
    const leg = lowerLegs[i];
    if (!leg) continue;
    const z = Number(leg.localAnchorA?.z ?? leg.z) || 0;
    const y = Number(leg.localAnchorA?.y ?? leg.y ?? -0.22);
    if (leg.broken) {
      brokenCount++;
      continue;
    }
    intactCount++;
    intactSumZ += z;
    intactAbsZ += Math.abs(z);
    lowYSum += y;
    const mKg = Math.max(12, Number(leg.chainMassKg) || defaultChainMassKg);
    // Gravity F_y = -m*g at beam-local z produces tau_x = -z * F_y = +m * g * z
    chainTorqueNm += mKg * G_SI * z;
  }

  if (intactCount > 0) meanLowY = lowYSum / intactCount;
  const meanAbsLowZ = intactCount > 0 ? intactAbsZ / intactCount : 0;
  // Wide crossbar suspended near center-spine (maxAbsUpZ < 0.25 * meanAbsLowZ)
  const isWideCrossbar = meanAbsLowZ > 0.14 && maxAbsUpZ < meanAbsLowZ * 0.30;
  const meanIntactZ = intactCount > 0 ? intactSumZ / intactCount : 0;
  const hasAsymmetricCut = isWideCrossbar && brokenCount > 0 && intactCount > 0 && Math.abs(meanIntactZ) > 0.12;
  if (!hasAsymmetricCut) {
    return { ...empty, isWideCrossbar, intactCount, brokenCount };
  }

  const leverY = Math.max(0.18, meanUpY - meanLowY);
  const absMeanZ = Math.abs(meanIntactZ);
  // Static equilibrium when rolling around X brings the surviving lower pin directly below upper bridle pin
  const loadedEquilibriumRollRad = Math.sign(meanIntactZ) * Math.atan2(absMeanZ, leverY);
  const extraSnugTakeupM = Math.max(0, Math.hypot(leverY, absMeanZ) - leverY);

  return {
    isWideCrossbar: true,
    hasAsymmetricCut: true,
    intactCount,
    brokenCount,
    loadedSideSignZ: Math.sign(meanIntactZ),
    unloadedChainTorqueNm: +chainTorqueNm.toFixed(2),
    loadedEquilibriumRollRad: +loadedEquilibriumRollRad.toFixed(4),
    extraSnugTakeupM: +extraSnugTakeupM.toFixed(4)
  };
}

/**
 * Computes hanging steel chain/shackle self-weight force magnitude (N) from length & diameter.
 */
export function estimateIntactLegHangingMassKg({ restLengthM = 3.0, diameterMm = 16, material = 'chain' } = {}) {
  const L0 = Math.max(0.5, Number(restLengthM) || 3.0);
  const d = Math.max(8, Number(diameterMm) || 16);
  const mat = String(material || 'chain').toLowerCase();
  const kgPerM = mat === 'chain' ? 0.022 * d * d : (mat === 'web' || mat === 'round_sling' ? 0.95 : 0.0045 * d * d);
  const shackleAndEyeKg = mat === 'chain' ? 14.0 : 9.0;
  return Math.max(14.0, Math.min(95.0, shackleAndEyeKg + kgPerM * L0));
}
