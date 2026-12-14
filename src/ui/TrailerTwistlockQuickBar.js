// @purpose: Cụm điều khiển Mở/Khóa Gù Rơ-moóc (Xe A/B + 4 góc FL/FR/RL/RR độc lập) đồng bộ 2 chiều giữa Floating Dock, Menu chính #top-bar & TransportScenarioPanel
const CORNERS = Object.freeze(['FL', 'FR', 'RL', 'RR']);

export function formatTrailerLockPill({ rigId = 'A', lockedCount = 4, status = 'LOCKED', isEn = false } = {}) {
  const cnt = Math.max(0, Math.min(4, Number(lockedCount) || 0));
  const st = status === 'UNLOCKED' || cnt === 0
    ? 'unlocked'
    : (status === 'PARTIAL_LOCK' || (cnt > 0 && cnt < 4) ? 'partial' : 'locked');
  const tag = isEn ? `Trailer ${rigId}` : `Moóc ${rigId}`;
  if (st === 'unlocked') {
    return {
      state: 'unlocked',
      colorHex: '#16A34A',
      label: isEn ? `🔓 ${tag}: UNLOCKED 0°` : `🔓 ${tag}: MỞ GÙ (0°)`
    };
  }
  if (st === 'partial') {
    return {
      state: 'partial',
      colorHex: '#F59E0B',
      label: isEn ? `🟠 ${tag}: PARTIAL ${cnt}/4` : `🟠 ${tag}: KHÓA ${cnt}/4`
    };
  }
  return {
    state: 'locked',
    colorHex: '#DC2626',
    label: isEn ? `🔒 ${tag}: LOCKED 90°` : `🔒 ${tag}: KHÓA GÙ (90°)`
  };
}

export function initTrailerTwistlockQuickBar(doc = typeof document !== 'undefined' ? document : null, win = typeof window !== 'undefined' ? window : null) {
  if (!doc || !doc.body) return null;

  const getState = () => win?.__LIFTING_RUNTIME__?.state || null;
  const getPhy = () => win?.__LIFTING_RUNTIME__?.phy || null;
  const getInterlock = () => win?.__SAFELIFT_TWISTLOCK_INTERLOCK__ || null;

  let activePopoverRig = null;
  let popover = doc.getElementById('sl-trailer-corners-popover');
  if (!popover) {
    popover = doc.createElement('div');
    popover.id = 'sl-trailer-corners-popover';
    popover.setAttribute('role', 'dialog');
    popover.setAttribute('aria-label', 'Trailer 4-Corner Twistlocks');
    doc.body.appendChild(popover);
  }

  let topBtn = doc.getElementById('btn-top-trailer-locks');
  if (!topBtn) {
    const demoBtn = doc.getElementById('btn-start-demo');
    if (demoBtn?.parentElement) {
      topBtn = doc.createElement('button');
      topBtn.id = 'btn-top-trailer-locks';
      topBtn.type = 'button';
      topBtn.className = 'sl-top-tw-btn';
      topBtn.style.display = 'none';
      demoBtn.parentElement.insertBefore(topBtn, demoBtn);
    }
  }

  const ensureDockSlot = () => {
    const dock = doc.getElementById('sl-smart-rigging-dock');
    if (!dock) return null;
    let slot = dock.querySelector('#sl-dock-trailer-locks');
    if (!slot) {
      slot = doc.createElement('span');
      slot.id = 'sl-dock-trailer-locks';
      slot.className = 'sl-dock-trailer-slot';
      const anchor = dock.querySelector('[data-dock-contrast]')?.previousElementSibling || dock.querySelector('[data-dock-contrast]');
      if (anchor) dock.insertBefore(slot, anchor);
      else dock.appendChild(slot);
    }
    return slot;
  };

  const readRigStatus = (rigId) => {
    const ui = getInterlock()?.getUiStatus?.({ state: getState(), phy: getPhy() }) || null;
    const r = ui?.rigs?.[rigId] || null;
    if (!r) return null;
    const locks = r.locks || {};
    const lockedCount = CORNERS.filter((c) => locks[c]?.status === 'LOCKED').length;
    return { rigId, status: r.status || (lockedCount === 4 ? 'LOCKED' : (lockedCount === 0 ? 'UNLOCKED' : 'PARTIAL_LOCK')), lockedCount, locks, lastBlockedMsg: ui?.lastBlockedMsg || '' };
  };

  const toggleTrailerLock = (rigId = 'A', wantLock = false, cornerId = null) => {
    const ctrl = getInterlock();
    if (!ctrl?.toggleRigLock) return false;
    const minY = Number(win?.__SAFELIFT_TRANSPORT_PHYSICS__?.getTrailerMinY?.(rigId)) || 0;
    const res = ctrl.toggleRigLock(rigId, Boolean(wantLock), {
      cornerId: cornerId || null,
      trailerMinY: minY,
      onUpdate: () => { sync(); win?.__LIFTING_RUNTIME__?.transportPanel?.refresh?.(); }
    });
    sync();
    win?.__LIFTING_RUNTIME__?.transportPanel?.refresh?.();
    return res;
  };

  const renderPopover = () => {
    const st = getState();
    const isEn = st?.lang === 'en';
    const transportActive = Boolean(st?.transportMode && st.transportMode !== 'none');
    if (!activePopoverRig || !transportActive) {
      popover.classList.remove('is-open');
      return;
    }
    const info = readRigStatus(activePopoverRig);
    if (!info) { popover.classList.remove('is-open'); return; }

    const pill = formatTrailerLockPill({ ...info, isEn });
    const warnHtml = info.lastBlockedMsg
      ? `<div class="sl-tw-warn">${info.lastBlockedMsg}</div>` : '';
    const chipsHtml = CORNERS.map((cid) => {
      const cLocked = info.locks?.[cid]?.status === 'LOCKED';
      return `<button type="button" class="sl-corner-chip ${cLocked ? 'is-locked' : 'is-unlocked'}" data-qb-corner="${cid}" data-qb-rig="${info.rigId}" data-qb-next="${cLocked ? 'unlock' : 'lock'}">${cid} · ${cLocked ? '🔒 90°' : '🔓 0°'}</button>`;
    }).join('');

    popover.innerHTML = `
      <div class="sl-tw-pop-head">
        <b>🔐 ${isEn ? `Trailer ${info.rigId} Twistlocks (${info.lockedCount}/4)` : `Gù Moóc Xe ${info.rigId} (${info.lockedCount}/4)`}</b>
        <button type="button" class="sl-tw-close" data-qb-close>✕</button>
      </div>
      ${warnHtml}
      <div class="sl-tw-corner-grid">${chipsHtml}</div>
      <div class="sl-tw-pop-actions">
        <button type="button" class="sl-tw-act is-unlock" data-qb-all="unlock" data-qb-rig="${info.rigId}">🔓 ${isEn ? 'Unlock All 4' : 'Mở Tất Cả 4 Gù'}</button>
        <button type="button" class="sl-tw-act is-lock" data-qb-all="lock" data-qb-rig="${info.rigId}">🔒 ${isEn ? 'Lock All 4' : 'Khóa Tất Cả 4 Gù'}</button>
      </div>`;

    const dock = doc.getElementById('sl-smart-rigging-dock');
    const vh = win?.innerHeight || doc.documentElement?.clientHeight || 1080;
    const dockRect = dock?.getBoundingClientRect?.();
    const bottomPx = dockRect && dockRect.height > 4 ? Math.ceil(vh - dockRect.top + 8) : 124;
    popover.style.bottom = `${bottomPx}px`;
    popover.dataset.state = pill.state;
    popover.classList.add('is-open');
  };

  const sync = () => {
    const st = getState();
    const isEn = st?.lang === 'en';
    const mode = st?.transportMode || 'none';
    const active = mode !== 'none';
    const slot = ensureDockSlot();

    if (!active) {
      if (slot) { slot.style.display = 'none'; slot.innerHTML = ''; }
      if (topBtn) topBtn.style.display = 'none';
      activePopoverRig = null;
      popover.classList.remove('is-open');
      return;
    }

    const rigIds = mode === 'trailer_to_trailer' ? ['A', 'B'] : ['A'];
    const infos = rigIds.map((id) => readRigStatus(id)).filter(Boolean);
    if (!infos.length) {
      if (slot) slot.style.display = 'none';
      if (topBtn) topBtn.style.display = 'none';
      return;
    }

    if (slot) {
      slot.style.display = 'inline-flex';
      slot.innerHTML = infos.map((inf) => {
        const p = formatTrailerLockPill({ ...inf, isEn });
        return `<span class="sl-tw-rig-group">
          <button type="button" class="sl-dock-btn sl-tw-toggle" data-trailer-lock-btn="${inf.rigId}" data-state="${p.state}" title="${isEn ? 'Toggle all 4 trailer twistlocks' : 'Mở / Khóa nhanh 4 gù rơ-moóc'}">${p.label}</button>
          <button type="button" class="sl-dock-btn sl-tw-corners-btn ${activePopoverRig === inf.rigId ? 'is-open' : ''}" data-trailer-corners-btn="${inf.rigId}" title="${isEn ? 'Control 4 corners FL/FR/RL/RR' : 'Mở/Khóa riêng 4 góc FL/FR/RL/RR'}">${inf.lockedCount}/4 ▾</button>
        </span>`;
      }).join('');
    }

    if (topBtn) {
      const a = infos[0];
      const pA = formatTrailerLockPill({ ...a, isEn });
      const bTxt = infos[1] ? ` · B:${infos[1].lockedCount}/4` : '';
      topBtn.style.display = 'inline-flex';
      topBtn.dataset.state = pA.state;
      topBtn.textContent = `${pA.label}${bTxt}`;
    }

    if (activePopoverRig) renderPopover();
  };

  doc.addEventListener('click', (e) => {
    const lockBtn = e.target?.closest?.('[data-trailer-lock-btn]');
    if (lockBtn) {
      const rid = lockBtn.getAttribute('data-trailer-lock-btn') || 'A';
      const cur = readRigStatus(rid);
      const wantLock = cur ? cur.lockedCount < 4 : true;
      toggleTrailerLock(rid, wantLock, null);
      return;
    }
    const cBtn = e.target?.closest?.('[data-trailer-corners-btn]');
    if (cBtn) {
      const rid = cBtn.getAttribute('data-trailer-corners-btn') || 'A';
      activePopoverRig = activePopoverRig === rid ? null : rid;
      renderPopover();
      sync();
      return;
    }
    if (topBtn && e.target?.closest?.('#btn-top-trailer-locks')) {
      activePopoverRig = activePopoverRig ? null : 'A';
      renderPopover();
      sync();
      return;
    }
    if (e.target?.closest?.('[data-qb-close]')) {
      activePopoverRig = null; renderPopover(); sync(); return;
    }
    const chip = e.target?.closest?.('[data-qb-corner]');
    if (chip) {
      toggleTrailerLock(chip.getAttribute('data-qb-rig') || 'A', chip.getAttribute('data-qb-next') === 'lock', chip.getAttribute('data-qb-corner'));
      return;
    }
    const allBtn = e.target?.closest?.('[data-qb-all]');
    if (allBtn) {
      toggleTrailerLock(allBtn.getAttribute('data-qb-rig') || 'A', allBtn.getAttribute('data-qb-all') === 'lock', null);
    }
  });

  win?.addEventListener?.('safelift:language-changed', sync);
  sync();

  const api = {
    sync, toggleTrailerLock,
    openCornersPopover: (rigId = 'A') => { activePopoverRig = rigId; renderPopover(); sync(); },
    closeCornersPopover: () => { activePopoverRig = null; renderPopover(); sync(); },
    destroy: () => { popover.remove(); topBtn?.remove(); }
  };
  if (win) win.__SAFELIFT_TRAILER_QUICKBAR__ = api;
  return api;
}
