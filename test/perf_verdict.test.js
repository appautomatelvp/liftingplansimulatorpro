// @purpose: Kiểm chứng cổng hiệu năng PASS/FAIL/INCONCLUSIVE: bảng luật thuần + 2 bài ĐỘT BIẾN bắt buộc — (i) chèn chi phí giả ~3 ms/khung phải ra FAIL, (ii) ép CPU bận thật phải ra INCONCLUSIVE (không PASS, không FAIL)
import { describe, it, expect } from 'vitest';
import os from 'node:os';
import { spawn } from 'node:child_process';
import {
  computePerfVerdict, exitCodeForVerdict, nextInconclusiveStreak, coefficientOfVariation,
  PERF_CALIB_MAX_RATIO, PERF_CV_MAX, PERF_DEFAULT_RUNS
} from '../scripts/perf/perf_verdict.mjs';
import { measureRepeated, summarizeFrameSamples, spinWallClockMs } from '../scripts/perf/perf_measure_harness.mjs';
import { runCalibrationKernel, measureCalibrationMs } from '../scripts/perf/perf_env_probe.mjs';
import { classifyBrowserPerf } from '../scripts/run_perf_browser.mjs';
import { resolveGateStatus, exitCodeForGateStatus, BROWSER_PERF_BASELINE } from '../scripts/perf/physics_report_writer.mjs';
import { HEAVY_BENCH_BUDGET_P95_MS } from '../scripts/v82_heavy_scene_benchmark.mjs';

const BUDGET = 4.0;

/** 1 lượt đo tổng hợp: mỗi khung = chi phí nền (đồng hồ thực) + chi phí giả chèn thêm; thời gian khung ĐO THẬT bằng performance.now(). */
function makeSpinFrameRunner({ baseMs, injectMs, frames = 60 }) {
  return async () => {
    const samples = [];
    for (let f = 0; f < frames; f++) {
      const t0 = performance.now();
      spinWallClockMs(baseMs);
      spinWallClockMs(injectMs);
      samples.push(performance.now() - t0);
    }
    return summarizeFrameSamples(samples);
  };
}

/** 1 lượt đo tính toán thật (vòng chuẩn rút gọn): chậm lại khi CPU bị tranh chấp hoặc chạy nhân chậm. */
function makeCpuFrameRunner({ rounds, frames = 30 }) {
  return async () => {
    const samples = [];
    for (let f = 0; f < frames; f++) {
      const t0 = performance.now();
      runCalibrationKernel(rounds);
      samples.push(performance.now() - t0);
    }
    return summarizeFrameSamples(samples);
  };
}

/** Tiến trình con chiếm CPU: 3 × số luồng logic worker thread quay vòng vô hạn. Trả về hàm dừng. */
function startCpuHog(threads) {
  const code = `const { Worker } = require('node:worker_threads');
for (let i = 0; i < ${threads}; i++) new Worker('for(;;){}', { eval: true });
setTimeout(() => process.stdout.write('ready\\n'), 400);`;
  const child = spawn(process.execPath, ['-e', code], { stdio: ['ignore', 'pipe', 'ignore'], windowsHide: true });
  const ready = new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('cpu hog không sẵn sàng sau 10s')), 10000);
    child.stdout.on('data', (d) => { if (String(d).includes('ready')) { clearTimeout(timer); resolve(); } });
    child.on('error', (err) => { clearTimeout(timer); reject(err); });
  });
  return { ready, stop: () => { try { child.kill('SIGKILL'); } catch (err) { console.error('❌ [perf_verdict.test - stopCpuHog]:', err); } } };
}

describe('Cổng hiệu năng — ngưỡng & luật phán quyết (thuần)', () => {
  it('ngưỡng ngân sách vẫn đúng 4.0 ms, giới hạn calib 1.3, CV 25%, N = 5 (cấm nới)', () => {
    expect(HEAVY_BENCH_BUDGET_P95_MS).toBe(4.0);
    expect(PERF_CALIB_MAX_RATIO).toBe(1.3);
    expect(PERF_CV_MAX).toBe(0.25);
    expect(PERF_DEFAULT_RUNS).toBe(5);
  });

  it('PASS khi trung vị p95 <= 4 ms, kể cả khi môi trường ồn', () => {
    expect(computePerfVerdict({ p95s: [2.8, 3.1, 3.2, 2.9, 3.0], calibRatios: [1, 1.05, 1.1, 1, 1], budgetMs: BUDGET }).verdict).toBe('PASS');
    const noisy = computePerfVerdict({ p95s: [2.8, 9.1, 3.2, 2.9, 3.0], calibRatios: [2.4, 2.1, 2.6, 2.2, 2.0], budgetMs: BUDGET });
    expect(noisy.verdict).toBe('PASS');
    expect(noisy.envClean).toBe(false);
  });

  it('luật 2b: cả 5 lượt chậm ĐỒNG ĐỀU + calib gần 1 → FAIL, không được hạ xuống INCONCLUSIVE', () => {
    const v = computePerfVerdict({ p95s: [5.9, 6.1, 6.0, 5.8, 6.2], calibRatios: [1.02, 0.99, 1.05, 1.01, 1.0], budgetMs: BUDGET });
    expect(v.verdict).toBe('FAIL');
    expect(exitCodeForVerdict(v.verdict)).toBe(1);
  });

  it('INCONCLUSIVE khi calib > 1.3, khi CV > 25%, hoặc khi chưa có baseline — exit code 2', () => {
    const slowMachine = computePerfVerdict({ p95s: [11.9, 12.0, 11.5, 12.2, 11.8], calibRatios: [2.4, 2.5, 2.3, 2.6, 2.4], budgetMs: BUDGET });
    const jittery = computePerfVerdict({ p95s: [3.0, 14.4, 4.5, 12.0, 4.2], calibRatios: [1.1, 1.2, 1.0, 1.1, 1.0], budgetMs: BUDGET });
    const noBaseline = computePerfVerdict({ p95s: [6, 6, 6, 6, 6], calibRatios: [null, null, null, null, null], budgetMs: BUDGET });
    for (const v of [slowMachine, jittery, noBaseline]) {
      expect(v.verdict).toBe('INCONCLUSIVE');
      expect(exitCodeForVerdict(v.verdict)).toBe(2);
    }
    expect(coefficientOfVariation([3.0, 14.4, 4.5, 12.0, 4.2])).toBeGreaterThan(PERF_CV_MAX);
  });

  it('3 lần INCONCLUSIVE liên tiếp cùng commit → bắt buộc xử lý môi trường; đổi commit hoặc có kết luận rõ → đếm lại', () => {
    let s = null;
    for (let i = 0; i < 3; i++) s = nextInconclusiveStreak(s, 'abc1234', 'INCONCLUSIVE');
    expect(s.streak).toBe(3);
    expect(s.requiresEnvironmentAction).toBe(true);
    expect(nextInconclusiveStreak(s, 'def5678', 'INCONCLUSIVE').streak).toBe(1);
    expect(nextInconclusiveStreak(s, 'abc1234', 'PASS').streak).toBe(0);
  });

  it('trạng thái cổng tổng: INCONCLUSIVE không bao giờ ra exit 0 trừ khi ghi đè thủ công đã được chấp nhận', () => {
    const base = { contractOk: true, vitestOk: true, coverageOk: true };
    expect(exitCodeForGateStatus(resolveGateStatus({ ...base, perf: { verdict: 'INCONCLUSIVE', override: { accepted: false } } }))).toBe(2);
    expect(resolveGateStatus({ ...base, perf: { verdict: 'INCONCLUSIVE', override: { accepted: true } } })).toBe('INCONCLUSIVE_OVERRIDDEN');
    expect(resolveGateStatus({ ...base, vitestOk: false, perf: { verdict: 'PASS', override: { accepted: false } } })).toBe('FAIL');
  });

  it('Chromium: JSON cũ hơn lúc bắt đầu chạy → "CHƯA ĐO" (không chép số cũ); baseline 52.2 / 29.9', () => {
    expect(BROWSER_PERF_BASELINE).toMatchObject({ avgFps: 52.2, p5Fps: 29.9 });
    const fps = { avgFps: 60, p5Fps: 40 };
    expect(classifyBrowserPerf({ fps, startedAtMs: 2000, fileMtimeMs: 1000 }).status).toBe('CHƯA ĐO');
    expect(classifyBrowserPerf({ fps, startedAtMs: 1000, fileMtimeMs: 2000 }).status).toBe('KHÔNG XẤU HƠN BASELINE');
    expect(classifyBrowserPerf({ fps: { avgFps: 52.1, p5Fps: 31 }, startedAtMs: 1000, fileMtimeMs: 2000 }).status).toBe('XẤU HƠN BASELINE');
  });
});

describe('Cổng hiệu năng — bài ĐỘT BIẾN (đo thật qua khung đo lặp chuẩn)', () => {
  it('(i) chèn chi phí giả ~3 ms/khung vào khung hình khỏe ~2 ms → FAIL (đối chứng không chèn → PASS)', async () => {
    // Môi trường được cố định là SẠCH (calib = 1.00) để cô lập đúng 1 biến: "code chậm thêm 3 ms/khung". Thời gian khung là đo thật.
    const cleanEnv = { calibProbe: () => 1, baselineCalibMs: 1, runs: 5, warmupRuns: 1 };
    const control = await measureRepeated({ ...cleanEnv, runOnce: makeSpinFrameRunner({ baseMs: 2.0, injectMs: 0 }) });
    const mutant = await measureRepeated({ ...cleanEnv, runOnce: makeSpinFrameRunner({ baseMs: 2.0, injectMs: 3.0 }) });
    const vc = computePerfVerdict({ p95s: control.p95s, calibRatios: control.calibRatios, budgetMs: BUDGET });
    const vm = computePerfVerdict({ p95s: mutant.p95s, calibRatios: mutant.calibRatios, budgetMs: BUDGET });
    expect(vc.verdict, JSON.stringify(vc)).toBe('PASS');
    expect(vm.verdict, JSON.stringify(vm)).toBe('FAIL');
    expect(vm.medianP95).toBeGreaterThanOrEqual(5.0);
  }, 20000);

  it('(ii) ép CPU bận thật (3 × số luồng worker quay vòng) → INCONCLUSIVE, không PASS, không FAIL', async () => {
    const quiet = Array.from({ length: 12 }, () => runCalibrationKernel());
    const baselineCalibMs = Math.min(...quiet); // baseline = giá trị nhỏ nhất của nhiều lượt (giống perf:baseline)
    const rounds = Math.max(20, Math.round(160 * (3.0 / baselineCalibMs))); // khung ~3 ms khi máy rảnh (< 4 ms)
    const hog = startCpuHog(os.cpus().length * 3);
    try {
      await hog.ready;
      const m = await measureRepeated({
        runOnce: makeCpuFrameRunner({ rounds }), runs: 5, warmupRuns: 1,
        calibProbe: () => measureCalibrationMs(8), baselineCalibMs
      });
      const v = computePerfVerdict({ p95s: m.p95s, calibRatios: m.calibRatios, budgetMs: BUDGET });
      expect(v.verdict, JSON.stringify({ v, runs: m.runs })).toBe('INCONCLUSIVE');
      expect(v.verdict).not.toBe('PASS');
      expect(v.verdict).not.toBe('FAIL');
      expect(v.calibRatio).toBeGreaterThan(PERF_CALIB_MAX_RATIO);
    } finally { hog.stop(); }
  }, 30000);
});
