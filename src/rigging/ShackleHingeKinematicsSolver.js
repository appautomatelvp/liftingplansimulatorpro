// @purpose: Bộ giải động học bản lề 1-DOF Pin-in-Padeye cho Ma ní (khe hở chốt-lỗ <= 2mm, rũ gục theo trọng lực tỳ đế tai cẩu khi T=0, xoay thẳng tắp phương cáp khi T>0 & xuất sideLoadDeg sang HardwareBearingTracker)
import { trackShackleBearing } from './HardwareBearingTracker.js';
import { stepDampedShackleBearing1Dof } from './MechanicalBearingAndJitterGuard.js';

export const DEFAULT_SHACKLE_PIN_DIA_MM = 39.6;
export const DEFAULT_PADEYE_HOLE_DIA_MM = 41.2;
export const MAX_PIN_IN_PADEYE_CLEARANCE_MM = 2.0;
export const TAUT_TENSION_THRESHOLD_N = 35.0; // ~3.5 kgf self-weight threshold overcoming forged bow gravity droop
export const GRAVITY_DROOP_STOP_DEG = 76.0;   // Mechanical stop angle where bow neck rests on padeye base/cheek
let _shS = null;

/** Validates strict <= 2.0 mm coaxial Pin-in-Padeye mechanical clearance. */
export function verifyPinInPadeyeClearance({
  pinDiaMm = DEFAULT_SHACKLE_PIN_DIA_MM,
  holeDiaMm = DEFAULT_PADEYE_HOLE_DIA_MM,
  pinCenterWorld = null,
  holeCenterWorld = null
} = {}) {
  const diametralClearanceMm = +(Number(holeDiaMm) - Number(pinDiaMm)).toFixed(3);
  const coaxialOffsetMm = (pinCenterWorld && holeCenterWorld)
    ? +(Math.hypot(
      (Number(pinCenterWorld.x) || 0) - (Number(holeCenterWorld.x) || 0),
      (Number(pinCenterWorld.y) || 0) - (Number(holeCenterWorld.y) || 0),
      (Number(pinCenterWorld.z) || 0) - (Number(holeCenterWorld.z) || 0)
    ) * 1000).toFixed(3)
    : 0;
  const valid = diametralClearanceMm > 0
    && diametralClearanceMm <= MAX_PIN_IN_PADEYE_CLEARANCE_MM
    && coaxialOffsetMm <= MAX_PIN_IN_PADEYE_CLEARANCE_MM;
  return { valid, diametralClearanceMm, coaxialOffsetMm };
}

/**
 * Computes true 1-DOF hinge basis & quaternion for a Forged Shackle pinned through a Padeye bore:
 * - Local +X = Pin axis (strictly coaxial with Padeye bore `holeAxisWorld`)
 * - Local +Y = Shackle bow crown axis (1-DOF rotation around +X!)
 *   * When T > 0: snaps collinear with projected sling tension vector (`0.0 deg` in-plane error)
 *   * When T === 0: droops downward under gravity (-Y) resting on Padeye base stop (`GRAVITY_DROOP_STOP_DEG`)
 * - Local +Z = Shackle bow plane normal (`X × Y`)
 * Also computes out-of-plane `sideAngleDeg` via `HardwareBearingTracker`.
 */
export function solveShackle1DofHingeBasis(THREE, {
  slingPullDirWorld,
  holeAxisWorld,
  padeyeUpWorld = null,
  tensionN = null,
  tensionT = null,
  tautness = null,
  pinPosWorld = null,
  droopStopDeg = GRAVITY_DROOP_STOP_DEG,
  shackleKey = null,
  chordM = null,
  restLengthM = null,
  clearanceM = 0,
  isSuspendedLoad = false,
  shackleMassKg = 6.5,
  slingMassKg = 22.0,
  dt = 1 / 60
} = {}) {
  if (!_shS) {
    _shS = {
      x: new THREE.Vector3(), pull: new THREE.Vector3(), padUp: new THREE.Vector3(), upP: new THREE.Vector3(),
      sideP: new THREE.Vector3(), taut: new THREE.Vector3(), grav: new THREE.Vector3(), stopBow: new THREE.Vector3(),
      droop: new THREE.Vector3(), y: new THREE.Vector3(), z: new THREE.Vector3(), fb: new THREE.Vector3(), mat: new THREE.Matrix4()
    };
  }
  const xAxis = _shS.x.set(holeAxisWorld ? holeAxisWorld.x : 0, holeAxisWorld ? holeAxisWorld.y : 0, holeAxisWorld ? holeAxisWorld.z : 1);
  if (xAxis.lengthSq() < 1e-8) xAxis.set(0, 0, 1); else xAxis.normalize();

  const rawPull = _shS.pull.set(slingPullDirWorld ? slingPullDirWorld.x : 0, slingPullDirWorld ? slingPullDirWorld.y : 1, slingPullDirWorld ? slingPullDirWorld.z : 0);
  if (rawPull.lengthSq() < 1e-8) rawPull.set(0, 1, 0); else rawPull.normalize();

  const padUp = _shS.padUp.set(padeyeUpWorld ? padeyeUpWorld.x : 0, padeyeUpWorld ? padeyeUpWorld.y : 1, padeyeUpWorld ? padeyeUpWorld.z : 0);
  if (padUp.lengthSq() < 1e-8) padUp.set(0, 1, 0); else padUp.normalize();
  const padUpInPlane = _shS.upP.copy(padUp).addScaledVector(xAxis, -padUp.dot(xAxis));
  if (padUpInPlane.lengthSq() < 1e-6) {
    _shS.fb.set(Math.abs(xAxis.y) < 0.9 ? 0 : 1, Math.abs(xAxis.y) < 0.9 ? 1 : 0, 0);
    padUpInPlane.crossVectors(_shS.fb, xAxis);
  }
  padUpInPlane.normalize();
  const padSideInPlane = _shS.sideP.crossVectors(xAxis, padUpInPlane).normalize();

  const tautBow = _shS.taut.copy(rawPull).addScaledVector(xAxis, -rawPull.dot(xAxis));
  if (tautBow.lengthSq() < 1e-6) tautBow.copy(padUpInPlane); else tautBow.normalize();

  const forceN = Number.isFinite(tensionN)
    ? Math.max(0, Number(tensionN))
    : (Number.isFinite(tensionT) ? Math.max(0, Number(tensionT)) * 9810 : null);
  let alpha = 1.0;
  if (forceN !== null) {
    alpha = Math.max(0, Math.min(1, forceN / (TAUT_TENSION_THRESHOLD_N * 4)));
    if (forceN <= 1e-3) alpha = 0;
  } else if (Number.isFinite(tautness)) {
    alpha = Math.max(0, Math.min(1, Number(tautness) / 0.25));
  }

  const gravInPlane = _shS.grav.set(0, -1, 0).addScaledVector(xAxis, xAxis.y);
  const rawSide = tautBow.dot(padSideInPlane);
  const leanSign = Math.abs(rawSide) > 0.08 ? Math.sign(rawSide) : 1;
  const stopRad = (Math.max(35, Math.min(115, Number(droopStopDeg) || GRAVITY_DROOP_STOP_DEG)) * Math.PI) / 180;
  const mechanicalStopBow = _shS.stopBow.copy(padUpInPlane).multiplyScalar(Math.cos(stopRad)).addScaledVector(padSideInPlane, leanSign * Math.sin(stopRad)).normalize();

  let droopBow = mechanicalStopBow;
  if (gravInPlane.lengthSq() > 1e-5) {
    gravInPlane.normalize();
    if (padUpInPlane.y < -0.25 && gravInPlane.y < -0.45) {
      droopBow = gravInPlane;
    } else if (gravInPlane.dot(padUpInPlane) >= Math.cos(stopRad)) {
      droopBow = gravInPlane;
    } else {
      const sideSign = Math.sign(gravInPlane.dot(padSideInPlane)) || leanSign;
      droopBow = _shS.droop.copy(padUpInPlane).multiplyScalar(Math.cos(stopRad)).addScaledVector(padSideInPlane, sideSign * Math.sin(stopRad)).normalize();
    }
  }

  let yAxis;
  if (shackleKey) {
    const angleInPlane = (v) => Math.atan2(v.dot(padSideInPlane), v.dot(padUpInPlane));
    const step = stepDampedShackleBearing1Dof({
      shackleKey,
      tensionN: forceN !== null ? forceN : (alpha * TAUT_TENSION_THRESHOLD_N * 4),
      chordM: Number.isFinite(chordM) ? chordM : 1,
      restLengthM: Number.isFinite(restLengthM) ? restLengthM : 1,
      clearanceM, isSuspendedLoad, shackleMassKg, slingMassKg,
      targetAngleRad: angleInPlane(tautBow), droopAngleRad: angleInPlane(droopBow), dt
    });
    alpha = step.tautAlpha;
    yAxis = _shS.y.copy(padUpInPlane).multiplyScalar(Math.cos(step.angleRad)).addScaledVector(padSideInPlane, Math.sin(step.angleRad)).normalize();
  } else {
    yAxis = alpha >= 0.999 ? _shS.y.copy(tautBow) : (alpha <= 0.001 ? _shS.y.copy(droopBow) : _shS.y.copy(droopBow).lerp(tautBow, alpha).normalize());
  }
  const zAxis = _shS.z.crossVectors(xAxis, yAxis).normalize();
  const quat = new THREE.Quaternion().setFromRotationMatrix(_shS.mat.makeBasis(xAxis, yAxis, zAxis));

  const hingeAngleFromUpDeg = +((Math.acos(Math.max(-1, Math.min(1, yAxis.dot(padUpInPlane)))) * 180) / Math.PI).toFixed(2);
  const collinearErrDeg = +((Math.acos(Math.max(-1, Math.min(1, yAxis.dot(tautBow)))) * 180) / Math.PI).toFixed(2);
  const bearing = trackShackleBearing({ pinPos: pinPosWorld, shackleAxis: yAxis, pinAxis: xAxis, slingLeaveVec: rawPull });

  return {
    quat,
    pinAxis: new THREE.Vector3().copy(xAxis),
    bowAxis: new THREE.Vector3().copy(yAxis),
    planeNormal: new THREE.Vector3().copy(zAxis),
    tautAlpha: +alpha.toFixed(4),
    isDrooped: alpha < 0.15,
    hingeAngleFromUpDeg,
    collinearErrDeg,
    sideLoadDeg: bearing.sideAngleDeg,
    bearingOn: bearing.bearingOn
  };
}
