// @purpose: Dựng HTML cho bộ chọn 1.1A Container ISO 3.2C (10 Họ · 35 Mã ISO, bỏ dropdown thừa, bật/tắt Thanh ngang nóc Open Top & Màu sơn WCAG 2.1)
import { ISO_FAMILIES, ISO_CONTAINER_CATALOG } from '../core/IsoContainerCatalog.js';

function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

export function isOpenTopCargoOverHeightUi(spec, st) {
  if (!spec || spec.variantType !== 'tarp' || st?.oogHasCargo === false) return false;
  const deckY = Number.isFinite(st?.measuredDeckTopY) ? st.measuredDeckTopY : (spec.deckTopY || 0.165);
  const cargoH = Number(st?.oogCargoH) > 0.1 ? Number(st.oogCargoH) : (spec.ext.H * 1.15);
  return (deckY + 0.10 + cargoH) > (spec.ext.H - 0.06);
}

function renderVariantToggle(spec, st, isEn) {
  if (spec.variantType === 'wall') {
    const isCollapsed = st?.isoVariant === 'collapsed';
    const wallWarn = st?._wallBlockedMsg
      ? `<div id="iso-wall-blocked-notice" class="text-[8.5px] text-amber-300 bg-rose-950/60 border border-rose-500/50 rounded px-1.5 py-1 leading-snug">${esc(st._wallBlockedMsg)}</div>`
      : '';
    return `
      <div class="space-y-1.5" data-iso-variant-group="wall">
        <div class="grid grid-cols-2 gap-1.5">
          <button type="button" data-iso-variant="erected" class="py-1 rounded text-[10px] font-bold border ${!isCollapsed ? 'bg-amber-400 text-slate-950 border-amber-300' : 'bg-slate-900 text-slate-300 border-slate-700'}">🧱 ${isEn ? 'Erected Walls' : 'Dựng vách đầu'}</button>
          <button type="button" data-iso-variant="collapsed" class="py-1 rounded text-[10px] font-bold border ${isCollapsed ? 'bg-amber-400 text-slate-950 border-amber-300' : 'bg-slate-900 text-slate-300 border-slate-700'}">📐 ${isEn ? 'Collapsed Flat' : 'Gập vách phẳng'}</button>
        </div>
        ${wallWarn}
      </div>`;
  }
  if (spec.variantType === 'tarp') {
    const hasTarp = st?.oogTarp !== false;
    const overHeight = isOpenTopCargoOverHeightUi(spec, st);
    const bowsOn = !overHeight && st?.oogRoofBows !== false;
    return `
      <div class="space-y-1.5" data-iso-variant-group="tarp">
        <div class="grid grid-cols-2 gap-1.5">
          <button type="button" data-iso-variant="withTarp" class="py-1 rounded text-[10px] font-bold border ${hasTarp ? 'bg-sky-400 text-slate-950 border-sky-300' : 'bg-slate-900 text-slate-300 border-slate-700'}">⛺ ${isEn ? 'Tarpaulin ON' : 'Phủ bạt PVC'}</button>
          <button type="button" data-iso-variant="noTarp" class="py-1 rounded text-[10px] font-bold border ${!hasTarp ? 'bg-sky-400 text-slate-950 border-sky-300' : 'bg-slate-900 text-slate-300 border-slate-700'}">🔓 ${isEn ? 'Open Roof (NoTarp)' : 'Mở bạt (NoTarp)'}</button>
        </div>
        <div class="grid grid-cols-2 gap-1.5" data-iso-roofbows-group>
          <button type="button" data-iso-roofbows="on" ${overHeight ? 'disabled' : ''} class="py-1 rounded text-[10px] font-bold border ${bowsOn ? 'bg-emerald-400 text-slate-950 border-emerald-300' : (overHeight ? 'bg-slate-900/50 text-slate-500 border-slate-800 cursor-not-allowed opacity-50' : 'bg-slate-900 text-slate-300 border-slate-700')}">🔩 ${isEn ? 'Roof Bows: ON' : 'Có thanh ngang'}</button>
          <button type="button" data-iso-roofbows="off" class="py-1 rounded text-[10px] font-bold border ${!bowsOn ? 'bg-amber-400 text-slate-950 border-amber-300' : 'bg-slate-900 text-slate-300 border-slate-700'}">🔓 ${isEn ? 'Remove Roof Bows' : 'Tháo thanh ngang'}</button>
        </div>
        ${overHeight ? `<div data-roofbows-oh-notice class="text-[8.5px] text-amber-300 bg-amber-500/10 border border-amber-500/30 rounded px-1.5 py-0.5">⚠️ ${isEn ? 'Over-height cargo: roof bows auto-removed for clearance' : 'Kiện hàng cao quá nóc — tự động tháo bỏ thanh ngang nóc'}</div>` : ''}
      </div>`;
  }
  if (spec.variantType === 'roof') {
    const isOpen = st?.isoVariant === 'openRoof';
    return `
      <div class="grid grid-cols-2 gap-1.5" data-iso-variant-group="roof">
        <button type="button" data-iso-variant="closedRoof" class="py-1 rounded text-[10px] font-bold border ${!isOpen ? 'bg-emerald-400 text-slate-950 border-emerald-300' : 'bg-slate-900 text-slate-300 border-slate-700'}">🛡️ ${isEn ? 'Closed Steel Roof' : 'Đóng nắp thép'}</button>
        <button type="button" data-iso-variant="openRoof" class="py-1 rounded text-[10px] font-bold border ${isOpen ? 'bg-amber-400 text-slate-950 border-amber-300' : 'bg-slate-900 text-slate-300 border-slate-700'}">🔓 ${isEn ? 'Open Roof (OOG)' : 'Mở nắp thép (OOG)'}</button>
      </div>`;
  }
  return '';
}

export function renderIsoSelectorHtml({
  spec,
  isIsoActive,
  st,
  isEn,
  palette,
  curColor,
  inkHex,
  ratio,
  policyNotice
}) {
  const activeFamId = spec.category;
  const activeFam = ISO_FAMILIES.find((f) => f.id === activeFamId) || ISO_FAMILIES[0];
  const isCollapsed = spec.variantType === 'wall' && st?.isoVariant === 'collapsed';
  const collapsedNote = isCollapsed && spec.collapsedH
    ? ` · <span class="text-slate-400">${isEn ? 'Folded stack' : 'Gập sàn'} ${spec.collapsedH.toFixed(3)}m</span>`
    : '';

  const familiesHtml = ISO_FAMILIES.map((fam) => {
    const selected = isIsoActive && fam.id === activeFamId;
    const cls = selected
      ? 'px-1.5 py-1 rounded-md text-left border bg-amber-500/20 border-amber-400 text-amber-200 shadow-sm'
      : 'px-1.5 py-1 rounded-md text-left border bg-slate-900/90 border-slate-800 text-slate-300 hover:border-slate-600';
    return `<button type="button" data-iso-family="${fam.id}" class="${cls} transition">
      <div class="text-[10px] font-bold leading-tight truncate">${fam.icon} ${esc(isEn ? fam.labelEn : fam.labelVi)}</div>
      <div class="text-[8.5px] font-mono text-slate-400">${fam.codes.length} ISO</div>
    </button>`;
  }).join('');

  const chipsHtml = activeFam.codes.map((code) => {
    const item = ISO_CONTAINER_CATALOG[code];
    const selected = isIsoActive && code === spec.isoCode;
    const cls = selected
      ? 'px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-sky-500 text-slate-950 border border-sky-300 shadow'
      : 'px-2 py-0.5 rounded text-[10px] font-mono font-semibold bg-slate-900 text-slate-300 border border-slate-700 hover:border-sky-400';
    return `<button type="button" data-iso-chip="${code}" title="${esc(isEn ? item.labelEn : item.labelVi)}" class="${cls}">${code}</button>`;
  }).join('');

  const swatchesHtml = palette.map((sw) => {
    const active = curColor?.toLowerCase() === sw.hex.toLowerCase();
    const title = sw.allowed
      ? (isEn ? sw.labelEn : sw.labelVi)
      : `${isEn ? sw.labelEn : sw.labelVi} — ${isEn ? sw.lockReasonEn : sw.lockReasonVi}`;
    const cls = sw.allowed
      ? `w-5 h-5 rounded-full border-2 transition cursor-pointer ${active ? 'border-amber-300 scale-110 ring-2 ring-amber-400/50' : 'border-slate-500 hover:border-white'}`
      : 'w-5 h-5 rounded-full border border-slate-700 opacity-25 cursor-not-allowed';
    return `<button type="button" data-iso-paint="${sw.hex}" data-allowed="${sw.allowed ? '1' : '0'}" ${sw.allowed ? '' : 'disabled'} title="${esc(title)}" class="${cls}" style="background:${sw.hex};"></button>`;
  }).join('');

  const pwBadge = spec.isPalletWide
    ? ` · <span class="text-amber-300">Twistlock 2.438m</span>`
    : '';

  return `
    <div class="bg-slate-950/95 p-2.5 rounded-xl border ${isIsoActive ? 'border-amber-500/50' : 'border-slate-800'} flex flex-col gap-2 shadow-xl mb-2">
      <div class="flex items-center justify-between border-b border-slate-800 pb-1">
        <span class="font-bold text-[10.5px] text-amber-300">📦 ${isEn ? '1.1A ISO 668 Containers (10 Families · 35 Codes)' : '1.1A Hệ Container ISO (10 Họ · 35 Mã)'}</span>
        <span class="text-[9px] font-mono px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40">${isIsoActive ? esc(spec.isoCode) : '—'}</span>
      </div>

      <div class="grid grid-cols-2 gap-1" id="iso-family-grid">${familiesHtml}</div>

      <div class="flex items-center gap-1 flex-wrap" id="iso-code-chips">${chipsHtml}</div>

      <div id="iso-active-label" class="px-2 py-1 rounded bg-slate-900/90 border border-slate-800 text-[10px] font-bold text-slate-100 truncate">
        ${esc(isEn ? spec.labelEn : spec.labelVi)}
      </div>

      <div class="text-[9px] font-mono bg-slate-900/90 px-2 py-1 rounded border border-slate-800 text-slate-300 leading-snug">
        <div>Ext: <b class="text-sky-300">${spec.ext.L.toFixed(3)}×${spec.ext.W.toFixed(3)}×${spec.ext.H.toFixed(3)}m</b>${pwBadge} · <span class="text-amber-300">🔒 ISO</span>${collapsedNote}</div>
        <div>Int: <b class="text-emerald-300">${spec.int.L.toFixed(3)}×${spec.int.W.toFixed(3)}×${spec.int.H.toFixed(3)}m</b> · Deck: <b>${(st?.measuredDeckTopY || spec.deckTopY).toFixed(3)}m</b> · Tare ${spec.tareT}t / MGW ${spec.maxGrossT}t</div>
      </div>

      ${isIsoActive ? renderVariantToggle(spec, st, isEn) : ''}

      <div class="border-t border-slate-800 pt-1.5 space-y-1">
        <div class="flex items-center justify-between text-[9.5px]">
          <span class="font-bold text-slate-300">🎨 ${isEn ? 'Realistic Paint & Contrast' : 'Màu sơn thực tế & Tương phản'}</span>
          <span id="iso-contrast-badge" class="text-[8.5px] font-mono px-1.5 py-0.5 rounded border border-slate-700" style="background:${curColor};color:${inkHex};">${inkHex} · ${ratio}:1</span>
        </div>
        <div id="iso-color-policy-notice" class="text-[8.5px] text-amber-300/90 bg-slate-900/80 px-1.5 py-0.5 rounded border border-slate-800">${esc(policyNotice)}</div>
        <div class="flex items-center gap-1.5 flex-wrap">
          ${swatchesHtml}
          <button type="button" id="btn-iso-paint-reset" class="px-1.5 py-0.5 rounded text-[9px] bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-600">↺ ${isEn ? 'Auto' : 'Chuẩn'}</button>
          <button type="button" id="btn-iso-tags-toggle" class="px-1.5 py-0.5 rounded text-[9px] ${st?.showMaritimeTags !== false ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50' : 'bg-slate-800 text-slate-400 border-slate-600'} border">🏷️ ${isEn ? (st?.showMaritimeTags !== false ? 'Tags: ON' : 'Tags: OFF') : (st?.showMaritimeTags !== false ? 'Tem: BẬT' : 'Tem: TẮT')}</button>
          <button type="button" id="btn-iso-tags-rand" class="px-1.5 py-0.5 rounded text-[9px] bg-slate-800 hover:bg-slate-700 text-amber-300 border border-slate-600">🎲 ${isEn ? 'Random Tags' : 'Đổi tem'}</button>
          <button type="button" id="btn-iso-interior-mode" class="px-1.5 py-0.5 rounded text-[9px] bg-slate-800 hover:bg-slate-700 text-sky-300 border border-slate-600">📦 ${(() => {
            const m = st?.cargoInteriorMode || 'auto';
            const mapVi = { auto: 'Ruột: Tự động', cartons: 'Ruột: Các-tông', wood_crates: 'Ruột: Kiện gỗ', bulk_grain: 'Ruột: Hàng rời', empty: 'Ruột: Rỗng' };
            const mapEn = { auto: 'Inside: Auto', cartons: 'Inside: Cartons', wood_crates: 'Inside: Crates', bulk_grain: 'Inside: Bulk', empty: 'Inside: Empty' };
            return (isEn ? mapEn[m] : mapVi[m]) || (isEn ? mapEn.auto : mapVi.auto);
          })()}</button>
        </div>
      </div>
    </div>
  `;
}

export function resetBeamAndSlingForIsoChange(st, win) {
  if (!st) return;
  st.customBeamLengthMode = false;
  st.slingUserSet = false;
  st.upperSlingLength = null;
  st.lowerSlingLength = null;
  if (st.gear) {
    if (st.gear.beam) st.gear.beam.lengthM = null;
    if (st.gear.members) {
      Object.values(st.gear.members).forEach((m) => { if (m) { m.lengthM = null; m.aM = null; m.bM = null; } });
    }
    if (Array.isArray(st.gear.uppers)) st.gear.uppers.forEach((u) => { if (u) u.lengthM = null; });
    if (Array.isArray(st.gear.legs)) st.gear.legs.forEach((l) => { if (l) l.lengthM = null; });
  }
  if (st.beamType === 'container_spreader' && !st.stsTwinLift && st.stsSizeLinked !== false && st.stsAttachMode !== 'cable') {
    win?.resolveStsFitToCargo?.();
    win?.applyStsSpreaderSize?.(st.stsSizeFt || 40, { skipCargo: true });
  }
}

export function scheduleUrlIsoBoot({ win, doc, getApi, getState, getIsoContainerSpec, applyIsoSelection }) {
  try {
    const qs = new URLSearchParams(win.location?.search || '');
    const isoParam = qs.get('iso');
    const varParam = qs.get('variant') || undefined;
    const colParam = qs.get('color') || undefined;
    const loadParam = qs.has('load') ? Number(qs.get('load')) : null;
    const hasOogParam = qs.has('oog') || qs.has('oogL') || qs.has('oogW') || qs.has('oogH');
    if (!isoParam || !getIsoContainerSpec(isoParam)) return;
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
        ['inp-Weight', 'num-Weight'].forEach((id) => { const el = doc.getElementById(id); if (el) el.value = String(loadParam); });
        const vw = doc.getElementById('v-Weight');
        if (vw) vw.textContent = String(loadParam);
      }
      if (st && hasOogParam && prevOog) {
        Object.assign(st, prevOog);
        win.syncOogCargoUI?.(false);
        getApi()?.rebuildCargoAndRig?.(false);
      }
    }, 120);
  } catch { /* ignore */ }
}
