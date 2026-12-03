// @purpose: Bộ điều khiển Camera Cinematic 4 chế độ (fly 2 chiều, follow, lock, angle), tốc độ chậm chống chóng mặt (<=0.22 rad/s), bán kính bao toàn hệ treo & đồng bộ mượt từ góc chuột người dùng

const MAX_YAW_SPEED = 0.22;
const MIN_SAFE_PITCH = 0.22;
const MAX_SAFE_PITCH = 0.58;

function damp(current, target, lambda, dt) {
  const k = 1 - Math.exp(-lambda * Math.min(0.05, Math.max(0.001, dt)));
  return current + (target - current) * k;
}

function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

function shortestAngleDelta(from, to) {
  const diff = (to - from) % (Math.PI * 2);
  return Math.atan2(Math.sin(diff), Math.cos(diff));
}

/** Computes bounding radius of the FULL lifting system (cargo + spreader beam + hook span). */
export function computeRiggingBoundingRadius(state, phy = null) {
  const L = Math.max(Number(state?.L) || 6.0, Number(state?.beamL) || 0);
  const W = Number(state?.W) || 2.4;
  const H = Number(state?.H) || 2.6;
  const cargoY = Number(phy?.cargoPos?.y) || H * 0.5;
  const hookY = Number(phy?.hookPos?.y) || (cargoY + Math.max(4.5, H + 2.5));
  const totalHeight = Math.max(H + 2.5, (hookY + 1.0) - Math.max(0, cargoY - H * 0.5));
  return Math.max(3.4, 0.5 * Math.hypot(L, W, totalHeight));
}

function resolveFocusPoint(focusMode, state, phy) {
  const H = Number(state?.H) || 2.6;
  const cPos = phy?.cargoPos || { x: 0, y: H * 0.5, z: 0 };
  const hPos = phy?.hookPos || { x: cPos.x, y: cPos.y + 5.5, z: cPos.z };
  if (focusMode === 'hook') return { x: hPos.x, y: hPos.y - 0.55, z: hPos.z };
  if (focusMode === 'cargo') return { x: cPos.x, y: cPos.y + 0.25, z: cPos.z };
  return {
    x: (cPos.x + hPos.x) * 0.5,
    y: cPos.y * 0.55 + hPos.y * 0.45,
    z: (cPos.z + hPos.z) * 0.5
  };
}

export function createDemoCameraRig() {
  let currentYaw = 0.65;
  let currentYawVel = 0.08;
  let currentPitch = 0.28;
  let currentDist = 24;
  let initialized = false;
  let lockedPos = null;
  let lastMode = 'fly';

  const reset = (initialCue = null) => {
    const dir = initialCue?.orbitDir ?? 1;
    currentYaw = initialCue?.targetYaw ?? 0.65;
    currentYawVel = clamp(dir * Math.abs(initialCue?.yawRate ?? 0.08), -MAX_YAW_SPEED, MAX_YAW_SPEED);
    currentPitch = clamp(initialCue?.pitchTarget ?? 0.28, MIN_SAFE_PITCH, MAX_SAFE_PITCH);
    initialized = false;
    lockedPos = null;
    lastMode = initialCue?.camMode || 'fly';
  };

  /** Seeds spherical pose directly from live camera so reclaiming control after mouse drag has ZERO jump. */
  const syncFromCamera = (camera, controls) => {
    if (!camera?.position || !controls?.target) return false;
    const dx = camera.position.x - controls.target.x;
    const dy = camera.position.y - controls.target.y;
    const dz = camera.position.z - controls.target.z;
    const dist = Math.max(3.5, Math.hypot(dx, dy, dz));
    currentYaw = Math.atan2(dx, dz);
    currentPitch = clamp(Math.asin(clamp(dy / dist, -0.92, 0.92)), 0.12, 1.15);
    currentDist = dist;
    currentYawVel = 0;
    lockedPos = { x: camera.position.x, y: camera.position.y, z: camera.position.z };
    initialized = true;
    return true;
  };

  const step = ({
    dt = 1 / 60, paused = false, cue = {}, beat = {},
    camera = null, controls = null, state = null, phy = null
  } = {}) => {
    const bass = clamp(Number(beat?.bass) || 0, 0, 1);
    const t = Number(beat?.timeSec) || 0;
    const mode = cue?.camMode || 'fly';
    const baseRate = clamp(Math.abs(cue?.yawRate ?? 0.09), 0, 0.15);
    const orbitDir = (cue?.orbitDir ?? (cue?.yawRate < 0 ? -1 : 1)) >= 0 ? 1 : -1;

    if (!paused) {
      if (mode === 'fly') {
        const targetVel = clamp(orbitDir * (baseRate + bass * 0.08), -MAX_YAW_SPEED, MAX_YAW_SPEED);
        currentYawVel = damp(currentYawVel, targetVel, 2.2, dt);
        currentYaw += currentYawVel * dt;
      } else if (mode === 'angle' && cue?.targetYaw != null) {
        currentYawVel = damp(currentYawVel, 0, 4.5, dt);
        currentYaw += shortestAngleDelta(currentYaw, cue.targetYaw) * (1 - Math.exp(-2.6 * Math.min(0.05, dt)));
      } else {
        // follow & lock: smoothly bleed off angular velocity to 0 (zero snap-back)
        currentYawVel = damp(currentYawVel, 0, 4.0, dt);
        currentYaw += currentYawVel * dt;
      }
      if (state?.cameraFollow) state.cameraFollow.flycamYawRate = currentYawVel;
    }

    if (!camera || !controls) {
      lastMode = mode;
      return { camDist: currentDist, camPitch: currentPitch, camYaw: currentYaw, yawVel: currentYawVel, camMode: mode };
    }

    const rigRadius = computeRiggingBoundingRadius(state, phy);
    const baseDist = Math.max(10.5, rigRadius * 2.15);
    let wantDistMult = cue?.distMult ?? 1.15;
    if (cue?.dollyToMult != null && cue?.dollyDurSec > 0) {
      const u = clamp((t - (cue.tSec || 0)) / cue.dollyDurSec, 0, 1);
      const smoothU = u * u * (3 - 2 * u);
      wantDistMult = (cue.distMult ?? 2.1) + (cue.dollyToMult - (cue.distMult ?? 2.1)) * smoothU;
    }
    const wantDist = baseDist * wantDistMult;
    const wantPitch = clamp(cue?.pitchTarget ?? 0.30, MIN_SAFE_PITCH, MAX_SAFE_PITCH);
    const focus = resolveFocusPoint(cue?.focusMode || 'rig', state, phy);

    if (!initialized) {
      currentDist = wantDist;
      currentPitch = wantPitch;
      if (controls.target) {
        controls.target.x = focus.x;
        controls.target.y = focus.y;
        controls.target.z = focus.z;
      }
      if (camera.position) {
        const cosInit = Math.cos(currentPitch);
        camera.position.x = focus.x + Math.sin(currentYaw) * cosInit * currentDist;
        camera.position.y = Math.max(1.8, focus.y + Math.sin(currentPitch) * currentDist);
        camera.position.z = focus.z + Math.cos(currentYaw) * cosInit * currentDist;
      }
      lockedPos = camera.position ? { x: camera.position.x, y: camera.position.y, z: camera.position.z } : null;
      initialized = true;
    }

    if (mode === 'lock' && lastMode !== 'lock' && camera.position) {
      lockedPos = { x: camera.position.x, y: camera.position.y, z: camera.position.z };
    }
    lastMode = mode;

    // Smooth target tracking across all 4 modes
    if (controls.target) {
      const targetLambda = mode === 'follow' ? 4.8 : (mode === 'lock' ? 2.4 : 3.6);
      controls.target.x = damp(controls.target.x, focus.x, targetLambda, dt);
      controls.target.y = damp(controls.target.y, focus.y, targetLambda, dt);
      controls.target.z = damp(controls.target.z, focus.z, targetLambda, dt);
    }

    if (mode === 'lock' && lockedPos && camera.position) {
      // Stationary cinematic angle: gently hold lockedPos while panning target smoothly
      camera.position.x = damp(camera.position.x, lockedPos.x, 3.0, dt);
      camera.position.y = damp(camera.position.y, Math.max(1.8, lockedPos.y), 3.0, dt);
      camera.position.z = damp(camera.position.z, lockedPos.z, 3.0, dt);
    } else {
      currentDist = damp(currentDist, wantDist, cue?.dollyToMult != null ? 2.8 : 2.2, dt);
      currentPitch = damp(currentPitch, wantPitch, 2.2, dt);
      const cosP = Math.cos(currentPitch);
      const desX = (controls.target?.x || 0) + Math.sin(currentYaw) * cosP * currentDist;
      const desY = Math.max(1.8, (controls.target?.y || 0) + Math.sin(currentPitch) * currentDist);
      const desZ = (controls.target?.z || 0) + Math.cos(currentYaw) * cosP * currentDist;

      if (camera.position) {
        const posLambda = mode === 'follow' ? 4.6 : 4.0;
        camera.position.x = damp(camera.position.x, desX, posLambda, dt);
        camera.position.y = damp(camera.position.y, desY, posLambda, dt);
        camera.position.z = damp(camera.position.z, desZ, posLambda, dt);
      }
    }

    if (camera.isOrthographicCamera && typeof camera.updateProjectionMatrix === 'function') {
      camera.zoom = clamp(24 / Math.max(8, currentDist), 0.45, 2.1);
      camera.updateProjectionMatrix();
    }
    if (controls.target && typeof camera.lookAt === 'function') {
      camera.lookAt(controls.target);
    }

    return { camDist: currentDist, camPitch: currentPitch, camYaw: currentYaw, yawVel: currentYawVel, camMode: mode };
  };

  return { reset, syncFromCamera, step };
}
