// @purpose: Gắn Stencil cửa sau 4 khoang, Biển CSC/Tank/UN 4 số động, diệt trùng HC & đẩy chữ sóng tôn +4mm, TankPlacardRack trắng ISO Tank & Bolt Seal Rod #3 (/app/ & /academy/)
import { TAG_LIBRARY_BASE_URL, resolveMaritimeTagTarget, computeAutoPlacementSlots, isIsoTankTarget } from '../core/SafeLiftTagCatalog.js';
import { generateCompliantContainerTags, resolveUnNumberForImdg } from '../core/MaritimeTagRandomizer.js';
import { MaritimeTagPlacer } from './MaritimeTagPlacer.js';
import { collectContainerSurfaceMeshes } from './CurvedSurfaceDecalHelper.js';
import { applyIsoDoorStencils } from './IsoDoorStencilRenderer.js';
import { applyDynamicCscPlateTexture, applyDynamicIsoTankPlateTexture, applyDynamicUnOrangePanelTexture } from './DynamicDataPlateRenderer.js';
import {
  measureIsoTankGeometry, resolveRearDoorMount, resolveIsoTankPlacement,
  buildIsoTankPlacardRacks, styleIsoTankAluminumHolder, conformDecalToCylinder
} from './SurfaceConformalDecal.js';

const TAGS_GROUP_NAME = 'MaritimeTagsGroup', SURFACE_OFFSET_M = 0.0045;
let _sharedPlacer = null, _sharedDataPromise = null;
const isBrowserHttp = () => typeof window !== 'undefined' && /^https?:$/i.test(window.location?.protocol || '');
const getSharedPlacer = () => (_sharedPlacer || (_sharedPlacer = new MaritimeTagPlacer({ baseUrl: TAG_LIBRARY_BASE_URL, maxCache: 32 })));

/** Detects baked High Cube markings inside GLB (to avoid duplicate HC triangles) & lifts vertical side valley text +4mm. */
export function inspectAndPolishContainerBakedDecals(surfaceRoot) {
  const res = { hasBakedHcTri: false, hasBakedHcTape: false, liftedValleyMeshes: 0 };
  if (!surfaceRoot) return res;
  surfaceRoot.traverse((o) => {
    if (!o.isMesh) return;
    const matList = Array.isArray(o.material) ? o.material : [o.material];
    const sig = `${o.name || ''} ${matList.map((m) => m?.name || '').join(' ')}`;
    if (/hc_tri|hc_triangle|hc_albedo/i.test(sig)) res.hasBakedHcTri = true;
    if (/retro_hc_tape|hc_tape/i.test(sig)) res.hasBakedHcTape = true;
    if (/vert_id_valley|vert_iso_valley/i.test(sig)) {
      if (!o.userData._v55ValleyLifted) {
        o.geometry?.computeBoundingBox?.();
        const cz = o.geometry?.boundingBox ? (o.geometry.boundingBox.min.z + o.geometry.boundingBox.max.z) * 0.5 : (o.position?.z || 0);
        o.position.z += (cz >= 0 ? 1 : -1) * 0.004;
        o.userData._v55ValleyLifted = true;
      }
      matList.forEach((m) => { if (m) { m.polygonOffset = true; m.polygonOffsetFactor = -2; m.polygonOffsetUnits = -2; m.depthWrite = false; } });
      res.liftedValleyMeshes++;
    }
  });
  return res;
}

function applyAntiZFightPolygonOffset(obj) {
  obj?.traverse?.((o) => {
    if (!o.isMesh) return;
    (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => { if (m) { m.polygonOffset = true; m.polygonOffsetFactor = -2; m.polygonOffsetUnits = -2; } });
  });
}

export async function loadSharedMaritimeTagData(baseUrl = TAG_LIBRARY_BASE_URL) {
  if (!isBrowserHttp() || typeof fetch !== 'function') return null;
  if (!_sharedDataPromise) {
    const clean = baseUrl.replace(/\/+$/, '');
    _sharedDataPromise = Promise.all([
      fetch(`${clean}/catalog.json`).then((r) => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); }),
      fetch(`${clean}/placement_matrix.json`).then((r) => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); })
    ]).then(([catalog, matrix]) => ({ catalog, matrix }))
      .catch((err) => { _sharedDataPromise = null; console.error('❌ [MARITIME_TAGS - LOAD_JSON]:', err); return null; });
  }
  return _sharedDataPromise;
}

export function clearMaritimeTagsFromParent(parentGroup) {
  if (!parentGroup) return;
  const placer = getSharedPlacer(), stale = [];
  parentGroup.traverse((o) => { if (o.name === TAGS_GROUP_NAME || o.userData?.isDoorAttachedTag) stale.push(o); });
  for (const node of stale) { node.parent?.remove(node); placer.disposeObject(node); }
}

export function mountDoorRightSealOrTag(obj, { item, rightHw, doorRight, sealMode = 'handle_hasp', slot = {} }) {
  const isSeal = item.id === 'seal_3d_iso17712_bolt' || item.id === 'seal_3d_cable_seal';
  const markMeta = (target, posLabel, anchor) => {
    target.userData = { ...target.userData, isDoorAttachedTag: true, isMaritimeTag: true, swappableSlot: true, anatomyHotspotId: 'seal_points_iso17712', sealAnchorTarget: anchor };
    target.traverse((o) => {
      o.userData.isMaritimeTag = true; o.userData.noCADEdge = true; o.userData.swappableSlot = true; o.userData.anatomyHotspotId = 'seal_points_iso17712';
      if (o.userData.tagMeta) o.userData.tagMeta = { ...o.userData.tagMeta, slotDescVi: posLabel || slot.desc_vi, slotDescEn: slot.desc_en };
    });
  };
  const haspX = Number.isFinite(rightHw.haspX) ? rightHw.haspX : rightHw.outerX + 0.029;
  const haspY = Number.isFinite(rightHw.haspY) ? rightHw.haspY : (rightHw.handleY || 0.640);
  const haspZ = Number.isFinite(rightHw.haspZ) ? rightHw.haspZ : 0.748;
  const handleBarY = Number.isFinite(rightHw.handleBarY) ? rightHw.handleBarY : 0.600;
  const camX = Number.isFinite(rightHw.camX) ? rightHw.camX : rightHw.outerX + 0.026;
  const camY = Number.isFinite(rightHw.camY) ? rightHw.camY : (rightHw.camBottomY || 0.040);
  const camZ = Number.isFinite(rightHw.camZ) ? rightHw.camZ : (rightHw.innerRodZ || 0.923);

  if (isSeal) {
    if (sealMode === 'none') return null;
    const mounted = [];
    const placeSeal = (x, y, z, lbl, cloneIt) => {
      const m = cloneIt ? obj.clone(true) : obj;
      m.position.set(x, y, z); m.rotation.set(0, Math.PI * 0.5, 0);
      markMeta(m, lbl, { x, y, z }); doorRight.add(m); mounted.push(m);
    };
    if (sealMode === 'handle_hasp' || sealMode === 'both') placeSeal(haspX, haspY, haspZ, 'Vị trí Seal #1: Lỗ tai khóa tay gạt ngang Rod #3 (ISO 17712)', sealMode === 'both');
    if (sealMode === 'cam_eyelet' || sealMode === 'both') placeSeal(camX, camY, camZ, 'Vị trí Seal #2: Lỗ khoen cam đáy Rod #3 (Hải quan TIR)', sealMode === 'both');
    return mounted;
  }
  const tagPos = { x: haspX + 0.009, y: handleBarY, z: haspZ - 0.070 };
  obj.position.set(tagPos.x, tagPos.y, tagPos.z); obj.rotation.set(0.21, Math.PI * 0.5, 0);
  markMeta(obj, slot.desc_vi, tagPos); doorRight.add(obj);
  return [obj];
}

export function bindAcademyMaritimeTagControls({ backdrop, THREE, scene, renderer, getSpec, getVariant, getPaintHex, isEn, onAfterAttach } = {}) {
  let showTags = true, tagSeed = 101, customImdgId = undefined, sealMode = 'handle_hasp';
  const tagsBtn = backdrop?.querySelector('[data-ac3d-tags]'), randBtn = backdrop?.querySelector('[data-ac3d-tags-rand]');
  const syncTags = () => {
    const spec = getSpec?.(); if (!spec || !scene) return;
    const variant = getVariant?.() || 'default';
    attachMaritimeTagsToContainer({
      THREE, parentGroup: scene, surfaceRoot: scene, spec, L: spec.ext.L, W: spec.ext.W,
      H: variant === 'collapsed' && spec.collapsedH ? spec.collapsedH : spec.ext.H,
      paintHex: getPaintHex?.() || '#1e40af', maxAnisotropy: renderer?.capabilities?.getMaxAnisotropy?.() || 4,
      verticalOrigin: 'bottom', seed: tagSeed, collapsed: variant === 'collapsed', enabled: showTags, customImdgId, sealMode, onAttached: onAfterAttach
    });
  };
  tagsBtn?.addEventListener('click', () => {
    showTags = !showTags; tagsBtn.classList.toggle('is-active', showTags);
    tagsBtn.textContent = showTags ? (isEn ? '🏷️ ISO Tags: ON' : '🏷️ Tem chuẩn: BẬT') : (isEn ? '🏷️ ISO Tags: OFF' : '🏷️ Tem chuẩn: TẮT');
    syncTags();
  });
  randBtn?.addEventListener('click', () => {
    tagSeed = ((tagSeed * 1664525 + 1013904223) >>> 0) % 100000; customImdgId = undefined;
    if (!showTags) { showTags = true; tagsBtn?.classList.add('is-active'); if (tagsBtn) tagsBtn.textContent = isEn ? '🏷️ ISO Tags: ON' : '🏷️ Tem chuẩn: BẬT'; }
    syncTags();
  });
  return { syncTags, swapImdgPlacard: (id) => { customImdgId = id; showTags = true; syncTags(); }, setSealMode: (m) => { sealMode = m || 'handle_hasp'; syncTags(); }, getSealMode: () => sealMode };
}

export function attachMaritimeTagsToContainer({
  THREE, parentGroup, surfaceRoot = null, spec, L, W, H,
  paintHex = '#1e40af', maxAnisotropy = 4, verticalOrigin = 'bottom',
  seed = 101, collapsed = false, enabled = true, isDangerousGoods = null,
  customImdgId = undefined, sealMode = 'handle_hasp', onAttached = null
} = {}) {
  if (!THREE || !parentGroup || !spec) return;
  const hostSurfaceRoot = surfaceRoot || parentGroup;
  clearMaritimeTagsFromParent(parentGroup);
  const doorInfo = applyIsoDoorStencils({ THREE, surfaceRoot: hostSurfaceRoot, spec, paintHex, maxAnisotropy });
  const bakedInfo = inspectAndPolishContainerBakedDecals(hostSurfaceRoot);
  const tankGeo = spec.category === 'tank' ? measureIsoTankGeometry(THREE, hostSurfaceRoot, { L, W, H, verticalOrigin }) : null;
  if (tankGeo) hostSurfaceRoot.userData.isoTankGeo = tankGeo;
  if (!enabled || !isBrowserHttp()) { onAttached?.(null, null); return; }

  const tagsGroup = new THREE.Group();
  tagsGroup.name = TAGS_GROUP_NAME;
  const reqStamp = `${spec.isoCode}:${seed}:${collapsed ? 1 : 0}:${verticalOrigin}:${customImdgId ?? 'auto'}:${sealMode}:${Number(H).toFixed(2)}`;
  tagsGroup.userData = { isMaritimeTag: true, noCADEdge: true, _tagStamp: reqStamp, blackBackingCount: 0 };
  parentGroup.add(tagsGroup);

  const reattach = (patch) => attachMaritimeTagsToContainer({
    THREE, parentGroup, surfaceRoot, spec, L, W, H, paintHex, maxAnisotropy, verticalOrigin,
    seed, collapsed, enabled: true, isDangerousGoods, customImdgId, sealMode, onAttached, ...patch
  });
  const swapApi = {
    swapImdgPlacard: (nextId) => reattach({ isDangerousGoods: nextId !== null, customImdgId: nextId }),
    setSealMode: (nextMode) => reattach({ sealMode: nextMode }), getSealMode: () => sealMode
  };
  hostSurfaceRoot.userData.maritimeSwapApi = swapApi;
  for (let cur = doorInfo?.doorLeft?.parent; cur && cur !== hostSurfaceRoot; cur = cur.parent) cur.userData.maritimeSwapApi = swapApi;

  loadSharedMaritimeTagData().then(async (data) => {
    if (!data || !tagsGroup.parent || tagsGroup.userData._tagStamp !== reqStamp) return;
    const effH = Number(H) || spec.ext?.H || 2.591;
    const sizedSpec = { ...spec, ext: { L: Number(L) || spec.ext?.L || 6.058, W: Number(W) || spec.ext?.W || 2.438, H: effH } };
    const plan = generateCompliantContainerTags({
      isoSpec: sizedSpec, catalog: data.catalog, placementMatrix: data.matrix,
      seed, isDangerousGoods: customImdgId === null ? false : (customImdgId ? true : isDangerousGoods), collapsed, verticalOrigin
    });
    let placements = [...plan.placements];
    const activeImdgId = customImdgId !== undefined ? customImdgId : plan.primaryImdgId;
    const activeUn = activeImdgId ? resolveUnNumberForImdg(activeImdgId, '', seed) : plan.resolvedUnNumber;

    if (customImdgId !== undefined) {
      placements = placements.filter((p) => p.item.category !== '01_imdg_placards');
      if (customImdgId) {
        const swapItem = data.catalog.items.find((i) => i.id === customImdgId);
        const tk = resolveMaritimeTagTarget(sizedSpec, data.matrix);
        if (swapItem) computeAutoPlacementSlots(sizedSpec.ext, tk, swapItem, data.matrix, { verticalOrigin }).forEach((slot) => placements.push({ item: swapItem, slot, resolvedUnNumber: activeUn }));
      }
    }
    // Eliminate duplicate HC triangles/tape on side walls when GLB already carries baked HC markings!
    placements = placements.filter((p) => {
      if (bakedInfo.hasBakedHcTri && p.item.id === 'decal_high_cube_29m' && (p.slot.face === '+Z' || p.slot.face === '-Z')) return false;
      if (bakedInfo.hasBakedHcTape && p.item.id === 'decal_high_cube_tape' && (p.slot.face === '+Z' || p.slot.face === '-Z')) return false;
      return true;
    });

    if (isIsoTankTarget(plan.targetKey) && tankGeo) {
      const racks = buildIsoTankPlacardRacks(THREE, tankGeo);
      if (racks) { tagsGroup.add(racks); tagsGroup.userData.hasTankPlacardRack = true; }
    }

    const placer = getSharedPlacer();
    const models = await Promise.all(placements.map((p) => placer.loadTagModel(p.item).catch(() => null)));
    if (!tagsGroup.parent || tagsGroup.userData._tagStamp !== reqStamp) { models.forEach((m) => m && placer.disposeObject(m)); return; }

    const surfaceMeshes = collectContainerSurfaceMeshes(hostSurfaceRoot);
    const mountedPlates = {};
    const narrowBeamH = (effH <= 0.45 || collapsed) ? Math.min(0.24, effH - 0.12) : null;

    placements.forEach((p, idx) => {
      const obj = models[idx]; if (!obj) return;
      if (p.item.id === 'plate_csc_combined') mountedPlates.csc = applyDynamicCscPlateTexture(THREE, obj, { spec: sizedSpec, beamHeightM: narrowBeamH, maxAnisotropy });
      else if (p.item.id === 'plate_iso_tank_data') mountedPlates.isoTank = applyDynamicIsoTankPlateTexture(THREE, obj, { spec: sizedSpec, maxAnisotropy });
      else if (p.item.id.includes('orange_panel')) mountedPlates.unNumber = applyDynamicUnOrangePanelTexture(THREE, obj, { unNumber: p.resolvedUnNumber || activeUn, imdgId: activeImdgId, panelId: p.item.id, maxAnisotropy });
      const isSwappable = p.item.category === '01_imdg_placards' || p.item.category === '02_imdg_subsidiary_marks';
      if (isSwappable) applyAntiZFightPolygonOffset(obj);

      const doorMount = resolveRearDoorMount({ item: p.item, slot: p.slot, doorInfo });
      if (doorMount?.skip) { placer.disposeObject(obj); return; }
      if (doorMount?.doorRightHardware) { mountDoorRightSealOrTag(obj, { item: p.item, rightHw: doorMount.rightHw, doorRight: doorMount.doorRight, sealMode, slot: p.slot }); return; }
      if (doorMount?.parentNode) {
        obj.position.set(...doorMount.localPos); obj.rotation.set(0, doorMount.localRotY, 0); obj.scale.setScalar(doorMount.scale || 1);
        obj.userData.isDoorAttachedTag = true; obj.userData.swappableSlot = Boolean(doorMount.swappable);
        obj.traverse((o) => {
          o.userData.isMaritimeTag = true; o.userData.noCADEdge = true; o.userData.swappableSlot = Boolean(doorMount.swappable);
          o.userData.anatomyHotspotId = p.item.id === 'plate_csc_combined' ? 'csc_acep_plate' : (doorMount.swappable ? 'imdg_placard_and_marks' : undefined);
        });
        doorMount.parentNode.add(obj); return;
      }

      if (isIsoTankTarget(plan.targetKey) && tankGeo) {
        const tp = resolveIsoTankPlacement({ item: p.item, slot: p.slot, tankGeo });
        if (tp) {
          const nextSlot = { ...p.slot, pos: tp.pos, normal: tp.normal, scale: tp.scale ?? p.slot.scale };
          if (tp.aluminumDiamondOnly) styleIsoTankAluminumHolder(THREE, obj);
          if (tp.conformalCylinder) conformDecalToCylinder(THREE, obj, { radiusM: tankGeo.radiusM, radialOffsetM: 0.0025, segsU: 16, segsV: 4 });
          placer.attachAtLocalSlot(obj, nextSlot, { targetGroup: tagsGroup, surfaceMeshes: null, surfaceOffsetM: 0.001, itemDims: p.item.dimensions_m, targetKey: plan.targetKey });
          obj.traverse((o) => { o.userData.swappableSlot = Boolean(tp.swappable); if (tp.swappable) o.userData.anatomyHotspotId = 'imdg_placard_and_marks'; });
          return;
        }
      }

      const slotToPlace = (p.item.id === 'plate_csc_combined' && narrowBeamH)
        ? { ...p.slot, pos: [p.slot.pos[0], (verticalOrigin === 'center' ? -effH * 0.5 : 0) + Math.min(effH * 0.5, effH - 0.085), p.slot.pos[2]] }
        : p.slot;
      placer.attachAtLocalSlot(obj, slotToPlace, { targetGroup: tagsGroup, surfaceMeshes, surfaceOffsetM: SURFACE_OFFSET_M, itemDims: p.item.dimensions_m, targetKey: plan.targetKey });
      if (isSwappable) obj.traverse((o) => { o.userData.swappableSlot = true; o.userData.anatomyHotspotId = 'imdg_placard_and_marks'; });
    });

    tagsGroup.userData.targetKey = plan.targetKey; tagsGroup.userData.selectedTagIds = placements.map((p) => p.item.id);
    hostSurfaceRoot.userData.lastMountedPlateData = mountedPlates;
    if (typeof onAttached === 'function') onAttached(tagsGroup, plan);
    if (typeof window !== 'undefined') {
      window.__LIFTING_RUNTIME__?.anatomyInspector?.rebuild?.();
      window.sceneRenderer?.invalidateShadows?.(); window.sceneRenderer?.render?.(1 / 60);
    }
  }).catch((err) => { console.error('❌ [MARITIME_TAGS - ATTACH]:', err); });
}
