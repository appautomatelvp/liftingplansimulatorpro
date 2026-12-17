// @purpose: 9 chuyển động máy chuẩn Studio Zero-Alloc 60 FPS (3 kiểu Bao Quát Toàn Cảnh FOV 40-48° + 6 kiểu Trung Cận thoáng >=4.05m) với lò xo giảm chấn
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const smooth01 = (u) => { const t = clamp(u, 0, 1); return t * t * (3 - 2 * t); };
const damp = (a, b, lam, dt) => a + (b - a) * (1 - Math.exp(-lam * clamp(dt, 0.001, 0.05)));

export const MIN_CLOSEUP_CAMERA_DIST_M = 4.05;

export const STUDIO_CAMERA_MOVEMENTS = Object.freeze([
  'LOW_SLIDER_PARALLAX',
  'ORBITAL_ARC_SWEEP',
  'PEDESTAL_CRANE_UP',
  'MECHANICAL_PUSH_IN',
  'OVERHEAD_TROLLEY_POV',
  'BOLSTER_GUTTER_TRACK',
  'HERO_WIDE_ESTABLISHING',
  'WIDE_DIAGONAL_DOLLY',
  'WIDE_HIGH_OVERVIEW'
]);

/** Evaluates desired camera position, lookAt target & FOV for any of the 9 Studio movements (Zero-Alloc). */
export function evaluateStudioMovementPose({
  movement = 'ORBITAL_ARC_SWEEP',
  progress01 = 0,
  azimuthRad = 0.65,
  elevationRad = 0.24,
  distanceM = 6.0,
  fovDeg = 42,
  orbitDir = 1,
  focusPoint = { x: 0, y: 1.5, z: 0 },
  widePose = null,
  outPos = { x: 0, y: 2, z: 6 },
  outTarget = { x: 0, y: 1.5, z: 0 }
} = {}) {
  const s = smooth01(progress01);
  const dir = orbitDir >= 0 ? 1 : -1;
  let effAz = azimuthRad;
  let effEl = elevationRad;
  let effDist = Math.max(MIN_CLOSEUP_CAMERA_DIST_M, distanceM);
  let effFov = clamp(fovDeg, 34, 48);
  let tx = focusPoint.x, ty = focusPoint.y, tz = focusPoint.z;
  let floorMinY = 0.55;

  if ((movement === 'HERO_WIDE_ESTABLISHING' || movement === 'WIDE_DIAGONAL_DOLLY' || movement === 'WIDE_HIGH_OVERVIEW') && widePose) {
    tx = widePose.target.x; ty = widePose.target.y; tz = widePose.target.z;
    const dx = widePose.position.x - tx, dy = widePose.position.y - ty, dz = widePose.position.z - tz;
    const baseDist = Math.max(8.5, Math.hypot(dx, dy, dz));
    const baseAz = Math.atan2(dx, dz), baseEl = Math.asin(clamp(dy / baseDist, 0.12, 0.72));
    if (movement === 'WIDE_DIAGONAL_DOLLY') {
      effAz = baseAz + dir * (s - 0.5) * 0.20;
      effEl = clamp(baseEl - 0.02 * s, 0.14, 0.44);
      effDist = baseDist * (1.05 - 0.06 * s);
      floorMinY = 1.25;
    } else if (movement === 'WIDE_HIGH_OVERVIEW') {
      effAz = baseAz + dir * (s - 0.5) * 0.24;
      effEl = clamp(Math.max(0.32, baseEl), 0.28, 0.58);
      effDist = baseDist * (1.03 - 0.04 * s);
      floorMinY = 2.40;
    } else {
      effAz = baseAz + dir * (s - 0.5) * 0.28;
      effEl = clamp(baseEl, 0.16, 0.52);
      effDist = baseDist * (1.02 - 0.03 * s);
      floorMinY = 1.35;
    }
    effFov = clamp(fovDeg || widePose.fovDeg, 40, 48);
  } else if (movement === 'LOW_SLIDER_PARALLAX') {
    effAz = azimuthRad + (s - 0.5) * 0.52 * dir;
    effEl = clamp(Math.min(elevationRad, 0.16) - 0.015 * s, 0.08, 0.24);
    effDist = Math.max(MIN_CLOSEUP_CAMERA_DIST_M, distanceM * (1.08 - 0.06 * s));
    floorMinY = 0.65;
  } else if (movement === 'ORBITAL_ARC_SWEEP') {
    effAz = azimuthRad + dir * (s - 0.5) * 1.15;
    effEl = clamp(elevationRad + Math.sin(s * Math.PI) * 0.06, 0.14, 0.62);
    effDist = Math.max(MIN_CLOSEUP_CAMERA_DIST_M, distanceM * (1.02 + 0.05 * Math.sin(s * Math.PI)));
  } else if (movement === 'PEDESTAL_CRANE_UP') {
    effAz = azimuthRad + dir * s * 0.36;
    effEl = clamp(0.14 + s * 0.36, 0.12, 0.58);
    effDist = Math.max(MIN_CLOSEUP_CAMERA_DIST_M, distanceM * (1.0 + 0.12 * s));
    ty = Math.max(0.7, focusPoint.y - 0.35 + s * 1.25);
  } else if (movement === 'MECHANICAL_PUSH_IN') {
    effAz = azimuthRad + dir * (s - 0.5) * 0.24;
    effEl = clamp(elevationRad + 0.03 * (1 - s), 0.12, 0.48);
    effDist = Math.max(MIN_CLOSEUP_CAMERA_DIST_M, distanceM * (1.10 - 0.10 * s));
    effFov = clamp(fovDeg - 2.0 * s, 34, 46);
  } else if (movement === 'OVERHEAD_TROLLEY_POV') {
    effAz = azimuthRad + dir * (s - 0.5) * 0.44;
    effEl = clamp(0.84 - 0.10 * s, 0.64, 1.05);
    effDist = Math.max(4.6, distanceM * (1.08 - 0.08 * s));
    floorMinY = 3.2;
  } else if (movement === 'BOLSTER_GUTTER_TRACK') {
    effAz = azimuthRad + dir * (s - 0.5) * 0.32;
    effEl = clamp(elevationRad, 0.12, 0.32);
    effDist = Math.max(MIN_CLOSEUP_CAMERA_DIST_M, distanceM * (1.08 - 0.08 * s));
    tx += Math.cos(azimuthRad) * (s - 0.5) * 1.2 * dir;
    tz -= Math.sin(azimuthRad) * (s - 0.5) * 1.2 * dir;
    floorMinY = 0.65;
  }

  const cosE = Math.cos(effEl);
  outTarget.x = +tx.toFixed(4);
  outTarget.y = +Math.max(0.25, ty).toFixed(4);
  outTarget.z = +tz.toFixed(4);
  outPos.x = +(tx + Math.sin(effAz) * cosE * effDist).toFixed(4);
  outPos.y = +Math.max(floorMinY, ty + Math.sin(effEl) * effDist).toFixed(4);
  outPos.z = +(tz + Math.cos(effAz) * cosE * effDist).toFixed(4);
  return { position: outPos, target: outTarget, fovDeg: +effFov.toFixed(2), azimuthRad: effAz, elevationRad: effEl, distanceM: +effDist.toFixed(3) };
}

export function createStudioCameraRigMover() {
  const _desPos = { x: 0, y: 3, z: 12 };
  const _desTgt = { x: 0, y: 1.5, z: 0 };
  let curFov = 42;
  let initialized = false;
  let reclaimBlendSec = 0;
  let shakeAmp = 0, shakeTime = 0, shakeDur = 0.65;

  const reset = (fov = 42) => {
    curFov = fov; initialized = false; reclaimBlendSec = 0; shakeAmp = 0; shakeTime = 0;
  };

  const syncFromCamera = (camera) => {
    if (!camera) return false;
    curFov = Number(camera.fov) || 42;
    reclaimBlendSec = 0.90;
    initialized = true;
    return true;
  };

  const triggerImpactShake = (amp = 0.20, durSec = 0.65) => {
    shakeAmp = Math.max(shakeAmp, clamp(Number(amp) || 0.20, 0.04, 0.35));
    shakeTime = 0; shakeDur = Math.max(0.25, Number(durSec) || 0.65);
  };

  const applyPoseToCamera = ({
    dt = 1 / 60, paused = false, camera = null, controls = null,
    movement = 'ORBITAL_ARC_SWEEP', progress01 = 0,
    azimuthRad = 0.65, elevationRad = 0.24, distanceM = 6.0, fovDeg = 38, orbitDir = 1,
    focusPoint = { x: 0, y: 1.5, z: 0 }, widePose = null,
    hardCut = false, continuousOneShot = false, forceSnap = false
  } = {}) => {
    const pose = evaluateStudioMovementPose({
      movement, progress01, azimuthRad, elevationRad, distanceM, fovDeg, orbitDir,
      focusPoint, widePose, outPos: _desPos, outTarget: _desTgt
    });
    if (!camera?.position || !controls?.target) return pose;

    const safeDt = clamp(Number(dt) || (1 / 60), 0.001, 0.05);
    if (!paused && reclaimBlendSec > 0) reclaimBlendSec = Math.max(0, reclaimBlendSec - safeDt);
    if (!initialized || (forceSnap && reclaimBlendSec <= 0) || (hardCut && !continuousOneShot && reclaimBlendSec <= 0)) {
      controls.target.x = pose.target.x; controls.target.y = pose.target.y; controls.target.z = pose.target.z;
      camera.position.x = pose.position.x; camera.position.y = pose.position.y; camera.position.z = pose.position.z;
      curFov = pose.fovDeg;
      initialized = true;
    } else if (!paused) {
      const lam = reclaimBlendSec > 0 ? 3.5 : (continuousOneShot ? 4.4 : 7.2);
      controls.target.x = damp(controls.target.x, pose.target.x, lam, safeDt);
      controls.target.y = damp(controls.target.y, pose.target.y, lam, safeDt);
      controls.target.z = damp(controls.target.z, pose.target.z, lam, safeDt);
      camera.position.x = damp(camera.position.x, pose.position.x, lam, safeDt);
      camera.position.y = damp(camera.position.y, pose.position.y, lam, safeDt);
      camera.position.z = damp(camera.position.z, pose.position.z, lam, safeDt);
      curFov = damp(curFov, pose.fovDeg, lam, safeDt);
      const vx = camera.position.x - controls.target.x, vy = camera.position.y - controls.target.y, vz = camera.position.z - controls.target.z;
      const curD = Math.hypot(vx, vy, vz);
      const minAllowedDist = (widePose && reclaimBlendSec <= 0) ? Math.max(8.5, widePose.dist * 0.96) : MIN_CLOSEUP_CAMERA_DIST_M;
      if (curD > 1e-4 && curD < minAllowedDist) {
        const k = minAllowedDist / curD;
        camera.position.x = controls.target.x + vx * k; camera.position.y = controls.target.y + vy * k; camera.position.z = controls.target.z + vz * k;
      }
    }

    if (!paused && shakeAmp > 0.002) {
      shakeTime += safeDt;
      const dec = Math.max(0, 1 - shakeTime / shakeDur);
      const envS = shakeAmp * dec * dec;
      camera.position.x += Math.sin(shakeTime * 54) * envS;
      camera.position.y += Math.cos(shakeTime * 67) * envS * 0.7;
      if (dec <= 0) shakeAmp = 0;
    }

    if (Math.abs((camera.fov || 40) - curFov) > 0.05) {
      camera.fov = +curFov.toFixed(2);
      camera.updateProjectionMatrix?.();
    }
    camera.lookAt?.(controls.target);
    camera.updateMatrixWorld?.(true);
    return pose;
  };

  return { reset, syncFromCamera, triggerImpactShake, applyPoseToCamera };
}
