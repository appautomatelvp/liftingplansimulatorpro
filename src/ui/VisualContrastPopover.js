// @purpose: Popover chọn màu tương phản nhanh cho 4 nhóm vật thể 3D (Container, Ngáng/Dầm, Đầu kéo/Moóc, Cáp/Ma ní) + Subtle Edges & Studio Neutral
import {
  CONTRAST_COLOR_GROUPS,
  createFleetContrastThemeController
} from '../graphics/FleetContrastThemeController.js';

const GROUP_META = [
  { id: 'container', vi: '1. Container ISO (WCAG 2.1)', en: '1. ISO Container (WCAG 2.1)' },
  { id: 'spreader', vi: '2. Ngáng Spreader / Dầm Nâng', en: '2. STS Spreader / Lifting Beam' },
  { id: 'vehicle', vi: '3. Xe Đầu Kéo / Rơ-Moóc', en: '3. Tractor / Trailer Fleet' },
  { id: 'rigging', vi: '4. Cáp / Ma Ní / Phụ Kiện', en: '4. Slings / Shackles / Hardware' }
];

function ensurePopoverStyles(doc) {
  if (doc.getElementById('sl-contrast-popover-style')) return;
  const st = doc.createElement('style');
  st.id = 'sl-contrast-popover-style';
  st.textContent = `
    #sl-visual-contrast-popover {
      position: fixed; left: 50%; bottom: 108px; transform: translateX(-50%);
      width: min(344px, calc(100vw - 24px)); z-index: 52; display: none;
      background: rgba(15, 23, 42, 0.96); border: 1px solid rgba(245, 158, 11, 0.45);
      border-radius: 13px; padding: 11px 12px; color: #e2e8f0;
      box-shadow: 0 14px 36px rgba(2, 6, 23, 0.65); backdrop-filter: blur(12px);
    }
    #sl-visual-contrast-popover.is-open { display: block; }
    .sl-cp-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px; }
    .sl-cp-head b { font-size: 11.5px; color: #fde047; letter-spacing: 0.03em; text-transform: uppercase; }
    .sl-cp-close { background: transparent; border: 1px solid #334155; color: #cbd5e1; border-radius: 6px; padding: 2px 7px; font-size: 11px; cursor: pointer; }
    .sl-cp-grp { margin-bottom: 8px; }
    .sl-cp-lbl { display: block; font-size: 10.5px; font-weight: 700; color: #cbd5e1; margin-bottom: 4px; }
    .sl-cp-row { display: flex; flex-wrap: wrap; gap: 6px; }
    .sl-cp-dot { width: 22px; height: 22px; border-radius: 50%; border: 2px solid rgba(255,255,255,0.28); cursor: pointer; padding: 0; transition: transform 0.12s; }
    .sl-cp-dot:hover { transform: scale(1.12); border-color: #fde047; }
    .sl-cp-dot.is-active { border-color: #fde047; box-shadow: 0 0 0 2px rgba(245,158,11,0.45); }
    .sl-cp-foot { display: grid; grid-template-columns: 1fr 1fr; gap: 5px; margin-top: 8px; padding-top: 8px; border-top: 1px solid rgba(148,163,184,0.2); }
    .sl-cp-btn { height: 30px; padding: 0 8px; border-radius: 7px; border: 1px solid #334155; background: #0f172a; color: #e2e8f0; font-size: 10.5px; font-weight: 700; cursor: pointer; }
    .sl-cp-btn.is-on { background: rgba(245, 158, 11, 0.24); border-color: #f59e0b; color: #fde047; }
  `;
  doc.head.appendChild(st);
}

export function initVisualContrastPopover(doc = typeof document !== 'undefined' ? document : null, win = typeof window !== 'undefined' ? window : null) {
  if (!doc || !doc.body) return null;
  ensurePopoverStyles(doc);
  const controller = createFleetContrastThemeController(win);

  let pop = doc.getElementById('sl-visual-contrast-popover');
  if (!pop) {
    pop = doc.createElement('section');
    pop.id = 'sl-visual-contrast-popover';
    pop.setAttribute('aria-label', '3D Visual Contrast Palette');
    doc.body.appendChild(pop);
  }

  const isEn = () => win?.__LIFTING_RUNTIME__?.state?.lang === 'en';

  const render = () => {
    const en = isEn();
    const cur = controller.getTheme();
    const groupsHtml = GROUP_META.map((g) => {
      const swatches = CONTRAST_COLOR_GROUPS[g.id].map((sw) => {
        const active = cur[g.id]?.toLowerCase() === sw.hex.toLowerCase();
        return `<button type="button" class="sl-cp-dot ${active ? 'is-active' : ''}" data-cp-group="${g.id}" data-cp-hex="${sw.hex}" title="${en ? sw.en : sw.vi}" style="background:${sw.hex};"></button>`;
      }).join('');
      return `<div class="sl-cp-grp"><span class="sl-cp-lbl">${en ? g.en : g.vi}</span><div class="sl-cp-row">${swatches}</div></div>`;
    }).join('');

    const livePreset = win?.envManager?.currentPresetId || doc.getElementById('sel-gfx-preset')?.value || 'industrial_daylight';
    const vnActive = cur.studioMode === 'industrial_daylight' || (cur.studioMode === 'default' && livePreset === 'industrial_daylight');
    pop.innerHTML = `
      <div class="sl-cp-head">
        <b>🎨 ${en ? '4-Group 3D Contrast & Studio' : 'Tương Phản 3D · 4 Nhóm & Giờ VN'}</b>
        <button type="button" class="sl-cp-close" data-cp-close>✕</button>
      </div>
      ${groupsHtml}
      <div class="sl-cp-foot">
        <button type="button" class="sl-cp-btn ${cur.autoContrast !== false ? 'is-on' : ''}" data-cp-auto style="grid-column:1/-1;">${en ? '⚡ Auto Contrast Container (ON/OFF)' : '⚡ Tự Động Tương Phản Màu Container (Auto)'}</button>
        <button type="button" class="sl-cp-btn ${vnActive ? 'is-on' : ''}" data-cp-studio="industrial_daylight" style="grid-column:1/-1;">${en ? '🌤️ Vietnam Real-Time Sky & Auto Color' : '🌤️ Màu & Ánh Sáng Giờ Việt Nam (Thực tế)'}</button>
        <button type="button" class="sl-cp-btn ${cur.subtleEdges ? 'is-on' : ''}" data-cp-edges>${en ? '✨ Subtle Edges 28°' : '✨ Viền Mảnh 28°'}</button>
        <button type="button" class="sl-cp-btn ${cur.studioMode === 'neutral_studio' ? 'is-on' : ''}" data-cp-studio="neutral_studio">${en ? '☀️ Studio Neutral' : '☀️ Studio Trung Tính'}</button>
        <button type="button" class="sl-cp-btn ${cur.studioMode === 'neutral_studio_dark' ? 'is-on' : ''}" data-cp-studio="neutral_studio_dark">${en ? '🌙 Studio Dark' : '🌙 Studio Tối'}</button>
        <button type="button" class="sl-cp-btn" data-cp-reset>${en ? '↺ Reset Defaults' : '↺ Mặc Định'}</button>
      </div>`;
  };

  const setOpen = (open) => {
    if (open) doc.querySelector('#sl-trailer-corners-popover [data-qb-close]')?.click();
    pop.classList.toggle('is-open', open);
    doc.querySelector('[data-dock-contrast]')?.classList.toggle('is-contrast-open', open);
    if (open) render();
  };

  pop.addEventListener('click', (e) => {
    if (e.target.closest('[data-cp-close]')) { setOpen(false); return; }
    const dot = e.target.closest('[data-cp-group]');
    if (dot) {
      controller.setGroupColor(dot.getAttribute('data-cp-group'), dot.getAttribute('data-cp-hex'));
      render();
      return;
    }
    if (e.target.closest('[data-cp-auto]')) {
      controller.setAutoContrast(controller.getTheme().autoContrast === false);
      render();
      return;
    }
    if (e.target.closest('[data-cp-edges]')) {
      controller.setSubtleEdges(!controller.getTheme().subtleEdges);
      render();
      return;
    }
    const stBtn = e.target.closest('[data-cp-studio]');
    if (stBtn) {
      const mode = stBtn.getAttribute('data-cp-studio');
      controller.setStudioMode(mode);
      const sel = doc.getElementById('sel-gfx-preset');
      if (sel && Array.from(sel.options).some((o) => o.value === mode)) sel.value = mode;
      render();
      return;
    }
    if (e.target.closest('[data-cp-reset]')) {
      controller.resetDefaults();
      render();
    }
  });

  win?.addEventListener?.('safelift:language-changed', () => { if (pop.classList.contains('is-open')) render(); });
  render();

  const api = {
    popover: pop,
    controller,
    open: () => setOpen(true),
    close: () => setOpen(false),
    toggle: () => setOpen(!pop.classList.contains('is-open')),
    getTheme: () => controller.getTheme(),
    setGroupColor: (g, h) => { const r = controller.setGroupColor(g, h); render(); return r; },
    setSubtleEdges: (on) => { const r = controller.setSubtleEdges(on); render(); return r; },
    destroy: () => pop.remove()
  };
  if (win) win.__SAFELIFT_CONTRAST_UI__ = api;
  return api;
}
