// @purpose: Đối chiếu Chaos Fuzzer trên HEAD với mốc FINAL_V82 (từng seed: đổi trạng thái, độ xuyên max, số mẫu U1/U3) + bảng riêng các ca theo dõi; ghi mục có commit hash vào auto_memory/CHAOS_PHYSICS_AUDIT_V80.md (không đụng các mục cũ)
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const SHARDS = path.join(ROOT, 'artifacts', 'v81_chaos_sheets', 'shards');
const AUDIT_MD = path.join(ROOT, 'auto_memory', 'CHAOS_PHYSICS_AUDIT_V80.md');
const START = '<!-- V90_HEAD_COMPARE:START -->', END = '<!-- V90_HEAD_COMPARE:END -->';
const WATCH_PAIR = ['Corner_Castings_Mesh_c000', '01_eu_cabover_4x2_standard_2_low_r'];

const arg = (k, d = '') => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d;
const esc = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export function loadPhase(tag) {
  if (!fs.existsSync(SHARDS)) return [];
  const rx = new RegExp(`^shard_${esc(tag)}_\\d+\\.json$`);
  return fs.readdirSync(SHARDS).filter((f) => rx.test(f))
    .flatMap((f) => JSON.parse(fs.readFileSync(path.join(SHARDS, f), 'utf8')).records || [])
    .sort((a, b) => a.seed - b.seed);
}

/** Độ xuyên max (mm) đọc từ các mẫu AAA-U1 đã lưu (shard giữ tối đa 8 mẫu khác nhau/seed → là giá trị max TRONG MẪU). */
export function maxPenMm(rec) {
  const vals = (rec?.samples || []).filter((s) => s.ruleId === 'AAA-U1')
    .map((s) => Number(String(s.measured || '').match(/pen=([\d.]+)mm/)?.[1])).filter(Number.isFinite);
  return vals.length ? Math.max(...vals) : 0;
}

const st = (r) => (!r ? '—' : (r.passed ? '✅' : '❌'));
const u = (r, k) => (r ? Number(r.byRule?.[k]) || 0 : '—');
const top = (r) => (r?.samples?.[0] ? `${r.samples[0].ruleId}: ${String(r.samples[0].measured).slice(0, 90)}` : '—');
function transition(a, b) {
  if (!a || !b) return 'thiếu dữ liệu';
  if (a.passed && !b.passed) return '🔴 xanh→đỏ';
  if (!a.passed && b.passed) return '🟢 đỏ→xanh';
  return a.passed ? 'giữ xanh' : 'giữ đỏ';
}
const row = (seed, a, b) => `| #${seed} | ${b?.cargo?.id ?? a?.cargo?.id} | ${b?.beam?.label ?? a?.beam?.label} | ${b?.context ?? a?.context} | \`${b?.action ?? a?.action}\` | ${st(a)} → ${st(b)} | ${transition(a, b)} | ${maxPenMm(a)} → ${maxPenMm(b)} | ${u(a, 'AAA-U1')} → ${u(b, 'AAA-U1')} | ${u(a, 'AAA-U3')} → ${u(b, 'AAA-U3')} | ${top(b)} |`;
const HEADER = '| Seed | Hàng | Dầm | Bối cảnh | Action | FINAL_V82 → HEAD | Đổi trạng thái | Xuyên max (mm) | Mẫu U1 | Mẫu U3 | Lỗi nổi bật HEAD |\n| :---: | :--- | :--- | :--- | :--- | :---: | :--- | :---: | :---: | :---: | :--- |';

function summarize(recs) {
  const s = { n: recs.length, pass: 0, u1: 0, u3: 0, u1Seeds: 0, u3Seeds: 0 };
  for (const r of recs) { if (r.passed) s.pass++; const a = u(r, 'AAA-U1'), c = u(r, 'AAA-U3'); s.u1 += a; s.u3 += c; if (a) s.u1Seeds++; if (c) s.u3Seeds++; }
  return s;
}

function main() {
  const commit = arg('commit', 'unknown'), headTag = arg('head'), r2Tag = arg('r2');
  const base = loadPhase('FINAL_V82'), head = loadPhase(headTag), r2 = r2Tag ? loadPhase(r2Tag) : [];
  const sealed = loadPhase('SEALED_HOLDOUT_V82');
  if (!base.length || !head.length) { console.error(`❌ [v90_fuzzer_compare]: thiếu shard (FINAL_V82=${base.length}, ${headTag}=${head.length})`); process.exit(1); }
  const byA = new Map(base.map((r) => [r.seed, r])), byB = new Map(head.map((r) => [r.seed, r]));
  const seeds = [...new Set([...byA.keys(), ...byB.keys()])].sort((x, y) => x - y);
  const sa = summarize(base), sb = summarize(head);
  const flips = seeds.filter((s) => byA.get(s)?.passed !== byB.get(s)?.passed);
  const drift = r2.length ? head.filter((r) => { const o = r2.find((x) => x.seed === r.seed); return !o || o.passed !== r.passed || JSON.stringify(o.byRule) !== JSON.stringify(r.byRule); }).map((r) => r.seed) : null;

  const stsWind = seeds.filter((s) => { const r = byB.get(s) || byA.get(s); return r.beam.label === 'STS_Direct' && r.action === 'wind_gust_eccentric_cog'; });
  const pairHit = (x) => WATCH_PAIR.every((p) => String(x.measured || '').includes(p));
  const hasPair = (r) => (r?.samples || []).some(pairHit);
  const pairRows = [...base.map((r) => ['FINAL_V82', r]), ...head.map((r) => ['HEAD', r]), ...sealed.map((r) => ['SEALED_HOLDOUT_V82', r])]
    .filter(([, r]) => hasPair(r))
    .map(([ph, r]) => { const m = r.samples.filter(pairHit).map((x) => x.measured).join(' · '); return `| ${ph} | #${r.seed} | ${r.cargo.id} / ${r.beam.label} / ${r.context} / \`${r.action}\` | ${st(r)} | ${m} |`; });
  const holdRows = [204, 219].map((s) => row(s, sealed.find((r) => r.seed === s), loadPhase(`${headTag}_H${s}`)[0]));
  const l3 = arg('l3', '');

  const md = `${START}
## 5. Đối chiếu Chaos Fuzzer trên HEAD \`${commit}\` với \`FINAL_V82\` (Pha 0.2 Bước 1 — CHƯA sửa gì)

- **Commit đo:** \`${commit}\` (src/ sạch) · **Ngày:** ${new Date().toISOString()} · **Lượt HEAD:** \`${headTag}\`${r2Tag ? ` + chạy lại \`${r2Tag}\`` : ''} · Oracle/Fuzzer & ngưỡng: KHÔNG đổi
- **Tổng hợp:** FINAL_V82 \`${sa.pass}/${sa.n}\` PASS (U1: ${sa.u1Seeds} seed/${sa.u1} mẫu · U3: ${sa.u3Seeds} seed/${sa.u3} mẫu) → HEAD \`${sb.pass}/${sb.n}\` PASS (U1: ${sb.u1Seeds} seed/${sb.u1} mẫu · U3: ${sb.u3Seeds} seed/${sb.u3} mẫu)
- **Đổi trạng thái:** ${flips.length ? flips.map((s) => `#${s} ${transition(byA.get(s), byB.get(s))}`).join(', ') : 'không có'}
- **Tất định HEAD (chạy 2 lần):** ${drift === null ? 'chưa chạy lại' : (drift.length ? `LỆCH ở ${drift.map((s) => `#${s}`).join(', ')}` : `0/${head.length} seed lệch`)}
- **Pairwise L3.2 (headless):** ${l3 || '—'}
- **Ghi chú:** "Xuyên max" lấy từ các mẫu AAA-U1 shard lưu (tối đa 8 mẫu khác nhau/seed), có thể thấp hơn đỉnh tuyệt đối.

${HEADER}
${seeds.map((s) => row(s, byA.get(s), byB.get(s))).join('\n')}

### 5.1 STS_Direct × wind_gust_eccentric_cog
${HEADER}
${stsWind.map((s) => row(s, byA.get(s), byB.get(s))).join('\n')}

### 5.2 Cặp \`${WATCH_PAIR.join(' × ')}\` (mọi lượt có xuất hiện cặp này trong mẫu)
| Lượt | Seed | Kịch bản | Kết quả | Mẫu đo của cặp |
| :--- | :---: | :--- | :---: | :--- |
${pairRows.join('\n') || '| — | — | — | — | không xuất hiện |'}

### 5.3 Sealed holdout #204, #219 (chạy lại RIÊNG 2 seed đã công khai tên; 22 seed niêm phong còn lại KHÔNG chạy)
${HEADER.replace('FINAL_V82 → HEAD', 'SEALED_V82 → HEAD')}
${holdRows.join('\n')}
${END}`;

  const cur = fs.existsSync(AUDIT_MD) ? fs.readFileSync(AUDIT_MD, 'utf8') : '';
  const next = cur.includes(START) ? cur.replace(new RegExp(`${esc(START)}[\\s\\S]*?${esc(END)}`), md) : `${cur.trimEnd()}\n\n${md}\n`;
  fs.writeFileSync(AUDIT_MD, next, 'utf8');
  console.log(`✅ [v90_fuzzer_compare] FINAL_V82 ${sa.pass}/${sa.n} → HEAD ${sb.pass}/${sb.n} · đổi trạng thái: ${flips.length} · lệch tất định: ${drift === null ? 'n/a' : drift.length}`);
}

main();
