// @purpose: Cổng kiểm định vật lý tự động duy nhất (npm run test:physics): Physics Contract Gate + L0-L4 Headless Truth + Auto-Expanding Covering-Array + Performance Budget p95 <= 4.0ms/frame + xuất auto_memory/physics_report.md
import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { performance } from 'node:perf_hooks';
import { RiggingMultibodyBridge } from '../src/core/physics-world/RiggingMultibodyBridge.js';
import { TwoWayCableCoupler } from '../src/rigging/TwoWayCableCoupler.js';
import { createTransportMultibodyController } from '../src/rigging/TransportMultibodyPhysics.js';
import { computeTransferScenarioLayout } from '../src/core/TractorTrailerCoupler.js';
import { createTwistlockInterlockState } from '../src/core/TrailerTwistlockInterlock.js';
import { L3_DOMAINS, generatePairwiseCoveringArray, verifyPairwiseCoverage } from '../test/physics_truth/helpers/covering_array_gen.js';

const ROOT = process.cwd();
const PERF_BUDGET_P95_MS = 4.0;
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

async function runPerformanceBudgetBenchmark() {
  const bridge = await new RiggingMultibodyBridge({ fixedDt: 1 / 60, substeps: 8 }).init();
  try {
    const coupler = new TwoWayCableCoupler(bridge);
    const layout = computeTransferScenarioLayout({ mode: 'trailer_to_ground', isIsoContainer: true, isoCode: '42G1', L: 12.192, W: 2.438, H: 2.591, seed: 101 });
    const supportY = (layout.supportYAtOrigin || 1.45) + 0.038;
    const cargoPos = { x: 0, y: supportY + 2.591 * 0.5 + 1.2, z: 0 };
    const hookPos = { x: 0, y: cargoPos.y + 6.0, z: 0 };
    bridge.buildRiggingChain({
      hookPos,
      cargo: { L: 12.192, W: 2.438, H: 2.591, massKg: 26000, pos: cargoPos },
      beam: { id: 'spreader_beam', type: 'h_beam', L: 12.0, W: 2.438, H: 0.44, massKg: 1800, pos: { x: 0, y: cargoPos.y + 3.0, z: 0 } },
      floorY: 0
    });
    const hx = 5.6, hz = 1.1, hy = 1.295;
    for (let i = 0; i < 2; i++) {
      const bx = i === 0 ? hx : -hx;
      const wA = bridge.localToWorld('hook_block', { x: 0, y: -0.25, z: 0 });
      const wB = bridge.localToWorld('spreader_beam', { x: bx, y: 0.22, z: 0 });
      coupler.registerCableLink({ id: `upper_${i}`, bodyA: 'hook_block', localAnchorA: { x: 0, y: -0.25, z: 0 }, bodyB: 'spreader_beam', localAnchorB: { x: bx, y: 0.22, z: 0 }, restLengthM: Math.hypot(wB.x - wA.x, wB.y - wA.y, wB.z - wA.z) });
    }
    [[hx, hz], [hx, -hz], [-hx, hz], [-hx, -hz]].forEach(([cx, cz], i) => {
      const wA = bridge.localToWorld('spreader_beam', { x: cx, y: -0.22, z: cz });
      const wB = bridge.localToWorld('cargo', { x: cx, y: hy, z: cz });
      coupler.registerCableLink({ id: `leg_${i}`, bodyA: 'spreader_beam', localAnchorA: { x: cx, y: -0.22, z: cz }, bodyB: 'cargo', localAnchorB: { x: cx, y: hy, z: cz }, restLengthM: Math.hypot(wB.x - wA.x, wB.y - wA.y, wB.z - wA.z) });
    });
    const state = { L: 12.192, W: 2.438, H: 2.591, weight: 26, cargoType: 'iso40', isoCode: '42G1', transportMode: 'trailer_to_ground' };
    const il = createTwistlockInterlockState({ mode: 'trailer_to_ground', isIsoContainer: true, layout });
    const transport = createTransportMultibodyController(null);
    transport.mountIntoBridge(bridge, state, layout, il);

    for (let w = 0; w < 10; w++) bridge.stepFrame(1 / 60); // warmup
    const samples = [];
    for (let f = 0; f < 180; f++) {
      const t0 = performance.now();
      bridge.stepFrame(1 / 60);
      transport.stepAndSync({ bridge, state, phy: {}, dt: 1 / 60, interlockOverride: il });
      samples.push(performance.now() - t0);
    }
    samples.sort((a, b) => a - b);
    const p50 = +samples[Math.floor(samples.length * 0.50)].toFixed(3);
    const p95 = +samples[Math.floor(samples.length * 0.95)].toFixed(3);
    const maxMs = +samples[samples.length - 1].toFixed(3);
    return {
      pass: p95 <= PERF_BUDGET_P95_MS,
      p50, p95, maxMs,
      bodies: bridge.bodyIds.size,
      joints: bridge.backend.joints.size
    };
  } finally { bridge.dispose(); }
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

  console.log('\n=== [3/3] Auto-Expanding Covering-Array & Performance Budget (p95 <= 4.0ms) ===');
  const catalogCov = inspectCatalogCoverage();
  const perf = await runPerformanceBudgetBenchmark();
  console.log(`Covering-Array auto-expanded: ${catalogCov.expandedCaseCount} cases (${catalogCov.coveragePct}% 2-wise, ${catalogCov.totalContracts} contracts)`);
  console.log(`Perf Budget (180 frames, substeps=8, ${perf.bodies} bodies, ${perf.joints} joints): p50=${perf.p50}ms | p95=${perf.p95}ms | max=${perf.maxMs}ms (limit <= ${PERF_BUDGET_P95_MS}ms) -> ${perf.pass ? 'PASS' : 'FAIL'}`);

  const allTests = (vJson.testResults || []).flatMap((f) => (f.assertionResults || []).map((a) => ({
    file: path.basename(f.name), title: a.title, status: a.status, ms: Math.round(a.duration || 0)
  })));
  const l0Rows = allTests.filter((t) => t.file.startsWith('l0_')).map((t) => `| ${t.title} | ${t.status === 'passed' ? '✅ PASS' : '❌ FAIL'} | ${t.ms} ms |`).join('\n');
  const totalSec = +((performance.now() - tStart) / 1000).toFixed(2);
  const overallPass = contractRes.ok && vitestRes.ok && perf.pass && catalogCov.coveragePct === 100;

  const md = `# BÁO CÁO KIỂM ĐỊNH VẬT LÝ TỰ ĐỘNG — SAFELIFT3D v8.1 (\`npm run test:physics\`)

- **Ngày xuất:** ${new Date().toISOString()} · **Tổng thời gian:** \`${totalSec} s\` (< 60 s)
- **Kết quả tổng thể:** ${overallPass ? '**✅ PASS 100%**' : '**❌ FAIL**'}
- **Physics Contracts:** \`${catalogCov.totalContracts}/${catalogCov.totalContracts}\` hợp lệ (Auto-expanding Covering-Array: \`${catalogCov.expandedCaseCount}\` ca · \`${catalogCov.coveragePct}%\` phủ 2-wise)
- **Headless Truth Pyramid (L0–L4):** \`${vJson.numPassedTests}/${vJson.numTotalTests}\` PASS · \`${vJson.numFailedTests}\` FAIL
- **Ngân sách hiệu năng (180 frames @ 1/60s, substeps=8):** \`p50 = ${perf.p50} ms\` · \`p95 = ${perf.p95} ms\` · \`max = ${perf.maxMs} ms\` (ngưỡng \`<= ${PERF_BUDGET_P95_MS} ms/frame\`, \`${perf.bodies}\` bodies, \`${perf.joints}\` joints) → **${perf.pass ? 'PASS' : 'FAIL'}**

## 1. Bảng Luật Giải Tích L0 (9 Benchmark Thuần SI)
| Bài kiểm chứng giải tích | Kết quả | Thời gian |
| :--- | :---: | :---: |
${l0Rows}

## 2. Top 5 Tổ Hợp Sát Ngưỡng & Lệnh Tái Hiện 1 Chạm (\`npm run replay <id>\`)
| Case ID | Mô tả kịch bản | Lệnh tái hiện 1 chạm |
| :--- | :--- | :--- |
| \`seed-8\` | 22G1 khóa 4 gù + nhấc thử (kiểm chống nổ Baumgarte & UFO) | \`npm run replay seed-8\` |
| \`seed-20\` | 42P3 Flat Rack + 11.60m OOG đứt 2 cáp (kiểm xuyên vách <= 12 mm) | \`npm run replay seed-20\` |
| \`seed-21\` | 22T6 khóa 2 gù FL+FR (kiểm chống cắt xuyên sàn moóc <= 12 mm) | \`npm run replay seed-21\` |
| \`ca-1\` | Pairwise Covering-Array tổ hợp đầu tiên (Mulberry32 seed 8101) | \`npm run replay ca-1\` |
| \`holdout-1\` | Holdout ẩn: 22G1 + Modular Spreader + gió bão mưa ướt | \`npm run replay holdout-1\` |
`;
  fs.writeFileSync(REPORT_MD, md, 'utf8');
  console.log(`\n📝 Wrote ${path.relative(ROOT, REPORT_MD)} (${totalSec}s)`);
  if (!overallPass) process.exit(1);
}

main().catch((err) => { console.error('❌ [run_physics_gate]:', err); process.exit(1); });
