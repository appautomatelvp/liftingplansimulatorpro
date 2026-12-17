// @purpose: Logic thuần (0 IO) phán quyết cổng hiệu năng PASS / FAIL / INCONCLUSIVE từ N lượt đo p95 + tỉ số calib môi trường; KHÔNG đổi ngưỡng 4.0 ms
//
// ── VÌ SAO CHỌN calib <= 1.3 ─────────────────────────────────────────────────
// calib = (thời gian vòng tính chuẩn lúc đo) / (giá trị NHỎ NHẤT đã ghi trên máy rảnh, cùng CPU + power plan).
//  (1) Nhiễu tự nhiên của vòng tính chuẩn trên máy rảnh đo được ~5–12% (Pha 0.1: 3 lượt sạch p95 2.839 / 3.192 / 3.200 ms).
//      1.3 ≈ 3 lần mức nhiễu đó → máy rảnh gần như không bao giờ vượt.
//  (2) Chế độ "máy chậm" thực tế quan sát được (Pha 0.1 lượt 1: mọi bài chậm đều ×2.4–2.7; nhân tiết kiệm điện của CPU lai
//      chậm hơn nhân hiệu năng ×1.5–2) đều > 1.5 → 1.3 nằm dưới mức chậm nhỏ nhất đã thấy, nên vẫn bắt được.
//      Đo thực tế Pha 0.1b (Core Ultra 5 225H, Balanced, máy gần rảnh, CPU app khác 8–16%): cùng 1 vòng chuẩn dao động
//      4.9 → 57 ms trong vài phút (tầng nhanh ~4.9–6 ms, baseline min 4.86 ms). 1.3 × 4.86 ≈ 6.3 ms → chỉ tầng nhanh là "sạch".
//  (3) Biên ngân sách: p95 khỏe trên máy rảnh ≈ 2.9 ms; 4.0 / 2.9 ≈ 1.38. Nếu môi trường chậm hơn 1.3× thì một bản build
//      KHỎE cũng có thể vượt 4 ms chỉ vì môi trường → không đủ cơ sở kết tội code → INCONCLUSIVE.
// ── VÌ SAO CHỌN CV <= 25% ───────────────────────────────────────────────────
// CV = độ lệch chuẩn / trung bình của N giá trị p95 (mỗi lượt dựng world mới).
//  Các lượt sạch lịch sử (2.899 / 3.192 / 3.200 / 3.219 / 3.35 / 3.699 ms) có CV ≈ 8–11%. 25% ≈ 2–3 lần mức đó.
//  Code chậm thật (hồi quy) làm MỌI lượt chậm đồng đều → CV thấp. Nhiễu chen ngang (app khác giật CPU) làm vài lượt vọt lên → CV cao.
// ── QUY TẮC CHỐNG HẠ CẤP (điều chỉnh 2b của Founder) ─────────────────────────
//  Nếu cả N lượt đều chậm đồng đều (CV <= 25%) VÀ calib gần 1 (<= 1.3) → BẮT BUỘC FAIL, cấm hạ xuống INCONCLUSIVE.
//  INCONCLUSIVE không bao giờ được tính là PASS. PASS chỉ khi trung vị p95 <= ngưỡng (kể cả khi môi trường ồn: đạt dù bị bất lợi).

export const PERF_CALIB_MAX_RATIO = 1.3;
export const PERF_CV_MAX = 0.25;
export const PERF_DEFAULT_RUNS = 5;
export const PERF_INCONCLUSIVE_STREAK_LIMIT = 3;
export const PERF_EXIT_CODES = Object.freeze({ PASS: 0, FAIL: 1, INCONCLUSIVE: 2 });

export function median(values) {
  const a = (values || []).filter((v) => Number.isFinite(v)).slice().sort((x, y) => x - y);
  if (!a.length) return NaN;
  const m = Math.floor(a.length / 2);
  return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2;
}

export function coefficientOfVariation(values) {
  const a = (values || []).filter((v) => Number.isFinite(v));
  if (a.length < 2) return 0;
  const mean = a.reduce((s, v) => s + v, 0) / a.length;
  if (mean <= 0) return 0;
  const variance = a.reduce((s, v) => s + (v - mean) ** 2, 0) / (a.length - 1);
  return Math.sqrt(variance) / mean;
}

/**
 * @param {{ p95s: number[], calibRatios: (number|null)[], budgetMs: number }} input
 * @returns {{ verdict: 'PASS'|'FAIL'|'INCONCLUSIVE', medianP95: number, cv: number, calibRatio: number|null, envClean: boolean, reasons: string[] }}
 */
export function computePerfVerdict({ p95s, calibRatios, budgetMs }) {
  if (!Number.isFinite(budgetMs) || budgetMs <= 0) throw new Error('budgetMs không hợp lệ');
  if (!Array.isArray(p95s) || !p95s.length || p95s.some((v) => !Number.isFinite(v))) throw new Error('p95s rỗng hoặc có giá trị không hợp lệ');
  const medianP95 = +median(p95s).toFixed(3);
  const cv = +coefficientOfVariation(p95s).toFixed(4);
  const validCalib = (calibRatios || []).filter((v) => Number.isFinite(v));
  const calibRatio = validCalib.length === p95s.length ? +median(validCalib).toFixed(3) : null;
  const calibOk = calibRatio !== null && calibRatio <= PERF_CALIB_MAX_RATIO;
  const cvOk = cv <= PERF_CV_MAX;
  const envClean = calibOk && cvOk;
  const reasons = [];

  if (medianP95 <= budgetMs) {
    reasons.push(`trung vị p95 ${medianP95} ms <= ${budgetMs} ms`);
    if (!envClean) reasons.push('môi trường ồn nhưng vẫn đạt → PASS (đạt dù bị bất lợi)');
    return { verdict: 'PASS', medianP95, cv, calibRatio, envClean, reasons };
  }
  reasons.push(`trung vị p95 ${medianP95} ms > ${budgetMs} ms`);
  if (envClean) {
    reasons.push(`môi trường sạch (calib ${calibRatio} <= ${PERF_CALIB_MAX_RATIO}, CV ${(cv * 100).toFixed(1)}% <= ${PERF_CV_MAX * 100}%) → chậm đồng đều là do CODE → FAIL`);
    return { verdict: 'FAIL', medianP95, cv, calibRatio, envClean, reasons };
  }
  if (calibRatio === null) reasons.push('chưa có baseline calib cho CPU + power plan này → không xác định được môi trường');
  else if (!calibOk) reasons.push(`máy chậm/bận: calib ${calibRatio} > ${PERF_CALIB_MAX_RATIO}`);
  if (!cvOk) reasons.push(`các lượt dao động mạnh: CV ${(cv * 100).toFixed(1)}% > ${PERF_CV_MAX * 100}%`);
  return { verdict: 'INCONCLUSIVE', medianP95, cv, calibRatio, envClean, reasons };
}

export function exitCodeForVerdict(verdict) {
  const code = PERF_EXIT_CODES[verdict];
  if (code === undefined) throw new Error(`verdict lạ: ${verdict}`);
  return code;
}

/** Đếm số lần INCONCLUSIVE liên tiếp trên CÙNG commit (đổi commit hoặc có kết luận rõ → đếm lại từ 0). */
export function nextInconclusiveStreak(prevState, commit, verdict) {
  const sameCommit = prevState && prevState.commit === commit;
  const streak = verdict === 'INCONCLUSIVE' ? (sameCommit ? (Number(prevState.streak) || 0) + 1 : 1) : 0;
  return { commit, streak, lastVerdict: verdict, requiresEnvironmentAction: streak >= PERF_INCONCLUSIVE_STREAK_LIMIT };
}
