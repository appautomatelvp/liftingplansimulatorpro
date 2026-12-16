// @purpose: Dựng nội dung auto_memory/physics_report.md: đầu báo cáo ghi commit + trạng thái cổng (dòng máy đọc được cho guard chống commit báo cáo FAIL/cũ) + máy/power plan/sạc/calib/N + bảng N lượt; Chromium KHÔNG thuộc báo cáo này
export const BROWSER_PERF_BASELINE = Object.freeze({ avgFps: 52.2, p5Fps: 29.9, source: 'Pha 5F v8.2 — Chromium Intel Arc 1920×1080, workers=1 (2026-12-15)' });

/** Trạng thái tổng của cổng test:physics: FAIL nếu bất kỳ cổng chức năng nào trượt; còn lại theo verdict hiệu năng. */
export function resolveGateStatus({ contractOk, vitestOk, coverageOk, perf }) {
  if (!contractOk || !vitestOk || !coverageOk) return 'FAIL';
  if (perf.override?.accepted) return 'INCONCLUSIVE_OVERRIDDEN';
  return perf.verdict;
}

export function exitCodeForGateStatus(status) {
  return { PASS: 0, INCONCLUSIVE_OVERRIDDEN: 0, FAIL: 1, INCONCLUSIVE: 2 }[status] ?? 1;
}

const STATUS_LABEL = {
  PASS: '**✅ PASS**',
  FAIL: '**❌ FAIL**',
  INCONCLUSIVE: '**⚠️ INCONCLUSIVE** (không kết luận được — KHÔNG tính là PASS, vẫn chặn merge)',
  INCONCLUSIVE_OVERRIDDEN: '**⚠️ INCONCLUSIVE — GHI ĐÈ THỦ CÔNG** (đã log tại `auto_memory/PERF_GATE_OVERRIDES.md`)'
};

export function buildPhysicsReportMarkdown({ status, totalSec, contractOk, vJson, catalogCov, l3BaseCaseCount, perf, l0Rows }) {
  const p = perf;
  const runRows = p.runs.map((r) => `| ${r.run} | ${r.p50} | ${r.p95} | ${r.maxMs} | ${r.calibRatio ?? '—'} | ${r.otherCpuPct ?? '—'} |`).join('\n');
  const warmTxt = p.warmups.map((w) => `p95 = ${w.p95} ms`).join(', ');
  const baseTxt = p.baseline.entry
    ? `\`${p.baseline.entry.calibMinMs} ms\` (khóa \`${p.baseline.key}\`, ghi ${p.baseline.entry.recordedAt})`
    : `**CHƯA CÓ** — ${p.baseline.missingReason}`;
  const streakTxt = p.streak ? `\`${p.streak.streak}\` lần INCONCLUSIVE liên tiếp trên commit này (giới hạn ${p.limits.streakLimit})` : '—';
  const envAlarm = p.streak?.requiresEnvironmentAction
    ? `\n> ⛔ **${p.streak.streak} lần INCONCLUSIVE liên tiếp trên cùng commit — PHẢI XỬ LÝ MÔI TRƯỜNG** (đóng ứng dụng nặng, cắm sạc, kiểm tra power plan, chạy \`npm run perf:baseline\`) trước khi đo tiếp.\n`
    : '';
  return `<!-- physics-gate: status=${status} commit=${p.commit} generated=${new Date().toISOString()} -->
# BÁO CÁO KIỂM ĐỊNH VẬT LÝ TỰ ĐỘNG — SAFELIFT3D (\`npm run test:physics\`)

- **Commit:** \`${p.commit}\` · **Trạng thái cổng:** ${STATUS_LABEL[status] || status}
- **Ngày xuất:** ${new Date().toISOString()} · **Tổng thời gian:** \`${totalSec} s\`
- **Máy đo:** \`${p.identity.cpuModel}\` (${p.identity.logicalCores} luồng) · **Power plan:** \`${p.identity.powerPlan}\` · **Nguồn điện:** \`${p.identity.powerSource}\` · Node \`${p.identity.node}\`
- **Baseline calib:** ${baseTxt} · **calib (trung vị N lượt):** \`${p.calibRatio ?? '—'}\` (giới hạn \`<= ${p.limits.calibMax}\`) · **CV p95:** \`${(p.cv * 100).toFixed(1)}%\` (giới hạn \`<= ${p.limits.cvMax * 100}%\`) · **N:** \`${p.limits.n}\` (+ warm-up bỏ: ${warmTxt})
- **Bộ đếm:** ${streakTxt}
${envAlarm}
## 1. Cổng chức năng
- **Physics Contracts:** ${contractOk ? `\`${catalogCov.totalContracts}/${catalogCov.totalContracts}\` hợp lệ` : '**❌ FAIL**'}
- **Headless Truth Pyramid (L0–L4):** \`${vJson.numPassedTests}/${vJson.numTotalTests}\` PASS · \`${vJson.numFailedTests}\` FAIL
- **Pairwise L3.2 chạy vật lý thật:** \`${l3BaseCaseCount}\` ca (nằm trong L0–L4 ở trên). Covering-array mở rộng theo catalog: \`${catalogCov.expandedCaseCount}\` ca · \`${catalogCov.coveragePct}%\` phủ 2-wise — **chỉ tính độ phủ tổ hợp, chưa chạy vật lý** (${catalogCov.expandedCaseCount - l3BaseCaseCount} ca chứa hàng dự án mở rộng chưa có mô hình headless).

## 2. Ngân sách hiệu năng cảnh nặng (180 frames @ 1/60 s, substeps = 8, ngưỡng \`<= ${p.budgetMs} ms/frame\` — KHÔNG ĐỔI)
- **Cảnh:** \`${p.meta?.bodies}\` bodies, \`${p.meta?.joints}\` joints — ${p.meta?.description}
- **Kết luận:** **${p.verdict}** · trung vị p95 = \`${p.medianP95} ms\` — ${p.reasons.join('; ')}${p.injectFrameCostMs > 0 ? `\n- ⚠️ **CHẾ ĐỘ ĐỘT BIẾN** (chèn ${p.injectFrameCostMs} ms/khung) — không phải số đo thật` : ''}

| Lượt | p50 (ms) | p95 (ms) | max (ms) | calib | CPU app khác (%) |
| :---: | :---: | :---: | :---: | :---: | :---: |
${runRows}

- **Chromium 1920×1080:** không thuộc \`test:physics\`. Đo riêng bằng \`npm run test:perf:browser\` trước khi merge (chế độ theo dõi, không chặn; baseline hiện tại \`avg ${BROWSER_PERF_BASELINE.avgFps} FPS / p5 ${BROWSER_PERF_BASELINE.p5Fps} FPS\`) → kết quả tại \`auto_memory/perf_browser_report.md\`.

## 3. Bảng Luật Giải Tích L0 (9 Benchmark Thuần SI)
| Bài kiểm chứng giải tích | Kết quả | Thời gian |
| :--- | :---: | :---: |
${l0Rows}

## 4. Lệnh tái hiện 1 chạm (\`npm run replay <id>\`)
| Case ID | Mô tả kịch bản |
| :--- | :--- |
| \`seed-8\` | 22G1 khóa 4 gù + nhấc thử (kiểm chống nổ Baumgarte & UFO) |
| \`seed-20\` | 42P3 Flat Rack + 11.60m OOG đứt 2 cáp (kiểm xuyên vách <= 12 mm) |
| \`seed-21\` | 22T6 khóa 2 gù FL+FR (kiểm chống cắt xuyên sàn moóc <= 12 mm) |
| \`ca-1\` | Pairwise Covering-Array tổ hợp đầu tiên (Mulberry32 seed 8101) |
| \`holdout-1\` | Holdout ẩn: 22G1 + Modular Spreader + gió bão mưa ướt |
`;
}
