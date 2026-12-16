// @purpose: Thăm dò môi trường đo hiệu năng: định danh máy (CPU, power plan, sạc/pin), vòng tính chuẩn (calib) phát hiện máy chậm/bận, % CPU tiến trình khác, và baseline calib theo khóa {CPU, power plan}
import os from 'node:os';
import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { performance } from 'node:perf_hooks';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const PERF_BASELINE_FILE = path.join(HERE, 'perf_baseline.json');

function safeExec(cmd) {
  try { return execSync(cmd, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], timeout: 8000, windowsHide: true }).trim(); }
  catch (err) { console.error('❌ [perf_env_probe - safeExec]: không chạy được lệnh thăm dò', err?.message || err); return ''; }
}

export function readMachineIdentity() {
  const cpuModel = (os.cpus()[0]?.model || 'unknown-cpu').replace(/\s+/g, ' ').trim();
  let powerPlan = 'n/a', powerSource = 'UNKNOWN';
  if (process.platform === 'win32') {
    const plan = safeExec('powercfg /getactivescheme');
    const m = plan.match(/\(([^)]+)\)\s*$/);
    powerPlan = m ? m[1].trim() : (plan || 'unknown-plan');
    const bat = safeExec('powershell -NoProfile -Command "(Get-CimInstance Win32_Battery | Select-Object -First 1).BatteryStatus"');
    if (!bat) powerSource = 'AC (không có pin)';
    else powerSource = Number(bat) === 2 ? 'AC (cắm sạc)' : (Number(bat) === 1 ? 'PIN (đang xả)' : `KHÁC (BatteryStatus=${bat})`);
  }
  return { cpuModel, logicalCores: os.cpus().length, powerPlan, powerSource, platform: `${process.platform}-${process.arch}`, node: process.version };
}

export function baselineKey(identity) { return `${identity.cpuModel} | ${identity.powerPlan}`; }

/** Vòng tính chuẩn cố định (thuần JS, tất định) ~30–60 ms trên laptop hiện đại. Trả về ms đã chạy. */
export function runCalibrationKernel(rounds = 160) {
  const buf = new Float64Array(4096);
  for (let i = 0; i < buf.length; i++) buf[i] = (i % 97) * 0.013 + 1;
  const t0 = performance.now();
  let acc = 0;
  for (let r = 0; r < rounds; r++) {
    for (let i = 0; i < buf.length; i++) {
      const v = buf[i];
      const nv = Math.sqrt(v * v + 1.0001) * 0.999 + Math.sin(v) * 1e-3;
      buf[i] = nv > 1e6 ? 1 : nv;
      acc += nv;
    }
  }
  const ms = performance.now() - t0;
  if (!Number.isFinite(acc)) throw new Error('calibration checksum NaN');
  return ms;
}

let kernelWarmed = false;
function warmKernel() { if (!kernelWarmed) { for (let i = 0; i < 4; i++) runCalibrationKernel(); kernelWarmed = true; } }

/**
 * Thời gian TRUNG BÌNH mỗi vòng chuẩn qua `samples` vòng chạy liền nhau (~40 ms) — dùng trước/sau mỗi lượt đo.
 * Cố ý dùng trung bình (không dùng trung vị/min): khi máy bận, tiến trình bị hệ điều hành tạm dừng giữa chừng; trung vị có thể
 * "né" được các lần bị dừng, còn tổng/trung bình thì không → không che giấu được máy bận.
 */
export function measureCalibrationMs(samples = 8) {
  warmKernel();
  let total = 0;
  for (let i = 0; i < samples; i++) total += runCalibrationKernel();
  return total / samples;
}

/** % CPU toàn máy bị chiếm bởi tiến trình KHÁC (ngoài tiến trình này) trong cửa sổ đo. Chỉ để tham khảo. */
export function createOtherProcessCpuSampler() {
  const snap = () => os.cpus().reduce((s, c) => { const t = c.times; s.busy += t.user + t.nice + t.sys + t.irq; s.total += t.user + t.nice + t.sys + t.irq + t.idle; return s; }, { busy: 0, total: 0 });
  const c0 = snap(), p0 = process.cpuUsage();
  return () => {
    const c1 = snap(), p1 = process.cpuUsage(p0);
    const total = c1.total - c0.total;
    if (total <= 0) return null;
    const ownMs = (p1.user + p1.system) / 1000;
    const otherBusy = Math.max(0, (c1.busy - c0.busy) - ownMs);
    return +Math.min(100, (otherBusy / total) * 100).toFixed(1);
  };
}

export function readBaselineFile(file = PERF_BASELINE_FILE) {
  if (!fs.existsSync(file)) return { version: 1, entries: {} };
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); }
  catch (err) { console.error('❌ [perf_env_probe - readBaselineFile]: baseline hỏng, coi như chưa có', err); return { version: 1, entries: {} }; }
}

/** Tra baseline cho máy hiện tại; nếu thiếu → nêu rõ lý do (CPU mới hay power plan đổi) để yêu cầu ghi lại. */
export function lookupBaseline(identity, file = PERF_BASELINE_FILE) {
  const data = readBaselineFile(file);
  const key = baselineKey(identity);
  const entry = data.entries?.[key] || null;
  if (entry) return { key, entry, missingReason: null };
  const sameCpu = Object.entries(data.entries || {}).find(([, e]) => e.cpuModel === identity.cpuModel);
  const missingReason = sameCpu
    ? `power plan đã đổi (baseline có "${sameCpu[1].powerPlan}", hiện tại "${identity.powerPlan}") → cần ghi lại: npm run perf:baseline`
    : `CPU chưa có baseline ("${identity.cpuModel}") → cần ghi: npm run perf:baseline`;
  return { key, entry: null, missingReason };
}

/** Ghi baseline = GIÁ TRỊ NHỎ NHẤT của nhiều lượt vòng chuẩn (giữ min với giá trị cũ cùng khóa, trừ khi reset). */
export function recordBaseline({ rounds = 25, reset = false, commit = 'unknown', file = PERF_BASELINE_FILE } = {}) {
  const identity = readMachineIdentity();
  warmKernel();
  const samples = Array.from({ length: rounds }, () => runCalibrationKernel());
  const newMin = Math.min(...samples);
  const data = readBaselineFile(file);
  data.version = 1; data.entries = data.entries || {};
  const key = baselineKey(identity);
  const old = data.entries[key];
  const calibMinMs = +(!reset && old ? Math.min(old.calibMinMs, newMin) : newMin).toFixed(3);
  data.entries[key] = {
    cpuModel: identity.cpuModel, powerPlan: identity.powerPlan, powerSourceAtRecord: identity.powerSource,
    calibMinMs, rounds, lastRunMinMs: +newMin.toFixed(3), lastRunMedianMs: +samples.sort((a, b) => a - b)[Math.floor(rounds / 2)].toFixed(3),
    recordedAt: new Date().toISOString(), commit
  };
  fs.writeFileSync(file, JSON.stringify(data, null, 2) + '\n', 'utf8');
  return { key, entry: data.entries[key], keptOld: Boolean(old && !reset && old.calibMinMs <= newMin) };
}

const isCli = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isCli) {
  const args = process.argv.slice(2);
  if (args.includes('--record-baseline')) {
    const commit = safeExec('git rev-parse --short HEAD') || 'unknown';
    const sampler = createOtherProcessCpuSampler();
    const res = recordBaseline({ reset: args.includes('--reset'), commit });
    const other = sampler();
    console.log(`✅ Baseline [${res.key}] calibMinMs=${res.entry.calibMinMs} (lượt này min=${res.entry.lastRunMinMs}, trung vị=${res.entry.lastRunMedianMs}, CPU app khác≈${other}%)${res.keptOld ? ' — giữ giá trị cũ nhỏ hơn' : ''}`);
    if (other !== null && other > 25) console.log('⚠️ Máy đang bận (>25% CPU app khác) — nên đóng bớt ứng dụng rồi ghi lại để baseline sạch.');
  } else {
    const id = readMachineIdentity();
    console.log(JSON.stringify({ identity: id, baseline: lookupBaseline(id), calibNowMs: +measureCalibrationMs(5).toFixed(3) }, null, 2));
  }
}
