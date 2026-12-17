// @purpose: Cloudflare Pages Function đếm lượt truy cập & vào Xưởng 3D ẩn danh 100% Zero-PII (KV + fallback bộ nhớ)

const MEM_STORE = {
  totalSiteVisits: 0,
  totalStudioEntries: 0,
  dailyBuckets: {}
};

const KV_KEY = 'safelift3d:visits:v1';

function utcDayKey(offsetDays = 0) {
  const d = new Date(Date.now() - offsetDays * 86400000);
  return d.toISOString().slice(0, 10);
}

function pruneBuckets(buckets) {
  const keep = new Set();
  for (let i = 0; i < 35; i++) keep.add(utcDayKey(i));
  const out = {};
  for (const [k, v] of Object.entries(buckets || {})) {
    if (keep.has(k) && Number.isFinite(Number(v)) && Number(v) >= 0) out[k] = Number(v);
  }
  return out;
}

function summarize(store, source) {
  const todayKey = utcDayKey(0);
  const buckets = store.dailyBuckets || {};
  let wau7d = 0;
  let mau30d = 0;
  for (let i = 0; i < 30; i++) {
    const val = Number(buckets[utcDayKey(i)] || 0);
    if (i < 7) wau7d += val;
    mau30d += val;
  }
  return {
    ok: true,
    totalSiteVisits: Number(store.totalSiteVisits || 0),
    totalStudioEntries: Number(store.totalStudioEntries || 0),
    todayVisits: Number(buckets[todayKey] || 0),
    wau7d,
    mau30d,
    source
  };
}

function jsonResponse(payload, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store'
    }
  });
}

async function readStore(env) {
  const kv = env?.SAFELIFT_VISITS_KV;
  if (kv && typeof kv.get === 'function') {
    try {
      const raw = await kv.get(KV_KEY, 'json');
      if (raw && typeof raw === 'object') return { data: raw, kv, source: 'kv' };
    } catch { /* fall back to memory */ }
    return { data: { ...MEM_STORE, dailyBuckets: { ...MEM_STORE.dailyBuckets } }, kv, source: 'kv' };
  }
  return { data: MEM_STORE, kv: null, source: 'memory' };
}

export async function onRequestGet({ env }) {
  const { data, source } = await readStore(env);
  return jsonResponse(summarize(data, source));
}

export async function onRequestPost({ request, env }) {
  let scope = 'site';
  try {
    const body = await request.json();
    if (body?.scope === 'studio') scope = 'studio';
  } catch { /* default to site */ }

  const { data, kv, source } = await readStore(env);
  const todayKey = utcDayKey(0);
  data.totalSiteVisits = Number(data.totalSiteVisits || 0) + 1;
  if (scope === 'studio') data.totalStudioEntries = Number(data.totalStudioEntries || 0) + 1;
  data.dailyBuckets = pruneBuckets(data.dailyBuckets);
  data.dailyBuckets[todayKey] = Number(data.dailyBuckets[todayKey] || 0) + 1;

  if (kv && typeof kv.put === 'function') {
    try { await kv.put(KV_KEY, JSON.stringify(data)); } catch { /* ignore kv quota */ }
  }
  return jsonResponse(summarize(data, source));
}
