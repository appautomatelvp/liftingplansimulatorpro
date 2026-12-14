// @purpose: Cầu nối gắn Tem Hàng Hải bám mặt thực Raycast 5 điểm, uốn cong ISO Tank, gắn Seal/Thẻ treo làm con Door_Right_Pivot & Popover click (/app/ & /academy/)
import { TAG_LIBRARY_BASE_URL } from '../core/SafeLiftTagCatalog.js';
import { generateCompliantContainerTags } from '../core/MaritimeTagRandomizer.js';
import { MaritimeTagPlacer } from './MaritimeTagPlacer.js';
import {
  collectContainerSurfaceMeshes,
  measureTankVesselCylinder,
  findDoorRightLatchAnchor
} from './CurvedSurfaceDecalHelper.js';
import { bindMaritimeTagClickInspector } from './MaritimeTagPopover.js';

const TAGS_GROUP_NAME = 'MaritimeTagsGroup';
const SURFACE_OFFSET_M = 0.002;

let _sharedPlacer = null;
let _sharedDataPromise = null;

function isBrowserHttp() {
  return typeof window !== 'undefined' && /^https?:$/i.test(window.location?.protocol || '');
}

function getSharedPlacer() {
  if (!_sharedPlacer) {
    _sharedPlacer = new MaritimeTagPlacer({ baseUrl: TAG_LIBRARY_BASE_URL, maxCache: 32 });
  }
  return _sharedPlacer;
}

export async function loadSharedMaritimeTagData(baseUrl = TAG_LIBRARY_BASE_URL) {
  if (!isBrowserHttp() || typeof fetch !== 'function') return null;
  if (!_sharedDataPromise) {
    const clean = baseUrl.replace(/\/+$/, '');
    _sharedDataPromise = Promise.all([
      fetch(`${clean}/catalog.json`).then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status} catalog.json`);
        return r.json();
      }),
      fetch(`${clean}/placement_matrix.json`).then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status} placement_matrix.json`);
        return r.json();
      })
    ]).then(([catalog, matrix]) => ({ catalog, matrix }))
      .catch((err) => {
        _sharedDataPromise = null;
        console.error('❌ [MARITIME_TAGS - LOAD_JSON]: Không tải được catalog/placement_matrix', err);
        return null;
      });
  }
  return _sharedDataPromise;
}

export function clearMaritimeTagsFromParent(parentGroup) {
  if (!parentGroup) return;
  const placer = getSharedPlacer();
  const stale = [];
  parentGroup.traverse((o) => {
    if (o.name === TAGS_GROUP_NAME || o.userData?.isDoorAttachedTag) stale.push(o);
  });
  for (const node of stale) {
    node.parent?.remove(node);
    placer.disposeObject(node);
  }
}

export function bindAcademyMaritimeTagControls({ backdrop, THREE, scene, camera, renderer, getSpec, getVariant, isEn } = {}) {
  let showTags = true;
  let tagSeed = 101;
  const tagsBtn = backdrop?.querySelector('[data-ac3d-tags]');
  const randBtn = backdrop?.querySelector('[data-ac3d-tags-rand]');
  if (renderer?.domElement) {
    bindMaritimeTagClickInspector({
      THREE,
      domElement: renderer.domElement,
      getCamera: () => camera,
      getScene: () => scene,
      getIsEn: () => isEn
    });
  }
  const syncTags = () => {
    const spec = getSpec?.();
    if (!spec || !scene) return;
    const variant = getVariant?.() || 'default';
    const acH = variant === 'collapsed' && spec.collapsedH ? spec.collapsedH : spec.ext.H;
    attachMaritimeTagsToContainer({
      THREE, parentGroup: scene, surfaceRoot: scene, spec,
      L: spec.ext.L, W: spec.ext.W, H: acH,
      verticalOrigin: 'bottom', seed: tagSeed, collapsed: variant === 'collapsed', enabled: showTags
    });
  };
  tagsBtn?.addEventListener('click', () => {
    showTags = !showTags;
    tagsBtn.classList.toggle('is-active', showTags);
    tagsBtn.textContent = showTags ? (isEn ? '🏷️ ISO Tags: ON' : '🏷️ Tem chuẩn: BẬT') : (isEn ? '🏷️ ISO Tags: OFF' : '🏷️ Tem chuẩn: TẮT');
    syncTags();
  });
  randBtn?.addEventListener('click', () => {
    tagSeed = ((tagSeed * 1664525 + 1013904223) >>> 0) % 100000;
    if (!showTags) {
      showTags = true;
      tagsBtn?.classList.add('is-active');
      if (tagsBtn) tagsBtn.textContent = isEn ? '🏷️ ISO Tags: ON' : '🏷️ Tem chuẩn: BẬT';
    }
    syncTags();
  });
  return { syncTags };
}

export function attachMaritimeTagsToContainer({
  THREE,
  parentGroup,
  surfaceRoot = null,
  spec,
  L,
  W,
  H,
  verticalOrigin = 'bottom',
  seed = 101,
  collapsed = false,
  enabled = true,
  isDangerousGoods = null,
  onAttached = null
} = {}) {
  if (!THREE || !parentGroup || !spec) return;
  clearMaritimeTagsFromParent(parentGroup);
  if (!enabled || !isBrowserHttp()) return;

  if (typeof window !== 'undefined' && window.sceneRenderer?.renderer?.domElement) {
    bindMaritimeTagClickInspector({
      THREE,
      domElement: window.sceneRenderer.renderer.domElement,
      getCamera: () => window.sceneRenderer?.camera,
      getScene: () => window.sceneRenderer?.scene,
      getIsEn: () => window.__LIFTING_RUNTIME__?.api?.getState?.()?.lang === 'en'
    });
  }

  const tagsGroup = new THREE.Group();
  tagsGroup.name = TAGS_GROUP_NAME;
  tagsGroup.userData.isMaritimeTag = true;
  tagsGroup.userData.noCADEdge = true;
  const reqStamp = `${spec.isoCode}:${seed}:${collapsed ? 1 : 0}:${verticalOrigin}:${Number(L).toFixed(2)}:${Number(H).toFixed(2)}`;
  tagsGroup.userData._tagStamp = reqStamp;
  parentGroup.add(tagsGroup);

  loadSharedMaritimeTagData().then(async (data) => {
    if (!data || !tagsGroup.parent || tagsGroup.userData._tagStamp !== reqStamp) return;
    const sizedSpec = {
      ...spec,
      ext: { L: Number(L) || spec.ext?.L || 6.058, W: Number(W) || spec.ext?.W || 2.438, H: Number(H) || spec.ext?.H || 2.591 }
    };
    const plan = generateCompliantContainerTags({
      isoSpec: sizedSpec,
      catalog: data.catalog,
      placementMatrix: data.matrix,
      seed,
      isDangerousGoods,
      collapsed,
      verticalOrigin
    });
    tagsGroup.userData.targetKey = plan.targetKey;
    tagsGroup.userData.selectedTagIds = plan.selectedTagIds;

    const placer = getSharedPlacer();
    const models = await Promise.all(plan.placements.map((p) => placer.loadTagModel(p.item).catch(() => null)));
    if (!tagsGroup.parent || tagsGroup.userData._tagStamp !== reqStamp) {
      models.forEach((m) => m && placer.disposeObject(m));
      return;
    }

    const hostSurfaceRoot = surfaceRoot || parentGroup;
    const surfaceMeshes = collectContainerSurfaceMeshes(hostSurfaceRoot);
    const tankCylinder = plan.targetKey === 'ISO_Tank' ? measureTankVesselCylinder(THREE, hostSurfaceRoot) : null;
    const doorAnchor = findDoorRightLatchAnchor(THREE, hostSurfaceRoot);

    plan.placements.forEach((p, idx) => {
      const obj = models[idx];
      if (!obj) return;
      const isDoorHardware = doorAnchor && (p.item.id === 'seal_3d_iso17712_bolt' || p.item.id.startsWith('tag_3d_'));
      if (isDoorHardware) {
        const isBolt = p.item.id === 'seal_3d_iso17712_bolt';
        obj.position.copy(doorAnchor.localLatch);
        obj.position.y += isBolt ? 0.0 : 0.05;
        obj.rotation.set(0, Math.PI * 0.5, 0);
        obj.userData.isDoorAttachedTag = true;
        obj.userData.isMaritimeTag = true;
        obj.traverse((o) => {
          o.userData.isMaritimeTag = true;
          o.userData.noCADEdge = true;
          if (o.userData.tagMeta) {
            o.userData.tagMeta = { ...o.userData.tagMeta, slotDescVi: p.slot.desc_vi, slotDescEn: p.slot.desc_en };
          }
        });
        doorAnchor.doorRightNode.add(obj);
        return;
      }

      // On ISO Tank, mount IMDG placards 3 mm flush in front of the 4 aluminum 3D placard holders
      const tankPlacardOffset = (plan.targetKey === 'ISO_Tank' && p.item.category === '01_imdg_placards') ? 0.008 : SURFACE_OFFSET_M;
      placer.attachAtLocalSlot(obj, p.slot, {
        targetGroup: tagsGroup,
        surfaceMeshes,
        surfaceOffsetM: tankPlacardOffset,
        itemDims: p.item.dimensions_m,
        tankCylinder,
        targetKey: plan.targetKey
      });
    });

    if (typeof onAttached === 'function') onAttached(tagsGroup, plan);
    if (typeof window !== 'undefined') {
      window.sceneRenderer?.invalidateShadows?.();
      window.sceneRenderer?.render?.(1 / 60);
    }
  }).catch((err) => {
    console.error('❌ [MARITIME_TAGS - ATTACH]: Lỗi gắn tem container 3D', err);
  });
}
