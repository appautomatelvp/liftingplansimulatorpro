// @purpose: Dựng và gắn sự kiện hộp điều khiển thống nhất trong Modal 3D Cẩm nang: Trọng lượng, Có hàng/Rỗng, Vách/Bạt/Thanh ngang, OOG 5 chiều độc lập (Flat Rack/Platform) & Open Top OOG
function esc(str) {
  return String(str ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

export function defaultWeightForIso(spec) {
  return Math.min(spec.maxGrossT, Math.max(spec.tareT + 2, spec.ext.L > 9 ? 26 : 20));
}

export function computeDeckOogBox(spec, { oogOh = 0.30, oogOwL = 0.30, oogOwR = 0.30, oogOlF = -0.40, oogOlR = -0.40 } = {}) {
  const L = spec?.ext?.L || 12.192;
  const W = spec?.ext?.W || 2.438;
  const H = spec?.ext?.H || 2.591;
  const deckY = spec?.deckTopY || 0.62;
  const cL = Math.max(0.6, L + oogOlF + oogOlR);
  const cW = Math.max(0.6, W + oogOwL + oogOwR);
  const cH = Math.max(0.5, H + oogOh - deckY - 0.12);
  const offsetX = (oogOlF - oogOlR) * 0.5;
  const offsetZ = (oogOwR - oogOwL) * 0.5;
  return { cL, cW, cH, offsetX, offsetZ };
}

export function isAcademyOpenTopOverHeight(spec, { oogEnabled, oogH } = {}) {
  if (!spec || spec.variantType !== 'tarp' || !oogEnabled) return false;
  return ((spec.deckTopY || 0.165) + 0.10 + (Number(oogH) || 0)) > (spec.ext.H - 0.06);
}

function renderRow(k, lbl, val, min, max, step, unit) {
  return `<label class="ac3d-param-row">
    <span>${lbl}</span>
    <input type="range" data-ac3d-param="${k}" min="${min}" max="${max}" step="${step}" value="${val}">
    <input type="number" data-ac3d-param-num="${k}" min="${min}" max="${max}" step="${step}" value="${val}">
    <small>${unit}</small>
  </label>`;
}

export function renderInlineVariantControls(spec, variant, isEn, showRoofBows = true, overHeight = false, wallBlockedMsg = '') {
  if (!spec) return '';
  if (spec.variantType === 'wall') {
    const warn = wallBlockedMsg
      ? `<div class="ac3d-cog-note" data-ac3d-wall-warn style="color:#fda4af;background:rgba(136,19,55,0.45);border:1px solid rgba(244,63,94,0.5);border-radius:6px;padding:5px 7px;margin-top:6px;">${esc(wallBlockedMsg)}</div>`
      : '';
    return `<div class="ac3d-row" style="margin-top:6px;">
      <button type="button" class="ac3d-pill ${variant !== 'collapsed' ? 'is-active' : ''}" data-ac3d-var="erected">🧱 ${isEn ? 'Erected Walls' : 'Dựng vách'}</button>
      <button type="button" class="ac3d-pill ${variant === 'collapsed' ? 'is-active' : ''}" data-ac3d-var="collapsed">📐 ${isEn ? 'Collapsed Flat' : 'Gập vách'}</button>
    </div>${warn}`;
  }
  if (spec.variantType === 'tarp') {
    const bowsOn = !overHeight && showRoofBows;
    return `<div class="ac3d-row" style="margin-top:6px;">
      <button type="button" class="ac3d-pill ${variant !== 'noTarp' ? 'is-active' : ''}" data-ac3d-var="withTarp">⛺ ${isEn ? 'With Tarp' : 'Phủ bạt'}</button>
      <button type="button" class="ac3d-pill ${variant === 'noTarp' ? 'is-active' : ''}" data-ac3d-var="noTarp">🔓 ${isEn ? 'No Tarp' : 'Mở bạt'}</button>
    </div>
    <div class="ac3d-row" style="margin-top:6px;">
      <button type="button" class="ac3d-pill ${bowsOn ? 'is-active' : ''}" data-ac3d-bows="on" ${overHeight ? 'disabled style="opacity:0.4;cursor:not-allowed;"' : ''}>🔩 ${isEn ? 'Roof Bows: ON' : 'Có thanh ngang'}</button>
      <button type="button" class="ac3d-pill ${!bowsOn ? 'is-active' : ''}" data-ac3d-bows="off">🔓 ${isEn ? 'No Roof Bows' : 'Tháo thanh ngang'}</button>
    </div>
    ${overHeight ? `<div class="ac3d-cog-note" style="color:#fbbf24;">⚠️ ${isEn ? 'Over-height cargo: roof bows auto-removed' : 'Hàng cao quá nóc — tự động tháo thanh ngang nóc'}</div>` : ''}`;
  }
  if (spec.variantType === 'roof') {
    return `<div class="ac3d-row" style="margin-top:6px;">
      <button type="button" class="ac3d-pill ${variant !== 'openRoof' ? 'is-active' : ''}" data-ac3d-var="closedRoof">🛡️ ${isEn ? 'Closed Roof' : 'Đóng nắp thép'}</button>
      <button type="button" class="ac3d-pill ${variant === 'openRoof' ? 'is-active' : ''}" data-ac3d-var="openRoof">🔓 ${isEn ? 'Open Roof' : 'Mở nắp thép'}</button>
    </div>`;
  }
  return '';
}

export function renderParamControlsHtml(ctx) {
  const {
    mode, spec, projectProfile, variant, showRoofBows = true, wallBlockedMsg = '',
    weight, L, W, H, oogEnabled, oogL, oogW, oogH,
    oogOh = 0.30, oogOwL = 0.30, oogOwR = 0.30, oogOlF = -0.40, oogOlR = -0.40, isEn
  } = ctx;
  const cogNote = isEn
    ? 'CoG offset is configured inside the 3D Lift Simulator.'
    : 'Trọng tâm (CoG) chỉ điều chỉnh khi vào Xưởng Mô Phỏng Nâng Hạ 3D.';

  if (mode === 'project' && projectProfile) {
    const mm = projectProfile.minMax;
    return `<div class="ac3d-param-box">
      <div class="ac3d-sec-lbl">⚙️ ${isEn ? 'Adjust Dimensions & Gross Mass' : 'Điều chỉnh Kích thước & Trọng lượng'}</div>
      ${renderRow('L', isEn ? 'Length L' : 'Dài (L)', L.toFixed(2), mm.L[0], mm.L[1], 0.1, 'm')}
      ${renderRow('W', isEn ? 'Width W' : 'Rộng (W)', W.toFixed(2), mm.W[0], mm.W[1], 0.1, 'm')}
      ${renderRow('H', isEn ? 'Height H' : 'Cao (H)', H.toFixed(2), mm.H[0], mm.H[1], 0.1, 'm')}
      ${renderRow('weight', isEn ? 'Gross Weight' : 'Trọng lượng', weight.toFixed(1), mm.weight[0], mm.weight[1], 0.5, 't')}
      <div class="ac3d-cog-note">ℹ️ ${esc(cogNote)}</div>
    </div>`;
  }

  const isFlatRack = spec?.category === 'flatrack';
  const isPlatform = spec?.category === 'platform';
  const isDeckOog = isFlatRack || isPlatform;
  const isOpenTop = spec?.variantType === 'tarp' || (spec?.variantType === 'roof' && variant === 'openRoof');
  const overHeight = isAcademyOpenTopOverHeight(spec, { oogEnabled, oogH });
  const minW = Number(spec.tareT || 2).toFixed(1);
  const maxW = Number(spec.maxGrossT || 45).toFixed(1);
  const varHtml = renderInlineVariantControls(spec, variant, isEn, showRoofBows, overHeight, wallBlockedMsg);

  let oogBlock = '';
  if (isDeckOog) {
    const isCollapsed = spec.variantType === 'wall' && variant === 'collapsed';
    const maxOl = (isPlatform || isCollapsed) ? 3.0 : -0.40;
    const maxOw = isPlatform ? 0.40 : 2.50;
    const minOl = -Math.max(1.0, (spec.ext.L - 0.8) * 0.5).toFixed(2);
    const box = computeDeckOogBox(spec, { oogOh, oogOwL, oogOwR, oogOlF, oogOlR });
    oogBlock = `<div class="ac3d-oog-block">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
        <span class="ac3d-sec-lbl" style="margin:0;">📦 ${isEn ? 'Deck OOG Cargo (5-Way Independent)' : 'Kiện hàng OOG (Chỉnh độc lập 5 chiều)'}</span>
        <button type="button" class="ac3d-pill ${oogEnabled ? 'is-active' : ''}" data-ac3d-oog-toggle>${oogEnabled ? (isEn ? 'Cargo: ON' : 'Có hàng: BẬT') : (isEn ? 'Empty Tare' : 'Cont rỗng')}</button>
      </div>
      ${varHtml}
      ${oogEnabled ? `<div style="margin-top:6px;">
        ${renderRow('oogOh', isEn ? 'OH (Over H)' : 'OH Cao nóc', oogOh.toFixed(2), -1.5, 3.5, 0.05, 'm')}
        ${renderRow('oogOwL', isEn ? 'OW Left (-Z)' : 'OW Trái (-Z)', oogOwL.toFixed(2), -1.0, maxOw, 0.05, 'm')}
        ${renderRow('oogOwR', isEn ? 'OW Right (+Z)' : 'OW Phải (+Z)', oogOwR.toFixed(2), -1.0, maxOw, 0.05, 'm')}
        ${renderRow('oogOlF', isEn ? 'ΔL Front (+X)' : 'ΔL Trước (+X)', Math.min(maxOl, oogOlF).toFixed(2), minOl, maxOl, 0.05, 'm')}
        ${renderRow('oogOlR', isEn ? 'ΔL Rear (-X)' : 'ΔL Sau (-X)', Math.min(maxOl, oogOlR).toFixed(2), minOl, maxOl, 0.05, 'm')}
        <div class="ac3d-cog-note" data-ac3d-oog-summary>📐 ${isEn ? 'Cargo box:' : 'Kiện quy đổi:'} <b>${box.cL.toFixed(2)}×${box.cW.toFixed(2)}×${box.cH.toFixed(2)} m</b></div>
      </div>` : ''}
    </div>`;
  } else if (isOpenTop) {
    const maxL = Math.max(2.0, spec.ext.L - 0.40).toFixed(2);
    const maxW2 = Math.max(1.0, spec.ext.W - 0.36).toFixed(2);
    oogBlock = `<div class="ac3d-oog-block">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
        <span class="ac3d-sec-lbl" style="margin:0;">📦 ${isEn ? 'Open Top / Roof Cargo (OOG)' : 'Kiện hàng Open Top (Quá khổ cao)'}</span>
        <button type="button" class="ac3d-pill ${oogEnabled ? 'is-active' : ''}" data-ac3d-oog-toggle>${oogEnabled ? (isEn ? 'Cargo: ON' : 'Có hàng: BẬT') : (isEn ? 'Empty Tare' : 'Cont rỗng')}</button>
      </div>
      ${varHtml}
      ${oogEnabled ? `<div style="margin-top:6px;">
        ${renderRow('oogH', isEn ? 'Cargo H' : 'Cao hàng', oogH.toFixed(2), 0.6, 4.5, 0.05, 'm')}
        ${renderRow('oogW', isEn ? 'Cargo W' : 'Rộng hàng', Math.min(Number(maxW2), oogW).toFixed(2), 0.6, maxW2, 0.05, 'm')}
        ${renderRow('oogL', isEn ? 'Cargo L' : 'Dài hàng', Math.min(Number(maxL), oogL).toFixed(2), 1.0, maxL, 0.1, 'm')}
      </div>` : ''}
    </div>`;
  } else if (varHtml) {
    oogBlock = `<div class="ac3d-oog-block">${varHtml}</div>`;
  }

  return `<div class="ac3d-param-box">
    <div class="ac3d-sec-lbl">⚖️ ${isEn ? 'Gross Weight & Cargo Controls' : 'Trọng lượng & Thao tác Hàng hóa / Vách / Bạt'}</div>
    ${renderRow('weight', isEn ? 'Total Mass' : 'Tổng tải', weight.toFixed(1), minW, maxW, 0.5, 't')}
    ${oogBlock}
    <div class="ac3d-cog-note">🔒 ${isEn ? 'ISO 668 shell dimensions are locked.' : 'Kích thước nguyên bản container khóa chuẩn ISO 668.'} ${esc(cogNote)}</div>
  </div>`;
}

const SIGNED_KEYS = new Set(['oogOh', 'oogOwL', 'oogOwR', 'oogOlF', 'oogOlR']);

export function bindModalParamInputs(backdrop, { onValueChange, onToggleOog }) {
  const q = (sel) => backdrop.querySelector(sel);
  const handle = (key, raw) => {
    const v = parseFloat(raw);
    if (!Number.isFinite(v)) return;
    if (!SIGNED_KEYS.has(key) && v <= 0) return;
    const rEl = q(`[data-ac3d-param="${key}"]`);
    const nEl = q(`[data-ac3d-param-num="${key}"]`);
    if (rEl && Number(rEl.value) !== v) rEl.value = String(v);
    if (nEl && Number(nEl.value) !== v) nEl.value = String(v);
    onValueChange(key, v);
  };
  backdrop.querySelectorAll('[data-ac3d-param]').forEach((el) => {
    el.addEventListener('input', () => handle(el.dataset.ac3dParam, el.value));
  });
  backdrop.querySelectorAll('[data-ac3d-param-num]').forEach((el) => {
    el.addEventListener('change', () => handle(el.dataset.ac3dParamNum, el.value));
  });
  q('[data-ac3d-oog-toggle]')?.addEventListener('click', onToggleOog);
}
