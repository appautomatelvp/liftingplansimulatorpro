// @purpose: npm run test:perf:browser — đo LẠI FPS Chromium 1920×1080 (workers=1) mỗi lần chạy, so với baseline 52.2 FPS avg / p5 29.9 FPS ở chế độ THEO DÕI (không chặn); JSON cũ hơn lúc bắt đầu → "CHƯA ĐO", không bao giờ chép số cũ
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync, execSync } from 'node:child_process';
import { BROWSER_PERF_BASELINE } from './perf/physics_report_writer.mjs';
import { readMachineIdentity } from './perf/perf_env_probe.mjs';

const ROOT = process.cwd();
const FPS_JSON = path.join(ROOT, 'artifacts', 'v82_heavy_fps.json');
const REPORT_MD = path.join(ROOT, 'auto_memory', 'perf_browser_report.md');
const SPEC = 'e2e/v82_heavy_scene_fps.spec.js';

/** Thuần: phân loại kết quả đo trình duyệt so với baseline (không được xấu hơn). */
export function classifyBrowserPerf({ fps, startedAtMs, fileMtimeMs, baseline = BROWSER_PERF_BASELINE }) {
  if (!fps || !Number.isFinite(fileMtimeMs) || fileMtimeMs < startedAtMs) {
    return { status: 'CHƯA ĐO', detail: fps ? `file JSON cũ (ghi ${new Date(fileMtimeMs).toISOString()}) — trước lúc bắt đầu chạy, KHÔNG dùng số cũ` : 'không có file JSON kết quả' };
  }
  const worse = [];
  if (!(fps.avgFps >= baseline.avgFps)) worse.push(`avg ${fps.avgFps} < ${baseline.avgFps} FPS`);
  if (!(fps.p5Fps >= baseline.p5Fps)) worse.push(`p5 ${fps.p5Fps} < ${baseline.p5Fps} FPS`);
  return worse.length
    ? { status: 'XẤU HƠN BASELINE', detail: worse.join('; ') }
    : { status: 'KHÔNG XẤU HƠN BASELINE', detail: `avg ${fps.avgFps} >= ${baseline.avgFps} · p5 ${fps.p5Fps} >= ${baseline.p5Fps}` };
}

function gitShort() {
  try { return execSync('git rev-parse --short HEAD', { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); }
  catch (err) { console.error('❌ [run_perf_browser - gitShort]:', err?.message || err); return 'unknown'; }
}

function main() {
  const startedAtMs = Date.now();
  const commit = gitShort();
  const identity = readMachineIdentity();
  console.log(`=== Chromium 1920×1080 heavy-scene FPS (workers=1) · commit ${commit} · chế độ THEO DÕI (không chặn) ===`);
  const res = spawnSync('npx', ['playwright', 'test', SPEC, '--workers=1', '--project=fhd-1080p'], { cwd: ROOT, stdio: 'inherit', shell: true });
  const playwrightOk = res.status === 0;
  let fps = null, fileMtimeMs = NaN;
  if (fs.existsSync(FPS_JSON)) {
    fileMtimeMs = fs.statSync(FPS_JSON).mtimeMs;
    try { fps = JSON.parse(fs.readFileSync(FPS_JSON, 'utf8')); }
    catch (err) { console.error('❌ [run_perf_browser - main]: JSON FPS hỏng', err); }
  }
  const c = classifyBrowserPerf({ fps, startedAtMs, fileMtimeMs });
  const measured = c.status !== 'CHƯA ĐO';
  const md = `<!-- perf-browser: status=${c.status} commit=${commit} generated=${new Date().toISOString()} -->
# Đo hiệu năng Chromium 1920×1080 (\`npm run test:perf:browser\`) — CHẾ ĐỘ THEO DÕI (không chặn)

- **Commit:** \`${commit}\` · **Bắt đầu:** ${new Date(startedAtMs).toISOString()} · **Playwright:** ${playwrightOk ? 'PASS' : `LỖI (exit ${res.status})`}
- **Máy:** \`${identity.cpuModel}\` · power plan \`${identity.powerPlan}\` · nguồn \`${identity.powerSource}\`
- **Baseline hiện tại:** \`avg ${BROWSER_PERF_BASELINE.avgFps} FPS / p5 ${BROWSER_PERF_BASELINE.p5Fps} FPS\` (${BROWSER_PERF_BASELINE.source}) · quy tắc: **không được xấu hơn baseline**
- **Kết quả:** **${c.status}** — ${c.detail}
${measured ? `- **Số đo lần này:** \`avg = ${fps.avgFps} FPS\` · \`p5 = ${fps.p5Fps} FPS\` · \`frame p50 = ${fps.frameP50Ms} ms\` · \`frame p95 = ${fps.frameP95Ms} ms\` (${fps.frames} frames, ${fps.sceneLabel})` : '- **Số đo lần này:** CHƯA ĐO (không chép số cũ)'}
`;
  fs.writeFileSync(REPORT_MD, md, 'utf8');
  console.log(`\n📝 ${path.relative(ROOT, REPORT_MD)} → ${c.status}: ${c.detail}`);
  if (c.status !== 'KHÔNG XẤU HƠN BASELINE') console.log('⚠️ Chế độ theo dõi: KHÔNG chặn, nhưng phải xem lại trước khi merge.');
  process.exit(0);
}

const isCli = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(ROOT, 'scripts', 'run_perf_browser.mjs');
if (isCli) main();
