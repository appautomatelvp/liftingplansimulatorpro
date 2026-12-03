// @purpose: Giao diện trình lắp ghép kiện hàng 3D kiểu PowerPoint 3D (thêm/sửa/xóa khối con, gắn tai cẩu 2/4/6/8 điểm, xem CoG live & bấm đưa thẳng lên Xưởng 3D)
import {
  CARGO_MATERIAL_PRESETS,
  PRIMITIVE_KINDS,
  computeCustomCargoMassAndCoG,
  createDefaultCustomCargoDef,
  generateStandardLugPreset,
  validateCustomCargoDef
} from '../core/CustomCargoSchema.js';

const KIND_LABELS = {
  box: { vi: 'Hộp chữ nhật', en: 'Box' },
  cylinder: { vi: 'Ống trụ / Bồn', en: 'Cylinder / Tank' },
  ibeam: { vi: 'Dầm thép chữ I', en: 'I-Beam' },
  skid: { vi: 'Chân đế Skid', en: 'Skid Frame' },
  frustum: { vi: 'Nón cụt / Phễu', en: 'Frustum / Cone' }
};

const MAT_LABELS = {
  painted_steel: { vi: 'Thép sơn', en: 'Painted Steel' },
  stainless_steel: { vi: 'Inox / Thép bóng', en: 'Stainless Steel' },
  timber: { vi: 'Gỗ kiện', en: 'Timber' },
  concrete: { vi: 'Bê tông', en: 'Concrete' }
};

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

export function openCustomCargoComposerModal({
  initialDef = null,
  existingId = null,
  lang = 'vi',
  onApplyTo3D = null,
  onSaveToCloud = null
} = {}) {
  const isVi = lang !== 'en';
  let draft = validateCustomCargoDef(initialDef || createDefaultCustomCargoDef());
  let busy = false;
  let notice = '';

  const backdrop = document.createElement('div');
  backdrop.className = 'cc-backdrop';
  backdrop.dataset.testid = 'custom-cargo-composer';
  document.body.append(backdrop);

  const close = () => {
    window.removeEventListener('keydown', onEsc);
    backdrop.remove();
  };
  const onEsc = (e) => { if (e.key === 'Escape') close(); };
  window.addEventListener('keydown', onEsc);

  const render = () => {
    const stats = computeCustomCargoMassAndCoG(draft);
    const kindOpts = (sel) => PRIMITIVE_KINDS.map((k) => `<option value="${k}" ${k === sel ? 'selected' : ''}>${KIND_LABELS[k][isVi ? 'vi' : 'en']}</option>`).join('');
    const matOpts = (sel) => CARGO_MATERIAL_PRESETS.map((m) => `<option value="${m}" ${m === sel ? 'selected' : ''}>${MAT_LABELS[m][isVi ? 'vi' : 'en']}</option>`).join('');

    const blocksHtml = draft.blocks.map((b, i) => `
      <div class="cc-row" data-block-idx="${i}">
        <div class="cc-row-head">
          <input type="text" data-bf="label" value="${esc(b.label)}" style="max-width:170px;font-weight:700">
          <select data-bf="kind" style="max-width:130px">${kindOpts(b.kind)}</select>
          <select data-bf="material" style="max-width:125px">${matOpts(b.material)}</select>
          <input type="color" data-bf="color" value="${esc(b.color)}" style="width:36px;padding:1px;height:26px">
          ${draft.blocks.length > 1 ? `<button type="button" class="cc-btn danger" data-del-block="${i}" style="min-height:26px;padding:0 8px">✕</button>` : ''}
        </div>
        <label>L (m)<input type="number" step="0.1" min="0.15" data-bf="sx" value="${b.sx}"></label>
        <label>H (m)<input type="number" step="0.1" min="0.1" data-bf="sy" value="${b.sy}"></label>
        <label>W (m)<input type="number" step="0.1" min="0.15" data-bf="sz" value="${b.sz}"></label>
        <label>${isVi ? 'Nặng (t)' : 'Mass (t)'}<input type="number" step="0.2" min="0.05" data-bf="massT" value="${b.massT}"></label>
        <label>X (m)<input type="number" step="0.1" data-bf="x" value="${b.x}"></label>
        <label>Y (m)<input type="number" step="0.1" min="0.05" data-bf="y" value="${b.y}"></label>
        <label>Z (m)<input type="number" step="0.1" data-bf="z" value="${b.z}"></label>
        <label>${isVi ? 'Xoay °' : 'Yaw °'}<input type="number" step="5" data-bf="rotYDeg" value="${b.rotYDeg}"></label>
      </div>`).join('');

    const lugsHtml = draft.lugs.map((l, i) => `
      <div class="cc-row" data-lug-idx="${i}">
        <div class="cc-row-head">
          <strong style="color:#f5c518">${esc(l.id)}</strong>
          ${draft.lugs.length > 2 ? `<button type="button" class="cc-btn danger" data-del-lug="${i}" style="min-height:24px;padding:0 7px">✕</button>` : ''}
        </div>
        <label>X (m)<input type="number" step="0.1" data-lf="x" value="${l.x}"></label>
        <label>Y (m)<input type="number" step="0.1" min="0.05" data-lf="y" value="${l.y}"></label>
        <label>Z (m)<input type="number" step="0.1" data-lf="z" value="${l.z}"></label>
        <div></div>
      </div>`).join('');

    backdrop.innerHTML = `
      <section class="cc-dialog" role="dialog" aria-modal="true" aria-label="3D Cargo Composer">
        <header class="cc-head">
          <div>
            <h3>🧱 ${isVi ? 'Trình Lắp Ghép Kiện Hàng 3D Chủ Động (Cargo Composer)' : '3D Custom Cargo Composer'}</h3>
          </div>
          <div style="display:flex;gap:8px;align-items:center">
            <input type="text" data-cargo-name value="${esc(draft.name)}" placeholder="${isVi ? 'Tên kiện hàng 3D...' : 'Cargo name...'}" style="padding:6px 10px;border-radius:7px;background:#0e1014;color:#fff;border:1px solid rgba(255,255,255,0.2);min-width:220px">
            <button type="button" class="cc-btn" data-close>✕</button>
          </div>
        </header>
        <div class="cc-stats">
          <span>${isVi ? 'Tổng tải:' : 'Total Mass:'} <b>${stats.totalMassT} t</b></span>
          <span>${isVi ? 'Kích thước bao:' : 'Envelope:'} <b>${stats.L} × ${stats.W} × ${stats.H} m</b></span>
          <span>CoG: <b>(${stats.cogX}, ${stats.cogY}, ${stats.cogZ}) m</b></span>
          <span>${isVi ? 'Số khối:' : 'Blocks:'} <b>${draft.blocks.length}</b> · ${isVi ? 'Tai cẩu:' : 'Lugs:'} <b>${draft.lugs.length}</b></span>
        </div>
        <div class="cc-body">
          <div class="cc-sec">
            <div class="cc-sec-head">
              <h4>1. ${isVi ? 'Các khối hình 3D cấu thành' : '3D Parametric Blocks'}</h4>
            </div>
            <div class="cc-add-row">
              ${PRIMITIVE_KINDS.map((k) => `<button type="button" class="cc-btn" data-add-kind="${k}">＋ ${KIND_LABELS[k][isVi ? 'vi' : 'en']}</button>`).join('')}
            </div>
            ${blocksHtml}
          </div>
          <div class="cc-sec">
            <div class="cc-sec-head">
              <h4>2. ${isVi ? 'Tai cẩu Padeyes' : 'Lifting Padeyes'}</h4>
              <button type="button" class="cc-btn" data-add-lug>＋ ${isVi ? 'Thêm tai cẩu' : 'Add Lug'}</button>
            </div>
            <div class="cc-add-row">
              <button type="button" class="cc-btn" data-lug-preset="top4">${isVi ? '4 góc đỉnh' : 'Top 4'}</button>
              <button type="button" class="cc-btn" data-lug-preset="bottom4">${isVi ? '4 góc đáy' : 'Bottom 4'}</button>
              <button type="button" class="cc-btn" data-lug-preset="pair2">${isVi ? '2 điểm đỉnh' : '2-Point'}</button>
            </div>
            ${lugsHtml}
          </div>
        </div>
        <footer class="cc-foot">
          <small style="color:${notice.startsWith('❌') ? '#f87171' : '#9ca3af'}">${esc(notice || (isVi ? 'Thay đổi khối lượng từng khối sẽ tự động dịch Trọng tâm CoG thật.' : 'Adjusting block mass automatically recalculates physical CoG.'))}</small>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button type="button" class="cc-btn" data-apply-3d ${busy ? 'disabled' : ''}>🚀 ${isVi ? 'Đưa lên Sân khấu 3D' : 'Mount on 3D Stage'}</button>
            ${onSaveToCloud ? `<button type="button" class="cc-btn primary" data-save-cloud ${busy ? 'disabled' : ''}>💾 ${busy ? (isVi ? 'Đang lưu...' : 'Saving...') : (isVi ? 'Lưu vào Kho 3D' : 'Save to My 3D Library')}</button>` : ''}
          </div>
        </footer>
      </section>`;

    backdrop.querySelector('[data-close]')?.addEventListener('click', close);
    backdrop.querySelector('[data-cargo-name]')?.addEventListener('input', (e) => { draft.name = e.target.value; });

    backdrop.querySelectorAll('[data-add-kind]').forEach((btn) => btn.addEventListener('click', () => {
      const k = btn.dataset.addKind;
      const n = draft.blocks.length + 1;
      draft.blocks.push({ id: `b${n}`, label: `${KIND_LABELS[k].en} ${n}`, kind: k, x: 0, y: 1.4, z: 0, sx: 2.2, sy: 1.2, sz: 1.6, rotYDeg: 0, massT: 3.0, material: 'painted_steel', color: '#0284c7' });
      draft = validateCustomCargoDef(draft);
      render();
    }));

    backdrop.querySelectorAll('[data-del-block]').forEach((btn) => btn.addEventListener('click', () => {
      draft.blocks.splice(Number(btn.dataset.delBlock), 1);
      draft = validateCustomCargoDef(draft);
      render();
    }));

    backdrop.querySelectorAll('[data-block-idx]').forEach((row) => {
      const idx = Number(row.dataset.blockIdx);
      row.querySelectorAll('[data-bf]').forEach((inp) => inp.addEventListener('change', () => {
        const f = inp.dataset.bf;
        draft.blocks[idx][f] = inp.type === 'number' ? Number(inp.value) : inp.value;
        draft = validateCustomCargoDef(draft);
        render();
      }));
    });

    backdrop.querySelectorAll('[data-lug-preset]').forEach((btn) => btn.addEventListener('click', () => {
      draft.lugs = generateStandardLugPreset(computeCustomCargoMassAndCoG(draft), btn.dataset.lugPreset);
      draft = validateCustomCargoDef(draft);
      render();
    }));

    backdrop.querySelector('[data-add-lug]')?.addEventListener('click', () => {
      const n = draft.lugs.length + 1;
      draft.lugs.push({ id: `LP${n}`, x: 0, y: Math.max(0.5, stats.maxY), z: 0 });
      draft = validateCustomCargoDef(draft);
      render();
    });

    backdrop.querySelectorAll('[data-del-lug]').forEach((btn) => btn.addEventListener('click', () => {
      draft.lugs.splice(Number(btn.dataset.delLug), 1);
      draft = validateCustomCargoDef(draft);
      render();
    }));

    backdrop.querySelectorAll('[data-lug-idx]').forEach((row) => {
      const idx = Number(row.dataset.lugIdx);
      row.querySelectorAll('[data-lf]').forEach((inp) => inp.addEventListener('change', () => {
        draft.lugs[idx][inp.dataset.lf] = Number(inp.value);
        draft = validateCustomCargoDef(draft);
        render();
      }));
    });

    backdrop.querySelector('[data-apply-3d]')?.addEventListener('click', () => {
      const clean = validateCustomCargoDef(draft);
      if (typeof onApplyTo3D === 'function') onApplyTo3D(clean);
      else if (typeof window.applyCustomComposedCargoTo3D === 'function') window.applyCustomComposedCargoTo3D(clean);
      close();
    });

    backdrop.querySelector('[data-save-cloud]')?.addEventListener('click', async () => {
      if (!onSaveToCloud || busy) return;
      busy = true; notice = ''; render();
      try {
        const clean = validateCustomCargoDef(draft);
        await onSaveToCloud(clean, existingId);
        if (typeof onApplyTo3D === 'function') onApplyTo3D(clean);
        close();
      } catch (err) {
        console.error('❌ [CargoComposer - save]: Không lưu được kiện hàng 3D', err);
        busy = false;
        notice = `❌ ${err?.message || 'Save failed'}`;
        render();
      }
    });
  };

  render();
  return { close };
}
