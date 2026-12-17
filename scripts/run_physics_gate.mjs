// @purpose: Cổng kiểm định vật lý tự động duy nhất (npm run test:physics): Physics Contract Gate + L0-L4 Headless Truth + Covering-Array + Cổng hiệu năng p95 <= 4.0ms/frame (warm-up + trung vị N=5 + calib, PASS/FAIL/INCONCLUSIVE, exit 0/1/2) + xuất auto_memory/physics_report.md
import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { performance } from 'node:perf_hooks';
import { L3_DOMAINS, generatePairwiseCoveringArray, verifyPairwiseCoverage } from '../test/physics_truth/helpers/covering_array_gen.js';
import { runHeavyPerfGate, formatPerfGateConsole } from './perf/heavy_perf_gate.mjs';
import { buildPhysicsReportMarkdown, resolveGateStatus, exitCodeForGateStatus } from './perf/physics_report_writer.mjs';

const ROOT = process.cwd();
const REPORT_MD = path.join(ROOT, 'auto_memory', 'physics_report.md');
const VITEST_JSON = path.join(ROOT, 'artifacts', 'physics_gate_vitest.json');

function runCmd(cmd) {
  const t0 = performance.now();
  try {
    const out = execSync(cmd, { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
    return { ok: true, out, err: '', sec: +((performance.now() - t0) / 1000).toFixed(2) };
  } catch (e) {
    return { ok: false, out: String(e.stdout || ''), err: String(e.stderr || e.message || ''), sec: +((performance.now() - t0) / 1000).toFixed(2) };
  }
}

function inspectCatalogCoverage() {
  const dir = path.join(ROOT, 'src', 'content', 'physics_contracts');
  const iso = JSON.parse(fs.readFileSync(path.join(dir, 'iso_containers_contracts.json'), 'utf8'));
  const fleet = JSON.parse(fs.readFileSync(path.join(dir, 'transport_fleet_contracts.json'), 'utf8'));
  const proj = JSON.parse(fs.readFileSync(path.join(dir, 'project_cargo_contracts.json'), 'utf8'));
  const extraProj = Object.keys(proj.items || {}).filter((k) => !L3_DOMAINS.cargo.includes(k));
  const expandedDomains = { ...L3_DOMAINS, cargo: [...L3_DOMAINS.cargo, ...extraProj] };
  const expandedCases = generatePairwiseCoveringArray(expandedDomains, 8101);
  const cov = verifyPairwiseCoverage(expandedCases, expandedDomains);
  return {
    totalContracts: Object.keys(iso.items || {}).length + Object.keys(fleet.tractors || {}).length + Object.keys(fleet.trailers || {}).length + Object.keys(fleet.ohf || {}).length + Object.keys(proj.items || {}).length,
    extraProjectCargosDetected: extraProj,
    expandedCaseCount: expandedCases.length,
    coveragePct: cov.coveragePct
  };
}

async function main() {
  const tStart = performance.now();
  fs.mkdirSync(path.dirname(VITEST_JSON), { recursive: true });

  console.log('=== [1/3] Physics Contract Gate ===');
  const contractRes = runCmd('node scripts/physics-contract-gate.mjs');
  console.log(contractRes.out.trim() || contractRes.err.trim());

  console.log('\n=== [2/3] Headless Physics Truth Pyramid (L0-L4) ===');
  const vitestRes = runCmd(`npx vitest run test/physics_truth/ --reporter=json --outputFile=${path.relative(ROOT, VITEST_JSON)}`);
  const vJson = fs.existsSync(VITEST_JSON) ? JSON.parse(fs.readFileSync(VITEST_JSON, 'utf8')) : { numTotalTests: 0, numPassedTests: 0, numFailedTests: 0, testResults: [] };
  console.log(`Vitest L0-L4: ${vJson.numPassedTests}/${vJson.numTotalTests} PASS (${vJson.numFailedTests} FAIL) in ${vitestRes.sec}s`);

  console.log('\n=== [3/3] Covering-Array & Cổng hiệu năng (warm-up + trung vị N=5, p95 <= 4.0ms) ===');
  const catalogCov = inspectCatalogCoverage();
  const l3BaseCaseCount = generatePairwiseCoveringArray(L3_DOMAINS, 8101).length;
  await new Promise((r) => setTimeout(r, 250)); // Let Vitest child workers finish teardown before timing p95
  const perf = await runHeavyPerfGate({ root: ROOT, overrideReason: process.env.PERF_GATE_OVERRIDE_REASON || '' });
  console.log(`Covering-Array: ${l3BaseCaseCount}/${catalogCov.expandedCaseCount} ca chạy vật lý Rapier3D thật (L3.2, độ phủ ${catalogCov.coveragePct}% 2-wise, ${catalogCov.totalContracts} contracts)`);
  console.log(formatPerfGateConsole(perf));

  const allTests = (vJson.testResults || []).flatMap((f) => (f.assertionResults || []).map((a) => ({
    file: path.basename(f.name), title: a.title, status: a.status, ms: Math.round(a.duration || 0)
  })));
  const l0Rows = allTests.filter((t) => t.file.startsWith('l0_')).map((t) => `| ${t.title} | ${t.status === 'passed' ? '✅ PASS' : '❌ FAIL'} | ${t.ms} ms |`).join('\n');
  const status = resolveGateStatus({ contractOk: contractRes.ok, vitestOk: vitestRes.ok, coverageOk: catalogCov.coveragePct === 100 && catalogCov.extraProjectCargosDetected.length === 0, perf });
  const totalSec = +((performance.now() - tStart) / 1000).toFixed(2);
  const md = buildPhysicsReportMarkdown({ status, totalSec, contractOk: contractRes.ok, vJson, catalogCov, l3BaseCaseCount, perf, l0Rows });
  fs.writeFileSync(REPORT_MD, md, 'utf8');
  console.log(`\n📝 Wrote ${path.relative(ROOT, REPORT_MD)} (${totalSec}s) · commit ${perf.commit} · TRẠNG THÁI CỔNG: ${status}`);
  process.exit(exitCodeForGateStatus(status));
}

main().catch((err) => { console.error('❌ [run_physics_gate]:', err); process.exit(1); });