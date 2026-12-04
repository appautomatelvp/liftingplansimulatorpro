// @purpose: Trình xem 3D On-Demand cho đủ 23 kiện Cẩm nang (35 mã ISO .glb ?v=8 + 8 Hàng Dự Án + Kiện OOG Flat Rack), tắt khung vàng mặc định, chỉnh thông số & chuyển sang /app/
import { ISO_FAMILIES, getIsoContainerSpec, resolveContainerGlbUrl } from '../core/IsoContainerCatalog.js';
import { stripContainerWeathering, withGlbCacheBust } from '../graphics/IsoContainerGlbLoader.js';
import { resolveContrastInkHex, computeContrastRatio, applyContainerPaintAndContrast } from '../graphics/ContainerPaintAndContrast.js';
import { resolveSmartColorForContext } from '../graphics/SmartContainerColorPolicy.js';
import { getIsoFamilyProfile, getProjectCargoProfile } from './academy_cargo_profiles.js';
import { defaultWeightForIso, bindModalParamInputs } from './academy_3d_param_ui.js';
import { defaultVariantForSpec, disposeSceneTree, setupAcademyThreeScene, mountCenteredGlbWithCage } from './academy_3d_scene.js';
import {
  buildAcademyTo3dUrl, renderSpecTableRows, renderIsoFamilyAndSiblingBar,
  renderVariantButtonsHtml, renderSmartSwatchesHtml, renderProfileDetailsHtml,
  renderParamControlsHtml, renderAcademy3dModalHtml
} from './academy_3d_viewer_ui.js';

export { buildAcademyTo3dUrl };

export async function openAcademy3dViewer({ isoCode = null, projectCargoId = null, lang = 'vi' } = {}) {
  if (typeof document === 'undefined') return null;
  const isEn = lang === 'en';
  const mode = projectCargoId ? 'project' : 'iso';
  const projectProfile = mode === 'project' ? (getProjectCargoProfile(projectCargoId) || getProjectCargoProfile('crate')) : null;
  let spec = mode === 'iso' ? (getIsoContainerSpec(isoCode) || getIsoContainerSpec('22G1')) : null;
  let variant = mode === 'iso' ? defaultVariantForSpec(spec) : 'default';
  let selectedColor = null;
  let showCage = false; // Default OFF — clean container/Flat Rack without distracting yellow bounding box!

  let L = projectProfile ? projectProfile.defaultDims.L : spec.ext.L;
  let W = projectProfile ? projectProfile.defaultDims.W : spec.ext.W;
  let H = projectProfile ? projectProfile.defaultDims.H : spec.ext.H;
  let weight = projectProfile ? projectProfile.defaultDims.weight : defaultWeightForIso(spec);
  let oogEnabled = Boolean(spec && (spec.category === 'flatrack' || spec.category === 'platform'));
  let oogL = spec ? Math.max(2.0, +(spec.ext.L - 1.2).toFixed(2)) : 8.0;
  let oogW = 2.8;
  let oogH = 2.1;

  let rafId = null, renderer = null, controls = null, scene = null, camera = null;
  let modelRoot = null, oogMesh = null, cageObj = null, destroyed = false;

  const currentCtx = () => ({
    mode, spec, projectProfile, isoCode: spec?.isoCode, projectId: projectProfile?.id,
    variant, color: selectedColor, weight, L, W, H, oogEnabled, oogL, oogW, oogH, isEn
  });

  document.getElementById('ac3d-viewer-backdrop')?.remove();
  const backdrop = document.createElement('div');
  backdrop.id = 'ac3d-viewer-backdrop';
  backdrop.className = 'ac3d-backdrop';
  backdrop.innerHTML = renderAcademy3dModalHtml(currentCtx());
  document.body.appendChild(backdrop);

  const q = (sel) => backdrop.querySelector(sel);
  const canvasHost = q('[data-ac3d-canvas]');
  const loadingEl = q('[data-ac3d-loading]');
  const launchEl = q('[data-ac3d-launch]');
  const titleEl = q('[data-ac3d-title]');

  const updateLaunchAndMeta = () => {
    if (titleEl) {
      titleEl.textContent = `🧊 ${mode === 'project' ? projectProfile.title[isEn ? 'en' : 'vi'] : (isEn ? spec.labelEn : spec.labelVi)}`;
    }
    const tableEl = q('[data-ac3d-table]');
    if (mode === 'iso' && tableEl) tableEl.innerHTML = renderSpecTableRows(spec, variant, isEn);
    if (launchEl) launchEl.href = buildAcademyTo3dUrl(currentCtx());
  };

  const syncContrastBadge = () => {
    const el = q('[data-ac3d-contrast]');
    if (!el || !spec) return;
    const hex = resolveSmartColorForContext({ category: spec.category, currentColor: selectedColor, bgMode: 'dark' });
    const ink = resolveContrastInkHex(hex);
    el.style.background = hex;
    el.style.color = ink;
    el.textContent = `${ink} · ${computeContrastRatio(hex, ink)}:1`;
  };

  const cleanup = () => {
    if (destroyed) return;
    destroyed = true;
    if (rafId) cancelAnimationFrame(rafId);
    window.removeEventListener('keydown', onKey);
    window.removeEventListener('resize', onResize);
    controls?.dispose?.();
    if (scene) disposeSceneTree(scene);
    if (renderer) { renderer.dispose(); renderer.forceContextLoss?.(); renderer.domElement?.remove?.(); }
    backdrop.remove();
  };

  const onKey = (e) => { if (e.key === 'Escape') cleanup(); };
  window.addEventListener('keydown', onKey);
  backdrop.addEventListener('click', (e) => { if (e.target === backdrop || e.target.closest('[data-ac3d-close]')) cleanup(); });

  const [THREE, { GLTFLoader }, { OrbitControls }, project3dMod] = await Promise.all([
    import('three'), import('three/examples/jsm/loaders/GLTFLoader.js'),
    import('three/examples/jsm/controls/OrbitControls.js'), import('./academy_project_3d.js')
  ]);
  if (destroyed) return { cleanup };

  ({ scene, camera, renderer, controls } = setupAcademyThreeScene(THREE, OrbitControls, canvasHost));

  const onResize = () => {
    if (destroyed || !renderer || !camera) return;
    const nw = Math.max(300, canvasHost.clientWidth || 560), nh = Math.max(280, canvasHost.clientHeight || 420);
    camera.aspect = nw / nh; camera.updateProjectionMatrix(); renderer.setSize(nw, nh);
  };
  window.addEventListener('resize', onResize);

  const syncDeckOogMesh = () => {
    if (oogMesh) { scene.remove(oogMesh); disposeSceneTree(oogMesh); oogMesh = null; }
    if (mode !== 'iso' || !spec || !oogEnabled) return;
    if (spec.category !== 'flatrack' && spec.category !== 'platform') return;
    oogMesh = project3dMod.buildAcademyDeckOogCrateMesh(THREE, {
      oogL, oogW, oogH, deckTopY: spec.deckTopY || 0.62
    });
    scene.add(oogMesh);
  };

  const renderProjectModel = () => {
    if (modelRoot) { scene.remove(modelRoot); disposeSceneTree(modelRoot); }
    if (cageObj) { scene.remove(cageObj); disposeSceneTree(cageObj); }
    modelRoot = project3dMod.buildAcademyProjectCargoMesh(THREE, projectProfile.id, { L, W, H });
    cageObj = mountCenteredGlbWithCage(THREE, scene, camera, controls, modelRoot, showCage);
    updateLaunchAndMeta();
    if (loadingEl) loadingEl.style.display = 'none';
  };

  const loader = new GLTFLoader();
  const loadIsoModel = () => {
    const url = withGlbCacheBust(resolveContainerGlbUrl(spec.isoCode, {
      tarp: variant !== 'noTarp', collapsed: variant === 'collapsed', roofOpen: variant === 'openRoof'
    }));
    if (loadingEl) loadingEl.style.display = 'flex';
    loader.load(url, (gltf) => {
      if (destroyed) { disposeSceneTree(gltf.scene); return; }
      if (modelRoot) { scene.remove(modelRoot); disposeSceneTree(modelRoot); }
      if (cageObj) { scene.remove(cageObj); disposeSceneTree(cageObj); }
      modelRoot = gltf.scene;
      stripContainerWeathering(modelRoot);
      cageObj = mountCenteredGlbWithCage(THREE, scene, camera, controls, modelRoot, showCage);
      selectedColor = resolveSmartColorForContext({ category: spec.category, currentColor: selectedColor, bgMode: 'dark' });
      applyContainerPaintAndContrast(modelRoot, selectedColor, { category: spec.category, tankFrameOnly: !!spec.tankFrameOnly });
      syncDeckOogMesh();
      syncContrastBadge();
      updateLaunchAndMeta();
      if (loadingEl) loadingEl.style.display = 'none';
    }, undefined, () => {
      if (loadingEl) loadingEl.textContent = isEn ? 'Failed to load GLB model.' : 'Không tải được mô hình .glb.';
    });
  };

  const bindParamInputs = () => bindModalParamInputs(backdrop, {
    onValueChange: (key, v) => {
      if (key === 'L') L = v;
      else if (key === 'W') W = v;
      else if (key === 'H') H = v;
      else if (key === 'weight') weight = v;
      else if (key === 'oogL') oogL = v;
      else if (key === 'oogW') oogW = v;
      else if (key === 'oogH') oogH = v;
      if (mode === 'project' && (key === 'L' || key === 'W' || key === 'H')) renderProjectModel();
      if (mode === 'iso' && key.startsWith('oog')) syncDeckOogMesh();
      updateLaunchAndMeta();
    },
    onToggleOog: () => {
      oogEnabled = !oogEnabled;
      q('[data-ac3d-params]').innerHTML = renderParamControlsHtml(currentCtx());
      bindParamInputs();
      syncDeckOogMesh();
      updateLaunchAndMeta();
    }
  });

  const switchIsoCode = (nextCode) => {
    const next = getIsoContainerSpec(nextCode);
    if (!next) return;
    spec = next;
    variant = defaultVariantForSpec(spec);
    weight = defaultWeightForIso(spec);
    oogEnabled = spec.category === 'flatrack' || spec.category === 'platform';
    oogL = Math.max(2.0, +(spec.ext.L - 1.2).toFixed(2));
    selectedColor = resolveSmartColorForContext({ category: spec.category, currentColor: null, bgMode: 'dark' });
    q('[data-ac3d-fam-bar]').innerHTML = renderIsoFamilyAndSiblingBar(spec, isEn);
    q('[data-ac3d-profile]').innerHTML = renderProfileDetailsHtml(getIsoFamilyProfile(spec.category), isEn);
    q('[data-ac3d-params]').innerHTML = renderParamControlsHtml(currentCtx());
    q('[data-ac3d-variants]').innerHTML = renderVariantButtonsHtml(spec, variant, isEn);
    q('[data-ac3d-swatches]').innerHTML = renderSmartSwatchesHtml(spec, isEn);
    bindIsoControls();
    bindParamInputs();
    updateLaunchAndMeta();
    loadIsoModel();
  };

  const bindIsoControls = () => {
    backdrop.querySelectorAll('[data-ac3d-fam]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const fam = ISO_FAMILIES.find((f) => f.id === btn.dataset.ac3dFam);
        if (fam?.codes?.length) switchIsoCode(fam.id === 'dry' ? '22G1' : (fam.id === 'flatrack' ? '42P3' : fam.codes[0]));
      });
    });
    backdrop.querySelectorAll('[data-ac3d-code]').forEach((btn) => {
      btn.addEventListener('click', () => switchIsoCode(btn.dataset.ac3dCode));
    });
    backdrop.querySelectorAll('[data-ac3d-var]').forEach((btn) => {
      btn.addEventListener('click', () => {
        variant = btn.dataset.ac3dVar;
        backdrop.querySelectorAll('[data-ac3d-var]').forEach((b) => b.classList.toggle('is-active', b === btn));
        updateLaunchAndMeta();
        loadIsoModel();
      });
    });
    backdrop.querySelectorAll('[data-ac3d-color]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (btn.disabled) return;
        selectedColor = resolveSmartColorForContext({ category: spec.category, currentColor: btn.dataset.ac3dColor || null, bgMode: 'dark' });
        backdrop.querySelectorAll('.ac3d-swatch').forEach((b) => b.classList.toggle('is-active', b === btn));
        if (modelRoot) applyContainerPaintAndContrast(modelRoot, selectedColor, { category: spec.category, tankFrameOnly: !!spec.tankFrameOnly });
        syncContrastBadge();
        updateLaunchAndMeta();
      });
    });
  };

  if (mode === 'iso') bindIsoControls();
  bindParamInputs();

  const cageBtn = q('[data-ac3d-cage]');
  cageBtn?.addEventListener('click', () => {
    showCage = !showCage;
    if (cageObj) cageObj.visible = showCage;
    cageBtn.classList.toggle('is-active', showCage);
    cageBtn.textContent = showCage ? (isEn ? '📏 L×W×H Frame: ON' : '📏 Khung đo L×W×H: BẬT') : (isEn ? '📏 L×W×H Frame: OFF' : '📏 Khung đo L×W×H: TẮT');
  });

  if (mode === 'project') renderProjectModel();
  else loadIsoModel();

  const loop = () => {
    if (destroyed) return;
    controls.update();
    renderer.render(scene, camera);
    rafId = requestAnimationFrame(loop);
  };
  rafId = requestAnimationFrame(loop);
  return { cleanup };
}
