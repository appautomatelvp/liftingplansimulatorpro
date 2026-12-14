// @purpose: Sinh procedural texture PBR 3-octave fBm 256x256 siêu nhanh (<25ms, sơn phong hóa, dầu mỡ, chevron 45°, lưới sàn, cáp thép 6x36) an toàn headless Node
import * as THREE from 'three';

function hash2(x, y, seed) {
  const n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453123;
  return n - Math.floor(n);
}

function tileNoise(u, v, period, seed) {
  const x = u * period;
  const y = v * period;
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const ux = xf * xf * (3 - 2 * xf);
  const uy = yf * yf * (3 - 2 * yf);
  const x0 = ((xi % period) + period) % period;
  const y0 = ((yi % period) + period) % period;
  const x1 = (x0 + 1) % period;
  const y1 = (y0 + 1) % period;
  const a = hash2(x0, y0, seed);
  const b = hash2(x1, y0, seed);
  const c = hash2(x0, y1, seed);
  const d = hash2(x1, y1, seed);
  return (a + (b - a) * ux) * (1 - uy) + (c + (d - c) * ux) * uy;
}

export const STS_PBR_TEXTURE_SPEC = Object.freeze({ size: 256, octaves: 3 });

function fbmTile(u, v, basePeriod, seed, octaves = STS_PBR_TEXTURE_SPEC.octaves) {
  let val = 0;
  let amp = 0.5;
  let freq = basePeriod;
  for (let o = 0; o < octaves; o++) {
    val += tileNoise(u, v, freq, seed + o * 31) * amp;
    freq *= 2;
    amp *= 0.5;
  }
  return val;
}

export function createCanvasTex(canvas, isSRGB = true, repX = 1, repY = 1) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repX, repY);
  tex.anisotropy = 4;
  tex.colorSpace = isSRGB ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeCanvas(w, h) {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  if (!c || typeof c.getContext !== 'function') return null;
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  if (!ctx || typeof ctx.fillRect !== 'function') return null;
  return { c, ctx };
}

export function generateWeatheredPBRMaps(baseHex, opts = {}) {
  const size = opts.size ?? 256;
  const aWrap = makeCanvas(size, size);
  const rWrap = makeCanvas(size, size);
  const bWrap = makeCanvas(size, size);
  if (!aWrap || !rWrap || !bWrap) return { map: null, roughnessMap: null, bumpMap: null };

  const seed = opts.seed ?? 17;
  const grimeStr = opts.grime ?? 0.35;
  const greaseMode = !!opts.grease;
  const scuffStr = opts.scuff ?? 0.18;
  const hexInt = parseInt(String(baseHex).replace('#', ''), 16);
  const r0 = (hexInt >> 16) & 255;
  const g0 = (hexInt >> 8) & 255;
  const b0 = hexInt & 255;

  const imgA = aWrap.ctx.createImageData?.(size, size);
  const imgR = rWrap.ctx.createImageData?.(size, size);
  const imgB = bWrap.ctx.createImageData?.(size, size);
  if (!imgA?.data || !imgR?.data || !imgB?.data) return { map: null, roughnessMap: null, bumpMap: null };

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const idx = (y * size + x) * 4;
      const cloud = fbmTile(u, v, 6, seed);
      const fine = fbmTile(u, v, 24, seed + 101);
      const chip = fbmTile(u, v, 32, seed + 211);

      let r = r0;
      let g = g0;
      let b = b0;
      let rough = 0.42 + (cloud - 0.5) * 0.24 + (fine - 0.5) * 0.12;
      let bump = 128 + (fine - 0.5) * 34;

      const dust = Math.max(0, cloud - 0.52) * 1.45 * grimeStr;
      r = r * (1 - dust * 0.45) + 92 * dust * 0.45;
      g = g * (1 - dust * 0.45) + 86 * dust * 0.45;
      b = b * (1 - dust * 0.45) + 78 * dust * 0.45;
      rough += dust * 0.35;

      if (greaseMode) {
        const smear = fbmTile(u * 0.5, v * 2.2, 8, seed + 409);
        const oilMask = Math.max(0, smear - 0.48) * 1.9;
        if (oilMask > 0.02) {
          const t = Math.min(0.88, oilMask);
          r = r * (1 - t) + 26 * t;
          g = g * (1 - t) + 21 * t;
          b = b * (1 - t) + 17 * t;
          rough = rough * (1 - t) + 0.24 * t;
        }
      }

      if (chip > 0.77 - scuffStr * 0.12 && fine > 0.55) {
        const ct = Math.min(1, (chip - (0.77 - scuffStr * 0.12)) * 9);
        r = r * (1 - ct) + 56 * ct;
        g = g * (1 - ct) + 60 * ct;
        b = b * (1 - ct) + 66 * ct;
        rough = rough * (1 - ct) + 0.32 * ct;
        bump -= ct * 38;
      }

      imgA.data[idx] = Math.max(0, Math.min(255, r));
      imgA.data[idx + 1] = Math.max(0, Math.min(255, g));
      imgA.data[idx + 2] = Math.max(0, Math.min(255, b));
      imgA.data[idx + 3] = 255;

      const rv = Math.max(25, Math.min(245, Math.round(rough * 255)));
      imgR.data[idx] = imgR.data[idx + 1] = imgR.data[idx + 2] = rv;
      imgR.data[idx + 3] = 255;

      const bv = Math.max(0, Math.min(255, Math.round(bump)));
      imgB.data[idx] = imgB.data[idx + 1] = imgB.data[idx + 2] = bv;
      imgB.data[idx + 3] = 255;
    }
  }

  aWrap.ctx.putImageData(imgA, 0, 0);
  rWrap.ctx.putImageData(imgR, 0, 0);
  bWrap.ctx.putImageData(imgB, 0, 0);
  return {
    map: createCanvasTex(aWrap.c, true, 1, 1),
    roughnessMap: createCanvasTex(rWrap.c, false, 1, 1),
    bumpMap: createCanvasTex(bWrap.c, false, 1, 1)
  };
}

export function createChevronTexture() {
  const s = 256;
  const wrap = makeCanvas(s, s);
  if (!wrap) return null;
  const g = wrap.ctx;
  g.fillStyle = '#E69E0C';
  g.fillRect(0, 0, s, s);
  g.fillStyle = '#141518';
  const step = 32;
  for (let i = -s; i < s * 2; i += step * 2) {
    g.beginPath();
    g.moveTo(i, 0);
    g.lineTo(i + step, 0);
    g.lineTo(i + step - s, s);
    g.lineTo(i - s, s);
    g.closePath();
    g.fill();
  }
  for (let k = 0; k < 120; k++) {
    const px = hash2(k, 1, 91) * s;
    const py = hash2(k, 2, 91) * s;
    const pr = 2 + hash2(k, 3, 91) * 9;
    g.fillStyle = `rgba(32, 26, 20, ${0.03 + hash2(k, 4, 91) * 0.06})`;
    g.beginPath();
    g.arc(px, py, pr, 0, Math.PI * 2);
    g.fill();
  }
  return createCanvasTex(wrap.c, true, 1, 1);
}

export function createGratingTexture() {
  const s = 256;
  const wrap = makeCanvas(s, s);
  if (!wrap) return null;
  const g = wrap.ctx;
  g.fillStyle = '#2b323c';
  g.fillRect(0, 0, s, s);
  g.strokeStyle = '#64748b';
  g.lineWidth = 4;
  for (let i = 0; i <= s; i += 16) {
    g.beginPath(); g.moveTo(i, 0); g.lineTo(i, s); g.stroke();
    g.beginPath(); g.moveTo(0, i); g.lineTo(s, i); g.stroke();
  }
  g.fillStyle = '#0f172a';
  for (let y = 4; y < s; y += 16) {
    for (let x = 4; x < s; x += 16) g.fillRect(x, y, 8, 8);
  }
  return createCanvasTex(wrap.c, true, 6, 3);
}

export function createWireRopeMaps() {
  const s = 256;
  const aWrap = makeCanvas(s, s);
  const bWrap = makeCanvas(s, s);
  if (!aWrap || !bWrap) return { map: null, bumpMap: null };
  const gA = aWrap.ctx;
  const gB = bWrap.ctx;
  gA.fillStyle = '#242933';
  gA.fillRect(0, 0, s, s);
  gB.fillStyle = '#505050';
  gB.fillRect(0, 0, s, s);

  const strands = 8;
  const pitch = s / strands;
  for (let i = -strands; i < strands * 2; i++) {
    const x0 = i * pitch;
    const gradA = gA.createLinearGradient(x0, 0, x0 + pitch * 0.85, 0);
    gradA.addColorStop(0.0, '#14181f');
    gradA.addColorStop(0.35, '#596373');
    gradA.addColorStop(0.55, '#8c97a8');
    gradA.addColorStop(0.80, '#3a424f');
    gradA.addColorStop(1.0, '#14181f');
    gA.strokeStyle = gradA;
    gA.lineWidth = pitch * 0.72;
    gA.beginPath(); gA.moveTo(x0, 0); gA.lineTo(x0 + s * 0.5, s); gA.stroke();

    gB.strokeStyle = '#dcdcdc';
    gB.lineWidth = pitch * 0.54;
    gB.beginPath(); gB.moveTo(x0, 0); gB.lineTo(x0 + s * 0.5, s); gB.stroke();
  }
  return { map: createCanvasTex(aWrap.c, true, 2, 18), bumpMap: createCanvasTex(bWrap.c, false, 2, 18) };
}
