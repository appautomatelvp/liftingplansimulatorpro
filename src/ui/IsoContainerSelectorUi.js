// @purpose: Điều khiển bộ chọn 10 Họ · 35 Mã Container ISO (46 mẫu .glb), 3 kiểu biến thể ngữ cảnh, khóa kích thước ISO 668 & Màu sơn thông minh WCAG 2.1 trong Tab 1
import {
  ISO_CONTAINER_CATALOG,
  getIsoFamilyById,
  getIsoContainerSpec,
  resolveIsoSpecFromState
} from '../core/IsoContainerCatalog.js';
import {
  resolveContrastInkHex,
  computeContrastRatio,
  applyContainerPaintAndContrast
} from '../graphics/ContainerPaintAndContrast.js';
import {
  detectSceneBgMode,
  getSmartPaletteForContainer,
  isColorAllowedForContext,
  resolveSmartColorForContext,
  getColorPolicyNotice
} from '../graphics/SmartContainerColorPolicy.js';
import { renderIsoSelectorHtml } from './IsoFamilyTabsUi.js';

export function initIsoContainerSelectorUi(doc = typeof document !== 'undefined' ? document : null, win = typeof window !== 'undefined' ? window : null) {
  if (!doc || !win) return null;
  const mount = doc.getElementById('iso-container-31-mount');
  if (!mount) return null;

  const getApi = () => win.__LIFTING_RUNTIME__?.api || null;
  const getState = () => getApi()?.getState?.() || null;
  const getLang = () => (getState()?.lang === 'en' ? 'en' : 'vi');

  const applyPaintLive = (hex, { enforcePolicy = true } = {}) => {
    const st = getState();
    if (!st) return;
    const spec = resolveIsoSpecFromState(st);
    const bgMode = detectSceneBgMode();
    let finalHex = hex || null;
    if (spec && enforcePolicy) {
      finalHex = resolveSmartColorForContext({
        category: spec.category,
        currentColor: finalHex,
        bgMode
      });
    }
    st.containerColor = finalHex;
    const scene = win.sceneRenderer?.scene;
    const holder = scene?.getObjectByName?.('isoContainerGlbHolder');
    if (holder) {
      applyContainerPaintAndContrast(holder, st.containerColor, {
        category: spec?.category,
        tankFrameOnly: !!spec?.tankFrameOnly
      });
      win.sceneRenderer?.render?.(1 / 60);
    }
  };

  const applyIsoSelection = (isoCode, { variant, color } = {}) => {
    const spec = getIsoContainerSpec(isoCode);
    const api = getApi();
    const st = getState();
    if (!spec || !st || !api) return;

    const changedCode = st.isoCode !== spec.isoCode;
    st.cargoType = spec.legacyType;
    st.isoCode = spec.isoCode;
    st.L = spec.ext.L;
    st.W = spec.ext.W;

    let nextVariant = 'default';
    let isCollapsed = false;
    if (spec.variantType === 'wall') {
      isCollapsed = variant === 'collapsed' || (variant === undefined && !changedCode && st.isoVariant === 'collapsed');
      nextVariant = isCollapsed ? 'collapsed' : 'erected';
    } else if (spec.variantType === 'tarp') {
      if (variant === 'withTarp') st.oogTarp = true;
      else if (variant === 'noTarp') st.oogTarp = false;
      else if (changedCode) st.oogTarp = true;
      nextVariant = st.oogTarp === false ? 'noTarp' : 'withTarp';
    } else if (spec.variantType === 'roof') {
      const openRoof = variant === 'openRoof' || (variant === undefined && !changedCode && st.isoVariant === 'openRoof');
      nextVariant = openRoof ? 'openRoof' : 'closedRoof';
      if (openRoof) st.oogHasCargo = true;
    }
    st.isoVariant = nextVariant;
    st.H = isCollapsed && spec.collapsedH ? spec.collapsedH : spec.ext.H;
    st.tareT = spec.tareT;
    st.maxGrossT = spec.maxGrossT;
    st.maxPayloadT = spec.maxPayloadT;
    st.measuredDeckTopY = spec.deckTopY;

    // Clear active highlight on Project Cargo cards (1.1B)
    doc.querySelectorAll('#cargo-library .card-btn').forEach((c) => c.classList.remove('active'));

    // Ensure lower slings clear OOG crate top cleanly on Collapsed Flat Rack / Platform
    if ((isCollapsed || spec.category === 'platform') && st.oogHasCargo !== false) {
      const oogH = Number(st.oogCargoH) > 0.3 ? Number(st.oogCargoH) : 2.0;
      const oogTopAbs = (spec.deckTopY || 0.620) + 0.14 + oogH;
      const neededDrop = Math.max(2.0, Math.ceil((oogTopAbs - st.H + 1.05) * 2) / 2);
      if ((Number(st.lowerSlingLength) || 2.0) < neededDrop) {
        st.lowerSlingLength = neededDrop;
        const elLo = doc.getElementById('inp-lowerSlingLen');
        const vLo = doc.getElementById('v-lowerSlingLen');
        if (elLo) elLo.value = String(neededDrop);
        if (vLo) vLo.textContent = `${neededDrop.toFixed(1)} m`;
      }
    }

    const bgMode = detectSceneBgMode();
    st.containerColor = resolveSmartColorForContext({
      category: spec.category,
      currentColor: color !== undefined ? color : st.containerColor,
      bgMode
    });

    win.syncIsoDimensionLockUi?.();
    win.syncOogCargoUI?.(changedCode);
    api.rebuildCargoAndRig?.(true);
    win.resetToInitialPreLiftState?.();
    win.SafeLiftUnifiedPhysics?.reset?.();
    win.dispatchEvent(new CustomEvent('safelift:cargo-changed', {
      detail: { cargoType: st.cargoType, isoCode: st.isoCode }
    }));
    setTimeout(() => applyPaintLive(st.containerColor, { enforcePolicy: true }), 60);
    renderPanel();
  };

  const renderPanel = () => {
    const lang = getLang();
    const isEn = lang === 'en';
    const st = getState();
    const resolved = resolveIsoSpecFromState(st);
    const isIsoActive = Boolean(resolved);
    const spec = resolved || ISO_CONTAINER_CATALOG['42P3'];
    const bgMode = detectSceneBgMode();
    const palette = getSmartPaletteForContainer(spec.category, bgMode);
    const curColor = resolveSmartColorForContext({
      category: spec.category,
      currentColor: st?.containerColor || null,
      bgMode
    });
    const inkHex = resolveContrastInkHex(curColor);
    const ratio = computeContrastRatio(curColor, inkHex);
    const policyNotice = getColorPolicyNotice(spec.category, bgMode, lang);

    mount.innerHTML = renderIsoSelectorHtml({
      spec, isIsoActive, st, isEn, palette, curColor, inkHex, ratio, policyNotice
    });

    mount.querySelectorAll('[data-iso-family]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const fam = getIsoFamilyById(btn.dataset.isoFamily);
        if (!fam?.codes?.length) return;
        const defaultCode = fam.id === 'dry' ? '22G1' : (fam.id === 'flatrack' ? '42P3' : fam.codes[0]);
        applyIsoSelection(defaultCode);
      });
    });
    mount.querySelectorAll('[data-iso-chip]').forEach((btn) => {
      btn.addEventListener('click', () => applyIsoSelection(btn.dataset.isoChip));
    });
    mount.querySelector('#sel-iso-code-31')?.addEventListener('change', (e) => applyIsoSelection(e.target.value));
    mount.querySelectorAll('[data-iso-variant]').forEach((btn) => {
      btn.addEventListener('click', () => applyIsoSelection(spec.isoCode, { variant: btn.dataset.isoVariant }));
    });
    mount.querySelectorAll('[data-iso-paint]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (btn.disabled || btn.dataset.allowed !== '1') return;
        const hex = btn.dataset.isoPaint;
        if (!isColorAllowedForContext(hex, spec.category, detectSceneBgMode())) return;
        applyPaintLive(hex, { enforcePolicy: true });
        renderPanel();
      });
    });
    mount.querySelector('#btn-iso-paint-reset')?.addEventListener('click', () => {
      applyPaintLive(null, { enforcePolicy: true });
      renderPanel();
    });
  };

  win.addEventListener('safelift:env-preset-changed', () => {
    const st = getState();
    const spec = resolveIsoSpecFromState(st);
    if (st && spec) {
      const nextColor = resolveSmartColorForContext({
        category: spec.category,
        currentColor: st.containerColor,
        bgMode: detectSceneBgMode()
      });
      if (nextColor !== st.containerColor) applyPaintLive(nextColor, { enforcePolicy: true });
    }
    renderPanel();
  });

  win.addEventListener('safelift:cargo-changed', () => renderPanel());

  try {
    const qs = new URLSearchParams(win.location?.search || '');
    const isoParam = qs.get('iso');
    const varParam = qs.get('variant') || undefined;
    const colParam = qs.get('color') || undefined;
    const loadParam = qs.has('load') ? Number(qs.get('load')) : null;
    const hasOogParam = qs.has('oog') || qs.has('oogL') || qs.has('oogW') || qs.has('oogH');
    if (isoParam && getIsoContainerSpec(isoParam)) {
      setTimeout(() => {
        const st = getState();
        const prevOog = st ? {
          oogHasCargo: st.oogHasCargo, oogOh: st.oogOh, oogOwL: st.oogOwL, oogOwR: st.oogOwR,
          oogOlF: st.oogOlF, oogOlR: st.oogOlR, oogCargoL: st.oogCargoL, oogCargoW: st.oogCargoW, oogCargoH: st.oogCargoH
        } : null;
        applyIsoSelection(isoParam, { variant: varParam, color: colParam });
        if (st && Number.isFinite(loadParam) && loadParam > 0) {
          st.weight = loadParam;
          st.weightUserSet = true;
          const setVal = (id, v) => { const el = doc.getElementById(id); if (el) el.value = String(v); };
          setVal('inp-Weight', loadParam);
          setVal('num-Weight', loadParam);
          const vw = doc.getElementById('v-Weight');
          if (vw) vw.textContent = String(loadParam);
        }
        if (st && hasOogParam && prevOog) {
          Object.assign(st, prevOog);
          win.syncOogCargoUI?.(false);
          getApi()?.rebuildCargoAndRig?.(false);
        }
      }, 120);
    }
  } catch { /* ignore */ }

  win.addEventListener('safelift:language-changed', renderPanel);
  renderPanel();
  return { refresh: renderPanel, applyIsoSelection, applyPaintLive };
}
