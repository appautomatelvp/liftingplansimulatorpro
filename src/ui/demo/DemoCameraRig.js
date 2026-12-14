// @purpose: Bộ điều khiển Camera Cinematic Frustum-Fit Box3 (tự mở rộng bao trọn Đầu kéo + Rơ-moóc A/B + Hàng + Ngáng + Móc khi bật Xe, cận cảnh Twistlock & đồng bộ chuột mượt)
import { isTransportScenarioActive } from './DemoTransportActions.js';

const MAX_YAW_SPEED = 0.22;
const MIN_SAFE_PITCH = 0.22;
const MAX_SAFE_PITCH = 0.58;
const HUD_BOTTOM_PADDING = 0.14;
const TOP_VIEW_PADDING = 0.06;

function damp(current, target, lambda, dt) {
  const k = 1 - Math.exp(-lambda * Math.min(0.05, Math.max(0.001, dt)));
  return current + (target - current) * k;
}
function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
function shortestAngleDelta(from, to) {
  const diff = (to - from) % (Math.PI * 2);
  return Math.atan2(Math.sin(diff), Math.cos(diff));
}

/**
 * Computes real Box3 extents from floor y=0 to hookY + exact frustum-fit camera distance.
 * Automatically expands Box3 to include full Tractor + Trailer (A & B if present) when Transport mode is active!
 */
export function computeRigFrustumFit(state, phy = null, camera = null) {
  const hasTransport = isTransportScenarioActive(state);
  const isDualRig = state?.transportMode === 'trailer_to_trailer';
  const baseL = Math.max(Number(state?.L) || 6.0, Number(state?.beamL) || 0, Number(state?.gear?.beam?.lengthM) || 0);
  const baseW = Math.max(Number(state?.W) || 2.4, Number(state?.oogCargoW) || 0);
  const L = hasTransport ? Math.max(baseL + 8.5, 20.5) : baseL;
  const W = hasTransport ? (isDualRig ? Math.max(baseW + 6.4, 9.2) : Math.max(baseW + 1.8, 4.4)) : baseW;
  const H = Number(state?.H) || 2.6;
  const supportY = hasTransport ? (Number(state?.transportSupportY) || 1.45) : 0;
  const cPos = phy?.cargoPos || { x: 0, y: supportY + H * 0.5, z: 0 };
  const hPos = phy?.hookPos || { x: cPos.x, y: Math.max(supportY + H + 5.0, cPos.y + 6.0), z: cPos.z };

  const minY = 0;
  const maxY = Math.max(supportY + H + 3.6, hPos.y + 1.25, cPos.y + H * 0.5 + 1.4);
  const boxH = Math.max(4.2, maxY - minY);
  const horizHalf = Math.max(2.6, 0.5 * Math.hypot(L, W) + (hasTransport ? 1.4 : 0.85));

  const fovDeg = Number(camera?.fov) || 45;
  const aspect = Math.max(0.8, Number(camera?.aspect) || (16 / 9));
  const tanHalfV = Math.max(0.18, Math.tan(((fovDeg * Math.PI) / 180) * 0.5));
  const tanHalfH = tanHalfV * aspect;

  const usableV = Math.max(0.55, 1.0 - HUD_BOTTOM_PADDING - TOP_VIEW_PADDING - 0.02);
  const distV = (boxH * 0.56) / (usableV * tanHalfV);
  const distH = horizHalf / ((hasTransport ? 0.74 : 0.80) * tanHalfH);
  const fitDist = Math.max(hasTransport ? 18.5 : 11.5, Math.max(distV, distH) + horizHalf * 0.45);

  const centerY = minY + boxH * 0.49 - boxH * (HUD_BOTTOM_PADDING * 0.28);
  const centerX = (cPos.x + hPos.x) * 0.5 + (hasTransport ? 2.2 : 0);
  const centerZ = (cPos.z + hPos.z) * 0.5 + (isDualRig ? 2.4 : 0);
  return {
    fitDist, boxH, horizHalf, includesFleet: hasTransport,
    center: { x: centerX, y: Math.max(1.4, centerY), z: centerZ }
  };
}

function resolveFocusPoint(focusMode, state, phy, frustum) {
  const H = Number(state?.H) || 2.6;
  const cPos = phy?.cargoPos || { x: 0, y: H * 0.5, z: 0 };
  const hPos = phy?.hookPos || { x: cPos.x, y: cPos.y + 5.5, z: cPos.z };
  if (focusMode === 'hook') return { x: hPos.x, y: hPos.y - 0.55, z: hPos.z };
  if (focusMode === 'cargo') return { x: cPos.x, y: Math.max(1.0, cPos.y + 0.15), z: cPos.z };
  if (focusMode === 'twistlock') {
    const deckY = Number(state?.transportSupportY) || 1.42;
    const halfL = (Number(state?.L) || 12.192) * 0.44;
    return { x: halfL, y: deckY + 0.12, z: 1.13 };
  }
  return frustum.center;
}

export function createDemoCameraRig() {
  let currentYaw = 0.65, currentYawVel = 0.08, currentPitch = 0.28, currentDist = 24;
  let initialized = false, lockedPos = null, lastMode = 'fly', lastCueRef = null;
  let cueBlendTimer = 0, shakeAmp = 0, shakeTime = 0, shakeDur = 0.7;

  const triggerImpactShake = (amp = 0.22, durSec = 0.72) => {
    shakeAmp = Math.max(shakeAmp, clamp(Number(amp) || 0.2, 0.05, 0.45));
    shakeTime = 0; shakeDur = Math.max(0.25, Number(durSec) || 0.72);
  };

  const reset = (initialCue = null) => {
    const dir = initialCue?.orbitDir ?? 1;
    currentYaw = initialCue?.targetYaw ?? 0.65;
    currentYawVel = clamp(dir * Math.abs(initialCue?.yawRate ?? 0.08), -MAX_YAW_SPEED, MAX_YAW_SPEED);
    currentPitch = clamp(initialCue?.pitchTarget ?? 0.28, MIN_SAFE_PITCH, MAX_SAFE_PITCH);
    initialized = false; lockedPos = null; lastMode = initialCue?.camMode || 'fly';
    lastCueRef = initialCue; cueBlendTimer = 0; shakeAmp = 0; shakeTime = 0;
  };

  const syncFromCamera = (camera, controls) => {
    if (!camera?.position || !controls?.target) return false;
    const dx = camera.position.x - controls.target.x, dy = camera.position.y - controls.target.y, dz = camera.position.z - controls.target.z;
    const dist = Math.max(3.5, Math.hypot(dx, dy, dz));
    currentYaw = Math.atan2(dx, dz);
    currentPitch = clamp(Math.asin(clamp(dy / dist, -0.92, 0.92)), 0.12, 1.15);
    currentDist = dist; currentYawVel = 0;
    lockedPos = { x: camera.position.x, y: camera.position.y, z: camera.position.z };
    initialized = true;
    return true;
  };

  const step = ({ dt = 1 / 60, paused = false, cue = {}, beat = {}, camera = null, controls = null, state = null, phy = null } = {}) => {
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
        currentYawVel = damp(currentYawVel, 0, 6.5, dt);
        currentYaw += shortestAngleDelta(currentYaw, cue.targetYaw) * (1 - Math.exp(-5.0 * Math.min(0.05, dt)));
      } else {
        currentYawVel = damp(currentYawVel, 0, 4.0, dt);
        currentYaw += currentYawVel * dt;
      }
      if (state?.cameraFollow) state.cameraFollow.flycamYawRate = currentYawVel;
    }

    if (!camera || !controls) {
      lastMode = mode;
      return { camDist: currentDist, camPitch: currentPitch, camYaw: currentYaw, yawVel: currentYawVel, camMode: mode };
    }

    const frustum = computeRigFrustumFit(state, phy, camera);
    let wantDistMult = cue?.distMult ?? 1.05;
    if (cue?.dollyToMult != null && cue?.dollyDurSec > 0) {
      const u = clamp((t - (cue.tSec || 0)) / cue.dollyDurSec, 0, 1);
      wantDistMult = (cue.distMult ?? 1.85) + (cue.dollyToMult - (cue.distMult ?? 1.85)) * (u * u * (3 - 2 * u));
    }
    const wantDist = frustum.fitDist * wantDistMult;
    const wantPitch = clamp(cue?.pitchTarget ?? 0.30, MIN_SAFE_PITCH, MAX_SAFE_PITCH);
    const focus = resolveFocusPoint(cue?.focusMode || 'rig', state, phy, frustum);

    if (!initialized) {
      currentDist = wantDist; currentPitch = wantPitch;
      if (controls.target) { controls.target.x = focus.x; controls.target.y = focus.y; controls.target.z = focus.z; }
      if (camera.position) {
        const cosInit = Math.cos(currentPitch);
        camera.position.x = focus.x + Math.sin(currentYaw) * cosInit * currentDist;
        camera.position.y = Math.max(2.0, focus.y + Math.sin(currentPitch) * currentDist);
        camera.position.z = focus.z + Math.cos(currentYaw) * cosInit * currentDist;
      }
      lockedPos = camera.position ? { x: camera.position.x, y: camera.position.y, z: camera.position.z } : null;
      initialized = true;
    }

    if (mode === 'lock' && lastMode !== 'lock' && camera.position) lockedPos = { x: camera.position.x, y: camera.position.y, z: camera.position.z };
    lastMode = mode;

    if (cue && cue !== lastCueRef) { lastCueRef = cue; cueBlendTimer = 0.26; }
    if (cueBlendTimer > 0) cueBlendTimer = Math.max(0, cueBlendTimer - Math.min(0.05, Math.max(0.001, dt)));
    const blendEase = 1 - Math.min(1, cueBlendTimer / 0.26);
    const blendScale = 0.74 + 0.26 * (blendEase * blendEase * (3 - 2 * blendEase));

    if (controls.target) {
      const targetLambda = (mode === 'follow' ? 6.0 : (mode === 'lock' ? 3.8 : 5.2)) * blendScale;
      controls.target.x = damp(controls.target.x, focus.x, targetLambda, dt);
      controls.target.y = damp(controls.target.y, focus.y, targetLambda, dt);
      controls.target.z = damp(controls.target.z, focus.z, targetLambda, dt);
    }

    if (mode === 'lock' && lockedPos && camera.position) {
      camera.position.x = damp(camera.position.x, lockedPos.x, 4.5 * blendScale, dt);
      camera.position.y = damp(camera.position.y, Math.max(2.0, lockedPos.y), 4.5 * blendScale, dt);
      camera.position.z = damp(camera.position.z, lockedPos.z, 4.5 * blendScale, dt);
    } else {
      currentDist = damp(currentDist, wantDist, (cue?.dollyToMult != null ? 4.4 : 4.2) * blendScale, dt);
      currentPitch = damp(currentPitch, wantPitch, 4.2 * blendScale, dt);
      const cosP = Math.cos(currentPitch);
      const desX = (controls.target?.x || 0) + Math.sin(currentYaw) * cosP * currentDist;
      const desY = Math.max(2.0, (controls.target?.y || 0) + Math.sin(currentPitch) * currentDist);
      const desZ = (controls.target?.z || 0) + Math.cos(currentYaw) * cosP * currentDist;
      if (camera.position) {
        const posLambda = (mode === 'follow' ? 6.2 : 5.6) * blendScale;
        camera.position.x = damp(camera.position.x, desX, posLambda, dt);
        camera.position.y = damp(camera.position.y, desY, posLambda, dt);
        camera.position.z = damp(camera.position.z, desZ, posLambda, dt);
      }
    }

    if (shakeAmp > 0.002 && camera.position) {
      shakeTime += Math.min(0.05, Math.max(0.001, dt));
      const decay = Math.max(0, 1 - shakeTime / shakeDur), env = shakeAmp * decay * decay;
      camera.position.x += Math.sin(shakeTime * 54) * env;
      camera.position.y += Math.cos(shakeTime * 67) * env * 0.75;
      camera.position.z += Math.sin(shakeTime * 43 + 1.1) * env * 0.6;
      if (decay <= 0) shakeAmp = 0;
    }

    if (camera.isOrthographicCamera && typeof camera.updateProjectionMatrix === 'function') {
      camera.zoom = clamp(24 / Math.max(8, currentDist), 0.45, 2.1);
      camera.updateProjectionMatrix();
    }
    if (controls.target && typeof camera.lookAt === 'function') camera.lookAt(controls.target);
    if (typeof camera.updateMatrixWorld === 'function') camera.updateMatrixWorld(true);
    return { camDist: currentDist, camPitch: currentPitch, camYaw: currentYaw, yawVel: currentYawVel, camMode: mode, fitDist: frustum.fitDist, includesFleet: frustum.includesFleet };
  };

  return { reset, syncFromCamera, triggerImpactShake, step };
}
