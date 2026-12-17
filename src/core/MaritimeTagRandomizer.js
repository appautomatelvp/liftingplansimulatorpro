// @purpose: Bộ sinh ngẫu nhiên có kiểm soát Tem/Nhãn/Biển 3D cho đủ 35/35 Container ISO + ánh xạ bắt buộc mã 4 số UN theo nhóm IMDG (0 bảng UN cam trống, 0 DOM/Three.js)
import {
  resolveMaritimeTagTarget,
  checkTagApplicability,
  computeAutoPlacementSlots,
  isIsoTankTarget
} from './SafeLiftTagCatalog.js';
import {
  resolveCanonicalIsoSpec,
  resolveConsistentUnForImdg,
  isTagEligibleForIsoContainer,
  sanitizeOpenDeckPlacementSlot
} from './IsoMarkingEligibilityPolicy.js';

export const IMDG_TO_UN_NUMBER = Object.freeze({
  imdg_1_1_explosive: '0335',
  imdg_1_2_explosive: '0335',
  imdg_1_3_explosive: '0335',
  imdg_1_4_explosive: '0336',
  imdg_1_5_explosive: '0331',
  imdg_1_6_explosive: '0486',
  imdg_2_1_flammable_gas: '1978',
  imdg_2_2_non_flammable_gas: '1066',
  imdg_2_3_toxic_gas: '1005',
  imdg_3_flammable_liquid: '1203',
  imdg_4_1_flammable_solid: '1325',
  imdg_4_2_spontaneously_combustible: '1361',
  imdg_4_3_dangerous_when_wet: '1402',
  imdg_5_1_oxidizing: '1942',
  imdg_5_2_organic_peroxide: '3105',
  imdg_6_1_toxic: '2810',
  imdg_6_2_infectious: '2814',
  imdg_7d_radioactive_placard: '2915',
  imdg_8_corrosive: '1824',
  imdg_9_miscellaneous: '3082',
  mark_marine_pollutant: '3082'
});

/** Resolves a mandatory 4-digit UN number strictly matching the active IMDG hazard class (NEVER blank). */
export function resolveUnNumberForImdg(imdgId, panelId = '', seed = 0) {
  return resolveConsistentUnForImdg(imdgId, panelId, seed);
}

function createMulberry32(seed) {
  let a = (Number(seed) >>> 0) || 0x51f3d202;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pickOne(arr, rng) {
  if (!arr || !arr.length) return null;
  return arr[Math.floor(rng() * arr.length)] || arr[0];
}

function hashCodeSeed(isoCode, seed) {
  const s = String(isoCode || '22G1');
  let h = (Number(seed) >>> 0) || 1;
  for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) >>> 0;
  return h || 1;
}

function matchUnPanelForImdg(imdgId, allowedPanels, rng) {
  if (!allowedPanels.length) return null;
  if (imdgId === 'imdg_3_flammable_liquid') {
    const prefs = allowedPanels.filter((id) => id === 'mark_orange_panel_un1203' || id === 'mark_orange_panel_un1993');
    if (prefs.length) return pickOne(prefs, rng);
  }
  if (imdgId === 'imdg_8_corrosive' && allowedPanels.includes('mark_orange_panel_un1824')) return 'mark_orange_panel_un1824';
  if (imdgId === 'imdg_9_miscellaneous' && allowedPanels.includes('mark_orange_panel_un3082')) return 'mark_orange_panel_un3082';
  if (allowedPanels.includes('mark_orange_panel_blank')) return 'mark_orange_panel_blank';
  const nonNumbered = allowedPanels.filter((id) => !/un\d{4}/i.test(id));
  return pickOne(nonNumbered.length ? nonNumbered : allowedPanels, rng);
}

export function generateCompliantContainerTags({
  isoSpec, catalog, placementMatrix, seed = 101,
  isDangerousGoods = null, collapsed = false, verticalOrigin = 'bottom',
  hasPhysicalForkliftPockets = undefined
} = {}) {
  const fullSpec = resolveCanonicalIsoSpec(isoSpec);
  if (!fullSpec || !catalog?.items || !placementMatrix?.targets) {
    return { targetKey: null, placements: [], selectedTagIds: [], resolvedUnNumber: null };
  }

  const targetKey = resolveMaritimeTagTarget(fullSpec, placementMatrix);
  const targetRule = placementMatrix.targets[targetKey];
  if (!targetRule) return { targetKey: null, placements: [], selectedTagIds: [], resolvedUnNumber: null };

  const isTank = isIsoTankTarget(targetKey);
  const isFlatOrPlatform = targetKey.startsWith('FlatRack') || targetKey.startsWith('Platform');
  const isOpenSide = targetKey.startsWith('Dry_OpenSide');
  const isDoubleDoor = targetKey === 'Dry_DoubleDoor';
  const isOpenTopFamily = targetKey.startsWith('OpenTop') || targetKey === 'HalfHeight_OpenTop';

  const rng = createMulberry32(hashCodeSeed(fullSpec.isoCode, seed));
  const itemById = new Map(catalog.items.map((it) => [it.id, it]));
  const chosenIds = [];
  const chosenSet = new Set();
  let primaryImdgId = null;

  const tryAdd = (tagId) => {
    if (!tagId || chosenSet.has(tagId)) return false;
    if (!isTagEligibleForIsoContainer({ tagId, spec: fullSpec, activeImdgId: primaryImdgId, hasPhysicalForkliftPockets, collapsed })) return false;
    const item = itemById.get(tagId);
    if (!item) return false;
    if (!checkTagApplicability(placementMatrix, targetKey, tagId).allowed) return false;
    chosenSet.add(tagId);
    chosenIds.push(tagId);
    return true;
  };

  for (const id of (targetRule.mandatory_tags || [])) tryAdd(id);

  if ((targetRule.optional_tags || []).includes('decal_acep_pes_inspection') && rng() < 0.78) tryAdd('decal_acep_pes_inspection');

  if (targetKey === 'Reefer_Std' || targetKey === 'Reefer_HC') {
    if ((targetRule.conditional_tags || []).includes('decal_reefer_pti_passed') && rng() < 0.75) tryAdd('decal_reefer_pti_passed');
    if ((targetRule.conditional_tags || []).includes('decal_reefer_ca_warning') && rng() < 0.35) tryAdd('decal_reefer_ca_warning');
    else if ((targetRule.conditional_tags || []).includes('mark_coolant_asphyxiation') && rng() < 0.30) tryAdd('mark_coolant_asphyxiation');
  }

  const cond = targetRule.conditional_tags || [];
  const condImdg = cond.filter((id) => id.startsWith('imdg_') && isTagEligibleForIsoContainer({ tagId: id, spec: fullSpec, hasPhysicalForkliftPockets, collapsed }));
  const condPanels = cond.filter((id) => id.startsWith('mark_orange_panel_') && isTagEligibleForIsoContainer({ tagId: id, spec: fullSpec, hasPhysicalForkliftPockets, collapsed }));
  const wantDg = isDangerousGoods === true || (isDangerousGoods === null && condImdg.length > 0 && rng() < (isTank ? 0.55 : 0.35));
  let chosenPanelId = '';

  if (wantDg && condImdg.length > 0) {
    const imdgId = pickOne(condImdg, rng);
    if (tryAdd(imdgId)) {
      primaryImdgId = imdgId;
      if (rng() < 0.85) {
        const panelId = matchUnPanelForImdg(imdgId, condPanels, rng);
        if (tryAdd(panelId)) chosenPanelId = panelId;
      }
      if (cond.includes('mark_marine_pollutant') && rng() < 0.45) tryAdd('mark_marine_pollutant');
      else if (isTank && cond.includes('mark_elevated_temperature') && rng() < 0.30) tryAdd('mark_elevated_temperature');
    }
  } else {
    if (targetKey === 'ISO_Tank_Liquid' && cond.includes('sign_tank_foodstuffs_only') && rng() < 0.45) tryAdd('sign_tank_foodstuffs_only');
    if ((targetKey.startsWith('Dry_') || targetKey.startsWith('HardTop')) && !chosenSet.has('decal_reefer_ca_warning') && cond.includes('mark_fumigation_un3359') && rng() < 0.22) tryAdd('mark_fumigation_un3359');
    if (isFlatOrPlatform && rng() < 0.65) {
      if (cond.includes('banner_heavy_lift') && rng() < 0.6) tryAdd('banner_heavy_lift');
      if (cond.includes('banner_oog_overwidth') && rng() < 0.45) tryAdd('banner_oog_overwidth');
      if (cond.includes('mark_ispm15_ippc') && rng() < 0.4) tryAdd('mark_ispm15_ippc');
    } else if (isOpenTopFamily && cond.includes('banner_oog_overwidth') && rng() < 0.4) tryAdd('banner_oog_overwidth');
  }

  const opt = targetRule.optional_tags || [];
  const hangTags = opt.filter((id) => id.startsWith('tag_3d_'));
  if (!isFlatOrPlatform && hangTags.length > 0 && rng() < 0.60) tryAdd(pickOne(hangTags, rng));
  if (opt.includes('device_3d_iot_smart_tracker') && rng() < (targetKey.startsWith('Reefer') ? 0.85 : 0.45)) tryAdd('device_3d_iot_smart_tracker');
  if ((isTank || isOpenTopFamily) && cond.includes('seal_3d_cable_seal') && rng() < 0.70) tryAdd('seal_3d_cable_seal');

  const resolvedUnNumber = primaryImdgId ? resolveUnNumberForImdg(primaryImdgId, chosenPanelId, seed) : null;
  const L = Number(fullSpec.ext?.L) || 6.058, W = Number(fullSpec.ext?.W) || 2.438, H = Number(fullSpec.ext?.H) || 2.591;
  const isWallFolded = Boolean(collapsed && fullSpec.variantType === 'wall');
  const occupiedSlots = new Set();
  const placements = [];

  for (const tagId of chosenIds) {
    if (!isTagEligibleForIsoContainer({ tagId, spec: fullSpec, activeImdgId: primaryImdgId, hasPhysicalForkliftPockets, collapsed })) continue;
    const item = itemById.get(tagId);
    const isTankHolder = tagId === 'holder_iso_tank_placard_3d';
    const slots = computeAutoPlacementSlots({ L, W, H }, targetKey, item, placementMatrix, { verticalOrigin });
    for (const rawSlot of slots) {
      const s = sanitizeOpenDeckPlacementSlot(rawSlot, fullSpec, { verticalOrigin, collapsed });
      if (!s) continue;
      if (!isTankHolder && occupiedSlots.has(s.slotId)) continue;
      if (isWallFolded && (s.face === '+X' || s.face === '-X')) continue;
      if (isFlatOrPlatform && (s.face === '+Z' || s.face === '-Z') && !(s.slotId.includes('rail') || s.slotId.includes('corner') || s.slotId.includes('cargo_'))) continue;
      if (isOpenSide && s.face === '+Z' && !s.slotId.includes('rail')) continue;
      if (isDoubleDoor && s.face === '-X' && s.slotId === 'front_bulkhead_upper') continue;
      if (!isTankHolder) occupiedSlots.add(s.slotId);
      placements.push({ item, slot: s, resolvedUnNumber: item.id.includes('orange_panel') ? (resolvedUnNumber || resolveUnNumberForImdg(primaryImdgId, item.id, seed)) : null });
    }
  }

  return { targetKey, placements, selectedTagIds: chosenIds, primaryImdgId, resolvedUnNumber };
}
