// @purpose: Bộ điều phối tiết kiệm năng lượng cho laptop (khóa trần 60 FPS trên màn 120Hz/144Hz và tự ngủ 0% GPU sau 1.2s cảnh đứng yên, thức dậy tức thì 0ms khi tương tác)

/**
 * Creates a zero-allocation frame governor that:
 * 1. Caps rendering at ~60 FPS on 120Hz/144Hz/165Hz laptop screens (halving GPU/CPU load).
 * 2. Pauses rendering completely when the browser tab is hidden (`document.hidden`).
 * 3. Enters Smart Idle Sleep (0 GPU draw calls) when the 3D rig, camera, FX and weather
 *    are completely stationary for `idleDelayMs`, waking in 0 ms on any user/sim activity.
 */
export function createIdleFrameGovernor({
  minFrameMs = 13.5,
  idleDelayMs = 1200,
  now = null
} = {}) {
  const clock = typeof now === 'function'
    ? now
    : () => (typeof performance !== 'undefined' && typeof performance.now === 'function' ? performance.now() : Date.now());

  let lastFrameMs = -Infinity;
  let lastActiveMs = clock();
  let wakeUntilMs = lastActiveMs + idleDelayMs;
  let sleeping = false;
  let forcedFrames = 2;

  // Snapshot of camera + rig pose to detect micro-motion (OrbitControls damping, hoist, etc.)
  let prevCamX = NaN, prevCamY = NaN, prevCamZ = NaN;
  let prevTgtX = NaN, prevTgtY = NaN, prevTgtZ = NaN;
  let prevHookY = NaN, prevCargoY = NaN, prevYaw = NaN;
  let listenersAttached = false;
  let detachFns = [];

  const wake = (durationMs = idleDelayMs) => {
    const t = clock();
    const until = t + Math.max(200, Number(durationMs) || idleDelayMs);
    if (until > wakeUntilMs) wakeUntilMs = until;
    lastActiveMs = t;
    sleeping = false;
    forcedFrames = Math.max(forcedFrames, 2);
  };

  const hasDynamicActivity = ({ state, phy, replay, camera, controls, camRt, studioModalOpen } = {}) => {
    if (forcedFrames > 0) return true;
    if (studioModalOpen) return true;
    if (state && state.demoActive) return true;
    if (replay && (replay.playing || replay.recording)) return true;
    if (state && !state.poseLock) return true;
    if (phy) {
      if (Math.abs(phy.hoistSpeed || 0) > 1e-4) return true;
      if (Math.abs(phy.slewRate || 0) > 1e-4) return true;
      if (phy.autoHoistActive || phy._trialLiftActive || phy._setDownActive) return true;
      if ((phy.shakeAmp || 0) > 0.004) return true;
      if ((phy.sparkGroup?.children?.length || 0) > 0) return true;
      if ((phy.dustGroup?.children?.length || 0) > 0) return true;
      if ((phy.forceFlows?.length || 0) > 0) return true;
      if (Array.isArray(phy.cables) && phy.cables.some(c => c && (c._isFlashing || c.broken))) return true;
    }
    if (state) {
      const rain = state.weather?.rainMmH || 0;
      const wind = state.wind?.speedMs || 0;
      if (rain > 0.5 || (!state.poseLock && (wind > 0.5 || state.wind?.vary))) return true;
      const cf = state.cameraFollow;
      if (cf && (cf.orbiting || cf.behavior === 'flycam')) return true;
    }
    if (camRt && camRt.camCinema && camRt.camCinema.active) return true;

    // Detect camera / OrbitControls damping / rig target deltas
    if (camera?.position) {
      const dx = camera.position.x - prevCamX;
      const dy = camera.position.y - prevCamY;
      const dz = camera.position.z - prevCamZ;
      if (!Number.isFinite(dx) || (dx * dx + dy * dy + dz * dz) > 1e-7) return true;
    }
    if (controls?.target) {
      const dx = controls.target.x - prevTgtX;
      const dy = controls.target.y - prevTgtY;
      const dz = controls.target.z - prevTgtZ;
      if (!Number.isFinite(dx) || (dx * dx + dy * dy + dz * dz) > 1e-7) return true;
    }
    const hy = phy?.hookPos?.y ?? 0;
    const cy = phy?.cargoPos?.y ?? 0;
    const yaw = state?.cargoYawDeg ?? 0;
    if (Math.abs(hy - prevHookY) > 1e-5 || Math.abs(cy - prevCargoY) > 1e-5 || Math.abs(yaw - prevYaw) > 1e-4) {
      return true;
    }
    return false;
  };

  const recordPose = ({ state, phy, camera, controls } = {}) => {
    if (camera?.position) {
      prevCamX = camera.position.x;
      prevCamY = camera.position.y;
      prevCamZ = camera.position.z;
    }
    if (controls?.target) {
      prevTgtX = controls.target.x;
      prevTgtY = controls.target.y;
      prevTgtZ = controls.target.z;
    }
    prevHookY = phy?.hookPos?.y ?? 0;
    prevCargoY = phy?.cargoPos?.y ?? 0;
    prevYaw = state?.cargoYawDeg ?? 0;
  };

  const shouldRenderFrame = (ctx = {}) => {
    const t = clock();
    if (typeof document !== 'undefined' && document.hidden) {
      sleeping = true;
      return { shouldRun: false, sleeping: true, reason: 'tab_hidden' };
    }

    // 1. Cap high-refresh-rate monitors (120Hz / 144Hz / 165Hz) cleanly to ~60 FPS
    if (t - lastFrameMs < minFrameMs) {
      return { shouldRun: false, sleeping: false, reason: 'fps_cap' };
    }

    const active = hasDynamicActivity(ctx);
    if (active) {
      lastActiveMs = t;
      sleeping = false;
    }

    // 2. Enter Smart Idle Sleep after `idleDelayMs` of complete stillness
    if (!active && t >= wakeUntilMs && (t - lastActiveMs) >= idleDelayMs) {
      sleeping = true;
      return { shouldRun: false, sleeping: true, reason: 'idle_sleep' };
    }

    if (forcedFrames > 0) forcedFrames -= 1;
    lastFrameMs = t;
    return { shouldRun: true, sleeping: false, reason: active ? 'active' : 'wake_tail' };
  };

  const attachWakeListeners = ({ win = typeof window !== 'undefined' ? window : null, doc = typeof document !== 'undefined' ? document : null, canvas = null, state = null } = {}) => {
    if (listenersAttached || !win || typeof win.addEventListener !== 'function') return;
    listenersAttached = true;

    const onUrgent = () => wake(idleDelayMs);
    const onPointerMove = (ev) => {
      if (ev.buttons > 0) {
        wake(idleDelayMs);
        return;
      }
      if (canvas && ev.target === canvas) {
        const wantsHover = Boolean(state?.displayOptions?.showRuler || state?.cutMode);
        if (wantsHover) wake(450);
      }
    };
    const onVisChange = () => {
      if (doc && !doc.hidden) wake(idleDelayMs);
    };

    const opts = { passive: true, capture: true };
    ['pointerdown', 'pointerup', 'wheel', 'keydown', 'keyup', 'input', 'change', 'click', 'resize'].forEach((evName) => {
      win.addEventListener(evName, onUrgent, opts);
      detachFns.push(() => win.removeEventListener(evName, onUrgent, opts));
    });
    win.addEventListener('pointermove', onPointerMove, opts);
    detachFns.push(() => win.removeEventListener('pointermove', onPointerMove, opts));
    if (doc && typeof doc.addEventListener === 'function') {
      doc.addEventListener('visibilitychange', onVisChange);
      detachFns.push(() => doc.removeEventListener('visibilitychange', onVisChange));
    }
    win.__wakeSafeLiftRender = wake;
  };

  const dispose = () => {
    detachFns.forEach((fn) => { try { fn(); } catch (_) {} });
    detachFns = [];
    listenersAttached = false;
  };

  return {
    wake,
    shouldRenderFrame,
    recordPose,
    attachWakeListeners,
    dispose,
    getState: () => ({ sleeping, lastActiveMs, wakeUntilMs, minFrameMs, idleDelayMs })
  };
}
