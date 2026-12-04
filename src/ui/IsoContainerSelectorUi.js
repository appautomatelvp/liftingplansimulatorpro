// @purpose: Bộ chọn 16 mã ISO Container (23 biến thể .glb), chuyển vách Flat Rack/bạt Open Top & Bảng đổi màu sơn tự đổi tương phản WCAG 0ms trong Tab 1
import {
  ISO_CONTAINER_CATALOG,
  ISO_CODE_LIST,
  getIsoContainerSpec,
  resolveIsoSpecFromState
} from '../core/IsoContainerCatalog.js';
import {
  CONTAINER_PAINT_SWATCHES,
  resolveContrastInkHex,
  computeContrastRatio,
  applyContainerPaintAndContrast
} from '../graphics/ContainerPaintAndContrast.js';

function esc(str) {
  return String(str ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

export function initIsoContainerSelectorUi(doc = typeof document !== 'undefined' ? document : null, win = typeof window !== 'undefined' ? window : null) {
  if (!doc || !win) return null;
  const mount = doc.getElementById('iso-container-31-mount');
  if (!mount) return null;

  const getApi = () => win.__LIFTING_RUNTIME__?.api || null;
  const getState = () => getApi()?.getState?.() || null;
  const getLang = () => (getState()?.lang === 'en' ? 'en' : 'vi');

  const applyPaintLive = (hex) => {
    const st = getState();
    if (!st) return;
    st.containerColor = hex || null;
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
    if (color !== undefined) st.containerColor = color || null;

    api.rebuildCargoAndRig?.(true);
    if (st.containerColor) setTimeout(() => applyPaintLive(st.containerColor), 60);
    renderPanel();
  };

  const renderPanel = () => {
    const lang = getLang();
    const isEn = lang === 'en';
    const st = getState();
    const spec = resolveIsoSpecFromState(st) || ISO_CONTAINER_CATALOG['42P3'];
    const curColor = st?.containerColor || null;
    const inkHex = curColor ? resolveContrastInkHex(curColor) : '#F8FAFC';
    const ratio = curColor ? computeContrastRatio(curColor, inkHex) : 0;
    const isFlatRack = spec.category === 'flatrack';
    const isOpenTop = spec.category === 'opentop';
    const isCollapsed = isFlatRack && st?.isoVariant === 'collapsed';
    const hasTarp = st?.oogTarp !== false;

    const swatchesHtml = CONTAINER_PAINT_SWATCHES.map((sw) => {
      const active = curColor?.toLowerCase() === sw.hex.toLowerCase();
      return `<button type="button" data-iso-paint="${sw.hex}" title="${esc(isEn ? sw.labelEn : sw.labelVi)}" class="w-6 h-6 rounded-full border-2 transition ${active ? 'border-amber-300 scale-110' : 'border-slate-600 hover:border-white'}" style="background:${sw.hex};"></button>`;
    }).join('');

    mount.innerHTML = `
      <div class="bg-slate-950/95 p-2.5 rounded-xl border border-amber-500/45 flex flex-col gap-2 shadow-xl mb-2">
        <div class="flex items-center justify-between border-b border-slate-800 pb-1">
          <span class="font-bold text-[11px] text-amber-300">📦 ${isEn ? 'ISO 668 Container Library (16 Codes · 23 GLBs)' : 'Thư viện 16 Mã Container ISO (23 mẫu .glb)'}</span>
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
            <span class="font-bold text-slate-300">🎨 ${isEn ? 'Steel Paint & Auto-Contrast' : 'Màu sơn vỏ & Tự tương phản chữ'}</span>
            <span id="iso-contrast-badge" class="text-[9px] font-mono px-1.5 py-0.5 rounded border border-slate-700" style="background:${curColor || '#1e293b'};color:${inkHex};">${curColor ? `${inkHex} · ${ratio}:1` : (isEn ? 'Factory' : 'Màu gốc')}</span>
          </div>
          <div class="flex items-center gap-1.5 flex-wrap">
            ${swatchesHtml}
            <input id="inp-iso-paint-custom" type="color" value="${curColor || '#1B3B5F'}" title="${isEn ? 'Custom color' : 'Chọn màu tự do'}" class="w-6 h-6 rounded cursor-pointer bg-transparent border border-slate-600">
            <button type="button" id="btn-iso-paint-reset" class="px-1.5 py-0.5 rounded text-[9px] bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-600">↺ ${isEn ? 'Reset' : 'Gốc'}</button>
          </div>
        </div>
      </div>
    `;

    mount.querySelector('#sel-iso-code-31')?.addEventListener('change', (e) => {
      applyIsoSelection(e.target.value);
    });
    mount.querySelectorAll('[data-iso-variant]').forEach((btn) => {
      btn.addEventListener('click', () => {
        applyIsoSelection(spec.isoCode, { variant: btn.dataset.isoVariant });
      });
    });
    mount.querySelectorAll('[data-iso-paint]').forEach((btn) => {
      btn.addEventListener('click', () => {
        applyPaintLive(btn.dataset.isoPaint);
        renderPanel();
      });
    });
    mount.querySelector('#inp-iso-paint-custom')?.addEventListener('input', (e) => {
      applyPaintLive(e.target.value);
      const badge = doc.getElementById('iso-contrast-badge');
      if (badge) {
        const ink = resolveContrastInkHex(e.target.value);
        badge.style.background = e.target.value;
        badge.style.color = ink;
        badge.textContent = `${ink} · ${computeContrastRatio(e.target.value, ink)}:1`;
      }
    });
    mount.querySelector('#btn-iso-paint-reset')?.addEventListener('click', () => {
      applyPaintLive(null);
      renderPanel();
    });
  };

  // Apply deep-link params from Knowledge Hub 3D Viewer (?iso=45P3&variant=collapsed&color=%23D99B16)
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
