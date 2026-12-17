// @purpose: Popup Hướng Dẫn Sử Dụng Song Ngữ V9.9 dạng Compact Floating Dialog (<=840px), hỗ trợ Dark Command & Light CAD + tìm kiếm nhanh + phím tắt F1/?
import { USER_GUIDE_V99 } from './UserGuideContentData.js';

const STYLE_ID = 'sl-user-guide-v99-style';
const MODAL_ID = 'sl-user-guide-modal';

function injectStyles(doc) {
  if (doc.getElementById(STYLE_ID)) return;
  const s = doc.createElement('style');
  s.id = STYLE_ID;
  s.textContent = `
    #${MODAL_ID} { position:fixed; inset:0; z-index:9600; display:none; align-items:center; justify-content:center; padding:16px; background:rgba(7,11,18,0.68); backdrop-filter:blur(6px); }
    #${MODAL_ID}.is-open { display:flex; }
    #${MODAL_ID} .sl-ug-card { width:min(840px,96vw); max-height:min(86vh,760px); display:flex; flex-direction:column; background:#0f172a; color:#e2e8f0; border:1px solid rgba(245,158,11,0.45); border-radius:14px; box-shadow:0 24px 60px rgba(0,0,0,0.65); overflow:hidden; font-family:'Be Vietnam Pro','Inter','Segoe UI',sans-serif; }
    body.light-theme #${MODAL_ID} .sl-ug-card, body.theme-light-cad #${MODAL_ID} .sl-ug-card { background:#f8fafc; color:#0f172a; border-color:#cbd5e1; }
    #${MODAL_ID} .sl-ug-head { display:flex; align-items:flex-start; justify-content:space-between; gap:12px; padding:14px 18px; border-bottom:1px solid rgba(148,163,184,0.2); background:rgba(15,23,42,0.75); }
    body.light-theme #${MODAL_ID} .sl-ug-head, body.theme-light-cad #${MODAL_ID} .sl-ug-head { background:#e2e8f0; }
    #${MODAL_ID} .sl-ug-badge { display:inline-block; font-family:'JetBrains Mono','Be Vietnam Pro',monospace; font-size:10px; font-weight:700; color:#f59e0b; letter-spacing:.05em; margin-bottom:2px; }
    #${MODAL_ID} .sl-ug-title { font-size:15px; font-weight:800; line-height:1.25; }
    #${MODAL_ID} .sl-ug-sub { font-size:11.5px; color:#94a3b8; margin-top:2px; }
    body.light-theme #${MODAL_ID} .sl-ug-sub, body.theme-light-cad #${MODAL_ID} .sl-ug-sub { color:#475569; }
    #${MODAL_ID} .sl-ug-toolbar { display:flex; flex-wrap:wrap; align-items:center; gap:8px; padding:10px 18px; border-bottom:1px solid rgba(148,163,184,0.16); }
    #${MODAL_ID} .sl-ug-search { flex:1; min-width:200px; height:32px; border-radius:8px; border:1px solid rgba(148,163,184,0.3); background:rgba(2,6,23,0.65); color:inherit; padding:0 10px; font-size:12px; font-family:inherit; }
    body.light-theme #${MODAL_ID} .sl-ug-search, body.theme-light-cad #${MODAL_ID} .sl-ug-search { background:#ffffff; border-color:#cbd5e1; }
    #${MODAL_ID} .sl-ug-body { display:grid; grid-template-columns:220px 1fr; min-height:0; flex:1; overflow:hidden; }
    #${MODAL_ID} .sl-ug-nav { display:flex; flex-direction:column; gap:4px; padding:10px; border-right:1px solid rgba(148,163,184,0.16); overflow-y:auto; }
    #${MODAL_ID} .sl-ug-tab { display:flex; align-items:center; gap:8px; width:100%; text-align:left; padding:8px 10px; border-radius:8px; border:1px solid transparent; background:transparent; color:inherit; font-size:12px; font-weight:600; cursor:pointer; }
    #${MODAL_ID} .sl-ug-tab:hover { background:rgba(56,189,248,0.1); }
    #${MODAL_ID} .sl-ug-tab.is-active { background:rgba(245,158,11,0.16); border-color:rgba(245,158,11,0.5); color:#fbbf24; }
    body.light-theme #${MODAL_ID} .sl-ug-tab.is-active, body.theme-light-cad #${MODAL_ID} .sl-ug-tab.is-active { color:#b45309; background:#fef3c7; }
    #${MODAL_ID} .sl-ug-content { padding:16px 18px; overflow-y:auto; font-size:12.5px; line-height:1.6; }
    #${MODAL_ID} .sl-ug-content h3 { margin:0 0 6px; font-size:15px; font-weight:800; color:#fbbf24; }
    body.light-theme #${MODAL_ID} .sl-ug-content h3, body.theme-light-cad #${MODAL_ID} .sl-ug-content h3 { color:#b45309; }
    #${MODAL_ID} .sl-ug-summary { margin:0 0 10px; color:#94a3b8; font-size:12px; }
    body.light-theme #${MODAL_ID} .sl-ug-summary, body.theme-light-cad #${MODAL_ID} .sl-ug-summary { color:#475569; }
    #${MODAL_ID} .sl-ug-list { margin:0; padding-left:18px; display:flex; flex-direction:column; gap:8px; }
    #${MODAL_ID} .sl-ug-callout { margin-top:12px; padding:10px 12px; border-radius:8px; border:1px solid rgba(56,189,248,0.35); background:rgba(14,165,233,0.1); font-size:12px; }
    #${MODAL_ID} .sl-ug-foot { display:flex; align-items:center; justify-content:space-between; gap:10px; padding:10px 18px; border-top:1px solid rgba(148,163,184,0.18); font-size:11px; color:#94a3b8; }
    @media (max-width:700px) { #${MODAL_ID} .sl-ug-body { grid-template-columns:1fr; } #${MODAL_ID} .sl-ug-nav { flex-direction:row; overflow-x:auto; border-right:0; border-bottom:1px solid rgba(148,163,184,0.16); } #${MODAL_ID} .sl-ug-tab { white-space:nowrap; width:auto; } }
  `;
  doc.head.appendChild(s);
}

function esc(str) {
  return String(str ?? '').replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
}

export function initUserGuideModal(doc = typeof document !== 'undefined' ? document : null, win = typeof window !== 'undefined' ? window : null) {
  if (!doc || !win) return null;
  injectStyles(doc);
  let modal = doc.getElementById(MODAL_ID);
  if (!modal) {
    modal = doc.createElement('div');
    modal.id = MODAL_ID;
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('data-testid', 'user-guide-modal');
    doc.body.appendChild(modal);
  }

  let activeIdx = 0;
  let query = '';
  const getLang = () => (win.__LIFTING_RUNTIME__?.state?.lang === 'vi' || doc.documentElement.lang === 'vi') ? 'vi' : 'en';

  const render = () => {
    const lang = getLang();
    const pack = USER_GUIDE_V99[lang] || USER_GUIDE_V99.en;
    const q = query.trim().toLowerCase();
    const filtered = q
      ? pack.sections.filter((sec) => [sec.heading, sec.summary, sec.callout, ...sec.bullets].join(' ').toLowerCase().includes(q))
      : pack.sections;
    const list = filtered.length ? filtered : pack.sections;
    if (activeIdx >= list.length) activeIdx = 0;
    const cur = list[activeIdx] || list[0];

    modal.innerHTML = `
      <div class="sl-ug-card">
        <div class="sl-ug-head">
          <div>
            <div class="sl-ug-badge">${esc(pack.badge)}</div>
            <div class="sl-ug-title">${esc(pack.title)}</div>
            <div class="sl-ug-sub">${esc(pack.subtitle)}</div>
          </div>
          <div style="display:flex;gap:6px;align-items:center;">
            <button type="button" data-ug-lang class="pendant-btn !py-1 !px-2.5 text-[11px] font-bold">${lang === 'vi' ? 'VI / EN' : 'EN / VI'}</button>
            <button type="button" data-ug-close class="pendant-btn !py-1 !px-2.5 text-[11px] font-bold">✕ ${esc(pack.closeLabel)}</button>
          </div>
        </div>
        <div class="sl-ug-toolbar">
          <input type="search" data-ug-search class="sl-ug-search" value="${esc(query)}" placeholder="${esc(pack.searchPlaceholder)}" />
        </div>
        <div class="sl-ug-body">
          <nav class="sl-ug-nav" aria-label="User Guide Sections">
            ${list.map((sec, idx) => `<button type="button" data-ug-tab="${idx}" class="sl-ug-tab ${idx === activeIdx ? 'is-active' : ''}"><span>${sec.icon}</span><span>${esc(sec.tab)}</span></button>`).join('')}
          </nav>
          <article class="sl-ug-content">
            <h3>${esc(cur.heading)}</h3>
            <p class="sl-ug-summary">${esc(cur.summary)}</p>
            <ul class="sl-ug-list">${cur.bullets.map((b) => `<li>${esc(b)}</li>`).join('')}</ul>
            <div class="sl-ug-callout">💡 ${esc(cur.callout)}</div>
          </article>
        </div>
        <div class="sl-ug-foot">
          <span>${esc(pack.footerNote)}</span>
          <span style="font-family:'JetBrains Mono',monospace;">F1 / ?</span>
        </div>
      </div>
    `;

    modal.querySelector('[data-ug-close]')?.addEventListener('click', close);
    modal.querySelector('[data-ug-lang]')?.addEventListener('click', () => {
      doc.getElementById('btn-lang')?.click();
      setTimeout(render, 30);
    });
    const searchEl = modal.querySelector('[data-ug-search]');
    searchEl?.addEventListener('input', (e) => {
      query = e.target.value || '';
      activeIdx = 0;
      render();
      const refocused = modal.querySelector('[data-ug-search]');
      if (refocused) { refocused.focus(); refocused.setSelectionRange(query.length, query.length); }
    });
    modal.querySelectorAll('[data-ug-tab]').forEach((btn) => {
      btn.addEventListener('click', () => { activeIdx = Number(btn.getAttribute('data-ug-tab')) || 0; render(); });
    });
  };

  const open = (tabId = null) => {
    if (tabId) {
      const idx = USER_GUIDE_V99[getLang()].sections.findIndex((s) => s.id === tabId);
      if (idx >= 0) activeIdx = idx;
    }
    win.UI?.layout?.closeAllMenus?.();
    render();
    modal.classList.add('is-open');
  };
  const close = () => { modal.classList.remove('is-open'); };

  modal.addEventListener('click', (e) => { if (e.target === modal) close(); });
  doc.addEventListener('click', (e) => {
    if (e.target.closest('#btn-open-user-guide, #btn-system-user-guide')) { e.stopPropagation(); open(); }
  }, true);
  doc.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal.classList.contains('is-open')) { close(); return; }
    const tag = doc.activeElement?.tagName;
    const typing = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
    if ((e.key === 'F1' || (e.key === '?' && !typing)) && !e.ctrlKey && !e.metaKey) {
      e.preventDefault();
      if (modal.classList.contains('is-open')) close(); else open();
    }
  });
  win.addEventListener('safelift:language-changed', () => { if (modal.classList.contains('is-open')) render(); });

  const api = { open, close, isOpen: () => modal.classList.contains('is-open') };
  win.__SAFELIFT_USER_GUIDE__ = api;
  return api;
}
