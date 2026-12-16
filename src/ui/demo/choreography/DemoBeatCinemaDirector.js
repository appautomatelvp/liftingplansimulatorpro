// @purpose: Single Camera Authority khớp Beat-Grid thật (80% Master Wide 1.32x 0 cắt cụt / 20% Telephoto Insert FOV 24-30° giữ 1 bar <=2.4s, Hard Cut đúng phách <=60ms, Section-Scoped Mouse Override)
import { resolveSimulationTraits } from '../../../core/demo/EntityTraitRegistry.js';
import { getMusicalClockState, MEASURED_TRACK_SPEC } from '../../../core/demo/DemoBeatGridSpec.js';
import { computeCombinedEnvelope, solveMasterWidePose, solveTelephotoInsertPose } from '../../../core/demo/DemoMasterEnvelopeSolver.js';

export const MIN_SHOT_HOLD_SEC = 2.8;
export const MASTER_WIDE_MIN_HOLD_SEC = 3.8;
export const INSERT_MIN_HOLD_SEC = 1.6;
export const INSERT_MAX_HOLD_SEC = 2.4;
export const WIDE_FRUSTUM_MARGIN = 1.32;
export const MAX_BEAT_WAIT_SEC = 1.6;
export const MAX_CINEMA_YAW_RATE = 0.18;

const INSERT_SHOT_IDS = new Set(['FLIPPER_TWISTLOCK_MACRO', 'TWISTLOCK_MACRO', 'BOGIE_WEIGHT_LOW', 'BOLSTER_SIGHTLINE_PRECISION', 'CHASSIS_BOLSTER_SIGHTLINE', 'IMPACT_INSERT']);
const WIDE_ANGLES = Object.freeze([
  Object.freeze({ yaw: 0.62, pitch: 0.24, fov: 40, yawRate: 0.08, dir: 1 }),
  Object.freeze({ yaw: 1.48, pitch: 0.34, fov: 41, yawRate: 0.07, dir: -1 }),
  Object.freeze({ yaw: -0.68, pitch: 0.20, fov: 39, yawRate: 0.09, dir: 1 }),
  Object.freeze({ yaw: 2.38, pitch: 0.28, fov: 40, yawRate: 0.08, dir: -1 })
]);
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const damp = (a, b, lam, dt) => a + (b - a) * (1 - Math.exp(-lam * clamp(dt, 0.001, 0.05)));

export function computeFullAssemblyFrustumDistance({ sphereRadius = 8.0, fovDeg = 45, aspect = 16 / 9, margin = 1.28 } = {}) {
  const r = Math.max(2.0, Number(sphereRadius) || 8.0);
  const vFov = clamp((Number(fovDeg) || 45) * (Math.PI / 180), 0.35, 1.45);
  const hFov = 2 * Math.atan(Math.tan(vFov * 0.5) * clamp(Number(aspect) || (16 / 9), 0.75, 2.5));
  return +((r * Math.max(1.1, Number(margin) || 1.28)) / Math.max(0.18, Math.sin(Math.min(vFov, hFov) * 0.5))).toFixed(3);
}

export function resolveAdaptiveCinemaProfile(snapshotOrTraits = {}) {
  const traits = snapshotOrTraits?.cargo && snapshotOrTraits?.rigging ? snapshotOrTraits : resolveSimulationTraits(snapshotOrTraits);
  const { cargo, rigging, source, target, branch } = traits;
  const isStsTruck = (branch === 'A_STS_DIRECT' || branch === 'B_STS_OHF') && (source.hasTrailerTwistlocks || target.hasTrailerTwistlocks);
  const isOpenYardSafe = !source.active && !target.active;
  const isTank = cargo.cargoClass === 'iso_tank' || cargo.sloshSensitive;
  const isOhfOog = branch === 'B_STS_OHF' || cargo.hasOog;
  const isTipper = Boolean(source.hasTipperHydraulics || target.hasTipperHydraulics);

  let climaxType = 'ACTIVE_ANTI_SWAY_STORM';
  if (isStsTruck) climaxType = 'JAMMED_CORNER_RR_AND_7PHASE_LANDING';
  else if (isOpenYardSafe && rigging.hasFlexibleSlings && !isTank) climaxType = 'BEAT_DROP_XPBD_CABLE_SNAP';
  else if (branch === 'D_DUAL_HOOK_UPEND') climaxType = 'DUAL_HOOK_90DEG_UPEND';

  const highlights = [];
  if (isTipper) highlights.push('TIPPER_ZERO_DEG_VERIFY');
  if (isOhfOog) highlights.push('OHF_2M_HEADROOM_SHOWCASE');
  if (isTank) highlights.push('TANK_ANTI_SLOSH_SMOOTH_GLIDE');
  if (isStsTruck) highlights.push('STAGGERED_UNLOCK_AND_CHASSIS_LANDING_7P');
  if (climaxType === 'BEAT_DROP_XPBD_CABLE_SNAP') highlights.push('OPEN_YARD_DROP_CABLE_CUT_6DOF');
  if (rigging.hasRamshornSwivel) highlights.push('RAMSHORN_SWIVEL_ALIGNMENT');
  if (!highlights.length) highlights.push('QUAYSIDE_SOP_SHOWCASE');

  return Object.freeze({
    branch, climaxType, allowBeatDropCableCut: climaxType === 'BEAT_DROP_XPBD_CABLE_SNAP',
    usesChassisLanding7Phase: Boolean(target.active || source.active),
    sloshSmoothFactor: isTank ? 0.60 : 1.0, beatDollyStrength: isTank ? 0.008 : 0.014,
    highlights: Object.freeze(highlights)
  });
}

function resolveInsertFocus(shotId, state, phy, layout, envelope) {
  const L = Number(state?.L) || 12.192, H = Number(state?.H) || 2.591;
  const cX = Number(phy?.cargoPos?.x) || 0, cY = Number(phy?.cargoPos?.y) || (H * 0.5), cZ = Number(phy?.cargoPos?.z) || 0;
  const rigA = layout?.rigs?.find((r) => r.rigId === 'A') || layout?.rigs?.[0] || null;
  const rigB = layout?.rigs?.find((r) => r.rigId === 'B') || null;
  if (shotId === 'FLIPPER_TWISTLOCK_MACRO') return { point: { x: cX + L * 0.42, y: cY + H * 0.5, z: cZ + 1.1 }, yaw: 0.78, span: 2.8, fov: 26 };
  if (shotId === 'TWISTLOCK_MACRO') return { point: { x: (rigA?.transform?.rigPos?.[0] ?? cX) + L * 0.44, y: (rigA?.transform?.deckY ?? 1.45) + 0.06, z: (rigA?.transform?.rigPos?.[2] ?? cZ) + 1.15 }, yaw: 0.74, span: 2.6, fov: 26 };
  if (shotId === 'BOGIE_WEIGHT_LOW') return { point: { x: (rigA?.transform?.rigPos?.[0] ?? cX) - 2.4, y: 1.05, z: rigA?.transform?.rigPos?.[2] ?? cZ }, yaw: 0.92, span: 3.0, fov: 28 };
  if (shotId === 'IMPACT_INSERT') return { point: { x: cX + L * 0.35, y: Math.max(1.2, cY + H * 0.25), z: cZ + 1.0 }, yaw: 0.64, span: 3.2, fov: 26 };
  if (shotId === 'CHASSIS_BOLSTER_SIGHTLINE' || shotId === 'BOLSTER_SIGHTLINE_PRECISION') {
    const tgt = rigB || rigA;
    return { point: { x: tgt?.transform?.rigPos?.[0] ?? cX, y: (tgt?.transform?.deckY ?? 1.48) + 0.25, z: tgt?.transform?.rigPos?.[2] ?? cZ }, yaw: 0.36, span: 3.0, fov: 26 };
  }
  return { point: envelope.center, yaw: 0.68, span: 3.0, fov: 26 };
}

export function createDemoBeatCinemaDirector({ minHoldSec = MIN_SHOT_HOLD_SEC, frustumMargin = WIDE_FRUSTUM_MARGIN, maxBeatWaitSec = MAX_BEAT_WAIT_SEC } = {}) {
  const holdFloor = Math.max(2.8, Number(minHoldSec) || MIN_SHOT_HOLD_SEC);
  let activeShotId = 'ESTABLISHING_HERO', queuedShotId = null, queuedWaitSec = 0, holdElapsedSec = 0;
  let activeMode = 'MASTER_WIDE', wideAngleIdx = 0, curYaw = WIDE_ANGLES[0].yaw, curPitch = WIDE_ANGLES[0].pitch, curFov = 40;
  let smoothBass = 0, totalCuts = 0, wideTimeSec = 0, insertTimeSec = 0, reclaimBlendSec = 0;
  let shakeAmp = 0, shakeTime = 0, shakeDur = 0.65, pendingImpactInsert = false, initialized = false;
  let profile = resolveAdaptiveCinemaProfile({}), lastEnvelope = null, lastSurfaceClearanceM = 0;
  const cutLog = [];
  const _out = { shotId: 'ESTABLISHING_HERO', didCut: false, beatDollyScale: 1.0, minWideDistM: 18.0, yawRateLimit: MAX_CINEMA_YAW_RATE, isWideShot: true, mode: 'MASTER_WIDE', fovDeg: 40 };

  const reset = (snapshotOrTraits = {}) => {
    profile = resolveAdaptiveCinemaProfile(snapshotOrTraits);
    activeShotId = 'ESTABLISHING_HERO'; queuedShotId = null; queuedWaitSec = 0; holdElapsedSec = 0;
    activeMode = 'MASTER_WIDE'; wideAngleIdx = 0; curYaw = WIDE_ANGLES[0].yaw; curPitch = WIDE_ANGLES[0].pitch; curFov = 40;
    smoothBass = 0; totalCuts = 0; wideTimeSec = 0; insertTimeSec = 0; reclaimBlendSec = 0;
    shakeAmp = 0; shakeTime = 0; pendingImpactInsert = false; initialized = false; lastEnvelope = null; lastSurfaceClearanceM = 0;
    cutLog.length = 0;
    return profile;
  };

  const syncFromCamera = (camera, controls) => {
    if (!camera?.position || !controls?.target) return false;
    const dx = camera.position.x - controls.target.x, dy = camera.position.y - controls.target.y, dz = camera.position.z - controls.target.z;
    const dist = Math.max(2.0, Math.hypot(dx, dy, dz));
    curYaw = Math.atan2(dx, dz); curPitch = clamp(Math.asin(clamp(dy / dist, -0.9, 0.9)), 0.14, 0.62);
    curFov = Number(camera.fov) || 40; reclaimBlendSec = 0.85; initialized = true;
    return true;
  };

  const triggerImpactShake = (amp = 0.22, durSec = 0.65) => {
    shakeAmp = Math.max(shakeAmp, clamp(Number(amp) || 0.2, 0.05, 0.35)); shakeTime = 0; shakeDur = Math.max(0.25, Number(durSec) || 0.65);
    pendingImpactInsert = true;
  };

  const recordCut = (clk, nextShot, nextMode) => {
    activeShotId = nextShot; activeMode = nextMode; holdElapsedSec = 0; queuedShotId = null; queuedWaitSec = 0; totalCuts += 1;
    if (cutLog.length < 120) cutLog.push({ timeSec: clk.timeSec, nearestBeatSec: clk.nearestStrongBeatSec, errorMs: Math.round(clk.strongBeatErrorSec * 1000), mode: nextMode, shotId: nextShot });
  };

  const step = ({ dt = 1 / 60, desiredShotId = null, beat = null, sphereRadius = 8.0, fovDeg = 40, aspect = 16 / 9, userOverriding = false, durationSec = MEASURED_TRACK_SPEC.durationSec } = {}) => {
    const safeDt = clamp(Number(dt) || (1 / 60), 0.001, 0.05);
    holdElapsedSec += safeDt;
    const bass = clamp(Number(beat?.bass) || 0, 0, 1);
    smoothBass += (bass - smoothBass) * (1 - Math.exp(-6.0 * safeDt));
    const hasTrackTime = Number.isFinite(beat?.timeSec) && beat.timeSec > 0;
    const clk = getMusicalClockState(beat?.timeSec || 0, durationSec);
    const isStrongBeat = hasTrackTime ? clk.isStrongBeatWindow : Boolean(beat?.isBeatHit || bass >= 0.58 || Number(beat?.energy) >= 0.72);
    if (desiredShotId && desiredShotId !== activeShotId) {
      if (queuedShotId !== desiredShotId) { queuedShotId = desiredShotId; queuedWaitSec = 0; }
      else if (holdElapsedSec >= holdFloor) queuedWaitSec += safeDt;
    } else if (desiredShotId === activeShotId) { queuedShotId = null; queuedWaitSec = 0; }
    let didCut = false;
    if (!userOverriding && queuedShotId && holdElapsedSec >= holdFloor && (isStrongBeat || (!hasTrackTime && queuedWaitSec >= maxBeatWaitSec))) {
      recordCut(clk, queuedShotId, INSERT_SHOT_IDS.has(queuedShotId) ? 'TELEPHOTO_INSERT' : 'MASTER_WIDE');
      didCut = true;
    }
    const isWide = activeMode === 'MASTER_WIDE';
    _out.shotId = activeShotId; _out.didCut = didCut; _out.mode = activeMode; _out.isWideShot = isWide;
    _out.fovDeg = isWide ? clamp(fovDeg, 36, 42) : 26;
    _out.beatDollyScale = userOverriding ? 1.0 : +(1.0 - smoothBass * Math.min(0.015, profile.beatDollyStrength)).toFixed(4);
    _out.minWideDistM = isWide ? computeFullAssemblyFrustumDistance({ sphereRadius, fovDeg: _out.fovDeg, aspect, margin: frustumMargin }) : 0;
    _out.yawRateLimit = MAX_CINEMA_YAW_RATE;
    return _out;
  };

  const applyCameraFrame = ({ dt = 1 / 60, paused = false, camera = null, controls = null, state = null, phy = null, layout = null, beat = null, durationSec = MEASURED_TRACK_SPEC.durationSec, desiredShotId = null, actIndex = 0, userOverriding = false } = {}) => {
    if (userOverriding) return { overridden: true, mode: activeMode, shotId: activeShotId };
    const safeDt = clamp(Number(dt) || (1 / 60), 0.001, 0.05);
    const clk = getMusicalClockState(Number(beat?.timeSec) || 0, durationSec);
    smoothBass += (clamp(Number(beat?.bass) || 0, 0, 1) - smoothBass) * (1 - Math.exp(-6.0 * safeDt));
    if (!paused) { holdElapsedSec += safeDt; if (activeMode === 'MASTER_WIDE') wideTimeSec += safeDt; else insertTimeSec += safeDt; }
    if (reclaimBlendSec > 0) reclaimBlendSec = Math.max(0, reclaimBlendSec - safeDt);

    let didCut = false;
    const wantInsert = pendingImpactInsert || (desiredShotId && INSERT_SHOT_IDS.has(desiredShotId));
    if (!paused) {
      if (activeMode === 'TELEPHOTO_INSERT') {
        if ((holdElapsedSec >= INSERT_MIN_HOLD_SEC && clk.isStrongBeatWindow) || holdElapsedSec >= INSERT_MAX_HOLD_SEC) {
          wideAngleIdx = (wideAngleIdx + 1) % WIDE_ANGLES.length; curYaw = WIDE_ANGLES[wideAngleIdx].yaw; curPitch = WIDE_ANGLES[wideAngleIdx].pitch;
          recordCut(clk, 'ESTABLISHING_HERO', 'MASTER_WIDE'); didCut = true;
        }
      } else if (pendingImpactInsert && (clk.isStrongBeatWindow || holdElapsedSec >= 0.35)) {
        pendingImpactInsert = false; recordCut(clk, 'IMPACT_INSERT', 'TELEPHOTO_INSERT'); didCut = true;
      } else if (wantInsert && holdElapsedSec >= MASTER_WIDE_MIN_HOLD_SEC && clk.isStrongBeatWindow && actIndex < 7) {
        recordCut(clk, desiredShotId || 'FLIPPER_TWISTLOCK_MACRO', 'TELEPHOTO_INSERT'); didCut = true;
      } else if (holdElapsedSec >= Math.max(MASTER_WIDE_MIN_HOLD_SEC, clk.barSec * 2 - 0.08) && clk.isStrongBeatWindow) {
        wideAngleIdx = (wideAngleIdx + 1) % WIDE_ANGLES.length; curYaw = WIDE_ANGLES[wideAngleIdx].yaw; curPitch = WIDE_ANGLES[wideAngleIdx].pitch;
        recordCut(clk, desiredShotId && !INSERT_SHOT_IDS.has(desiredShotId) ? desiredShotId : 'ESTABLISHING_HERO', 'MASTER_WIDE'); didCut = true;
      }
    }

    const env = computeCombinedEnvelope({ state, phy, layout, includeTransferArc: actIndex === 2 || actIndex === 5 || actIndex === 6 });
    lastEnvelope = env;
    const aspect = clamp(Number(camera?.aspect) || (16 / 9), 0.75, 2.5);
    let pose;
    if (activeMode === 'TELEPHOTO_INSERT') {
      const ins = resolveInsertFocus(activeShotId, state, phy, layout, env);
      if (!paused) curYaw += 0.03 * safeDt;
      pose = solveTelephotoInsertPose({ envelope: env, focusPoint: ins.point, yawRad: didCut ? ins.yaw : curYaw, pitchRad: 0.18, fovDeg: ins.fov, targetSpanM: ins.span });
      if (didCut) curYaw = ins.yaw;
      lastSurfaceClearanceM = pose.surfaceClearanceM;
    } else {
      const wa = WIDE_ANGLES[wideAngleIdx];
      if (!paused) curYaw += clamp(wa.dir * wa.yawRate, -MAX_CINEMA_YAW_RATE, MAX_CINEMA_YAW_RATE) * safeDt;
      pose = solveMasterWidePose({ envelope: env, yawRad: curYaw, pitchRad: actIndex === 7 ? 0.34 : (actIndex === 4 ? 0.20 : wa.pitch), fovDeg: wa.fov, aspect, safetyMargin: actIndex === 7 ? 1.48 : frustumMargin });
      const ds = 1.0 - smoothBass * Math.min(0.015, profile.beatDollyStrength);
      pose.position.x = +(pose.target.x + (pose.position.x - pose.target.x) * ds).toFixed(3);
      pose.position.y = +Math.max(1.85, pose.target.y + (pose.position.y - pose.target.y) * ds).toFixed(3);
      pose.position.z = +(pose.target.z + (pose.position.z - pose.target.z) * ds).toFixed(3);
      lastSurfaceClearanceM = +(pose.dist - env.boundingRadius).toFixed(3);
    }

    if (camera?.position && controls?.target) {
      const hardSnap = (!initialized || didCut) && reclaimBlendSec <= 0;
      const lam = reclaimBlendSec > 0 ? 3.5 : 6.2;
      if (hardSnap) {
        controls.target.x = pose.target.x; controls.target.y = pose.target.y; controls.target.z = pose.target.z;
        camera.position.x = pose.position.x; camera.position.y = pose.position.y; camera.position.z = pose.position.z;
        curFov = pose.fovDeg; initialized = true;
      } else {
        controls.target.x = damp(controls.target.x, pose.target.x, lam, safeDt); controls.target.y = damp(controls.target.y, pose.target.y, lam, safeDt); controls.target.z = damp(controls.target.z, pose.target.z, lam, safeDt);
        camera.position.x = damp(camera.position.x, pose.position.x, lam, safeDt); camera.position.y = damp(camera.position.y, pose.position.y, lam, safeDt); camera.position.z = damp(camera.position.z, pose.position.z, lam, safeDt);
        curFov = damp(curFov, pose.fovDeg, lam, safeDt);
      }
      if (shakeAmp > 0.002) {
        shakeTime += safeDt; const dec = Math.max(0, 1 - shakeTime / shakeDur), envS = shakeAmp * dec * dec;
        camera.position.x += Math.sin(shakeTime * 54) * envS; camera.position.y += Math.cos(shakeTime * 67) * envS * 0.7;
        if (dec <= 0) shakeAmp = 0;
      }
      if (Math.abs((camera.fov || 40) - curFov) > 0.05) { camera.fov = +curFov.toFixed(2); camera.updateProjectionMatrix?.(); }
      camera.lookAt?.(controls.target); camera.updateMatrixWorld?.(true);
    }
    return { mode: activeMode, shotId: activeShotId, didCut, fovDeg: +curFov.toFixed(2), dist: pose.dist, surfaceClearanceM: lastSurfaceClearanceM, envelope: env, clock: clk };
  };

  return {
    reset, step, applyCameraFrame, syncFromCamera, triggerImpactShake,
    shouldTriggerDropClimax: (beat = null) => profile.allowBeatDropCableCut && Boolean(beat?.isBeatHit && (Number(beat?.bass) || 0) >= 0.50),
    getProfile: () => profile, getCutLog: () => cutLog.slice(), getLastEnvelope: () => lastEnvelope,
    getState: () => ({ activeShotId, activeMode, queuedShotId, holdElapsedSec: +holdElapsedSec.toFixed(2), totalCuts, minHoldSec: holdFloor, climaxType: profile.climaxType, wideRatio: (wideTimeSec + insertTimeSec) > 0 ? +(wideTimeSec / (wideTimeSec + insertTimeSec)).toFixed(3) : 1, lastFov: +curFov.toFixed(2), lastSurfaceClearanceM })
  };
}
