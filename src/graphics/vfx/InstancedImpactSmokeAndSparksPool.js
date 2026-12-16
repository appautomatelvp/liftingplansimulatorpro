// @purpose: Zero-GC 2-draw-call instanced VFX pool (volumetric FBM dust/smoke plumes + HDR bouncing Selective-Bloom sparks)
import * as THREE from 'three';

export const DUST_POOL_CAPACITY = 256;
export const SPARK_POOL_CAPACITY = 384;
const GRAVITY = -9.81;
const SPARK_RESTITUTION = 0.45;
const SPARK_TANGENTIAL_DAMP = 0.74;

const _m4 = new THREE.Matrix4();
const _pos = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _scale = new THREE.Vector3();
const _dir = new THREE.Vector3();
const _fwd = new THREE.Vector3(0, 0, 1);
const _hdrColor = new THREE.Color();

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

function getDustAtlasTexture() {
  if (_cachedDustAtlasTex) return _cachedDustAtlasTex;
  if (typeof document !== 'undefined') {
    const cvs = document.createElement('canvas');
    cvs.width = 256; cvs.height = 256;
    const ctx = cvs.getContext?.('2d');
    if (ctx) {
      const img = ctx.createImageData(256, 256);
      const data = img.data;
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

function createDustShaderMaterial() {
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

function buildImpactVfxPool(scene) {
  const dustGeo = new THREE.PlaneGeometry(1, 1);
  const dustMeta = new Float32Array(DUST_POOL_CAPACITY * 4);
  const dustAttr = new THREE.InstancedBufferAttribute(dustMeta, 4);
  dustGeo.setAttribute('aVfxMeta', dustAttr);
  const dustMesh = new THREE.InstancedMesh(dustGeo, createDustShaderMaterial(), DUST_POOL_CAPACITY);
  dustMesh.name = 'ImpactDustPlumePool';

  const sparkGeo = new THREE.BoxGeometry(0.022, 0.022, 0.20);
  const sparkMat = new THREE.MeshBasicMaterial({
    color: 0xffffff, transparent: true, opacity: 0.96,
    blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false
  });
  const sparkMesh = new THREE.InstancedMesh(sparkGeo, sparkMat, SPARK_POOL_CAPACITY);
  sparkMesh.name = 'ImpactSparkStreamPool';

  const vfxTag = { noShadow: true, excludeFromGtao: true, noOcclusion: true, isVfxPool: true };
  [dustMesh, sparkMesh].forEach((m) => {
    m.visible = false; m.frustumCulled = false; m.castShadow = false; m.receiveShadow = false;
    m.userData = { ...vfxTag };
  });
  if (scene?.add) scene.add(dustMesh, sparkMesh);

  const dust = Array.from({ length: DUST_POOL_CAPACITY }, () => ({
    alive: false, life: 0, maxLife: 1.4, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, s0: 0.6, spin: 0, spinRate: 0, frame: 0, warmth: 0.2
  }));
  const sparks = Array.from({ length: SPARK_POOL_CAPACITY }, () => ({
    alive: false, life: 0, maxLife: 0.6, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0
  }));
  let dustHead = 0, sparkHead = 0, aliveDust = 0, aliveSparks = 0;

  const emitDustPlume = ({ origin = { x: 0, y: 0.1, z: 0 }, radiusM = 1.2, massKg = 10000, impactSpeedMps = 4, count = 28 } = {}) => {
    const n = Math.min(DUST_POOL_CAPACITY, Math.max(4, Math.round(count)));
    const scaleBias = THREE.MathUtils.clamp(Math.cbrt(Math.max(1000, massKg) / 12000) * (0.65 + impactSpeedMps * 0.11), 0.5, 2.2);
    const ox = Number(origin.x) || 0, oy = Math.max(0.08, Number(origin.y) || 0.1), oz = Number(origin.z) || 0;
    for (let i = 0; i < n; i++) {
      const slot = dustHead; dustHead = (dustHead + 1) % DUST_POOL_CAPACITY;
      const d = dust[slot];
      const ang = (i / n) * Math.PI * 2 + (slot % 5) * 0.29;
      const ringR = Math.max(0.25, radiusM * 0.45) * (0.45 + (i % 4) * 0.22);
      const radSpd = (1.6 + (slot % 7) * 0.52) * scaleBias;
      d.alive = true; d.life = 0; d.maxLife = 1.05 + (slot % 5) * 0.24;
      d.x = ox + Math.cos(ang) * ringR; d.y = oy + 0.08 + (i % 3) * 0.12; d.z = oz + Math.sin(ang) * ringR;
      d.vx = Math.cos(ang) * radSpd; d.vy = (0.55 + (slot % 4) * 0.32) * scaleBias; d.vz = Math.sin(ang) * radSpd;
      d.s0 = (0.55 + (slot % 4) * 0.22) * scaleBias; d.spin = (slot % 6) * 1.04; d.spinRate = (slot % 2 ? 0.45 : -0.45);
      d.frame = slot & 3; d.warmth = Math.min(0.85, impactSpeedMps * 0.08);
    }
    dustMesh.visible = true;
  };

  const emitSparkBurst = ({ origin = { x: 0, y: 0.5, z: 0 }, count = 32, speedScale = 1 } = {}) => {
    const n = Math.min(SPARK_POOL_CAPACITY, Math.max(4, Math.round(count)));
    const sc = THREE.MathUtils.clamp(Number(speedScale) || 1, 0.4, 2.8);
    const ox = Number(origin.x) || 0, oy = Math.max(0.05, Number(origin.y) || 0.5), oz = Number(origin.z) || 0;
    for (let i = 0; i < n; i++) {
      const slot = sparkHead; sparkHead = (sparkHead + 1) % SPARK_POOL_CAPACITY;
      const p = sparks[slot];
      const ang = (i / n) * Math.PI * 2 + (slot % 7) * 0.23;
      const spd = (3.2 + (slot % 9) * 0.85) * sc;
      p.alive = true; p.life = 0; p.maxLife = 0.42 + (slot % 5) * 0.11;
      p.x = ox + Math.cos(ang) * 0.12; p.y = oy + 0.06; p.z = oz + Math.sin(ang) * 0.12;
      p.vx = Math.cos(ang) * spd; p.vy = (1.8 + (slot % 6) * 0.72) * sc; p.vz = Math.sin(ang) * spd;
    }
    sparkMesh.visible = true;
  };

  const step = (dt = 1 / 60, _cam = null, floorY = 0) => {
    const h = Math.min(0.05, Math.max(1 / 240, dt));
    let nextDust = 0, nextSparks = 0;

    if (dustMesh.visible) {
      const drag = Math.exp(-2.3 * h);
      for (let i = 0; i < DUST_POOL_CAPACITY; i++) {
        const d = dust[i];
        if (!d.alive) { dustMeta[i * 4 + 1] = 0; _scale.set(0, 0, 0); _m4.compose(_pos.set(0, -100, 0), _quat.identity(), _scale); dustMesh.setMatrixAt(i, _m4); continue; }
        d.life += h;
        if (d.life >= d.maxLife) { d.alive = false; dustMeta[i * 4 + 1] = 0; _scale.set(0, 0, 0); _m4.compose(_pos.set(0, -100, 0), _quat.identity(), _scale); dustMesh.setMatrixAt(i, _m4); continue; }
        nextDust += 1;
        d.vx *= drag; d.vz *= drag; d.vy = Math.max(-0.15, d.vy * 0.985 + 0.28 * h);
        d.x += d.vx * h; d.y = Math.max(floorY + 0.08, d.y + d.vy * h); d.z += d.vz * h; d.spin += d.spinRate * h;
        const t = d.life / d.maxLife;
        const s = d.s0 * (0.7 + t * 2.5);
        _pos.set(d.x, d.y, d.z); _scale.set(s, s, s);
        _m4.compose(_pos, _quat.identity(), _scale);
        dustMesh.setMatrixAt(i, _m4);
        dustMeta[i * 4] = d.frame;
        dustMeta[i * 4 + 1] = Math.sin(Math.min(1, t * 4) * Math.PI * 0.5) * (1 - t) * 0.62;
        dustMeta[i * 4 + 2] = d.warmth * (1 - t);
        dustMeta[i * 4 + 3] = d.spin;
      }
      dustMesh.instanceMatrix.needsUpdate = true; dustAttr.needsUpdate = true;
      dustMesh.visible = nextDust > 0;
    }

    if (sparkMesh.visible) {
      for (let i = 0; i < SPARK_POOL_CAPACITY; i++) {
        const p = sparks[i];
        if (!p.alive) { _scale.set(0, 0, 0); _m4.compose(_pos.set(0, -100, 0), _quat.identity(), _scale); sparkMesh.setMatrixAt(i, _m4); continue; }
        p.life += h;
        if (p.life >= p.maxLife) { p.alive = false; _scale.set(0, 0, 0); _m4.compose(_pos.set(0, -100, 0), _quat.identity(), _scale); sparkMesh.setMatrixAt(i, _m4); continue; }
        nextSparks += 1;
        p.vy += GRAVITY * h; p.x += p.vx * h; p.y += p.vy * h; p.z += p.vz * h;
        if (p.y < floorY + 0.02) {
          p.y = floorY + 0.02;
          p.vy = Math.abs(p.vy) * SPARK_RESTITUTION;
          p.vx *= SPARK_TANGENTIAL_DAMP; p.vz *= SPARK_TANGENTIAL_DAMP;
        }
        const spd = Math.hypot(p.vx, p.vy, p.vz);
        if (spd > 1e-4) { _dir.set(p.vx / spd, p.vy / spd, p.vz / spd); _quat.setFromUnitVectors(_fwd, _dir); }
        else { _quat.identity(); }
        const fade = 1 - p.life / p.maxLife;
        const stretch = THREE.MathUtils.clamp(spd * 0.08, 0.10, 0.72) * 5.0;
        _pos.set(p.x, p.y, p.z); _scale.set(fade, fade, stretch * fade);
        _m4.compose(_pos, _quat, _scale);
        sparkMesh.setMatrixAt(i, _m4);
        _hdrColor.setRGB(3.2 * (0.55 + 0.45 * fade), 1.65 * Math.pow(fade, 1.3), 0.38 * Math.pow(fade, 1.6));
        sparkMesh.setColorAt(i, _hdrColor);
      }
      sparkMesh.instanceMatrix.needsUpdate = true;
      if (sparkMesh.instanceColor) sparkMesh.instanceColor.needsUpdate = true;
      sparkMesh.visible = nextSparks > 0;
    }

    aliveDust = nextDust; aliveSparks = nextSparks;
    return aliveDust > 0 || aliveSparks > 0;
  };

  const reset = () => {
    for (let i = 0; i < DUST_POOL_CAPACITY; i++) dust[i].alive = false;
    for (let i = 0; i < SPARK_POOL_CAPACITY; i++) sparks[i].alive = false;
    dustMesh.visible = false; sparkMesh.visible = false; aliveDust = 0; aliveSparks = 0;
  };

  const dispose = () => {
    scene?.remove?.(dustMesh, sparkMesh);
    dustGeo.dispose(); dustMesh.material.dispose();
    sparkGeo.dispose(); sparkMat.dispose();
  };

  return {
    dustMesh, sparkMesh, emitDustPlume, emitSparkBurst, step, reset, dispose,
    getStats: () => ({ aliveDust, aliveSparks, drawCalls: (dustMesh.visible ? 1 : 0) + (sparkMesh.visible ? 1 : 0) })
  };
}

const _poolByScene = new WeakMap();

export function getOrCreateImpactVfxPool(scene) {
  if (!scene) return null;
  let pool = _poolByScene.get(scene);
  if (!pool) {
    pool = buildImpactVfxPool(scene);
    _poolByScene.set(scene, pool);
  }
  return pool;
}

export function stepImpactVfxPool(scene, dt = 1 / 60, camera = null, floorY = 0) {
  return _poolByScene.get(scene)?.step?.(dt, camera, floorY) ?? false;
}
