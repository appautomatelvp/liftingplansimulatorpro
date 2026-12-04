// @purpose: Dựng và gắn sự kiện bộ chỉnh thông số L×W×H/Trọng lượng/Kiện OOG Flat Rack (0 chỉnh CoG) trong Modal 3D Cẩm nang
function esc(str) {
  return String(str ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

export function defaultWeightForIso(spec) {
  return Math.min(spec.maxGrossT, Math.max(spec.tareT + 2, spec.ext.L > 9 ? 26 : 20));
}

export function renderParamControlsHtml({ mode, spec, projectProfile, weight, L, W, H, oogEnabled, oogL, oogW, oogH, isEn }) {
  const cogNote = isEn
    ? 'CoG offset is configured inside the 3D Lift Simulator.'
    : 'Trọng tâm (CoG) chỉ điều chỉnh khi vào Xưởng Mô Phỏng Nâng Hạ 3D.';

  if (mode === 'project' && projectProfile) {
    const mm = projectProfile.minMax;
    const row = (k, lbl, val, min, max, step, unit) => `
      <label class="ac3d-param-row">
        <span>${lbl}</span>
        <input type="range" data-ac3d-param="${k}" min="${min}" max="${max}" step="${step}" value="${val}">
        <input type="number" data-ac3d-param-num="${k}" min="${min}" max="${max}" step="${step}" value="${val}">
        <small>${unit}</small>
      </label>`;
    return `
      <div class="ac3d-param-box">
        <div class="ac3d-sec-lbl">⚙️ ${isEn ? 'Adjust Dimensions & Gross Mass' : 'Điều chỉnh Kích thước & Trọng lượng'}</div>
        ${row('L', isEn ? 'Length L' : 'Dài (L)', L.toFixed(2), mm.L[0], mm.L[1], 0.1, 'm')}
        ${row('W', isEn ? 'Width W' : 'Rộng (W)', W.toFixed(2), mm.W[0], mm.W[1], 0.1, 'm')}
        ${row('H', isEn ? 'Height H' : 'Cao (H)', H.toFixed(2), mm.H[0], mm.H[1], 0.1, 'm')}
        ${row('weight', isEn ? 'Gross Weight' : 'Trọng lượng', weight.toFixed(1), mm.weight[0], mm.weight[1], 0.5, 't')}
        <div class="ac3d-cog-note">ℹ️ ${esc(cogNote)}</div>
      </div>`;
  }

  const isDeckOog = spec && (spec.category === 'flatrack' || spec.category === 'platform');
  const minW = Number(spec.tareT || 2).toFixed(1);
  const maxW = Number(spec.maxGrossT || 45).toFixed(1);
  const oogBlock = isDeckOog ? `
    <div class="ac3d-oog-block">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
        <span class="ac3d-sec-lbl" style="margin:0;">📦 ${isEn ? 'Deck OOG Cargo (Editable L×W×H)' : 'Kiện hàng trên sàn Flat Rack / Platform'}</span>
        <button type="button" class="ac3d-pill ${oogEnabled ? 'is-active' : ''}" data-ac3d-oog-toggle>${oogEnabled ? (isEn ? 'Cargo: ON' : 'Có hàng: BẬT') : (isEn ? 'Empty Tare' : 'Cont rỗng')}</button>
      </div>
      ${oogEnabled ? `
        <label class="ac3d-param-row"><span>${isEn ? 'Cargo L' : 'Dài kiện'}</span><input type="range" data-ac3d-param="oogL" min="1.2" max="${(spec.ext.L + (spec.category === 'platform' ? 3 : -0.8)).toFixed(2)}" step="0.1" value="${oogL.toFixed(2)}"><input type="number" data-ac3d-param-num="oogL" min="1.2" max="16" step="0.1" value="${oogL.toFixed(2)}"><small>m</small></label>
        <label class="ac3d-param-row"><span>${isEn ? 'Cargo W' : 'Rộng kiện'}</span><input type="range" data-ac3d-param="oogW" min="0.8" max="5.0" step="0.1" value="${oogW.toFixed(2)}"><input type="number" data-ac3d-param-num="oogW" min="0.8" max="5.0" step="0.1" value="${oogW.toFixed(2)}"><small>m</small></label>
        <label class="ac3d-param-row"><span>${isEn ? 'Cargo H' : 'Cao kiện'}</span><input type="range" data-ac3d-param="oogH" min="0.6" max="4.5" step="0.1" value="${oogH.toFixed(2)}"><input type="number" data-ac3d-param-num="oogH" min="0.6" max="4.5" step="0.1" value="${oogH.toFixed(2)}"><small>m</small></label>
      ` : ''}
    </div>` : '';

  return `
    <div class="ac3d-param-box">
      <div class="ac3d-sec-lbl">⚖️ ${isEn ? 'Gross Weight (ISO Shell Locked)' : 'Điều chỉnh Trọng lượng (Kích thước khóa chuẩn ISO)'}</div>
      <label class="ac3d-param-row">
        <span>${isEn ? 'Total Mass' : 'Tổng tải'}</span>
        <input type="range" data-ac3d-param="weight" min="${minW}" max="${maxW}" step="0.5" value="${weight.toFixed(1)}">
        <input type="number" data-ac3d-param-num="weight" min="${minW}" max="${maxW}" step="0.5" value="${weight.toFixed(1)}">
        <small>t</small>
      </label>
      ${oogBlock}
      <div class="ac3d-cog-note">🔒 ${isEn ? 'ISO 668 shell dimensions cannot be altered.' : 'Kích thước nguyên bản container khóa chuẩn ISO 668.'} ${esc(cogNote)}</div>
    </div>`;
}

export function bindModalParamInputs(backdrop, { onValueChange, onToggleOog }) {
  const q = (sel) => backdrop.querySelector(sel);
  const handle = (key, raw) => {
    const v = parseFloat(raw);
    if (!Number.isFinite(v) || v <= 0) return;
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
