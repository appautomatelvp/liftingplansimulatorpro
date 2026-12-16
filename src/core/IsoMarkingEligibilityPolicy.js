// @purpose: Nguồn chân lý thuần SI kiểm duyệt Tem/Nhãn/Ký hiệu cho 35 mã Container ISO theo hình học thật (Forklift Gate, High-Cube 2.89m, Tank IMDG vs Foodstuffs, Reefer, FlatRack/Platform — 0 DOM/Three.js)
import { getIsoContainerSpec } from './IsoContainerCatalog.js';

export const HIGH_CUBE_MIN_HEIGHT_M = 2.89;
export const FORKLIFT_POCKET_MAX_LENGTH_M = 6.15;

/**
 * Verified 46-GLB bottom-rail physical cutout set (excludes 22R1 Reefer, 29P0 Platform,
 * 22T6/22T8 Tanks, and all 40ft/45ft models where bottom side rails have 0 forklift pockets).
 */
export const VERIFIED_GLB_FORKLIFT_POCKET_CODES = Object.freeze(new Set([
  '12G1', '22B0', '22G1', '22G2', '22G3',
  '22P1', '22P3', '22U1', '22U6', '22V0',
  '25G1', '28U1'
]));

export const GAS_TANK_ALLOWED_IMDG_IDS = Object.freeze(new Set([
  'imdg_2_1_flammable_gas',
  'imdg_2_2_non_flammable_gas',
  'imdg_2_3_toxic_gas'
]));

export const REEFER_ONLY_TAG_IDS = Object.freeze(new Set([
  'decal_reefer_pti_passed',
  'decal_reefer_high_voltage',
  'decal_reefer_ca_warning'
]));

export const IMDG_CLASS_VALID_UN_MAP = Object.freeze({
  imdg_1_1_explosive: ['0335'],
  imdg_1_2_explosive: ['0335'],
  imdg_1_3_explosive: ['0335'],
  imdg_1_4_explosive: ['0336'],
  imdg_1_5_explosive: ['0331'],
  imdg_1_6_explosive: ['0486'],
  imdg_2_1_flammable_gas: ['1978', '1075'],
  imdg_2_2_non_flammable_gas: ['1066', '1013'],
  imdg_2_3_toxic_gas: ['1005', '1017'],
  imdg_3_flammable_liquid: ['1203', '1993'],
  imdg_4_1_flammable_solid: ['1325'],
  imdg_4_2_spontaneously_combustible: ['1361'],
  imdg_4_3_dangerous_when_wet: ['1402'],
  imdg_5_1_oxidizing: ['1942'],
  imdg_5_2_organic_peroxide: ['3105'],
  imdg_6_1_toxic: ['2810'],
  imdg_6_2_infectious: ['2814'],
  imdg_7d_radioactive_placard: ['2915'],
  imdg_8_corrosive: ['1824', '1830'],
  imdg_9_miscellaneous: ['3082'],
  mark_marine_pollutant: ['3082']
});

/** Merges partial runtime spec with canonical IsoContainerCatalog entry (0 silent 22G1 fallback). */
export function resolveCanonicalIsoSpec(specOrCode) {
  if (!specOrCode) return null;
  if (typeof specOrCode === 'string') return getIsoContainerSpec(specOrCode);
  const code = String(specOrCode.isoCode || '').trim().toUpperCase();
  const base = code ? getIsoContainerSpec(code) : null;
  if (!base) return specOrCode;
  return {
    ...base,
    ...specOrCode,
    isoCode: base.isoCode,
    category: specOrCode.category || base.category,
    maxGrossT: specOrCode.maxGrossT ?? base.maxGrossT,
    tareT: specOrCode.tareT ?? base.tareT,
    ext: { ...base.ext, ...(specOrCode.ext || {}) },
    int: { ...base.int, ...(specOrCode.int || {}) }
  };
}

/** Pure maritime dimensional & family gate for Forklift Empty Lift markings. */
export function isForkliftPocketSpecAllowed(specOrCode) {
  const spec = resolveCanonicalIsoSpec(specOrCode);
  if (!spec) return false;
  const code = String(spec.isoCode || '').toUpperCase();
  if (!code || /^[4L]/.test(code)) return false;
  const cat = String(spec.category || '').toLowerCase();
  if (cat === 'tank' || cat === 'platform') return false;
  if (code.endsWith('P0') || code.includes('T6') || code.includes('T8')) return false;
  const lengthM = Number(spec.ext?.L) || 0;
  return lengthM > 0 && lengthM <= FORKLIFT_POCKET_MAX_LENGTH_M;
}

/**
 * Dual-factor Forklift Empty Lift Gate:
 * Requires <= 20ft non-tank/non-platform spec AND physical forklift pocket holes in GLB rail.
 */
export function canDisplayForkliftEmptyMarking(specOrCode, { hasPhysicalForkliftPockets } = {}) {
  if (!isForkliftPocketSpecAllowed(specOrCode)) return false;
  if (typeof hasPhysicalForkliftPockets === 'boolean') return hasPhysicalForkliftPockets;
  const spec = resolveCanonicalIsoSpec(specOrCode);
  return Boolean(spec && VERIFIED_GLB_FORKLIFT_POCKET_CODES.has(spec.isoCode));
}

/** High-Cube markings (2.9m / 9'6" triangle & yellow-black tape) strictly require H >= 2.89 m. */
export function isHighCubeEligibleIsoSpec(specOrCode, { collapsed = false } = {}) {
  if (collapsed) return false;
  const base = typeof specOrCode === 'string'
    ? getIsoContainerSpec(specOrCode)
    : (getIsoContainerSpec(specOrCode?.isoCode) || specOrCode);
  const h = Number(specOrCode?.ext?.H ?? base?.ext?.H) || 0;
  return h >= HIGH_CUBE_MIN_HEIGHT_M;
}

/** Doorless open-deck & tank containers must NEVER spawn 4-bay rear door stencils. */
export function hasRearDoorsForStencils(specOrCode) {
  const spec = resolveCanonicalIsoSpec(specOrCode);
  if (!spec) return false;
  const cat = String(spec.category || '').toLowerCase();
  return cat !== 'flatrack' && cat !== 'platform' && cat !== 'tank';
}

/** Flat Rack & Platform have no enclosed box volume -> CU. CAP. must be hidden or '—'. */
export function hasEnclosedCubicCapacity(specOrCode) {
  const spec = resolveCanonicalIsoSpec(specOrCode);
  if (!spec) return true;
  const cat = String(spec.category || '').toLowerCase();
  return cat !== 'flatrack' && cat !== 'platform';
}

/** Guarantees 4-digit UN orange panel strictly matches the active IMDG hazard class. */
export function resolveConsistentUnForImdg(imdgId, panelId = '', seed = 0) {
  const m = String(panelId || '').match(/un(\d{4})/i);
  const validList = imdgId ? IMDG_CLASS_VALID_UN_MAP[imdgId] : null;
  if (validList && validList.length > 0) {
    if (m && validList.includes(m[1])) return m[1];
    const idx = Math.abs(Number(seed) || 0) % validList.length;
    return validList[idx];
  }
  return m ? m[1] : '3082';
}

/** Master tag eligibility filter across all 35 ISO container codes. */
export function isTagEligibleForIsoContainer({
  tagId, spec, activeImdgId = null, hasPhysicalForkliftPockets = undefined, collapsed = false
} = {}) {
  if (!tagId || !spec) return false;
  const full = resolveCanonicalIsoSpec(spec);
  if (!full) return false;
  const code = full.isoCode;
  const cat = String(full.category || '').toLowerCase();

  if (tagId === 'decal_forklift_empty_only') {
    return canDisplayForkliftEmptyMarking(full, { hasPhysicalForkliftPockets });
  }
  if (tagId === 'decal_high_cube_29m' || tagId === 'decal_high_cube_tape') {
    return isHighCubeEligibleIsoSpec(full, { collapsed });
  }
  if (REEFER_ONLY_TAG_IDS.has(tagId)) return cat === 'reefer';
  if (tagId === 'mark_coolant_asphyxiation' && (cat === 'flatrack' || cat === 'platform' || cat === 'tank')) {
    return false;
  }
  if (tagId === 'plate_iso_tank_data' || tagId === 'holder_iso_tank_placard_3d') return cat === 'tank';

  if (code === '22T8') {
    if (tagId === 'sign_tank_foodstuffs_only' || tagId === 'mark_elevated_temperature') return false;
    if (tagId.startsWith('imdg_')) return GAS_TANK_ALLOWED_IMDG_IDS.has(tagId);
    if (tagId.startsWith('mark_orange_panel_un')) return false;
  }
  if (tagId === 'sign_tank_foodstuffs_only') {
    return cat === 'tank' && code !== '22T8' && !activeImdgId;
  }
  if (cat === 'flatrack' || cat === 'platform') {
    if (tagId.startsWith('seal_3d_') || tagId.startsWith('tag_3d_')) return false;
    if (tagId === 'device_3d_iot_smart_tracker' || tagId === 'decal_electrical_danger') return false;
    if (tagId === 'mark_fumigation_un3359') return false;
  }
  return true;
}

/** Clamps Flat Rack & Platform side-rail slots away from corner castings, fold hinges & lashing rings. */
export function sanitizeOpenDeckPlacementSlot(slot, spec, { verticalOrigin = 'bottom', collapsed = false } = {}) {
  const full = resolveCanonicalIsoSpec(spec);
  if (!slot || !full) return slot;
  const cat = String(full.category || '').toLowerCase();
  if (cat !== 'flatrack' && cat !== 'platform') return slot;
  if ((cat === 'platform' || collapsed) && (slot.face === '+X' || slot.face === '-X' || slot.face === 'rear')) {
    return null;
  }
  if (slot.face !== '+Z' && slot.face !== '-Z') return slot;
  const L = Number(full.ext?.L) || 6.058;
  const H = Number(full.ext?.H) || 0.37;
  const girderH = cat === 'platform' ? H : (L > 9 ? 0.62 : 0.362);
  const hingeMargin = full.variantType === 'wall' ? 0.62 : 0.44;
  const maxAbsX = Math.max(0.4, L * 0.5 - hingeMargin);
  const clampedX = Math.max(-maxAbsX, Math.min(maxAbsX, Number(slot.pos?.[0]) || 0));
  const safeRailY = Math.max(0.11, Math.min(girderH - 0.11, girderH * 0.52));
  const yLocal = verticalOrigin === 'center' ? (-H * 0.5 + safeRailY) : safeRailY;
  return { ...slot, pos: [+clampedX.toFixed(4), +yLocal.toFixed(4), slot.pos?.[2] ?? 0] };
}
