// @purpose: Nội suy liên tục Time-Lapse bầu trời & chuyển cảnh ánh sáng mượt 60 FPS (zero PMREM stall) cho Showreel Demo
import { GTA_ATMOSPHERE_BANDS } from '../../graphics/GtaAtmosphericSky.js';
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
 * 0–4s: Dark Studio / Night Floodlights.
 * 4–19s: Continuous smooth sweep Dawn (05:30) -> Morning (10:00) -> Golden Sunset (16:45) -> Dusk (19:00).
 */
export function sampleTimeLapseAtmosphere(tSec = 0) {
  const t = Math.max(0, Math.min(19.0, Number(tSec) || 0));
  if (t < 4.0) {
    const b = GTA_ATMOSPHERE_BANDS.night;
    return {
      phase: 'studio_night', hour: 22.0,
      fog: 0x1b2029, mid: 0x171c24, sky: 0x13171e, cloudLight: 0x2a3140, cloudShade: 0x171c24,
      glow: 0.0, haze: 0.22, cloudOpacity: 0.0, exposure: 1.14, workZoneLightIntensity: 1.65,
      sunColor: 0xfff8eb, sunIntensity: 2.45, sunPos: [22, 34, -18],
      fillColor: b.fill[0], fillIntensity: 0.72, ambColor: 0xdbe4f0, ambIntensity: 0.42
    };
  }
  const u = (t - 4.0) / 15.0;
  const hour = 5.5 + u * (19.0 - 5.5);
  let fromB, toB, segU, phase;
  if (u < 0.34) {
    fromB = GTA_ATMOSPHERE_BANDS.dawn; toB = GTA_ATMOSPHERE_BANDS.morning; segU = u / 0.34; phase = 'dawn_to_morning';
  } else if (u < 0.74) {
    fromB = GTA_ATMOSPHERE_BANDS.morning; toB = GTA_ATMOSPHERE_BANDS.sunset; segU = (u - 0.34) / 0.40; phase = 'morning_to_sunset';
  } else {
    fromB = GTA_ATMOSPHERE_BANDS.sunset; toB = GTA_ATMOSPHERE_BANDS.dusk; segU = (u - 0.74) / 0.26; phase = 'sunset_to_dusk';
  }

  const az = lerp(-2.35, 0.68, u);
  const el = Math.max(0.14, Math.sin(u * Math.PI) * 0.92 + 0.16);
  const r = 46;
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

/** Applies interpolated Time-Lapse uniforms & sun arc directly to EnvironmentManager (<0.1ms, zero shadow stutter). */
export function applyTimeLapseAtmosphere(tSec, envMgr = null) {
  const s = sampleTimeLapseAtmosphere(tSec);
  const em = envMgr || (typeof window !== 'undefined' ? window.envManager : null);
  if (!em) return s;
  em.sunLight?.color?.setHex(s.sunColor);
  if (em.sunLight) { em.sunLight.intensity = s.sunIntensity; em.sunLight.position?.set(...s.sunPos); }
  em.fillLight?.color?.setHex(s.fillColor);
  if (em.fillLight) em.fillLight.intensity = s.fillIntensity;
  em.ambientLight?.color?.setHex(s.ambColor);
  if (em.ambientLight) em.ambientLight.intensity = s.ambIntensity;
  if (em.renderer) em.renderer.toneMappingExposure = s.exposure;
  em.applyMatchedHorizonFog?.(s.fog, 72, 218);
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

/** Staggers PMREM pre-warming across animation frames; skips software WebGL & duplicate passes to prevent CPU stalls. */
export function prewarmDemoEnvironments(envMgr = null) {
  const em = envMgr || (typeof window !== 'undefined' ? window.envManager : null);
  if (!em || em._demoPrewarmed || typeof requestAnimationFrame === 'undefined') return;
  em._demoPrewarmed = true;
  try {
    const gl = em.renderer?.getContext?.();
    const dbg = gl?.getExtension?.('WEBGL_debug_renderer_info');
    const ren = String((dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : gl?.getParameter?.(gl.RENDERER)) || '');
    if (/swiftshader|llvmpipe|software|basic render/i.test(ren)) return;
  } catch (_) {}
  const presets = ['dark_studio', 'print_plan', 'industrial_daylight', 'sunset', 'night'];
  let idx = 0;
  const origEnv = em.scene?.environment;
  const warmNext = () => {
    if (idx >= presets.length) {
      if (origEnv && em.scene) em.scene.environment = origEnv;
      return;
    }
    const p = LIGHTING_PRESETS[presets[idx++]];
    if (p && !em.currentHDREnvMap) {
      const { band } = getVietnamTimeInfo();
      const key = `${p.id}_${band}`;
      if (!em._proceduralEnvCache?.has(key)) {
        const prevBg = em.scene?.background;
        const prevFog = em._baseFogColor?.clone?.();
        em.generateProceduralSkyHDR(p);
        if (origEnv && em.scene) em.scene.environment = origEnv;
        if (prevBg && em.scene) em.scene.background = prevBg;
        if (prevFog) em._baseFogColor.copy(prevFog);
      }
    }
    requestAnimationFrame(warmNext);
  };
  requestAnimationFrame(warmNext);
}
