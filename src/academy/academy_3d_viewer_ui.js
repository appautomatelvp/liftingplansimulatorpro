// @purpose: Tạo giao diện HTML, bảng thông số ISO 668/6346 (35 mã), 3 công tắc biến thể & liên kết mở Xưởng 3D cho trình xem 3D Cẩm nang
import { ISO_CONTAINER_CATALOG, ISO_CODE_LIST, getIsoContainerSpec } from '../core/IsoContainerCatalog.js';
import { getSmartPaletteForContainer, getColorPolicyNotice } from '../graphics/SmartContainerColorPolicy.js';
import { buildLaunch3dUrl } from '../seo/mini_tools_engine.js';

function esc(str) {
  return String(str ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

export function buildAcademyTo3dUrl({ isoCode, variant, color }) {
  const spec = getIsoContainerSpec(isoCode);
  if (!spec) return '/app/';
  const params = {
    cargo: spec.legacyType,
    iso: spec.isoCode,
    L: spec.ext.L,
    W: spec.ext.W,
    H: variant === 'collapsed' && spec.collapsedH ? spec.collapsedH : spec.ext.H
  };
  if (variant && variant !== 'default') params.variant = variant;
  if (color) params.color = color;
  return buildLaunch3dUrl(params);
}

export function renderSpecTableRows(spec, variant, isEn) {
  const dispH = variant === 'collapsed' && spec.collapsedH ? spec.collapsedH : spec.ext.H;
  const pwRow = spec.isPalletWide
    ? `<tr><td>${isEn ? 'Twistlock Span W' : 'Bước gù khóa xoắn'}</td><td>2.438 m (ISO 1161)</td></tr>`
    : '';
  return `
    <tr><td>${isEn ? 'ISO Code' : 'Mã ISO 6346'}</td><td>${esc(spec.isoCode)}</td></tr>
    <tr><td>${isEn ? 'External (L×W×H)' : 'Phủ bì (D×R×C)'}</td><td data-ac3d-ext>${spec.ext.L.toFixed(3)}×${spec.ext.W.toFixed(3)}×${dispH.toFixed(3)} m</td></tr>
    <tr><td>${isEn ? 'Internal (L×W×H)' : 'Lọt lòng (D×R×C)'}</td><td>${spec.int.L.toFixed(3)}×${spec.int.W.toFixed(3)}×${spec.int.H.toFixed(3)} m</td></tr>
    ${pwRow}
    <tr><td>${isEn ? 'Deck Top Y' : 'Cao độ sàn chịu tải'}</td><td>${spec.deckTopY.toFixed(3)} m</td></tr>
    <tr><td>${isEn ? 'Tare / Max Gross' : 'Tự trọng / MGW'}</td><td>${spec.tareT.toFixed(2)} t / ${spec.maxGrossT.toFixed(2)} t</td></tr>
    <tr><td>${isEn ? 'Max Payload' : 'Tải hàng tối đa'}</td><td>${spec.maxPayloadT.toFixed(2)} t</td></tr>
  `;
}

export function renderVariantButtonsHtml(spec, variant, isEn) {
  if (spec.variantType === 'tarp') {
    return `<div class="ac3d-row">
      <button type="button" class="ac3d-pill ${variant !== 'noTarp' ? 'is-active' : ''}" data-ac3d-var="withTarp">⛺ ${isEn ? 'With Tarp' : 'Phủ bạt'}</button>
      <button type="button" class="ac3d-pill ${variant === 'noTarp' ? 'is-active' : ''}" data-ac3d-var="noTarp">🔓 ${isEn ? 'No Tarp' : 'Mở bạt'}</button>
    </div>`;
  }
  if (spec.variantType === 'roof') {
    return `<div class="ac3d-row">
      <button type="button" class="ac3d-pill ${variant !== 'openRoof' ? 'is-active' : ''}" data-ac3d-var="closedRoof">🛡️ ${isEn ? 'Closed Roof' : 'Đóng nắp thép'}</button>
      <button type="button" class="ac3d-pill ${variant === 'openRoof' ? 'is-active' : ''}" data-ac3d-var="openRoof">🔓 ${isEn ? 'Open Roof' : 'Mở nắp thép'}</button>
    </div>`;
  }
  if (spec.variantType === 'wall') {
    return `<div class="ac3d-row">
      <button type="button" class="ac3d-pill ${variant !== 'collapsed' ? 'is-active' : ''}" data-ac3d-var="erected">🧱 ${isEn ? 'Erected' : 'Dựng vách'}</button>
      <button type="button" class="ac3d-pill ${variant === 'collapsed' ? 'is-active' : ''}" data-ac3d-var="collapsed">📐 ${isEn ? 'Collapsed' : 'Gập vách'}</button>
    </div>`;
  }
  return '';
}

export function renderSmartSwatchesHtml(spec, isEn) {
  const palette = getSmartPaletteForContainer(spec.category, 'dark');
  const notice = getColorPolicyNotice(spec.category, 'dark', isEn ? 'en' : 'vi');
  const btns = palette.map((s) => {
    const tip = s.allowed ? (isEn ? s.labelEn : s.labelVi) : `${isEn ? s.labelEn : s.labelVi} — ${isEn ? s.lockReasonEn : s.lockReasonVi}`;
    const style = s.allowed ? `background:${s.hex};` : `background:${s.hex};opacity:0.25;cursor:not-allowed;`;
    return `<button type="button" class="ac3d-swatch" data-ac3d-color="${s.hex}" ${s.allowed ? '' : 'disabled'} title="${esc(tip)}" style="${style}"></button>`;
  }).join('');
  return `<div style="font-size:10px;color:#fbbf24;margin-bottom:5px;">${esc(notice)}</div>
    <div class="ac3d-row">${btns}<button type="button" class="ac3d-pill" data-ac3d-color="">↺ ${isEn ? 'Auto' : 'Chuẩn'}</button></div>`;
}

export function renderAcademy3dModalHtml({ spec, variant, selectedColor, isEn }) {
  const isoOptions = ISO_CODE_LIST.map((code) => {
    const it = ISO_CONTAINER_CATALOG[code];
    const lbl = isEn ? it.labelEn : it.labelVi;
    return `<option value="${code}" ${code === spec.isoCode ? 'selected' : ''}>${code} — ${esc(lbl)}</option>`;
  }).join('');

  return `
    <div class="ac3d-modal" role="dialog" aria-modal="true" aria-label="${esc(isEn ? spec.labelEn : spec.labelVi)}">
      <header class="ac3d-head">
        <div>
          <h3 data-ac3d-title>🧊 ${esc(isEn ? spec.labelEn : spec.labelVi)}</h3>
          <small style="color:#94a3b8;font-family:var(--mono);font-size:11px;">ISO 668 / 6346 Reference Specification (35 Codes · 46 GLBs) · 360° Interactive</small>
        </div>
        <button type="button" class="ac3d-close" data-ac3d-close aria-label="Close">×</button>
      </header>
      <div class="ac3d-body">
        <div class="ac3d-viewport" data-ac3d-canvas>
          <div class="ac3d-loading" data-ac3d-loading>${isEn ? 'Loading 3D GLB model...' : 'Đang tải mô hình 3D (.glb)...'}</div>
        </div>
        <aside class="ac3d-sidebar">
          <select data-ac3d-iso aria-label="ISO container code" style="width:100%;padding:7px 8px;border-radius:8px;background:#0f172a;color:#f8fafc;border:1px solid #334155;font-size:12px;">
            ${isoOptions}
          </select>
          <table class="ac3d-spec-table" data-ac3d-table>${renderSpecTableRows(spec, variant, isEn)}</table>
          <div data-ac3d-variants>${renderVariantButtonsHtml(spec, variant, isEn)}</div>
          <div class="ac3d-row">
            <button type="button" class="ac3d-pill is-active" data-ac3d-cage>📏 ${isEn ? 'L×W×H Frame: ON' : 'Khung đo L×W×H: BẬT'}</button>
          </div>
          <div>
            <div style="font-size:12px;font-weight:700;color:#e2e8f0;margin-bottom:6px;display:flex;justify-content:space-between;">
              <span>🎨 ${isEn ? 'Smart Paint' : 'Màu thực tế'}</span>
              <span data-ac3d-contrast style="font-family:var(--mono);font-size:11px;padding:1px 6px;border-radius:4px;background:#1e293b;color:#f8fafc;">${isEn ? 'Auto' : 'Chuẩn'}</span>
            </div>
            <div data-ac3d-swatches>${renderSmartSwatchesHtml(spec, isEn)}</div>
          </div>
          <a class="btn btn-primary" data-ac3d-launch href="${esc(buildAcademyTo3dUrl({ isoCode: spec.isoCode, variant, color: selectedColor }))}" style="margin-top:auto;">
            🚀 ${isEn ? 'Open in 3D Lift Simulator →' : 'Đưa vào Xưởng Mô Phỏng Nâng Hạ →'}
          </a>
        </aside>
      </div>
    </div>`;
}
