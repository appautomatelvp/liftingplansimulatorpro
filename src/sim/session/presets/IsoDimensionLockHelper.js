// @purpose: Khóa cứng kích thước nguyên bản L×W×H theo chuẩn ISO 668 cho toàn bộ 35 mã Container ISO trong Tab 1 §1.2 (mở khóa tự do cho 8 Hàng Dự Án)
import {
  isIsoContainerCargoType,
  resolveIsoSpecFromState
} from '../../../core/IsoContainerCatalog.js';

export function isIsoDimensionLocked(state) {
  return isIsoContainerCargoType(state?.cargoType) || Boolean(resolveIsoSpecFromState(state));
}

export function getLockedIsoDimensions(state) {
  const spec = resolveIsoSpecFromState(state);
  if (!spec) return null;
  const isCollapsed = spec.variantType === 'wall' && state?.isoVariant === 'collapsed';
  return {
    L: spec.ext.L,
    W: spec.ext.W,
    H: isCollapsed && spec.collapsedH ? spec.collapsedH : spec.ext.H,
    isoCode: spec.isoCode
  };
}

export function syncIsoDimensionLockUi(state) {
  const locked = isIsoDimensionLocked(state);
  const isoDims = locked ? getLockedIsoDimensions(state) : null;
  if (isoDims) {
    state.L = isoDims.L;
    state.W = isoDims.W;
    state.H = isoDims.H;
  }
  if (typeof document === 'undefined') return locked;

  ['L', 'W', 'H'].forEach((k) => {
    const inp = document.getElementById(`inp-${k}`);
    const num = document.getElementById(`num-${k}`);
    const vEl = document.getElementById(`v-${k}`);
    if (inp) {
      if (isoDims) inp.value = isoDims[k];
      inp.disabled = locked;
      inp.classList.toggle('opacity-45', locked);
      inp.classList.toggle('cursor-not-allowed', locked);
    }
    if (num) {
      if (isoDims) num.value = isoDims[k].toFixed(2);
      num.disabled = locked;
      num.readOnly = locked;
      num.classList.toggle('opacity-60', locked);
      num.classList.toggle('cursor-not-allowed', locked);
    }
    if (vEl && isoDims) vEl.textContent = isoDims[k].toFixed(2);
  });

  document.querySelectorAll('.btn-step-cargo, .btn-preset-cargo').forEach((btn) => {
    const t = btn.dataset.target;
    if (t === 'L' || t === 'W' || t === 'H') {
      btn.disabled = locked;
      btn.classList.toggle('opacity-35', locked);
      btn.classList.toggle('pointer-events-none', locked);
    }
  });

  const badge = document.getElementById('iso-dim-lock-badge');
  if (badge) {
    badge.classList.toggle('hidden', !locked);
    if (locked && isoDims) {
      const isEn = state?.lang === 'en';
      badge.textContent = isEn
        ? `🔒 ISO 668 Locked (${isoDims.isoCode}: ${isoDims.L.toFixed(3)}×${isoDims.W.toFixed(3)}×${isoDims.H.toFixed(3)} m)`
        : `🔒 Khóa chuẩn ISO 668 (${isoDims.isoCode}: ${isoDims.L.toFixed(3)}×${isoDims.W.toFixed(3)}×${isoDims.H.toFixed(3)} m — nguyên bản)`;
    }
  }
  return locked;
}
