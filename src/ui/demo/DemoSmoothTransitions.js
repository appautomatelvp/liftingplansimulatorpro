// @purpose: Bộ điều khiển nâng hạ S-Curve thích nghi khóa thời lượng và nội suy mượt 60 FPS gió/mưa/độ dốc/ánh sáng chuyển cảnh không spam DOM cho Demo
import { createAtmosphereTransition, stepAtmosphereTransition } from './DemoTimeLapseSky.js';

const smoothstep = (u) => { const c = Math.max(0, Math.min(1, u)); return c * c * (3 - 2 * c); };
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

function syncDomSliderQuiet(id, val, textId, textVal) {
  if (typeof document === 'undefined') return;
  const el = document.getElementById(id);
  if (el) el.value = String(val);
  if (textId && textVal !== undefined) {
    const lbl = document.getElementById(textId);
    if (lbl) lbl.textContent = String(textVal);
  }
}

/**
 * Computes exact geometric taut hook elevation (`tautHookY`) for ANY live rig topology
 * (direct 2/4-leg, spreader, lifting beam, H-frame, STS, oversized 19.75m Pressure Vessel).
 */
export function computeAdaptiveTautHookY({ state, phy } = {}) {
  const H = Number(state?.H) || 2.6;
  const L = Number(state?.L) || 6.0;
  const W = Number(state?.W) || 2.4;
  const beamType = state?.beamType || 'none';
  const cargoY = Number(phy?.cargoPos?.y) || (H * 0.5);

  let lugY = cargoY + H * 0.5;
  let spanX = L * 0.78;
  let spanZ = W * 0.78;
  const lugs = Array.isArray(state?.lugs) ? state.lugs : [];
  if (lugs.length > 0) {
    let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity, sumY = 0;
    for (let i = 0; i < lugs.length; i++) {
      const lp = lugs[i];
      const lx = Number(lp?.x) || 0, ly = Number(lp?.y) || (H * 0.5), lz = Number(lp?.z) || 0;
      if (lx < minX) minX = lx; if (lx > maxX) maxX = lx;
      if (lz < minZ) minZ = lz; if (lz > maxZ) maxZ = lz;
      sumY += cargoY + ly;
    }
    lugY = sumY / lugs.length;
    if (maxX > minX) spanX = maxX - minX;
    if (maxZ > minZ) spanZ = maxZ - minZ;
  }

  let horizU = Math.max(0.35, spanX * 0.5);
  if (beamType === 'none' || beamType === 'basket' || beamType === 'frame') {
    horizU = Math.max(0.35, Math.hypot(spanX * 0.5, spanZ * 0.5));
  }

  const cables = Array.isArray(phy?.cables) ? phy.cables : [];
  const legCables = cables.filter((c) => c && !c.broken && c.role === 'leg');
  const upperCables = cables.filter((c) => c && !c.broken && c.role === 'upper');
  const hangerCables = cables.filter((c) => c && !c.broken && c.role === 'hanger');

  let lowerDrop = 1.6;
  if (legCables.length > 0) {
    lowerDrop = 0;
    for (let i = 0; i < legCables.length; i++) {
      const len = Number(legCables[i].L0) || 2.0;
      const hL = beamType === 'none' ? horizU : Math.min(len * 0.65, Math.max(0, spanZ * 0.15));
      lowerDrop = Math.max(lowerDrop, Math.sqrt(Math.max(0.04, len * len - hL * hL)));
    }
  }

  let upperDrop = 0, beamSep = 0;
  if (beamType !== 'none') {
    const isStsDirect = beamType === 'container_spreader' && (state?.stsAttachMode || 'direct') !== 'cable';
    if (upperCables.length > 0) {
      for (let i = 0; i < upperCables.length; i++) {
        const len = Number(upperCables[i].L0) || 3.5;
        const hEff = isStsDirect ? Math.min(len * 0.4, 0.25) : Math.min(len * 0.96, horizU);
        upperDrop = Math.max(upperDrop, Math.sqrt(Math.max(0.04, len * len - hEff * hEff)));
      }
    } else upperDrop = isStsDirect ? 0.65 : Math.max(1.2, horizU * 0.85);

    const sepMap = {
      spreader: 0.44, lifting_beam: 0.48, frame: 0.36, basket: 0.28,
      container_spreader: 0.50, inline4: 1.85, inline8: 2.35, spatial8: 2.35
    };
    if (beamType === 'cascaded' || beamType === 'modular_truss') {
      const hMax = hangerCables.length ? Math.max(...hangerCables.map((c) => Number(c.L0) || 1.0)) : 1.0;
      beamSep = 0.44 + hMax;
    } else beamSep = sepMap[beamType] ?? 0.44;
  }

  const tautMasterY = beamType === 'none'
    ? (lugY + 0.12 + lowerDrop)
    : (lugY + 0.12 + lowerDrop + beamSep + upperDrop);
  return tautMasterY + 0.56;
}

export function createDemoSmoothTransitions({ getState, getPhy, applySlopeFn = null } = {}) {
  let hoistJob = null, slopeRamp = null, weatherRamp = null, atmoJob = null;
  const cancelAll = () => { hoistJob = null; slopeRamp = null; weatherRamp = null; atmoJob = null; };
  const startAtmosphereTransition = (opts) => { atmoJob = createAtmosphereTransition(opts); return Boolean(atmoJob); };

  /**
   * Adaptive Duration-Locked S-Curve Hoist (`mode: 'pretension' | 'trialLift'`).
   * Auto-solves `tautHookY` & `liftTargetY` so even a 19.75m Pressure Vessel lifts cleanly within Act 3.
   */
  const startHoistSCurve = (mode = 'trialLift', { durationSec } = {}) => {
    const st = getState?.(), phy = getPhy?.();
    if (!phy?.hookPos || !phy?.hookTarget) return false;
    const startY = Number(phy.hookPos.y) || 8.0;
    const tautHookY = computeAdaptiveTautHookY({ state: st, phy });
    const liftOffset = clamp((Number(st?.H) || 2.6) * 0.85, 2.2, 4.2);

    let targetY, duration;
    if (mode === 'pretension') {
      targetY = Math.max(startY + 0.25, tautHookY - 0.12);
      duration = Number(durationSec) > 0.2 ? Number(durationSec) : 3.0;
      phy._setDownActive = false; phy._trialLiftActive = false;
      phy._autoTargetClearanceM = 0; phy.autoHoistActive = true; phy.hoistSpeed = 0;
    } else {
      const curClr = Math.max(0, Number(phy.groundClearance) || 0);
      let computedTarget = Math.max(startY, tautHookY) + Math.max(0.6, liftOffset - curClr);
      if (typeof window !== 'undefined' && typeof window.autoPositionHookForLift === 'function' && phy.hoist?.kin) {
        const prevT = phy.hookTarget.y;
        window.autoPositionHookForLift(liftOffset);
        if (Number.isFinite(phy.hookTarget.y) && phy.hookTarget.y > startY + 0.2) {
          computedTarget = Math.max(computedTarget, phy.hookTarget.y);
        }
        phy.hookTarget.y = prevT;
      }
      targetY = computedTarget;
      duration = Number(durationSec) > 0.2 ? Number(durationSec) : 5.5;
      if (st) { st.poseLock = false; st.holdCableLength = false; st.heldCableL0 = null; }
      if (typeof window !== 'undefined' && typeof window.relieveCableOverstretch === 'function') {
        window.relieveCableOverstretch({ rising: true, margin: 0.025 });
      }
      phy._setDownActive = false; phy._nhomFreezeSpreader = false;
      phy._trialLiftActive = false; phy._autoTargetClearanceM = liftOffset;
      phy.autoHoistActive = true; phy.hoistSpeed = 0; phy._stsPinsSnug = true;
    }
    hoistJob = { mode, startY, targetY, tautHookY, elapsed: 0, duration };
    return true;
  };

  /** Smooth 60 FPS Zero-Rebuild Ground Slope ramp (continuous float deg, zero DOM spam). */
  const startSlopeRamp = (toDeg, durSec = 2.2) => {
    const st = getState?.();
    const fromDeg = Number(st?.groundSlopeDeg) || 0;
    const targetDeg = clamp(Number(toDeg) || 0, -15, 15);
    const applySlope = (deg, syncUi) => {
      if (typeof applySlopeFn === 'function') applySlopeFn(deg, { syncUi });
      else if (typeof window !== 'undefined' && window.setGroundSlopeVisualSmooth) window.setGroundSlopeVisualSmooth(deg, { syncUi });
      else if (st) st.groundSlopeDeg = deg;
    };
    if (durSec <= 0.05 || Math.abs(targetDeg - fromDeg) < 1e-4) { slopeRamp = null; applySlope(targetDeg, true); return; }
    slopeRamp = { fromDeg, toDeg: targetDeg, elapsed: 0, duration: durSec, applySlope };
  };

  /** Smooth 60 FPS Wind & Rain ramp updating live `state.wind`/`state.weather` directly. */
  const startWeatherRamp = ({ windMs, rainMmH, durSec = 3.0 } = {}) => {
    const st = getState?.();
    if (!st) return;
    if (!st.wind) st.wind = { baseSpeedMps: 3.5, speedMps: 3.5, enabled: true };
    if (!st.weather) st.weather = { rainBaseMmH: 0, rainMmH: 0, wetFactor: 0 };
    const fromWind = Number(st.wind.baseSpeedMps ?? st.wind.speedMps ?? 3.5);
    const fromRain = Number(st.weather.rainBaseMmH ?? st.weather.rainMmH ?? 0);
    const toWind = windMs !== undefined ? Number(windMs) : fromWind;
    const toRain = rainMmH !== undefined ? Number(rainMmH) : fromRain;
    if (durSec <= 0.05) {
      weatherRamp = null;
      st.wind.baseSpeedMps = toWind; st.wind.speedMps = toWind; st.wind.enabled = toWind > 0.01;
      st.weather.rainBaseMmH = toRain; st.weather.rainMmH = toRain;
      syncDomSliderQuiet('rng-wind-speed', toWind); syncDomSliderQuiet('rng-rain-mmh', toRain);
      return;
    }
    weatherRamp = { fromWind, toWind, fromRain, toRain, elapsed: 0, duration: durSec };
  };

  const step = (dt = 1 / 60) => {
    const safeDt = clamp(dt, 0.001, 0.05);
    const phy = getPhy?.(), st = getState?.();
    let hoistDelta = 0;

    if (hoistJob && phy?.hookPos && phy?.hookTarget) {
      hoistJob.elapsed = Math.min(hoistJob.duration, hoistJob.elapsed + safeDt);
      const u = hoistJob.elapsed / Math.max(0.1, hoistJob.duration);
      const prevY = Number(phy.hookTarget.y ?? phy.hookPos.y) || hoistJob.startY;
      const nextY = hoistJob.startY + (hoistJob.targetY - hoistJob.startY) * smoothstep(u);
      hoistDelta = nextY - prevY;
      // Drive ONLY hookTarget.y through the real physics winch (NEVER teleport hookPos or hoist.kin!)
      phy.hookTarget.y = nextY;
      phy.hoistSpeed = 0;
      phy.autoHoistActive = true;
      if (!phy.hoist?.kin) phy.hookPos.y = nextY;
      if (hoistJob.mode === 'trialLift' && st) st.poseLock = false;
      if (u >= 1) {
        if (hoistJob.mode === 'pretension') phy.autoHoistActive = false;
        hoistJob = null;
      }
    }

    if (slopeRamp) {
      slopeRamp.elapsed = Math.min(slopeRamp.duration, slopeRamp.elapsed + safeDt);
      const u = slopeRamp.elapsed / slopeRamp.duration;
      const done = u >= 1;
      slopeRamp.applySlope(done ? slopeRamp.toDeg : (slopeRamp.fromDeg + (slopeRamp.toDeg - slopeRamp.fromDeg) * smoothstep(u)), done);
      if (done) slopeRamp = null;
    }

    if (weatherRamp && st) {
      weatherRamp.elapsed = Math.min(weatherRamp.duration, weatherRamp.elapsed + safeDt);
      const u = weatherRamp.elapsed / weatherRamp.duration;
      const s = smoothstep(u);
      const w = weatherRamp.fromWind + (weatherRamp.toWind - weatherRamp.fromWind) * s;
      const r = weatherRamp.fromRain + (weatherRamp.toRain - weatherRamp.fromRain) * s;
      st.wind.baseSpeedMps = w; st.wind.speedMps = w; st.wind.enabled = w > 0.01;
      st.weather.rainBaseMmH = r; st.weather.rainMmH = r;
      if (u >= 1) {
        syncDomSliderQuiet('rng-wind-speed', Math.round(weatherRamp.toWind * 10) / 10);
        syncDomSliderQuiet('rng-rain-mmh', Math.round(weatherRamp.toRain));
        weatherRamp = null;
      }
    }

    if (atmoJob && stepAtmosphereTransition(atmoJob, safeDt)) {
      atmoJob = null;
    }

    return { hoistActive: Boolean(hoistJob), slopeActive: Boolean(slopeRamp), weatherActive: Boolean(weatherRamp), atmoActive: Boolean(atmoJob), hoistDelta };
  };

  return { startHoistSCurve, startSlopeRamp, startWeatherRamp, startAtmosphereTransition, step, cancelAll, isHoisting: () => Boolean(hoistJob) };
}
