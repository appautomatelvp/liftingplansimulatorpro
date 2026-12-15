// @purpose: Custom Vitest Progress Reporter tương thích non-TTY (in thanh % + ETA từng mốc 1.5s & Top 5 file test chậm nhất cuối phiên)
import path from 'node:path';

function fmtClock(sec) {
  const s = Math.max(0, Math.round(sec));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

function makeBar(pct, width = 10) {
  const filled = Math.max(0, Math.min(width, Math.round((pct / 100) * width)));
  return `[${'█'.repeat(filled)}${'░'.repeat(width - filled)}]`;
}

function countTestsInTask(task) {
  if (!task) return { total: 0, passed: 0, failed: 0 };
  if (task.type === 'test') {
    const st = task.result?.state;
    return { total: 1, passed: st === 'pass' ? 1 : 0, failed: st === 'fail' ? 1 : 0 };
  }
  let total = 0, passed = 0, failed = 0;
  for (const child of task.tasks || []) {
    const sub = countTestsInTask(child);
    total += sub.total; passed += sub.passed; failed += sub.failed;
  }
  return { total, passed, failed };
}

export default class VitestProgressReporter {
  constructor() {
    this.startMs = Date.now();
    this.lastEmitMs = 0;
    this.totalFiles = 0;
    this.doneFiles = 0;
    this.totalTests = 0;
    this.passedTests = 0;
    this.failedTests = 0;
    this.fileTimings = [];
    this.seenFiles = new Set();
    this.failures = [];
  }

  onInit() {
    this.startMs = Date.now();
    this.lastEmitMs = 0;
  }

  onTestRunStart(specifications = []) {
    this.startMs = Date.now();
    this.totalFiles = Math.max(this.totalFiles, specifications?.length || 0);
    process.stdout.write(`[Vitest] [░░░░░░░░░░]   0% (0/${this.totalFiles} files) | 00:00 | ETA --:-- | starting...\n`);
  }

  onCollected(files = []) {
    this.totalFiles = Math.max(this.totalFiles, files.length);
    let tCount = 0;
    for (const f of files) tCount += countTestsInTask(f).total;
    this.totalTests = Math.max(this.totalTests, tCount);
    process.stdout.write(`[Vitest] [░░░░░░░░░░] 0% (0/${this.totalFiles} files | 0/${this.totalTests} tests) | 00:00 | ETA --:-- | starting...\n`);
  }

  onTestModuleEnd(mod) {
    const filePath = mod?.moduleId || mod?.filepath || mod?.name || 'unknown';
    if (this.seenFiles.has(filePath)) return;
    this.seenFiles.add(filePath);
    const name = path.basename(filePath);
    const durMs = mod?.diagnostic?.()?.duration ?? 0;
    let passed = 0, failed = 0;
    for (const t of mod?.children?.allTests?.() || []) {
      const st = t.result?.()?.state;
      if (st === 'failed') { failed++; this.failures.push(`${name} > ${t.fullName}`); }
      else if (st === 'passed') passed++;
    }
    this.recordFileDone(name, durMs, passed, failed);
  }

  onTaskUpdate(packs = [], events = []) {
    // Fallback compatibility across Vitest 3/4 versions when onTestModuleEnd is not triggered
    if (this.seenFiles.size > 0) return;
    const now = Date.now();
    if (now - this.lastEmitMs >= 1500) {
      this.lastEmitMs = now;
      const elapsedSec = (now - this.startMs) / 1000;
      process.stdout.write(`[Vitest] running... | ${fmtClock(elapsedSec)} (${this.doneFiles}/${this.totalFiles || '?'} files)\n`);
    }
  }

  recordFileDone(name, durMs, passed, failed) {
    this.doneFiles += 1;
    this.passedTests += passed;
    this.failedTests += failed;
    this.fileTimings.push({ name, durMs });
    const now = Date.now();
    const totalF = Math.max(this.doneFiles, this.totalFiles);
    const pct = Math.min(100, Math.round((this.doneFiles / Math.max(1, totalF)) * 100));
    const elapsedSec = (now - this.startMs) / 1000;
    const etaSec = this.doneFiles > 0 ? Math.max(0, (elapsedSec / this.doneFiles) * (totalF - this.doneFiles)) : 0;
    const shouldPrint = failed > 0 || this.doneFiles === totalF || (now - this.lastEmitMs >= 1500) || (this.doneFiles % 5 === 0);
    if (shouldPrint) {
      this.lastEmitMs = now;
      const mark = failed > 0 ? '!' : '+';
      const testTot = Math.max(this.passedTests + this.failedTests, this.totalTests);
      process.stdout.write(`[Vitest] ${makeBar(pct)} ${String(pct).padStart(3)}% (${this.doneFiles}/${totalF} files | ${this.passedTests}/${testTot} tests) | ${fmtClock(elapsedSec)} | ETA ~${fmtClock(etaSec)} | ${mark}${name}\n`);
    }
  }

  onTestRunEnd(testModules = []) {
    for (const mod of testModules || []) this.onTestModuleEnd(mod);
    const elapsedSec = (Date.now() - this.startMs) / 1000;
    const status = this.failedTests > 0 ? 'FAIL' : 'PASS';
    process.stdout.write(`[Vitest] ${status} | ${this.doneFiles} files | ${this.passedTests} passed, ${this.failedTests} failed | Total: ${elapsedSec.toFixed(2)}s\n`);
    const top5 = [...this.fileTimings].sort((a, b) => b.durMs - a.durMs).slice(0, 5);
    if (top5.length) {
      process.stdout.write(`[Vitest] Top 5 slowest: ${top5.map((x) => `${x.name} (${(x.durMs / 1000).toFixed(2)}s)`).join(' | ')}\n`);
    }
    if (this.failures.length) {
      process.stdout.write(`[Vitest] Failed tests:\n  - ${this.failures.slice(0, 20).join('\n  - ')}\n`);
    }
  }
}
