// @purpose: Điều khiển Floating Dock Workspace 16:9 & 3 nút Smart Toggle (Flipper, Twistlock 1 nút 2 trạng thái, Cycle Khổ Ngáng 20→30→40→45→2×20ft)
import '../styles/workspace_16x9_dock.css';
import { normalizeStsFleet } from '../core/sts/StsSuiteSpecs.js';
import { resolveCanonicalStsTwinState } from '../core/sts/StsTwinCargoSyncHelper.js';

export const STS_SIZE_CYCLE_ORDER = Object.freeze(['20ft', '30ft', '40ft', '45ft', '2x20ft_sep']);

export function getNextStsSizeMode(currentMode = '40ft') {
  const norm = currentMode === '2x20ft_cell' ? '2x20ft_sep' : String(currentMode || '40ft');
  const idx = STS_SIZE_CYCLE_ORDER.indexOf(norm);
  return STS_SIZE_CYCLE_ORDER[(idx + 1) % STS_SIZE_CYCLE_ORDER.length];
}

export function formatSmartToggleDescriptor(kind, value, isEn = false) {
  if (kind === 'flippers') {
    const deployed = Boolean(value);
    return {
      state: deployed ? 'deployed' : 'stowed',
      colorHex: deployed ? '#F59E0B' : '#3B82F6',
      icon: deployed ? '▼' : '▲',
      label: deployed
        ? (isEn ? '▼ Flippers: OPEN 0°' : '▼ Flipper: ĐANG MỞ 0°')
        : (isEn ? '▲ Flippers: STOWED 180°' : '▲ Flipper: THU GỌN 180°')
    };
  }
  if (kind === 'twistlock') {
    const locked = Boolean(value);
    return {
      state: locked ? 'locked' : 'unlocked',
      colorHex: locked ? '#DC2626' : '#16A34A',
      icon: locked ? '🔒' : '🔓',
      label: locked
        ? (isEn ? '🔒 STS Lock: LOCKED 90°' : '🔒 Gù STS: KHÓA 90°')
        : (isEn ? '🔓 STS Lock: UNLOCKED 0°' : '🔓 Gù STS: MỞ 0°')
    };
  }
  const cur = String(value || '40ft');
  const next = getNextStsSizeMode(cur);
  const pretty = (m) => (m.startsWith('2x20') ? '2×20ft' : m);
  return {
    state: cur,
    next,
    colorHex: '#F59E0B',
    icon: '⇄',
    label: `⇄ ${pretty(cur)} → ${pretty(next)}`
  };
}

export function initSmartRiggingDockController(doc = typeof document !== 'undefined' ? document : null, win = typeof window !== 'undefined' ? window : null) {
  if (!doc || !doc.body) return null;
  let dock = doc.getElementById('sl-smart-rigging-dock');
  if (!dock) {
    dock = doc.createElement('div');
    dock.id = 'sl-smart-rigging-dock';
    dock.setAttribute('role', 'toolbar');
    dock.setAttribute('aria-label', 'Smart Rigging Controls');
    dock.innerHTML = `
      <button type="button" class="sl-dock-btn" data-dock-collapse title="Thu gọn / Mở bảng thông số">◫</button>
      <span class="sl-dock-sep"></span>
      <button type="button" class="sl-dock-btn" data-dock-hoist="up">⬆ +1m</button>
      <button type="button" class="sl-dock-btn" data-dock-hoist="down">⬇ Hạ</button>
      <span class="sl-dock-sep"></span>
      <button type="button" class="sl-dock-btn" data-smart-toggle="flippers" data-state="stowed"></button>
      <button type="button" class="sl-dock-btn" data-smart-toggle="twistlock" data-state="locked"></button>
      <button type="button" class="sl-dock-btn" data-smart-cycle="sts-size"></button>
      <button type="button" class="sl-dock-btn" data-smart-cycle="ramshorn-swivel"></button>
      <button type="button" class="sl-dock-btn" data-smart-cycle="qc-subrig"></button>
      <span class="sl-dock-sep"></span>
      <button type="button" class="sl-dock-btn" data-dock-contrast>🎨 Màu 4 Nhóm</button>
      <button type="button" class="sl-dock-btn" data-dock-demo>▶ Demo</button>
    `;
    doc.body.appendChild(dock);
  }

  const getState = () => win?.__LIFTING_RUNTIME__?.state || null;

  const isLockActive = (st) => {
    if (st?.beamType === 'container_spreader') return st.stsTwistlocksLocked !== false;
    const il = win?.__SAFELIFT_TWISTLOCK_INTERLOCK__?.getState?.();
    if (il?.rigs?.A) return il.rigs.A.status !== 'UNLOCKED';
    return st?.stsTwistlocksLocked !== false;
  };

  const positionDockAboveBottomBar = () => {
    const vh = win?.innerHeight || doc.documentElement?.clientHeight || 1080;
    const baseBar = doc.getElementById('bottom-dock-bar');
    let nextBottomPx = 14;
    if (baseBar) {
      const r = baseBar.getBoundingClientRect();
      if (r.height > 4 && r.width > 4) {
        const occupiedFromBottom = Math.max(0, vh - r.top);
        nextBottomPx = Math.ceil(occupiedFromBottom + 8);
      }
    }
    dock.style.bottom = `${nextBottomPx}px`;
    const dRect = dock.getBoundingClientRect();
    const aboveDockPx = dRect.height > 4 ? Math.ceil(nextBottomPx + dRect.height + 8) : nextBottomPx;
    const pop = doc.getElementById('sl-visual-contrast-popover');
    if (pop) pop.style.bottom = `${aboveDockPx}px`;
    const morePop = doc.getElementById('dock-more-popover');
    if (morePop) morePop.style.bottom = `${aboveDockPx}px`;
  };

  const syncDock = () => {
    positionDockAboveBottomBar();
    const st = getState();
    const isEn = st?.lang === 'en';
    const isSts = st?.beamType === 'container_spreader';
    const hasTransport = Boolean(st?.transportMode && st.transportMode !== 'none');

    const colBtn = dock.querySelector('[data-dock-collapse]');
    if (colBtn) {
      const open = Boolean(doc.body.classList.contains('drawer-open'));
      colBtn.textContent = open ? (isEn ? '◫ Hide Panel' : '◫ Ẩn Bảng') : (isEn ? '◫ Panel' : '◫ Bảng');
      colBtn.title = isEn ? 'Collapse / Expand parameter panel' : 'Thu gọn / Mở bảng thông số';
    }
    const downBtn = dock.querySelector('[data-dock-hoist="down"]');
    if (downBtn) downBtn.textContent = isEn ? '⬇ Lower' : '⬇ Hạ';

    const isFixedQc = isSts && (st?.stsFleetFamily === 'hook_beam' || st?.stsFleetFamily === 'headblock');
    const flipBtn = dock.querySelector('[data-smart-toggle="flippers"]');
    if (flipBtn) {
      const d = formatSmartToggleDescriptor('flippers', st?.stsFlippersDown === true, isEn);
      flipBtn.dataset.state = d.state; flipBtn.textContent = d.label;
      flipBtn.style.display = (isSts && !isFixedQc) ? 'inline-flex' : 'none';
    }

    const lockBtn = dock.querySelector('[data-smart-toggle="twistlock"]');
    if (lockBtn) {
      const d = formatSmartToggleDescriptor('twistlock', st?.stsTwistlocksLocked !== false, isEn);
      lockBtn.dataset.state = d.state; lockBtn.textContent = d.label;
      lockBtn.style.display = (isSts && !isFixedQc) ? 'inline-flex' : 'none';
    }
    win?.__SAFELIFT_TRAILER_QUICKBAR__?.sync?.();

    const cycleBtn = dock.querySelector('[data-smart-cycle="sts-size"]');
    if (cycleBtn) {
      const curMode = st?.stsIsoMode || (st?.stsTwinLift ? '2x20ft_sep' : `${st?.stsSizeFt || 40}ft`);
      const d = formatSmartToggleDescriptor('sts-size', curMode, isEn);
      cycleBtn.dataset.state = d.state; cycleBtn.textContent = d.label;
      cycleBtn.style.display = (isSts && !isFixedQc) ? 'inline-flex' : 'none';
    }
    const swBtn = dock.querySelector('[data-smart-cycle="ramshorn-swivel"]');
    if (swBtn) {
      swBtn.textContent = isEn ? `↻ Ramshorn: ${Math.round(Number(st?.stsHookSwivelDeg) || 0)}°` : `↻ Đầu Trâu: ${Math.round(Number(st?.stsHookSwivelDeg) || 0)}°`;
      swBtn.style.display = (isSts && st?.stsFleetFamily === 'hook_beam') ? 'inline-flex' : 'none';
    }
    const srBtn = dock.querySelector('[data-smart-cycle="qc-subrig"]');
    if (srBtn) {
      const lblMap = { ramshorn_4leg: '4-Leg', ramshorn_spreader: 'Spreader', ramshorn_basket: 'Basket', aux_4lug: '4-Lug' };
      srBtn.textContent = isEn ? `⚓ Rig: ${lblMap[st?.stsSubRigMode] || 'Auto'}` : `⚓ Đấu cáp: ${lblMap[st?.stsSubRigMode] || 'Auto'}`;
      srBtn.style.display = isFixedQc ? 'inline-flex' : 'none';
    }

    const cBtn = dock.querySelector('[data-dock-contrast]');
    if (cBtn) cBtn.textContent = isEn ? '🎨 4-Group Colors' : '🎨 Màu 4 Nhóm';
  };

  dock.addEventListener('click', (e) => {
    const st = getState();
    if (e.target.closest('[data-dock-collapse]')) {
      doc.getElementById('btn-toggle-drawer')?.click();
      setTimeout(syncDock, 40);
      return;
    }
    const hBtn = e.target.closest('[data-dock-hoist]');
    if (hBtn) {
      const dir = hBtn.getAttribute('data-dock-hoist');
      if (dir === 'up') doc.getElementById('btn-hoist-add1')?.click();
      else if (typeof win?.beginSmoothSetDown === 'function') win.beginSmoothSetDown();
      else doc.getElementById('btn-hoist-sub1')?.click();
      return;
    }
    if (e.target.closest('[data-smart-toggle="flippers"]')) {
      const btn = doc.getElementById('btn-sts-flippers-toggle');
      if (btn) btn.click();
      else if (st) { st.stsFlippersDown = !(st.stsFlippersDown === true); win?.rebuildSpreaderVisuals?.(); }
      syncDock();
      return;
    }
    if (e.target.closest('[data-smart-toggle="twistlock"]')) {
      if (st?.beamType === 'container_spreader') {
        const btn = doc.getElementById('btn-sts-locks-toggle');
        if (btn) btn.click();
        else { st.stsTwistlocksLocked = st.stsTwistlocksLocked === false; win?.rebuildSpreaderVisuals?.(); }
      } else if (win?.__SAFELIFT_TWISTLOCK_INTERLOCK__) {
        const lockedNow = isLockActive(st);
        win.__SAFELIFT_TWISTLOCK_INTERLOCK__.toggleRigLock('A', !lockedNow, { trailerMinY: 0 });
      }
      syncDock();
      return;
    }
    if (e.target.closest('[data-smart-cycle="sts-size"]') && st) {
      const cur = st.stsIsoMode || (st.stsTwinLift ? '2x20ft_cell' : `${st.stsSizeFt || 40}ft`);
      let next = getNextStsSizeMode(cur);
      if (st.transportMode && st.transportMode !== 'none' && next === '2x20ft_sep') next = '2x20ft_cell';
      const sel = doc.getElementById('sts-fleet-cad-select');
      if (sel) {
        sel.value = next;
        sel.dispatchEvent(new Event('change', { bubbles: true }));
      } else {
        const sync = resolveCanonicalStsTwinState({
          fleetRaw: normalizeStsFleet(st.stsFleetFamily || 'twin_sts'),
          modeRaw: next, stsTwinLift: next.startsWith('2x20ft'),
          transportMode: st.transportMode, stsTwinGapM: st.stsTwinGapM, stsTandemGapM: st.stsTandemGapM
        });
        st.stsIsoMode = sync.mode; st.stsSizeFt = sync.sizeFt; st.stsTwinLift = sync.isTwin;
        if (st.beamType === 'container_spreader') { st.L = sync.cargoEnvelopeL; win?.rebuildCargoAndRig?.(false); }
        win?.rebuildSpreaderVisuals?.();
      }
      syncDock();
      return;
    }
    if (e.target.closest('[data-smart-cycle="ramshorn-swivel"]') && st) {
      const nextDeg = ((Math.round(Number(st.stsHookSwivelDeg) || 0) + 45) % 360);
      win?.GFX?.SpecialtyMeshes?.applyLiveRamshornSwivel?.({ state: st, phy: win?.__LIFTING_RUNTIME__?.phy, deg: nextDeg });
      syncDock(); return;
    }
    if (e.target.closest('[data-smart-cycle="qc-subrig"]') && st) {
      const sel = doc.getElementById('sts-sub-rig-select');
      const modes = ['ramshorn_4leg', 'ramshorn_spreader', 'ramshorn_basket', 'aux_4lug'];
      const next = modes[(modes.indexOf(st.stsSubRigMode || 'ramshorn_4leg') + 1) % modes.length];
      if (sel) { sel.value = next; sel.dispatchEvent(new Event('change', { bubbles: true })); }
      syncDock(); return;
    }
    if (e.target.closest('[data-dock-contrast]')) {
      win?.__SAFELIFT_CONTRAST_UI__?.toggle?.();
      return;
    }
    if (e.target.closest('[data-dock-demo]')) {
      doc.getElementById('btn-start-demo')?.click();
    }
  });

  win?.addEventListener?.('safelift:language-changed', syncDock);
  win?.addEventListener?.('resize', positionDockAboveBottomBar);
  const timer = setInterval(syncDock, 260);
  syncDock();

  const api = {
    dock,
    sync: syncDock,
    positionDockAboveBottomBar,
    destroy: () => { clearInterval(timer); win?.removeEventListener?.('resize', positionDockAboveBottomBar); dock.remove(); }
  };
  if (win) win.__SAFELIFT_SMART_DOCK__ = api;
  return api;
}
