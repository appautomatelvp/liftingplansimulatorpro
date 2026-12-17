// @purpose: Giao diện Modal 3D Cẩm nang: phân loại 10 họ + nút đổi cỡ trực tiếp, bảng ISO 668/6346/1496 đầy đủ, mô tả thiết kế/mục đích/đặc điểm & chỉnh thông số (0 CoG)
import {
  ISO_FAMILIES,
  ISO_CONTAINER_CATALOG,
  getIsoContainerSpec,
  getIsoTwistlockSpan
} from '../core/IsoContainerCatalog.js';
import { getSmartPaletteForContainer, getColorPolicyNotice } from '../graphics/SmartContainerColorPolicy.js';
import { buildLaunch3dUrl } from '../seo/mini_tools_engine.js';
import { getIsoFamilyProfile, getProjectCargoProfile } from './academy_cargo_profiles.js';
import { renderParamControlsHtml } from './academy_3d_param_ui.js';
export { renderParamControlsHtml };

function esc(str) {
  return String(str ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

export function buildAcademyTo3dUrl({
  mode = 'iso', isoCode, variant, color, weight, showRoofBows = true,
  oogEnabled = false, oogL, oogW, oogH, oogOh, oogOwL, oogOwR, oogOlF, oogOlR,
  projectId, L, W, H
} = {}) {
  if (mode === 'project') {
    const prof = getProjectCargoProfile(projectId);
    if (!prof) return '/app/';
    return buildLaunch3dUrl({
      cargo: prof.id,
      beam: prof.beamDefault,
      slingType: prof.slingDefault,
      L: Number(L || prof.defaultDims.L).toFixed(2),
      W: Number(W || prof.defaultDims.W).toFixed(2),
      H: Number(H || prof.defaultDims.H).toFixed(2),
      load: Number(weight || prof.defaultDims.weight).toFixed(1)
    });
  }
  const spec = getIsoContainerSpec(isoCode);
  if (!spec) return '/app/';
  const params = {
    cargo: spec.legacyType,
    iso: spec.isoCode,
    L: spec.ext.L,
    W: spec.ext.W,
    H: spec.ext.H
  };
  if (variant && variant !== 'default') params.variant = variant;
  if (color) params.color = color;
  if (Number.isFinite(Number(weight))) params.load = Number(weight).toFixed(1);
  if (spec.variantType === 'tarp') {
    params.bows = showRoofBows ? '1' : '0';
    params.oog = oogEnabled ? '1' : '0';
    if (oogEnabled && Number(oogL) > 0.4) params.oogL = Number(oogL).toFixed(2);
    if (oogEnabled && Number(oogW) > 0.4) params.oogW = Number(oogW).toFixed(2);
    if (oogEnabled && Number(oogH) > 0.4) params.oogH = Number(oogH).toFixed(2);
  } else if (spec.category === 'flatrack' || spec.category === 'platform') {
    params.oog = oogEnabled ? '1' : '0';
    if (oogEnabled) {
      if (Number.isFinite(Number(oogOh))) params.oogOh = Number(oogOh).toFixed(2);
      if (Number.isFinite(Number(oogOwL))) params.oogOwL = Number(oogOwL).toFixed(2);
      if (Number.isFinite(Number(oogOwR))) params.oogOwR = Number(oogOwR).toFixed(2);
      if (Number.isFinite(Number(oogOlF))) params.oogOlF = Number(oogOlF).toFixed(2);
      if (Number.isFinite(Number(oogOlR))) params.oogOlR = Number(oogOlR).toFixed(2);
      if (Number(oogL) > 0.4) params.oogL = Number(oogL).toFixed(2);
      if (Number(oogW) > 0.4) params.oogW = Number(oogW).toFixed(2);
      if (Number(oogH) > 0.4) params.oogH = Number(oogH).toFixed(2);
    }
  }
  return buildLaunch3dUrl(params);
}

export function renderSpecTableRows(spec, variant, isEn) {
  const prof = getIsoFamilyProfile(spec.category);
  const vol = (spec.int.L * spec.int.W * spec.int.H);
  const volStr = vol > 0.5 ? `${vol.toFixed(1)} m³` : (isEn ? 'Open Deck (OOG)' : 'Sàn mở (OOG)');
  const tw = getIsoTwistlockSpan(spec);
  const pitchStr = tw.spansL.length > 1
    ? `${tw.spansL.map((s) => Math.round(s * 1000)).join(' / ')} × ${Math.round(tw.W * 1000)} mm`
    : `${Math.round(tw.L * 1000)} × ${Math.round(tw.W * 1000)} mm`;
  const openStr = spec.roofOpening
    ? `${spec.roofOpening.L.toFixed(3)} × ${spec.roofOpening.W.toFixed(3)} m`
    : prof.doorOpeningRef;
  const collapsedRow = spec.collapsedH
    ? `<tr><td>${isEn ? 'Collapsed Stack Height (Ref)' : 'Cao xếp chồng khi gập vách'}</td><td data-ac3d-collapsed-h>${spec.collapsedH.toFixed(3)} m ${variant === 'collapsed' ? (isEn ? '(Folded)' : '(Đang gập)') : ''}</td></tr>`
    : '';
  return `
    <tr><td>${isEn ? 'ISO 6346 Code' : 'Mã chuẩn ISO 6346'}</td><td>${esc(spec.isoCode)}</td></tr>
    <tr><td>${isEn ? 'External L×W×H (ISO Locked)' : 'Phủ bì D×R×C (Khóa chuẩn ISO)'}</td><td data-ac3d-ext>${spec.ext.L.toFixed(3)}×${spec.ext.W.toFixed(3)}×${spec.ext.H.toFixed(3)} m</td></tr>
    ${collapsedRow}
    <tr><td>${isEn ? 'Internal L×W×H' : 'Lọt lòng D×R×C'}</td><td>${spec.int.L.toFixed(3)}×${spec.int.W.toFixed(3)}×${spec.int.H.toFixed(3)} m</td></tr>
    <tr><td>${isEn ? 'Cubic Capacity' : 'Thể tích lọt lòng'}</td><td>${esc(volStr)}</td></tr>
    <tr><td>${isEn ? 'Opening / Access' : 'Khẩu độ cửa / Mở nóc'}</td><td>${esc(openStr)}</td></tr>
    <tr><td>${isEn ? 'Floor Deck Height' : 'Cao độ mặt sàn chịu tải'}</td><td>${spec.deckTopY.toFixed(3)} m</td></tr>
    <tr><td>${isEn ? 'ISO 1161 Twistlock Pitch' : 'Bước gù khóa xoắn ISO 1161'}</td><td>${esc(pitchStr)}</td></tr>
    <tr><td>${isEn ? 'Tare Weight (Shell)' : 'Trọng lượng vỏ (Tare)'}</td><td>${spec.tareT.toFixed(2)} t (${Math.round(spec.tareT * 1000).toLocaleString()} kg)</td></tr>
    <tr><td>${isEn ? 'Max Payload' : 'Tải hàng tối đa (Payload)'}</td><td>${spec.maxPayloadT.toFixed(2)} t (${Math.round(spec.maxPayloadT * 1000).toLocaleString()} kg)</td></tr>
    <tr><td>${isEn ? 'Max Gross Weight (MGW)' : 'Tổng tải tối đa (MGW)'}</td><td>${spec.maxGrossT.toFixed(2)} t (${Math.round(spec.maxGrossT * 1000).toLocaleString()} kg)</td></tr>
    <tr><td>${isEn ? 'Stacking Rating (Ref)' : 'Tải xếp chồng (ISO 1496)'}</td><td>${esc(prof.stackingRef)}</td></tr>
    <tr><td>${isEn ? 'Floor Rating (Ref)' : 'Sức chịu tải sàn'}</td><td>${esc(prof.floorRatingRef)}</td></tr>
  `;
}

export function renderIsoFamilyAndSiblingBar(spec, isEn) {
  const activeFam = ISO_FAMILIES.find((f) => f.id === spec.category) || ISO_FAMILIES[0];
  const famBtns = ISO_FAMILIES.map((f) => {
    const on = f.id === activeFam.id;
    return `<button type="button" class="ac3d-fam-btn ${on ? 'is-active' : ''}" data-ac3d-fam="${f.id}">${f.icon} ${esc(isEn ? f.labelEn : f.labelVi)}</button>`;
  }).join('');
  const siblingChips = activeFam.codes.map((code) => {
    const it = ISO_CONTAINER_CATALOG[code];
    const on = code === spec.isoCode;
    const ft = it.ext.L >= 13 ? '45′' : (it.ext.L >= 9 ? '40′' : (it.ext.L < 4 ? '10′' : '20′'));
    const hc = it.ext.H >= 2.85 ? 'HC' : (it.fixedEnd ? 'Fix' : '');
    return `<button type="button" class="ac3d-chip ${on ? 'is-active' : ''}" data-ac3d-code="${code}" title="${esc(isEn ? it.labelEn : it.labelVi)}">${code} · ${ft}${hc ? ' ' + hc : ''}</button>`;
  }).join('');
  return `
    <div class="ac3d-fam-wrap">
      <div class="ac3d-sec-lbl">${isEn ? 'Container Family (10 Types)' : 'Phân loại Container (10 Họ)'}</div>
      <div class="ac3d-fam-grid">${famBtns}</div>
      <div class="ac3d-sec-lbl" style="margin-top:6px;">${isEn ? 'Switch Size in Same Family' : 'Đổi kích cỡ cùng loại trực tiếp'}</div>
      <div class="ac3d-chips">${siblingChips}</div>
    </div>`;
}

export function renderVariantButtonsHtml(spec, variant, isEn, showRoofBows = true) {
  if (!spec) return '';
  if (spec.variantType === 'tarp') {
    return `<div class="ac3d-row">
      <button type="button" class="ac3d-pill ${variant !== 'noTarp' ? 'is-active' : ''}" data-ac3d-var="withTarp">⛺ ${isEn ? 'With Tarp' : 'Phủ bạt'}</button>
      <button type="button" class="ac3d-pill ${variant === 'noTarp' ? 'is-active' : ''}" data-ac3d-var="noTarp">🔓 ${isEn ? 'No Tarp' : 'Mở bạt'}</button>
    </div>
    <div class="ac3d-row" style="margin-top:6px;">
      <button type="button" class="ac3d-pill ${showRoofBows ? 'is-active' : ''}" data-ac3d-bows="on">🔩 ${isEn ? 'Roof Bows: ON' : 'Có thanh ngang'}</button>
      <button type="button" class="ac3d-pill ${!showRoofBows ? 'is-active' : ''}" data-ac3d-bows="off">🔓 ${isEn ? 'No Roof Bows' : 'Tháo thanh ngang'}</button>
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

export function renderProfileDetailsHtml(profile, isEn) {
  if (!profile) return '';
  const lang = isEn ? 'en' : 'vi';
  return `
    <div class="ac3d-profile-box">
      <div class="ac3d-prof-item"><b>📘 ${isEn ? 'Design Overview:' : 'Mô tả thiết kế:'}</b> ${esc(profile.overview[lang])}</div>
      <div class="ac3d-prof-item"><b>🎯 ${isEn ? 'Typical Purpose:' : 'Mục đích sử dụng chuẩn:'}</b> ${esc(profile.purpose[lang])}</div>
      <div class="ac3d-prof-item"><b>⚠️ ${isEn ? 'Special Engineering Features:' : 'Đặc điểm đặc biệt & Nâng hạ:'}</b> ${esc(profile.specialFeatures[lang])}</div>
    </div>`;
}

export function renderAcademy3dModalHtml(ctx, { inlineMode = false } = {}) {
  const { mode, spec, projectProfile, variant, isEn } = ctx;
  const title = mode === 'project'
    ? projectProfile.title[isEn ? 'en' : 'vi']
    : (isEn ? spec.labelEn : spec.labelVi);
  const sub = mode === 'project'
    ? `${projectProfile.badge} · 360° Interactive 3D Preview`
    : 'ISO 668 / 6346 / 1496 Reference Specification (10 Families · 35 Codes · 46 GLBs)';
  const profile = mode === 'project' ? projectProfile : getIsoFamilyProfile(spec.category);
  const shellCls = inlineMode ? 'ac3d-inline-stage' : 'ac3d-modal';
  const roleAttrs = inlineMode ? `role="region" aria-label="${esc(title)}"` : `role="dialog" aria-modal="true" aria-label="${esc(title)}"`;

  return `
    <div class="${shellCls}" data-ac3d-shell ${roleAttrs}>
      <header class="ac3d-head">
        <div>
          <h3 data-ac3d-title>🧊 ${esc(title)}</h3>
          <small style="color:#94a3b8;font-family:var(--mono);font-size:11px;">${esc(sub)}</small>
        </div>
        <div class="ac3d-head-actions">
          <button type="button" class="ac3d-panel-toggle" data-ac3d-panel-collapse>${isEn ? '◫ Collapse Panel' : '◫ Thu Gọn Bảng'}</button>
          ${inlineMode ? '' : '<button type="button" class="ac3d-close" data-ac3d-close aria-label="Close">×</button>'}
        </div>
      </header>
      <div class="ac3d-body">
        <div class="ac3d-viewport" data-ac3d-canvas>
          <div class="ac3d-loading" data-ac3d-loading>
            <div class="ac3d-loader-ring" aria-hidden="true"></div>
            <div>${isEn ? 'Loading 3D model...' : 'Đang nạp mô hình 3D chuẩn ISO...'}</div>
            <div class="ac3d-loader-track"><div class="ac3d-loader-bar"></div></div>
          </div>
        </div>
        <aside class="ac3d-sidebar" data-ac3d-sidebar>
          ${renderSidebarInnerHtml(ctx)}
        </aside>
      </div>
    </div>`;
}

export function renderSidebarInnerHtml(ctx) {
  const { mode, spec, projectProfile, variant, isEn } = ctx;
  const profile = mode === 'project' ? projectProfile : getIsoFamilyProfile(spec.category);
  return `
          ${mode === 'iso' ? `<div data-ac3d-fam-bar>${renderIsoFamilyAndSiblingBar(spec, isEn)}</div>` : ''}
          <div data-ac3d-params>${renderParamControlsHtml(ctx)}</div>
          <div class="ac3d-row">
            <button type="button" class="ac3d-pill" data-ac3d-cage>📏 ${isEn ? 'L×W×H Frame: OFF' : 'Khung đo L×W×H: TẮT'}</button>
            ${mode === 'iso' ? `<button type="button" class="ac3d-pill is-active" data-ac3d-tags>🏷️ ${isEn ? 'ISO Tags: ON' : 'Tem chuẩn: BẬT'}</button><button type="button" class="ac3d-pill" data-ac3d-tags-rand>🎲 ${isEn ? 'Random Tags' : 'Đổi tem'}</button><button type="button" class="ac3d-pill is-active" data-ac3d-iso-hover>🔍 ${isEn ? 'ISO Inspect: ON' : 'Soi chuẩn ISO: BẬT'}</button><button type="button" class="ac3d-pill" data-ac3d-iso-callout>📌 ${isEn ? 'ISO Callout' : 'Chú thích ISO'}</button>` : ''}
          </div>
          ${mode === 'iso' ? `
            <div>
              <div style="font-size:12px;font-weight:700;color:#e2e8f0;margin-bottom:6px;display:flex;justify-content:space-between;">
                <span>🎨 ${isEn ? 'Smart Paint' : 'Màu thực tế'}</span>
                <span data-ac3d-contrast style="font-family:var(--mono);font-size:11px;padding:1px 6px;border-radius:4px;background:#1e293b;color:#f8fafc;">${isEn ? 'Auto' : 'Chuẩn'}</span>
              </div>
              <div data-ac3d-swatches>${renderSmartSwatchesHtml(spec, isEn)}</div>
            </div>` : ''}
          ${mode === 'iso' ? `<table class="ac3d-spec-table" data-ac3d-table>${renderSpecTableRows(spec, variant, isEn)}</table>` : ''}
          <div data-ac3d-profile>${renderProfileDetailsHtml(profile, isEn)}</div>
          <a class="btn btn-primary" data-ac3d-launch href="${esc(buildAcademyTo3dUrl(ctx))}" style="margin-top:auto;">
            🚀 ${isEn ? 'Simulate in 3D Lift Studio (Keep Params) →' : 'Đưa vào Xưởng Mô Phỏng Nâng Hạ (Giữ Thông Số) →'}
          </a>`;
}
