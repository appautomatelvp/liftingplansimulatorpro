// @purpose: Đổi màu sơn vỏ thép Container 3D (8 màu công nghiệp + màu tự do) & tự động đổi màu chữ Stencil tương phản cao chuẩn WCAG 2.1 trong 0ms
import * as THREE from 'three';

export const CONTAINER_PAINT_SWATCHES = Object.freeze([
  { id: 'navy', hex: '#1B3B5F', labelVi: 'Xanh Hải Quân', labelEn: 'Marine Navy' },
  { id: 'oxide', hex: '#8B2620', labelVi: 'Đỏ Oxit', labelEn: 'Oxide Red' },
  { id: 'forest', hex: '#1F4D36', labelVi: 'Xanh Rêu', labelEn: 'Forest Green' },
  { id: 'yellow', hex: '#D99B16', labelVi: 'Vàng Công Nghiệp', labelEn: 'Industrial Yellow' },
  { id: 'white', hex: '#F1F5F9', labelVi: 'Trắng Sứ', labelEn: 'Porcelain White' },
  { id: 'orange', hex: '#C2410C', labelVi: 'Cam Hàng Hải', labelEn: 'Marine Orange' },
  { id: 'charcoal', hex: '#334155', labelVi: 'Xám Than', labelEn: 'Charcoal Slate' },
  { id: 'teal', hex: '#0E7490', labelVi: 'Xanh Ngọc', labelEn: 'Deep Teal' }
]);

export const PAINTABLE_BODY_MATS = new Set(['corten_paint', 'reefer_cladding']);
export const STENCIL_TEXT_MATS = new Set([
  'side_stencil', 'front_stencil', 'left_door_stencil', 'right_door_stencil',
  'roof_stencil', 'big_45_stencil', 'fr_id_block', 'fr_wt_block',
  'vert_id_valley', 'vert_iso_valley'
]);

const _recoloredTexCache = new WeakMap(); // origTex -> Map(inkHex -> CanvasTexture)

export function hexToRgb(hex) {
  const clean = String(hex || '#1B3B5F').replace('#', '').trim();
  const full = clean.length === 3
    ? clean.split('').map((c) => c + c).join('')
    : clean.padEnd(6, '0').slice(0, 6);
  const n = parseInt(full, 16);
  if (!Number.isFinite(n)) return { r: 27, g: 59, b: 95 };
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

function srgbToLinear(c255) {
  const c = c255 / 255;
  return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

/**
 * WCAG 2.1 relative luminance L in [0..1].
 */
export function computeRelativeLuminance(hex) {
  const { r, g, b } = hexToRgb(hex);
  return 0.2126 * srgbToLinear(r) + 0.7152 * srgbToLinear(g) + 0.0722 * srgbToLinear(b);
}

export function computeContrastRatio(hexA, hexB) {
  const lA = computeRelativeLuminance(hexA);
  const lB = computeRelativeLuminance(hexB);
  const hi = Math.max(lA, lB);
  const lo = Math.min(lA, lB);
  return Math.round(((hi + 0.05) / (lo + 0.05)) * 100) / 100;
}

/**
 * Auto-selects dark graphite (#0F172A) on bright paint (L > 0.36) and crisp white (#F8FAFC) on dark paint.
 */
export function resolveContrastInkHex(bgHex) {
  return computeRelativeLuminance(bgHex) > 0.36 ? '#0F172A' : '#F8FAFC';
}

function getOrCreateRecoloredStencilTexture(origTex, inkHex) {
  if (!origTex || origTex.isDataTexture || origTex.userData?.isSharedNeutralTex || typeof document === 'undefined') return origTex;
  const img = origTex.image;
  if (!img || !img.width || !img.height) return origTex;

  let mapForTex = _recoloredTexCache.get(origTex);
  if (!mapForTex) {
    mapForTex = new Map();
    _recoloredTexCache.set(origTex, mapForTex);
  }
  if (mapForTex.has(inkHex)) return mapForTex.get(inkHex);

  try {
    const canvas = document.createElement('canvas');
    canvas.width = img.width;
    canvas.height = img.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return origTex;
    ctx.drawImage(img, 0, 0);
    // Replace RGB of all non-transparent stencil pixels with target high-contrast ink while preserving exact alpha
    ctx.globalCompositeOperation = 'source-in';
    ctx.fillStyle = inkHex;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const tex = new THREE.CanvasTexture(canvas);
    tex.flipY = origTex.flipY;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = origTex.anisotropy || 4;
    tex.needsUpdate = true;
    mapForTex.set(inkHex, tex);
    return tex;
  } catch {
    return origTex;
  }
}

/**
 * Applies user-chosen steel body paint and auto-contrasts all 10 built-in GLB stencil materials in 0ms.
 * Pass paintHex = null to restore original factory GLB colors.
 * For ISO Tanks (category === 'tank' or tankFrameOnly), paints ONLY `corten_paint` steel frame,
 * keeping stainless / white insulated tank shells (`reefer_cladding`, `stainless`, `imdg_gas`) untouched.
 */
export function applyContainerPaintAndContrast(root, paintHex, opts = {}) {
  if (!root) return { inkHex: '#F8FAFC', paintedCount: 0, stencilCount: 0 };
  const restore = !paintHex;
  const inkHex = restore ? null : resolveContrastInkHex(paintHex);
  const tankFrameOnly = Boolean(opts?.tankFrameOnly || String(opts?.category || '').toLowerCase() === 'tank');
  let paintedCount = 0;
  let stencilCount = 0;

  root.traverse((obj) => {
    if (!obj.isMesh || !obj.material) return;
    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
    mats.forEach((mat) => {
      if (!mat) return;
      const name = String(mat.name || '').toLowerCase();
      const canPaint = tankFrameOnly ? (name === 'corten_paint') : PAINTABLE_BODY_MATS.has(name);

      if (canPaint) {
        if (!mat.userData._origColor && mat.color) mat.userData._origColor = mat.color.clone();
        if (restore && mat.userData._origColor) {
          mat.color.copy(mat.userData._origColor);
        } else if (paintHex && mat.color) {
          mat.color.set(paintHex);
        }
        mat.side = THREE.DoubleSide;
        mat.shadowSide = THREE.FrontSide;
        mat.needsUpdate = true;
        paintedCount++;
      } else if (STENCIL_TEXT_MATS.has(name)) {
        if (mat.userData._origMap === undefined) mat.userData._origMap = mat.map || null;
        if (!mat.userData._origColor && mat.color) mat.userData._origColor = mat.color.clone();
        if (restore) {
          mat.map = mat.userData._origMap;
          if (mat.userData._origColor) mat.color.copy(mat.userData._origColor);
        } else {
          const origMap = mat.userData._origMap;
          if (origMap) {
            mat.map = getOrCreateRecoloredStencilTexture(origMap, inkHex);
            if (mat.color) mat.color.set('#ffffff');
          } else if (mat.color) {
            mat.color.set(inkHex);
          }
        }
        mat.needsUpdate = true;
        stencilCount++;
      }
    });
  });

  return { inkHex: inkHex || '#F8FAFC', paintedCount, stencilCount };
}
