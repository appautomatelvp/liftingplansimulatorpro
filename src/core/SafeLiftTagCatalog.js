// @purpose: Bộ giải mã thuần SI chuẩn hóa mục tiêu Container ISO 6346 & tính tọa độ gắn Tem/Nhãn hàng hải (0 DOM, 0 Three.js)
export const TAG_LIBRARY_BASE_URL = '/models/maritime-tags';
export const DEFAULT_SURFACE_OFFSET_M = 0.0015;
export const PLACARD_TO_PACKAGE_LABEL_SCALE = 0.4;

export const TAG_CATEGORIES = Object.freeze([
  { id: '01_imdg_placards', vi: 'Hàng Nguy Hiểm IMDG', en: 'IMDG Hazard Placards' },
  { id: '02_imdg_subsidiary_marks', vi: 'Tem Phụ & Bảng UN Cam', en: 'UN Panels & Subsidiary Marks' },
  { id: '03_container_technical_plates', vi: 'Biển CSC / Tank / Reefer', en: 'CSC, Tank & Reefer Plates' },
  { id: '04_iso780_handling_and_oog', vi: 'Xếp dỡ ISO 780 & OOG', en: 'ISO 780 Handling & OOG' },
  { id: '05_terminal_tags_and_seals_3d', vi: 'Thẻ Treo, Chì & IoT 3D', en: '3D Hanging Tags, Seals & IoT' }
]);

const EXTRA_ISO_TO_TARGET = Object.freeze({
  '12G1': 'Dry_Std',
  '22G2': 'Dry_Std',
  '22G3': 'Dry_Std',
  '22B0': 'Dry_Std',
  '22V0': 'Dry_Std',
  '45G3': 'Dry_HC',
  '4EG1': 'Dry_HC',
  'LEG1': 'Dry_HC',
  '29P0': 'Platform',
  '22U6': 'OpenTop_Std',
  '42U6': 'OpenTop_Std',
  '45U6': 'OpenTop_HC'
});

export function resolveTargetKeyFromIsoCode(isoCode, matrix) {
  if (!isoCode) return null;
  const code = String(isoCode).trim().toUpperCase();
  if (matrix?.targets) {
    for (const [key, spec] of Object.entries(matrix.targets)) {
      if (Array.isArray(spec.iso_codes) && spec.iso_codes.includes(code)) return key;
    }
  }
  if (EXTRA_ISO_TO_TARGET[code] && (!matrix?.targets || matrix.targets[EXTRA_ISO_TO_TARGET[code]])) {
    return EXTRA_ISO_TO_TARGET[code];
  }
  return null;
}

export function resolveMaritimeTagTarget(isoSpec, matrix) {
  if (!isoSpec) return null;
  const byCode = resolveTargetKeyFromIsoCode(isoSpec.isoCode, matrix);
  if (byCode) return byCode;
  const cat = isoSpec.category;
  const isHc = Number(isoSpec.ext?.H) >= 2.85;
  if (cat === 'tank') return 'ISO_Tank';
  if (cat === 'reefer') return isHc ? 'Reefer_HC' : 'Reefer_Std';
  if (cat === 'flatrack') return isHc ? 'FlatRack_HC' : 'FlatRack_Std';
  if (cat === 'platform') return 'Platform';
  if (cat === 'opentop' || cat === 'halfheight' || cat === 'hardtop') return isHc ? 'OpenTop_HC' : 'OpenTop_Std';
  return isHc ? 'Dry_HC' : 'Dry_Std';
}

export function checkTagApplicability(matrix, targetKey, tagId) {
  const t = matrix?.targets?.[targetKey];
  if (!t) return { status: 'unknown', allowed: true };
  if (t.forbidden_tags?.includes(tagId)) return { status: 'forbidden', allowed: false };
  if (t.mandatory_tags?.includes(tagId)) return { status: 'mandatory', allowed: true };
  if (t.conditional_tags?.includes(tagId)) return { status: 'conditional', allowed: true };
  if (t.optional_tags?.includes(tagId)) return { status: 'optional', allowed: true };
  return { status: 'not_applicable', allowed: false };
}

export function filterMaritimeTags(catalog, { category, targetKey, query, includeForbidden = false } = {}) {
  if (!catalog || !Array.isArray(catalog.items)) return [];
  const q = (query || '').trim().toLowerCase();
  return catalog.items.filter((item) => {
    if (category && item.category !== category) return false;
    if (targetKey) {
      if (!includeForbidden && item.forbidden_targets?.includes(targetKey)) return false;
      if (item.allowed_targets?.length && !item.allowed_targets.includes(targetKey)) return false;
    }
    if (q) {
      const hay = `${item.id} ${item.name_en} ${item.name_vi} ${item.meaning_vi} ${item.standard} ${item.imdg_class || ''} ${item.imdg_un || ''}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

export function resolveSlotPosition(slot, { L, W, H, verticalOrigin = 'bottom' } = {}) {
  const ex = slot?.pos_expr || {};
  const x = (ex.x_rel ?? 0) * L + (ex.x_off_m ?? 0);
  const rawY = ex.y_m !== undefined ? Math.min(ex.y_m, H * 0.85) : (ex.y_rel ?? 0.5) * H;
  const y = verticalOrigin === 'center' ? rawY - H * 0.5 : rawY;
  const z = (ex.z_rel ?? 0) * W + (ex.z_off_m ?? 0);
  return [Number(x.toFixed(4)), Number(y.toFixed(4)), Number(z.toFixed(4))];
}

export function computeAutoPlacementSlots(dims, targetKey, tagItem, matrix, options = {}) {
  if (!tagItem || !matrix?.slots) return [];
  const L = Number(dims?.L) || 6.058;
  const W = Number(dims?.W) || 2.438;
  const H = Number(dims?.H) || 2.591;
  const verticalOrigin = options.verticalOrigin || 'bottom';
  const isPackage = matrix?.targets?.[targetKey]?.type === 'cargo';
  const scale = (isPackage && tagItem.dimensions_m?.width > 0.30 && tagItem.category?.startsWith('01_'))
    ? PLACARD_TO_PACKAGE_LABEL_SCALE
    : 1.0;

  const out = [];
  for (const sid of (tagItem.slot_ids || [])) {
    const slot = matrix.slots[sid];
    if (!slot) continue;
    if (sid.startsWith('tank_') && targetKey !== 'ISO_Tank') continue;
    if (!sid.startsWith('tank_') && targetKey === 'ISO_Tank' && tagItem.slot_ids.some((s) => s.startsWith('tank_'))) continue;
    const pos = resolveSlotPosition(slot, { L, W, H, verticalOrigin });
    out.push({
      slotId: sid,
      face: slot.face,
      pos,
      normal: slot.normal,
      scale,
      desc_vi: slot.desc_vi,
      desc_en: slot.desc_en
    });
  }
  return out;
}

export function resolveTagAssetUrls(item, baseUrl = TAG_LIBRARY_BASE_URL) {
  const cleanBase = baseUrl.replace(/\/+$/, '');
  return {
    glbUrl: `${cleanBase}/${item.glb_path}`,
    textureUrl: item.texture_path ? `${cleanBase}/${item.texture_path}` : null
  };
}
