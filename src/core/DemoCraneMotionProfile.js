// @purpose: Bộ giải quỹ đạo cẩu bờ chuẩn SI 5 pha (Check-Lift, Parabol + lắc con lắc, Hạ rùa lệch nhẹ, Nhớm lên + 2 nhịp micro-jog căn gù, Ngồi khít <=2mm) & chuỗi Chụp/Nhả Ngáng STS — 0 DOM/Three.js

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

export function quinticS5(s) {
  const t = clamp(s, 0, 1);
  return t * t * t * (t * (t * 6 - 15) + 10);
}

export function quinticS5Vel(s) {
  const t = clamp(s, 0, 1);
  const om = 1 - t;
  return 30 * t * t * om * om;
}

export function quinticS5Acc(s) {
  const t = clamp(s, 0, 1);
  return 60 * t * (2 * t * t - 3 * t + 1);
}

function creepEaseOut(p) {
  const t = clamp(p, 0, 1);
  return 1 - (1 - t) * (1 - t);
}

export const PARABOLIC_CYCLE_PHASES = Object.freeze({
  CHECK_LIFT_END: 0.12,
  TRANSFER_END: 0.56,
  CREEP_DESCENT_END: 0.695,
  CREEP_PAUSE_END: 0.72,
  REHOIST_END: 0.78,
  JOG1_END: 0.83,
  JOG2_END: 0.88
});

export const PARABOLIC_PEAK_LIMITS_M = Object.freeze({ minM: 4.0, maxM: 5.0, nominalClearM: 4.3 });

export function computeParabolicPeakBottomY({ yA = 0, yB = 0, obstacleTopY = 0 } = {}) {
  const refY = Math.max(Number(yA) || 0, Number(yB) || 0, Number(obstacleTopY) || 0);
  // Uniform real-world apex [4.0m .. 5.0m] across STS Spreader, soft slings & lifting beams (no sky-high STS lifts)
  return clamp(Math.max(PARABOLIC_PEAK_LIMITS_M.nominalClearM, refY + 3.05), PARABOLIC_PEAK_LIMITS_M.minM, PARABOLIC_PEAK_LIMITS_M.maxM);
}

export function sampleParabolicCraneCycle(uRaw, opts = {}) {
  const u = clamp(Number(uRaw) || 0, 0, 1);
  const pointA = opts.pointA || { x: 0, y: 0, z: 0 };
  const pointB = opts.pointB || { x: 0, y: 0, z: 6.2 };
  const xA = Number(pointA.x) || 0, yA = Number(pointA.y) || 0, zA = Number(pointA.z) || 0;
  const xB = Number(pointB.x) || 0, yB = Number(pointB.y) || 0, zB = Number(pointB.z) || 0;

  const peakCargoBottomY = computeParabolicPeakBottomY({ yA, yB, obstacleTopY: opts.obstacleTopY ?? 0 });
  const totalSec = Math.max(18, Number(opts.cycleDurationSec) || 26.0);

  const misX = Number.isFinite(opts.misalignX) ? Number(opts.misalignX) : 0.11;
  const misZ = Number.isFinite(opts.misalignZ) ? Number(opts.misalignZ) : -0.08;
  const misYaw = Number.isFinite(opts.misalignYawDeg) ? Number(opts.misalignYawDeg) : 1.4;
  const maxSway = clamp(Number(opts.maxSwayRollDeg) || 2.0, 0.2, 2.2);

  const yCheck = yA + 0.40;
  const yApproachTop = yB + 0.95;
  const yMisSeat = yB + 0.09;
  const yRehoist = yB + 0.42;
  const effArc = Math.max(1.2, peakCargoBottomY - 0.5 * (yCheck + yApproachTop));

  if (u <= PARABOLIC_CYCLE_PHASES.CHECK_LIFT_END) {
    const liftDurU = 0.075;
    const p = clamp(u / liftDurU, 0, 1);
    const s = quinticS5(p);
    const vy = u <= liftDurU ? (0.40 * quinticS5Vel(p)) / (liftDurU * totalSec) : 0;
    return {
      u, phase: u <= liftDurU ? 'check_lift' : 'check_lift_pause',
      x: xA, y: yA + 0.40 * s, z: zA,
      offsetX: 0, offsetZ: 0, offsetYawDeg: 0, swayRollDeg: 0,
      vyMps: +vy.toFixed(4), contactTap: false, seated: false, lockTrigger: false, cameraHint: null
    };
  }

  if (u <= PARABOLIC_CYCLE_PHASES.TRANSFER_END) {
    const spanU = PARABOLIC_CYCLE_PHASES.TRANSFER_END - PARABOLIC_CYCLE_PHASES.CHECK_LIFT_END;
    const p = (u - PARABOLIC_CYCLE_PHASES.CHECK_LIFT_END) / spanU;
    const s = quinticS5(p);
    const dsDp = quinticS5Vel(p);
    const offX = misX * s;
    const offZ = misZ * s;
    const offYaw = misYaw * s;
    const x = xA + (xB - xA) * s + offX;
    const z = zA + (zB - zA) * s + offZ;
    const y = yCheck + (yApproachTop - yCheck) * s + 4 * effArc * s * (1 - s);
    const dyDs = (yApproachTop - yCheck) + 4 * effArc * (1 - 2 * s);
    const vy = (dyDs * dsDp) / (spanU * totalSec);
    const horizDir = Math.sign((zB - zA) || (xB - xA) || 1);
    const swayRaw = horizDir * (quinticS5Acc(p) / 5.774) * maxSway * Math.sin(Math.PI * p);
    const swayRollDeg = clamp(swayRaw, -2.2, 2.2);
    return {
      u, phase: 'parabolic_transfer', x, y, z,
      offsetX: offX, offsetZ: offZ, offsetYawDeg: offYaw, swayRollDeg,
      vyMps: +vy.toFixed(4), contactTap: false, seated: false, lockTrigger: false, cameraHint: 'TRANSFER_CHASE_TRACK'
    };
  }

  if (u <= PARABOLIC_CYCLE_PHASES.CREEP_PAUSE_END) {
    const descSpanU = PARABOLIC_CYCLE_PHASES.CREEP_DESCENT_END - PARABOLIC_CYCLE_PHASES.TRANSFER_END;
    const isPause = u >= PARABOLIC_CYCLE_PHASES.CREEP_DESCENT_END;
    const p = clamp((u - PARABOLIC_CYCLE_PHASES.TRANSFER_END) / descSpanU, 0, 1);
    const e = creepEaseOut(p);
    const y = isPause ? yMisSeat : (yApproachTop + (yMisSeat - yApproachTop) * e);
    const vy = isPause ? 0 : ((yMisSeat - yApproachTop) * 2 * (1 - p)) / (descSpanU * totalSec);
    return {
      u, phase: isPause ? 'creep_misalign_pause' : 'creep_approach_misaligned',
      x: xB + misX, y, z: zB + misZ,
      offsetX: misX, offsetZ: misZ, offsetYawDeg: misYaw,
      swayRollDeg: isPause ? 0.15 * Math.sin((u - 0.695) * 140) : 0,
      vyMps: +vy.toFixed(4), contactTap: isPause, seated: false, lockTrigger: false,
      cameraHint: 'TWISTLOCK_MACRO'
    };
  }

  if (u <= PARABOLIC_CYCLE_PHASES.JOG2_END) {
    if (u <= PARABOLIC_CYCLE_PHASES.REHOIST_END) {
      const spanU = PARABOLIC_CYCLE_PHASES.REHOIST_END - PARABOLIC_CYCLE_PHASES.CREEP_PAUSE_END;
      const p = (u - PARABOLIC_CYCLE_PHASES.CREEP_PAUSE_END) / spanU;
      const s = quinticS5(p);
      const y = yMisSeat + (yRehoist - yMisSeat) * s;
      const vy = ((yRehoist - yMisSeat) * quinticS5Vel(p)) / (spanU * totalSec);
      return {
        u, phase: 'micro_rehoist',
        x: xB + misX, y, z: zB + misZ,
        offsetX: misX, offsetZ: misZ, offsetYawDeg: misYaw, swayRollDeg: 0,
        vyMps: +vy.toFixed(4), contactTap: false, seated: false, lockTrigger: false,
        cameraHint: 'TWISTLOCK_MACRO'
      };
    }
    const midX = 0.02 * Math.sign(misX || 1);
    const midZ = 0.01 * Math.sign(misZ || -1);
    const midYaw = 0.25 * Math.sign(misYaw || 1);
    if (u <= PARABOLIC_CYCLE_PHASES.JOG1_END) {
      const p = (u - PARABOLIC_CYCLE_PHASES.REHOIST_END) / (PARABOLIC_CYCLE_PHASES.JOG1_END - PARABOLIC_CYCLE_PHASES.REHOIST_END);
      const s = quinticS5(p);
      const offX = misX + (midX - misX) * s;
      const offZ = misZ + (midZ - misZ) * s;
      const offYaw = misYaw + (midYaw - misYaw) * s;
      const swayRollDeg = 0.45 * Math.sin(Math.PI * p * 2) * (1 - p * 0.4);
      return {
        u, phase: 'micro_jog_1',
        x: xB + offX, y: yRehoist, z: zB + offZ,
        offsetX: offX, offsetZ: offZ, offsetYawDeg: offYaw, swayRollDeg,
        vyMps: 0, contactTap: false, seated: false, lockTrigger: false, cameraHint: 'TWISTLOCK_MACRO'
      };
    }
    const p = (u - PARABOLIC_CYCLE_PHASES.JOG1_END) / (PARABOLIC_CYCLE_PHASES.JOG2_END - PARABOLIC_CYCLE_PHASES.JOG1_END);
    const s = quinticS5(p);
    const offX = midX * (1 - s);
    const offZ = midZ * (1 - s);
    const offYaw = midYaw * (1 - s);
    const swayRollDeg = 0.22 * Math.sin(Math.PI * p * 2) * (1 - p);
    return {
      u, phase: 'micro_jog_2',
      x: xB + offX, y: yRehoist, z: zB + offZ,
      offsetX: offX, offsetZ: offZ, offsetYawDeg: offYaw, swayRollDeg,
      vyMps: 0, contactTap: false, seated: false, lockTrigger: false, cameraHint: 'TWISTLOCK_MACRO'
    };
  }

  const spanU = 1.0 - PARABOLIC_CYCLE_PHASES.JOG2_END;
  const p = clamp((u - PARABOLIC_CYCLE_PHASES.JOG2_END) / spanU, 0, 1);
  const e = creepEaseOut(p);
  const y = yRehoist + (yB - yRehoist) * e;
  const vy = ((yB - yRehoist) * 2 * (1 - p)) / (spanU * totalSec);
  const seated = u >= 0.995;
  return {
    u, phase: seated ? 'seated_locked' : 'final_precision_seat',
    x: xB, y: seated ? yB : y, z: zB,
    offsetX: 0, offsetZ: 0, offsetYawDeg: 0, swayRollDeg: 0,
    vyMps: +vy.toFixed(4), contactTap: false, seated, lockTrigger: seated,
    cameraHint: 'TOUCHDOWN_PRECISION'
  };
}

export function sampleStsSpreaderDockSequence(uRaw, opts = {}) {
  const u = clamp(Number(uRaw) || 0, 0, 1);
  const misX = Number.isFinite(opts.misalignX) ? Number(opts.misalignX) : 0.09;
  const misZ = Number.isFinite(opts.misalignZ) ? Number(opts.misalignZ) : -0.06;
  const startH = Number.isFinite(opts.startHeightAboveRoofM) ? Math.max(0, Number(opts.startHeightAboveRoofM)) : 1.65;

  // v8.7.2: Real Quay Crane SOP: raise clear & fold flippers DOWN (180°->0°) -> guide & seat flush -> LOCK -> ONLY THEN retract flippers UP (0°->180°)!
  if (startH < 0.12) {
    const hoverH = 1.35;
    if (u <= 0.28) {
      const s = quinticS5(u / 0.28);
      return { u, phase: 'sts_dock_approach', heightAboveRoofM: startH + (hoverH - startH) * s, offsetX: (misX * s) || 0, offsetZ: (misZ * s) || 0, flippersDeg: 180 * (1 - s), locked: false, landed: false, cameraHint: 'TWISTLOCK_MACRO' };
    }
    if (u <= 0.56) {
      const s = quinticS5((u - 0.28) / 0.28);
      return { u, phase: 'sts_dock_rehoist_align', heightAboveRoofM: hoverH + (0.25 - hoverH) * s, offsetX: misX * (1 - s), offsetZ: misZ * (1 - s), flippersDeg: 0, locked: false, landed: false, cameraHint: 'TWISTLOCK_MACRO' };
    }
    if (u <= 0.76) {
      const s = creepEaseOut((u - 0.56) / 0.20);
      return { u, phase: 'sts_dock_seat', heightAboveRoofM: 0.25 * (1 - s), offsetX: 0, offsetZ: 0, flippersDeg: 0, locked: false, landed: u >= 0.72, cameraHint: 'TOUCHDOWN_PRECISION' };
    }
    if (u <= 0.86) {
      return { u, phase: 'sts_dock_lock', heightAboveRoofM: 0, offsetX: 0, offsetZ: 0, flippersDeg: 0, locked: true, landed: true, cameraHint: 'TWISTLOCK_MACRO' };
    }
    const p = (u - 0.86) / 0.14;
    return { u, phase: 'sts_dock_lock_stow', heightAboveRoofM: 0, offsetX: 0, offsetZ: 0, flippersDeg: 180 * quinticS5(p), locked: true, landed: true, cameraHint: 'TWISTLOCK_MACRO' };
  }

  if (u <= 0.32) {
    const s = creepEaseOut(u / 0.32);
    return { u, phase: 'sts_dock_approach', heightAboveRoofM: startH + (0.15 - startH) * s, offsetX: misX * (1 - s * 0.2), offsetZ: misZ * (1 - s * 0.2), flippersDeg: 0, locked: false, landed: false, cameraHint: 'TWISTLOCK_MACRO' };
  }
  if (u <= 0.58) {
    const p = (u - 0.32) / 0.26;
    const h = p < 0.45 ? (0.15 + 0.32 * quinticS5(p / 0.45)) : 0.47;
    const alignS = p < 0.35 ? 0 : quinticS5((p - 0.35) / 0.65);
    return { u, phase: 'sts_dock_rehoist_align', heightAboveRoofM: h, offsetX: misX * 0.8 * (1 - alignS), offsetZ: misZ * 0.8 * (1 - alignS), flippersDeg: 0, locked: false, landed: false, cameraHint: 'TWISTLOCK_MACRO' };
  }
  if (u <= 0.78) {
    const s = creepEaseOut((u - 0.58) / 0.20);
    return { u, phase: 'sts_dock_seat', heightAboveRoofM: 0.47 * (1 - s), offsetX: 0, offsetZ: 0, flippersDeg: 0, locked: false, landed: u >= 0.74, cameraHint: 'TOUCHDOWN_PRECISION' };
  }
  if (u <= 0.88) {
    return { u, phase: 'sts_dock_lock', heightAboveRoofM: 0, offsetX: 0, offsetZ: 0, flippersDeg: 0, locked: true, landed: true, cameraHint: 'TWISTLOCK_MACRO' };
  }
  const p = (u - 0.88) / 0.12;
  return { u, phase: 'sts_dock_lock_stow', heightAboveRoofM: 0, offsetX: 0, offsetZ: 0, flippersDeg: 180 * quinticS5(p), locked: true, landed: true, cameraHint: 'TWISTLOCK_MACRO' };
}

export function sampleStsSpreaderReleaseSequence(uRaw) {
  const u = clamp(Number(uRaw) || 0, 0, 1);
  if (u <= 0.30) {
    return { u, phase: 'sts_release_unlock', heightAboveRoofM: 0, locked: false, flippersDeg: 180, cameraHint: 'TWISTLOCK_MACRO' };
  }
  const s = quinticS5((u - 0.30) / 0.70);
  return { u, phase: 'sts_release_lift_clear', heightAboveRoofM: 1.20 * s, locked: false, flippersDeg: 180, cameraHint: 'TOUCHDOWN_PRECISION' };
}
