// @purpose: Dựng mặt bãi cảng bê tông đúc tấm lớn PBR đa tầng (khe co giãn nhựa đường, nhám đá vi mô, vệt lốp đôi, dầu loang nhẹ, vạch sơn vàng khu vực cẩu, vũng nước mưa phản chiếu khi rain > 0), hạ lưới fwidth <= 0.10 ở 3D & đẩy sương mù > 80m
import { makeCanvas } from './pbr/ProceduralTextures.js';

export const PORT_FOG_MIN_NEAR_M = 86;
export const PORT_FOG_MIN_FAR_M = 255;
export const TECH_GRID_3D_REALISTIC_OPACITY = 0.085;
export const SELECTIVE_BLOOM_MIN_THRESHOLD = 0.92;

function createDeterministicRng(seed = 92041) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const _cachedQuayMapsBySize = new Map();

/**
 * Generates deterministic multi-layer PBR Port Quay Concrete Slab maps (Base, Normal, Roughness, AO):
 * - Neutral cement-grey cast concrete slabs (#737b84 / #6b737c — zero orange/brown tint)
 * - 4x4 expansion joints filled with dark bitumen/asphalt mastic sealant (#22262c)
 * - Micro-aggregate normal & roughness grain + subtle twin-tire rubber tracks & light oil stains
 * - Weathered industrial yellow crane-zone boundary stripe + low-roughness puddle basins for rain reflection
 */
export function buildPortQuayConcreteMaps(size = 1024) {
  const s = Math.max(256, Number(size) || 1024);
  if (_cachedQuayMapsBySize.has(s)) return _cachedQuayMapsBySize.get(s);
  const rng = createDeterministicRng(20260920);
  const cvsBase = makeCanvas(s, s), ctxBase = cvsBase.getContext('2d');
  const cvsNorm = makeCanvas(s, s), ctxNorm = cvsNorm.getContext('2d');
  const cvsRough = makeCanvas(s, s), ctxRough = cvsRough.getContext('2d');
  const cvsAO = makeCanvas(s, s), ctxAO = cvsAO.getContext('2d');

  // 1. Neutral cured marine cement base (#444c56 physical reflectance -> rich mid-grey concrete under HDR sun + ACES)
  ctxBase.fillStyle = '#444c56';
  ctxBase.fillRect(0, 0, s, s);
  ctxRough.fillStyle = 'rgb(232, 232, 232)';
  ctxRough.fillRect(0, 0, s, s);
  ctxAO.fillStyle = 'rgb(250, 250, 250)';
  ctxAO.fillRect(0, 0, s, s);
  ctxNorm.fillStyle = 'rgb(128, 128, 255)';
  ctxNorm.fillRect(0, 0, s, s);

  // 2. 4x4 Cast Concrete Slabs (~6.0m x 6.0m each at repeat=7.5 over 180m UV span) with cured slab tonal variation
  const gridN = 4;
  const slab = s / gridN;
  for (let gx = 0; gx < gridN; gx++) {
    for (let gy = 0; gy < gridN; gy++) {
      const tone = ((gx * 3 + gy * 5) % 4) - 1.5;
      ctxBase.fillStyle = tone > 0
        ? `rgba(241, 245, 249, ${(tone * 0.032).toFixed(3)})`
        : `rgba(15, 23, 42, ${(-tone * 0.042).toFixed(3)})`;
      ctxBase.fillRect(gx * slab, gy * slab, slab, slab);
    }
  }

  // 3. Weathered troweled cement mottling & shallow puddle basins (smoother roughness in basins)
  for (let i = 0; i < 42; i++) {
    const bx = rng() * s, by = rng() * s, br = s * (0.045 + rng() * 0.11);
    const isBasin = i < 10;
    const gBase = ctxBase.createRadialGradient(bx, by, br * 0.1, bx, by, br);
    gBase.addColorStop(0, isBasin ? 'rgba(62, 70, 82, 0.085)' : (i % 2 === 0 ? 'rgba(255,255,255,0.035)' : 'rgba(30,41,59,0.045)'));
    gBase.addColorStop(1, 'rgba(0,0,0,0)');
    ctxBase.fillStyle = gBase;
    ctxBase.beginPath(); ctxBase.arc(bx, by, br, 0, Math.PI * 2); ctxBase.fill();

    if (isBasin) {
      // Puddle depressions carry much lower roughness (~0.18-0.30 in map) so wet mode gleams like water
      const gRough = ctxRough.createRadialGradient(bx, by, br * 0.08, bx, by, br);
      gRough.addColorStop(0, 'rgba(52, 52, 52, 0.72)');
      gRough.addColorStop(1, 'rgba(226, 226, 226, 0)');
      ctxRough.fillStyle = gRough;
      ctxRough.beginPath(); ctxRough.arc(bx, by, br, 0, Math.PI * 2); ctxRough.fill();
    }
  }

  // 4. Dual-tire heavy trailer rubber tracks & subtle hydraulic oil drips along haulage lane
  for (const laneY of [s * 0.27, s * 0.31, s * 0.69, s * 0.73]) {
    ctxBase.fillStyle = 'rgba(16, 20, 26, 0.19)';
    ctxBase.fillRect(0, laneY - s * 0.012, s, s * 0.024);
    ctxRough.fillStyle = 'rgba(145, 145, 145, 0.42)';
    ctxRough.fillRect(0, laneY - s * 0.012, s, s * 0.024);
  }
  for (let o = 0; o < 7; o++) {
    const ox = (0.1 + rng() * 0.8) * s, oy = (o % 2 === 0 ? 0.29 : 0.71) * s + (rng() - 0.5) * s * 0.05;
    const orad = s * (0.014 + rng() * 0.022);
    const og = ctxBase.createRadialGradient(ox, oy, 1, ox, oy, orad);
    og.addColorStop(0, 'rgba(12, 16, 22, 0.28)');
    og.addColorStop(1, 'rgba(12, 16, 22, 0)');
    ctxBase.fillStyle = og;
    ctxBase.beginPath(); ctxBase.arc(ox, oy, orad, 0, Math.PI * 2); ctxBase.fill();
  }

  // 5. Weathered Industrial Yellow Crane-Zone Safety Border Line (naturally chipped)
  const stripeY = Math.round(s * 0.506);
  const stripeH = Math.max(5, Math.round(s * 0.012));
  ctxBase.fillStyle = 'rgba(228, 164, 20, 0.84)';
  ctxBase.fillRect(0, stripeY, s, stripeH);
  ctxBase.fillStyle = '#444c56';
  for (let c = 0; c < 64; c++) {
    ctxBase.globalAlpha = 0.22 + rng() * 0.45;
    ctxBase.fillRect(rng() * s, stripeY + (rng() - 0.2) * stripeH, s * (0.004 + rng() * 0.014), stripeH * 0.7);
  }
  ctxBase.globalAlpha = 1.0;

  // 6. Micro-aggregate stone grit in Base, Normal & Roughness via direct pixel pass
  const imgB = ctxBase.getImageData(0, 0, s, s);
  const imgN = ctxNorm.getImageData(0, 0, s, s);
  const imgR = ctxRough.getImageData(0, 0, s, s);
  if (imgB?.data?.length === s * s * 4 && imgN?.data?.length === imgB.data.length) {
    const dB = imgB.data, dN = imgN.data, dR = imgR.data;
    let hPrev = 0;
    for (let p = 0; p < dB.length; p += 4) {
      const n = (rng() - 0.5) * 16;
      dB[p] = Math.max(0, Math.min(255, dB[p] + n));
      dB[p + 1] = Math.max(0, Math.min(255, dB[p + 1] + n));
      dB[p + 2] = Math.max(0, Math.min(255, dB[p + 2] + n));
      dR[p] = dR[p + 1] = dR[p + 2] = Math.max(28, Math.min(250, dR[p] + n * 1.1));
      const dh = n - hPrev;
      hPrev = n;
      dN[p] = Math.max(85, Math.min(170, Math.round(128 + dh * 1.35)));
      dN[p + 1] = Math.max(85, Math.min(170, Math.round(128 + (rng() - 0.5) * 20)));
      dN[p + 2] = 248;
      dN[p + 3] = 255;
    }
    ctxBase.putImageData(imgB, 0, 0);
    ctxNorm.putImageData(imgN, 0, 0);
    ctxRough.putImageData(imgR, 0, 0);
  }

  // 7. Dark Asphalt/Bitumen Expansion Joints with recessed normal bevel & AO groove
  const jointW = Math.max(4, Math.round(s * 0.0065));
  for (let g = 0; g < gridN; g++) {
    const pos = Math.round(g * slab);
    ctxBase.fillStyle = '#151920'; ctxBase.fillRect(pos, 0, jointW, s); ctxBase.fillRect(0, pos, s, jointW);
    ctxAO.fillStyle = 'rgb(96, 96, 96)'; ctxAO.fillRect(pos, 0, jointW + 1, s); ctxAO.fillRect(0, pos, s, jointW + 1);
    ctxRough.fillStyle = 'rgb(115, 115, 115)'; ctxRough.fillRect(pos, 0, jointW, s); ctxRough.fillRect(0, pos, s, jointW);
    ctxNorm.fillStyle = 'rgb(92, 128, 235)'; ctxNorm.fillRect(pos, 0, 1, s);
    ctxNorm.fillStyle = 'rgb(164, 128, 235)'; ctxNorm.fillRect(pos + jointW, 0, 1, s);
    ctxNorm.fillStyle = 'rgb(128, 92, 235)'; ctxNorm.fillRect(0, pos, s, 1);
    ctxNorm.fillStyle = 'rgb(128, 164, 235)'; ctxNorm.fillRect(0, pos + jointW, s, 1);
  }
  const result = { cvsBase, cvsNorm, cvsRough, cvsAO };
  _cachedQuayMapsBySize.set(s, result);
  return result;
}

/**
 * Creates the multi-layer PBR Concrete Port Quay material with 16x Anisotropy & rain-puddle support.
 */
let _cachedQuayCanvases = null;

export function createPortQuayPbrMaterial(THREE, { maxAnisotropy = 16, repeat = 7.5, rainMmH = 0 } = {}) {
  const aniso = Math.max(1, Math.min(16, Number(maxAnisotropy) || 16));
  const { cvsBase, cvsNorm, cvsRough, cvsAO } = _cachedQuayCanvases || (_cachedQuayCanvases = buildPortQuayConcreteMaps(1024));

  const mkTex = (cvs, srgb) => {
    const t = new THREE.CanvasTexture(cvs);
    t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeat, repeat);
    t.anisotropy = aniso;
    t.generateMipmaps = true;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.magFilter = THREE.LinearFilter;
    return t;
  };

  const mat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: mkTex(cvsBase, true),
    normalMap: mkTex(cvsNorm, false),
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughnessMap: mkTex(cvsRough, false),
    roughness: 0.90,
    metalness: 0.05,
    aoMap: mkTex(cvsAO, false),
    aoMapIntensity: 0.92,
    envMapIntensity: 0.72
  });
  mat.name = 'PortQuayConcretePBR';
  mat.userData.isPortQuayPbr = true;
  syncPortQuayRainWetness(mat, rainMmH);
  return mat;
}

/**
 * Dynamically modulates concrete darkening & reflective puddle sheen when rain > 0 mm/h
 * without recompiling shaders or regenerating 1024px textures.
 */
export function syncPortQuayRainWetness(material, rainMmH = 0) {
  if (!material) return { wetFactor: 0, roughness: 0 };
  const wet = Math.max(0, Math.min(1, (Number(rainMmH) || 0) / 28));
  if (Math.abs((material.userData?._lastWetFactor ?? -1) - wet) < 0.008) {
    return { wetFactor: wet, roughness: material.roughness };
  }
  if (material.userData) material.userData._lastWetFactor = wet;
  // Dry cured concrete = 0.90 matte; wet rain puddles = 0.16 mirror-sheen reflecting sky & floodlights
  material.roughness = 0.90 - wet * 0.74;
  material.metalness = 0.05 + wet * 0.14;
  material.envMapIntensity = 0.72 + wet * 1.15;
  if (material.color?.setRGB) {
    const c = 1.0 - wet * 0.26;
    material.color.setRGB(c * 0.98, c * 0.99, c);
  }
  return { wetFactor: wet, roughness: material.roughness, envMapIntensity: material.envMapIntensity };
}

/**
 * Dims fwidth grid to <= 0.10 in realistic 3D mode while preserving full clarity
 * in Light Blueprint ('light' / 'print_plan'), 2D CAD orthographic view, or Elevation Ruler mode.
 */
export function resolveTechGrid3DOpacity({ themeKey = 'quay', is2dCad = false, showRuler = false } = {}) {
  if (themeKey === 'light' || is2dCad || showRuler) return 0.64;
  if (themeKey === 'dark') return 0.10;
  return TECH_GRID_3D_REALISTIC_OPACITY;
}

/**
 * Pushes fog start strictly beyond 80 m (0..80 m 100% crystal-clear working zone, soft horizon blend >= 86 m)
 * and eliminates muddy orange/brown haze on daytime/realtime port presets.
 */
export function sanitizeCrystalClearPortAtmosphere(cfg, presetId = 'industrial_daylight') {
  if (!cfg) return cfg;
  const near = Math.max(PORT_FOG_MIN_NEAR_M, Number(cfg.near) || PORT_FOG_MIN_NEAR_M);
  const far = Math.max(PORT_FOG_MIN_FAR_M, Number(cfg.far) || PORT_FOG_MIN_FAR_M, near + 145);
  const clean = { ...cfg, near, far };
  // Eliminate murky orange/peach wash (0xdfbaa0 / 0xd9b08c) when running default daytime/port presets
  if (presetId !== 'sunset' && presetId !== 'dark_studio' && presetId !== 'night' && presetId !== 'print_plan') {
    if (clean.fog === 0xdfbaa0 || clean.fog === 0xd9b08c) {
      clean.fog = 0xd2e4f4;
      clean.haze = Math.min(0.20, Number(clean.haze) || 0.20);
    }
  }
  return clean;
}
