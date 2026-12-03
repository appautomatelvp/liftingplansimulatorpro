// @purpose: Bộ điều khiển nâng hạ S-Curve mượt (tốc độ đỉnh <=0.7 m/s, không nhảy hookY quá 0.025m/khung hình) và nội suy liên tục gió/mưa/độ dốc cho Chế Độ Demo

const MAX_HOIST_SPEED_MPS = 0.70;
const MAX_HOOK_STEP_PER_FRAME = 0.025;

function smoothstep(u) {
  const c = Math.max(0, Math.min(1, u));
  return c * c * (3 - 2 * c);
}

function setDomInputSilent(id, value, ev = 'input') {
  if (typeof document === 'undefined') return;
  const el = document.getElementById(id);
  if (!el) return;
  el.value = String(value);
  el.dispatchEvent(new Event(ev, { bubbles: true }));
}

export function createDemoSmoothTransitions({ getState, getPhy } = {}) {
  let hoistJob = null;
  let envRamps = [];

  const cancelAll = () => {
    hoistJob = null;
    envRamps = [];
  };

  /**
   * Starts a continuous S-Curve hoist motion (`mode: 'pretension' | 'trialLift'`).
   * Peak speed <= 0.70 m/s, per-frame delta strictly clamped <= 0.025 m/frame (zero hookY jumps!).
   */
  const startHoistSCurve = (mode = 'trialLift', { liftDeltaM = 2.8 } = {}) => {
    const st = getState?.();
    const phy = getPhy?.();
    if (!phy?.hookPos || !phy?.hookTarget) return false;

    const startY = Number(phy.hookPos.y) || 8.0;
    let deltaY = liftDeltaM;

    if (mode === 'pretension') {
      // Smoothly pull out slack to taut elevation while cargo stays gently seated
      let slackGap = 0.55;
      if (Array.isArray(phy.cables) && phy.cables.length > 0 && phy.cargoPos) {
        const curH = startY - (phy.cargoPos.y + (Number(st?.H) || 2.6) * 0.5);
        slackGap = Math.max(0.35, Math.min(1.15, 0.65 - Math.max(0, curH - 5.5) * 0.1));
      }
      deltaY = slackGap;
      if (phy) {
        phy._setDownActive = false;
        phy._trialLiftActive = false;
        phy.autoHoistActive = false;
      }
    } else {
      // Trial lift: disengage poseLock cleanly and glide cargo up smoothly
      const curClr = Math.max(0, Number(phy.groundClearance) || 0);
      deltaY = Math.max(0.25, Math.min(3.2, 3.0 - curClr));
      if (st) {
        st.poseLock = false;
        st.holdCableLength = false;
        st.heldCableL0 = null;
      }
      if (phy) {
        phy._setDownActive = false;
        phy._nhomFreezeSpreader = false;
        phy._trialLiftActive = false;
        phy.autoHoistActive = false;
        phy._stsPinsSnug = true;
      }
    }

    const targetY = startY + deltaY;
    // Cubic S-Curve peak speed = 1.5 * |deltaY| / duration <= MAX_HOIST_SPEED_MPS (0.70 m/s)
    const minDur = (1.5 * Math.abs(deltaY)) / MAX_HOIST_SPEED_MPS;
    const duration = Math.max(mode === 'pretension' ? 1.8 : 4.6, minDur);
    hoistJob = { mode, startY, targetY, elapsed: 0, duration };
    return true;
  };

  /** Smoothly interpolates numeric environment sliders (wind, rain, slope) over `durSec`. */
  const startEnvRamp = (id, toVal, durSec = 2.0, onStep = null) => {
    let fromVal = 0;
    if (typeof document !== 'undefined') {
      const el = document.getElementById(id);
      if (el) fromVal = parseFloat(el.value) || 0;
    }
    envRamps = envRamps.filter((r) => r.id !== id);
    if (durSec <= 0.05 || Math.abs(toVal - fromVal) < 1e-4) {
      setDomInputSilent(id, toVal, 'input');
      onStep?.(toVal);
      return;
    }
    envRamps.push({ id, fromVal, toVal, elapsed: 0, duration: durSec, lastApplied: fromVal, onStep });
  };

  const step = (dt = 1 / 60) => {
    const safeDt = Math.min(0.05, Math.max(0.001, dt));
    const phy = getPhy?.();
    const st = getState?.();
    let hoistDelta = 0;

    if (hoistJob && phy?.hookPos && phy?.hookTarget) {
      hoistJob.elapsed = Math.min(hoistJob.duration, hoistJob.elapsed + safeDt);
      const u = hoistJob.elapsed / Math.max(0.1, hoistJob.duration);
      const desiredY = hoistJob.startY + (hoistJob.targetY - hoistJob.startY) * smoothstep(u);
      const curY = Number(phy.hookTarget.y ?? phy.hookPos.y) || hoistJob.startY;
      const rawStep = desiredY - curY;
      const clampedStep = Math.max(-MAX_HOOK_STEP_PER_FRAME, Math.min(MAX_HOOK_STEP_PER_FRAME, rawStep));
      const nextY = curY + clampedStep;
      hoistDelta = clampedStep;

      phy.hookTarget.y = nextY;
      phy.hookPos.y = nextY;
      if (phy.hoist?.kin) phy.hoist.kin.y = nextY;
      phy.hoistSpeed = clampedStep / safeDt;

      if (hoistJob.mode === 'trialLift' && st) st.poseLock = false;
      if (u >= 1 && Math.abs(hoistJob.targetY - nextY) < 0.004) {
        phy.hoistSpeed = 0;
        hoistJob = null;
      }
    }

    if (envRamps.length > 0) {
      const remaining = [];
      for (let i = 0; i < envRamps.length; i++) {
        const r = envRamps[i];
        r.elapsed = Math.min(r.duration, r.elapsed + safeDt);
        const s = smoothstep(r.elapsed / r.duration);
        const val = r.fromVal + (r.toVal - r.fromVal) * s;
        if (Math.abs(val - r.lastApplied) >= 0.08 || r.elapsed >= r.duration) {
          const rounded = Math.round(val * 10) / 10;
          setDomInputSilent(r.id, rounded, 'input');
          r.onStep?.(rounded);
          r.lastApplied = val;
        }
        if (r.elapsed < r.duration) remaining.push(r);
      }
      envRamps = remaining;
    }

    return { hoistActive: Boolean(hoistJob), hoistDelta };
  };

  return { startHoistSCurve, startEnvRamp, step, cancelAll, isHoisting: () => Boolean(hoistJob) };
}
