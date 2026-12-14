// @purpose: E2E Watchdog Chromium 1920x1080 giám sát 6 Luật AAA qua 4 kịch bản thực chiến & tự sinh auto_memory/AAA_DEFECT_REPORT.md
import fs from 'node:fs';
import path from 'node:path';
import { test, expect } from '@playwright/test';
import { writeAaaDefectReport } from '../scripts/aaa_defect_reporter.mjs';

const DEFECT_SHOT_DIR = path.resolve('test-results/aaa_defects');
const STATE_LOG_PATH = path.join(DEFECT_SHOT_DIR, 'run_state.json');

function loadRunState() {
  try { return JSON.parse(fs.readFileSync(STATE_LOG_PATH, 'utf8')); }
  catch { return { violations: [], scenarios: [] }; }
}

function saveAndEmitReport(scenarioEntry, newViolations) {
  fs.mkdirSync(DEFECT_SHOT_DIR, { recursive: true });
  const st = loadRunState();
  st.scenarios = st.scenarios.filter((s) => s.name !== scenarioEntry.name);
  st.scenarios.push(scenarioEntry);
  st.violations = st.violations.filter((v) => v.scenarioGroup !== scenarioEntry.name);
  for (const v of newViolations) st.violations.push({ ...v, scenarioGroup: scenarioEntry.name });
  fs.writeFileSync(STATE_LOG_PATH, JSON.stringify(st, null, 2), 'utf8');
  writeAaaDefectReport({ violations: st.violations, scenariosSummary: st.scenarios, viewport: '1920x1080' });
}

async function bootAppWithProbe(page, query = 'lang=vi&cargo=iso40&iso=42G1&beam=container_spreader&stsFleet=twin_sts') {
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(String(e)));

  await page.goto(`/app/?aaa_probe=1&${query}`, { waitUntil: 'domcontentloaded' });
  await expect(page.locator('#canvas-container canvas')).toBeVisible({ timeout: 25000 });
  await page.waitForFunction(() => {
    const sp = document.getElementById('app-loading-screen');
    return (!sp || getComputedStyle(sp).display === 'none' || Number(getComputedStyle(sp).opacity) < 0.05)
      && Boolean(window.__SAFELIFT_AAA_WATCHDOG__);
  }, { timeout: 25000 });
  await page.evaluate(() => {
    window.__SAFELIFT_AAA_WATCHDOG__?.start?.({ scenario: 'boot', actOrPhase: 'ready' });
    window.__SAFELIFT_AAA_WATCHDOG__?.resetReport?.();
  });
  return errors;
}

async function collectAndSnap(page, scenarioName, consoleErrors) {
  const rep = await page.evaluate(() => {
    window.__SAFELIFT_AAA_WATCHDOG__?.sampleNow?.();
    return window.__SAFELIFT_AAA_WATCHDOG__?.getReport?.() || { frameIndex: 0, violations: [] };
  });
  const list = [...(rep.violations || [])];
  for (const err of consoleErrors) {
    list.push({
      ruleId: 'CONSOLE_RUNTIME_ERROR', ruleName: 'Zero Console/Page Error', severity: 'CRITICAL',
      scenario: scenarioName, actOrPhase: rep.context?.actOrPhase || 'runtime', frameIndex: rep.frameIndex || 0,
      objectsInvolved: ['Browser_Console'], measuredValue: err.slice(0, 140), threshold: '0 errors',
      suspectedFiles: ['src/app/boot.js']
    });
  }
  if (list.length > 0) {
    fs.mkdirSync(DEFECT_SHOT_DIR, { recursive: true });
    const first = list[0];
    const tag = scenarioName.replace(/[^a-zA-Z0-9]+/g, '_').slice(0, 24);
    const shotRel = `test-results/aaa_defects/${tag}_${first.ruleId}_${first.frameIndex || 0}.png`;
    await page.screenshot({ path: path.resolve(shotRel), fullPage: false });
    list.forEach((v) => { v.screenshot = shotRel; });
  }
  saveAndEmitReport({ name: scenarioName, framesSampled: rep.frameIndex || 0, violations: list.length }, list);
  return list;
}

test.describe('SafeLift3D v7.1 — AAA Physics & 3D Visual Reality Watchdog (1920x1080)', () => {
  test.use({ viewport: { width: 1920, height: 1080 } });

  test('1. Full 8-Act Cinema Demo (Open Yard & Trailer A <-> B) passes 6 AAA Rules & HỒI 1..8 fit 1920x1080', async ({ page }) => {
    test.setTimeout(120000);
    const errors = await bootAppWithProbe(page);
    await page.evaluate(() => window.__SAFELIFT_AAA_WATCHDOG__.setContext({ scenario: 'Scenario_1_Full_8Act_Demo', actOrPhase: 'OpenYard' }));

    // Open-yard Demo Acts 1..8
    await page.click('[data-dock-demo]');
    await expect(page.locator('#demo-cinema-hud.is-visible')).toBeVisible({ timeout: 10000 });
    const pills = page.locator('#demo-chapters-row .demo-chapter-pill');
    const count = await pills.count();
    expect(count).toBeGreaterThanOrEqual(7);

    const hudBounds = await page.evaluate(() => {
      const els = Array.from(document.querySelectorAll('#demo-chapters-row .demo-chapter-pill'));
      return { winH: window.innerHeight, maxBot: Math.max(...els.map((e) => e.getBoundingClientRect().bottom)) };
    });
    expect(hudBounds.maxBot).toBeLessThanOrEqual(hudBounds.winH - 6);

    for (const actIdx of [0, 2, 3, 5, Math.min(7, count - 1)]) {
      await page.evaluate((idx) => {
        window.__SAFELIFT_AAA_WATCHDOG__?.markExpectedJump?.(3);
        window.__SAFELIFT_AAA_WATCHDOG__?.setContext?.({ actOrPhase: `OpenYard_Act_${idx + 1}` });
      }, actIdx);
      await pills.nth(actIdx).click();
      await page.waitForTimeout(550);
      await page.evaluate(() => window.__SAFELIFT_AAA_WATCHDOG__?.sampleNow?.());
    }
    await page.click('#btn-demo-stop');
    await page.waitForTimeout(300);

    // Trailer A <-> B Demo sample
    await page.evaluate(() => window.__SAFELIFT_AAA_WATCHDOG__?.markExpectedJump?.(4));
    const isClosed = await page.locator('#right-side-drawer').evaluate((el) => el.classList.contains('drawer-closed'));
    if (isClosed) await page.click('#btn-toggle-drawer');
    await page.click('[data-testid="tab-site"]');
    await page.click('[data-transport-mode="trailer_to_trailer"]');
    await page.waitForTimeout(600);
    await page.click('[data-dock-demo]');
    await expect(page.locator('#demo-cinema-hud.is-visible')).toBeVisible({ timeout: 8000 });
    for (const actIdx of [0, 3, 5]) {
      await page.evaluate((idx) => {
        window.__SAFELIFT_AAA_WATCHDOG__?.markExpectedJump?.(3);
        window.__SAFELIFT_AAA_WATCHDOG__?.setContext?.({ actOrPhase: `TruckAB_Act_${idx + 1}` });
      }, actIdx);
      await pills.nth(actIdx).click();
      await page.waitForTimeout(500);
      await page.evaluate(() => window.__SAFELIFT_AAA_WATCHDOG__?.sampleNow?.());
    }
    await page.click('#btn-demo-stop');

    const vList = await collectAndSnap(page, '1. Full 8-Act Cinema Demo (Yard + Truck A/B)', errors);
    expect(vList, `AAA Watchdog violations in Demo: ${JSON.stringify(vList, null, 2)}`).toEqual([]);
  });

  test('2. 6-DOF Autonomous Sandbox across 5 Hard Seeds (Jammed Twistlocks, Hidden CoG, Storm Wind)', async ({ page }) => {
    test.setTimeout(90000);
    const errors = await bootAppWithProbe(page);
    const hardSeeds = [3, 7, 17, 29, 42];
    for (const seed of hardSeeds) {
      await page.evaluate((s) => {
        window.__SAFELIFT_AAA_WATCHDOG__?.markExpectedJump?.(4);
        window.__SAFELIFT_AAA_WATCHDOG__?.setContext?.({ scenario: 'Scenario_2_Random_6DOF', actOrPhase: `Seed_${s}` });
        window.__LIFTING_RUNTIME__?.randomSandboxUi?.applySeed?.(s);
      }, seed);
      await page.waitForTimeout(450);
      await page.evaluate(() => {
        window.__LIFTING_RUNTIME__?.physicsPort?.pretension?.();
      });
      await page.waitForTimeout(350);
      await page.evaluate(() => window.__SAFELIFT_AAA_WATCHDOG__?.sampleNow?.());
    }
    const vList = await collectAndSnap(page, '2. 6-DOF Autonomous Sandbox (5 Hard Seeds)', errors);
    expect(vList, `AAA Watchdog violations in Sandbox: ${JSON.stringify(vList, null, 2)}`).toEqual([]);
  });

  test('3. Dirty User Workflows: Hot-Swap Hook<->STS/OHF/Cable, Corner Twistlocks, Tipper 0->45deg & Cut+Reset Heal', async ({ page }) => {
    test.setTimeout(100000);
    const errors = await bootAppWithProbe(page);
    await page.evaluate(() => window.__SAFELIFT_AAA_WATCHDOG__.setContext({ scenario: 'Scenario_3_Dirty_Workflows', actOrPhase: 'HotSwap' }));

    // Hot-swap lifting configurations while suspended
    await page.evaluate(() => {
      window.__SAFELIFT_AAA_WATCHDOG__?.markExpectedJump?.(3);
      window.setUniformCargoLiftClearance?.(2.2);
    });
    await page.waitForTimeout(350);
    for (const mode of ['cable', 'direct']) {
      await page.evaluate((m) => {
        window.__SAFELIFT_AAA_WATCHDOG__?.markExpectedJump?.(3);
        window.__SAFELIFT_AAA_WATCHDOG__?.setContext?.({ actOrPhase: `STS_${m}` });
        const st = window.__LIFTING_RUNTIME__?.state;
        if (st) st.stsAttachMode = m;
        window.__LIFTING_RUNTIME__?.physicsPort?.rebuild?.(false);
      }, mode);
      await page.waitForTimeout(350);
    }

    // Individual FL/FR/RL/RR twistlock corner toggles + Tipper 0->45->0 deg
    await page.evaluate(() => {
      window.__SAFELIFT_AAA_WATCHDOG__?.markExpectedJump?.(4);
      window.__SAFELIFT_AAA_WATCHDOG__?.setContext?.({ actOrPhase: 'Twistlocks_And_Tipper' });
      const st = window.__LIFTING_RUNTIME__?.state;
      if (st) { st.transportMode = 'trailer_to_ground'; st.transportTrailerAId = 'CONTAINER_TIPPER_40FT'; }
      window.__LIFTING_RUNTIME__?.transportPanel?.syncAll?.({ resetCargoPose: true });
      const il = window.__SAFELIFT_TWISTLOCK_INTERLOCK__;
      for (const c of ['FL', 'FR', 'RL', 'RR']) il?.toggleRigLock?.('A', false, { cornerId: c, trailerMinY: 0 });
      window.GFX?.applyTipperAngleInScene?.({ scene: window.sceneRenderer?.scene, state: st, phy: window.__LIFTING_RUNTIME__?.phy, angleDeg: 45, rigId: 'A' });
    });
    await page.waitForTimeout(450);
    await page.evaluate(() => window.__SAFELIFT_AAA_WATCHDOG__?.sampleNow?.());

    // Reset healing check
    await page.evaluate(() => {
      window.__SAFELIFT_AAA_WATCHDOG__?.markExpectedJump?.(4);
      window.__SAFELIFT_AAA_WATCHDOG__?.setContext?.({ actOrPhase: 'Reset_Heal' });
      const st = window.__LIFTING_RUNTIME__?.state;
      if (st) st.transportTipperAngleDeg = 0;
      window.__LIFTING_RUNTIME__?.physicsPort?.resetPreLift?.();
    });
    await page.waitForTimeout(400);
    const healed = await page.evaluate(() => {
      const phy = window.__LIFTING_RUNTIME__?.phy;
      return { broken: (phy?.cables || []).filter((c) => c?.broken).length };
    });
    expect(healed.broken).toBe(0);

    const vList = await collectAndSnap(page, '3. Dirty Workflows (Hot-Swap, 4-Corner, Tipper, Reset)', errors);
    expect(vList, `AAA Watchdog violations in Dirty Workflows: ${JSON.stringify(vList, null, 2)}`).toEqual([]);
  });

  test('4. Sudden Demo Esc Abort at Act 4 & Act 6 restores 100% pre-demo state', async ({ page }) => {
    test.setTimeout(90000);
    const errors = await bootAppWithProbe(page);
    await page.evaluate(() => window.__SAFELIFT_AAA_WATCHDOG__.setContext({ scenario: 'Scenario_4_Esc_Abort', actOrPhase: 'Baseline' }));
    const before = await page.evaluate(() => {
      const st = window.__LIFTING_RUNTIME__?.state;
      return { cargoType: st?.cargoType, beamType: st?.beamType, weight: st?.weight, slope: st?.groundSlopeDeg || 0 };
    });

    for (const actIdx of [3, 5]) {
      await page.click('[data-dock-demo]');
      await expect(page.locator('#demo-cinema-hud.is-visible')).toBeVisible({ timeout: 8000 });
      await page.evaluate((idx) => {
        window.__SAFELIFT_AAA_WATCHDOG__?.markExpectedJump?.(4);
        window.__SAFELIFT_AAA_WATCHDOG__?.setContext?.({ actOrPhase: `Esc_Act_${idx + 1}` });
      }, actIdx);
      await page.locator('#demo-chapters-row .demo-chapter-pill').nth(actIdx).click();
      await page.waitForTimeout(500);
      await page.keyboard.press('Escape');
      await page.waitForTimeout(450);

      const after = await page.evaluate(() => {
        const st = window.__LIFTING_RUNTIME__?.state;
        const hudVisible = document.getElementById('demo-cinema-hud')?.classList.contains('is-visible') || false;
        return { hudVisible, cargoType: st?.cargoType, beamType: st?.beamType, weight: st?.weight, slope: st?.groundSlopeDeg || 0 };
      });
      expect(after.hudVisible).toBe(false);
      expect(after.cargoType).toBe(before.cargoType);
      expect(after.beamType).toBe(before.beamType);
      expect(after.weight).toBe(before.weight);
    }

    const vList = await collectAndSnap(page, '4. Sudden Demo Esc Abort (Act 4 & Act 6)', errors);
    expect(vList, `AAA Watchdog violations in Esc Abort: ${JSON.stringify(vList, null, 2)}`).toEqual([]);
  });
});
