// @purpose: Bộ giải mã thuần SI chuẩn hóa mục tiêu đủ 35/35 Container ISO 6346 & tính tọa độ gắn Tem/Nhãn hàng hải có kẹp trần chống bay nóc (0 DOM, 0 Three.js)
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

// Explicit 35/35 ISO 6346 code -> target profile table (zero silent fallback to 22G1!)
const EXPLICIT_ISO_TO_TARGET = Object.freeze({
  '12G1': 'Dry_10ft_Offshore',
  '22G1': 'Dry_Std', '42G1': 'Dry_Std', '22G0': 'Dry_Std', '42G0': 'Dry_Std',
  '25G1': 'Dry_HC', '45G1': 'Dry_HC', 'L5G1': 'Dry_HC',
  '22G2': 'Dry_DoubleDoor',
  '22G3': 'Dry_OpenSide_Std', '45G3': 'Dry_OpenSide_HC',
  '4EG1': 'Dry_PalletWide_HC', 'LEG1': 'Dry_PalletWide_HC',
  '22B0': 'Bulk_Vent_Std', '22V0': 'Bulk_Vent_Std',
  '22R1': 'Reefer_Std', '42R1': 'Reefer_Std',
  '45R1': 'Reefer_HC', 'L5R1': 'Reefer_HC',
  '22U1': 'OpenTop_Std', '42U1': 'OpenTop_Std',
  '45U1': 'OpenTop_HC',
  '28U1': 'HalfHeight_OpenTop',
  '22U6': 'HardTop_Std', '42U6': 'HardTop_Std',
  '45U6': 'HardTop_HC',
  '22P3': 'FlatRack_Std', '42P3': 'FlatRack_Std', '22P1': 'FlatRack_Std', '42P1': 'FlatRack_Std',
  '45P3': 'FlatRack_HC', 'L5P3': 'FlatRack_HC',
  '29P0': 'Platform_Std', '42P0': 'Platform_Std', '22P0': 'Platform_Std',
  '22T6': 'ISO_Tank_Liquid', '42T6': 'ISO_Tank_Liquid',
  '22T8': 'ISO_Tank_Gas'
});

export function isIsoTankTarget(targetKey) {
  return String(targetKey || '').startsWith('ISO_Tank');
}

export function resolveTargetKeyFromIsoCode(isoCode, matrix) {
  if (!isoCode) return null;
  const code = String(isoCode).trim().toUpperCase();
  if (matrix?.targets) {
    for (const [key, spec] of Object.entries(matrix.targets)) {
      if (Array.isArray(spec.iso_codes) && spec.iso_codes.includes(code)) return key;
    }
  }
  const mapped = EXPLICIT_ISO_TO_TARGET[code];
  if (mapped && (!matrix?.targets || matrix.targets[mapped])) return mapped;
  return null;
}

export function resolveMaritimeTagTarget(isoSpec, matrix) {
  if (!isoSpec) return null;
  const byCode = resolveTargetKeyFromIsoCode(isoSpec.isoCode, matrix);
  if (byCode) return byCode;
  const cat = isoSpec.category;
  const isHc = Number(isoSpec.ext?.H) >= 2.85;
  if (cat === 'tank') return isoSpec.isoCode === '22T8' ? 'ISO_Tank_Gas' : 'ISO_Tank_Liquid';
  if (cat === 'reefer') return isHc ? 'Reefer_HC' : 'Reefer_Std';
  if (cat === 'flatrack') return isHc ? 'FlatRack_HC' : 'FlatRack_Std';
  if (cat === 'platform') return 'Platform_Std';
  if (cat === 'halfheight') return 'HalfHeight_OpenTop';
  if (cat === 'hardtop') return isHc ? 'HardTop_HC' : 'HardTop_Std';
  if (cat === 'opentop') return isHc ? 'OpenTop_HC' : 'OpenTop_Std';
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

export function resolveSlotPosition(slot, { L, W, H, verticalOrigin = 'bottom', tagH = 0.25, yRelOverride = null, slotId = '' } = {}) {
  const ex = slot?.pos_expr || {};
  const x = (ex.x_rel ?? 0) * L + (ex.x_off_m ?? 0);
  const safeTagH = Math.max(0.05, Number(tagH) || 0.25);
  let rawY;

  if (yRelOverride && ex.y_m !== undefined && ex.y_m > 0.72) {
    rawY = yRelOverride * H;
  } else {
    rawY = ex.y_m !== undefined ? ex.y_m : (ex.y_rel ?? 0.5) * H;
  }

  // Roof & floor vertical safety clamp: prevents ANY decal floating above roof (especially 28U1 H=1.295m & Platform)
  const isTopRail = slotId === 'top_corner_rails';
  const isBottomRail = slotId.startsWith('bottom_rail_');
  if (H <= 0.80) {
    rawY = Math.max(0.12, Math.min(rawY, Math.max(0.16, H - 0.06)));
  } else if (isTopRail) {
    rawY = Math.min(rawY, H - 0.05);
  } else if (isBottomRail) {
    rawY = Math.min(rawY, Math.min(0.28, H * 0.45));
  } else {
    const maxSafeY = Math.max(0.36, H - safeTagH * 0.5 - 0.12);
    const minSafeY = Math.min(0.32, maxSafeY);
    rawY = Math.max(minSafeY, Math.min(rawY, maxSafeY));
  }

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
  const targetMeta = matrix?.targets?.[targetKey];
  const isPackage = targetMeta?.type === 'cargo';
  const isTank = isIsoTankTarget(targetKey);
  const scale = (isPackage && tagItem.dimensions_m?.width > 0.30 && tagItem.category?.startsWith('01_'))
    ? PLACARD_TO_PACKAGE_LABEL_SCALE
    : 1.0;
  const tagH = (Number(tagItem.dimensions_m?.height) || 0.25) * scale;

  const out = [];
  for (const sid of (tagItem.slot_ids || [])) {
    const slot = matrix.slots[sid];
    if (!slot) continue;
    if (sid.startsWith('tank_') && !isTank) continue;
    if (!sid.startsWith('tank_') && isTank && tagItem.slot_ids.some((s) => s.startsWith('tank_'))) continue;
    const pos = resolveSlotPosition(slot, {
      L, W, H, verticalOrigin, tagH,
      yRelOverride: targetMeta?.y_rel_override || null,
      slotId: sid
    });
    if (sid === 'tank_placard_4_sides' || sid === 'tank_sub_4_sides') {
      const faces = [
        ['pz', '+Z', [0, 0, 1]],
        ['nz', '-Z', [0, 0, -1]],
        ['px', '+X', [1, 0, 0]],
        ['nx', '-X', [-1, 0, 0]]
      ];
      for (const [sfx, face, normal] of faces) {
        out.push({ slotId: `${sid}_${sfx}`, face, pos: [...pos], normal, scale, desc_vi: slot.desc_vi || '', desc_en: slot.desc_en || '' });
      }
      continue;
    }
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
