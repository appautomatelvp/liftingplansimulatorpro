// @purpose: Kiểm định Playwright 1920x1080 v9.3: Đối chứng rơi 2.25t Rỗng vs 30.48t Đầy, Đứt lệch tâm dây chuyền 32t, Sập 28t xuống moóc (kịch bầu hơi/đứt Kingpin/móp sàn) & Reset sạch 100%
import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const OUT_DIR = path.resolve('artifacts/v93_mass_impact_audit');

async function stepSim(page, frames = 60) {
  await page.evaluate((n) => {
    const rt = window.__LIFTING_RUNTIME__;
    const st = rt.api.getState(), phy = rt.api.getPhy(), sc = window.sceneRenderer?.scene;
    for (let i = 0; i < n; i++) {
      rt.api.stepPhysicsEngine(1 / 60);
      window.SafeLiftDestructionFx?.step?.(1 / 60, { state: st, phy, scene: sc });
    }
    window.sceneRenderer?.render?.();
  }, frames);
}

test('v9.3 Realistic Mass Chain, Impact Denting & Heavy Chassis Shock Contrast (1920x1080)', async ({ page }) => {
  test.setTimeout(95_000);
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));

  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.goto('/app/?aaa_probe=1&cargo=container&iso=22G1', { waitUntil: 'domcontentloaded', timeout: 30_000 });
  await page.waitForFunction(() => document.body.classList.contains('app-ready') && Boolean(window.__LIFTING_RUNTIME__?.api && window.__SAFELIFT_FAILURE_LAB__?.runScenario), null, { timeout: 35_000 });
  await page.locator('#btn-close-drawer').click({ timeout: 1_500 }).catch(() => {});
  await page.waitForTimeout(350);

  // 1) Contrast Drop A: 2.25t Empty 22G1 drop from 3.2m
  const emptyRes = await page.evaluate(() => window.__SAFELIFT_FAILURE_LAB__.runScenario('contrast_empty_2t_vs_heavy_30t', { regime: 'empty', immediate: true }));
  expect(emptyRes.ok).toBe(true);
  expect(emptyRes.weightT).toBe(2.25);
  await stepSim(page, 95);
  const emptyTelemetry = await page.evaluate(() => {
    const diag = window.SafeLiftDestructionFx?.getDiagnostics?.() || {};
    const ep = window.__LIFTING_RUNTIME__.phy._liveContactFriction?.restitution ?? 0;
    return { lastEnergy: diag.lastEnergy, ep };
  });
  await page.screenshot({ path: path.join(OUT_DIR, '01_empty_2t_drop_impact.png'), animations: 'disabled', timeout: 25_000 });

  // Reset cleanly between scenarios
  await page.evaluate(() => { window.resetToInitialPreLiftState?.(); window.sceneRenderer?.render?.(); });
  await stepSim(page, 10);

  // 2) Contrast Drop B: 30.48t Heavy 22G1 drop from 3.2m -> massive Ek (>9x empty), dead-heavy low restitution, dent + dunnage crush
  const heavyRes = await page.evaluate(() => window.__SAFELIFT_FAILURE_LAB__.runScenario('contrast_empty_2t_vs_heavy_30t', { regime: 'heavy', immediate: true }));
  expect(heavyRes.ok).toBe(true);
  expect(heavyRes.weightT).toBe(30.48);
  await stepSim(page, 110);
  const heavyTelemetry = await page.evaluate(() => {
    const diag = window.SafeLiftDestructionFx?.getDiagnostics?.() || {};
    const phy = window.__LIFTING_RUNTIME__.phy;
    return {
      lastEnergy: diag.lastEnergy,
      restitution: phy._liveContactFriction?.restitution ?? 0,
      groundClearance: phy.groundClearance
    };
  });
  expect(heavyTelemetry.restitution).toBeLessThanOrEqual(0.04);
  expect((heavyTelemetry.lastEnergy?.energyKj || 0)).toBeGreaterThan((emptyTelemetry.lastEnergy?.energyKj || 0) * 6);
  await page.screenshot({ path: path.join(OUT_DIR, '02_heavy_30t_drop_impact.png'), animations: 'disabled', timeout: 25_000 });

  // 3) 32t Eccentric Snap & Cascade
  await page.evaluate(() => window.resetToInitialPreLiftState?.());
  const snapRes = await page.evaluate(() => window.__SAFELIFT_FAILURE_LAB__.runScenario('eccentric_snap_32t', { immediate: true }));
  expect(snapRes.ok).toBe(true);
  await stepSim(page, 70);
  const snapStats = await page.evaluate(() => {
    const phy = window.__LIFTING_RUNTIME__.phy, st = window.__LIFTING_RUNTIME__.api.getState();
    const broken = Math.max((phy.cables || []).filter((c) => c?.broken).length, (st.gear?.legs || []).filter((l) => l?.broken).length);
    return { broken, tiltDeg: Math.abs(Number(phy.tiltDeg) || 0) };
  });
  expect(snapStats.broken).toBeGreaterThanOrEqual(1);
  await page.screenshot({ path: path.join(OUT_DIR, '03_eccentric_32t_snap_cascade.png'), animations: 'disabled', timeout: 25_000 });

  // 4) 28t Drop-on-Chassis Shock -> Reset heals 100%
  await page.evaluate(() => window.resetToInitialPreLiftState?.());
  const chRes = await page.evaluate(() => window.__SAFELIFT_FAILURE_LAB__.runScenario('heavy_drop_chassis_28t', { immediate: true }));
  expect(chRes.ok).toBe(true);
  await page.waitForFunction(() => Boolean(window.sceneRenderer?.scene?.getObjectByName?.('SafeLiftTransportFleetGroup')?.userData?.transportLoaded), null, { timeout: 25_000 });
  await stepSim(page, 95);
  await page.screenshot({ path: path.join(OUT_DIR, '04_heavy_28t_drop_on_chassis.png'), animations: 'disabled', timeout: 25_000 });

  await page.evaluate(() => { window.resetToInitialPreLiftState?.(); window.sceneRenderer?.render?.(); });
  await stepSim(page, 10);
  const afterReset = await page.evaluate(() => ({
    broken: (window.__LIFTING_RUNTIME__.phy.cables || []).filter((c) => c?.broken).length,
    decals: window.sceneRenderer?.scene?.getObjectByName?.('SafeLiftImpactDecals')?.children?.length || 0
  }));
  expect(afterReset.broken).toBe(0);
  expect(afterReset.decals).toBe(0);
  await page.screenshot({ path: path.join(OUT_DIR, '05_after_reset_healed.png'), animations: 'disabled', timeout: 25_000 });

  expect(errors).toEqual([]);
});
