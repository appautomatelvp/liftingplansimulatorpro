// @purpose: Khung đo lặp chuẩn cho cổng hiệu năng: warm-up cấp tiến trình (bỏ kết quả) + N lượt độc lập, đo calib trước/sau mỗi lượt, trả p95/calib từng lượt để phán quyết
import { performance } from 'node:perf_hooks';

/** p50/p95/max từ mảng thời gian khung (ms) — cùng công thức chỉ số với benchmark v8.2 (floor(n*q)). */
export function summarizeFrameSamples(samples) {
  const s = samples.slice().sort((a, b) => a - b);
  if (!s.length) throw new Error('không có mẫu khung hình');
  return {
    p50: +s[Math.floor(s.length * 0.50)].toFixed(3),
    p95: +s[Math.floor(s.length * 0.95)].toFixed(3),
    maxMs: +s[s.length - 1].toFixed(3)
  };
}

/**
 * @param {object} o
 * @param {() => Promise<{p50:number,p95:number,maxMs:number}>} o.runOnce  1 lượt đo hoàn chỉnh (dựng world mới → đo → dispose)
 * @param {number} [o.runs=5]          số lượt tính điểm
 * @param {number} [o.warmupRuns=1]    số lượt khởi động cấp tiến trình (JIT/WASM tier-up, CPU tăng xung) — BỎ kết quả
 * @param {() => number} o.calibProbe  trả ms vòng tính chuẩn tại thời điểm gọi
 * @param {number|null} o.baselineCalibMs  baseline calib (min, máy rảnh) — null nếu chưa có
 * @param {() => (() => number|null)} [o.createCpuSampler]  tạo bộ đo % CPU app khác (tham khảo)
 */
export async function measureRepeated({ runOnce, runs = 5, warmupRuns = 1, calibProbe, baselineCalibMs, createCpuSampler = null }) {
  if (typeof runOnce !== 'function' || typeof calibProbe !== 'function') throw new Error('measureRepeated: thiếu runOnce/calibProbe');
  const tStart = performance.now();
  const warmups = [];
  for (let w = 0; w < warmupRuns; w++) warmups.push(await runOnce());
  const results = [];
  for (let r = 0; r < runs; r++) {
    const sampler = createCpuSampler ? createCpuSampler() : null;
    const calibPreMs = calibProbe();
    const res = await runOnce();
    const calibPostMs = calibProbe();
    const worst = Math.max(calibPreMs, calibPostMs);
    results.push({
      run: r + 1, p50: res.p50, p95: res.p95, maxMs: res.maxMs,
      calibPreMs: +calibPreMs.toFixed(3), calibPostMs: +calibPostMs.toFixed(3),
      calibRatio: Number.isFinite(baselineCalibMs) && baselineCalibMs > 0 ? +(worst / baselineCalibMs).toFixed(3) : null,
      otherCpuPct: sampler ? sampler() : null
    });
  }
  return {
    warmups: warmups.map((w) => ({ p50: w.p50, p95: w.p95, maxMs: w.maxMs })),
    runs: results,
    p95s: results.map((x) => x.p95),
    calibRatios: results.map((x) => x.calibRatio),
    elapsedSec: +((performance.now() - tStart) / 1000).toFixed(2)
  };
}

/** Chiếm CPU đúng `ms` mili-giây theo đồng hồ thực (dùng cho bài đột biến chèn chi phí giả). */
export function spinWallClockMs(ms) {
  if (!(ms > 0)) return;
  const end = performance.now() + ms;
  while (performance.now() < end) { /* busy-wait có chủ đích */ }
}
