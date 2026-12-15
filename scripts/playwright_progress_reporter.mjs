// @purpose: Custom Playwright Progress Reporter non-TTY (in thanh % + ETA theo thời gian thực & gom shard AAA JSON thành 1 báo cáo AAA_DEFECT_REPORT.md tại main process)
import fs from 'node:fs';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { writeAaaDefectReport } from './aaa_defect_reporter.mjs';

const SHARD_DIR = path.resolve('test-results/aaa_shards');

function fmtClock(sec) {
  const s = Math.max(0, Math.round(sec));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

function makeBar(pct, width = 10) {
  const filled = Math.max(0, Math.min(width, Math.round((pct / 100) * width)));
  return `[${'█'.repeat(filled)}${'░'.repeat(width - filled)}]`;
}

export default class PlaywrightProgressReporter {
  constructor() {
    this.startMs = Date.now();
    this.total = 0;
    this.completed = 0;
    this.passed = 0;
    this.failed = 0;
    this.skipped = 0;
    this.ranAaaSpec = false;
    this.aaaTimedOutTitles = [];
    this.failures = [];
  }

  onBegin(config, suite) {
    this.startMs = Date.now();
    this.total = suite.allTests().length;
    const workers = config?.workers || 1;
    process.stdout.write(`[Playwright] [░░░░░░░░░░]   0% (0/${this.total} tests | ${workers} workers) | 00:00 | ETA --:-- | starting...\n`);
  }

  onTestBegin(test) {
    const file = path.basename(test.location?.file || '');
    if (file === 'aaa_visual_physics_watchdog.spec.js') this.ranAaaSpec = true;
    const elapsedSec = (Date.now() - this.startMs) / 1000;
    process.stdout.write(`[Playwright] >> START ${file} :: ${test.title.slice(0, 68)} | ${fmtClock(elapsedSec)}\n`);
  }

  onTestEnd(test, result) {
    this.completed += 1;
    const file = path.basename(test.location?.file || '');
    if (result.status === 'passed') this.passed += 1;
    else if (result.status === 'skipped') this.skipped += 1;
    else {
      this.failed += 1;
      const msg = String(result.error?.message || result.status).split('\n')[0].slice(0, 140);
      this.failures.push(`${file} :: ${test.title} -> ${msg}`);
      if (file === 'aaa_visual_physics_watchdog.spec.js' && result.status === 'timedOut') {
        this.aaaTimedOutTitles.push(test.title);
      }
    }
    const elapsedSec = (Date.now() - this.startMs) / 1000;
    const pct = Math.min(100, Math.round((this.completed / Math.max(1, this.total)) * 100));
    const etaSec = this.completed > 0 ? Math.max(0, (elapsedSec / this.completed) * (this.total - this.completed)) : 0;
    const tag = result.status === 'passed' ? 'PASS' : (result.status === 'skipped' ? 'SKIP' : 'FAIL');
    const durS = ((result.duration || 0) / 1000).toFixed(1);
    process.stdout.write(`[Playwright] ${makeBar(pct)} ${String(pct).padStart(3)}% (${this.completed}/${this.total}) | ${fmtClock(elapsedSec)} | ETA ~${fmtClock(etaSec)} | ${tag} ${durS}s ${file}: ${test.title.slice(0, 56)}\n`);
  }

  onStdOut(chunk) {
    const str = String(chunk || '');
    if (str.includes('[AAA-GPU]') || str.includes('[AAA-Step]')) {
      process.stdout.write(str);
    }
  }

  mergeAaaShards() {
    if (!this.ranAaaSpec || !fs.existsSync(SHARD_DIR)) return;
    const files = fs.readdirSync(SHARD_DIR).filter((f) => f.endsWith('.json')).sort();
    if (!files.length && !this.aaaTimedOutTitles.length) return;
    const scenarios = [];
    const violations = [];
    for (const f of files) {
      try {
        const data = JSON.parse(fs.readFileSync(path.join(SHARD_DIR, f), 'utf8'));
        if (data?.scenario) scenarios.push(data.scenario);
        if (Array.isArray(data?.violations)) violations.push(...data.violations);
      } catch { /* ignore malformed shard */ }
    }
    for (const title of this.aaaTimedOutTitles) {
      if (!scenarios.some((s) => title.includes(s.name.slice(0, 16)))) {
        scenarios.push({ name: title.slice(0, 52), framesSampled: 0, violations: 1, status: 'TIMEOUT' });
        violations.push({
          ruleId: 'SCENARIO_TIMEOUT', ruleName: 'Scenario Execution Budget', severity: 'CRITICAL',
          scenario: title.slice(0, 52), actOrPhase: 'timeout', frameIndex: 0,
          objectsInvolved: ['Demo_Loop'], measuredValue: 'Worker timed out', threshold: '<= 45s',
          suspectedFiles: ['src/ui/demo/DemoTransportActions.js', 'src/graphics/TransportRigBuilder.js']
        });
      }
    }
    const res = writeAaaDefectReport({ violations, scenariosSummary: scenarios, viewport: '1920x1080' });
    const outPath = typeof res === 'string' ? res : (res?.reportPath || 'auto_memory/AAA_DEFECT_REPORT.md');
    process.stdout.write(`[Playwright] Merged ${scenarios.length} AAA shards -> ${path.relative(process.cwd(), outPath)} (${violations.length} violations)\n`);
  }

  onEnd(result) {
    this.mergeAaaShards();
    const totalSec = (Date.now() - this.startMs) / 1000;
    process.stdout.write(`[Playwright] DONE (${String(result?.status || '').toUpperCase()}) | ${this.passed} passed, ${this.failed} failed, ${this.skipped} skipped | Total: ${totalSec.toFixed(2)}s\n`);
    if (this.failures.length) {
      process.stdout.write(`[Playwright] Failure summary:\n  - ${this.failures.join('\n  - ')}\n`);
    }
    if (!process.env.CI && process.platform === 'win32' && this.ranAaaSpec) {
      try {
        const cmd = this.failed === 0 ? '[console]::beep(880,120);[console]::beep(1175,160)' : '[console]::beep(330,320)';
        const child = execFile('powershell', ['-NoProfile', '-Command', cmd], { windowsHide: true }, () => {});
        child.unref?.();
      } catch { /* ignore headless audio errors */ }
    }
  }
}
