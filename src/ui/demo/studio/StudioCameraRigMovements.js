// @purpose: 7 chuyển động máy chuẩn Studio Zero-Alloc 60 FPS (Slider tầm thấp, Orbital Sweep, Pedestal lên móc, Push-In cơ khí, Overhead Trolley, Bolster Track & Hero Dolly) với lò xo giảm chấn
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const smooth01 = (u) => { const t = clamp(u, 0, 1); return t * t * (3 - 2 * t); };
const damp = (a, b, lam, dt) => a + (b - a) * (1 - Math.exp(-lam * clamp(dt, 0.001, 0.05)));

export const STUDIO_CAMERA_MOVEMENTS = Object.freeze([
  'LOW_SLIDER_PARALLAX',
  'ORBITAL_ARC_SWEEP',
  'PEDESTAL_CRANE_UP',
  'MECHANICAL_PUSH_IN',
  'OVERHEAD_TROLLEY_POV',
  'BOLSTER_GUTTER_TRACK',
  'HERO_WIDE_ESTABLISHING'
]);

/** Evaluates desired camera position, lookAt target & FOV for any of the 7 Studio movements (Zero-Alloc). */
export function evaluateStudioMovementPose({
  movement = 'ORBITAL_ARC_SWEEP',
  progress01 = 0,
  azimuthRad = 0.65,
  elevationRad = 0.24,
  distanceM = 6.0,
  fovDeg = 38,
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
  let effDist = Math.max(1.2, distanceM);
  let effFov = clamp(fovDeg, 24, 54);
  let tx = focusPoint.x, ty = focusPoint.y, tz = focusPoint.z;
  let floorMinY = 0.42;

  if (movement === 'HERO_WIDE_ESTABLISHING' && widePose) {
    tx = widePose.target.x; ty = widePose.target.y; tz = widePose.target.z;
    const dx = widePose.position.x - tx, dy = widePose.position.y - ty, dz = widePose.position.z - tz;
    const baseDist = Math.max(6.0, Math.hypot(dx, dy, dz));
    effAz = Math.atan2(dx, dz) + dir * (s - 0.5) * 0.46;
    effEl = clamp(Math.asin(clamp(dy / baseDist, 0.10, 0.72)), 0.16, 0.52);
    effDist = baseDist * (1.03 - 0.07 * s);
    effFov = clamp(fovDeg || widePose.fovDeg, 42, 50);
    floorMinY = 1.35;
  } else if (movement === 'LOW_SLIDER_PARALLAX') {
    const sweep = (s - 0.5) * 0.58 * dir;
    effAz = azimuthRad + sweep;
    effEl = clamp(Math.min(elevationRad, 0.14) - 0.02 * s, 0.05, 0.22);
    effDist = distanceM * (1.06 - 0.08 * s);
    floorMinY = 0.44;
  } else if (movement === 'ORBITAL_ARC_SWEEP') {
    effAz = azimuthRad + dir * (s - 0.5) * 1.48;
    effEl = clamp(elevationRad + Math.sin(s * Math.PI) * 0.08, 0.14, 0.68);
    effDist = distanceM * (1.02 + 0.06 * Math.sin(s * Math.PI));
  } else if (movement === 'PEDESTAL_CRANE_UP') {
    effAz = azimuthRad + dir * s * 0.42;
    effEl = clamp(0.10 + s * 0.44, 0.10, 0.62);
    effDist = distanceM * (0.94 + 0.18 * s);
    ty = Math.max(0.6, focusPoint.y - 0.45 + s * 1.65);
  } else if (movement === 'MECHANICAL_PUSH_IN') {
    effAz = azimuthRad + dir * (s - 0.5) * 0.24;
    effEl = clamp(elevationRad + 0.04 * (1 - s), 0.10, 0.52);
    effDist = Math.max(1.2, distanceM * (1.36 - 0.42 * s));
    effFov = clamp(fovDeg - 3.0 * s, 26, 48);
  } else if (movement === 'OVERHEAD_TROLLEY_POV') {
    effAz = azimuthRad + dir * (s - 0.5) * 0.52;
    effEl = clamp(0.92 - 0.14 * s, 0.68, 1.12);
    effDist = Math.max(3.6, distanceM * (1.10 - 0.12 * s));
    floorMinY = 3.2;
  } else if (movement === 'BOLSTER_GUTTER_TRACK') {
    effAz = azimuthRad + dir * (s - 0.5) * 0.36;
    effEl = clamp(elevationRad, 0.10, 0.32);
    effDist = distanceM * (1.08 - 0.14 * s);
    tx += Math.cos(azimuthRad) * (s - 0.5) * 1.4 * dir;
    tz -= Math.sin(azimuthRad) * (s - 0.5) * 1.4 * dir;
    floorMinY = 0.45;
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
    hardCut = false, continuousOneShot = false
  } = {}) => {
    const pose = evaluateStudioMovementPose({
      movement, progress01, azimuthRad, elevationRad, distanceM, fovDeg, orbitDir,
      focusPoint, widePose, outPos: _desPos, outTarget: _desTgt
    });
    if (!camera?.position || !controls?.target) return pose;

    const safeDt = clamp(Number(dt) || (1 / 60), 0.001, 0.05);
    if (!paused && reclaimBlendSec > 0) reclaimBlendSec = Math.max(0, reclaimBlendSec - safeDt);
    if (!initialized || (hardCut && !continuousOneShot && reclaimBlendSec <= 0)) {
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
