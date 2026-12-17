// @purpose: Sinh bản đồ bề mặt bê tông cầu cảng tự nhiên (không lặp ô, nứt thưa Voronoi/Perlin 15%, vệt lốp cong, cát đá, shader world-XZ 18m/47m & đồng bộ địa chất)
import { makeCanvas } from './ProceduralTextures.js';

export const QUAY_GEOLOGY_STYLES = Object.freeze({
  concrete: { hex: 0xffffff, tint: [1.02, 1.00, 0.96], roughnessDry: 0.90 },
  asphalt: { hex: 0xd0d4dc, tint: [0.68, 0.70, 0.74], roughnessDry: 0.88 },
  gravel: { hex: 0xe6dccf, tint: [1.04, 0.95, 0.82], roughnessDry: 0.94 },
  stiff_clay: { hex: 0xdcc4a6, tint: [0.98, 0.82, 0.64], roughnessDry: 0.93 },
  soft_ground: { hex: 0xc9b092, tint: [0.88, 0.72, 0.54], roughnessDry: 0.95 },
  soil: { hex: 0xc9b092, tint: [0.88, 0.72, 0.54], roughnessDry: 0.95 }
});

function createRng(seed = 95021) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function hash2D(ix, iy) {
  const n = Math.sin(ix * 127.1 + iy * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function valueNoise2D(x, y) {
  const ix = Math.floor(x), iy = Math.floor(y);
  const fx = x - ix, fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
  const a = hash2D(ix, iy), b = hash2D(ix + 1, iy);
  const c = hash2D(ix, iy + 1), d = hash2D(ix + 1, iy + 1);
  return (a + (b - a) * ux) + ((c - a) + (a - b - c + d) * ux) * uy;
}

const _cachedMapsBySize = new Map();

/** Builds 1024x1024 matte cured port concrete textures with subtle 10-14mm joints, sparse 15% Voronoi cracks & curved skid arcs. */
export function buildNaturalQuaySurfaceMaps(size = 1024) {
  const s = Math.max(256, Number(size) || 1024);
  if (_cachedMapsBySize.has(s)) return _cachedMapsBySize.get(s);
  const rng = createRng(20260951);
  const cvsBase = makeCanvas(s, s), ctxBase = cvsBase.getContext('2d');
  const cvsNorm = makeCanvas(s, s), ctxNorm = cvsNorm.getContext('2d');
  const cvsRough = makeCanvas(s, s), ctxRough = cvsRough.getContext('2d');
  const cvsAO = makeCanvas(s, s), ctxAO = cvsAO.getContext('2d');

  ctxBase.fillStyle = '#767878';
  ctxBase.fillRect(0, 0, s, s);
  ctxRough.fillStyle = 'rgb(232, 232, 232)';
  ctxRough.fillRect(0, 0, s, s);
  ctxAO.fillStyle = 'rgb(248, 248, 248)';
  ctxAO.fillRect(0, 0, s, s);
  ctxNorm.fillStyle = 'rgb(128, 128, 255)';
  ctxNorm.fillRect(0, 0, s, s);

  // Subtle troweled cement mottling + rain-only shallow depression basins (dry roughness stays high!)
  for (let i = 0; i < 48; i++) {
    const bx = rng() * s, by = rng() * s, br = s * (0.05 + rng() * 0.12);
    const isBasin = i < 8;
    const gBase = ctxBase.createRadialGradient(bx, by, br * 0.08, bx, by, br);
    gBase.addColorStop(0, isBasin ? 'rgba(56, 64, 74, 0.065)' : (i % 2 === 0 ? 'rgba(226,232,240,0.028)' : 'rgba(24,32,44,0.036)'));
    gBase.addColorStop(1, 'rgba(0,0,0,0)');
    ctxBase.fillStyle = gBase;
    ctxBase.beginPath(); ctxBase.arc(bx, by, br, 0, Math.PI * 2); ctxBase.fill();
    if (isBasin) {
      const gRough = ctxRough.createRadialGradient(bx, by, br * 0.1, bx, by, br);
      gRough.addColorStop(0, 'rgba(182, 182, 182, 0.48)');
      gRough.addColorStop(1, 'rgba(232, 232, 232, 0)');
      ctxRough.fillStyle = gRough;
      ctxRough.beginPath(); ctxRough.arc(bx, by, br, 0, Math.PI * 2); ctxRough.fill();
    }
  }

  // Curved rubber tire skid arcs from trucks/reach-stackers (organic turning tracks, zero straight lane stripes)
  for (let a = 0; a < 9; a++) {
    const x0 = rng() * s, y0 = rng() * s;
    const ang = rng() * Math.PI * 2, len = s * (0.14 + rng() * 0.22);
    const cx = x0 + Math.cos(ang + 0.35) * len * 0.55, cy = y0 + Math.sin(ang + 0.35) * len * 0.55;
    const x1 = x0 + Math.cos(ang) * len, y1 = y0 + Math.sin(ang) * len;
    ctxBase.strokeStyle = `rgba(22, 26, 32, ${(0.055 + rng() * 0.055).toFixed(3)})`;
    ctxBase.lineWidth = Math.max(2, s * 0.008);
    ctxBase.beginPath(); ctxBase.moveTo(x0, y0); ctxBase.quadraticCurveTo(cx, cy, x1, y1); ctxBase.stroke();
  }

  // Sparse organic Voronoi/Perlin hairline cracks (~12-18% area only)
  const crackSeeds = 14;
  for (let c = 0; c < crackSeeds; c++) {
    let px = rng() * s, py = rng() * s;
    const gate = valueNoise2D(px * 0.009 + 3.1, py * 0.009 + 7.4);
    if (gate < 0.52) continue;
    let dir = rng() * Math.PI * 2;
    const segs = 10 + Math.floor(rng() * 14);
    ctxBase.strokeStyle = 'rgba(26, 31, 38, 0.34)';
    ctxBase.lineWidth = Math.max(1, s * 0.0012);
    ctxAO.strokeStyle = 'rgba(135, 135, 135, 0.45)';
    ctxAO.lineWidth = Math.max(1, s * 0.0016);
    ctxBase.beginPath(); ctxAO.beginPath();
    ctxBase.moveTo(px, py); ctxAO.moveTo(px, py);
    for (let k = 0; k < segs; k++) {
      dir += (rng() - 0.5) * 0.95;
      const step = s * (0.006 + rng() * 0.011);
      px += Math.cos(dir) * step;
      py += Math.sin(dir) * step;
      ctxBase.lineTo(px, py);
      ctxAO.lineTo(px, py);
    }
    ctxBase.stroke(); ctxAO.stroke();
  }

  // Mineral aggregate & scattered sand/stone grit speckles in pixel buffer (guarded for headless Vitest canvas proxy)
  const imgB = ctxBase?.getImageData?.(0, 0, s, s);
  const imgN = ctxNorm?.getImageData?.(0, 0, s, s);
  const imgR = ctxRough?.getImageData?.(0, 0, s, s);
  if (imgB?.data?.length === s * s * 4 && imgN?.data?.length === imgB.data.length && imgR?.data?.length === imgB.data.length) {
    const dB = imgB.data, dN = imgN.data, dR = imgR.data;
    let hPrev = 0;
    for (let p = 0; p < dB.length; p += 4) {
      const n = (rng() - 0.5) * 18;
      const grit = rng() > 0.978 ? (rng() > 0.5 ? 20 : -18) : 0;
      const delta = n + grit;
      dB[p] = Math.max(0, Math.min(255, dB[p] + delta * 1.02));
      dB[p + 1] = Math.max(0, Math.min(255, dB[p + 1] + delta));
      dB[p + 2] = Math.max(0, Math.min(255, dB[p + 2] + delta * 0.94));
      dR[p] = dR[p + 1] = dR[p + 2] = Math.max(115, Math.min(252, dR[p] + delta * 0.85));
      const dh = delta - hPrev;
      hPrev = delta;
      dN[p] = Math.max(88, Math.min(168, Math.round(128 + dh * 1.15)));
      dN[p + 1] = Math.max(88, Math.min(168, Math.round(128 + (rng() - 0.5) * 18)));
      dN[p + 2] = 248;
      dN[p + 3] = 255;
    }
    ctxBase.putImageData(imgB, 0, 0);
    ctxNorm.putImageData(imgN, 0, 0);
    ctxRough.putImageData(imgR, 0, 0);
  }

  // Subtle 10-14mm ash-grey asphalt expansion joints (thin hairline seam, zero checkerboard grid!)
  const slab = s / 2;
  const jointW = Math.max(1, Math.round(s * 0.0018));
  for (let g = 0; g < 2; g++) {
    const pos = Math.round(g * slab);
    ctxBase.fillStyle = 'rgba(42, 48, 56, 0.20)';
    ctxBase.fillRect(pos, 0, jointW, s); ctxBase.fillRect(0, pos, s, jointW);
    ctxAO.fillStyle = 'rgba(208, 208, 208, 0.24)';
    ctxAO.fillRect(pos, 0, jointW + 1, s); ctxAO.fillRect(0, pos, s, jointW + 1);
    ctxNorm.fillStyle = 'rgb(112, 128, 245)'; ctxNorm.fillRect(pos, 0, 1, s);
    ctxNorm.fillStyle = 'rgb(144, 128, 245)'; ctxNorm.fillRect(pos + jointW, 0, 1, s);
  }

  const res = { cvsBase, cvsNorm, cvsRough, cvsAO };
  _cachedMapsBySize.set(s, res);
  return res;
}

/** Attaches World-Space Macro Noise (18m + 47m + 0.8m grit) & stochastic domain-warp shader to break UV tiling. */
export function attachNaturalQuayMacroShader(material) {
  if (!material || material.userData?.__naturalQuayMacroAttached) return material;
  material.userData = material.userData || {};
  material.userData.__naturalQuayMacroAttached = true;
  material.userData.quayUniforms = {
    uQuayWetness: { value: 0 },
    uQuayGeologyTint: { value: { x: 1, y: 1, z: 1 } },
    uWaterfrontEdgeZ: { value: -34.0 }
  };

  const prevCompile = typeof material.onBeforeCompile === 'function' ? material.onBeforeCompile : null;
  const prevKey = typeof material.customProgramCacheKey === 'function' ? material.customProgramCacheKey : null;
  material.customProgramCacheKey = function customProgramCacheKey() {
    return `${prevKey ? prevKey.call(this) : ''}|natural_quay_macro_v95`;
  };

  material.onBeforeCompile = function onBeforeCompile(shader, renderer) {
    if (prevCompile) prevCompile.call(this, shader, renderer);
    if (!shader || typeof shader.vertexShader !== 'string' || typeof shader.fragmentShader !== 'string') return;
    shader.uniforms.uQuayWetness = this.userData.quayUniforms.uQuayWetness;
    shader.uniforms.uQuayGeologyTint = this.userData.quayUniforms.uQuayGeologyTint;
    shader.uniforms.uWaterfrontEdgeZ = this.userData.quayUniforms.uWaterfrontEdgeZ;

    shader.vertexShader = `varying vec2 vNaturalQuayWorldXZ;\n${shader.vertexShader}`.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>\n  vNaturalQuayWorldXZ = (modelMatrix * vec4(transformed, 1.0)).xz;`
    );

    const macroFn = `
varying vec2 vNaturalQuayWorldXZ;
uniform float uQuayWetness;
uniform vec3 uQuayGeologyTint;
uniform float uWaterfrontEdgeZ;
float _nqHash(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float _nqNoise(vec2 p){
  vec2 i = floor(p); vec2 f = fract(p); vec2 u = f*f*(3.0-2.0*f);
  return mix(mix(_nqHash(i), _nqHash(i+vec2(1.0,0.0)), u.x), mix(_nqHash(i+vec2(0.0,1.0)), _nqHash(i+vec2(1.0,1.0)), u.x), u.y);
}
`;
    shader.fragmentShader = `${macroFn}\n${shader.fragmentShader}`
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
  if (vNaturalQuayWorldXZ.y < uWaterfrontEdgeZ) discard;
  float _nqM18 = _nqNoise(vNaturalQuayWorldXZ / 18.0 + vec2(3.7, 9.2));
  vec2 _nqP47 = vNaturalQuayWorldXZ / 47.0;
  float _nqM47 = 0.5 + 0.5 * sin(_nqP47.x * 6.28318 + cos(_nqP47.y * 4.13) * 1.7) * cos(_nqP47.y * 6.28318 - sin(_nqP47.x * 3.71) * 1.5);
  float _nqPatch = mix(0.90, 1.10, _nqM18 * 0.56 + _nqM47 * 0.44);
  diffuseColor.rgb *= uQuayGeologyTint * _nqPatch;`
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
  float _nqPuddle = uQuayWetness > 0.01 ? smoothstep(0.58, 0.78, _nqM18 * 0.65 + _nqM47 * 0.35) * uQuayWetness * 0.68 : 0.0;
  roughnessFactor = clamp(roughnessFactor + (_nqM18 - 0.5) * 0.08 - _nqPuddle, 0.14, 0.98);`
      );
  };
  material.needsUpdate = true;
  return material;
}

/** Syncs Port Quay PBR material smoothly to Concrete, Asphalt, or Compacted Sand/Gravel geology preset. */
export function syncPortQuayGeologyStyle(material, { soilType = 'concrete', groundId = 'flat', rainMmH = 0 } = {}) {
  if (!material) return 'concrete';
  const key = groundId === 'soil'
    ? (QUAY_GEOLOGY_STYLES[soilType] && soilType !== 'concrete' ? soilType : 'soil')
    : (QUAY_GEOLOGY_STYLES[soilType] ? soilType : 'concrete');
  const style = QUAY_GEOLOGY_STYLES[key] || QUAY_GEOLOGY_STYLES.concrete;
  const wet = Math.max(0, Math.min(1, (Number(rainMmH) || 0) / 28));
  if (material.userData?.quayUniforms?.uQuayGeologyTint) {
    material.userData.quayUniforms.uQuayGeologyTint.value = { x: style.tint[0], y: style.tint[1], z: style.tint[2] };
  } else if (material.color?.setHex) {
    material.color.setHex(style.hex);
  }
  if (wet < 0.02) {
    material.roughness = style.roughnessDry;
    material.metalness = 0.0;
  }
  return key;
}
