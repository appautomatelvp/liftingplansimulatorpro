// @purpose: Dựng vòm bầu trời HorizonSkyDome dùng khí quyển tán xạ Rayleigh/Mie chuẩn AAA/GTA 6 & đồng bộ Giờ Việt Nam
import * as THREE from 'three';
import { STUDIO_DARK_PRESET } from './StudioLightingRig.js';
import {
  GTA_SKY_FRAGMENT_SHADER,
  classifyVietnamGtaBand,
  resolveGtaVietnamAtmosphere
} from './GtaAtmosphericSky.js';
import { getOrCreateSkyCloudNoiseTexture } from './SmoothSkyCloudGenerator.js';

const INDUSTRIAL_DAYLIGHT_PRESET = {
  id: 'industrial_daylight', name: 'Engineering Studio (Thời Gian Thực Việt Nam)',
  skyColor: 0x0b4c94, horizonColor: 0xcbe4f5, sunColor: 0xfffdf2, sunIntensity: 2.85, sunPosition: [26, 42, 22],
  fillColor: 0x8cc2f6, fillIntensity: 0.68, fogNear: 240, fogFar: 1020, fogDensity: 0.0001,
  exposure: 1.12, envIntensity: 1.18, backgroundBlur: 0.22, solidBackground: 0xcbe4f5
};

export const LIGHTING_PRESETS = {
  dark_studio: STUDIO_DARK_PRESET,
  industrial_daylight: INDUSTRIAL_DAYLIGHT_PRESET,
  // Backward-compatible alias for legacy saved snapshots & tests
  liebherr_studio: INDUSTRIAL_DAYLIGHT_PRESET,
  overcast: {
    id: 'overcast', name: 'Daylight Test Pad (Sân Bê Tông Ban Ngày)',
    skyColor: 0x2f639b, horizonColor: 0xcbdde9, sunColor: 0xfffdf4, sunIntensity: 2.45, sunPosition: [24, 46, 28],
    fillColor: 0x90bfe8, fillIntensity: 0.78, fogNear: 240, fogFar: 1020, fogDensity: 0.0001,
    exposure: 1.12, envIntensity: 1.10, backgroundBlur: 0.15, solidBackground: 0xcbdde9
  },
  print_plan: {
    id: 'print_plan', name: 'Lift Plan CAD Sheet (Bản Vẽ Kỹ Thuật Nền Sáng)',
    skyColor: 0xe5ebf2, horizonColor: 0xeef2f6, sunColor: 0xffffff, sunIntensity: 2.05, sunPosition: [22, 36, -16],
    fillColor: 0xcbd5e1, fillIntensity: 0.46, fogNear: 240, fogFar: 1020, fogDensity: 0.00005,
    exposure: 1.05, envIntensity: 0.62, backgroundBlur: 0.0, solidBackground: 0xeef2f6
  },
  sunset: {
    id: 'sunset', name: 'Golden Hour Port (Hoàng Hôn Cảng Tự Nhiên)',
    skyColor: 0x28568f, horizonColor: 0xd8c6b4, sunColor: 0xffe6c0, sunIntensity: 2.65, sunPosition: [36, 17, 24],
    fillColor: 0x82b3e3, fillIntensity: 0.72, fogNear: 240, fogFar: 1020, fogDensity: 0.0001,
    exposure: 1.12, envIntensity: 1.14, backgroundBlur: 0.2, solidBackground: 0xd8c6b4
  },
  night: {
    id: 'night', name: 'High-Contrast Inspection (Xưởng Đêm Đèn Cao Áp)',
    skyColor: 0x0b162c, horizonColor: 0x1b2d4d, sunColor: 0xdbe8fa, sunIntensity: 1.85, sunPosition: [-20, 38, 22],
    fillColor: 0x60a5fa, fillIntensity: 0.85, fogNear: 240, fogFar: 1020, fogDensity: 0.0001,
    exposure: 1.24, envIntensity: 1.05, backgroundBlur: 0.2, solidBackground: 0x1b2d4d
  },
  neutral_studio: {
    id: 'neutral_studio', name: 'Neutral High-Contrast Studio (Nền Xám Xanh Tách Khối)',
    skyColor: 0x94a3b8, horizonColor: 0xcbd5e1, sunColor: 0xffffff, sunIntensity: 2.35, sunPosition: [24, 40, 20],
    fillColor: 0xdbeafe, fillIntensity: 0.78, fogNear: 240, fogFar: 1020, fogDensity: 0.00006,
    exposure: 1.08, envIntensity: 0.96, backgroundBlur: 0.12, solidBackground: 0xcbd5e1
  },
  neutral_studio_dark: {
    id: 'neutral_studio_dark', name: 'Neutral High-Contrast Studio Dark (Xưởng Than Chì Dịu)',
    skyColor: 0x0f172a, horizonColor: 0x1e293b, sunColor: 0xf8fafc, sunIntensity: 2.15, sunPosition: [22, 38, 18],
    fillColor: 0x93c5fd, fillIntensity: 0.74, fogNear: 240, fogFar: 1020, fogDensity: 0.00008,
    exposure: 1.12, envIntensity: 1.02, backgroundBlur: 0.16, solidBackground: 0x1e293b
  }
};

export function getVietnamTimeInfo(date = new Date()) {
  let hour = 12, minute = 0, second = 0;
  try {
    const parts = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Ho_Chi_Minh', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23'
    }).formatToParts(date);
    hour = parseInt(parts.find(p => p.type === 'hour')?.value || '12', 10);
    minute = parseInt(parts.find(p => p.type === 'minute')?.value || '0', 10);
    second = parseInt(parts.find(p => p.type === 'second')?.value || '0', 10);
  } catch (_) {
    const vn = new Date(date.getTime() + (7 * 60 - date.getTimezoneOffset()) * 60000);
    hour = vn.getUTCHours(); minute = vn.getUTCMinutes(); second = vn.getUTCSeconds();
  }
  const t = hour + minute / 60 + second / 3600;
  return { hour, minute, second, t, band: classifyVietnamGtaBand(t) };
}

export const getVietnamHorizonBand = (date = new Date()) => getVietnamTimeInfo(date).band;

export function resolveAtmosphereConfig(preset, timeInfo) {
  return resolveGtaVietnamAtmosphere(preset, timeInfo);
}

const SKY_VERTEX_SHADER = `
  varying vec3 vSkyDir;
  void main() {
    vSkyDir = position;
    vec4 mvPosition = modelViewMatrix * vec4(position + cameraPosition, 1.0);
    gl_Position = projectionMatrix * mvPosition;
  }
`;

export function createHorizonSkyDome(scene) {
  const geo = new THREE.SphereGeometry(2000, 64, 32);
  const cloudNoiseMap = getOrCreateSkyCloudNoiseTexture(THREE, 512);
  const mat = new THREE.ShaderMaterial({
    name: 'AtmosphericHorizonSkyDome',
    side: THREE.BackSide,
    depthWrite: false,
    depthTest: true,
    fog: false,
    toneMapped: false,
    uniforms: {
      uHorizonColor: { value: new THREE.Color(0xcfe7f8) },
      uMidSkyColor: { value: new THREE.Color(0x5aa4e3) },
      uSkyColor: { value: new THREE.Color(0x0f5faf) },
      uSunDir: { value: new THREE.Vector3(26, 42, 22).normalize() },
      uSunColor: { value: new THREE.Color(0xfffdf5) },
      uCloudLightColor: { value: new THREE.Color(0xffffff) },
      uCloudShadeColor: { value: new THREE.Color(0x99c0e4) },
      uSunGlow: { value: 0.36 },
      uHorizonHaze: { value: 0.24 },
      uCloudOpacity: { value: 0.68 },
      uTime: { value: 0.0 },
      uCloudNoiseMap: { value: cloudNoiseMap },
      uHasCloudMap: { value: cloudNoiseMap ? 1.0 : 0.0 }
    },
    vertexShader: SKY_VERTEX_SHADER,
    // Uses GTA_SKY_FRAGMENT_SHADER (Rayleigh/Mie scattering, trilinear uCloudNoiseMap FBM & IGN dither)
    fragmentShader: GTA_SKY_FRAGMENT_SHADER
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'HorizonSkyDome';
  mesh.frustumCulled = false;
  mesh.renderOrder = -1000;
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  mesh.userData = { ...(mesh.userData || {}), excludeFromGtao: true, noCADEdge: true };
  scene.add(mesh);
  return mesh;
}

export function updateHorizonSkyDome(dome, scene, sunLight, {
  skyColor, midSkyColor, horizonColor, cloudLightColor, cloudShadeColor,
  sunGlow = 0.36, horizonHaze = 0.24, cloudOpacity = 0.68, visible = true
}) {
  dome.visible = visible;
  const u = dome.material.uniforms;
  if (scene.fog && scene.fog.isFog) u.uHorizonColor.value.copy(scene.fog.color);
  else if (horizonColor != null) u.uHorizonColor.value.set(horizonColor);
  if (skyColor != null) u.uSkyColor.value.set(skyColor);
  if (midSkyColor != null) u.uMidSkyColor.value.set(midSkyColor);
  if (cloudLightColor != null) u.uCloudLightColor.value.set(cloudLightColor);
  if (cloudShadeColor != null) u.uCloudShadeColor.value.set(cloudShadeColor);
  if (sunLight) {
    u.uSunDir.value.copy(sunLight.position).normalize();
    u.uSunColor.value.copy(sunLight.color);
  }
  u.uSunGlow.value = sunGlow;
  u.uHorizonHaze.value = horizonHaze;
  u.uCloudOpacity.value = cloudOpacity;
}
