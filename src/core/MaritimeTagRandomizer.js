// @purpose: Bộ sinh ngẫu nhiên có kiểm soát Tem/Nhãn/Biển 3D cho mọi Container ISO theo đúng quy chuẩn placement_matrix (0 DOM, 0 Three.js)
import {
  resolveMaritimeTagTarget,
  checkTagApplicability,
  computeAutoPlacementSlots
} from './SafeLiftTagCatalog.js';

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
  for (let i = 0; i < s.length; i++) {
    h = (Math.imul(h, 31) + s.charCodeAt(i)) >>> 0;
  }
  return h || 1;
}

function matchUnPanelForImdg(imdgId, allowedPanels, rng) {
  if (!allowedPanels.length) return null;
  if (imdgId === 'imdg_3_flammable_liquid') {
    const prefs = allowedPanels.filter((id) => id === 'mark_orange_panel_un1203' || id === 'mark_orange_panel_un1993');
    if (prefs.length) return pickOne(prefs, rng);
  }
  if (imdgId === 'imdg_8_corrosive' && allowedPanels.includes('mark_orange_panel_un1824')) {
    return 'mark_orange_panel_un1824';
  }
  if (imdgId === 'imdg_9_miscellaneous' && allowedPanels.includes('mark_orange_panel_un3082')) {
    return 'mark_orange_panel_un3082';
  }
  if (allowedPanels.includes('mark_orange_panel_blank')) return 'mark_orange_panel_blank';
  return pickOne(allowedPanels, rng);
}

export function generateCompliantContainerTags({
  isoSpec,
  catalog,
  placementMatrix,
  seed = 101,
  isDangerousGoods = null,
  collapsed = false,
  verticalOrigin = 'bottom'
} = {}) {
  if (!isoSpec || !catalog?.items || !placementMatrix?.targets) {
    return { targetKey: null, placements: [], selectedTagIds: [] };
  }

  const targetKey = resolveMaritimeTagTarget(isoSpec, placementMatrix);
  const targetRule = placementMatrix.targets[targetKey];
  if (!targetRule) return { targetKey: null, placements: [], selectedTagIds: [] };

  const rng = createMulberry32(hashCodeSeed(isoSpec.isoCode, seed));
  const itemById = new Map(catalog.items.map((it) => [it.id, it]));
  const chosenIds = [];
  const chosenSet = new Set();

  const tryAdd = (tagId) => {
    if (!tagId || chosenSet.has(tagId)) return false;
    const item = itemById.get(tagId);
    if (!item) return false;
    const app = checkTagApplicability(placementMatrix, targetKey, tagId);
    if (!app.allowed) return false;
    chosenSet.add(tagId);
    chosenIds.push(tagId);
    return true;
  };

  // 1. Mandatory markings per ISO container class (CSC, Weight Table, Bolt Seal, HC warning, 440V Reefer, Tank Plates)
  for (const id of (targetRule.mandatory_tags || [])) {
    tryAdd(id);
  }

  // 2. ACEP/PES inspection decal near CSC plate (~78% real fleet)
  if ((targetRule.optional_tags || []).includes('decal_acep_pes_inspection') && rng() < 0.78) {
    tryAdd('decal_acep_pes_inspection');
  }

  // 3. Reefer specific operational plates
  if (targetKey === 'Reefer_Std' || targetKey === 'Reefer_HC') {
    if ((targetRule.conditional_tags || []).includes('decal_reefer_pti_passed') && rng() < 0.75) {
      tryAdd('decal_reefer_pti_passed');
    }
    if ((targetRule.conditional_tags || []).includes('decal_reefer_ca_warning') && rng() < 0.35) {
      tryAdd('decal_reefer_ca_warning');
    } else if ((targetRule.conditional_tags || []).includes('mark_coolant_asphyxiation') && rng() < 0.30) {
      tryAdd('mark_coolant_asphyxiation');
    }
  }

  // 4. Dangerous Goods (IMDG) + UN Panel + Subsidiary mark (consistent across 4 sides)
  const cond = targetRule.conditional_tags || [];
  const condImdg = cond.filter((id) => id.startsWith('imdg_'));
  const condPanels = cond.filter((id) => id.startsWith('mark_orange_panel_'));
  const wantDg = isDangerousGoods === true || (isDangerousGoods === null && condImdg.length > 0 && rng() < (targetKey === 'ISO_Tank' ? 0.55 : 0.35));

  if (wantDg && condImdg.length > 0) {
    const imdgId = pickOne(condImdg, rng);
    if (tryAdd(imdgId)) {
      if (rng() < 0.80) {
        tryAdd(matchUnPanelForImdg(imdgId, condPanels, rng));
      }
      if (cond.includes('mark_marine_pollutant') && rng() < 0.45) {
        tryAdd('mark_marine_pollutant');
      } else if (targetKey === 'ISO_Tank' && cond.includes('mark_elevated_temperature') && rng() < 0.30) {
        tryAdd('mark_elevated_temperature');
      }
    }
  } else {
    // Non-DG realistic conditional tags
    if (targetKey === 'ISO_Tank' && cond.includes('sign_tank_foodstuffs_only') && rng() < 0.45) {
      tryAdd('sign_tank_foodstuffs_only');
    }
    if ((targetKey === 'Dry_Std' || targetKey === 'Dry_HC') && !chosenSet.has('decal_reefer_ca_warning') && cond.includes('mark_fumigation_un3359') && rng() < 0.22) {
      tryAdd('mark_fumigation_un3359');
    }
    if ((targetKey === 'FlatRack_Std' || targetKey === 'FlatRack_HC' || targetKey === 'Platform') && rng() < 0.65) {
      if (cond.includes('banner_heavy_lift') && rng() < 0.6) tryAdd('banner_heavy_lift');
      if (cond.includes('banner_oog_overwidth') && rng() < 0.45) tryAdd('banner_oog_overwidth');
      if (cond.includes('mark_ispm15_ippc') && rng() < 0.4) tryAdd('mark_ispm15_ippc');
    } else if (targetKey.startsWith('OpenTop') && cond.includes('banner_oog_overwidth') && rng() < 0.4) {
      tryAdd('banner_oog_overwidth');
    }
  }

  // 5. Terminal hanging tag (max 1 on door lock handle) & IoT tracker & Tank cable seal
  const opt = targetRule.optional_tags || [];
  const hangTags = opt.filter((id) => id.startsWith('tag_3d_'));
  if (hangTags.length > 0 && rng() < 0.60) {
    tryAdd(pickOne(hangTags, rng));
  }
  if (opt.includes('device_3d_iot_smart_tracker') && rng() < (targetKey.startsWith('Reefer') ? 0.85 : 0.45)) {
    tryAdd('device_3d_iot_smart_tracker');
  }
  if (targetKey === 'ISO_Tank' && cond.includes('seal_3d_cable_seal') && rng() < 0.70) {
    tryAdd('seal_3d_cable_seal');
  }

  // 6. Expand into exact SI slots & guard collapsed flat-rack end walls + conflicting slots
  const L = Number(isoSpec.ext?.L) || 6.058;
  const W = Number(isoSpec.ext?.W) || 2.438;
  const H = Number(isoSpec.ext?.H) || 2.591;
  const isWallFolded = Boolean(collapsed && isoSpec.variantType === 'wall');
  const occupiedSlots = new Set();
  const placements = [];

  for (const tagId of chosenIds) {
    const item = itemById.get(tagId);
    const slots = computeAutoPlacementSlots({ L, W, H }, targetKey, item, placementMatrix, { verticalOrigin });
    for (const s of slots) {
      if (occupiedSlots.has(s.slotId)) continue;
      if (isWallFolded && (s.face === '+X' || s.face === '-X')) continue;
      // On FlatRack/Platform (open side walls), skip middle side-wall decals that have no wall geometry
      if ((isoSpec.category === 'flatrack' || isoSpec.category === 'platform') && (s.face === '+Z' || s.face === '-Z')) {
        const isRailSlot = s.slotId.includes('rail') || s.slotId.includes('corner') || s.slotId.includes('cargo_');
        if (!isRailSlot) continue;
      }
      occupiedSlots.add(s.slotId);
      placements.push({ item, slot: s });
    }
  }

  return { targetKey, placements, selectedTagIds: chosenIds };
}
