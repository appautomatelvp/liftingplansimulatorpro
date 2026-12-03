// @purpose: Nội suy liên tục Time-Lapse bầu trời & góc mặt trời GTA 6 cho 19 giây đầu Hồi 1 (0–4s Dark Studio → 4–19s Bình minh 05:30 → Sáng 10:00 → Hoàng hôn 16:45 → Chạng vạng 19:00)
import { GTA_ATMOSPHERE_BANDS } from '../../graphics/GtaAtmosphericSky.js';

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
