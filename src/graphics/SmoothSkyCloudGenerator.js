// @purpose: Sinh & cache texture FBM mây bầu trời tuần hoàn không vệt nối (uCloudNoiseMap) & sprite mây gió biên alpha=0 cho HorizonSkyDome và weather_fx
const _skyNoiseCache = new Map();
const _windCloudCache = new Map();

function fadeQuintic(t) {
  return t * t * t * (t * (t * 6 - 15) + 10);
}

function hashGridAngle(ix, iy, seed) {
  let h = (ix * 374761393 + iy * 668265263 + seed * 1442695041) | 0;
  h = ((h ^ (h >>> 13)) * 1274126177) | 0;
  return (((h ^ (h >>> 16)) >>> 0) / 4294967296) * Math.PI * 2;
}

function periodicGradNoise2D(u, v, periodX, periodY, seed) {
  const px = u * periodX;
  const py = v * periodY;
  const x0 = Math.floor(px);
  const y0 = Math.floor(py);
  const fx = px - x0;
  const fy = py - y0;
  const ix0 = ((x0 % periodX) + periodX) % periodX;
  const iy0 = ((y0 % periodY) + periodY) % periodY;
  const ix1 = (ix0 + 1) % periodX;
  const iy1 = (iy0 + 1) % periodY;

  const dotCorner = (ix, iy, dx, dy) => {
    const a = hashGridAngle(ix, iy, seed);
    return Math.cos(a) * dx + Math.sin(a) * dy;
  };

  const n00 = dotCorner(ix0, iy0, fx, fy);
  const n10 = dotCorner(ix1, iy0, fx - 1, fy);
  const n01 = dotCorner(ix0, iy1, fx, fy - 1);
  const n11 = dotCorner(ix1, iy1, fx - 1, fy - 1);

  const ux = fadeQuintic(fx);
  const uy = fadeQuintic(fy);
  const nx0 = n00 + (n10 - n00) * ux;
  const nx1 = n01 + (n11 - n01) * ux;
  return nx0 + (nx1 - nx0) * uy; // ~[-0.75, 0.75]
}

// Integer unimodular torus skew transforms preserve exact 0==1 periodicity while breaking X/Y grid alignment.
function sampleToroidalFbm(u, v, baseFreq, octaves, seed, { billow = false, stretchY = 1, maxPeriod = 128 } = {}) {
  let sum = 0;
  let amp = 0.5;
  let norm = 0;
  let freq = baseFreq;
  let su = u;
  let sv = v;
  for (let o = 0; o < octaves; o++) {
    if (freq * stretchY > maxPeriod) break;
    const tu = su + sv * (o % 2 === 0 ? 1 : -1);
    const tv = sv + tu * (o % 2 === 1 ? 1 : 0);
    let n = periodicGradNoise2D(tu, tv, freq, freq * stretchY, seed + o * 97);
    if (billow) {
      const scaled = n * 1.38;
      n = 1.0 - Math.sqrt(scaled * scaled + 0.025);
    } else n = n * 0.65 + 0.5;
    sum += Math.max(0, Math.min(1, n)) * amp;
    norm += amp;
    amp *= 0.5;
    freq *= 2;
    const nextU = su + 0.37;
    sv = sv + 0.61;
    su = nextU;
  }
  return Math.max(0, Math.min(1, norm > 0 ? sum / norm : 0));
}

/**
 * Creates (and caches) a seamless tileable 2D cloud noise DataTexture (RGBA):
 * R = soft multi-octave cumulus FBM, G = high-frequency edge erosion,
 * B = wispy cirrus FBM, A = smooth macro weather coverage mask.
 */
export function getOrCreateSkyCloudNoiseTexture(THREE, size = 512) {
  if (!THREE) return null;
  const s = Math.max(64, Math.min(1024, Number(size) || 512));
  const cached = _skyNoiseCache.get(s);
  if (cached) return cached;

  const maxPeriod = Math.max(8, Math.floor(s / 4));
  const data = new Uint8Array(s * s * 4);
  for (let y = 0; y < s; y++) {
    const v = y / s;
    for (let x = 0; x < s; x++) {
      const u = x / s;
      const cumulus = sampleToroidalFbm(u, v, 4, 5, 11, { billow: true, stretchY: 1, maxPeriod });
      const erosion = sampleToroidalFbm(u + 0.19, v + 0.43, 8, 4, 37, { billow: false, stretchY: 1, maxPeriod });
      const cirrus = sampleToroidalFbm(u + 0.53, v + 0.27, 3, 3, 73, { billow: false, stretchY: 2, maxPeriod });
      const coverage = sampleToroidalFbm(u + 0.11, v + 0.71, 2, 3, 109, { billow: false, stretchY: 1, maxPeriod });
      const idx = (y * s + x) * 4;
      data[idx] = Math.round(cumulus * 255);
      data[idx + 1] = Math.round(erosion * 255);
      data[idx + 2] = Math.round(cirrus * 255);
      data[idx + 3] = Math.round(coverage * 255);
    }
  }

  const tex = new THREE.DataTexture(data, s, s, THREE.RGBAFormat, THREE.UnsignedByteType);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.NoColorSpace;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  tex.userData = { ...(tex.userData || {}), isSmoothCloudNoise: true, size: s };
  _skyNoiseCache.set(s, tex);
  return tex;
}

/**
 * Creates (and caches) a high-res mipmapped drifting wind-cloud sprite texture whose outer border
 * fades strictly to alpha === 0 inside radius <= 0.44 * size (zero square card edges).
 */
export function getSmoothWindCloudTexture(THREE, size = 512) {
  if (!THREE) return null;
  const s = Math.max(64, Math.min(1024, Number(size) || 512));
  const cached = _windCloudCache.get(s);
  if (cached) return cached;

  let tex = null;
  if (typeof document !== 'undefined') {
    const cvs = document.createElement('canvas');
    cvs.width = s;
    cvs.height = s;
    const g = cvs.getContext?.('2d');
    if (g) {
      const half = s * 0.5;
      g.clearRect(0, 0, s, s);
      const lobes = [
        [0.0, 0.0, 0.25, 0.88],
        [-0.14, 0.03, 0.18, 0.78],
        [0.14, 0.02, 0.19, 0.78],
        [-0.06, -0.10, 0.16, 0.74],
        [0.07, -0.09, 0.17, 0.74],
        [-0.19, 0.06, 0.12, 0.58],
        [0.19, 0.05, 0.13, 0.58]
      ];
      for (const [ox, oy, rad, alpha] of lobes) {
        const cx = half + ox * s;
        const cy = half + oy * s;
        const r = rad * s;
        const grd = g.createRadialGradient(cx, cy, r * 0.06, cx, cy, r);
        grd.addColorStop(0.0, `rgba(255, 255, 255, ${alpha})`);
        grd.addColorStop(0.45, `rgba(248, 250, 252, ${alpha * 0.52})`);
        grd.addColorStop(1.0, 'rgba(241, 245, 249, 0.0)');
        g.fillStyle = grd;
        g.beginPath();
        g.arc(cx, cy, r, 0, Math.PI * 2);
        g.fill();
      }
      g.globalCompositeOperation = 'destination-in';
      const mask = g.createRadialGradient(half, half, s * 0.12, half, half, s * 0.43);
      mask.addColorStop(0.0, 'rgba(255, 255, 255, 1.0)');
      mask.addColorStop(0.62, 'rgba(255, 255, 255, 0.58)');
      mask.addColorStop(1.0, 'rgba(255, 255, 255, 0.0)');
      g.fillStyle = mask;
      g.fillRect(0, 0, s, s);
      g.globalCompositeOperation = 'source-over';
      tex = new THREE.CanvasTexture(cvs);
    }
  }

  if (!tex) {
    const data = new Uint8Array(s * s * 4);
    const half = (s - 1) * 0.5;
    for (let y = 0; y < s; y++) {
      for (let x = 0; x < s; x++) {
        const dx = (x - half) / (s * 0.43);
        const dy = (y - half) / (s * 0.43);
        const d = Math.hypot(dx, dy);
        const edge = d >= 1.0 ? 0.0 : fadeQuintic(1.0 - d);
        const fbm = sampleToroidalFbm(x / s, y / s, 3, 4, 55, { billow: true });
        const a = Math.max(0, Math.min(1, edge * (0.45 + 0.55 * fbm)));
        const idx = (y * s + x) * 4;
        data[idx] = 248;
        data[idx + 1] = 250;
        data[idx + 2] = 252;
        data[idx + 3] = Math.round(a * 255);
      }
    }
    tex = new THREE.DataTexture(data, s, s, THREE.RGBAFormat, THREE.UnsignedByteType);
  }

  tex.colorSpace = THREE.SRGBColorSpace;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  tex.userData = { ...(tex.userData || {}), isSmoothWindCloud: true, size: s };
  _windCloudCache.set(s, tex);
  return tex;
}
