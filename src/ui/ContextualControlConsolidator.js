// @purpose: Quy hoạch 3 vùng UI ngữ cảnh v8.5 — gom nút trùng lặp về 1 nhà duy nhất, ẩn nút sai ngữ cảnh, đồng bộ chiều cao 32/28px và gắn dấu ẩn Cinema Demo
import '../styles/ui_design_tokens_v85.css';
import { resolveIsoSpecFromState } from '../core/IsoContainerCatalog.js';

const CINEMA_HIDE_IDS = [
  'sl-smart-rigging-dock', 'bottom-dock-bar', 'dock-hud',
  'sl-trailer-corners-popover', 'sl-visual-contrast-popover',
  'sl-lab-popover', 'dock-more-popover'
];

export function initContextualControlConsolidator(
  doc = typeof document !== 'undefined' ? document : null,
  win = typeof window !== 'undefined' ? window : null
) {
  if (!doc || !win) return null;
  const getState = () => win.__LIFTING_RUNTIME__?.api?.getState?.() || win.__LIFTING_RUNTIME__?.state || null;
  const isEn = () => getState()?.lang === 'en';

  // 1. Gắn cờ data-sl-cinema-hide="1" cho tất cả nhóm điều khiển để v8.6 Cinema Demo ẩn sạch
  const markCinemaHide = () => { CINEMA_HIDE_IDS.forEach((id) => doc.getElementById(id)?.setAttribute('data-sl-cinema-hide', '1')); };
  // 2. Quy hoạch #top-bar: 1 hàng gọn, xóa nút trùng, gom Sandbox + Failure Lab vào 1 popover duy nhất
  const consolidateTopBar = () => {
    const startDemo = doc.getElementById('btn-start-demo');
    if (startDemo) startDemo.setAttribute('data-dock-demo', '1');
    ['menu-gfx', 'btn-open-plan-wizard-header', 'btn-top-trailer-locks', 'btn-top-random-sandbox']
      .forEach((id) => doc.getElementById(id)?.classList.add('sl-v85-hidden'));
    const dispPop = doc.getElementById('display-options-popover');
    if (dispPop && !doc.getElementById('sl-disp-appearance-row')) {
      const row = doc.createElement('div');
      row.id = 'sl-disp-appearance-row';
      row.style.cssText = 'display:flex;gap:6px;margin-top:8px;padding-top:8px;border-top:1px solid rgba(148,163,184,0.28);';
      row.innerHTML = `<button id="btn-disp-open-contrast" type="button" class="pendant-btn" style="flex:1;height:28px;font-size:11px;font-weight:700;">🎨 Màu 4 Nhóm</button><button id="btn-disp-open-gfx" type="button" class="pendant-btn" style="flex:1;height:28px;font-size:11px;font-weight:700;">🌤️ Giờ VN & Đồ Họa</button>`;
      dispPop.appendChild(row);
      row.querySelector('#btn-disp-open-contrast')?.addEventListener('click', (e) => { e.stopPropagation(); win.UI?.layout?.closeAllMenus?.(); win.__SAFELIFT_CONTRAST_UI__?.toggle?.(); });
      row.querySelector('#btn-disp-open-gfx')?.addEventListener('click', (e) => {
        e.stopPropagation();
        win.UI?.layout?.closeAllMenus?.();
        const gfxPop = doc.getElementById('gfx-menu-popover'), dispBtn = doc.getElementById('btn-display-options');
        if (gfxPop && dispBtn) {
          const r = dispBtn.getBoundingClientRect();
          gfxPop.classList.remove('hidden'); gfxPop.classList.add('open');
          gfxPop.style.cssText = `position:fixed;top:${r.bottom + 6}px;left:${Math.max(12, Math.min(r.left, win.innerWidth - 320))}px;z-index:var(--z-popover);`;
        }
      });
    }

    // Tạo nút gom duy nhất 🧪 Thử Nghiệm & Sự Cố trên #top-bar
    const menuDocs = doc.getElementById('menu-docs');
    if (menuDocs?.parentElement && !doc.getElementById('btn-top-lab-menu')) {
      const labBtn = doc.createElement('button');
      labBtn.id = 'btn-top-lab-menu';
      labBtn.type = 'button';
      labBtn.className = 'pendant-btn shadow';
      labBtn.setAttribute('aria-haspopup', 'true');
      labBtn.setAttribute('aria-expanded', 'false');
      labBtn.innerHTML = '<span>🧪</span><span data-lab-label>Thử Nghiệm</span>';
      menuDocs.parentElement.insertBefore(labBtn, menuDocs);

      const labPop = doc.createElement('div');
      labPop.id = 'sl-lab-popover';
      labPop.setAttribute('data-sl-cinema-hide', '1');
      labPop.setAttribute('role', 'region');
      labPop.innerHTML = `
        <div class="sl-lab-hdr" data-lab-hdr>Thử Nghiệm & Sự Cố Vật Lý</div>
        <button type="button" class="sl-lab-btn" data-lab-act="sandbox">🎲 Kịch Bản Ngẫu Nhiên (Sandbox)</button>
        <button type="button" class="sl-lab-btn" data-lab-act="cut">✂ Kéo Cắt Cáp (Chạm Dây)</button>
        <button type="button" class="sl-lab-btn" data-lab-act="snap_one_leg">⚡ Đứt 1 Cáp Khi Treo Tải</button>
        <button type="button" class="sl-lab-btn" data-lab-act="free_fall_drop">💥 Rơi Tự Do Mất Phanh Tời</button>
        <button type="button" class="sl-lab-btn" data-lab-act="jammed_corner_rr">🔒 Kẹt 1 Góc Gù Moóc (RR)</button>`;
      doc.body.appendChild(labPop);

      const closeLab = () => {
        labPop.classList.remove('is-open');
        labBtn.setAttribute('aria-expanded', 'false');
      };
      labBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        const willOpen = !labPop.classList.contains('is-open');
        win.UI?.layout?.closeAllMenus?.();
        if (!willOpen) { closeLab(); return; }
      const r = labBtn.getBoundingClientRect();
      labPop.style.cssText = `top:${r.bottom + 6}px;left:${Math.max(12, Math.min(r.left, win.innerWidth - 280))}px;`;
      labPop.classList.add('is-open');
      labBtn.setAttribute('aria-expanded', 'true');
      });
      labPop.addEventListener('click', (e) => {
        e.stopPropagation();
        const act = e.target.closest('[data-lab-act]')?.getAttribute('data-lab-act');
        if (!act) return;
        closeLab();
        win.__SAFELIFT_IDLE_GOVERNOR__?.wake?.();
        if (act === 'sandbox') {
          const nextSeed = (Math.floor(Date.now()) % 99999) + 1;
          const sc = win.__SAFELIFT_RANDOM_SANDBOX__?.applyScenarioToSim?.(nextSeed);
          if (!sc) doc.getElementById('btn-top-random-sandbox')?.click();
          const stEl = doc.getElementById('sim-status-text');
          if (stEl && sc) stEl.textContent = isEn() ? (sc.summaryEn || `🎲 Random 6-DOF #${sc.seed}`) : (sc.summaryVi || `🎲 Kịch bản 6-DOF #${sc.seed}`);
        } else if (act === 'cut') {
          const cutBtn = doc.getElementById('btn-cut-tool');
          if (cutBtn) cutBtn.click();
          else if (win.__LIFTING_RUNTIME__?.api?.setCutToolActive) win.__LIFTING_RUNTIME__.api.setCutToolActive(true);
        } else {
          win.__SAFELIFT_FAILURE_LAB__?.runScenario?.(act);
        }
        win.sceneRenderer?.requestWakeRender?.(4);
      });
      doc.addEventListener('click', (e) => { if (!labPop.contains(e.target) && e.target !== labBtn) closeLab(); });
      doc.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeLab(); });
    }
  };

  const consolidateBottomDock = () => {
    const dock = doc.getElementById('footer-left-crane');
    const morePop = doc.getElementById('dock-more-popover');
    if (!dock || !morePop || dock.dataset.v85Consolidated === '1') return;
    dock.dataset.v85Consolidated = '1';
    doc.getElementById('num-hook-y')?.parentElement?.classList.add('sl-hook-readout-wrap');
    const sec = doc.createElement('div');
    sec.className = 'dock-more-section';
    sec.innerHTML = '<div class="dock-more-title">Tời, Cần & Sự Cố</div><div class="dock-more-row" id="sl-more-extra-row1"></div><div class="dock-more-row" id="sl-more-extra-row2" style="margin-top:4px;"></div>';
    morePop.insertBefore(sec, morePop.firstChild);
    const r1 = sec.querySelector('#sl-more-extra-row1'), r2 = sec.querySelector('#sl-more-extra-row2');
    ['btn-test-lift', 'btn-hoist-sub1', 'btn-hoist-add1', 'btn-cut-tool'].forEach((id) => { const el = doc.getElementById(id); if (el) r1.appendChild(el); });
    ['rng-hoist-speed', 'val-hoist-speed', 'btn-slew-left', 'val-slew', 'btn-slew-right'].forEach((id) => { const el = doc.getElementById(id); if (el) r2.appendChild(el); });
    const craneRow = dock.querySelector('[data-testid="dock-crane"]');
    const simWrap = dock.querySelector('[data-testid="dock-sim"]')?.parentElement;
    const moreBtn = doc.getElementById('btn-dock-more');
    if (craneRow && simWrap) dock.insertBefore(craneRow, simWrap);
    if (moreBtn) dock.appendChild(moreBtn);
    dock.querySelector('[data-testid="dock-cut"]')?.classList.add('sl-v85-hidden');
    dock.querySelectorAll(':scope > div > span, [data-testid="dock-sim"] > span, [data-testid="dock-crane"] > span')
      .forEach((sp) => { if (!sp.closest('.sl-hook-readout-wrap') && !sp.closest('button')) sp.classList.add('sl-v85-hidden'); });
    dock.querySelectorAll('.w-px.bg-slate-700').forEach((d) => d.classList.add('sl-v85-hidden'));
  };

  // 4. Quy hoạch hàng ngữ cảnh #sl-smart-rigging-dock: xóa 5 nút trùng, thêm nút Gập vách/Bạt nóc, tự ẩn khi rỗng
  const ensureIsoVariantBtn = (smartDock) => {
    let btn = smartDock.querySelector('[data-dock-iso-variant]');
    if (!btn) {
      btn = doc.createElement('button');
      btn.type = 'button';
      btn.className = 'sl-dock-btn sl-dock-btn--sky';
      btn.setAttribute('data-dock-iso-variant', '1');
      btn.style.display = 'none';
      smartDock.appendChild(btn);
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const st = getState();
        const spec = st ? resolveIsoSpecFromState(st) : null;
        if (!spec || !win.__ISO_SELECTOR_API__?.applyIsoSelection) return;
        let next = null;
        if (spec.variantType === 'wall') next = st.isoVariant === 'collapsed' ? 'erected' : 'collapsed';
        else if (spec.variantType === 'tarp') next = st.isoVariant === 'noTarp' ? 'withTarp' : 'noTarp';
        else if (spec.variantType === 'roof') next = st.isoVariant === 'openRoof' ? 'closedRoof' : 'openRoof';
        if (next) win.__ISO_SELECTOR_API__.applyIsoSelection(spec.isoCode, { variant: next });
        setTimeout(sync, 40);
      });
    }
    return btn;
  };

  const sync = () => {
    markCinemaHide();
    ['btn-top-trailer-locks', 'btn-top-random-sandbox'].forEach((id) => doc.getElementById(id)?.classList.add('sl-v85-hidden'));
    const st = getState();
    const en = isEn();

    const labLbl = doc.querySelector('#btn-top-lab-menu [data-lab-label]');
    if (labLbl) labLbl.textContent = en ? 'Lab & Faults' : 'Thử Nghiệm';
    const labHdr = doc.querySelector('#sl-lab-popover [data-lab-hdr]');
    if (labHdr) labHdr.textContent = en ? 'Physics Lab & Fault Scenarios' : 'Thử Nghiệm & Sự Cố Vật Lý';
    const labMap = {
      sandbox: en ? '🎲 Random 6-DOF Scenario (Sandbox)' : '🎲 Kịch Bản Ngẫu Nhiên (Sandbox)',
      cut: en ? '✂ Cable Cutter (Click Sling)' : '✂ Kéo Cắt Cáp (Chạm Dây)',
      snap_one_leg: en ? '⚡ Snap 1 Sling Under Load' : '⚡ Đứt 1 Cáp Khi Treo Tải',
      free_fall_drop: en ? '💥 Winch Brake Fail Free-Fall' : '💥 Rơi Tự Do Mất Phanh Tời',
      jammed_corner_rr: en ? '🔒 Jammed Trailer Lock (RR)' : '🔒 Kẹt 1 Góc Gù Moóc (RR)'
    };
    doc.querySelectorAll('#sl-lab-popover [data-lab-act]').forEach((b) => { const t = labMap[b.getAttribute('data-lab-act')]; if (t) b.textContent = t; });
    const moreTitle = doc.querySelector('#dock-more-popover .dock-more-title');
    if (moreTitle) moreTitle.textContent = en ? 'Hoist, Slew & Faults' : 'Tời, Cần & Sự Cố';
    const cBtn = doc.getElementById('btn-disp-open-contrast');
    if (cBtn) cBtn.textContent = en ? '🎨 4-Group Colors' : '🎨 Màu 4 Nhóm';
    const gBtn = doc.getElementById('btn-disp-open-gfx');
    if (gBtn) gBtn.textContent = en ? '🌤️ VN Time & Gfx' : '🌤️ Giờ VN & Đồ Họa';

    const smartDock = doc.getElementById('sl-smart-rigging-dock');
    if (smartDock) {
      // Ẩn vĩnh viễn 5 nút trùng lặp khỏi floating dock (và gỡ data-dock-demo bản sao)
      ['[data-dock-collapse]', '[data-dock-hoist="up"]', '[data-dock-hoist="down"]', '[data-dock-contrast]', '[data-dock-demo]']
        .forEach((sel) => {
          smartDock.querySelectorAll(sel).forEach((el) => {
            if (sel === '[data-dock-demo]') el.removeAttribute('data-dock-demo');
            el.classList.add('sl-v85-hidden');
          });
        });
      smartDock.querySelectorAll('.sl-dock-sep').forEach((s) => s.classList.add('sl-v85-hidden'));

      const isSts = st?.beamType === 'container_spreader';
      const hasTrailer = Boolean(st?.transportMode && st.transportMode !== 'none');
      const spec = st ? resolveIsoSpecFromState(st) : null;
      const isoBtn = ensureIsoVariantBtn(smartDock);
      let hasIsoSpecial = false;

      if (spec?.variantType === 'wall') {
        hasIsoSpecial = true;
        const col = st.isoVariant === 'collapsed';
        isoBtn.textContent = col ? (en ? '📐 Erect Walls' : '📐 Dựng Vách') : (en ? '📐 Fold Walls' : '📐 Gập Vách');
        isoBtn.style.display = 'inline-flex';
      } else if (spec?.variantType === 'tarp') {
        hasIsoSpecial = true;
        const noTarp = st.isoVariant === 'noTarp' || st.oogTarp === false;
        isoBtn.textContent = noTarp ? (en ? '⛺ Fit Tarp' : '⛺ Phủ Bạt') : (en ? '⛺ Remove Tarp' : '⛺ Mở Bạt');
        isoBtn.style.display = 'inline-flex';
      } else if (spec?.variantType === 'roof') {
        hasIsoSpecial = true;
        const openR = st.isoVariant === 'openRoof';
        isoBtn.textContent = openR ? (en ? '🏗 Close Roof' : '🏗 Đóng Nóc') : (en ? '🏗 Open Roof' : '🏗 Mở Nóc');
        isoBtn.style.display = 'inline-flex';
      } else {
        isoBtn.style.display = 'none';
      }

      const showSmart = isSts || hasTrailer || hasIsoSpecial;
      smartDock.classList.toggle('sl-v85-hidden', !showSmart);
      win.__SAFELIFT_SMART_DOCK__?.positionDockAboveBottomBar?.();
    }
  };

  consolidateTopBar();
  consolidateBottomDock();
  sync();

  win.addEventListener('safelift:language-changed', sync);
  const timer = setInterval(sync, 300);

  const api = { sync, destroy: () => { clearInterval(timer); win.removeEventListener('safelift:language-changed', sync); } };
  win.__SAFELIFT_UI_CONSOLIDATOR__ = api;
  return api;
}
