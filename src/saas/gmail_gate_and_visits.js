// @purpose: Cổng kiểm tra tài khoản Gmail xác thực khi vào Xưởng 3D chính & Bộ đếm lượt truy cập ẩn danh Zero-PII
import { getLang } from '../i18n/index.js';
import { saasT } from './i18n.js';
import { safeReadLocalStore, safeWriteLocalStore } from '../utils/localDataStore.js';

const LOCAL_VISITS_KEY = 'safelift.visits.local.v1';
const GMAIL_RE = /^[a-z0-9._%+-]+@(gmail|googlemail)\.com$/i;
const EMULATOR_TEST_RE = /^[a-z0-9._%+-]+@safelift3d\.test$/i;
const MODAL_ID = 'sl-visit-counter-modal';
const STYLE_ID = 'sl-visit-counter-style';

function todayUtcKey() {
  return new Date().toISOString().slice(0, 10);
}

export function isGmailAddress(email) {
  return GMAIL_RE.test(String(email || '').trim());
}

export function isVerifiedGmailAccount(authUser, { isDevBypass = false, isEmulator = false } = {}) {
  if (isDevBypass === true) return true;
  if (!authUser || typeof authUser !== 'object') return false;
  const email = String(authUser.email || '').trim();
  const verified = authUser.emailVerified === true;
  if (isEmulator === true && verified && EMULATOR_TEST_RE.test(email)) return true;
  const providers = Array.isArray(authUser.providerData) ? authUser.providerData : [];
  const isGoogleProvider = providers.some((p) => p?.providerId === 'google.com');
  if (isGoogleProvider) return isGmailAddress(email) || verified || !email;
  return verified && isGmailAddress(email);
}

function readLocalVisits() {
  if (typeof localStorage === 'undefined') return { totalSiteVisits: 0, totalStudioEntries: 0, daily: {} };
  const raw = safeReadLocalStore(LOCAL_VISITS_KEY, null);
  return raw && typeof raw === 'object'
    ? {
        totalSiteVisits: Number(raw.totalSiteVisits || 0),
        totalStudioEntries: Number(raw.totalStudioEntries || 0),
        daily: raw.daily && typeof raw.daily === 'object' ? raw.daily : {}
      }
    : { totalSiteVisits: 0, totalStudioEntries: 0, daily: {} };
}

function bumpLocalVisit(scope) {
  if (typeof localStorage === 'undefined') return readLocalVisits();
  const store = readLocalVisits();
  const day = todayUtcKey();
  store.totalSiteVisits += 1;
  if (scope === 'studio') store.totalStudioEntries += 1;
  store.daily[day] = Number(store.daily[day] || 0) + 1;
  safeWriteLocalStore(LOCAL_VISITS_KEY, store);
  return store;
}

function summarizeLocal(store) {
  const day = todayUtcKey();
  let mau30d = 0;
  let wau7d = 0;
  const now = Date.now();
  for (let i = 0; i < 30; i++) {
    const k = new Date(now - i * 86400000).toISOString().slice(0, 10);
    const val = Number(store.daily[k] || 0);
    if (i < 7) wau7d += val;
    mau30d += val;
  }
  return {
    totalSiteVisits: Number(store.totalSiteVisits || 0),
    totalStudioEntries: Number(store.totalStudioEntries || 0),
    todayVisits: Number(store.daily[day] || 0),
    wau7d,
    mau30d,
    source: 'local'
  };
}

export async function recordAnonymousVisit(scope = 'site') {
  const normalized = scope === 'studio' ? 'studio' : 'site';
  const sessionKey = `sl_visit_recorded_${normalized}`;
  try {
    if (typeof sessionStorage !== 'undefined') {
      if (sessionStorage.getItem(sessionKey) === '1') return null;
      sessionStorage.setItem(sessionKey, '1');
    }
  } catch { /* ignore storage restrictions */ }

  const localStore = bumpLocalVisit(normalized);
  if (typeof fetch !== 'function') return summarizeLocal(localStore);
  try {
    const res = await fetch('/api/visits', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ scope: normalized })
    });
    if (res.ok) {
      const data = await res.json();
      if (data && typeof data === 'object') return data;
    }
  } catch { /* offline / Vite dev without Cloudflare Functions */ }
  return summarizeLocal(localStore);
}

export async function fetchAnonymousVisitStats() {
  const local = summarizeLocal(readLocalVisits());
  if (typeof fetch !== 'function') return local;
  try {
    const res = await fetch('/api/visits', { method: 'GET', cache: 'no-store' });
    if (res.ok) {
      const data = await res.json();
      if (data && Number.isFinite(Number(data.totalSiteVisits))) {
        return {
          totalSiteVisits: Math.max(local.totalSiteVisits, Number(data.totalSiteVisits || 0)),
          totalStudioEntries: Math.max(local.totalStudioEntries, Number(data.totalStudioEntries || 0)),
          todayVisits: Math.max(local.todayVisits, Number(data.todayVisits || 0)),
          wau7d: Math.max(local.wau7d, Number(data.wau7d || 0)),
          mau30d: Math.max(local.mau30d, Number(data.mau30d || 0)),
          source: data.source || 'api'
        };
      }
    }
  } catch { /* fall back cleanly to local */ }
  return local;
}

function injectModalStyles(doc) {
  if (doc.getElementById(STYLE_ID)) return;
  const s = doc.createElement('style');
  s.id = STYLE_ID;
  s.textContent = `
    #${MODAL_ID} { position:fixed; inset:0; z-index:9650; display:none; align-items:center; justify-content:center; padding:16px; background:rgba(7,11,18,0.68); backdrop-filter:blur(6px); }
    #${MODAL_ID}.is-open { display:flex; }
    #${MODAL_ID} .sl-vc-card { width:min(520px,95vw); background:#0f172a; color:#f8fafc; border:1px solid rgba(56,189,248,0.45); border-radius:14px; padding:18px; box-shadow:0 22px 54px rgba(0,0,0,0.65); font-family:'Be Vietnam Pro','Inter','Segoe UI',sans-serif; }
    body.light-theme #${MODAL_ID} .sl-vc-card, body.theme-light-cad #${MODAL_ID} .sl-vc-card { background:#f8fafc; color:#0f172a; border-color:#cbd5e1; }
    #${MODAL_ID} .sl-vc-grid { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:10px; margin:14px 0; }
    #${MODAL_ID} .sl-vc-kpi { background:rgba(30,41,59,0.72); border:1px solid rgba(148,163,184,0.22); border-radius:10px; padding:10px 12px; }
    body.light-theme #${MODAL_ID} .sl-vc-kpi, body.theme-light-cad #${MODAL_ID} .sl-vc-kpi { background:#ffffff; border-color:#cbd5e1; }
    #${MODAL_ID} .sl-vc-kpi span { display:block; font-size:11px; color:#94a3b8; }
    body.light-theme #${MODAL_ID} .sl-vc-kpi span, body.theme-light-cad #${MODAL_ID} .sl-vc-kpi span { color:#475569; }
    #${MODAL_ID} .sl-vc-kpi strong { display:block; margin-top:4px; font-size:20px; font-weight:800; font-family:'JetBrains Mono','Be Vietnam Pro',monospace; color:#38bdf8; }
    #${MODAL_ID} .sl-vc-note { font-size:11px; color:#94a3b8; line-height:1.45; background:rgba(16,185,129,0.1); border:1px solid rgba(16,185,129,0.3); border-radius:8px; padding:8px 10px; }
  `;
  doc.head.appendChild(s);
}

function esc(val) {
  return String(val ?? '').replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
}

export async function openVisitCounterModal(doc = typeof document !== 'undefined' ? document : null) {
  if (!doc) return null;
  injectModalStyles(doc);
  let modal = doc.getElementById(MODAL_ID);
  if (!modal) {
    modal = doc.createElement('div');
    modal.id = MODAL_ID;
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('data-testid', 'visit-counter-modal');
    modal.addEventListener('click', (e) => { if (e.target === modal) modal.classList.remove('is-open'); });
    doc.body.appendChild(modal);
  }
  const lang = getLang();
  const tr = (k) => saasT(k, null, lang);
  const stats = await fetchAnonymousVisitStats();
  modal.innerHTML = `
    <div class="sl-vc-card">
      <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;">
        <div>
          <div style="font-size:14px;font-weight:800;color:#fbbf24;">📊 ${esc(tr('saasVisitModalTitle'))}</div>
          <div style="font-size:11.5px;color:#94a3b8;margin-top:2px;">${esc(tr('saasVisitModalSub'))}</div>
        </div>
        <button type="button" data-vc-close class="pendant-btn !py-1 !px-2.5 text-[11px] font-bold">✕ ${esc(tr('saasClose'))}</button>
      </div>
      <div class="sl-vc-grid">
        <div class="sl-vc-kpi"><span>${esc(tr('saasVisitTotalSite'))}</span><strong>${stats.totalSiteVisits}</strong></div>
        <div class="sl-vc-kpi"><span>${esc(tr('saasVisitStudioEntries'))}</span><strong>${stats.totalStudioEntries}</strong></div>
        <div class="sl-vc-kpi"><span>${esc(tr('saasVisitTodayDau'))}</span><strong>${stats.todayVisits}</strong></div>
        <div class="sl-vc-kpi"><span>${esc(tr('saasVisitMau30d'))}</span><strong>${stats.mau30d}</strong></div>
      </div>
      <div class="sl-vc-note">🛡️ ${esc(tr('saasVisitZeroPiiNote'))}</div>
    </div>
  `;
  modal.querySelector('[data-vc-close]')?.addEventListener('click', () => modal.classList.remove('is-open'));
  modal.classList.add('is-open');
  return stats;
}

export function installVisitCounterTrigger(doc = typeof document !== 'undefined' ? document : null) {
  if (!doc || doc.__slVisitTriggerInstalled) return;
  doc.__slVisitTriggerInstalled = true;
  const sysMenu = doc.getElementById('menu-system');
  if (sysMenu?.parentElement && !doc.getElementById('btn-top-visit-pill')) {
    const pill = doc.createElement('button');
    pill.id = 'btn-top-visit-pill';
    pill.type = 'button';
    pill.className = 'pendant-btn !py-1 !px-2 text-[10.5px] font-mono font-bold whitespace-nowrap flex items-center gap-1 shadow';
    pill.style.cssText = 'min-width:74px;justify-content:center;font-variant-numeric:tabular-nums;';
    const syncTitle = () => {
      pill.title = saasT('saasVisitModalTitle', null, getLang());
    };
    syncTitle();
    doc.defaultView?.addEventListener?.('safelift:language-changed', syncTitle);
    pill.innerHTML = '<span>👁</span><span data-top-visit-count>1</span>';
    sysMenu.parentElement.insertBefore(pill, sysMenu);
    fetchAnonymousVisitStats().then((st) => {
      const el = pill.querySelector('[data-top-visit-count]');
      if (el && st) el.textContent = Math.max(1, Number(st.totalSiteVisits || 1)).toLocaleString('en-US');
    }).catch(() => {});
  }
  doc.addEventListener('click', (e) => {
    const btn = e.target?.closest?.('#btn-open-visit-counter, #btn-top-visit-pill');
    if (!btn) return;
    e.stopPropagation();
    if (typeof window !== 'undefined') window.UI?.layout?.closeAllMenus?.();
    openVisitCounterModal(doc).catch(() => {});
  }, true);
}
