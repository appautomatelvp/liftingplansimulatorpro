// @purpose: Dựng mặt bãi cảng bê tông tự nhiên PBR không lặp ô (ủy quyền NaturalQuaySurfaceMaps), nhám lì khi khô, phản chiếu vũng nước khi mưa > 0, hạ lưới 3D <= 0.08 & đẩy sương mù > 80m
import {
  buildNaturalQuaySurfaceMaps,
  attachNaturalQuayMacroShader,
  syncPortQuayGeologyStyle
} from './pbr/NaturalQuaySurfaceMaps.js';

export const PORT_FOG_MIN_NEAR_M = 240;
export const PORT_FOG_MIN_FAR_M = 1020;
export const TECH_GRID_3D_REALISTIC_OPACITY = 0.072;
export const SELECTIVE_BLOOM_MIN_THRESHOLD = 0.92;

/** Builds deterministic Natural Port Quay Concrete maps (cached by texture size). */
export function buildPortQuayConcreteMaps(size = 1024) {
  return buildNaturalQuaySurfaceMaps(size);
}

let _cachedQuayCanvases = null;

/** Creates multi-layer PBR Concrete Port Quay material with 16x Anisotropy, zero dry glare & world-space macro breakup. */
export function createPortQuayPbrMaterial(THREE, { maxAnisotropy = 16, repeat = 7.5, rainMmH = 0 } = {}) {
  const aniso = Math.max(1, Math.min(16, Number(maxAnisotropy) || 16));
  const { cvsBase, cvsNorm, cvsRough, cvsAO } = _cachedQuayCanvases || (_cachedQuayCanvases = buildPortQuayConcreteMaps(1024));

  const mkTex = (cvs, srgb) => {
    const t = new THREE.CanvasTexture(cvs);
    t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeat, repeat);
    t.anisotropy = aniso;
    t.userData = { _lockedAniso: aniso };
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
    metalness: 0.0,
    aoMap: mkTex(cvsAO, false),
    aoMapIntensity: 0.85,
    envMapIntensity: 0.26
  });
  mat.name = 'PortQuayConcretePBR';
  mat.userData.isPortQuayPbr = true;
  attachNaturalQuayMacroShader(mat);
  if (mat.userData.quayUniforms?.uQuayGeologyTint && THREE.Vector3) {
    mat.userData.quayUniforms.uQuayGeologyTint.value = new THREE.Vector3(1, 1, 1);
  }
  syncPortQuayRainWetness(mat, rainMmH);
  return mat;
}

/** Dynamically modulates concrete darkening & rain-only puddle sheen without recompiling shaders. */
export function syncPortQuayRainWetness(material, rainMmH = 0) {
  if (!material) return { wetFactor: 0, roughness: 0 };
  const wet = Math.max(0, Math.min(1, (Number(rainMmH) || 0) / 28));
  if (Math.abs((material.userData?._lastWetFactor ?? -1) - wet) < 0.008) {
    return { wetFactor: wet, roughness: material.roughness };
  }
  if (material.userData) material.userData._lastWetFactor = wet;
  // Dry cured concrete = matte 0.90 (0.0 metalness, 0.26 IBL); rain > 0 activates wet puddle sheen
  material.roughness = 0.90 - wet * 0.72;
  material.metalness = wet * 0.08;
  material.envMapIntensity = 0.26 + wet * 1.56;
  if (material.userData?.quayUniforms?.uQuayWetness) {
    material.userData.quayUniforms.uQuayWetness.value = wet;
  }
  if (material.color?.setRGB) {
    const c = 1.0 - wet * 0.24;
    material.color.setRGB(c * 0.99, c * 0.995, c);
  }
  return { wetFactor: wet, roughness: material.roughness, envMapIntensity: material.envMapIntensity };
}

/** Dims fwidth grid to <= 0.10 in realistic 3D mode while preserving full clarity in Light/2D CAD/Ruler. */
export function resolveTechGrid3DOpacity({ themeKey = 'quay', is2dCad = false, showRuler = false } = {}) {
  if (themeKey === 'light' || is2dCad || showRuler) return 0.64;
  if (themeKey === 'dark') return 0.10;
  return TECH_GRID_3D_REALISTIC_OPACITY;
}

/** Pushes fog start strictly beyond 80 m and removes muddy orange/peach haze on port daylight presets. */
export function sanitizeCrystalClearPortAtmosphere(cfg, presetId = 'industrial_daylight') {
  if (!cfg) return cfg;
  const near = Math.max(PORT_FOG_MIN_NEAR_M, Number(cfg.near) || PORT_FOG_MIN_NEAR_M);
  const far = Math.max(PORT_FOG_MIN_FAR_M, Number(cfg.far) || PORT_FOG_MIN_FAR_M, near + 720);
  const clean = { ...cfg, near, far };
  if (presetId !== 'sunset' && presetId !== 'dark_studio' && presetId !== 'night' && presetId !== 'print_plan') {
    if (clean.fog === 0xdfbaa0 || clean.fog === 0xd9b08c) {
      clean.fog = 0xd2e4f4;
      clean.haze = Math.min(0.20, Number(clean.haze) || 0.20);
    }
  }
  return clean;
}

export { syncPortQuayGeologyStyle };
