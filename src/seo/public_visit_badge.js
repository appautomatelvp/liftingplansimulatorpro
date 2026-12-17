// @purpose: Hiển thị & cập nhật bộ đếm lượt truy cập ẩn danh Zero-PII (/api/visits + local fallback) trên toàn bộ 14 trang công khai
const LOCAL_VISITS_KEY = 'safelift.visits.local.v1';

function readLocalVisits() {
  try {
    const raw = JSON.parse(localStorage.getItem(LOCAL_VISITS_KEY) || 'null');
    if (raw && typeof raw === 'object') {
      return {
        totalSiteVisits: Math.max(0, Number(raw.totalSiteVisits || 0)),
        totalStudioEntries: Math.max(0, Number(raw.totalStudioEntries || 0)),
        daily: raw.daily && typeof raw.daily === 'object' ? raw.daily : {}
      };
    }
  } catch { /* ignore storage restrictions */ }
  return { totalSiteVisits: 0, totalStudioEntries: 0, daily: {} };
}

function bumpLocalSiteVisit() {
  const store = readLocalVisits();
  const day = new Date().toISOString().slice(0, 10);
  store.totalSiteVisits = Math.max(1, store.totalSiteVisits + 1);
  store.daily[day] = Number(store.daily[day] || 0) + 1;
  try { localStorage.setItem(LOCAL_VISITS_KEY, JSON.stringify(store)); } catch { /* ignore */ }
  return store;
}

function paintVisitBadges(count) {
  const formatted = Math.max(1, Math.round(Number(count) || 1)).toLocaleString('en-US');
  document.querySelectorAll('[data-visit-count]').forEach((el) => { el.textContent = formatted; });
}

async function syncPublicVisitCounter() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const sessionKey = 'sl_visit_recorded_site';
  let alreadyRecorded = false;
  try {
    alreadyRecorded = sessionStorage.getItem(sessionKey) === '1';
    if (!alreadyRecorded) sessionStorage.setItem(sessionKey, '1');
  } catch { /* ignore */ }

  const localStore = alreadyRecorded ? readLocalVisits() : bumpLocalSiteVisit();
  paintVisitBadges(Math.max(1, localStore.totalSiteVisits));

  if (typeof fetch !== 'function') return;
  try {
    const res = alreadyRecorded
      ? await fetch('/api/visits', { method: 'GET', cache: 'no-store' })
      : await fetch('/api/visits', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ scope: 'site' }) });
    if (res.ok) {
      const data = await res.json();
      const apiCount = Number(data?.totalSiteVisits || 0);
      if (Number.isFinite(apiCount) && apiCount > 0) paintVisitBadges(Math.max(localStore.totalSiteVisits, apiCount));
    }
  } catch { /* offline / static fallback keeps local count */ }
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', syncPublicVisitCounter);
  else syncPublicVisitCounter();
}
