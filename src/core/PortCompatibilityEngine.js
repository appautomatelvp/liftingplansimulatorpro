// @purpose: Bộ giải Giao thức Khớp nối Lego thuần SI (0 DOM/Three.js) kiểm tra ghép cổng PORT_*, dung sai chốt-lỗ, WLL và khoảng cách tiếp xúc thép-thép rA + rB (0mm xuyên)

export const MIN_PIN_CLEARANCE_MM = 1.0;

const COMPATIBLE_TYPE_PAIRS = new Set([
  'SHACKLE_PIN::PADEYE_HOLE',
  'PADEYE_HOLE::SHACKLE_PIN',
  'SHACKLE_BOW::HOOK_SADDLE',
  'HOOK_SADDLE::SHACKLE_BOW',
  'SHACKLE_BOW::MASTER_LINK_EYE',
  'MASTER_LINK_EYE::SHACKLE_BOW',
  'SHACKLE_PIN::MASTER_LINK_EYE',
  'MASTER_LINK_EYE::SHACKLE_PIN',
  'MASTER_LINK_EYE::HOOK_SADDLE',
  'HOOK_SADDLE::MASTER_LINK_EYE',
  'ISO_TWISTLOCK_HEAD::ISO_CORNER_CASTING',
  'ISO_CORNER_CASTING::ISO_TWISTLOCK_HEAD',
  'SHACKLE_BOW::SHACKLE_PIN',
  'SHACKLE_PIN::SHACKLE_BOW'
]);

export function arePortTypesCompatible(typeA, typeB) {
  if (!typeA || !typeB) return false;
  if (typeA === 'SLING_WRAP' || typeB === 'SLING_WRAP') return true;
  return COMPATIBLE_TYPE_PAIRS.has(`${typeA}::${typeB}`);
}

export function computeSteelContactOffsetM(portA, portB) {
  const rA = Math.max(0, Number(portA?.bearingRadiusMm) || 0);
  const rB = Math.max(0, Number(portB?.bearingRadiusMm) || 0);
  return (rA + rB) / 1000;
}

/**
 * Evaluates mechanical compatibility between Port A and Port B.
 * Enforces gender opposition, type compatibility, pin/hole clearance >= 1.0 mm,
 * WLL capacity check, and computes exact steel-to-steel contact offset (rA + rB).
 */
export function evaluatePortConnection(portA, portB, options = {}) {
  const reasons = [];
  if (!portA || !portB) {
    return {
      compatible: false,
      wllExceeded: false,
      maxAllowedWllT: 0,
      contactOffsetM: 0,
      clearanceMm: null,
      reasons: ['Both ports must be provided']
    };
  }

  const isWrap = portA.type === 'SLING_WRAP' || portB.type === 'SLING_WRAP';
  const genderOk = isWrap || portA.gender === 'NEUTRAL' || portB.gender === 'NEUTRAL'
    ? true
    : (portA.gender !== portB.gender);
  if (!genderOk) {
    reasons.push(`Gender mismatch: ${portA.gender} cannot mate with ${portB.gender}`);
  }

  const typeOk = arePortTypesCompatible(portA.type, portB.type);
  if (!typeOk) {
    reasons.push(`Incompatible port types: ${portA.type} vs ${portB.type}`);
  }

  // Check pin-to-hole mechanical clearance (male.pinDiaMm + 1.0 <= female.holeDiaMm)
  let clearanceMm = null;
  const malePort = portA.gender === 'MALE' ? portA : (portB.gender === 'MALE' ? portB : null);
  const femalePort = portA.gender === 'FEMALE' ? portA : (portB.gender === 'FEMALE' ? portB : null);
  if (malePort && femalePort && Number.isFinite(malePort.pinDiaMm) && Number.isFinite(femalePort.holeDiaMm)) {
    clearanceMm = femalePort.holeDiaMm - malePort.pinDiaMm;
    if (malePort.pinDiaMm + MIN_PIN_CLEARANCE_MM > femalePort.holeDiaMm) {
      reasons.push(`Pin Ø${malePort.pinDiaMm}mm exceeds hole Ø${femalePort.holeDiaMm}mm (need >= ${MIN_PIN_CLEARANCE_MM}mm clearance)`);
    }
  }

  const wllA = Math.max(0, Number(portA.wllT) || 0);
  const wllB = Math.max(0, Number(portB.wllT) || 0);
  const maxAllowedWllT = Math.min(wllA, wllB);
  const expectedLoadT = Math.max(0, Number(options.expectedLoadT) || 0);
  const wllExceeded = expectedLoadT > 0 && expectedLoadT > maxAllowedWllT;
  if (wllExceeded) {
    reasons.push(`Expected load ${expectedLoadT.toFixed(2)}t exceeds governing port WLL ${maxAllowedWllT.toFixed(2)}t`);
  }

  const contactOffsetM = computeSteelContactOffsetM(portA, portB);
  const compatible = genderOk && typeOk && (clearanceMm === null || clearanceMm >= MIN_PIN_CLEARANCE_MM) && !wllExceeded;

  return {
    compatible,
    wllExceeded,
    maxAllowedWllT,
    contactOffsetM,
    clearanceMm,
    reasons
  };
}

/**
 * Computes world snap position for Port B mating onto Port A along Port A's pullAxis,
 * guaranteeing 0 mm steel penetration via exact bearingRadius offset (rA + rB).
 */
export function computeMatedPortPosition(worldPosA, pullAxisA, portA, portB) {
  const offset = computeSteelContactOffsetM(portA, portB);
  const ax = Number(pullAxisA?.[0] ?? 0);
  const ay = Number(pullAxisA?.[1] ?? 1);
  const az = Number(pullAxisA?.[2] ?? 0);
  const len = Math.hypot(ax, ay, az) || 1;
  return [
    (worldPosA?.[0] || 0) + (ax / len) * offset,
    (worldPosA?.[1] || 0) + (ay / len) * offset,
    (worldPosA?.[2] || 0) + (az / len) * offset
  ];
}
