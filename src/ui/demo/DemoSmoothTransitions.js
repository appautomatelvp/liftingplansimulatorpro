// @purpose: Bộ điều khiển nâng hạ S-Curve, quỹ đạo Parabol 5 pha (lệch → nhớm → micro-jog → ngồi khít), Chụp/Nhả STS & nội suy mượt gió/mưa/ánh sáng 60 FPS
import { createAtmosphereTransition, stepAtmosphereTransition } from './DemoTimeLapseSky.js';
import { createDemoStsAndParabolicRunner } from './DemoStsAndParabolicRunner.js';
import { resolveLiftDatumMode, solveLiftDatumFromCargoBottom } from '../../core/UnifiedLiftDatumSolver.js';
import { clampDemoHookCeilingY, computeSafeDemoLiftEnvelope } from '../../core/demo/FlexibleDemoMotionGuard.js';
import { createSmoothDemoCogRamp } from './choreography/FlexibleRigDemoStabilizer.js';

const smoothstep = (u) => { const c = Math.max(0, Math.min(1, u)); return c * c * (3 - 2 * c); };
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

function syncDomSliderQuiet(id, val, textId, textVal) {
  if (typeof document === 'undefined') return;
  const el = document.getElementById(id); if (el) el.value = String(val);
  if (textId && textVal !== undefined) { const lbl = document.getElementById(textId); if (lbl) lbl.textContent = String(textVal); }
}

/** Computes exact geometric taut hook elevation (`tautHookY`) for ANY live rig topology. */
export function computeAdaptiveTautHookY({ state, phy } = {}) {
  const H = Number(state?.H) || 2.6, L = Number(state?.L) || 6.0, W = Number(state?.W) || 2.4;
  const beamType = state?.beamType || 'none';
  const cargoY = Number(phy?.cargoPos?.y) || (H * 0.5);
  const datumMode = resolveLiftDatumMode(state);
  if (datumMode === 'sts_direct' || datumMode === 'sts_ohf') {
    return solveLiftDatumFromCargoBottom({
      mode: datumMode, baseSupportY: Math.max(0, cargoY - H * 0.5), targetLiftY: 0, cargoH: H
    }).hookY;
  }

  let lugY = cargoY + H * 0.5, spanX = L * 0.78, spanZ = W * 0.78;
  const lugs = Array.isArray(state?.lugs) ? state.lugs : [];
  if (lugs.length > 0) {
    let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity, sumY = 0;
    for (let i = 0; i < lugs.length; i++) {
      const lp = lugs[i], lx = Number(lp?.x) || 0, ly = Number(lp?.y) || (H * 0.5), lz = Number(lp?.z) || 0;
      minX = Math.min(minX, lx); maxX = Math.max(maxX, lx); minZ = Math.min(minZ, lz); maxZ = Math.max(maxZ, lz);
      sumY += cargoY + ly;
    }
    lugY = sumY / lugs.length;
    if (maxX > minX) spanX = maxX - minX;
    if (maxZ > minZ) spanZ = maxZ - minZ;
  }

  let horizU = Math.max(0.35, spanX * 0.5);
  if (beamType === 'none' || beamType === 'basket' || beamType === 'frame' || beamType === 'container_spreader') {
    horizU = Math.max(0.35, Math.hypot(spanX * 0.5, spanZ * 0.5));
  }
  const cables = Array.isArray(phy?.cables) ? phy.cables : [];
  const legCables = cables.filter((c) => c && !c.broken && c.role === 'leg');
  const upperCables = cables.filter((c) => c && !c.broken && c.role === 'upper');
  const hangerCables = cables.filter((c) => c && !c.broken && c.role === 'hanger');
  let lowerDrop = legCables.length ? 0 : 1.6;
  for (let i = 0; i < legCables.length; i++) {
    const len = Number(legCables[i].L0) || 2.0;
    const hL = beamType === 'none' ? horizU : (beamType === 'spreader' ? Math.min(len * 0.85, Math.max(0, spanZ * 0.5 - 0.16)) : Math.min(len * 0.65, Math.max(0, spanZ * 0.15)));
    lowerDrop = Math.max(lowerDrop, Math.sqrt(Math.max(0.04, len * len - hL * hL)));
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

    const sepMap = { spreader: 0.44, lifting_beam: 0.48, frame: 0.36, basket: 0.28, container_spreader: 0.50, inline4: 1.85, inline8: 2.35, spatial8: 2.35 };
    if (beamType === 'cascaded' || beamType === 'modular_truss') {
      const hMax = hangerCables.length ? Math.max(...hangerCables.map((c) => Number(c.L0) || 1.0)) : 1.0;
      beamSep = 0.44 + hMax;
    } else beamSep = sepMap[beamType] ?? 0.44;
  }

  const tautMasterY = beamType === 'none' ? (lugY + 0.12 + lowerDrop) : (lugY + 0.12 + lowerDrop + beamSep + upperDrop);
  return tautMasterY + 0.56;
}

export function createDemoSmoothTransitions({ getState, getPhy, getWin } = {}) {
  let hoistJob = null, lateralJob = null, weatherRamp = null, atmoJob = null;
  const cogRamp = createSmoothDemoCogRamp({ getState });
  const parabolicRunner = createDemoStsAndParabolicRunner({ getState, getPhy, getWin, computeTautHookY: computeAdaptiveTautHookY });
  const cancelAll = () => { hoistJob = null; lateralJob = null; weatherRamp = null; atmoJob = null; cogRamp.cancel(); parabolicRunner.cancelAll(); const p = getPhy?.(); if (p) { p.autoHoistActive = false; p.hoistSpeed = 0; } };
  const startAtmosphereTransition = (opts) => { atmoJob = createAtmosphereTransition(opts); return Boolean(atmoJob); };

  const startHoistSCurve = (mode = 'trialLift', { durationSec } = {}) => {
    const st = getState?.(), phy = getPhy?.();
    if (!phy?.hookPos || !phy?.hookTarget) return false;
    const startY = Number(phy.hookPos.y) || 8.0;
    const tautHookY = computeAdaptiveTautHookY({ state: st, phy });
    const liftOffset = clamp((Number(st?.H) || 2.6) * 0.85, 2.2, 4.2);

    let targetY, duration;
    if (mode === 'pretension') {
      const safeCapY = clampDemoHookCeilingY(tautHookY - 0.04);
      if (startY > safeCapY + 0.04 && typeof window !== 'undefined' && typeof window.relieveCableOverstretch === 'function') {
        window.relieveCableOverstretch({ rising: false, margin: 0.015 });
      }
      targetY = clampDemoHookCeilingY(Math.max(startY, Math.min(safeCapY, Math.max(startY + 0.12, tautHookY - 0.14))));
      duration = Number(durationSec) > 0.2 ? Number(durationSec) : 3.0;
      phy._setDownActive = false; phy._trialLiftActive = false;
      phy._autoTargetClearanceM = 0; phy.autoHoistActive = true; phy.hoistSpeed = 0;
    } else {
      const curClr = Math.max(0, Number(phy.groundClearance) || 0);
      const env = computeSafeDemoLiftEnvelope({ tautHookY: Math.max(startY, tautHookY), desiredLiftClearM: Math.max(0.6, liftOffset - curClr) });
      targetY = env.targetHookY;
      duration = Number(durationSec) > 0.2 ? Number(durationSec) : 5.5;
      if (st) { st.poseLock = false; st.holdCableLength = false; st.heldCableL0 = null; }
      if (typeof window !== 'undefined' && typeof window.relieveCableOverstretch === 'function') window.relieveCableOverstretch({ rising: true, margin: 0.025 });
      phy._setDownActive = false; phy._nhomFreezeSpreader = false;
      phy._trialLiftActive = false; phy._autoTargetClearanceM = env.effectiveLiftClearM;
      phy.autoHoistActive = true; phy.hoistSpeed = 0; phy._stsPinsSnug = true;
    }
    hoistJob = { mode, startY, targetY, tautHookY, elapsed: 0, duration };
    return true;
  };

  const startLateralTransfer = ({ targetX = 0, targetZ = 0, durSec = 6.0 } = {}) => {
    const phy = getPhy?.();
    if (!phy?.hookTarget || !phy?.hookPos) return false;
    lateralJob = {
      startX: Number(phy.hookTarget.x ?? phy.hookPos.x) || 0, startZ: Number(phy.hookTarget.z ?? phy.hookPos.z) || 0,
      targetX: Number(targetX) || 0, targetZ: Number(targetZ) || 0, elapsed: 0, duration: Math.max(0.5, Number(durSec) || 6.0)
    };
    return true;
  };

  /** Smooth S-Curve precision set-down lowering container flush onto targetSupportY (<= 10mm) on Rig B / Rig A / concrete pad. */
  const startPrecisionSetDown = ({ targetSupportY = 0, durSec = 5.5 } = {}) => {
    const st = getState?.(), phy = getPhy?.();
    if (!phy?.hookTarget || !phy?.hookPos) return false;
    const H = Number(st?.H) || 2.591;
    const effH = Math.max(H, (st?.oogHasCargo !== false && Number(st?.oogCargoH) > 0) ? (0.78 + Number(st.oogCargoH)) : H);
    const startHookY = Number(phy.hookTarget.y ?? phy.hookPos.y) || 8.0;
    const startCargoBottomY = phy.cargoPos ? (Number(phy.cargoPos.y) - H * 0.5) : Math.max(targetSupportY + 2.0, startHookY - effH - 3.0);
    const dropM = Math.max(0, startCargoBottomY - targetSupportY);
    const targetHookY = Math.max(targetSupportY + effH + 0.55, startHookY - dropM);
    phy._setDownActive = true; phy.autoHoistActive = true; phy.hoistSpeed = 0;
    hoistJob = {
      mode: 'setDown', startY: startHookY, targetY: targetHookY,
      startCargoY: phy.cargoPos ? Number(phy.cargoPos.y) : (targetSupportY + H * 0.5 + dropM),
      targetCargoY: targetSupportY + H * 0.5, targetSupportY, elapsed: 0, duration: Math.max(0.6, Number(durSec) || 5.5)
    };
    return true;
  };

  const startWeatherRamp = ({ windMs, rainMmH, durSec = 3.0 } = {}) => {
    const st = getState?.(); if (!st) return;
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

    const livePhysicsActive = Boolean(phy?.hoist?.kin || getWin?.()?.SafeLiftUnifiedPhysics?.isControlling?.());
    if (phy?._demoPendingSmoothCogZero) { phy._demoPendingSmoothCogZero = false; cogRamp.start(0); }
    cogRamp.step(safeDt);

    if (hoistJob && phy?.hookPos && phy?.hookTarget) {
      hoistJob.elapsed = Math.min(hoistJob.duration, hoistJob.elapsed + safeDt);
      const u = hoistJob.elapsed / Math.max(0.1, hoistJob.duration);
      const prevY = Number(phy.hookTarget.y ?? phy.hookPos.y) || hoistJob.startY;
      const nextY = clampDemoHookCeilingY(hoistJob.startY + (hoistJob.targetY - hoistJob.startY) * smoothstep(u));
      hoistDelta = nextY - prevY;
      phy.hookTarget.y = nextY; phy.hoistSpeed = 0; phy.autoHoistActive = true;
      if (!livePhysicsActive) {
        phy.hookPos.y = nextY;
        if (hoistJob.mode === 'setDown' && phy.cargoPos) {
          phy.cargoPos.y = hoistJob.startCargoY + (hoistJob.targetCargoY - hoistJob.startCargoY) * smoothstep(u);
          phy.groundClearance = Math.max(0, (phy.cargoPos.y - (Number(st?.H) || 2.591) * 0.5) - (hoistJob.targetSupportY || 0));
        }
      }
      if (hoistJob.mode === 'trialLift' && st) st.poseLock = false;
      if (u >= 1) {
        if (hoistJob.mode === 'pretension' || hoistJob.mode === 'setDown') phy.autoHoistActive = false;
        hoistJob = null;
      }
    }

    if (lateralJob && phy?.hookTarget && phy?.hookPos) {
      lateralJob.elapsed = Math.min(lateralJob.duration, lateralJob.elapsed + safeDt);
      const s = smoothstep(lateralJob.elapsed / lateralJob.duration);
      const nx = lateralJob.startX + (lateralJob.targetX - lateralJob.startX) * s;
      const nz = lateralJob.startZ + (lateralJob.targetZ - lateralJob.startZ) * s;
      phy.hookTarget.x = nx; phy.hookTarget.z = nz;
      if (!livePhysicsActive) {
        phy.hookPos.x = nx; phy.hookPos.z = nz;
        if (phy.cargoPos) { phy.cargoPos.x = nx; phy.cargoPos.z = nz; }
      }
      if (lateralJob.elapsed >= lateralJob.duration) lateralJob = null;
    }

    if (weatherRamp && st) {
      weatherRamp.elapsed = Math.min(weatherRamp.duration, weatherRamp.elapsed + safeDt);
      const u = weatherRamp.elapsed / weatherRamp.duration, s = smoothstep(u);
      const w = weatherRamp.fromWind + (weatherRamp.toWind - weatherRamp.fromWind) * s;
      const r = weatherRamp.fromRain + (weatherRamp.toRain - weatherRamp.fromRain) * s;
      st.wind.baseSpeedMps = w; st.wind.speedMps = w; st.wind.enabled = w > 0.01;
      st.weather.rainBaseMmH = r; st.weather.rainMmH = r;
      if (u >= 1) { syncDomSliderQuiet('rng-wind-speed', Math.round(weatherRamp.toWind * 10) / 10); syncDomSliderQuiet('rng-rain-mmh', Math.round(weatherRamp.toRain)); weatherRamp = null; }
    }

    const parStatus = parabolicRunner.step(safeDt);
    if (atmoJob && stepAtmosphereTransition(atmoJob, safeDt)) atmoJob = null;
    return {
      hoistActive: Boolean(hoistJob) || parStatus.active,
      lateralActive: Boolean(lateralJob) || parStatus.active,
      parabolicActive: parStatus.active,
      motionPhase: parStatus.phase,
      camPresetOverride: parStatus.camPresetOverride,
      weatherActive: Boolean(weatherRamp), atmoActive: Boolean(atmoJob), hoistDelta
    };
  };

  return {
    startHoistSCurve, startLateralTransfer, startPrecisionSetDown, startSmoothCogRamp: (cogX) => cogRamp.start(cogX),
    startParabolicTransferCycle: (opts) => { hoistJob = null; lateralJob = null; return parabolicRunner.startParabolicTransferCycle(opts); },
    startStsSpreaderDock: (opts) => { hoistJob = null; lateralJob = null; return parabolicRunner.startStsSpreaderDock(opts); },
    startStsSpreaderRelease: (opts) => { hoistJob = null; lateralJob = null; return parabolicRunner.startStsSpreaderRelease(opts); },
    startStsSmoothRecovery: (opts) => { hoistJob = null; lateralJob = null; return parabolicRunner.startStsSmoothRecovery(opts); },
    startChassisLanding: (opts) => { hoistJob = null; lateralJob = null; return parabolicRunner.startChassisLanding(opts); },
    syncStsForEccentricCogTilt: (opts) => { hoistJob = null; lateralJob = null; return parabolicRunner.syncStsForEccentricCogTilt(opts); },
    getCameraPresetOverride: () => parabolicRunner.getCameraPresetOverride(),
    getMotionPhase: () => parabolicRunner.getActivePhase(),
    startWeatherRamp, startAtmosphereTransition, step, cancelAll,
    isHoisting: () => Boolean(hoistJob) || parabolicRunner.isActive()
  };
}
