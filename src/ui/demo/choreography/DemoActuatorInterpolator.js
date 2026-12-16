// @purpose: Bộ nội suy truyền động thủy lực & cơ khí 60 FPS Zero-Alloc cho Demo AAA (Flippers 1.2s giảm chấn, Gù STS 3 màu LED 0.85s, Gù Moóc lệch nhịp FL+FR→RL+RR, kẹt góc RR & Ramshorn)

const clamp01 = (u) => (u < 0 ? 0 : (u > 1 ? 1 : u));

/** Hydraulic smoothstep with soft end-of-stroke cushion (zero snap/pop). */
export function hydraulicEase(u) {
  const t = clamp01(u);
  const s = t * t * (3 - 2 * t);
  // Subtle hydraulic deceleration cushion in final 18% of stroke
  return t > 0.82 ? (s + (1 - s) * 0.12 * ((t - 0.82) / 0.18)) : s;
}

function getStsSuite(win, phy = null) {
  const b0Grp = phy?.beams?.[0]?.group || null;
  if (b0Grp?.userData?.stsSuiteHandle) return b0Grp.userData.stsSuiteHandle;
  const sg = win?.spreaderRootGroup || win?.__LIFTING_RUNTIME__?.spreaderRootGroup
    || win?.sceneRenderer?.scene?.children?.find?.((o) => o?.userData?.stsSuiteHandle || o?.userData?.isoStsHandle) || null;
  return sg?.userData?.stsSuiteHandle || sg?.userData?.isoStsHandle || null;
}

export function createDemoActuatorInterpolator({ getState, getPhy, getWin, audioCues = null } = {}) {
  let flipperJob = null;
  let stsLockJob = null;
  let swivelJob = null;
  let staggeredTrailerJobs = [];
  let ledState = 'RED'; // 'RED' (0° unlocked) | 'AMBER' (4/4 landed <= 3mm) | 'GREEN' (90° locked)
  let currentFlipperDeg = 180;
  let currentSwivelDeg = 0;

  const cancelAll = () => {
    flipperJob = null;
    stsLockJob = null;
    swivelJob = null;
    staggeredTrailerJobs.length = 0;
  };

  const applyStsLive = ({ flippersDeg = null, locked = null, landed = null, swivelDeg = null } = {}) => {
    const st = getState?.();
    const win = getWin?.();
    const suite = getStsSuite(win, getPhy?.());
    const patch = {};
    if (flippersDeg !== null) {
      currentFlipperDeg = flippersDeg;
      patch.flippers = flippersDeg;
      if (st) st.stsFlippersDown = flippersDeg < 90;
    }
    if (locked !== null) {
      patch.locked = Boolean(locked);
      if (st) st.stsTwistlocksLocked = Boolean(locked);
    }
    if (landed !== null) {
      patch.landed = Boolean(landed);
      if (st) st.stsLandedPins = Boolean(landed);
    }
    if (swivelDeg !== null) {
      currentSwivelDeg = swivelDeg;
      patch.hookSwivel = (swivelDeg * Math.PI) / 180;
      if (st) st.stsHookSwivelDeg = +swivelDeg.toFixed(1);
    }
    if (st) st.stsLedState = ledState;
    if (suite?.setState && Object.keys(patch).length) suite.setState(patch, true);
  };

  const startFlippers = (targetDeg = 0, durSec = 1.2) => {
    const st = getState?.();
    const startDeg = Number.isFinite(currentFlipperDeg) ? currentFlipperDeg : (st?.stsFlippersDown ? 0 : 180);
    flipperJob = { startDeg, targetDeg: clamp01(targetDeg / 180) * 180, elapsed: 0, duration: Math.max(0.25, Number(durSec) || 1.2) };
    audioCues?.play?.('hydraulic_flipper', { durSec: Math.min(1.1, flipperJob.duration) });
    return true;
  };

  const setStsLandedAmber = (isLanded = true) => {
    ledState = isLanded ? 'AMBER' : 'RED';
    applyStsLive({ landed: Boolean(isLanded), locked: false });
    if (isLanded) audioCues?.play?.('twistlock_clack', { soft: true });
    return ledState;
  };

  const startStsLock = (targetLocked = true, durSec = 0.85) => {
    stsLockJob = { targetLocked: Boolean(targetLocked), elapsed: 0, duration: Math.max(0.2, Number(durSec) || 0.85), soundFired: false };
    ledState = targetLocked ? 'AMBER' : 'RED';
    applyStsLive({ landed: true });
    return true;
  };

  const startRamshornSwivel = (targetDeg = 90, durSec = 2.4) => {
    swivelJob = { startDeg: currentSwivelDeg, targetDeg: Number(targetDeg) || 0, elapsed: 0, duration: Math.max(0.4, Number(durSec) || 2.4) };
    return true;
  };

  /** Staggers trailer corner twistlock actuation: front pair (FL+FR) then rear pair (RL+RR) after staggerSec. */
  const scheduleStaggeredTrailerLocks = ({ rigId = 'A', targetLocked = false, staggerSec = 0.22, skipCorners = [] } = {}) => {
    const skip = new Set(skipCorners || []);
    const front = ['FL', 'FR'].filter((c) => !skip.has(c));
    const rear = ['RL', 'RR'].filter((c) => !skip.has(c));
    if (front.length) staggeredTrailerJobs.push({ rigId, corners: front, targetLocked: Boolean(targetLocked), delaySec: 0, fired: false });
    if (rear.length) staggeredTrailerJobs.push({ rigId, corners: rear, targetLocked: Boolean(targetLocked), delaySec: Math.max(0.05, Number(staggerSec) || 0.22), fired: false });
    return front.length + rear.length;
  };

  /** Sets a single jammed corner lock (e.g. RR) on a rig to simulate forgotten corner unlock drill. */
  const triggerJammedCornerDrill = ({ rigId = 'A', cornerId = 'RR' } = {}) => {
    const win = getWin?.();
    const ctrl = win?.__SAFELIFT_TWISTLOCK_INTERLOCK__ || null;
    if (!ctrl) return false;
    ctrl.toggleRigLock?.(rigId, true, { cornerId, trailerMinY: 0 });
    ctrl.triggerBlockedPulse?.(rigId, getState?.()?.lang === 'en');
    audioCues?.play?.('interlock_warn_beep');
    return true;
  };

  const step = (dt = 1 / 60) => {
    const safeDt = Math.max(0.001, Math.min(0.05, dt));
    const win = getWin?.();

    if (flipperJob) {
      flipperJob.elapsed = Math.min(flipperJob.duration, flipperJob.elapsed + safeDt);
      const u = hydraulicEase(flipperJob.elapsed / flipperJob.duration);
      const deg = flipperJob.startDeg + (flipperJob.targetDeg - flipperJob.startDeg) * u;
      if (Math.abs(deg - currentFlipperDeg) >= 0.5 || flipperJob.elapsed >= flipperJob.duration) {
        applyStsLive({ flippersDeg: deg });
      }
      if (flipperJob.elapsed >= flipperJob.duration) flipperJob = null;
    }

    if (stsLockJob) {
      stsLockJob.elapsed = Math.min(stsLockJob.duration, stsLockJob.elapsed + safeDt);
      const u = stsLockJob.elapsed / stsLockJob.duration;
      if (u >= 0.65 && !stsLockJob.soundFired) {
        stsLockJob.soundFired = true;
        ledState = stsLockJob.targetLocked ? 'GREEN' : 'RED';
        applyStsLive({ locked: stsLockJob.targetLocked, landed: stsLockJob.targetLocked });
        audioCues?.play?.('twistlock_clack', { soft: false });
      }
      if (stsLockJob.elapsed >= stsLockJob.duration) stsLockJob = null;
    }

    if (swivelJob) {
      swivelJob.elapsed = Math.min(swivelJob.duration, swivelJob.elapsed + safeDt);
      const u = hydraulicEase(swivelJob.elapsed / swivelJob.duration);
      applyStsLive({ swivelDeg: swivelJob.startDeg + (swivelJob.targetDeg - swivelJob.startDeg) * u });
      if (swivelJob.elapsed >= swivelJob.duration) swivelJob = null;
    }

    if (staggeredTrailerJobs.length > 0) {
      const ctrl = win?.__SAFELIFT_TWISTLOCK_INTERLOCK__ || null;
      let anyPending = false;
      for (let i = 0; i < staggeredTrailerJobs.length; i++) {
        const job = staggeredTrailerJobs[i];
        if (job.fired) continue;
        job.delaySec -= safeDt;
        if (job.delaySec <= 0) {
          job.fired = true;
          for (let k = 0; k < job.corners.length; k++) {
            ctrl?.toggleRigLock?.(job.rigId, job.targetLocked, { cornerId: job.corners[k], trailerMinY: 0 });
          }
          audioCues?.play?.('twistlock_clack', { soft: false });
        } else {
          anyPending = true;
        }
      }
      if (!anyPending) staggeredTrailerJobs.length = 0;
    }

    return {
      flipperActive: Boolean(flipperJob),
      stsLockActive: Boolean(stsLockJob),
      swivelActive: Boolean(swivelJob),
      trailerStaggerActive: staggeredTrailerJobs.length > 0,
      ledState,
      currentFlipperDeg,
      currentSwivelDeg
    };
  };

  const captureSnapshot = () => {
    const st = getState?.();
    return {
      flipperDeg: currentFlipperDeg,
      swivelDeg: currentSwivelDeg,
      ledState,
      stsTwistlocksLocked: st?.stsTwistlocksLocked !== false,
      stsFlippersDown: Boolean(st?.stsFlippersDown)
    };
  };

  const restoreSnapshot = (snap) => {
    cancelAll();
    if (!snap) return;
    ledState = snap.ledState || (snap.stsTwistlocksLocked ? 'GREEN' : 'RED');
    applyStsLive({
      flippersDeg: Number.isFinite(snap.flipperDeg) ? snap.flipperDeg : (snap.stsFlippersDown ? 0 : 180),
      locked: snap.stsTwistlocksLocked !== false,
      landed: snap.stsTwistlocksLocked !== false,
      swivelDeg: Number(snap.swivelDeg) || 0
    });
  };

  return {
    startFlippers, setStsLandedAmber, startStsLock, startRamshornSwivel,
    scheduleStaggeredTrailerLocks, triggerJammedCornerDrill,
    step, cancelAll, captureSnapshot, restoreSnapshot,
    getState: () => ({ ledState, currentFlipperDeg, currentSwivelDeg })
  };
}
