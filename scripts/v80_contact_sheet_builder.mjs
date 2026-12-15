// @purpose: Gom shard JSON từ 4 worker Chaos Fuzzer v8.0 -> xuất báo cáo auto_memory/CHAOS_PHYSICS_AUDIT_V80.md (BEFORE vs AFTER + Holdout) & lưới ảnh 1920x1080 contact_sheet.html
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const OUT_ROOT = path.join(ROOT, 'artifacts', 'v81_chaos_sheets');
const SHARDS_DIR = path.join(OUT_ROOT, 'shards');
const HISTORY_JSON = path.join(ROOT, 'auto_memory', 'v80_phase_summaries.json');
const AUDIT_MD = path.join(ROOT, 'auto_memory', 'CHAOS_PHYSICS_AUDIT_V80.md');
const SHEET_HTML = path.join(OUT_ROOT, 'contact_sheet.html');
const PHASE_TAG = process.env.CHAOS_PHASE_TAG || process.argv[2] || 'BEFORE';

function esc(s) { return String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }

const shardRx = new RegExp(`^shard_${PHASE_TAG.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}_\\d+\\.json$`);
const shardFiles = fs.existsSync(SHARDS_DIR)
  ? fs.readdirSync(SHARDS_DIR).filter((f) => shardRx.test(f)).sort()
  : [];

if (!shardFiles.length) {
  console.error(`❌ [v80_contact_sheet_builder] Không tìm thấy shard nào cho phase=${PHASE_TAG} tại ${SHARDS_DIR}`);
  process.exit(1);
}

const records = [];
const pageErrors = [];
for (const f of shardFiles) {
  const data = JSON.parse(fs.readFileSync(path.join(SHARDS_DIR, f), 'utf8'));
  if (Array.isArray(data.records)) records.push(...data.records);
  if (Array.isArray(data.pageErrors)) pageErrors.push(...data.pageErrors);
}
records.sort((a, b) => a.seed - b.seed);

const totals = { seeds: records.length, pass: 0, fail: 0, 'AAA-U1': 0, 'AAA-U2': 0, 'AAA-U3': 0, 'AAA-U4': 0, failByRule: { 'AAA-U1': 0, 'AAA-U2': 0, 'AAA-U3': 0, 'AAA-U4': 0 } };
for (const r of records) {
  if (r.passed) totals.pass++; else totals.fail++;
  for (const k of ['AAA-U1', 'AAA-U2', 'AAA-U3', 'AAA-U4']) {
    const n = Number(r.byRule?.[k]) || 0;
    totals[k] += n;
    if (n > 0) totals.failByRule[k]++;
  }
}

const history = fs.existsSync(HISTORY_JSON) ? JSON.parse(fs.readFileSync(HISTORY_JSON, 'utf8')) : {};
history[PHASE_TAG] = { timestamp: new Date().toISOString(), totals, pageErrorCount: pageErrors.length };
fs.mkdirSync(OUT_ROOT, { recursive: true });
fs.writeFileSync(HISTORY_JSON, JSON.stringify(history, null, 2), 'utf8');

// 1. Write Contact Sheet HTML (1920x1080 3-frame grid per seed, Red=FAIL / Green=PASS)
const cardsHtml = records.map((r) => {
  const cls = r.passed ? 'pass' : 'fail';
  const badge = r.passed ? '✅ PASS (0 vi phạm)' : `❌ FAIL (U1:${r.byRule['AAA-U1']} | U2:${r.byRule['AAA-U2']} | U3:${r.byRule['AAA-U3']} | U4:${r.byRule['AAA-U4']})`;
  const detailLines = (r.samples || []).map((s) => `<li><b>${esc(s.ruleId)}</b> [${esc((s.objects || []).join(' × '))}]: ${esc(s.measured)} (ngưỡng ${esc(s.threshold)})</li>`).join('');
  return `<section class="card ${cls}">
  <header>
    <div><strong>Seed #${r.seed}</strong> · ${esc(r.cargo.label)} · ${esc(r.beam.label)} · ${esc(r.context)} · <code>${esc(r.action)}</code></div>
    <span class="badge ${cls}">${badge}</span>
  </header>
  <div class="frames">
    <figure><img src="frames/${esc(r.frames.pre)}" loading="lazy"><figcaption>1. Trước sự cố (Pre)</figcaption></figure>
    <figure><img src="frames/${esc(r.frames.peak)}" loading="lazy"><figcaption>2. Đỉnh va chạm (Peak)</figcaption></figure>
    <figure><img src="frames/${esc(r.frames.settled)}" loading="lazy"><figcaption>3. Nằm yên +2s (Settled)</figcaption></figure>
  </div>
  ${detailLines ? `<ul class="issues">${detailLines}</ul>` : ''}
</section>`;
}).join('\n');

const html = `<!doctype html><html lang="vi"><head><meta charset="utf-8"><title>SafeLift3D v8.0 Chaos Contact Sheet [${esc(PHASE_TAG)}]</title>
<style>
body{margin:0;padding:18px;background:#0b1120;color:#e2e8f0;font-family:system-ui,Segoe UI,sans-serif}
h1{margin:0 0 6px;font-size:20px;color:#f8fafc} .meta{color:#94a3b8;font-size:13px;margin-bottom:16px}
.card{background:#111827;border:2px solid #334155;border-radius:10px;padding:12px;margin-bottom:16px}
.card.pass{border-color:#10b981} .card.fail{border-color:#ef4444;background:#1c1218}
.card header{display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:10px;font-size:13px}
.badge{padding:3px 9px;border-radius:999px;font-weight:700;font-size:12px}
.badge.pass{background:#064e3b;color:#6ee7b7} .badge.fail{background:#7f1d1d;color:#fecaca}
.frames{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}
figure{margin:0} img{width:100%;aspect-ratio:16/9;object-fit:cover;border-radius:6px;border:1px solid #334155;display:block}
figcaption{font-size:11px;color:#94a3b8;margin-top:4px;text-align:center}
.issues{margin:8px 0 0;padding-left:18px;font-size:12px;color:#fca5a5} code{background:#1e293b;padding:1px 5px;border-radius:4px;color:#fbbf24}
</style></head><body>
<h1>SafeLift3D v8.0 — Chaos Physics Contact Sheet [${esc(PHASE_TAG)}]</h1>
<div class="meta">Tổng: <b>${totals.seeds}</b> Seeds · ✅ PASS: <b>${totals.pass}</b> · ❌ FAIL: <b>${totals.fail}</b> · Seeds lỗi theo luật: AAA-U1=${totals.failByRule['AAA-U1']}, AAA-U2=${totals.failByRule['AAA-U2']}, AAA-U3=${totals.failByRule['AAA-U3']}, AAA-U4=${totals.failByRule['AAA-U4']} · Cập nhật: ${new Date().toISOString()}</div>
${cardsHtml}</body></html>`;
fs.writeFileSync(SHEET_HTML, html, 'utf8');

// 2. Write Markdown Audit Report with BEFORE vs AFTER vs HOLDOUT comparison
const phaseRows = ['BEFORE', 'AFTER', 'HOLDOUT', 'AFTER_V81', 'HOLDOUT_V81', 'FINAL_V81', 'HOLDOUT_FINAL_V81', 'FINAL_V82', 'SEALED_HOLDOUT_V82'].filter((k) => history[k]).map((k) => {
  const h = history[k].totals;
  return `| **${k}** | ${h.seeds} | ${h.pass} | ${h.fail} | ${h.failByRule['AAA-U1']} (${h['AAA-U1']}) | ${h.failByRule['AAA-U2']} (${h['AAA-U2']}) | ${h.failByRule['AAA-U3']} (${h['AAA-U3']}) | ${h.failByRule['AAA-U4']} (${h['AAA-U4']}) |`;
}).join('\n');

const seedRows = records.map((r) => {
  const topIssue = r.samples?.[0] ? `${r.samples[0].ruleId}: ${r.samples[0].measured}` : '—';
  const suspects = [...new Set((r.samples || []).flatMap((s) => s.files || []))].slice(0, 3).map((f) => `\`${path.basename(f)}\``).join(', ') || '—';
  return `| #${r.seed} | ${r.cargo.id} | ${r.beam.label} | ${r.context} | \`${r.action}\` | ${r.passed ? '✅ PASS' : '❌ FAIL'} | ${r.byRule['AAA-U1']} | ${r.byRule['AAA-U2']} | ${r.byRule['AAA-U3']} | ${r.byRule['AAA-U4']} | ${topIssue} | ${suspects} |`;
}).join('\n');

const md = `# SafeLift3D v8.0 — Chaos Physics Audit Report (BEFORE vs AFTER + Holdout)

- **Lượt ghi gần nhất:** \`${PHASE_TAG}\` (${new Date().toISOString()})
- **Contact Sheet 1920×1080:** \`artifacts/v81_chaos_sheets/contact_sheet.html\`
- **PageErrors:** ${pageErrors.length}

## 1. Bảng Đối Chiếu Tổng Hợp (Số Seed Lỗi & Tổng Mẫu Vi Phạm)

| Giai đoạn | Tổng Seed | ✅ PASS | ❌ FAIL | AAA-U1 (Xuyên khối N×N) | AAA-U2 (Cáp võng/Phình Ω) | AAA-U3 (Trọng lực/Teleport) | AAA-U4 (Vỡ cấu trúc thật) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
${phaseRows}

## 2. Chi Tiết Từng Seed — Lượt \`${PHASE_TAG}\`

| Seed | Hàng | Dầm | Bối cảnh | Chaos Action | Kết quả | U1 | U2 | U3 | U4 | Lỗi nổi bật | File nghi phạm |
| :---: | :--- | :--- | :--- | :--- | :---: | :---: | :---: | :---: | :---: | :--- | :--- |
${seedRows}
`;
fs.writeFileSync(AUDIT_MD, md, 'utf8');
console.log(`✅ [v80_contact_sheet_builder] [${PHASE_TAG}] ${totals.pass}/${totals.seeds} PASS, ${totals.fail} FAIL | U1=${totals.failByRule['AAA-U1']} U2=${totals.failByRule['AAA-U2']} U3=${totals.failByRule['AAA-U3']} U4=${totals.failByRule['AAA-U4']}`);
