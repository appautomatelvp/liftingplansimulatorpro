// @purpose: Cầu nối mỏng kích hoạt Interactive Anatomy Inspector (Hover giải mã + Chú thích toàn bộ ISO Callout) cho cả /academy/ và /app/
import { createContainerAnatomyInspector } from './ContainerAnatomyInspectorUi.js';
import { getIsoContainerSpec } from '../core/IsoContainerCatalog.js';

/** Wires Hover (default ON) + Callout toggle buttons inside /academy/ 3D ISO Viewer */
export function bindAcademyAnatomyControls({ backdrop, THREE, renderer, controls, camera, getModelRoot, getSpec, isEn } = {}) {
  const inspector = createContainerAnatomyInspector({
    THREE,
    domElement: renderer?.domElement,
    getCamera: () => camera,
    getSurfaceRoot: () => getModelRoot?.(),
    getSpec,
    getDims: () => getSpec?.()?.ext,
    verticalOrigin: 'bottom',
    getIsEn: () => Boolean(isEn),
    defaultHoverEnabled: true,
    exposeGlobal: true
  });

  const hoverBtn = backdrop?.querySelector('[data-ac3d-iso-hover]');
  const calloutBtn = backdrop?.querySelector('[data-ac3d-iso-callout]');

  hoverBtn?.addEventListener('click', () => {
    const next = !inspector.isHoverEnabled();
    inspector.setHoverEnabled(next);
    hoverBtn.classList.toggle('is-active', next);
    hoverBtn.textContent = next
      ? (isEn ? '🔍 ISO Inspect: ON' : '🔍 Soi chuẩn ISO: BẬT')
      : (isEn ? '🔍 ISO Inspect: OFF' : '🔍 Soi chuẩn ISO: TẮT');
  });

  calloutBtn?.addEventListener('click', () => {
    const next = !inspector.isCalloutEnabled();
    inspector.setCalloutEnabled(next);
    calloutBtn.classList.toggle('is-active', next);
  });

  const onCamChange = () => { if (inspector.isCalloutEnabled()) inspector.renderCallouts(); };
  controls?.addEventListener?.('change', onCamChange);

  return {
    rebuild: () => inspector.rebuildHotspots(),
    inspector,
    dispose: () => {
      controls?.removeEventListener?.('change', onCamChange);
      inspector.dispose();
    }
  };
}

/** Wires compact ISO Inspect (Hover) & ISO Callout pills inside /app/ Cargo Tab & viewport */
export function initAppAnatomyInspectorBridge(doc = document, win = window) {
  if (!doc || !win) return null;
  let inspector = null;
  let btnHover = null;
  let btnCallout = null;

  const getState = () => win.__LIFTING_RUNTIME__?.api?.getState?.() || null;
  const getIsEn = () => getState()?.lang === 'en';
  const getCargoHolder = () => win.sceneRenderer?.scene?.getObjectByName?.('isoContainerGlbHolder') || null;
  const getSpec = () => {
    const st = getState();
    return st ? getIsoContainerSpec(st.isoCode || st.cargoType) : null;
  };

  const ensureInspector = () => {
    if (inspector) return inspector;
    const THREE = win.__LIFTING_RUNTIME__?.deps?.THREE || win.THREE;
    const domEl = win.sceneRenderer?.renderer?.domElement;
    if (!THREE || !domEl) return null;
    inspector = createContainerAnatomyInspector({
      THREE,
      domElement: domEl,
      getCamera: () => win.sceneRenderer?.camera,
      getSurfaceRoot: getCargoHolder,
      getSpec,
      getDims: () => { const s = getState(); return s ? { L: s.L, W: s.W, H: s.H } : null; },
      verticalOrigin: 'center',
      getIsEn,
      getIsBusy: () => Boolean(win._isDraggingCog || win._cutCableMode || win._isDraggingRuler),
      defaultHoverEnabled: false,
      exposeGlobal: true
    });
    win.sceneRenderer?.controls?.addEventListener?.('change', () => {
      if (inspector?.isCalloutEnabled()) inspector.renderCallouts();
    });
    return inspector;
  };

  const syncLabels = () => {
    const isEn = getIsEn();
    const hOn = Boolean(inspector?.isHoverEnabled?.());
    const cOn = Boolean(inspector?.isCalloutEnabled?.());
    if (btnHover) {
      btnHover.classList.toggle('active', hOn);
      btnHover.textContent = hOn
        ? (isEn ? '🔍 ISO Hover: ON' : '🔍 Soi chuẩn ISO: BẬT')
        : (isEn ? '🔍 ISO Hover' : '🔍 Soi chuẩn ISO');
    }
    if (btnCallout) {
      btnCallout.classList.toggle('active', cOn);
      btnCallout.textContent = isEn ? '📌 ISO Callout' : '📌 Chú thích ISO';
    }
  };

  const mountButtons = () => {
    const anchor = doc.getElementById('btn-iso-tags-rand')?.parentElement;
    if (!anchor || doc.getElementById('btn-app-iso-anatomy-hover')) return;
    btnHover = doc.createElement('button');
    btnHover.type = 'button';
    btnHover.id = 'btn-app-iso-anatomy-hover';
    btnHover.className = 'btn btn-xs';
    btnHover.style.cssText = 'height:28px;padding:0 9px;font-size:11px;font-weight:700;';
    btnHover.addEventListener('click', () => {
      const ins = ensureInspector();
      if (!ins) return;
      ins.rebuildHotspots();
      ins.setHoverEnabled(!ins.isHoverEnabled());
      syncLabels();
    });

    btnCallout = doc.createElement('button');
    btnCallout.type = 'button';
    btnCallout.id = 'btn-app-iso-anatomy-callout';
    btnCallout.className = 'btn btn-xs';
    btnCallout.style.cssText = 'height:28px;padding:0 9px;font-size:11px;font-weight:700;';
    btnCallout.addEventListener('click', () => {
      const ins = ensureInspector();
      if (!ins) return;
      ins.rebuildHotspots();
      ins.setCalloutEnabled(!ins.isCalloutEnabled());
      syncLabels();
    });

    anchor.appendChild(btnHover);
    anchor.appendChild(btnCallout);
    syncLabels();
  };

  const tryInit = () => {
    mountButtons();
    if (!inspector && win.sceneRenderer?.renderer?.domElement) ensureInspector();
  };
  setTimeout(tryInit, 400);
  if (typeof MutationObserver === 'function') {
    const drawer = doc.getElementById('right-side-drawer') || doc.body;
    const obs = new MutationObserver(() => {
      if (!doc.getElementById('btn-app-iso-anatomy-hover') && doc.getElementById('btn-iso-tags-rand')) {
        mountButtons();
      }
    });
    obs.observe(drawer, { childList: true, subtree: true });
  }
  win.addEventListener('safelift:language-changed', () => { syncLabels(); inspector?.renderCallouts?.(); });
  return {
    rebuild: () => { mountButtons(); ensureInspector()?.rebuildHotspots(); },
    getInspector: () => ensureInspector()
  };
}
