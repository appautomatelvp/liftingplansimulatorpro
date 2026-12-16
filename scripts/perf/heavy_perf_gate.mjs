// @purpose: Điều phối cổng hiệu năng cảnh nặng: định danh máy + baseline calib + warm-up + trung vị N=5 lượt + phán quyết PASS/FAIL/INCONCLUSIVE + đếm INCONCLUSIVE liên tiếp + ghi đè thủ công có log (ngưỡng giữ nguyên 4.0 ms)
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execSync } from 'node:child_process';
import { runHeavyScenePerformanceBenchmark, HEAVY_BENCH_BUDGET_P95_MS } from '../v82_heavy_scene_benchmark.mjs';
import { readMachineIdentity, lookupBaseline, measureCalibrationMs, createOtherProcessCpuSampler } from './perf_env_probe.mjs';
import { measureRepeated } from './perf_measure_harness.mjs';
import { computePerfVerdict, exitCodeForVerdict, PERF_DEFAULT_RUNS, PERF_CALIB_MAX_RATIO, PERF_CV_MAX, PERF_INCONCLUSIVE_STREAK_LIMIT } from './perf_verdict.mjs';
import { createPerfGateStateStore } from './perf_gate_state.mjs';

export function readGitCommit(root) {
  try {
    const hash = execSync('git rev-parse --short HEAD', { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
    const dirty = execSync('git status --porcelain -- src scripts test', { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
    return { hash, dirty: Boolean(dirty) };
  } catch (err) { console.error('❌ [heavy_perf_gate - readGitCommit]: không đọc được git', err?.message || err); return { hash: 'unknown', dirty: true }; }
}

/**
 * @param {{ root: string, runs?: number, injectFrameCostMs?: number, persistState?: boolean, overrideReason?: string }} o
 */
export async function runHeavyPerfGate({ root, runs = PERF_DEFAULT_RUNS, injectFrameCostMs = 0, persistState = true, overrideReason = '' }) {
  const identity = readMachineIdentity();
  const baseline = lookupBaseline(identity);
  const git = readGitCommit(root);
  const commitLabel = git.dirty ? `${git.hash}+dirty` : git.hash;
  let meta = null;
  const runOnce = async () => {
    const r = await runHeavyScenePerformanceBenchmark({ frames: 180, substeps: 8, injectFrameCostMs });
    meta = { bodies: r.bodies, joints: r.joints, description: r.description, frames: r.frames, substeps: r.substeps };
    return r;
  };
  const m = await measureRepeated({
    runOnce, runs, warmupRuns: 1,
    calibProbe: () => measureCalibrationMs(8),
    baselineCalibMs: baseline.entry?.calibMinMs ?? null,
    createCpuSampler: createOtherProcessCpuSampler
  });
  const v = computePerfVerdict({ p95s: m.p95s, calibRatios: m.calibRatios, budgetMs: HEAVY_BENCH_BUDGET_P95_MS });

  let streak = null, override = { accepted: false, note: '' };
  if (persistState) {
    const store = createPerfGateStateStore(root);
    streak = store.recordVerdict(commitLabel, v.verdict);
    override = store.applyManualOverride({ reason: overrideReason, verdict: v.verdict, commit: commitLabel, medianP95: v.medianP95, calibRatio: v.calibRatio, cv: v.cv, machineKey: baseline.key });
  }
  const exitCode = override.accepted ? 0 : exitCodeForVerdict(v.verdict);
  return {
    ...v, exitCode, override, streak, identity, baseline, commit: commitLabel, injectFrameCostMs, meta,
    runs: m.runs, warmups: m.warmups, elapsedSec: m.elapsedSec, budgetMs: HEAVY_BENCH_BUDGET_P95_MS,
    limits: { calibMax: PERF_CALIB_MAX_RATIO, cvMax: PERF_CV_MAX, streakLimit: PERF_INCONCLUSIVE_STREAK_LIMIT, n: runs }
  };
}

export function formatPerfGateConsole(g) {
  const lines = [];
  lines.push(`Máy: ${g.identity.cpuModel} · power plan: ${g.identity.powerPlan} · nguồn: ${g.identity.powerSource} · commit ${g.commit}`);
  lines.push(g.baseline.entry ? `Baseline calib [${g.baseline.key}] = ${g.baseline.entry.calibMinMs} ms` : `⚠️ ${g.baseline.missingReason}`);
  g.warmups.forEach((w, i) => lines.push(`  warm-up ${i + 1} (bỏ): p50=${w.p50} p95=${w.p95} max=${w.maxMs}`));
  g.runs.forEach((r) => lines.push(`  lượt ${r.run}: p50=${r.p50} p95=${r.p95} max=${r.maxMs} ms · calib=${r.calibRatio ?? '—'} · CPU app khác≈${r.otherCpuPct ?? '—'}%`));
  lines.push(`→ ${g.verdict}${g.override.accepted ? ' (GHI ĐÈ THỦ CÔNG — đã log)' : ''}: ${g.reasons.join('; ')}`);
  if (g.injectFrameCostMs > 0) lines.push(`⚠️ CHẾ ĐỘ ĐỘT BIẾN: chèn ${g.injectFrameCostMs} ms/khung — KHÔNG phải số đo thật`);
  if (g.streak?.requiresEnvironmentAction) lines.push(`⛔ ${g.streak.streak} lần INCONCLUSIVE liên tiếp trên commit ${g.commit}: PHẢI XỬ LÝ MÔI TRƯỜNG (đóng app nặng, cắm sạc, kiểm tra power plan, ghi lại baseline) trước khi đo tiếp.`);
  return lines.join('\n');
}

const isCli = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isCli) {
  const arg = (k) => process.argv.find((a) => a.startsWith(`--${k}=`))?.split('=')[1];
  const inject = Number(arg('inject-frame-ms') || 0);
  runHeavyPerfGate({ root: process.cwd(), runs: Number(arg('runs') || PERF_DEFAULT_RUNS), injectFrameCostMs: inject, persistState: inject === 0, overrideReason: process.env.PERF_GATE_OVERRIDE_REASON || '' })
    .then((g) => { console.log(formatPerfGateConsole(g)); process.exit(g.exitCode); })
    .catch((err) => { console.error('❌ [heavy_perf_gate - CLI]:', err); process.exit(1); });
}
