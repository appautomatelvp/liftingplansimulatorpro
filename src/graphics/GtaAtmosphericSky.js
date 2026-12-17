// @purpose: Hệ thống Khí quyển tán xạ Rayleigh/Mie chuẩn AAA/GTA 6 theo Giờ Việt Nam thực tế (0..80m trong vắt, sương chân trời >= 86m, hết mù cam đục) kèm cụm Đèn Pha Cao Áp Bãi Cảng + Rim Light 3 điểm
import { sanitizeCrystalClearPortAtmosphere } from './PortQuayPbrGroundBuilder.js';

export const GTA_ATMOSPHERE_BANDS = Object.freeze({
  dawn: Object.freeze({
    fog: 0xd9c2ad, mid: 0x6289bf, sky: 0x1b4278, glow: 0.44, haze: 0.15, near: 240, far: 1020,
    cloudLight: 0xffe4cc, cloudShade: 0x6b7fa8, cloudOpacity: 0.70,
    sun: [0xffd8b0, 2.35, [-30, 18, 22]], fill: [0x6eb0f5, 0.72], amb: [0xf2f4f8, 0.52],
    exposure: 1.15, workZoneLightIntensity: 0.65
  }),
  morning: Object.freeze({
    fog: 0xc9e1f3, mid: 0x4b93d8, sky: 0x0d54a4, glow: 0.34, haze: 0.14, near: 240, far: 1020,
    cloudLight: 0xffffff, cloudShade: 0x9ac2e6, cloudOpacity: 0.68,
    sun: [0xfff3d6, 2.65, [28, 32, -18]], fill: [0x8ec5f8, 0.70], amb: [0xf7fbff, 0.48],
    exposure: 1.14, workZoneLightIntensity: 0.35
  }),
  day: Object.freeze({
    fog: 0xcbe4f5, mid: 0x4188d4, sky: 0x0b4c94, glow: 0.30, haze: 0.13, near: 240, far: 1020,
    cloudLight: 0xffffff, cloudShade: 0x99c0e4, cloudOpacity: 0.68,
    sun: [0xfffdf5, 2.75, [18, 42, -14]], fill: [0x90c6f8, 0.66], amb: [0xfcfdff, 0.46],
    exposure: 1.12, workZoneLightIntensity: 0.25
  }),
  // 15:00-18:30 VN Golden Hour: deep cobalt zenith -> marine mid -> subtle coastal champagne horizon (clean contrast)
  sunset: Object.freeze({
    fog: 0xd8c6b4, mid: 0x5c82b5, sky: 0x28568f, glow: 0.42, haze: 0.15, near: 240, far: 1020,
    cloudLight: 0xffe2c4, cloudShade: 0x4b5c82, cloudOpacity: 0.74,
    sun: [0xffe6c0, 2.65, [36, 17, 24]], fill: [0x82b3e3, 0.72], amb: [0xf2f5fa, 0.50],
    exposure: 1.12, workZoneLightIntensity: 0.55
  }),
  dusk: Object.freeze({
    fog: 0x3b4d70, mid: 0x243b61, sky: 0x102040, glow: 0.24, haze: 0.16, near: 240, far: 1020,
    cloudLight: 0x7c6f94, cloudShade: 0x22304d, cloudOpacity: 0.42,
    sun: [0xd9b89c, 1.50, [30, 14, 22]], fill: [0x60a5fa, 0.74], amb: [0x334866, 0.52],
    exposure: 1.18, workZoneLightIntensity: 1.45
  }),
  // Maritime deep-navy night sky (not pitch black) + automatic high-mast Port Floodlight Rig (>= 1.85)
  night: Object.freeze({
    fog: 0x1b2d4d, mid: 0x14233f, sky: 0x0b162c, glow: 0.10, haze: 0.16, near: 240, far: 1020,
    cloudLight: 0x3b5378, cloudShade: 0x121f38, cloudOpacity: 0.30,
    sun: [0xdbe8fa, 1.85, [-20, 38, 22]], fill: [0x60a5fa, 0.85], amb: [0x2c3f5e, 0.58],
    exposure: 1.24, workZoneLightIntensity: 1.85
  }),
  overcast: Object.freeze({
    fog: 0xcbdde9, mid: 0x7aa4cf, sky: 0x2f639b, glow: 0.22, haze: 0.20, near: 240, far: 1020,
    cloudLight: 0xf8fbff, cloudShade: 0x9abde0, cloudOpacity: 0.68,
    sun: [0xfffbeb, 2.55, [24, 46, 28]], fill: [0x93c5fd, 0.82], amb: [0xffffff, 0.64],
    exposure: 1.12, workZoneLightIntensity: 0.30
  })
});

export function classifyVietnamGtaBand(t = 12) {
  if (t >= 5.5 && t < 6.0) return 'dawn';
  if (t >= 6.0 && t < 10.0) return 'morning';
  if (t >= 10.0 && t < 15.0) return 'day';
  if (t >= 15.0 && t < 18.5) return 'golden';
  if (t >= 18.5 && t < 19.5) return 'dusk';
  return 'night';
}

export function resolveGtaVietnamAtmosphere(preset, { band, t = 12 } = {}) {
  const id = preset?.id || 'liebherr_studio';
  if (id === 'dark_studio') {
    return sanitizeCrystalClearPortAtmosphere({
      fog: 0x1b2029, mid: 0x171c24, sky: 0x13171e, glow: 0.0, haze: 0.22, near: 240, far: 1020,
      cloudLight: 0x2a3140, cloudShade: 0x171c24, cloudOpacity: 0.0,
      sun: [0xfff8eb, 2.45, [22, 34, -18]], fill: [0xa6cdf5, 0.72], amb: [0xdbe4f0, 0.42],
      exposure: 1.14, workZoneLightIntensity: 1.65
    }, id);
  }
  if (id === 'print_plan') {
    return {
      fog: 0xeef2f6, mid: 0xebf0f5, sky: 0xe5ebf2, glow: 0.0, haze: 0.36, near: 240, far: 1020,
      cloudLight: 0xffffff, cloudShade: 0xdbe3ec, cloudOpacity: 0.0,
      sun: [0xffffff, 2.05, [22, 36, -16]], fill: [0xcbd5e1, 0.46], amb: [0xffffff, 0.42],
      exposure: 1.05, workZoneLightIntensity: 0.25
    };
  }
  const effectiveBand = band || classifyVietnamGtaBand(t);
  const key = (id === 'night' || id === 'sunset' || id === 'overcast')
    ? id
    : (effectiveBand === 'golden' ? 'sunset' : (GTA_ATMOSPHERE_BANDS[effectiveBand] ? effectiveBand : 'day'));
  const cfg = sanitizeCrystalClearPortAtmosphere(GTA_ATMOSPHERE_BANDS[key], id);
  if (key !== 'day' && key !== 'morning') return cfg;
  const sunPos = t < 10.0 ? [28, 30, -18] : (t <= 14.0 ? [18, 42, -14] : [26, 32, -20]);
  return { ...cfg, sun: [cfg.sun[0], cfg.sun[1], sunPos] };
}

/**
 * Installs or updates the dedicated zero-shadow-cost 3-point Port Floodlight & Rim Rig over the lifting work-zone
 * so STS spreader, Headblock, cables, shackles & cargo stay crystal-clear in Night & Dark Studio modes.
 */
export function ensureWorkZoneLightingRig(THREE, scene, { workZoneLightIntensity = 0.35 } = {}) {
  if (!THREE || !scene) return { rig: null, workZoneLightIntensity: 0 };
  const intensity = Math.max(0, Number(workZoneLightIntensity) || 0);

  let rig = scene.userData?._workZoneRig || scene.getObjectByName?.('PortWorkZoneLightingRig') || null;
  if (!rig) {
    rig = new THREE.Group();
    rig.name = 'PortWorkZoneLightingRig';

    const keyFlood = new THREE.DirectionalLight(0xf8fafc, 1.0);
    keyFlood.name = 'WorkZone_OverheadFlood';
    keyFlood.position.set(8, 26, 16);
    keyFlood.target.position.set(0, 5, 0);
    keyFlood.castShadow = false;

    const rimLight = new THREE.DirectionalLight(0xbae6fd, 0.65);
    rimLight.name = 'WorkZone_CableRim';
    rimLight.position.set(-16, 18, -18);
    rimLight.target.position.set(0, 5, 0);
    rimLight.castShadow = false;

    const bounceHemi = new THREE.HemisphereLight(0xdceeff, 0x475569, 0.45);
    bounceHemi.name = 'WorkZone_SoftBounce';

    rig.add(keyFlood, keyFlood.target, rimLight, rimLight.target, bounceHemi);
    rig.userData = { keyFlood, rimLight, bounceHemi, intensity };
    scene.add(rig);
    if (scene.userData) scene.userData._workZoneRig = rig;
  }

  const { keyFlood, rimLight, bounceHemi } = rig.userData || {};
  if (keyFlood) keyFlood.intensity = intensity * 0.72;
  if (rimLight) rimLight.intensity = intensity * 0.48;
  if (bounceHemi) bounceHemi.intensity = Math.max(0.22, intensity * 0.36);
  rig.visible = intensity > 0.01;
  rig.userData.intensity = intensity;
  return { rig, workZoneLightIntensity: intensity };
}

export const GTA_SKY_FRAGMENT_SHADER = `
  uniform vec3 uHorizonColor;
  uniform vec3 uMidSkyColor;
  uniform vec3 uSkyColor;
  uniform vec3 uSunDir;
  uniform vec3 uSunColor;
  uniform vec3 uCloudLightColor;
  uniform vec3 uCloudShadeColor;
  uniform float uSunGlow;
  uniform float uHorizonHaze;
  uniform float uCloudOpacity;
  uniform float uTime;
  uniform sampler2D uCloudNoiseMap;
  uniform float uHasCloudMap;
  varying vec3 vSkyDir;

  vec3 hash33(vec3 p) {
    p = fract(p * vec3(0.1031, 0.1030, 0.0973));
    p += dot(p, p.yxz + 33.33);
    return -1.0 + 2.0 * fract((p.xxy + p.yxx) * p.zyx);
  }

  float gnoise3(vec3 p) {
    vec3 i = floor(p); vec3 f = fract(p);
    vec3 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
    return mix(
      mix(mix(dot(hash33(i), f), dot(hash33(i + vec3(1,0,0)), f - vec3(1,0,0)), u.x),
          mix(dot(hash33(i + vec3(0,1,0)), f - vec3(0,1,0)), dot(hash33(i + vec3(1,1,0)), f - vec3(1,1,0)), u.x), u.y),
      mix(mix(dot(hash33(i + vec3(0,0,1)), f - vec3(0,0,1)), dot(hash33(i + vec3(1,0,1)), f - vec3(1,0,1)), u.x),
          mix(dot(hash33(i + vec3(0,1,1)), f - vec3(0,1,1)), dot(hash33(i + vec3(1,1,1)), f - vec3(1,1,1)), u.x), u.y),
      u.z
    );
  }

  const mat3 OCT_ROT = mat3(0.00, 0.80, 0.60, -0.80, 0.36, -0.48, -0.60, -0.48, 0.64);

  float fbm4(vec3 p) {
    float v = 0.0; float amp = 0.52;
    for (int i = 0; i < 4; i++) {
      v += amp * gnoise3(p);
      p = OCT_ROT * p * 2.02 + vec3(13.7, 7.3, 19.1);
      amp *= 0.5;
    }
    return v;
  }

  void main() {
    vec3 dir = normalize(vSkyDir);
    float elev = clamp(dir.y, 0.0, 1.0);
    vec3 sunD = normalize(uSunDir);

    float hazeCurve = smoothstep(0.0, max(0.11, uHorizonHaze * 0.72), elev);
    float upperCurve = smoothstep(0.03, 0.36, elev);
    vec3 lowerGrad = mix(uHorizonColor, mix(uHorizonColor, uMidSkyColor, 0.88), pow(hazeCurve, 1.35));
    vec3 upperGrad = mix(uMidSkyColor, uSkyColor, smoothstep(0.08, 0.62, elev));
    vec3 col = mix(lowerGrad, upperGrad, pow(upperCurve, 1.15));

    float sunCos = max(dot(dir, sunD), 0.0);
    float mieBand = pow(sunCos, 5.0) * 0.24 * (1.0 - smoothstep(0.04, 0.42, elev));
    float sunDisc = pow(sunCos, 16.0) * 0.14 + pow(sunCos, 180.0) * 0.42;
    col += uSunColor * ((mieBand + sunDisc) * uSunGlow * smoothstep(0.01, 0.14, elev));

    if (elev > 0.015 && elev < 0.85 && uCloudOpacity > 0.01) {
      float invH = 1.0 / (elev + 0.135);
      vec2 skyUv = dir.xz * invH * 0.16;
      vec2 driftUv = vec2(uTime * 0.0024, uTime * 0.0011);
      float cumShape = 0.0;
      float cirAlpha = 0.0;
      float lightGrad = 0.5;

      if (uHasCloudMap > 0.5) {
        vec4 sA = texture2D(uCloudNoiseMap, skyUv + driftUv);
        vec4 sB = texture2D(uCloudNoiseMap, skyUv * 2.08 - driftUv * 0.55 + vec2(0.31, 0.17));
        float baseDensity = mix(sA.r, sB.r, 0.34) * (0.62 + 0.38 * sA.a) - sB.g * 0.18;
        cumShape = pow(smoothstep(0.34, 0.69, baseDensity), 1.35);
        vec2 sunStep = sunD.xz / (max(0.25, sunD.y) + 0.45) * 0.032;
        vec4 sSun = texture2D(uCloudNoiseMap, skyUv + driftUv + sunStep);
        float sunOcc = smoothstep(0.35, 0.72, mix(sSun.r, sB.r, 0.28) * (0.62 + 0.38 * sSun.a));
        lightGrad = clamp(0.42 + (cumShape - sunOcc) * 0.95 + smoothstep(0.02, 0.28, elev) * 0.38, 0.0, 1.0);
        cirAlpha = pow(smoothstep(0.44, 0.78, sA.b * 0.65 + sB.b * 0.35), 1.55)
          * smoothstep(0.05, 0.18, elev) * (1.0 - smoothstep(0.45, 0.82, elev)) * 0.36;
      } else {
        vec3 pCum = vec3(skyUv.x * 2.4, elev * 2.6, skyUv.y * 2.4) + vec3(driftUv.x, 0.0, driftUv.y);
        float nCum = fbm4(pCum);
        cumShape = pow(smoothstep(-0.06, 0.46, nCum), 1.42);
        lightGrad = smoothstep(-0.18, 0.38, nCum) * 0.55 + smoothstep(0.02, 0.15, elev) * 0.45;
      }

      float cumAlpha = cumShape * smoothstep(0.018, 0.075, elev) * (1.0 - smoothstep(0.38, 0.76, elev));
      float totalCloud = clamp(cumAlpha + cirAlpha * (1.0 - cumAlpha * 0.65), 0.0, 1.0);
      vec3 cloudCol = mix(uCloudShadeColor, uCloudLightColor, lightGrad);
      cloudCol += uSunColor * (pow(sunCos, 6.0) * uSunGlow * (1.0 - cumShape * 0.35) * 0.30);

      float mistBlend = smoothstep(0.015, 0.10, elev);
      cloudCol = mix(uHorizonColor, cloudCol, 0.25 + 0.75 * mistBlend);
      col = mix(col, cloudCol, totalCloud * uCloudOpacity * mistBlend);
    }

    gl_FragColor = vec4(col, 1.0);
    #include <colorspace_fragment>
    // Interleaved Gradient Noise (IGN) prevents float24 sin-hash checkerboard tiles & 8-bit Mach banding
    float ign = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
    gl_FragColor.rgb = clamp(gl_FragColor.rgb + vec3((ign - 0.5) * (1.35 / 255.0)), 0.0, 1.0);
  }
`;
