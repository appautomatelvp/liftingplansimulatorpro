// @purpose: Bộ giải thuần SI (0 DOM/Three.js) cho lực cản khí động học phụ thuộc tư thế 3D, quán tính tời nâng/hạ theo tải trọng & xung rùng phanh khi nhả tay bấm hạ hàng nặng
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

export const AIR_DENSITY_KG_M3 = 1.225;
export const GRAVITY_SI = 9.81;

function rotateVecByConjugateQuat(v, q = {}) {
  const qx = -(Number(q.x) || 0), qy = -(Number(q.y) || 0), qz = -(Number(q.z) || 0);
  const qw = Number.isFinite(q.w) ? q.w : 1;
  const vx = v.x || 0, vy = v.y || 0, vz = v.z || 0;
  const ix = qw * vx + qy * vz - qz * vy;
  const iy = qw * vy + qz * vx - qx * vz;
  const iz = qw * vz + qx * vy - qy * vx;
  const iw = -qx * vx - qy * vy - qz * vz;
  return {
    x: ix * qw + iw * -qx + iy * -qz - iz * -qy,
    y: iy * qw + iw * -qy + iz * -qx - ix * -qz,
    z: iz * qw + iw * -qz + ix * -qy - iy * -qx
  };
}

export function computeOrientedProjectedAreaM2({ L = 2.0, W = 1.0, H = 1.0, quat = { x: 0, y: 0, z: 0, w: 1 }, velUnit = { x: 0, y: -1, z: 0 } } = {}) {
  const cL = Math.max(0.05, Number(L) || 2.0);
  const cW = Math.max(0.05, Number(W) || 1.0);
  const cH = Math.max(0.05, Number(H) || 1.0);
  const u = rotateVecByConjugateQuat(velUnit, quat);
  const mag = Math.hypot(u.x, u.y, u.z) || 1;
  const ax = Math.abs(u.x) / mag, ay = Math.abs(u.y) / mag, az = Math.abs(u.z) / mag;
  return ax * (cW * cH) + ay * (cL * cW) + az * (cL * cH);
}

export function computeAerodynamicDragAndFlutter({
  massKg = 1000,
  L = 2.0,
  W = 1.0,
  H = 1.0,
  quat = { x: 0, y: 0, z: 0, w: 1 },
  linvel = { x: 0, y: 0, z: 0 },
  angvel = { x: 0, y: 0, z: 0 },
  cd = 1.15
} = {}) {
  const m = Math.max(0.2, Number(massKg) || 1000);
  const vx = Number(linvel?.x) || 0, vy = Number(linvel?.y) || 0, vz = Number(linvel?.z) || 0;
  const speedSq = vx * vx + vy * vy + vz * vz;
  const speed = Math.sqrt(speedSq);
  if (speed < 0.02) {
    return {
      projAreaM2: 0, areaToMass: 0, dragForceN: 0, dragAccelMps2: 0,
      force: { x: 0, y: 0, z: 0 }, torque: { x: 0, y: 0, z: 0 }
    };
  }
  const velUnit = { x: vx / speed, y: vy / speed, z: vz / speed };
  const projAreaM2 = computeOrientedProjectedAreaM2({ L, W, H, quat, velUnit });
  const areaToMass = projAreaM2 / m;
  const dragForceN = 0.5 * AIR_DENSITY_KG_M3 * Math.max(0.2, cd) * projAreaM2 * speedSq;
  const maxSafeForce = m * speed * 12; // prevents single-substep overshoot on ultra-light debris
  const clampedForceN = Math.min(dragForceN, maxSafeForce);
  const force = {
    x: -velUnit.x * clampedForceN,
    y: -velUnit.y * clampedForceN,
    z: -velUnit.z * clampedForceN
  };

  // Aerodynamic center-of-pressure flutter torque on slender/flat plates & wood planks (high A/m)
  const ux = rotateVecByConjugateQuat(velUnit, quat);
  const flutterScale = clamp(areaToMass * 6.5, 0, 1.0) * clampedForceN * Math.max(0.15, Math.max(L, W) * 0.14);
  const wx = Number(angvel?.x) || 0, wy = Number(angvel?.y) || 0, wz = Number(angvel?.z) || 0;
  const rotDrag = 0.08 * clamp(areaToMass * 8, 0, 1.5) * projAreaM2 * speed;
  const torque = {
    x: -ux.z * flutterScale - wx * rotDrag,
    y: (ux.x * ux.z) * flutterScale * 0.35 - wy * rotDrag * 0.5,
    z: ux.x * flutterScale - wz * rotDrag
  };

  return {
    projAreaM2,
    areaToMass,
    dragForceN: clampedForceN,
    dragAccelMps2: clampedForceN / m,
    force,
    torque
  };
}

export function computeLoadCoupledHoistKinematics({
  suspendedMassKg = 20000,
  ratedCapacityKg = 45000,
  targetSpeedMps = 0.85,
  currentSpeedMps = 0,
  dt = 1 / 60
} = {}) {
  const m = Math.max(200, Number(suspendedMassKg) || 20000);
  const cap = Math.max(2000, Number(ratedCapacityKg) || 45000);
  const loadRatio = clamp(m / cap, 0.02, 1.35);
  const speedScale = clamp(1.06 - 0.48 * loadRatio, 0.40, 1.05);
  const hoistAccelMps2 = clamp(2.10 / (1 + 4.8 * loadRatio), 0.22, 1.95);

  const rawTarget = Number(targetSpeedMps) || 0;
  const desiredSpeedMps = Math.sign(rawTarget) * Math.abs(rawTarget) * speedScale;
  const maxSpeedMps = Math.abs(rawTarget) * speedScale;
  const safeDt = clamp(Number(dt) || 1 / 60, 1 / 480, 0.1);
  const stepMax = hoistAccelMps2 * safeDt;
  const cur = Number(currentSpeedMps) || 0;
  const delta = desiredSpeedMps - cur;
  const rampedSpeedMps = Math.abs(delta) <= stepMax ? desiredSpeedMps : cur + Math.sign(delta) * stepMax;

  return {
    rampedSpeedMps,
    desiredSpeedMps,
    maxSpeedMps,
    hoistAccelMps2,
    loadRatio,
    speedScale,
    rampTimeToFullSec: maxSpeedMps > 1e-4 ? maxSpeedMps / hoistAccelMps2 : 0
  };
}

export function computePendantBrakeArrestShock({
  suspendedMassKg = 20000,
  downwardSpeedMps = 0.8,
  brakeStopTimeS = 0.22,
  activeLegCount = 4,
  meanSinAngle = 0.866,
  legMblT = 30
} = {}) {
  const m = Math.max(200, Number(suspendedMassKg) || 20000);
  const vDown = Math.max(0, Math.abs(Number(downwardSpeedMps) || 0));
  if (vDown < 0.05) {
    const staticT = m / 1000;
    const perLegT = staticT / (Math.max(1, activeLegCount) * Math.max(0.35, meanSinAngle));
    return {
      triggered: false, brakeDecelMps2: 0, overshootM: 0, dynamicFactor: 1.0,
      peakTotalForceN: m * GRAVITY_SI, peakTotalForceT: staticT,
      legPeakTensionT: perLegT, nearMblWarning: perLegT >= 0.82 * legMblT,
      overloadSnap: perLegT >= legMblT
    };
  }
  const stopT = clamp(Number(brakeStopTimeS) || 0.22, 0.08, 0.8);
  const brakeDecelMps2 = clamp(vDown / stopT, 0.25, 4.8);
  const overshootM = clamp((vDown * vDown) / (2 * brakeDecelMps2), 0.002, 0.35);
  const dynamicFactor = 1.0 + (brakeDecelMps2 / GRAVITY_SI) * 1.15;
  const peakTotalForceN = m * (GRAVITY_SI + brakeDecelMps2 * 1.15);
  const peakTotalForceT = peakTotalForceN / (1000 * GRAVITY_SI);
  const legPeakTensionT = peakTotalForceT / (Math.max(1, activeLegCount) * Math.max(0.35, meanSinAngle));

  return {
    triggered: true,
    brakeDecelMps2,
    overshootM,
    dynamicFactor,
    peakTotalForceN,
    peakTotalForceT,
    legPeakTensionT,
    nearMblWarning: legPeakTensionT >= 0.82 * Math.max(1, legMblT),
    overloadSnap: legPeakTensionT >= Math.max(1, legMblT)
  };
}
