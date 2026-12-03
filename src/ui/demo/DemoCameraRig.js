// @purpose: Bộ điều khiển Camera Cinematic giảm chấn mượt cho Showreel Demo (Dolly Zoom-In 2.4x→1.15x, xoay quỹ đạo theo trống Bass, cận cảnh móc cẩu & Crane-Out)

function dampFactor(speed, dt) {
  return 1 - Math.exp(-speed * Math.min(0.05, Math.max(0.001, dt)));
}

export function computeCargoBoundingRadius(state) {
  const L = Number(state?.L) || 6.0;
  const W = Number(state?.W) || 2.4;
  const H = Number(state?.H) || 2.6;
  return Math.max(2.6, 0.5 * Math.hypot(L, W, H));
}

function resolveFocusPoint(focusMode, state, phy) {
  const cPos = phy?.cargoPos || { x: 0, y: (Number(state?.H) || 2.6) * 0.5, z: 0 };
  const hPos = phy?.hookPos || { x: cPos.x, y: cPos.y + 5.5, z: cPos.z };
  if (focusMode === 'hook') return { x: hPos.x, y: hPos.y - 0.6, z: hPos.z };
  if (focusMode === 'cargo') return { x: cPos.x, y: cPos.y + 0.3, z: cPos.z };
  return {
    x: (cPos.x + hPos.x) * 0.5,
    y: cPos.y * 0.62 + hPos.y * 0.38,
    z: (cPos.z + hPos.z) * 0.5
  };
}

export function createDemoCameraRig() {
  let smoothYawRate = 0.08;
  let camYaw = 0.68;
  let camPitch = 0.16;
  let camDist = 22;
  let initialized = false;

  const reset = (initialCue = null) => {
    smoothYawRate = initialCue?.yawRate ?? 0.08;
    camPitch = initialCue?.pitchTarget ?? 0.16;
    camYaw = 0.68;
    initialized = false;
  };

  const punchAngle = (deltaRad = 0.32) => {
    camYaw += deltaRad;
  };

  const step = ({ dt = 1 / 60, paused = false, cue = {}, beat = {}, camera = null, controls = null, state = null, phy = null } = {}) => {
    const bass = Number(beat?.bass) || 0;
    const t = Number(beat?.timeSec) || 0;

    if (!paused) {
      const targetYaw = cue?.yawRate ?? 0.14;
      smoothYawRate += (targetYaw - smoothYawRate) * dampFactor(3.8, dt);
      const dirSign = smoothYawRate >= 0 ? 1 : -1;
      const liveYawRate = Math.max(-0.85, Math.min(0.85, smoothYawRate + dirSign * bass * 0.25));
      camYaw -= liveYawRate * dt;
      if (state?.cameraFollow) state.cameraFollow.flycamYawRate = liveYawRate;
    }

    if (!camera || !controls) {
      return { camDist, camPitch, camYaw, smoothYawRate };
    }

    const baseRadius = Math.max(8.5, computeCargoBoundingRadius(state) * 2.15);
    let wantDistMult = cue?.distMult ?? 1.25;
    if (cue?.dollyToMult != null && cue?.dollyDurSec > 0) {
      const u = Math.max(0, Math.min(1, (t - (cue.tSec || 0)) / cue.dollyDurSec));
      const smoothU = u * u * (3 - 2 * u);
      wantDistMult = (cue.distMult ?? 2.4) + (cue.dollyToMult - (cue.distMult ?? 2.4)) * smoothU;
    }
    const wantDist = baseRadius * wantDistMult;
    const wantPitch = (cue?.pitchTarget ?? 0.24) + Math.sin(t * 0.45) * 0.03 + bass * 0.025;
    const focus = resolveFocusPoint(cue?.focusMode || 'rig', state, phy);

    if (!initialized) {
      camDist = wantDist;
      camPitch = wantPitch;
      if (controls.target) {
        controls.target.x = focus.x;
        controls.target.y = focus.y;
        controls.target.z = focus.z;
      }
      if (camera.position) {
        const cosInit = Math.cos(camPitch);
        camera.position.x = focus.x + Math.sin(camYaw) * cosInit * camDist;
        camera.position.y = Math.max(1.2, focus.y + Math.sin(camPitch) * camDist);
        camera.position.z = focus.z + Math.cos(camYaw) * cosInit * camDist;
      }
      initialized = true;
    }

    const kDist = dampFactor(cue?.dollyToMult != null ? 3.2 : 2.1, dt);
    const kPitch = dampFactor(2.4, dt);
    const kTarget = dampFactor(4.2, dt);
    const kPos = dampFactor(5.2, dt);

    camDist += (wantDist - camDist) * kDist;
    camPitch += (wantPitch - camPitch) * kPitch;

    if (controls.target) {
      controls.target.x += (focus.x - controls.target.x) * kTarget;
      controls.target.y += (focus.y - controls.target.y) * kTarget;
      controls.target.z += (focus.z - controls.target.z) * kTarget;
    }

    const cosP = Math.cos(camPitch);
    const desX = (controls.target?.x || 0) + Math.sin(camYaw) * cosP * camDist;
    const desY = Math.max(1.2, (controls.target?.y || 0) + Math.sin(camPitch) * camDist);
    const desZ = (controls.target?.z || 0) + Math.cos(camYaw) * cosP * camDist;

    if (camera.position) {
      camera.position.x += (desX - camera.position.x) * kPos;
      camera.position.y += (desY - camera.position.y) * kPos;
      camera.position.z += (desZ - camera.position.z) * kPos;
    }
    if (camera.isOrthographicCamera && typeof camera.updateProjectionMatrix === 'function') {
      camera.zoom = Math.max(0.45, Math.min(2.2, 22 / Math.max(8, camDist)));
      camera.updateProjectionMatrix();
    }
    if (controls.target && typeof camera.lookAt === 'function') {
      camera.lookAt(controls.target);
    }

    return { camDist, camPitch, camYaw, smoothYawRate };
  };

  return { reset, punchAngle, step };
}
