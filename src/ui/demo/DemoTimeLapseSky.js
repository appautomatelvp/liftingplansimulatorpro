// @purpose: Nội suy liên tục Time-Lapse bầu trời & chuyển cảnh ánh sáng mượt 60 FPS (zero PMREM stall) cho Showreel Demo
import * as THREE from 'three';
import { GTA_ATMOSPHERE_BANDS, ensureWorkZoneLightingRig } from '../../graphics/GtaAtmosphericSky.js';
import { LIGHTING_PRESETS, getVietnamTimeInfo, resolveAtmosphereConfig } from '../../graphics/HorizonSkyDome.js';

function lerp(a, b, t) { return a + (b - a) * t; }

function lerpHex(c1, c2, t) {
  const r = Math.round(lerp((c1 >> 16) & 255, (c2 >> 16) & 255, t));
  const g = Math.round(lerp((c1 >> 8) & 255, (c2 >> 8) & 255, t));
  const b = Math.round(lerp(c1 & 255, c2 & 255, t));
  return (r << 16) | (g << 8) | b;
}

/**
 * Pure Time-Lapse atmosphere sampler for Act 1 (00:00–00:19).
 * 0–2.4s: Dark Studio / Night Floodlights.
 * 2.4–4.0s: Smooth cubic blend from Studio Night into Dawn (05:30).
 * 4–19s: Continuous smooth sweep Dawn (05:30) -> Morning (10:00) -> Golden Sunset (16:45) -> Dusk (19:00).
 */
export function sampleTimeLapseAtmosphere(tSec = 0) {
  const t = Math.max(0, Math.min(19.0, Number(tSec) || 0));
  const dawnB = GTA_ATMOSPHERE_BANDS.dawn;
  const nightSunPos = [22, 34, -18];
  const dawnAz = -2.35, dawnEl = 0.16, r = 46;
  const dawnSunPos = [Math.cos(dawnAz) * Math.cos(dawnEl) * r, Math.sin(dawnEl) * r, Math.sin(dawnAz) * Math.cos(dawnEl) * r];
  if (t < 4.0) {
    const b = GTA_ATMOSPHERE_BANDS.night;
    if (t <= 2.4) {
      return {
        phase: 'studio_night', hour: 22.0,
        fog: 0x1b2029, mid: 0x171c24, sky: 0x13171e, cloudLight: 0x2a3140, cloudShade: 0x171c24,
        glow: 0.0, haze: 0.22, cloudOpacity: 0.0, exposure: 1.14, workZoneLightIntensity: 1.65,
        sunColor: 0xfff8eb, sunIntensity: 2.45, sunPos: nightSunPos,
        fillColor: b.fill[0], fillIntensity: 0.72, ambColor: 0xdbe4f0, ambIntensity: 0.42
      };
    }
    const w = (t - 2.4) / 1.6;
    const s = w * w * (3 - 2 * w);
    return {
      phase: 'night_to_dawn', hour: lerp(4.0, 5.5, s),
      fog: lerpHex(0x1b2029, dawnB.fog, s), mid: lerpHex(0x171c24, dawnB.mid, s), sky: lerpHex(0x13171e, dawnB.sky, s),
      cloudLight: lerpHex(0x2a3140, dawnB.cloudLight, s), cloudShade: lerpHex(0x171c24, dawnB.cloudShade, s),
      glow: lerp(0.0, dawnB.glow, s), haze: lerp(0.22, dawnB.haze, s),
      cloudOpacity: lerp(0.0, dawnB.cloudOpacity, s), exposure: lerp(1.14, dawnB.exposure, s),
      workZoneLightIntensity: lerp(1.65, dawnB.workZoneLightIntensity, s),
      sunColor: lerpHex(0xfff8eb, dawnB.sun[0], s), sunIntensity: lerp(2.45, dawnB.sun[1], s),
      sunPos: [lerp(nightSunPos[0], dawnSunPos[0], s), lerp(nightSunPos[1], dawnSunPos[1], s), lerp(nightSunPos[2], dawnSunPos[2], s)],
      fillColor: lerpHex(b.fill[0], dawnB.fill[0], s), fillIntensity: lerp(0.72, dawnB.fill[1], s),
      ambColor: lerpHex(0xdbe4f0, dawnB.amb[0], s), ambIntensity: lerp(0.42, dawnB.amb[1], s)
    };
  }
  const u = (t - 4.0) / 15.0;
  const hour = 5.5 + u * (19.0 - 5.5);
  let fromB, toB, segU, phase;
  if (u < 0.34) {
    fromB = dawnB; toB = GTA_ATMOSPHERE_BANDS.morning; segU = u / 0.34; phase = 'dawn_to_morning';
  } else if (u < 0.74) {
    fromB = GTA_ATMOSPHERE_BANDS.morning; toB = GTA_ATMOSPHERE_BANDS.sunset; segU = (u - 0.34) / 0.40; phase = 'morning_to_sunset';
  } else {
    fromB = GTA_ATMOSPHERE_BANDS.sunset; toB = GTA_ATMOSPHERE_BANDS.dusk; segU = (u - 0.74) / 0.26; phase = 'sunset_to_dusk';
  }

  const az = lerp(-2.35, 0.68, u);
  const el = Math.max(0.14, Math.sin(u * Math.PI) * 0.92 + 0.16);
  const sunPos = [Math.cos(az) * Math.cos(el) * r, Math.sin(el) * r, Math.sin(az) * Math.cos(el) * r];

  return {
    phase, hour,
    fog: lerpHex(fromB.fog, toB.fog, segU), mid: lerpHex(fromB.mid, toB.mid, segU), sky: lerpHex(fromB.sky, toB.sky, segU),
    cloudLight: lerpHex(fromB.cloudLight, toB.cloudLight, segU), cloudShade: lerpHex(fromB.cloudShade, toB.cloudShade, segU),
    glow: lerp(fromB.glow, toB.glow, segU), haze: lerp(fromB.haze, toB.haze, segU),
    cloudOpacity: lerp(fromB.cloudOpacity, toB.cloudOpacity, segU),
    exposure: lerp(fromB.exposure, toB.exposure, segU),
    workZoneLightIntensity: lerp(fromB.workZoneLightIntensity, toB.workZoneLightIntensity, segU),
    sunColor: lerpHex(fromB.sun[0], toB.sun[0], segU), sunIntensity: lerp(fromB.sun[1], toB.sun[1], segU), sunPos,
    fillColor: lerpHex(fromB.fill[0], toB.fill[0], segU), fillIntensity: lerp(fromB.fill[1], toB.fill[1], segU),
    ambColor: lerpHex(fromB.amb[0], toB.amb[0], segU), ambIntensity: lerp(fromB.amb[1], toB.amb[1], segU)
  };
}

/** Applies interpolated Time-Lapse uniforms & sun arc directly to EnvironmentManager (60 FPS smooth, zero shadow stutter). */
export function applyTimeLapseAtmosphere(tSec, envMgr = null) {
  const s = sampleTimeLapseAtmosphere(tSec);
  const em = envMgr || (typeof window !== 'undefined' ? window.envManager : null);
  if (!em) return s;
  const staticNight = s.phase === 'studio_night';
  if (staticNight && em._demoNightLocked === true) return s;
  em._demoNightLocked = staticNight;
  em.sunLight?.color?.setHex(s.sunColor);
  if (em.sunLight) { em.sunLight.intensity = s.sunIntensity; em.sunLight.position?.set(...s.sunPos); }
  em.fillLight?.color?.setHex(s.fillColor);
  if (em.fillLight) em.fillLight.intensity = s.fillIntensity;
  em.ambientLight?.color?.setHex(s.ambColor);
  if (em.ambientLight) em.ambientLight.intensity = s.ambIntensity;
  if (em.renderer) {
    em.renderer.toneMappingExposure = s.exposure;
    if (em.renderer.shadowMap && !staticNight) em.renderer.shadowMap.needsUpdate = true;
  }
  if (em.scene) ensureWorkZoneLightingRig(THREE, em.scene, { workZoneLightIntensity: s.workZoneLightIntensity });
  em.applyMatchedHorizonFog?.(s.fog, 260, 1080);
  em.updateSkyDome?.({
    horizonColor: s.fog, midSkyColor: s.mid, skyColor: s.sky,
    cloudLightColor: s.cloudLight, cloudShadeColor: s.cloudShade,
    sunGlow: s.glow, horizonHaze: s.haze, cloudOpacity: s.cloudOpacity, visible: true
  });
  return s;
}

function captureCurrentAtmosphere(em) {
  const u = em?.skyDome?.material?.uniforms;
  const sunP = em?.sunLight?.position;
  return {
    sunColor: em?.sunLight?.color?.getHex?.() ?? 0xfffdf5,
    sunIntensity: Number(em?.sunLight?.intensity) || 2.35,
    sunPos: sunP ? [sunP.x, sunP.y, sunP.z] : [22, 34, -18],
    fillColor: em?.fillLight?.color?.getHex?.() ?? 0x9ec5f0,
    fillIntensity: Number(em?.fillLight?.intensity) || 0.65,
    ambColor: em?.ambientLight?.color?.getHex?.() ?? 0xdbe4f0,
    ambIntensity: Number(em?.ambientLight?.intensity) || 0.45,
    exposure: Number(em?.renderer?.toneMappingExposure) || 1.12,
    fog: em?._baseFogColor?.getHex?.() ?? 0x181b21,
    near: Number(em?._baseFogNear) || 74,
    far: Number(em?._baseFogFar) || 220,
    mid: u?.uMidSkyColor?.value?.getHex?.() ?? 0x171c24,
    sky: u?.uSkyColor?.value?.getHex?.() ?? 0x13171e,
    cloudLight: u?.uCloudLightColor?.value?.getHex?.() ?? 0x2a3140,
    cloudShade: u?.uCloudShadeColor?.value?.getHex?.() ?? 0x171c24,
    glow: Number(u?.uSunGlow?.value) || 0.1,
    haze: Number(u?.uHorizonHaze?.value) || 0.25,
    cloudOpacity: Number(u?.uCloudOpacity?.value) || 0.4
  };
}

function resolveTargetAtmosphere(presetKey, skyTime) {
  const isoMap = { '09:00': '2026-06-15T02:00:00Z', '17:00': '2026-06-15T10:00:00Z', '22:00': '2026-06-15T15:00:00Z' };
  const key = skyTime ? 'industrial_daylight' : (presetKey || 'dark_studio');
  const preset = LIGHTING_PRESETS[key] || LIGHTING_PRESETS.dark_studio;
  const tInfo = getVietnamTimeInfo(skyTime ? new Date(isoMap[skyTime] || isoMap['09:00']) : new Date());
  const cfg = resolveAtmosphereConfig(preset, tInfo);
  return {
    presetKey: preset.id,
    sunColor: cfg.sun?.[0] ?? preset.sunColor,
    sunIntensity: cfg.sun?.[1] ?? preset.sunIntensity,
    sunPos: cfg.sun?.[2] ?? preset.sunPosition,
    fillColor: cfg.fill?.[0] ?? preset.fillColor,
    fillIntensity: cfg.fill?.[1] ?? preset.fillIntensity,
    ambColor: cfg.amb?.[0] ?? 0xdbe4f0,
    ambIntensity: cfg.amb?.[1] ?? 0.45,
    exposure: cfg.exposure ?? preset.exposure ?? 1.12,
    fog: cfg.fog ?? preset.horizonColor,
    near: cfg.near ?? 74,
    far: cfg.far ?? 220,
    mid: cfg.mid ?? preset.skyColor,
    sky: cfg.sky ?? preset.skyColor,
    cloudLight: cfg.cloudLight ?? 0xffffff,
    cloudShade: cfg.cloudShade ?? 0x94a3b8,
    glow: cfg.glow ?? 0.2,
    haze: cfg.haze ?? 0.3,
    cloudOpacity: cfg.cloudOpacity ?? 0.5
  };
}

/** Smoothly cross-fades lighting, sky dome & fog over durSec with zero PMREM frame stall. */
export function createAtmosphereTransition({ presetKey = null, skyTime = null, durSec = 0.75 } = {}, envMgr = null) {
  const em = envMgr || (typeof window !== 'undefined' ? window.envManager : null);
  if (!em) return null;
  em._demoNightLocked = false;
  const from = captureCurrentAtmosphere(em);
  const to = resolveTargetAtmosphere(presetKey, skyTime);
  const sel = typeof document !== 'undefined' ? document.getElementById('sel-gfx-preset') : null;
  if (sel && sel.value !== to.presetKey) sel.value = to.presetKey;
  if (em.currentPresetId !== to.presetKey) {
    // Zero-stall Demo cut: NEVER rebuild synchronous PMREM cubemaps mid-Demo (saves ~11s/act on CPU/iGPU); reuse cached envMap if present.
    em.currentPresetId = to.presetKey;
    const cachedEnv = em._proceduralEnvCache?.get?.(`${to.presetKey}_${getVietnamTimeInfo().band}`);
    if (cachedEnv && em.scene) em.scene.environment = cachedEnv;
    if (typeof window !== 'undefined') window._studioTheme?.syncFromPreset?.(to.presetKey);
    applyBlend(em, from, to, 0);
  }
  return { em, from, to, elapsed: 0, duration: Math.max(0.05, Number(durSec) || 0.75) };
}

function applyBlend(em, a, b, s) {
  em.sunLight?.color?.setHex(lerpHex(a.sunColor, b.sunColor, s));
  if (em.sunLight) {
    em.sunLight.intensity = lerp(a.sunIntensity, b.sunIntensity, s);
    em.sunLight.position?.set(lerp(a.sunPos[0], b.sunPos[0], s), lerp(a.sunPos[1], b.sunPos[1], s), lerp(a.sunPos[2], b.sunPos[2], s));
  }
  em.fillLight?.color?.setHex(lerpHex(a.fillColor, b.fillColor, s));
  if (em.fillLight) em.fillLight.intensity = lerp(a.fillIntensity, b.fillIntensity, s);
  em.ambientLight?.color?.setHex(lerpHex(a.ambColor, b.ambColor, s));
  if (em.ambientLight) em.ambientLight.intensity = lerp(a.ambIntensity, b.ambIntensity, s);
  if (em.renderer) em.renderer.toneMappingExposure = lerp(a.exposure, b.exposure, s);
  const fogHex = lerpHex(a.fog, b.fog, s);
  em.applyMatchedHorizonFog?.(fogHex, lerp(a.near, b.near, s), lerp(a.far, b.far, s));
  em.updateSkyDome?.({
    horizonColor: fogHex,
    midSkyColor: lerpHex(a.mid, b.mid, s),
    skyColor: lerpHex(a.sky, b.sky, s),
    cloudLightColor: lerpHex(a.cloudLight, b.cloudLight, s),
    cloudShadeColor: lerpHex(a.cloudShade, b.cloudShade, s),
    sunGlow: lerp(a.glow, b.glow, s),
    horizonHaze: lerp(a.haze, b.haze, s),
    cloudOpacity: lerp(a.cloudOpacity, b.cloudOpacity, s),
    visible: true
  });
}

export function stepAtmosphereTransition(job, dt = 1 / 60) {
  if (!job?.em) return true;
  job.elapsed = Math.min(job.duration, job.elapsed + Math.max(0.001, Math.min(0.05, dt)));
  const u = job.elapsed / job.duration;
  const s = u * u * (3 - 2 * u);
  applyBlend(job.em, job.from, job.to, s);
  if (u >= 1 && job.em.renderer?.shadowMap) job.em.renderer.shadowMap.needsUpdate = true;
  return u >= 1;
}

/** Ensures single active environment map is ready synchronously before frame 1 (0 mid-Act-1 PMREM rAF stalls). */
export function prewarmDemoEnvironments(envMgr = null) {
  const em = envMgr || (typeof window !== 'undefined' ? window.envManager : null);
  if (!em || em._demoPrewarmed) return;
  em._demoPrewarmed = true;
  if (em.scene && !em.scene.environment && !em.currentHDREnvMap) {
    const p = LIGHTING_PRESETS[em.currentPresetId || 'industrial_daylight'] || LIGHTING_PRESETS.industrial_daylight;
    if (p && typeof em.generateProceduralSkyHDR === 'function') em.generateProceduralSkyHDR(p);
  }
}
