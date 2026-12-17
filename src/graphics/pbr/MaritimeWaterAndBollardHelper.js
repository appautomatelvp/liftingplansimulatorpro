// @purpose: Shader mặt nước biển 5 lớp sóng xoay góc hòa mượt đường chân trời 100% + dàn cọc bích thép đúc đôi ULCV cách 20m dọc mép cầu cảng
import { applyGroundHorizonFade } from '../GroundHorizonFade.js';

export const ULCV_BOLLARD_SPACING_M = 20.0;
export const ULCV_BOLLARD_HALF_SPAN_M = 180.0;

export const MARITIME_WATER_VERTEX_SHADER = `
  varying vec3 vWorldPos;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

export const MARITIME_WATER_FRAGMENT_SHADER = `
  uniform float uTime;
  uniform float uWallZ;
  uniform float uDaylight;
  uniform vec3 uSunDir;
  uniform vec3 uSunColor;
  uniform vec3 uSkyHorizon;
  uniform vec3 uSkyZenith;
  uniform vec3 uFogColor;
  varying vec3 vWorldPos;

  float wHash(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }
  float wNoise(vec2 p) {
    vec2 i = floor(p); vec2 f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(wHash(i), wHash(i + vec2(1.0, 0.0)), u.x), mix(wHash(i + vec2(0.0, 1.0)), wHash(i + vec2(1.0, 1.0)), u.x), u.y);
  }
  vec2 rot2(vec2 p, float a) {
    float c = cos(a); float s = sin(a);
    return vec2(c * p.x - s * p.y, s * p.x + c * p.y);
  }
  float waveHeight(vec2 xz, float t, float detailFade) {
    float h = 0.0;
    vec2 p1 = rot2(xz, 0.19);
    vec2 p2 = rot2(xz, -0.58);
    vec2 p3 = rot2(xz, 1.07);
    vec2 p4 = rot2(xz, -1.42);
    vec2 p5 = rot2(xz, 0.74);
    h += sin(p1.x * 0.23 + p1.y * 0.11 + t * 0.85) * 0.042;
    h += sin(p2.x * 0.37 - p2.y * 0.19 + t * 1.18) * 0.029;
    h += (wNoise(p3 * 0.34 + vec2(t * 0.19, -t * 0.11)) - 0.5) * 0.068;
    h += (wNoise(p4 * 0.88 + vec2(-t * 0.27, t * 0.21)) - 0.5) * 0.032 * detailFade;
    h += (wNoise(p5 * 2.15 + vec2(t * 0.41, t * 0.33)) - 0.5) * 0.015 * detailFade * detailFade;
    return h;
  }

  void main() {
    float distCam = length(cameraPosition - vWorldPos);
    float detailFade = 1.0 - smoothstep(28.0, 190.0, distCam);
    float eps = mix(0.32, 0.14, detailFade);
    float hC = waveHeight(vWorldPos.xz, uTime, detailFade);
    float hX = waveHeight(vWorldPos.xz + vec2(eps, 0.0), uTime, detailFade);
    float hZ = waveHeight(vWorldPos.xz + vec2(0.0, eps), uTime, detailFade);
    vec3 N = normalize(vec3(hC - hX, eps * 1.48, hC - hZ));
    vec3 V = normalize(cameraPosition - vWorldPos);

    float ndv = clamp(dot(N, V), 0.0, 1.0);
    float fresnel = clamp(0.02 + 0.98 * pow(1.0 - ndv, 4.4), 0.0, 0.74);

    float distShore = max(0.0, uWallZ - vWorldPos.z);
    float dayScale = mix(0.28, 1.0, clamp(uDaylight, 0.0, 1.0));
    float berthShadow = mix(0.54, 1.0, smoothstep(0.0, 5.5, distShore));
    vec3 berthTeal = vec3(0.042, 0.255, 0.295) * dayScale + uFogColor * 0.025;
    vec3 fairwayBlue = vec3(0.020, 0.145, 0.228) * dayScale + uFogColor * 0.022;
    vec3 offshoreCobalt = vec3(0.012, 0.088, 0.168) * dayScale + uFogColor * 0.020;
    vec3 waterBody = mix(berthTeal, fairwayBlue, smoothstep(4.0, 52.0, distShore));
    waterBody = mix(waterBody, offshoreCobalt, smoothstep(68.0, 320.0, distShore)) * berthShadow;

    float windSlick = wNoise(vWorldPos.xz * vec2(0.055, 0.34) + vec2(uTime * 0.03, 0.0));
    waterBody *= mix(0.92, 1.10, smoothstep(0.28, 0.76, windSlick));

    vec3 R = reflect(-V, N);
    float skyElev = clamp(R.y * 1.35, 0.0, 1.0);
    vec3 skyRef = mix(uSkyHorizon, uSkyZenith, pow(skyElev, 0.68));
    vec3 col = mix(waterBody, skyRef, fresnel * 0.72);

    vec3 H = normalize(uSunDir + V);
    float glintTight = pow(max(dot(N, H), 0.0), 220.0) * 1.10 * detailFade;
    float glintBroad = pow(max(dot(N, H), 0.0), 32.0) * 0.16;
    col += uSunColor * (glintTight + glintBroad);

    float foamNoise = wNoise(vWorldPos.xz * vec2(0.58, 1.65) + vec2(uTime * 0.22, sin(uTime * 0.65) * 0.25));
    float foamBand = (1.0 - smoothstep(0.08, 1.25, distShore))
      * smoothstep(0.42, 0.84, foamNoise + 0.26 * (1.0 - smoothstep(0.0, 0.40, distShore)));
    vec3 foamCol = mix(vec3(0.56, 0.64, 0.70), uSkyHorizon * 0.88 + vec3(0.12), 0.40);
    col = mix(col, foamCol, clamp(foamBand * 0.44, 0.0, 0.50));

    float radialXZ = length(vWorldPos.xz);
    float aerialMist = pow(smoothstep(340.0, 1080.0, distCam), 1.20) * 0.52;
    float horizonBlend = max(smoothstep(1040.0, 1760.0, radialXZ), smoothstep(1080.0, 1780.0, distCam));
    col = mix(col, uFogColor, clamp(max(aerialMist, horizonBlend), 0.0, 1.0));

    gl_FragColor = vec4(col, 1.0);
    #include <colorspace_fragment>
    float ign = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
    gl_FragColor.rgb = clamp(gl_FragColor.rgb + vec3((ign - 0.5) * (1.25 / 255.0)), 0.0, 1.0);
  }
`;

export function syncMaritimeWaterAtmosphereUniforms(waterUniforms, envManager, scene) {
  if (!waterUniforms) return;
  const fogColor = scene?.fog?.color || envManager?._baseFogColor || null;
  if (fogColor && waterUniforms.uFogColor?.value?.copy) {
    waterUniforms.uFogColor.value.copy(fogColor);
    waterUniforms.uSkyHorizon.value.copy(fogColor);
  }
  const skyU = envManager?.skyDome?.material?.uniforms || null;
  if (skyU?.uHorizonColor?.value && waterUniforms.uSkyHorizon?.value?.copy) {
    waterUniforms.uSkyHorizon.value.copy(skyU.uHorizonColor.value);
  }
  if (skyU?.uSkyColor?.value && waterUniforms.uSkyZenith?.value?.copy) {
    waterUniforms.uSkyZenith.value.copy(skyU.uSkyColor.value);
  }
  const sun = envManager?.sunLight || null;
  if (sun?.position && waterUniforms.uSunDir?.value) {
    waterUniforms.uSunDir.value.copy(sun.position).normalize();
  }
  if (sun?.color && waterUniforms.uSunColor?.value?.copy) {
    waterUniforms.uSunColor.value.copy(sun.color);
  }
  if (waterUniforms.uDaylight) {
    const fogCol = waterUniforms.uFogColor.value;
    const lum = 0.2126 * fogCol.r + 0.7152 * fogCol.g + 0.0722 * fogCol.b;
    waterUniforms.uDaylight.value = Math.max(0.12, Math.min(1.0, lum * 1.45));
  }
}

export function buildUlcvMooringBollards(THREE, edgeZ) {
  const xs = [];
  for (let x = -ULCV_BOLLARD_HALF_SPAN_M; x <= ULCV_BOLLARD_HALF_SPAN_M + 1e-4; x += ULCV_BOLLARD_SPACING_M) {
    xs.push(Number(x.toFixed(2)));
  }
  const count = xs.length;
  const bollardZ = edgeZ + 0.36;

  const baseMat = applyGroundHorizonFade(
    new THREE.MeshStandardMaterial({ color: 0x252c36, roughness: 0.56, metalness: 0.74 }),
    420, 920
  );
  const castMat = applyGroundHorizonFade(
    new THREE.MeshStandardMaterial({ color: 0xe0a022, roughness: 0.46, metalness: 0.55 }),
    420, 920
  );

  const baseGeo = new THREE.BoxGeometry(0.94, 0.08, 0.62);
  const postGeo = new THREE.CylinderGeometry(0.14, 0.17, 0.62, 14);
  const capGeo = new THREE.CylinderGeometry(0.20, 0.14, 0.11, 14);
  const barGeo = new THREE.CylinderGeometry(0.06, 0.06, 0.74, 10);
  barGeo.rotateZ(Math.PI / 2);

  const baseMesh = new THREE.InstancedMesh(baseGeo, baseMat, count);
  const postMesh = new THREE.InstancedMesh(postGeo, castMat, count * 2);
  const capMesh = new THREE.InstancedMesh(capGeo, castMat, count * 2);
  const barMesh = new THREE.InstancedMesh(barGeo, castMat, count);

  baseMesh.name = 'QuayUlcvBollardBases';
  postMesh.name = 'QuayUlcvBollardTwinPosts';
  capMesh.name = 'QuayUlcvBollardCaps';
  barMesh.name = 'QuayUlcvBollardCrossbars';
  [baseMesh, postMesh, capMesh, barMesh].forEach((m) => {
    m.castShadow = true;
    m.receiveShadow = true;
  });

  const dummy = new THREE.Object3D();
  xs.forEach((x, idx) => {
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);

    dummy.position.set(x, 0.04, bollardZ);
    dummy.updateMatrix();
    baseMesh.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(x, 0.48, bollardZ);
    dummy.updateMatrix();
    barMesh.setMatrixAt(idx, dummy.matrix);

    [-0.22, 0.22].forEach((dx, sub) => {
      const i2 = idx * 2 + sub;
      dummy.position.set(x + dx, 0.39, bollardZ);
      dummy.updateMatrix();
      postMesh.setMatrixAt(i2, dummy.matrix);

      dummy.position.set(x + dx, 0.755, bollardZ);
      dummy.updateMatrix();
      capMesh.setMatrixAt(i2, dummy.matrix);
    });
  });
  [baseMesh, postMesh, capMesh, barMesh].forEach((m) => { m.instanceMatrix.needsUpdate = true; });

  return {
    xs,
    spacingM: ULCV_BOLLARD_SPACING_M,
    bollardZ,
    meshes: [baseMesh, postMesh, capMesh, barMesh]
  };
}
