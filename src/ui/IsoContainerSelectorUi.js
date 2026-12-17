// @purpose: Điều khiển bộ chọn 10 Họ · 35 Mã Container ISO (46 mẫu .glb), 3 kiểu biến thể ngữ cảnh, khóa kích thước ISO 668 & Màu sơn thông minh WCAG 2.1 trong Tab 1
import {
  ISO_CONTAINER_CATALOG, getIsoFamilyById, getIsoContainerSpec, resolveIsoSpecFromState
} from '../core/IsoContainerCatalog.js';
import { resolveContrastInkHex, computeContrastRatio, applyContainerPaintAndContrast } from '../graphics/ContainerPaintAndContrast.js';
import {
  detectSceneBgMode, getSmartPaletteForContainer, isColorAllowedForContext, resolveSmartColorForContext, getColorPolicyNotice
} from '../graphics/SmartContainerColorPolicy.js';
import { renderIsoSelectorHtml, isOpenTopCargoOverHeightUi, resetBeamAndSlingForIsoChange, scheduleUrlIsoBoot } from './IsoFamilyTabsUi.js';
import { animateFlatRackEndWalls, animateFlatRackWallBlockedBounce, syncOpenTopRoofBows } from '../graphics/FlatRackWallAnimator.js';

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
      applyContainerPaintAndContrast(holder, st.containerColor, { category: spec?.category, tankFrameOnly: !!spec?.tankFrameOnly });
      win.sceneRenderer?.requestWakeRender?.(2);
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

    // Clear active highlight on Project Cargo cards (1.1B) & auto-match beam/slings on container size change
    doc.querySelectorAll('#cargo-library .card-btn').forEach((c) => c.classList.remove('active'));
    if (changedCode) resetBeamAndSlingForIsoChange(st, win);

    // Ensure lower slings clear OOG crate top cleanly on Collapsed Flat Rack / Platform without permanently mutating subsequent cargos
    if ((isCollapsed || spec.category === 'platform') && st.oogHasCargo !== false) {
      const oogH = Number(st.oogCargoH) > 0.3 ? Number(st.oogCargoH) : 2.0;
      const oogTopAbs = (spec.deckTopY || 0.620) + 0.14 + oogH;
      const neededDrop = Math.max(2.0, Math.ceil((oogTopAbs - st.H + 1.05) * 2) / 2);
      if ((Number(st.lowerSlingLength) || 2.0) < neededDrop) {
        if (st._savedLowerSlingLen === undefined) st._savedLowerSlingLen = st.lowerSlingLength ?? null;
        st.lowerSlingLength = neededDrop;
        const elLo = doc.getElementById('inp-lowerSlingLen'), vLo = doc.getElementById('v-lowerSlingLen');
        if (elLo) elLo.value = String(neededDrop);
        if (vLo) vLo.textContent = `${neededDrop.toFixed(1)} m`;
      }
    } else if (st._savedLowerSlingLen !== undefined) {
      st.lowerSlingLength = st._savedLowerSlingLen;
      st._savedLowerSlingLen = undefined;
    }

    const bgMode = detectSceneBgMode();
    st.containerColor = resolveSmartColorForContext({ category: spec.category, currentColor: color !== undefined ? color : st.containerColor, bgMode });
    win.syncIsoDimensionLockUi?.(); win.syncOogCargoUI?.(changedCode);
    api.rebuildCargoAndRig?.(true); win.resetToInitialPreLiftState?.(); win.SafeLiftUnifiedPhysics?.reset?.();
    win.dispatchEvent(new CustomEvent('safelift:cargo-changed', { detail: { cargoType: st.cargoType, isoCode: st.isoCode } }));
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
    mount.querySelectorAll('[data-iso-variant]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextVar = btn.dataset.isoVariant;
        const curSt = getState();
        if (spec.variantType === 'wall' && curSt) {
          const isCurCollapsed = curSt.isoVariant === 'collapsed';
          if (nextVar === 'collapsed' && !isCurCollapsed) {
            const holder = win.sceneRenderer?.scene?.getObjectByName?.('isoContainerGlbHolder');
            if (curSt.oogHasCargo !== false) {
              curSt._wallBlockedMsg = getLang() === 'en'
                ? '⚠️ Cargo loaded on deck blocks folding! Switch to Empty (Tare), fold walls first, then reload cargo.'
                : '⚠️ Đang có hàng trên sàn nên vách bị cấn! Hãy chuyển sang "Không Hàng (Rỗng)", gập vách trước rồi mới bật lại hàng.';
              if (holder) animateFlatRackWallBlockedBounce(holder, { hitProgress: 0.24, durationMs: 700 });
              renderPanel();
              return;
            }
            curSt._wallBlockedMsg = '';
            if (holder) {
              mount.querySelectorAll('[data-iso-variant]').forEach((b) => { b.disabled = true; });
              animateFlatRackEndWalls(holder, {
                fromProgress: 0, toProgress: 1, durationMs: 820, staggerMs: 80,
                onComplete: () => applyIsoSelection(spec.isoCode, { variant: 'collapsed' })
              });
              return;
            }
          } else if (nextVar === 'erected' && isCurCollapsed) {
            curSt._wallBlockedMsg = '';
            curSt._animateFlatRackErect = true;
          }
        }
        applyIsoSelection(spec.isoCode, { variant: nextVar });
      });
    });
    mount.querySelectorAll('[data-iso-roofbows]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const curSt = getState();
        if (!curSt || btn.disabled) return;
        const wantOn = btn.dataset.isoRoofbows === 'on';
        const overHeight = isOpenTopCargoOverHeightUi(spec, curSt);
        curSt.oogRoofBows = wantOn && !overHeight;
        if (!wantOn && curSt.oogTarp !== false) {
          applyIsoSelection(spec.isoCode, { variant: 'noTarp' });
          return;
        }
        const holder = win.sceneRenderer?.scene?.getObjectByName?.('isoContainerGlbHolder');
        if (holder) {
          syncOpenTopRoofBows(holder, { showRoofBows: curSt.oogRoofBows, overHeight });
          win.sceneRenderer?.invalidateShadows?.();
          win.sceneRenderer?.render?.(1 / 60);
        }
        renderPanel();
      });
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
    mount.querySelector('#btn-iso-paint-reset')?.addEventListener('click', () => { applyPaintLive(null, { enforcePolicy: true }); renderPanel(); });
    mount.querySelector('#btn-iso-tags-toggle')?.addEventListener('click', () => {
      const curSt = getState(); if (!curSt) return;
      curSt.showMaritimeTags = curSt.showMaritimeTags === false;
      getApi()?.rebuildCargoAndRig?.(true); renderPanel();
    });
    mount.querySelector('#btn-iso-tags-rand')?.addEventListener('click', () => {
      const curSt = getState(); if (!curSt) return;
      curSt.maritimeTagSeed = (((Number(curSt.maritimeTagSeed) || 101) * 1664525 + 1013904223) >>> 0) % 100000;
      curSt.showMaritimeTags = true; getApi()?.rebuildCargoAndRig?.(true); renderPanel();
    });
    mount.querySelector('#btn-iso-interior-mode')?.addEventListener('click', () => {
      const curSt = getState(); if (!curSt) return;
      const order = ['auto', 'cartons', 'wood_crates', 'bulk_grain', 'empty'];
      curSt.cargoInteriorMode = order[(order.indexOf(curSt.cargoInteriorMode || 'auto') + 1) % order.length];
      renderPanel();
    });
  };

  win.addEventListener('safelift:env-preset-changed', () => {
    const st = getState(), spec = resolveIsoSpecFromState(st);
    if (st && spec) {
      const nextColor = resolveSmartColorForContext({ category: spec.category, currentColor: st.containerColor, bgMode: detectSceneBgMode() });
      if (nextColor !== st.containerColor) applyPaintLive(nextColor, { enforcePolicy: true });
    }
    renderPanel();
  });

  win.addEventListener('safelift:cargo-changed', () => renderPanel());
  scheduleUrlIsoBoot({ win, doc, getApi, getState, getIsoContainerSpec, applyIsoSelection });
  win.addEventListener('safelift:language-changed', renderPanel);
  renderPanel();
  const apiOut = { refresh: renderPanel, applyIsoSelection, applyPaintLive };
  win.__ISO_SELECTOR_API__ = apiOut;
  return apiOut;
}
