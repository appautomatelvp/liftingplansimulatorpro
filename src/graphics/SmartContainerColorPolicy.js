// @purpose: Chính sách chọn màu vỏ Container sát thực tế ngành hàng hải (Reefer chỉ trắng phản nhiệt) & tương phản chủ động theo màu nền Tối/Sáng
import { computeRelativeLuminance } from './ContainerPaintAndContrast.js';

export const REALISTIC_CONTAINER_COLORS = Object.freeze([
  // Nhóm màu SÁNG — nổi bật tương phản cao trên Nền Tối (Dark Studio / Night)
  { id: 'white', hex: '#F1F5F9', tone: 'light', reeferOk: true, tankOk: true, labelVi: 'Trắng Sứ (Phản nhiệt)', labelEn: 'Porcelain White' },
  { id: 'silver', hex: '#E2E8F0', tone: 'light', reeferOk: true, tankOk: true, labelVi: 'Trắng Bạc Nhôm', labelEn: 'Aluminum Silver' },
  { id: 'cream', hex: '#F8FAFC', tone: 'light', reeferOk: true, tankOk: false, labelVi: 'Trắng Ngọc Hàng Hải', labelEn: 'Pearl Marine White' },
  { id: 'yellow', hex: '#EAB308', tone: 'light', reeferOk: false, tankOk: true, labelVi: 'Vàng Công Nghiệp', labelEn: 'Industrial Yellow' },
  { id: 'orange', hex: '#F97316', tone: 'light', reeferOk: false, tankOk: true, labelVi: 'Cam An Toàn Hàng Hải', labelEn: 'Safety Marine Orange' },
  { id: 'sky', hex: '#38BDF8', tone: 'light', reeferOk: false, tankOk: true, labelVi: 'Xanh Biển Sáng', labelEn: 'Sky Marine Blue' },
  // Nhóm màu ĐẬM — nổi bật tương phản cao trên Nền Sáng (Ban ngày / CAD Sáng / Hoàng hôn)
  { id: 'navy', hex: '#1B3B5F', tone: 'dark', reeferOk: false, tankOk: true, labelVi: 'Xanh Hải Quân', labelEn: 'Marine Navy' },
  { id: 'oxide', hex: '#8B2620', tone: 'dark', reeferOk: false, tankOk: true, labelVi: 'Đỏ Oxit Corten', labelEn: 'Corten Oxide Red' },
  { id: 'forest', hex: '#1F4D36', tone: 'dark', reeferOk: false, tankOk: false, labelVi: 'Xanh Rêu Hàng Hải', labelEn: 'Forest Green' },
  { id: 'rust_orange', hex: '#C2410C', tone: 'dark', reeferOk: false, tankOk: true, labelVi: 'Cam Công Nghiệp Đậm', labelEn: 'Deep Cargo Orange' },
  { id: 'charcoal', hex: '#334155', tone: 'dark', reeferOk: false, tankOk: true, labelVi: 'Xám Than Thép', labelEn: 'Charcoal Slate' },
  { id: 'teal', hex: '#0E7490', tone: 'dark', reeferOk: false, tankOk: false, labelVi: 'Xanh Ngọc Đậm', labelEn: 'Deep Ocean Teal' }
]);

const DEFAULT_BRIGHT_BY_CATEGORY = Object.freeze({
  reefer: '#F1F5F9',
  flatrack: '#EAB308',
  platform: '#EAB308',
  opentop: '#F97316',
  halfheight: '#F97316',
  hardtop: '#38BDF8',
  bulk_vent: '#EAB308',
  openside_pw: '#38BDF8',
  dry: '#38BDF8',
  tank: '#F1F5F9'
});

const DEFAULT_DARK_BY_CATEGORY = Object.freeze({
  reefer: '#F1F5F9', // Reefer ALWAYS stays thermal reflective white in real operations!
  flatrack: '#8B2620',
  platform: '#334155',
  opentop: '#C2410C',
  halfheight: '#C2410C',
  hardtop: '#1F4D36',
  bulk_vent: '#0E7490',
  openside_pw: '#1B3B5F',
  dry: '#1B3B5F',
  tank: '#1B3B5F'
});

export const AUTO_CONTRAST_DARK_BG_POOL = Object.freeze(['#2563EB', '#DC2626', '#059669', '#E2E8F0']);
export const AUTO_CONTRAST_LIGHT_BG_POOL = Object.freeze(['#991B1B', '#1E3A8A', '#065F46', '#334155']);
const REEFER_THERMAL_POOL = Object.freeze(['#F1F5F9', '#CBD5E1', '#E2E8F0', '#F8FAFC']);
const CATEGORY_SLOT_SEED = Object.freeze({ dry: 0, flatrack: 1, opentop: 1, halfheight: 1, hardtop: 2, bulk_vent: 2, openside_pw: 0, platform: 3, tank: 0, reefer: 0 });

export function computeContrastRatio(hexA, hexB) {
  const l1 = computeRelativeLuminance(hexA);
  const l2 = computeRelativeLuminance(hexB);
  const hi = Math.max(l1, l2), lo = Math.min(l1, l2);
  return (hi + 0.05) / (lo + 0.05);
}

export function detectSceneBgMode(presetId = null) {
  const id = String(
    presetId ||
    (typeof window !== 'undefined' ? window.envManager?.currentPresetId : null) ||
    (typeof document !== 'undefined' ? document.getElementById('sel-gfx-preset')?.value : null) ||
    'industrial_daylight'
  ).toLowerCase();
  return (id === 'dark_studio' || id === 'night' || id === 'neutral_studio_dark') ? 'dark' : 'light';
}

/**
 * Pure WCAG Auto-Contrast Container Color Picker (v6.1):
 * - Dark bg (L < 0.25): rotates vivid high-contrast tones distinct from dark backdrop & #E69E0C spreader.
 * - Light bg (L >= 0.25): rotates deep marine tones (CR >= 3.5:1).
 * - Protects Reefer thermal white/silver & keeps ISO Tank barrel stainless (returns frame paint only).
 * - Rotates distinct colors per slotIndex for Twin 2x20ft / Tandem 2x40ft / Quad 4x20ft.
 */
export function pickAutoContrastContainerHex({
  category = 'dry',
  bgHex = null,
  bgLuminance = null,
  presetId = null,
  slotIndex = 0
} = {}) {
  const cat = String(category || 'dry').toLowerCase();
  const idx = Math.max(0, Math.floor(Number(slotIndex) || 0));
  if (cat === 'reefer') return REEFER_THERMAL_POOL[idx % REEFER_THERMAL_POOL.length];

  let lum = Number.isFinite(bgLuminance) ? Number(bgLuminance) : null;
  if (lum === null && bgHex) lum = computeRelativeLuminance(bgHex);
  if (lum === null) lum = detectSceneBgMode(presetId) === 'dark' ? 0.015 : 0.72;

  const isDarkBg = lum < 0.25;
  const pool = isDarkBg ? AUTO_CONTRAST_DARK_BG_POOL : AUTO_CONTRAST_LIGHT_BG_POOL;
  const seed = CATEGORY_SLOT_SEED[cat] ?? 0;
  return pool[(seed + idx) % pool.length];
}

export function getSmartPaletteForContainer(category = 'dry', bgMode = 'light') {
  const cat = String(category || 'dry').toLowerCase();
  const isDarkBg = bgMode === 'dark';

  const realisticPool = REALISTIC_CONTAINER_COLORS.filter((c) => {
    if (cat === 'reefer') return c.reeferOk;
    if (cat === 'tank') return c.tankOk;
    return c.id !== 'cream'; // Keep cream dedicated to Reefer thermal cladding
  });

  return realisticPool.map((c) => {
    let allowed = true;
    let lockReasonVi = '';
    let lockReasonEn = '';

    if (cat === 'reefer') {
      allowed = true; // All 3 reflective white/silver tones are realistic & crisp on any background
    } else if (isDarkBg && c.tone !== 'light') {
      allowed = false;
      lockReasonVi = 'Khóa trên nền tối — chọn màu sáng để container không bị chìm';
      lockReasonEn = 'Locked on dark backdrop — use bright paint for high contrast';
    } else if (!isDarkBg && c.tone !== 'dark') {
      allowed = false;
      lockReasonVi = 'Khóa trên nền sáng — chọn màu đậm để nổi bật rõ khối';
      lockReasonEn = 'Locked on light backdrop — use deep paint for high contrast';
    }
    return { ...c, allowed, lockReasonVi, lockReasonEn };
  });
}

export function isColorAllowedForContext(hex, category = 'dry', bgMode = 'light') {
  if (!hex) return false;
  const target = String(hex).trim().toLowerCase();
  const palette = getSmartPaletteForContainer(category, bgMode);
  const exact = palette.find((c) => c.hex.toLowerCase() === target);
  if (exact) return exact.allowed;
  // Backward compatibility for saved custom hexes in legacy snapshots
  const lum = computeRelativeLuminance(target);
  if (String(category).toLowerCase() === 'reefer') return lum >= 0.65;
  return bgMode === 'dark' ? lum > 0.34 : lum <= 0.36;
}

/**
 * Proactively resolves a realistic, high-contrast paint hex for the active container category & background mode.
 */
export function resolveSmartColorForContext({ category = 'dry', currentColor = null, bgMode = 'light' } = {}) {
  const cat = String(category || 'dry').toLowerCase();
  if (cat === 'reefer') {
    if (currentColor && isColorAllowedForContext(currentColor, 'reefer', bgMode)) return currentColor;
    return '#F1F5F9';
  }
  if (currentColor && isColorAllowedForContext(currentColor, cat, bgMode)) {
    return currentColor;
  }
  if (bgMode === 'dark') {
    return DEFAULT_BRIGHT_BY_CATEGORY[cat] || '#EAB308';
  }
  return DEFAULT_DARK_BY_CATEGORY[cat] || '#1B3B5F';
}

export function getColorPolicyNotice(category = 'dry', bgMode = 'light', lang = 'vi') {
  const isEn = lang === 'en';
  const cat = String(category || 'dry').toLowerCase();
  if (cat === 'reefer') {
    return isEn
      ? '❄️ Reefer thermal standard: reflective white/silver only'
      : '❄️ Chuẩn thực tế Container Lạnh: chỉ dùng tông Trắng/Bạc phản xạ nhiệt';
  }
  if (cat === 'tank') {
    return isEn
      ? (bgMode === 'dark'
        ? '🛢️ ISO Tank: frame paint only (bright on dark backdrop) — stainless/white barrel preserved'
        : '🛢️ ISO Tank: frame paint only (deep on light backdrop) — stainless/white barrel preserved')
      : (bgMode === 'dark'
        ? '🛢️ ISO Tank: chỉ sơn khung thép (nhóm sáng cho nền tối) — giữ nguyên thân bồn inox/trắng'
        : '🛢️ ISO Tank: chỉ sơn khung thép (nhóm đậm cho nền sáng) — giữ nguyên thân bồn inox/trắng');
  }
  if (bgMode === 'dark') {
    return isEn
      ? '🌙 Dark backdrop active → bright high-contrast colors enabled'
      : '🌙 Nền tối → chủ động chỉ mở nhóm màu sáng nổi bật';
  }
  return isEn
    ? '☀️ Light backdrop active → deep high-contrast marine colors enabled'
    : '☀️ Nền sáng → chủ động mở nhóm màu hàng hải đậm tương phản rõ';
}
