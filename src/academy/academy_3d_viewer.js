// @purpose: Trình xem 3D On-Demand (Lazy dynamic import Three.js + 46 file .glb) cho Cẩm nang 2D: xoay 360°, 3 kiểu biến thể, khung đo L×W×H & dispose sạch VRAM
import { getIsoContainerSpec, resolveContainerGlbUrl } from '../core/IsoContainerCatalog.js';
import { stripContainerWeathering } from '../graphics/IsoContainerGlbLoader.js';
import {
  resolveContrastInkHex,
  computeContrastRatio,
  applyContainerPaintAndContrast
} from '../graphics/ContainerPaintAndContrast.js';
import { resolveSmartColorForContext } from '../graphics/SmartContainerColorPolicy.js';
import {
  defaultVariantForSpec,
  disposeSceneTree,
  setupAcademyThreeScene,
  mountCenteredGlbWithCage
} from './academy_3d_scene.js';
import {
  buildAcademyTo3dUrl,
  renderSpecTableRows,
  renderVariantButtonsHtml,
  renderSmartSwatchesHtml,
  renderAcademy3dModalHtml
} from './academy_3d_viewer_ui.js';

export { buildAcademyTo3dUrl };

export async function openAcademy3dViewer({ isoCode = '22G1', lang = 'vi' } = {}) {
  if (typeof document === 'undefined') return null;
  let spec = getIsoContainerSpec(isoCode) || getIsoContainerSpec('22G1');
  const isEn = lang === 'en';
  let variant = defaultVariantForSpec(spec);
  let selectedColor = null;
  let showCage = true;
  let rafId = null;
  let renderer = null;
  let controls = null;
  let scene = null;
  let camera = null;
  let modelRoot = null;
  let cageObj = null;
  let destroyed = false;

  document.getElementById('ac3d-viewer-backdrop')?.remove();
  const backdrop = document.createElement('div');
  backdrop.id = 'ac3d-viewer-backdrop';
  backdrop.className = 'ac3d-backdrop';
  backdrop.innerHTML = renderAcademy3dModalHtml({ spec, variant, selectedColor, isEn });
  document.body.appendChild(backdrop);

  const canvasHost = backdrop.querySelector('[data-ac3d-canvas]');
  const loadingEl = backdrop.querySelector('[data-ac3d-loading]');
  const launchEl = backdrop.querySelector('[data-ac3d-launch]');
  const contrastEl = backdrop.querySelector('[data-ac3d-contrast]');
  const tableEl = backdrop.querySelector('[data-ac3d-table]');
  const variantsEl = backdrop.querySelector('[data-ac3d-variants]');
  const swatchesEl = backdrop.querySelector('[data-ac3d-swatches]');
  const titleEl = backdrop.querySelector('[data-ac3d-title]');
  const isoSelectEl = backdrop.querySelector('[data-ac3d-iso]');

  const syncContrastBadge = () => {
    if (!contrastEl) return;
    const activeHex = resolveSmartColorForContext({ category: spec.category, currentColor: selectedColor, bgMode: 'dark' });
    const ink = resolveContrastInkHex(activeHex);
    contrastEl.style.background = activeHex;
    contrastEl.style.color = ink;
    contrastEl.textContent = `${ink} · ${computeContrastRatio(activeHex, ink)}:1`;
  };

  const updateMeta = () => {
    if (titleEl) titleEl.textContent = `🧊 ${isEn ? spec.labelEn : spec.labelVi}`;
    if (tableEl) tableEl.innerHTML = renderSpecTableRows(spec, variant, isEn);
    if (launchEl) launchEl.href = buildAcademyTo3dUrl({ isoCode: spec.isoCode, variant, color: selectedColor });
  };

  const cleanup = () => {
    if (destroyed) return;
    destroyed = true;
    if (rafId) cancelAnimationFrame(rafId);
    window.removeEventListener('keydown', onKey);
    window.removeEventListener('resize', onResize);
    controls?.dispose?.();
    if (scene) disposeSceneTree(scene);
    if (renderer) {
      renderer.dispose();
      renderer.forceContextLoss?.();
      renderer.domElement?.remove?.();
    }
    backdrop.remove();
  };

  const onKey = (e) => { if (e.key === 'Escape') cleanup(); };
  window.addEventListener('keydown', onKey);
  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop || e.target.closest('[data-ac3d-close]')) cleanup();
  });

  // Dynamic On-Demand import (0 KB WebGL on initial page load!)
  const [THREE, { GLTFLoader }, { OrbitControls }] = await Promise.all([
    import('three'),
    import('three/examples/jsm/loaders/GLTFLoader.js'),
    import('three/examples/jsm/controls/OrbitControls.js')
  ]);
  if (destroyed) return { cleanup };

  ({ scene, camera, renderer, controls } = setupAcademyThreeScene(THREE, OrbitControls, canvasHost));

  const onResize = () => {
    if (destroyed || !renderer || !camera) return;
    const nw = Math.max(300, canvasHost.clientWidth || 560);
    const nh = Math.max(280, canvasHost.clientHeight || 420);
    camera.aspect = nw / nh;
    camera.updateProjectionMatrix();
    renderer.setSize(nw, nh);
  };
  window.addEventListener('resize', onResize);

  const loader = new GLTFLoader();
  const loadVariantModel = () => {
    const url = resolveContainerGlbUrl(spec.isoCode, {
      tarp: variant !== 'noTarp',
      collapsed: variant === 'collapsed',
      roofOpen: variant === 'openRoof'
    });
    if (loadingEl) loadingEl.style.display = 'flex';
    loader.load(url, (gltf) => {
      if (destroyed) { disposeSceneTree(gltf.scene); return; }
      if (modelRoot) { scene.remove(modelRoot); disposeSceneTree(modelRoot); }
      if (cageObj) { scene.remove(cageObj); disposeSceneTree(cageObj); }

      modelRoot = gltf.scene;
      stripContainerWeathering(modelRoot);
      cageObj = mountCenteredGlbWithCage(THREE, scene, camera, controls, modelRoot, showCage);

      selectedColor = resolveSmartColorForContext({ category: spec.category, currentColor: selectedColor, bgMode: 'dark' });
      applyContainerPaintAndContrast(modelRoot, selectedColor, {
        category: spec.category,
        tankFrameOnly: !!spec.tankFrameOnly
      });
      syncContrastBadge();
      updateMeta();
      if (loadingEl) loadingEl.style.display = 'none';
    }, undefined, () => {
      if (loadingEl) loadingEl.textContent = isEn ? 'Failed to load GLB model.' : 'Không tải được mô hình .glb.';
    });
  };

  const bindVariantClicks = () => {
    backdrop.querySelectorAll('[data-ac3d-var]').forEach((btn) => {
      btn.addEventListener('click', () => {
        variant = btn.dataset.ac3dVar;
        backdrop.querySelectorAll('[data-ac3d-var]').forEach((b) => b.classList.toggle('is-active', b === btn));
        updateMeta();
        loadVariantModel();
      });
    });
  };
  bindVariantClicks();

  const bindColorClicks = () => {
    backdrop.querySelectorAll('[data-ac3d-color]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (btn.disabled) return;
        selectedColor = resolveSmartColorForContext({
          category: spec.category,
          currentColor: btn.dataset.ac3dColor || null,
          bgMode: 'dark'
        });
        backdrop.querySelectorAll('.ac3d-swatch').forEach((b) => b.classList.toggle('is-active', b === btn));
        if (modelRoot) {
          applyContainerPaintAndContrast(modelRoot, selectedColor, {
            category: spec.category,
            tankFrameOnly: !!spec.tankFrameOnly
          });
        }
        syncContrastBadge();
        updateMeta();
      });
    });
  };
  bindColorClicks();

  isoSelectEl?.addEventListener('change', () => {
    const next = getIsoContainerSpec(isoSelectEl.value);
    if (!next) return;
    spec = next;
    variant = defaultVariantForSpec(spec);
    selectedColor = resolveSmartColorForContext({ category: spec.category, currentColor: null, bgMode: 'dark' });
    if (variantsEl) variantsEl.innerHTML = renderVariantButtonsHtml(spec, variant, isEn);
    if (swatchesEl) swatchesEl.innerHTML = renderSmartSwatchesHtml(spec, isEn);
    bindVariantClicks();
    bindColorClicks();
    updateMeta();
    loadVariantModel();
  });

  const cageBtn = backdrop.querySelector('[data-ac3d-cage]');
  cageBtn?.addEventListener('click', () => {
    showCage = !showCage;
    if (cageObj) cageObj.visible = showCage;
    cageBtn.classList.toggle('is-active', showCage);
    cageBtn.textContent = showCage ? (isEn ? '📏 L×W×H Frame: ON' : '📏 Khung đo L×W×H: BẬT') : (isEn ? '📏 L×W×H Frame: OFF' : '📏 Khung đo L×W×H: TẮT');
  });

  loadVariantModel();
  const loop = () => {
    if (destroyed) return;
    controls.update();
    renderer.render(scene, camera);
    rafId = requestAnimationFrame(loop);
  };
  rafId = requestAnimationFrame(loop);
  return { cleanup };
}
