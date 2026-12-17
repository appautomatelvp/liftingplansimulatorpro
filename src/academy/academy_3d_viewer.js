// @purpose: Trình xem 3D cỡ lớn cho Container ISO (.glb ?v=8) & 8 Hàng Dự Án (gắn cố định đầu trang hoặc Modal), thu gọn bảng & chuyển /app/
import { ISO_FAMILIES, getIsoContainerSpec, resolveContainerGlbUrl } from '../core/IsoContainerCatalog.js';
import { stripContainerWeathering, withGlbCacheBust } from '../graphics/IsoContainerGlbLoader.js';
import { resolveContrastInkHex, computeContrastRatio, applyContainerPaintAndContrast } from '../graphics/ContainerPaintAndContrast.js';
import { resolveSmartColorForContext } from '../graphics/SmartContainerColorPolicy.js';
import { animateFlatRackEndWalls, animateFlatRackWallBlockedBounce, setFlatRackEndWallsProgress, cancelFlatRackWallAnimation, syncOpenTopRoofBows } from '../graphics/FlatRackWallAnimator.js';
import { bindAcademyMaritimeTagControls } from '../graphics/ContainerMaritimeTagsHook.js';
import { bindAcademyAnatomyControls } from '../ui/ContainerAnatomyAppBridge.js';
import { getIsoFamilyProfile, getProjectCargoProfile } from './academy_cargo_profiles.js';
import { defaultWeightForIso, computeDeckOogBox, isAcademyOpenTopOverHeight, bindModalParamInputs } from './academy_3d_param_ui.js';
import { defaultVariantForSpec, disposeSceneTree, setupAcademyThreeScene, mountCenteredGlbWithCage, bindAcademyIsoModalControls } from './academy_3d_scene.js';
import { buildAcademyTo3dUrl, renderSpecTableRows, renderIsoFamilyAndSiblingBar, renderSmartSwatchesHtml, renderProfileDetailsHtml, renderParamControlsHtml, renderAcademy3dModalHtml, renderSidebarInnerHtml } from './academy_3d_viewer_ui.js';

export { buildAcademyTo3dUrl };

export async function openAcademy3dViewer({ isoCode = null, projectCargoId = null, lang = 'vi', hostEl = null } = {}) {
  if (typeof document === 'undefined') return null;
  const isEn = lang === 'en', inlineMode = Boolean(hostEl);
  let mode = projectCargoId ? 'project' : 'iso';
  let projectProfile = mode === 'project' ? (getProjectCargoProfile(projectCargoId) || getProjectCargoProfile('crate')) : null;
  let spec = mode === 'iso' ? (getIsoContainerSpec(isoCode) || getIsoContainerSpec('42G1')) : null;
  let variant = mode === 'iso' ? defaultVariantForSpec(spec) : 'default';
  let selectedColor = null, showRoofBows = true, wallBlockedMsg = '', tagCtrl = null;
  let showCage = false;
  let L = projectProfile ? projectProfile.defaultDims.L : spec.ext.L, W = projectProfile ? projectProfile.defaultDims.W : spec.ext.W, H = projectProfile ? projectProfile.defaultDims.H : spec.ext.H;
  let weight = projectProfile ? projectProfile.defaultDims.weight : defaultWeightForIso(spec);
  let oogEnabled = Boolean(spec && (spec.category === 'flatrack' || spec.category === 'platform'));
  let oogOh = 0.30, oogOwL = 0.30, oogOwR = 0.30, oogOlF = -0.40, oogOlR = -0.40;
  let oogL = spec ? Math.max(2.0, +(spec.ext.L - 1.2).toFixed(2)) : 8.0, oogW = 1.65, oogH = spec ? +(spec.ext.H * 1.05).toFixed(2) : 2.7;
  let rafId = null, renderer = null, controls = null, scene = null, camera = null, ro = null;
  let modelRoot = null, oogMesh = null, cageObj = null, anatomyCtrl = null, destroyed = false;

  const currentCtx = () => {
    const box = spec && (spec.category === 'flatrack' || spec.category === 'platform') ? computeDeckOogBox(spec, { oogOh, oogOwL, oogOwR, oogOlF, oogOlR }) : null;
    return { mode, spec, projectProfile, isoCode: spec?.isoCode, projectId: projectProfile?.id, variant, color: selectedColor, showRoofBows, wallBlockedMsg, weight, L, W, H, oogEnabled, oogL: box ? box.cL : oogL, oogW: box ? box.cW : oogW, oogH: box ? box.cH : oogH, oogOh, oogOwL, oogOwR, oogOlF, oogOlR, isEn };
  };

  let backdrop;
  if (inlineMode) {
    backdrop = hostEl;
    backdrop.innerHTML = renderAcademy3dModalHtml(currentCtx(), { inlineMode: true });
  } else {
    document.getElementById('ac3d-viewer-backdrop')?.remove();
    backdrop = document.createElement('div');
    backdrop.id = 'ac3d-viewer-backdrop';
    backdrop.className = 'ac3d-backdrop';
    backdrop.innerHTML = renderAcademy3dModalHtml(currentCtx(), { inlineMode: false });
    document.body.appendChild(backdrop);
  }
  const q = (sel) => backdrop.querySelector(sel);
  const canvasHost = q('[data-ac3d-canvas]'), loadingEl = q('[data-ac3d-loading]');

  const updateLaunchAndMeta = () => {
    const titleEl = q('[data-ac3d-title]'), launchEl = q('[data-ac3d-launch]');
    if (titleEl) titleEl.textContent = `🧊 ${mode === 'project' ? projectProfile.title[isEn ? 'en' : 'vi'] : (isEn ? spec.labelEn : spec.labelVi)}`;
    if (mode === 'iso' && q('[data-ac3d-table]')) q('[data-ac3d-table]').innerHTML = renderSpecTableRows(spec, variant, isEn);
    const sumEl = q('[data-ac3d-oog-summary]');
    if (sumEl && spec && (spec.category === 'flatrack' || spec.category === 'platform')) {
      const b = computeDeckOogBox(spec, { oogOh, oogOwL, oogOwR, oogOlF, oogOlR });
      sumEl.innerHTML = `📐 ${isEn ? 'Cargo box:' : 'Kiện quy đổi:'} <b>${b.cL.toFixed(2)}×${b.cW.toFixed(2)}×${b.cH.toFixed(2)} m</b>`;
    }
    if (launchEl) launchEl.href = buildAcademyTo3dUrl(currentCtx());
  };

  const syncContrastBadge = () => {
    const el = q('[data-ac3d-contrast]');
    if (!el || !spec) return;
    const hex = resolveSmartColorForContext({ category: spec.category, currentColor: selectedColor, bgMode: 'dark' });
    const ink = resolveContrastInkHex(hex);
    el.style.background = hex; el.style.color = ink; el.textContent = `${ink} · ${computeContrastRatio(hex, ink)}:1`;
  };
  const cleanup = () => {
    if (destroyed) return;
    destroyed = true;
    cancelFlatRackWallAnimation(modelRoot); anatomyCtrl?.dispose?.();
    if (rafId) cancelAnimationFrame(rafId); ro?.disconnect?.();
    if (!inlineMode) window.removeEventListener('keydown', onKey);
    window.removeEventListener('resize', onResize);
    controls?.dispose?.(); if (scene) disposeSceneTree(scene);
    if (renderer) { renderer.dispose(); renderer.forceContextLoss?.(); renderer.domElement?.remove?.(); }
    if (inlineMode) backdrop.innerHTML = ''; else backdrop.remove();
  };
  const onKey = (e) => { if (!inlineMode && e.key === 'Escape') cleanup(); };
  if (!inlineMode) window.addEventListener('keydown', onKey);
  backdrop.addEventListener('click', (e) => {
    if (e.target.closest('[data-ac3d-panel-collapse]')) { q('[data-ac3d-shell]')?.classList.toggle('is-panel-collapsed'); setTimeout(() => onResize?.(), 10); return; }
    if (!inlineMode && (e.target === backdrop || e.target.closest('[data-ac3d-close]'))) cleanup();
  });

  const [THREE, { GLTFLoader }, { OrbitControls }, project3dMod] = await Promise.all([
    import('three'), import('three/examples/jsm/loaders/GLTFLoader.js'),
    import('three/examples/jsm/controls/OrbitControls.js'), import('./academy_project_3d.js')
  ]);
  if (destroyed) return { cleanup };

  ({ scene, camera, renderer, controls } = setupAcademyThreeScene(THREE, OrbitControls, canvasHost));
  const onResize = () => {
    if (destroyed || !renderer || !camera) return;
    const nw = Math.max(300, canvasHost.clientWidth || 720), nh = Math.max(280, canvasHost.clientHeight || 520);
    camera.aspect = nw / nh; camera.updateProjectionMatrix(); renderer.setSize(nw, nh);
  };
  window.addEventListener('resize', onResize);
  if (typeof ResizeObserver !== 'undefined') { ro = new ResizeObserver(onResize); ro.observe(canvasHost); }

  const syncOogOverlayMesh = () => {
    if (oogMesh) { scene.remove(oogMesh); disposeSceneTree(oogMesh); oogMesh = null; }
    if (mode !== 'iso' || !spec || !oogEnabled) return;
    const fallbackDeck = spec.deckTopY || (spec.category === 'flatrack' || spec.category === 'platform' ? (spec.ext.L < 8 ? 0.365 : 0.648) : 0.368);
    const exactDeckTopY = project3dMod.measureWoodDeckTopY(THREE, modelRoot, fallbackDeck);
    if (spec.category === 'flatrack' || spec.category === 'platform') {
      const b = computeDeckOogBox(spec, { oogOh, oogOwL, oogOwR, oogOlF, oogOlR });
      oogMesh = project3dMod.buildAcademyDeckOogCrateMesh(THREE, { deckLenM: spec.ext.L, deckWidthM: spec.ext.W, oogL: b.cL, oogW: b.cW, oogH: b.cH, offsetX: b.offsetX, offsetZ: b.offsetZ, deckTopY: exactDeckTopY });
      scene.add(oogMesh);
    } else if (spec.variantType === 'tarp' || (spec.variantType === 'roof' && variant === 'openRoof')) {
      const overH = isAcademyOpenTopOverHeight(spec, { oogEnabled, oogH });
      if (modelRoot && spec.variantType === 'tarp') syncOpenTopRoofBows(modelRoot, { showRoofBows, overHeight: overH });
      oogMesh = project3dMod.buildAcademyOpenTopCargoMesh(THREE, { L: spec.ext.L, W: spec.ext.W, H: spec.ext.H, oogL, oogW, oogH, deckTopY: exactDeckTopY, withTarp: spec.variantType === 'tarp' && variant !== 'noTarp' });
      scene.add(oogMesh);
    }
  };
  const renderProjectModel = () => {
    if (modelRoot) { scene.remove(modelRoot); disposeSceneTree(modelRoot); }
    if (cageObj) { scene.remove(cageObj); disposeSceneTree(cageObj); }
    modelRoot = project3dMod.buildAcademyProjectCargoMesh(THREE, projectProfile.id, { L, W, H });
    cageObj = mountCenteredGlbWithCage(THREE, scene, camera, controls, modelRoot, showCage);
    updateLaunchAndMeta(); if (loadingEl) loadingEl.style.display = 'none';
  };

  const loader = new GLTFLoader();
  const loadIsoModel = ({ keepCamera = false, onAfterMount = null } = {}) => {
    const overH = isAcademyOpenTopOverHeight(spec, { oogEnabled, oogH });
    const rawUrl = spec.variantType === 'wall' ? spec.variants.erected : resolveContainerGlbUrl(spec.isoCode, { tarp: variant !== 'noTarp', overHeightCargo: overH, collapsed: false, roofOpen: variant === 'openRoof' });
    if (loadingEl && !keepCamera) loadingEl.style.display = 'flex';
    loader.load(withGlbCacheBust(rawUrl), (gltf) => {
      if (destroyed) { disposeSceneTree(gltf.scene); return; }
      cancelFlatRackWallAnimation(modelRoot);
      if (modelRoot) { scene.remove(modelRoot); disposeSceneTree(modelRoot); }
      if (cageObj) { scene.remove(cageObj); disposeSceneTree(cageObj); }
      modelRoot = gltf.scene;
      stripContainerWeathering(modelRoot, spec);
      cageObj = mountCenteredGlbWithCage(THREE, scene, camera, controls, modelRoot, showCage, { keepCamera });
      selectedColor = resolveSmartColorForContext({ category: spec.category, currentColor: selectedColor, bgMode: 'dark' });
      applyContainerPaintAndContrast(modelRoot, selectedColor, { category: spec.category, tankFrameOnly: !!spec.tankFrameOnly });
      if (spec.variantType === 'tarp') syncOpenTopRoofBows(modelRoot, { showRoofBows, overHeight: overH });
      if (spec.variantType === 'wall') setFlatRackEndWallsProgress(modelRoot, variant === 'collapsed' ? 1 : 0);
      onAfterMount?.(modelRoot); tagCtrl?.syncTags?.(); syncOogOverlayMesh(); syncContrastBadge(); updateLaunchAndMeta();
      if (loadingEl) loadingEl.style.display = 'none';
    }, undefined, () => { if (loadingEl) loadingEl.textContent = isEn ? 'Failed to load GLB model.' : 'Không tải được mô hình .glb.'; });
  };

  const rerenderParamsCard = () => { q('[data-ac3d-params]').innerHTML = renderParamControlsHtml(currentCtx()); if (mode === 'iso') bindIsoControls(); bindParamInputs(); };
  const bindParamInputs = () => bindModalParamInputs(backdrop, {
    onValueChange: (key, v) => {
      const prevOh = isAcademyOpenTopOverHeight(spec, { oogEnabled, oogH });
      const map = { L: (x) => { L = x; }, W: (x) => { W = x; }, H: (x) => { H = x; }, weight: (x) => { weight = x; }, oogL: (x) => { oogL = x; }, oogW: (x) => { oogW = x; }, oogH: (x) => { oogH = x; }, oogOh: (x) => { oogOh = x; }, oogOwL: (x) => { oogOwL = x; }, oogOwR: (x) => { oogOwR = x; }, oogOlF: (x) => { oogOlF = x; }, oogOlR: (x) => { oogOlR = x; } };
      map[key]?.(v);
      if (mode === 'project' && (key === 'L' || key === 'W' || key === 'H')) renderProjectModel();
      if (mode === 'iso' && key.startsWith('oog')) {
        if (spec.variantType === 'tarp' && prevOh !== isAcademyOpenTopOverHeight(spec, { oogEnabled, oogH })) { rerenderParamsCard(); loadIsoModel({ keepCamera: true }); }
        else syncOogOverlayMesh();
      }
      updateLaunchAndMeta();
    },
    onToggleOog: () => { oogEnabled = !oogEnabled; wallBlockedMsg = ''; rerenderParamsCard(); if (spec?.variantType === 'tarp') loadIsoModel({ keepCamera: true }); else syncOogOverlayMesh(); updateLaunchAndMeta(); }
  });

  const bindSidebarGlobals = () => {
    if (mode === 'iso') { bindIsoControls(); anatomyCtrl?.dispose?.(); anatomyCtrl = bindAcademyAnatomyControls({ backdrop, THREE, renderer, controls, camera, getModelRoot: () => modelRoot, getSpec: () => spec, isEn }); tagCtrl = bindAcademyMaritimeTagControls({ backdrop, THREE, scene, camera, renderer, getSpec: () => spec, getVariant: () => variant, getPaintHex: () => selectedColor, isEn, onAfterAttach: () => anatomyCtrl?.rebuild?.() }); }
    bindParamInputs();
    const cageBtn = q('[data-ac3d-cage]');
    cageBtn?.addEventListener('click', () => { showCage = !showCage; if (cageObj) cageObj.visible = showCage; cageBtn.classList.toggle('is-active', showCage); cageBtn.textContent = showCage ? (isEn ? '📏 L×W×H Frame: ON' : '📏 Khung đo L×W×H: BẬT') : (isEn ? '📏 L×W×H Frame: OFF' : '📏 Khung đo L×W×H: TẮT'); });
  };

  const switchIsoCode = (nextCode) => {
    const next = getIsoContainerSpec(nextCode); if (!next) return;
    const prevMode = mode; mode = 'iso'; projectProfile = null;
    spec = next; variant = defaultVariantForSpec(spec); showRoofBows = true; wallBlockedMsg = '';
    L = spec.ext.L; W = spec.ext.W; H = spec.ext.H; weight = defaultWeightForIso(spec);
    oogEnabled = spec.category === 'flatrack' || spec.category === 'platform';
    oogOh = 0.30; oogOwL = 0.30; oogOwR = 0.30; oogOlF = -0.40; oogOlR = -0.40;
    oogL = Math.max(2.0, +(spec.ext.L - 1.2).toFixed(2)); oogW = Math.min(1.65, +(spec.ext.W - 0.5).toFixed(2)); oogH = +(spec.ext.H * 1.05).toFixed(2);
    selectedColor = resolveSmartColorForContext({ category: spec.category, currentColor: null, bgMode: 'dark' });
    if (prevMode !== 'iso' && q('[data-ac3d-sidebar]')) { q('[data-ac3d-sidebar]').innerHTML = renderSidebarInnerHtml(currentCtx()); bindSidebarGlobals(); }
    else {
      if (q('[data-ac3d-fam-bar]')) q('[data-ac3d-fam-bar]').innerHTML = renderIsoFamilyAndSiblingBar(spec, isEn);
      if (q('[data-ac3d-profile]')) q('[data-ac3d-profile]').innerHTML = renderProfileDetailsHtml(getIsoFamilyProfile(spec.category), isEn);
      if (q('[data-ac3d-swatches]')) q('[data-ac3d-swatches]').innerHTML = renderSmartSwatchesHtml(spec, isEn);
      rerenderParamsCard();
    }
    updateLaunchAndMeta(); loadIsoModel();
  };
  const showTarget = ({ isoCode: nextIso = null, projectCargoId: nextProj = null } = {}) => {
    if (nextProj) {
      const nextProf = getProjectCargoProfile(nextProj); if (!nextProf) return;
      mode = 'project'; projectProfile = nextProf; spec = null; wallBlockedMsg = '';
      L = nextProf.defaultDims.L; W = nextProf.defaultDims.W; H = nextProf.defaultDims.H; weight = nextProf.defaultDims.weight; oogEnabled = false;
      if (q('[data-ac3d-sidebar]')) { q('[data-ac3d-sidebar]').innerHTML = renderSidebarInnerHtml(currentCtx()); bindSidebarGlobals(); }
      renderProjectModel();
    } else if (nextIso) switchIsoCode(nextIso);
  };

  const bindIsoControls = () => bindAcademyIsoModalControls(backdrop, {
    ISO_FAMILIES, getSpec: () => spec, getVariant: () => variant, getOogEnabled: () => oogEnabled,
    setVariant: (v) => { variant = v; wallBlockedMsg = ''; }, setShowRoofBows: (v) => { showRoofBows = v; },
    getModelRoot: () => modelRoot, isDestroyed: () => destroyed, switchIsoCode, updateLaunchAndMeta, loadIsoModel,
    onVariantSettled: () => { rerenderParamsCard(); tagCtrl?.syncTags?.(); },
    onWallBlocked: () => { wallBlockedMsg = isEn ? '⚠️ Cargo on deck blocks folding! Switch to Empty Tare, fold walls first, then reload cargo.' : '⚠️ Đang có hàng trên sàn nên vách bị cấn! Chuyển sang "Cont rỗng", gập vách trước rồi mới bật lại hàng.'; rerenderParamsCard(); },
    animateFlatRackEndWalls, animateFlatRackWallBlockedBounce, syncOpenTopRoofBows,
    onColorPick: (rawHex) => { selectedColor = resolveSmartColorForContext({ category: spec.category, currentColor: rawHex, bgMode: 'dark' }); if (modelRoot) applyContainerPaintAndContrast(modelRoot, selectedColor, { category: spec.category, tankFrameOnly: !!spec.tankFrameOnly }); tagCtrl?.syncTags?.(); syncContrastBadge(); updateLaunchAndMeta(); }
  });

  bindSidebarGlobals();
  if (mode === 'project') renderProjectModel(); else loadIsoModel();
  const loop = () => { if (destroyed) return; controls.update(); renderer.render(scene, camera); rafId = requestAnimationFrame(loop); };
  rafId = requestAnimationFrame(loop);
  return { cleanup, showTarget };
}
