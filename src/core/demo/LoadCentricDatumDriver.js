// @purpose: Bộ điều khiển quỹ đạo lấy kiện hàng làm chuẩn (Load-Centric Datum Driver) thuần SI cho mọi bộ treo Hook/STS/OHF, giới hạn v/a/jerk chống teleport (0 DOM, 0 Three.js)
import { LIFT_DATUM_DEFAULTS, resolveLiftDatumMode } from '../UnifiedLiftDatumSolver.js';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const quintic = (t) => { const c = clamp(t, 0, 1); return c * c * c * (c * (c * 6 - 15) + 10); };

/**
 * Single source of truth: vertical offset from cargo bottom (`loadRef.y`) up to `hookTarget.y`.
 * - `sts_direct`: measured seated height (default `cargoH + 0.34 + 0.22`).
 * - `sts_ohf`: `sts_direct + 2.438 m` (OHF +2.00 m clear headroom).
 * - `sts_cable` / `hook_beam` / `hook`: actual measured cable drop + beam stack + hook master offset.
 */
export function resolveLoadCentricDatumOffsetM({
  state = {},
  mode = null,
  cargoH = null,
  measuredSeatedOffsetM = null,
  tautCableStackM = null,
  cableDropH = null
} = {}) {
  const m = mode || resolveLiftDatumMode(state);
  const H = Math.max(0.25, Number(cargoH ?? state?.H) || 2.591);
  const stsDirectDefault = H + LIFT_DATUM_DEFAULTS.stsHalfHeightM + LIFT_DATUM_DEFAULTS.stsHeadblockDropGapM;
  if (m === 'sts_direct') {
    return (Number.isFinite(measuredSeatedOffsetM) && measuredSeatedOffsetM >= H + 0.30)
      ? measuredSeatedOffsetM
      : stsDirectDefault;
  }
  if (m === 'sts_ohf') {
    const ohfDefault = stsDirectDefault + LIFT_DATUM_DEFAULTS.ohfStackHeightM;
    return (Number.isFinite(measuredSeatedOffsetM) && measuredSeatedOffsetM >= H + 2.0)
      ? measuredSeatedOffsetM
      : ohfDefault;
  }
  if (Number.isFinite(tautCableStackM) && tautCableStackM > H + 0.4) return tautCableStackM;
  const drop = Math.max(0.5, Number(cableDropH ?? state?.lowerSlingLength) || 2.0);
  if (m === 'sts_cable' || m === 'hook_beam') {
    return H + drop + LIFT_DATUM_DEFAULTS.stsHalfHeightM + LIFT_DATUM_DEFAULTS.stsHeadblockDropGapM;
  }
  return H + drop + 1.4 + LIFT_DATUM_DEFAULTS.hookMasterOffsetM;
}

/** Converts cargo-bottom reference position into the exact hook target position for the active rig datum. */
export function computeHookTargetFromLoadRef({ loadRef = { x: 0, y: 0, z: 0 }, datumOffsetM = 3.151 } = {}) {
  return {
    x: Number(loadRef.x) || 0,
    y: (Number(loadRef.y) || 0) + (Number(datumOffsetM) || 0),
    z: Number(loadRef.z) || 0
  };
}

/**
 * 3-axis kinematic rate-limiter enforcing strict velocity, acceleration, and jerk bounds on commanded targets.
 * Guarantees |Δpos| <= maxSpeedMps * dt (0 teleport jumps > 0.15 m/frame) and |a| <= maxAccelMps2.
 */
export function createKinematicRateLimiter({
  pos = { x: 0, y: 0, z: 0 },
  maxSpeedMps = 2.4,
  maxAccelMps2 = 2.2,
  maxJerkMps3 = 14.0
} = {}) {
  const cur = { x: Number(pos.x) || 0, y: Number(pos.y) || 0, z: Number(pos.z) || 0 };
  const vel = { x: 0, y: 0, z: 0 };
  const acc = { x: 0, y: 0, z: 0 };

  const reset = (p = cur) => {
    cur.x = Number(p.x) || 0; cur.y = Number(p.y) || 0; cur.z = Number(p.z) || 0;
    vel.x = 0; vel.y = 0; vel.z = 0;
    acc.x = 0; acc.y = 0; acc.z = 0;
  };

  const stepToward = (target, dtRaw = 1 / 60) => {
    const dt = clamp(Number(dtRaw) || (1 / 60), 0.001, 0.05);
    const dx = (Number(target?.x) || 0) - cur.x;
    const dy = (Number(target?.y) || 0) - cur.y;
    const dz = (Number(target?.z) || 0) - cur.z;
    const dist = Math.hypot(dx, dy, dz);
    if (dist < 1e-5 && Math.hypot(vel.x, vel.y, vel.z) < 1e-4) {
      cur.x = Number(target?.x) || 0; cur.y = Number(target?.y) || 0; cur.z = Number(target?.z) || 0;
      vel.x = 0; vel.y = 0; vel.z = 0; acc.x = 0; acc.y = 0; acc.z = 0;
      return { pos: { ...cur }, vel: { ...vel }, acc: { ...acc }, distRemaining: 0 };
    }

    const brakeSpeed = Math.sqrt(2 * (maxAccelMps2 * 0.65) * Math.max(0, dist));
    const desSpeed = Math.min(maxSpeedMps, brakeSpeed);
    const invD = dist > 1e-6 ? 1 / dist : 0;
    const dvx = dx * invD * desSpeed, dvy = dy * invD * desSpeed, dvz = dz * invD * desSpeed;

    const rawAx = (dvx - vel.x) / dt, rawAy = (dvy - vel.y) / dt, rawAz = (dvz - vel.z) / dt;
    const rawAMag = Math.hypot(rawAx, rawAy, rawAz);
    const aScale = rawAMag > maxAccelMps2 ? maxAccelMps2 / rawAMag : 1;
    const tgtAx = rawAx * aScale, tgtAy = rawAy * aScale, tgtAz = rawAz * aScale;

    const maxDa = maxJerkMps3 * dt;
    acc.x += clamp(tgtAx - acc.x, -maxDa, maxDa);
    acc.y += clamp(tgtAy - acc.y, -maxDa, maxDa);
    acc.z += clamp(tgtAz - acc.z, -maxDa, maxDa);
    const aMag = Math.hypot(acc.x, acc.y, acc.z);
    if (aMag > maxAccelMps2) {
      const as = maxAccelMps2 / aMag;
      acc.x *= as; acc.y *= as; acc.z *= as;
    }

    const prevVMag = Math.hypot(vel.x, vel.y, vel.z);
    vel.x += acc.x * dt; vel.y += acc.y * dt; vel.z += acc.z * dt;
    const vMag = Math.hypot(vel.x, vel.y, vel.z);
    if (vMag > maxSpeedMps) {
      const vs = maxSpeedMps / vMag;
      vel.x *= vs; vel.y *= vs; vel.z *= vs;
    }

    if (dist < 0.0005 && prevVMag <= maxAccelMps2 * dt) {
      cur.x = Number(target?.x) || 0; cur.y = Number(target?.y) || 0; cur.z = Number(target?.z) || 0;
      vel.x = 0; vel.y = 0; vel.z = 0; acc.x = 0; acc.y = 0; acc.z = 0;
    } else {
      cur.x += vel.x * dt; cur.y += vel.y * dt; cur.z += vel.z * dt;
    }
    const rem = Math.hypot((Number(target?.x) || 0) - cur.x, (Number(target?.y) || 0) - cur.y, (Number(target?.z) || 0) - cur.z);
    return { pos: { ...cur }, vel: { ...vel }, acc: { ...acc }, distRemaining: rem };
  };

  return { reset, stepToward, getPos: () => ({ ...cur }), getVel: () => ({ ...vel }) };
}

/**
 * Quay-crane L-Profile transfer for STS Direct / STS OHF (replaces free parabola):
 * CHECK_LIFT (+0.40m + brake hold) -> LIFT vertical -> TRAVERSE horizontal -> LOWER vertical -> MICRO-JOG -> SEAT.
 */
export function sampleStsPortalTransferProfile(uRaw, {
  pointA = { x: 0, y: 1.58, z: 0 },
  pointB = { x: 0, y: 1.58, z: 5.84 },
  clearHeightM = 3.6,
  misalignX = 0.08,
  misalignZ = -0.05
} = {}) {
  const u = clamp(Number(uRaw) || 0, 0, 1);
  const xA = Number(pointA.x) || 0, yA = Number(pointA.y) || 0, zA = Number(pointA.z) || 0;
  const xB = Number(pointB.x) || 0, yB = Number(pointB.y) || 0, zB = Number(pointB.z) || 0;
  const checkY = yA + 0.40;
  const cruiseY = Math.max(yA, yB) + clamp(Number(clearHeightM) || 3.6, 2.4, 5.0);

  if (u <= 0.12) {
    const s = quintic(u / 0.12);
    return { u, phase: 'check_lift', x: xA, y: yA + 0.40 * s, z: zA, offsetX: 0, offsetZ: 0, offsetYawDeg: 0, swayRollDeg: 0, contactTap: false, seated: false, cameraHint: 'BOGIE_WEIGHT_LOW' };
  }
  if (u <= 0.20) {
    return { u, phase: 'check_lift_pause', x: xA, y: checkY, z: zA, offsetX: 0, offsetZ: 0, offsetYawDeg: 0, swayRollDeg: 0, contactTap: false, seated: false, cameraHint: 'BOGIE_WEIGHT_LOW' };
  }
  if (u <= 0.38) {
    const s = quintic((u - 0.20) / 0.18);
    return { u, phase: 'lift_vertical', x: xA, y: checkY + (cruiseY - checkY) * s, z: zA, offsetX: 0, offsetZ: 0, offsetYawDeg: 0, swayRollDeg: 0, contactTap: false, seated: false, cameraHint: 'TRANSFER_CHASE_TRACK' };
  }
  if (u <= 0.64) {
    const s = quintic((u - 0.38) / 0.26);
    const x = xA + (xB - xA) * s;
    const z = zA + (zB - zA) * s;
    return { u, phase: 'traverse_horizontal', x, y: cruiseY, z, offsetX: misalignX * s, offsetZ: misalignZ * s, offsetYawDeg: 0, swayRollDeg: 0, contactTap: false, seated: false, cameraHint: 'TRANSFER_CHASE_TRACK' };
  }
  if (u <= 0.80) {
    const s = quintic((u - 0.64) / 0.16);
    const hoverY = yB + 0.28;
    const y = cruiseY + (hoverY - cruiseY) * s;
    return { u, phase: 'lower_vertical', x: xB + misalignX, y, z: zB + misalignZ, offsetX: misalignX, offsetZ: misalignZ, offsetYawDeg: 0, swayRollDeg: 0, contactTap: false, seated: false, cameraHint: 'TOUCHDOWN_PRECISION' };
  }
  if (u <= 0.90) {
    const s = quintic((u - 0.80) / 0.10);
    const ox = misalignX * (1 - s), oz = misalignZ * (1 - s);
    return { u, phase: 'micro_jog_align', x: xB + ox, y: yB + 0.28, z: zB + oz, offsetX: ox, offsetZ: oz, offsetYawDeg: 0, swayRollDeg: 0, contactTap: u > 0.86, seated: false, cameraHint: 'TOUCHDOWN_PRECISION' };
  }
  const s = quintic((u - 0.90) / 0.10);
  const seated = u >= 0.992;
  return { u, phase: seated ? 'seated_locked' : 'final_precision_seat', x: xB, y: seated ? yB : (yB + 0.28 * (1 - s)), z: zB, offsetX: 0, offsetZ: 0, offsetYawDeg: 0, swayRollDeg: 0, contactTap: false, seated, lockTrigger: seated, cameraHint: 'TOUCHDOWN_PRECISION' };
}
