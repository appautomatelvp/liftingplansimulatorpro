// @purpose: Bộ chọn 17 mã ISO Container (23 mẫu .glb), chuyển vách Flat Rack/bạt Open Top & Chọn màu thực tế tương phản chủ động theo nền Tối/Sáng trong Tab 1
import {
  ISO_CONTAINER_CATALOG,
  ISO_CODE_LIST,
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

function esc(str) {
  return String(str ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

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
      applyContainerPaintAndContrast(holder, st.containerColor);
      win.sceneRenderer?.render?.(1 / 60);
    }
  };

  const applyIsoSelection = (isoCode, { variant, color } = {}) => {
    const spec = getIsoContainerSpec(isoCode);
    const api = getApi();
    const st = getState();
    if (!spec || !st || !api) return;

    st.cargoType = spec.legacyType;
    st.isoCode = spec.isoCode;
    st.L = spec.ext.L;
    st.W = spec.ext.W;
    const isCollapsed = spec.category === 'flatrack' && (variant === 'collapsed' || (variant === undefined && st.isoVariant === 'collapsed'));
    st.isoVariant = spec.category === 'flatrack'
      ? (isCollapsed ? 'collapsed' : 'erected')
      : (spec.category === 'opentop' ? (st.oogTarp === false ? 'noTarp' : 'withTarp') : 'default');
    if (variant === 'withTarp') st.oogTarp = true;
    if (variant === 'noTarp') st.oogTarp = false;
    st.H = isCollapsed ? (spec.collapsedH || 0.648) : spec.ext.H;
    st.tareT = spec.tareT;
    st.maxGrossT = spec.maxGrossT;
    st.maxPayloadT = spec.maxPayloadT;
    st.measuredDeckTopY = spec.deckTopY;

    // On Collapsed Flat Rack / Platform carrying OOG cargo, ensure lower slings clear the OOG crate top cleanly (0mm beam/cable penetration!)
    if ((isCollapsed || spec.category === 'platform') && st.oogHasCargo !== false) {
      const oogH = Number(st.oogCargoH) > 0.3 ? Number(st.oogCargoH) : 2.0;
      const oogTopAbs = (spec.deckTopY || 0.612) + 0.14 + oogH;
      const lugTopAbs = st.H;
      const neededDrop = Math.max(2.0, Math.ceil((oogTopAbs - lugTopAbs + 1.05) * 2) / 2);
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

    api.rebuildCargoAndRig?.(true);
    win.resetToInitialPreLiftState?.();
    win.SafeLiftUnifiedPhysics?.reset?.();
    setTimeout(() => applyPaintLive(st.containerColor, { enforcePolicy: true }), 60);
    renderPanel();
  };

  const renderPanel = () => {
    const lang = getLang();
    const isEn = lang === 'en';
    const st = getState();
    const spec = resolveIsoSpecFromState(st) || ISO_CONTAINER_CATALOG['42P3'];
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
    const isFlatRack = spec.category === 'flatrack';
    const isOpenTop = spec.category === 'opentop';
    const isCollapsed = isFlatRack && st?.isoVariant === 'collapsed';
    const hasTarp = st?.oogTarp !== false;

    const swatchesHtml = palette.map((sw) => {
      const active = curColor?.toLowerCase() === sw.hex.toLowerCase();
      const title = sw.allowed
        ? (isEn ? sw.labelEn : sw.labelVi)
        : `${isEn ? sw.labelEn : sw.labelVi} — ${isEn ? sw.lockReasonEn : sw.lockReasonVi}`;
      const cls = sw.allowed
        ? `w-6 h-6 rounded-full border-2 transition cursor-pointer ${active ? 'border-amber-300 scale-110 ring-2 ring-amber-400/50' : 'border-slate-500 hover:border-white'}`
        : 'w-6 h-6 rounded-full border border-slate-700 opacity-25 cursor-not-allowed relative';
      return `<button type="button" data-iso-paint="${sw.hex}" data-allowed="${sw.allowed ? '1' : '0'}" ${sw.allowed ? '' : 'disabled'} title="${esc(title)}" class="${cls}" style="background:${sw.hex};"></button>`;
    }).join('');

    mount.innerHTML = `
      <div class="bg-slate-950/95 p-2.5 rounded-xl border border-amber-500/45 flex flex-col gap-2 shadow-xl mb-2">
        <div class="flex items-center justify-between border-b border-slate-800 pb-1">
          <span class="font-bold text-[11px] text-amber-300">📦 ${isEn ? 'ISO 668 Container Library (17 Codes · 23 GLBs)' : 'Thư viện 17 Mã Container ISO (23 mẫu .glb)'}</span>
          <span class="text-[9px] font-mono px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40">${esc(spec.isoCode)}</span>
        </div>

        <select id="sel-iso-code-31" class="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-slate-100 text-[10.5px] font-semibold">
          ${ISO_CODE_LIST.map((code) => {
            const it = ISO_CONTAINER_CATALOG[code];
            return `<option value="${code}" ${code === spec.isoCode ? 'selected' : ''}>${esc(isEn ? it.labelEn : it.labelVi)}</option>`;
          }).join('')}
        </select>

        <div class="text-[9.5px] font-mono bg-slate-900/90 px-2 py-1 rounded border border-slate-800 text-slate-300 leading-snug">
          <div>Ext: <b class="text-sky-300">${spec.ext.L.toFixed(3)}×${spec.ext.W.toFixed(3)}×${(isCollapsed ? spec.collapsedH : spec.ext.H).toFixed(3)} m</b></div>
          <div>Int: <b class="text-emerald-300">${spec.int.L.toFixed(3)}×${spec.int.W.toFixed(3)}×${spec.int.H.toFixed(3)} m</b> · Deck: <b>${(st?.measuredDeckTopY || spec.deckTopY).toFixed(3)} m</b></div>
        </div>

        ${isFlatRack ? `
          <div class="grid grid-cols-2 gap-1.5">
            <button type="button" data-iso-variant="erected" class="py-1 rounded text-[10px] font-bold border ${!isCollapsed ? 'bg-amber-400 text-slate-950 border-amber-300' : 'bg-slate-900 text-slate-300 border-slate-700'}">🧱 ${isEn ? 'Erected Walls' : 'Dựng vách đầu'}</button>
            <button type="button" data-iso-variant="collapsed" class="py-1 rounded text-[10px] font-bold border ${isCollapsed ? 'bg-amber-400 text-slate-950 border-amber-300' : 'bg-slate-900 text-slate-300 border-slate-700'}">📐 ${isEn ? 'Collapsed Flat' : 'Gập vách phẳng'}</button>
          </div>
        ` : ''}

        ${isOpenTop ? `
          <div class="grid grid-cols-2 gap-1.5">
            <button type="button" data-iso-variant="withTarp" class="py-1 rounded text-[10px] font-bold border ${hasTarp ? 'bg-sky-400 text-slate-950 border-sky-300' : 'bg-slate-900 text-slate-300 border-slate-700'}">⛺ ${isEn ? 'Tarpaulin ON' : 'Phủ bạt PVC'}</button>
            <button type="button" data-iso-variant="noTarp" class="py-1 rounded text-[10px] font-bold border ${!hasTarp ? 'bg-sky-400 text-slate-950 border-sky-300' : 'bg-slate-900 text-slate-300 border-slate-700'}">🔓 ${isEn ? 'Open Roof' : 'Mở bạt (NoTarp)'}</button>
          </div>
        ` : ''}

        <div class="border-t border-slate-800 pt-1.5 space-y-1.5">
          <div class="flex items-center justify-between text-[10px]">
            <span class="font-bold text-slate-300">🎨 ${isEn ? 'Smart Realistic Paint' : 'Màu sơn thực tế & Tương phản'}</span>
            <span id="iso-contrast-badge" class="text-[9px] font-mono px-1.5 py-0.5 rounded border border-slate-700" style="background:${curColor};color:${inkHex};">${inkHex} · ${ratio}:1</span>
          </div>
          <div id="iso-color-policy-notice" class="text-[9px] text-amber-300/90 bg-slate-900/80 px-1.5 py-0.5 rounded border border-slate-800">${esc(policyNotice)}</div>
          <div class="flex items-center gap-1.5 flex-wrap">
            ${swatchesHtml}
            <button type="button" id="btn-iso-paint-reset" class="px-1.5 py-0.5 rounded text-[9px] bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-600">↺ ${isEn ? 'Auto' : 'Chuẩn'}</button>
          </div>
        </div>
      </div>
    `;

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

  // Proactively adapt container color when user switches Dark <-> Light background!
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

  // Keep selector 100% synced when user clicks any card in #cargo-library
  win.addEventListener('safelift:cargo-changed', () => renderPanel());

  // Apply deep-link params from Knowledge Hub 3D Viewer (?iso=45P3&variant=collapsed&color=%23EAB308)
  try {
    const qs = new URLSearchParams(win.location?.search || '');
    const isoParam = qs.get('iso');
    const varParam = qs.get('variant') || undefined;
    const colParam = qs.get('color') || undefined;
    if (isoParam && getIsoContainerSpec(isoParam)) {
      setTimeout(() => applyIsoSelection(isoParam, { variant: varParam, color: colParam }), 120);
    }
  } catch { /* ignore */ }

  win.addEventListener('safelift:language-changed', renderPanel);
  renderPanel();
  return { refresh: renderPanel, applyIsoSelection, applyPaintLive };
}
