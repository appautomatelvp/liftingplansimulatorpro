// @purpose: Procedural 256x256 2x2 FBM volumetric dust/smoke sprite atlas and billboard shader material (Zero-GC shared cache)
import * as THREE from 'three';

let _cachedDustAtlasTex = null;

function hash2(x, y) {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function fbm2(x, y) {
  let v = 0, a = 0.5, fx = x, fy = y;
  for (let o = 0; o < 3; o++) {
    const ix = Math.floor(fx), iy = Math.floor(fy);
    const ux = fx - ix, uy = fy - iy;
    const sx = ux * ux * (3 - 2 * ux), sy = uy * uy * (3 - 2 * uy);
    const n00 = hash2(ix, iy), n10 = hash2(ix + 1, iy);
    const n01 = hash2(ix, iy + 1), n11 = hash2(ix + 1, iy + 1);
    v += a * ((n00 * (1 - sx) + n10 * sx) * (1 - sy) + (n01 * (1 - sx) + n11 * sx) * sy);
    fx *= 2.07; fy *= 2.07; a *= 0.5;
  }
  return v;
}

export function getDustAtlasTexture() {
  if (_cachedDustAtlasTex) return _cachedDustAtlasTex;
  if (typeof document !== 'undefined') {
    const cvs = document.createElement('canvas');
    cvs.width = 256; cvs.height = 256;
    const ctx = cvs.getContext?.('2d');
    const img = ctx?.createImageData?.(256, 256);
    const data = img?.data;
    if (ctx && img && data) {
      for (let py = 0; py < 256; py++) {
        for (let px = 0; px < 256; px++) {
          const tileX = px >> 7, tileY = py >> 7;
          const u = ((px & 127) / 127) * 2 - 1, v = ((py & 127) / 127) * 2 - 1;
          const r = Math.hypot(u, v);
          const falloff = Math.max(0, 1 - r);
          const n = fbm2(u * 2.8 + tileX * 7.3, v * 2.8 + tileY * 11.1);
          const density = Math.max(0, Math.min(1, falloff * (0.55 + n * 0.85) * 1.15));
          const shade = Math.round(165 + (1 - v * 0.5) * 45 + n * 35);
          const idx = (py * 256 + px) * 4;
          data[idx] = shade; data[idx + 1] = shade; data[idx + 2] = Math.min(255, shade + 6);
          data[idx + 3] = Math.round(density * 255);
        }
      }
      ctx.putImageData(img, 0, 0);
      const tex = new THREE.CanvasTexture(cvs);
      tex.generateMipmaps = true;
      tex.minFilter = THREE.LinearMipmapLinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.colorSpace = THREE.SRGBColorSpace;
      _cachedDustAtlasTex = tex;
      return tex;
    }
  }
  const fallback = new THREE.DataTexture(new Uint8Array([220, 220, 225, 200, 190, 190, 200, 140, 180, 185, 195, 120, 210, 210, 215, 180]), 2, 2, THREE.RGBAFormat);
  fallback.needsUpdate = true;
  _cachedDustAtlasTex = fallback;
  return fallback;
}

export function createDustShaderMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: { uMap: { value: getDustAtlasTexture() } },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    vertexShader: `
      attribute vec4 aVfxMeta;
      varying vec2 vUv;
      varying vec4 vMeta;
      varying float vWorldY;
      void main() {
        vMeta = aVfxMeta;
        float c = cos(aVfxMeta.w), s = sin(aVfxMeta.w);
        vec2 rotPos = vec2(position.x * c - position.y * s, position.x * s + position.y * c);
        float sc = max(0.0001, length(instanceMatrix[0].xyz));
        vec4 wCenter = modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        vWorldY = wCenter.y + rotPos.y * sc * 0.5;
        vec4 mvCenter = viewMatrix * wCenter;
        mvCenter.xy += rotPos * sc;
        float col = mod(floor(aVfxMeta.x + 0.5), 2.0);
        float row = floor(floor(aVfxMeta.x + 0.5) * 0.5);
        vUv = (uv + vec2(col, row)) * 0.5;
        gl_Position = projectionMatrix * mvCenter;
      }`,
    fragmentShader: `
      uniform sampler2D uMap;
      varying vec2 vUv;
      varying vec4 vMeta;
      varying float vWorldY;
      void main() {
        vec4 tex = texture2D(uMap, vUv);
        float groundFade = smoothstep(0.0, 0.14, vWorldY);
        float a = tex.a * vMeta.y * groundFade;
        if (a < 0.01) discard;
        vec3 litTop = vec3(0.84, 0.80, 0.74) * (1.0 + vMeta.z * 0.35);
        vec3 coolBot = vec3(0.32, 0.36, 0.44);
        float lightMix = clamp((fract(vUv.y * 2.0)) * 0.8 + 0.2, 0.0, 1.0);
        gl_FragColor = vec4(tex.rgb * mix(coolBot, litTop, lightMix), a);
      }`
  });
}
