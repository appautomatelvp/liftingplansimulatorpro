// @purpose: Helper cô lập từng worker cho AAA Watchdog 1920x1080 (đọc GPU UNMASKED_RENDERER_WEBGL, log mốc con & ghi shard JSON chống xung đột song song)
import fs from 'node:fs';
import path from 'node:path';
import { expect } from '@playwright/test';

export const DEFECT_SHOT_DIR = path.resolve('test-results/aaa_defects');
export const SHARD_DIR = path.resolve('test-results/aaa_shards');

export function logSubMilestone(tag, stepLabel) {
  process.stdout.write(`[AAA-Step] ${tag} ${stepLabel}\n`);
}

export async function probeWebglRenderer(page) {
  const info = await page.evaluate(() => {
    try {
      const gl = window.sceneRenderer?.renderer?.getContext?.()
        || document.querySelector('#canvas-container canvas')?.getContext?.('webgl2')
        || document.querySelector('#canvas-container canvas')?.getContext?.('webgl');
      if (!gl) return { renderer: 'NO_WEBGL_CONTEXT', vendor: '' };
      const dbg = gl.getExtension('WEBGL_debug_renderer_info');
      const renderer = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '') : String(gl.getParameter(gl.RENDERER) || '');
      const vendor = dbg ? String(gl.getParameter(dbg.UNMASKED_VENDOR_WEBGL) || '') : String(gl.getParameter(gl.VENDOR) || '');
      return { renderer, vendor };
    } catch (err) {
      return { renderer: `ERR:${String(err)}`, vendor: '' };
    }
  });
  process.stdout.write(`[AAA-GPU] Renderer: ${info.renderer}${info.vendor ? ` | Vendor: ${info.vendor}` : ''}\n`);
  return info;
}

export async function bootAppWithProbe(page, query = 'lang=vi&cargo=iso40&iso=42G1&beam=container_spreader&stsFleet=twin_sts', tag = 'AAA') {
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(`/app/?aaa_probe=1&${query}`, { waitUntil: 'domcontentloaded' });
  await expect(page.locator('#canvas-container canvas')).toBeVisible({ timeout: 20_000 });
  await page.waitForFunction(() => {
    const sp = document.getElementById('app-loading-screen');
    return (!sp || getComputedStyle(sp).display === 'none' || Number(getComputedStyle(sp).opacity) < 0.05) && Boolean(window.__SAFELIFT_AAA_WATCHDOG__);
  }, { timeout: 20_000 });
  await probeWebglRenderer(page);
  await page.evaluate(() => {
    window.__SAFELIFT_AAA_WATCHDOG__?.start?.({ scenario: 'boot', actOrPhase: 'ready' });
    window.__SAFELIFT_AAA_WATCHDOG__?.resetReport?.();
  });
  logSubMilestone(tag, '[Boot Ready]');
  return errors;
}

export async function probeStepAndSnap(page, shotMap) {
  const rep = await page.evaluate(() => {
    window.__SAFELIFT_AAA_WATCHDOG__?.sampleNow?.();
    return window.__SAFELIFT_AAA_WATCHDOG__?.getReport?.() || { frameIndex: 0, violations: [] };
  });
  for (const v of rep.violations || []) {
    const key = `${v.scenario}|${v.actOrPhase}|${v.ruleId}`;
    if (shotMap.has(key)) continue;
    fs.mkdirSync(DEFECT_SHOT_DIR, { recursive: true });
    const shotRel = `test-results/aaa_defects/${key.replace(/[^a-zA-Z0-9]+/g, '_').slice(0, 64)}_f${v.frameIndex || 0}.png`;
    await page.screenshot({ path: path.resolve(shotRel), fullPage: false });
    shotMap.set(key, shotRel);
  }
  return rep;
}

export function writeScenarioShard(shardId, scenarioEntry, violations) {
  fs.mkdirSync(SHARD_DIR, { recursive: true });
  const payload = {
    shardId,
    writtenAt: new Date().toISOString(),
    scenario: scenarioEntry,
    violations: (violations || []).map((v) => ({ ...v, scenarioGroup: scenarioEntry.name }))
  };
  const outPath = path.join(SHARD_DIR, `scenario_${shardId}.json`);
  fs.writeFileSync(outPath, JSON.stringify(payload, null, 2), 'utf8');
  return outPath;
}

export async function finalizeScenarioShard(page, shardId, scenarioName, consoleErrors, shotMap) {
  const rep = await probeStepAndSnap(page, shotMap);
  const list = (rep.violations || []).map((v) => ({ ...v, screenshot: shotMap.get(`${v.scenario}|${v.actOrPhase}|${v.ruleId}`) || '' }));
  for (const err of consoleErrors) {
    const key = `${scenarioName}|runtime|CONSOLE_RUNTIME_ERROR`;
    if (!shotMap.has(key)) {
      fs.mkdirSync(DEFECT_SHOT_DIR, { recursive: true });
      const shotRel = `test-results/aaa_defects/CONSOLE_${shardId}_${Date.now()}.png`;
      await page.screenshot({ path: path.resolve(shotRel), fullPage: false }).catch(() => {});
      shotMap.set(key, shotRel);
    }
    list.push({
      ruleId: 'CONSOLE_RUNTIME_ERROR', ruleName: 'Zero Console/Page Error', severity: 'CRITICAL',
      scenario: scenarioName, actOrPhase: rep.context?.actOrPhase || 'runtime', frameIndex: rep.frameIndex || 0,
      objectsInvolved: ['Browser_Console'], measuredValue: err.slice(0, 140), threshold: '0 errors',
      suspectedFiles: ['src/app/boot.js'], screenshot: shotMap.get(key) || ''
    });
  }
  writeScenarioShard(shardId, { name: scenarioName, framesSampled: rep.frameIndex || 0, violations: list.length, status: list.length ? 'FAIL' : 'PASS' }, list);
  return list;
}

export async function runScenarioWithShardGuard(shardId, scenarioName, testInfo, fn) {
  let completed = false;
  try {
    await fn();
    completed = true;
  } catch (err) {
    if (!completed && (/timeout|closed/i.test(String(err?.message || '')) || testInfo.status === 'timedOut')) {
      writeScenarioShard(shardId, { name: scenarioName, framesSampled: 0, violations: 1, status: 'TIMEOUT' }, [{
        ruleId: 'SCENARIO_TIMEOUT', ruleName: 'Scenario Execution Budget', severity: 'CRITICAL',
        scenario: scenarioName, actOrPhase: 'timeout', frameIndex: 0, objectsInvolved: ['Demo_Loop'],
        measuredValue: String(err?.message || 'Timeout').slice(0, 120), threshold: '<= 45s',
        suspectedFiles: ['src/ui/demo/DemoTransportActions.js', 'src/graphics/TransportRigBuilder.js']
      }]);
    }
    throw err;
  }
}
