// @purpose: Trình xem 3D On-Demand (Lazy dynamic import Three.js + 1 file .glb) cho Cẩm nang 2D: xoay 360°, khung đo L×W×H, đổi biến thể/màu WCAG & dispose sạch VRAM
import { getIsoContainerSpec, resolveContainerGlbUrl } from '../core/IsoContainerCatalog.js';
import { stripContainerWeathering } from '../graphics/IsoContainerGlbLoader.js';
import {
  resolveContrastInkHex,
  computeContrastRatio,
  applyContainerPaintAndContrast
} from '../graphics/ContainerPaintAndContrast.js';
import { resolveSmartColorForContext } from '../graphics/SmartContainerColorPolicy.js';
import {
  buildAcademyTo3dUrl,
  renderSpecTableRows,
  renderVariantButtonsHtml,
  renderSmartSwatchesHtml,
  renderAcademy3dModalHtml
} from './academy_3d_viewer_ui.js';

export { buildAcademyTo3dUrl };

function defaultVariantFor(spec) {
  if (spec.category === 'opentop') return 'withTarp';
  if (spec.category === 'flatrack') return 'erected';
  return 'default';
}

function disposeSceneTree(root) {
  if (!root) return;
  root.traverse((obj) => {
    if (!obj.isMesh && !obj.isLine && !obj.isLineSegments) return;
    obj.geometry?.dispose?.();
    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
    mats.forEach((m) => {
      if (!m) return;
      for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap']) m[k]?.dispose?.();
      m.dispose?.();
    });
  });
}

export async function openAcademy3dViewer({ isoCode = '22G1', lang = 'vi' } = {}) {
  if (typeof document === 'undefined') return null;
  let spec = getIsoContainerSpec(isoCode) || getIsoContainerSpec('22G1');
  const isEn = lang === 'en';
  let variant = defaultVariantFor(spec);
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

  scene = new THREE.Scene();
  const w = Math.max(320, canvasHost.clientWidth || 560);
  const h = Math.max(300, canvasHost.clientHeight || 420);
  camera = new THREE.PerspectiveCamera(40, w / h, 0.1, 120);
  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(w, h);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  canvasHost.appendChild(renderer.domElement);

  const key = new THREE.DirectionalLight(0xfffdf5, 2.2);
  key.position.set(12, 18, 10);
  const fill = new THREE.DirectionalLight(0x93c5fd, 0.9);
  fill.position.set(-10, 8, -10);
  scene.add(new THREE.HemisphereLight(0xf8fafc, 0x1e293b, 1.35), key, fill, new THREE.GridHelper(24, 24, 0x334155, 0x1e293b));

  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;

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
    const url = resolveContainerGlbUrl(spec.isoCode, { tarp: variant !== 'noTarp', collapsed: variant === 'collapsed' });
    if (loadingEl) loadingEl.style.display = 'flex';
    loader.load(url, (gltf) => {
      if (destroyed) { disposeSceneTree(gltf.scene); return; }
      if (modelRoot) { scene.remove(modelRoot); disposeSceneTree(modelRoot); }
      if (cageObj) { scene.remove(cageObj); disposeSceneTree(cageObj); }

      modelRoot = gltf.scene;
      stripContainerWeathering(modelRoot);
      const box = new THREE.Box3().setFromObject(modelRoot);
      const center = box.getCenter(new THREE.Vector3());
      const sz = box.getSize(new THREE.Vector3());
      modelRoot.position.set(-center.x, -box.min.y, -center.z);
      scene.add(modelRoot);

      cageObj = new THREE.LineSegments(
        new THREE.EdgesGeometry(new THREE.BoxGeometry(sz.x + 0.04, sz.y + 0.04, sz.z + 0.04)),
        new THREE.LineBasicMaterial({ color: 0xf5c518 })
      );
      cageObj.position.set(0, sz.y * 0.5, 0);
      cageObj.visible = showCage;
      scene.add(cageObj);

      camera.position.set(Math.max(5.5, sz.x * 0.85), Math.max(3.5, sz.y * 1.45 + 2.0), Math.max(5.5, sz.x * 0.85));
      controls.target.set(0, sz.y * 0.45, 0);
      controls.update();

      selectedColor = resolveSmartColorForContext({ category: spec.category, currentColor: selectedColor, bgMode: 'dark' });
      applyContainerPaintAndContrast(modelRoot, selectedColor);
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
        if (modelRoot) applyContainerPaintAndContrast(modelRoot, selectedColor);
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
    variant = defaultVariantFor(spec);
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
