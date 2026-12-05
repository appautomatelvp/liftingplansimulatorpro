// @purpose: Bộ sơ đồ minh họa kỹ thuật SVG sạch bản quyền cho Xếp Khối Phương Án (1/2 móc, Ngáng STS, Spreader, Lifting Beam, H-Beam, Cáp 4 nhánh, Choker/Basket, Container/Flat Rack) và gắn tự động vào #plan-wizard-body

const SVG_ICONS = {
  hook_single: `<svg viewBox="0 0 64 44" width="52" height="36" fill="none" stroke="currentColor" stroke-width="2"><line x1="32" y1="2" x2="32" y2="12" stroke="#94a3b8"/><rect x="24" y="12" width="16" height="12" rx="3" fill="#f59e0b" fill-opacity="0.22" stroke="#f59e0b"/><path d="M32 24v6c0 5-6 6-7 2" stroke="#fbbf24" stroke-width="2.4" stroke-linecap="round"/></svg>`,
  hook_dual: `<svg viewBox="0 0 64 44" width="52" height="36" fill="none" stroke="currentColor" stroke-width="2"><rect x="10" y="10" width="12" height="10" rx="2" fill="#f59e0b" fill-opacity="0.25" stroke="#f59e0b"/><path d="M16 20v6c0 3-4 4-5 1" stroke="#fbbf24"/><rect x="42" y="10" width="12" height="10" rx="2" fill="#06b6d4" fill-opacity="0.25" stroke="#06b6d4"/><path d="M48 20v6c0 3-4 4-5 1" stroke="#22d3ee"/><line x1="16" y1="30" x2="48" y2="30" stroke="#94a3b8" stroke-dasharray="3 2"/></svg>`,
  sts_spreader: `<svg viewBox="0 0 64 44" width="52" height="36" fill="none"><line x1="16" y1="3" x2="16" y2="14" stroke="#94a3b8" stroke-width="1.5"/><line x1="48" y1="3" x2="48" y2="14" stroke="#94a3b8" stroke-width="1.5"/><rect x="8" y="14" width="48" height="11" rx="2" fill="#f59e0b" fill-opacity="0.25" stroke="#f59e0b" stroke-width="2"/><rect x="10" y="25" width="6" height="6" fill="#ef4444"/><rect x="48" y="25" width="6" height="6" fill="#ef4444"/><rect x="10" y="32" width="44" height="9" rx="1" stroke="#38bdf8" stroke-width="1.5"/></svg>`,
  spreader_beam: `<svg viewBox="0 0 64 44" width="52" height="36" fill="none"><line x1="32" y1="4" x2="12" y2="20" stroke="#38bdf8" stroke-width="1.8"/><line x1="32" y1="4" x2="52" y2="20" stroke="#38bdf8" stroke-width="1.8"/><rect x="8" y="20" width="48" height="7" rx="3" fill="#f59e0b" fill-opacity="0.28" stroke="#f59e0b" stroke-width="2"/><line x1="14" y1="27" x2="14" y2="40" stroke="#10b981" stroke-width="1.8"/><line x1="50" y1="27" x2="50" y2="40" stroke="#10b981" stroke-width="1.8"/></svg>`,
  lifting_beam: `<svg viewBox="0 0 64 44" width="52" height="36" fill="none"><line x1="32" y1="3" x2="32" y2="16" stroke="#fbbf24" stroke-width="2.2"/><rect x="8" y="16" width="48" height="9" rx="2" fill="#38bdf8" fill-opacity="0.24" stroke="#38bdf8" stroke-width="2"/><line x1="14" y1="25" x2="14" y2="40" stroke="#10b981" stroke-width="1.8"/><line x1="50" y1="25" x2="50" y2="40" stroke="#10b981" stroke-width="1.8"/></svg>`,
  h_beam: `<svg viewBox="0 0 64 44" width="52" height="36" fill="none"><line x1="32" y1="3" x2="16" y2="16" stroke="#38bdf8" stroke-width="1.6"/><line x1="32" y1="3" x2="48" y2="16" stroke="#38bdf8" stroke-width="1.6"/><path d="M12 16h40M12 28h40M22 16v12M42 16v12" stroke="#f59e0b" stroke-width="2.5"/><line x1="14" y1="28" x2="14" y2="40" stroke="#10b981" stroke-width="1.6"/><line x1="50" y1="28" x2="50" y2="40" stroke="#10b981" stroke-width="1.6"/></svg>`,
  sling_4leg: `<svg viewBox="0 0 64 44" width="52" height="36" fill="none"><circle cx="32" cy="7" r="4" stroke="#f59e0b" stroke-width="2"/><line x1="32" y1="11" x2="10" y2="36" stroke="#38bdf8" stroke-width="1.8"/><line x1="32" y1="11" x2="24" y2="38" stroke="#38bdf8" stroke-width="1.8"/><line x1="32" y1="11" x2="40" y2="38" stroke="#38bdf8" stroke-width="1.8"/><line x1="32" y1="11" x2="54" y2="36" stroke="#38bdf8" stroke-width="1.8"/></svg>`,
  choker_basket: `<svg viewBox="0 0 64 44" width="52" height="36" fill="none"><rect x="14" y="18" width="36" height="18" rx="3" stroke="#94a3b8" stroke-width="1.8"/><path d="M22 5v33h20V5" stroke="#10b981" stroke-width="2.2" fill="none"/><circle cx="32" cy="5" r="3" fill="#f59e0b"/></svg>`,
  cargo_box: `<svg viewBox="0 0 64 44" width="52" height="36" fill="none"><rect x="8" y="10" width="48" height="26" rx="2" fill="#38bdf8" fill-opacity="0.16" stroke="#38bdf8" stroke-width="2"/><line x1="20" y1="10" x2="20" y2="36" stroke="#38bdf8" stroke-opacity="0.5"/><line x1="32" y1="10" x2="32" y2="36" stroke="#38bdf8" stroke-opacity="0.5"/><line x1="44" y1="10" x2="44" y2="36" stroke="#38bdf8" stroke-opacity="0.5"/></svg>`
};

export function getVisualPlanStackSvg(key = 'cargo_box') {
  return SVG_ICONS[key] || SVG_ICONS.cargo_box;
}

export function resolvePlanSvgKeyFromText(text = '') {
  const s = String(text || '').toLowerCase();
  if (s.includes('2 móc') || s.includes('dual') || s.includes('tandem')) return 'hook_dual';
  if (s.includes('móc') || s.includes('hook')) return 'hook_single';
  if (s.includes('sts') || s.includes('ngáng container') || s.includes('twistlock')) return 'sts_spreader';
  if (s.includes('h-beam') || s.includes('chữ h') || s.includes('frame') || s.includes('khung')) return 'h_beam';
  if (s.includes('lifting beam') || s.includes('dầm nâng')) return 'lifting_beam';
  if (s.includes('spreader') || s.includes('dầm') || s.includes('ngáng')) return 'spreader_beam';
  if (s.includes('choker') || s.includes('basket') || s.includes('thắt') || s.includes('ôm đáy')) return 'choker_basket';
  if (s.includes('cáp') || s.includes('sling') || s.includes('xích') || s.includes('bridle')) return 'sling_4leg';
  return 'cargo_box';
}

/**
 * Enhances #plan-wizard-body with clean copyright-free SVG diagrams next to every
 * stack block & option card so engineers recognize the rigging chain at a glance.
 */
export function initVisualPlanStackSvgEnhancer(doc = document, win = window) {
  const body = doc?.getElementById?.('plan-wizard-body');
  if (!body) return null;

  const decorate = () => {
    // 1. Add top-to-bottom visual chain strip at the top of the wizard body
    if (!body.querySelector('.wiz-svg-chain-banner')) {
      const banner = doc.createElement('div');
      banner.className = 'wiz-svg-chain-banner flex items-center justify-between gap-1 p-2 mb-2 rounded-lg bg-slate-900/90 border border-amber-500/35';
      banner.innerHTML = [
        `<div class="flex flex-col items-center text-[9px] text-amber-300 font-bold">${SVG_ICONS.hook_single}<span>Móc</span></div>`,
        '<span class="text-slate-500">→</span>',
        `<div class="flex flex-col items-center text-[9px] text-sky-300 font-bold">${SVG_ICONS.spreader_beam}<span>Ngáng</span></div>`,
        '<span class="text-slate-500">→</span>',
        `<div class="flex flex-col items-center text-[9px] text-emerald-300 font-bold">${SVG_ICONS.sling_4leg}<span>Cáp</span></div>`,
        '<span class="text-slate-500">→</span>',
        `<div class="flex flex-col items-center text-[9px] text-slate-200 font-bold">${SVG_ICONS.cargo_box}<span>Hàng</span></div>`
      ].join('');
      body.prepend(banner);
    }

    // 2. Attach SVG thumbnail next to each selectable card/button inside the wizard
    body.querySelectorAll('button, .wiz-opt, .card-btn').forEach((el) => {
      if (el.querySelector('.wiz-svg-thumb') || el.closest('.wiz-svg-chain-banner')) return;
      const txt = (el.textContent || '').trim();
      if (txt.length < 4 || el.offsetWidth < 80) return;
      const key = resolvePlanSvgKeyFromText(txt);
      const wrap = doc.createElement('span');
      wrap.className = 'wiz-svg-thumb inline-flex shrink-0 mr-1.5 align-middle';
      wrap.innerHTML = getVisualPlanStackSvg(key);
      el.prepend(wrap);
    });
  };

  if (typeof win.MutationObserver === 'function') {
    const mo = new win.MutationObserver(() => decorate());
    mo.observe(body, { childList: true, subtree: true });
  }
  decorate();
  return { decorate };
}
