// @purpose: Điều khiển đóng/mở chi tiết bảng HUD an toàn 3x2 và menu popover "Thêm" trên thanh dock đáy

const BOUND_KEY = '__safeLiftCompactHudBound__';

function isVietnamese(win) {
  try {
    const lang = win?.SafeLift?.i18n?.getLang?.()
      || win?.__LIFTING_RUNTIME__?.state?.lang
      || win?.__SAFELIFT_BOOT_LANG__
      || 'vi';
    return lang !== 'en';
  } catch {
    return true;
  }
}

export function initCompactHudController(doc = typeof document !== 'undefined' ? document : null, win = typeof window !== 'undefined' ? window : null) {
  if (!doc) return null;
  if (doc[BOUND_KEY]) return doc[BOUND_KEY];

  const hudBtn = doc.getElementById('btn-hud-details');
  const hudPanel = doc.getElementById('hud-details-panel');
  const moreBtn = doc.getElementById('btn-dock-more');
  const morePopover = doc.getElementById('dock-more-popover');

  let hudExpanded = Boolean(hudPanel && !hudPanel.classList.contains('is-collapsed'));
  let moreOpen = Boolean(morePopover && morePopover.classList.contains('is-open'));

  const syncHudLabel = () => {
    if (!hudBtn) return;
    const vi = isVietnamese(win);
    hudBtn.textContent = hudExpanded
      ? (vi ? 'Thu gọn ▴' : 'Hide ▴')
      : (vi ? 'Chi tiết ▾' : 'Details ▾');
    hudBtn.setAttribute('aria-expanded', String(hudExpanded));
  };

  const setHudExpanded = (expanded) => {
    hudExpanded = Boolean(expanded);
    if (hudPanel) hudPanel.classList.toggle('is-collapsed', !hudExpanded);
    syncHudLabel();
  };

  const positionMorePopover = () => {
    if (!moreBtn || !morePopover || !win) return;
    const rect = moreBtn.getBoundingClientRect?.();
    if (!rect || (!rect.width && !rect.height)) return;
    const popW = morePopover.offsetWidth || 256;
    const vw = win.innerWidth || 1280;
    const vh = win.innerHeight || 720;
    const left = Math.max(8, Math.min(vw - popW - 8, rect.left + rect.width / 2 - popW / 2));
    const bottom = Math.max(64, vh - rect.top + 8);
    morePopover.style.left = `${Math.round(left)}px`;
    morePopover.style.bottom = `${Math.round(bottom)}px`;
  };

  const setMoreOpen = (open) => {
    moreOpen = Boolean(open);
    if (morePopover) morePopover.classList.toggle('is-open', moreOpen);
    if (moreBtn) {
      moreBtn.classList.toggle('active', moreOpen);
      moreBtn.setAttribute('aria-expanded', String(moreOpen));
    }
    if (moreOpen) positionMorePopover();
  };

  const onHudClick = (ev) => {
    ev?.stopPropagation?.();
    setHudExpanded(!hudExpanded);
  };

  const onMoreClick = (ev) => {
    ev?.stopPropagation?.();
    setMoreOpen(!moreOpen);
  };

  const onDocClick = (ev) => {
    if (!moreOpen) return;
    const target = ev?.target;
    if (morePopover?.contains?.(target) || moreBtn?.contains?.(target)) return;
    setMoreOpen(false);
  };

  const onKeyDown = (ev) => {
    if (ev?.key === 'Escape' && moreOpen) setMoreOpen(false);
  };

  const onResize = () => {
    if (moreOpen) positionMorePopover();
  };

  const onMorePopClick = (ev) => {
    const btn = ev?.target?.closest?.('button');
    if (!btn || !moreOpen) return;
    if (btn.matches('.btn-step-hoist, #btn-slew-left, #btn-slew-right, [data-fine-step]')) return;
    queueMicrotask(() => setMoreOpen(false));
  };

  if (hudBtn) hudBtn.addEventListener('click', onHudClick);
  if (moreBtn) moreBtn.addEventListener('click', onMoreClick);
  morePopover?.addEventListener?.('click', onMorePopClick);
  doc.addEventListener?.('click', onDocClick);
  doc.addEventListener?.('keydown', onKeyDown);
  win?.addEventListener?.('resize', onResize);
  win?.addEventListener?.('safelift:language-changed', syncHudLabel);

  syncHudLabel();
  if (moreBtn) moreBtn.setAttribute('aria-expanded', String(moreOpen));

  const api = {
    setHudExpanded,
    isHudExpanded: () => hudExpanded,
    setMoreOpen,
    isMoreOpen: () => moreOpen,
    destroy() {
      if (hudBtn) hudBtn.removeEventListener('click', onHudClick);
      if (moreBtn) moreBtn.removeEventListener('click', onMoreClick);
      morePopover?.removeEventListener?.('click', onMorePopClick);
      doc.removeEventListener?.('click', onDocClick);
      doc.removeEventListener?.('keydown', onKeyDown);
      win?.removeEventListener?.('resize', onResize);
      win?.removeEventListener?.('safelift:language-changed', syncHudLabel);
      delete doc[BOUND_KEY];
    }
  };

  doc[BOUND_KEY] = api;
  if (win) win.__SAFELIFT_COMPACT_HUD__ = api;
  return api;
}
