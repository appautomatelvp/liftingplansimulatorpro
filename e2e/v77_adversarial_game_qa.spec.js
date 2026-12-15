// @purpose: Bộ kiểm định phản biện Adversarial Game QA v7.7 @ 1920x1080 Intel Arc chạy qua đủ 11 Luật Watchdog (cắt 2 cáp treo nghiêng 40° trên không không bung cửa, đập nghiêng Bulk 22B0 2 lưới 6-DOF 0mm xuyên sàn, OpenTop 42U1 DoubleSide & 0 mảnh gỗ, FlatRack 42P3 0 mảnh ván bay & Reset 100%)
import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const OUT_DIR = path.resolve(process.cwd(), 'test-results', 'v77_adversarial_qa');

async function bootApp(page) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(`PAGEERROR: ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(`CONSOLE_ERROR: ${m.text()}`); });
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.goto('/app/?aaa_probe=1&lang=vi', { waitUntil: 'domcontentloaded', timeout: 30000 });
  await page.waitForFunction(() => Boolean(window.__LIFTING_RUNTIME__?.api && window.SafeLiftDestructionFx && window.__ISO_SELECTOR_API__ && window.__SAFELIFT_AAA_WATCHDOG__), null, { timeout: 25000 });
  await page.waitForFunction(() => { const s = document.getElementById('app-loading-screen'); return !s || getComputedStyle(s).display === 'none' || parseFloat(getComputedStyle(s).opacity) < 0.05; }, null, { timeout: 15000 }).catch(() => {});
  await page.waitForTimeout(160);
  await page.evaluate(() => { window.SafeLiftAudio?.setMuted?.(true); window.simAudio?.setMuted?.(true); });
  return errors;
}

async function setCamera(page, pos, target) {
  await page.evaluate(({ pos: p, target: t }) => {
    const st = window.__LIFTING_RUNTIME__?.api?.getState?.();
    if (st?.cameraFollow) { st.cameraFollow.enabled = false; st.cameraFollow.smart = false; st.cameraFollow.behavior = 'lock'; st.cameraFollow.userManual = true; }
    const drawer = document.getElementById('right-side-drawer');
    if (drawer?.classList?.contains('drawer-open')) document.getElementById('btn-toggle-drawer')?.click?.();
    const sr = window.sceneRenderer;
    if (sr?.camera && sr?.renderer && sr?.scene) {
      const cam = sr.camera.clone();
      cam.fov = 42; cam.aspect = window.innerWidth / Math.max(1, window.innerHeight);
      cam.position.set(p[0], p[1], p[2]); cam.lookAt(t[0], t[1], t[2]);
      cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
      sr.invalidateShadows?.(); sr.renderer.render(sr.scene, cam);
      if (!sr.__origRenderForV77) sr.__origRenderForV77 = sr.render.bind(sr);
      sr.render = () => sr.renderer.render(sr.scene, cam);
    }
  }, { pos, target });
  await page.waitForTimeout(60);
}

test.describe.configure({ mode: 'parallel' });

test.describe('SafeLift3D v7.7 — Adversarial Game QA Suite (11 Watchdog Rules @ 1920x1080)', () => {
  test('1. Mid-air 2-leg cut on 22B0 hanging tilted 40 deg at 3.5m -> doorAngle === 0 deg & 0 bulk spill (NO_AIRBORNE_DOOR_BURST)', async ({ page }) => {
    const errors = await bootApp(page);
    await page.evaluate(() => {
      const rt = window.__LIFTING_RUNTIME__, st = rt.api.getState();
      st.transportMode = 'none'; st.beamType = 'spreader'; st.weight = 22;
      window.__ISO_SELECTOR_API__?.applyIsoSelection?.('22B0');
    });
    await page.waitForFunction(() => Boolean(window.sceneRenderer?.scene?.getObjectByName?.('Door_Left_Pivot')), null, { timeout: 12000 });
    const res = await page.evaluate(() => {
      const rt = window.__LIFTING_RUNTIME__, st = rt.api.getState(), phy = rt.api.getPhy();
      const wd = window.__SAFELIFT_AAA_WATCHDOG__;
      st.weight = 22; window.resetToInitialPreLiftState?.(); wd.resetReport(); wd.setContext({ scenario: 'v77_midair_cut' });
      // Suspend 22B0 airborne at 3.5m pitched ~40° with 2 legs cut — NEVER touching ground!
      st.poseLock = false;
      const root = window.sceneRenderer?.scene?.getObjectByName?.('Cargo_Payload_Root');
      phy.cargoPos.set(0, 3.5 + st.H * 0.5, 0);
      phy.cargoQuat.setFromAxisAngle(new (phy.cargoPos.constructor)(0, 0, 1), -40 * Math.PI / 180);
      phy.groundClearance = 2.0;
      if (root) { root.position.copy(phy.cargoPos); root.quaternion.copy(phy.cargoQuat); root.updateMatrixWorld(true); }
      // Even if an impact spike fires mid-air, NO_AIRBORNE_DOOR_BURST must keep doors strictly shut (0°)
      window.SafeLiftDestructionFx?.evaluateCargoImpact?.({ state: st, phy, impactSpeedMps: 8.5, dropHeightM: 3.5, massKg: 22000, floorY: 0 });
      for (let i = 0; i < 60; i++) window.SafeLiftDestructionFx?.step?.(1 / 60, { state: st, phy, scene: window.sceneRenderer?.scene });
      rt.api.updateSceneAndTelemetry?.(); window.sceneRenderer?.render?.();
      const qaViolations = wd.sampleNow().filter((v) => /NO_AIRBORNE|DOUBLE_SIDED|STRICT_MATERIAL/.test(v.ruleId));
      return { diag: window.SafeLiftDestructionFx?.getDiagnostics?.(), qa: wd.getLastSnapshot()?.destructionQa, qaViolations };
    });
    await setCamera(page, [9.2, 5.2, 8.6], [0.2, 3.8, 0]);
    fs.mkdirSync(OUT_DIR, { recursive: true });
    await page.screenshot({ path: path.join(OUT_DIR, 'v77_midair_cut_no_door_burst.png') });
    expect(res.diag.doors.maxDoorAngleDeg).toBe(0);
    expect(res.diag.interior.bulkActive).toBe(false);
    expect(res.qa.frontSideShellCount).toBe(0);
    expect(res.qaViolations).toEqual([]);
    expect(errors).toEqual([]);
  });

  test('2. Tilted ground impact on 22B0 -> doors never clip floor (doorMinY>=0), 6-DOF interior bulk stays inside OBB, mound seated at Y=0', async ({ page }) => {
    const errors = await bootApp(page);
    await page.evaluate(() => {
      const rt = window.__LIFTING_RUNTIME__, st = rt.api.getState();
      st.transportMode = 'none'; st.beamType = 'spreader'; st.weight = 22;
      window.__ISO_SELECTOR_API__?.applyIsoSelection?.('22B0');
    });
    await page.waitForFunction(() => Boolean(window.sceneRenderer?.scene?.getObjectByName?.('Door_Left_Pivot')), null, { timeout: 12000 });
    const res = await page.evaluate(() => {
      const rt = window.__LIFTING_RUNTIME__, st = rt.api.getState(), phy = rt.api.getPhy();
      const wd = window.__SAFELIFT_AAA_WATCHDOG__;
      st.weight = 22; window.resetToInitialPreLiftState?.(); wd.resetReport(); wd.setContext({ scenario: 'v77_tilted_bulk' });
      st.poseLock = false;
      const root = window.sceneRenderer?.scene?.getObjectByName?.('Cargo_Payload_Root');
      // Land tilted 18° nose-up / rear-down so rear corner touches floor Y = 0
      const pitchRad = 18 * Math.PI / 180;
      const halfY = Math.abs(Math.sin(pitchRad)) * (st.L * 0.5) + Math.abs(Math.cos(pitchRad)) * (st.H * 0.5);
      phy.cargoPos.set(0, halfY + 0.005, 0);
      phy.cargoQuat.setFromAxisAngle(new (phy.cargoPos.constructor)(0, 0, 1), pitchRad);
      phy.groundClearance = 0.005;
      if (root) { root.position.copy(phy.cargoPos); root.quaternion.copy(phy.cargoQuat); root.updateMatrixWorld(true); }
      window.SafeLiftDestructionFx?.evaluateCargoImpact?.({ state: st, phy, impactSpeedMps: 8.6, dropHeightM: 3.8, massKg: 22000, floorY: 0 });
      for (let i = 0; i < 160; i++) window.SafeLiftDestructionFx?.step?.(1 / 60, { state: st, phy, scene: window.sceneRenderer?.scene });
      if (phy.sparkGroup) { while (phy.sparkGroup.children.length) phy.sparkGroup.remove(phy.sparkGroup.children[0]); }
      rt.api.updateSceneAndTelemetry?.(); window.sceneRenderer?.render?.();
      const qaViolations = wd.sampleNow().filter((v) => /NO_AIRBORNE|NO_DOOR_FLOOR_CLIP|NO_FLOATING|STRICT_MATERIAL|DOUBLE_SIDED/.test(v.ruleId));
      return { diag: window.SafeLiftDestructionFx?.getDiagnostics?.(), qa: wd.getLastSnapshot()?.destructionQa, qaViolations };
    });
    await setCamera(page, [8.4, 3.0, 5.6], [2.4, 1.0, 0]);
    fs.mkdirSync(OUT_DIR, { recursive: true });
    await page.screenshot({ path: path.join(OUT_DIR, 'v77_tilted_impact_bulk_flow.png') });
    expect(res.diag.doors.burst).toBe(true);
    expect(res.qa.doorWorldMinY).toBeGreaterThanOrEqual(-0.005);
    expect(res.qa.interiorBulkPokeOutMm).toBeLessThanOrEqual(5.0);
    expect(res.diag.interior.bulkTwoMeshSeparated).toBe(true);
    expect(res.diag.interior.bulkFlowMinY).toBeGreaterThanOrEqual(0);
    expect(res.qaViolations).toEqual([]);
    expect(errors).toEqual([]);
  });

  test('3. Open Top 42U1 with OTR tires dropped 3.5m -> DoubleSide shell (0 FrontSide), 0 wood debris, 0mm tire wall clip', async ({ page }) => {
    const errors = await bootApp(page);
    await page.evaluate(() => {
      const rt = window.__LIFTING_RUNTIME__, st = rt.api.getState();
      st.transportMode = 'none'; st.beamType = 'spreader'; st.oogHasCargo = true; st.oogTarp = true;
      window.__ISO_SELECTOR_API__?.applyIsoSelection?.('42U1');
    });
    await page.waitForFunction(() => Boolean(window.sceneRenderer?.scene?.getObjectByName?.('openTopOogCargo') && window.sceneRenderer?.scene?.getObjectByName?.('Door_Left_Pivot')), null, { timeout: 12000 });
    const res = await page.evaluate(() => {
      const rt = window.__LIFTING_RUNTIME__, st = rt.api.getState(), phy = rt.api.getPhy();
      const wd = window.__SAFELIFT_AAA_WATCHDOG__;
      st.oogHasCargo = true; st.oogTarp = true; window.resetToInitialPreLiftState?.(); wd.resetReport();
      st.poseLock = false; phy.cargoPos.set(0, st.H * 0.5, 0); phy.groundClearance = 0;
      const root = window.sceneRenderer?.scene?.getObjectByName?.('Cargo_Payload_Root');
      if (root) { root.position.copy(phy.cargoPos); root.updateMatrixWorld(true); }
      window.SafeLiftDestructionFx?.evaluateCargoImpact?.({ state: st, phy, impactSpeedMps: 8.4, dropHeightM: 3.5, massKg: 22000, floorY: 0 });
      for (let i = 0; i < 240; i++) window.SafeLiftDestructionFx?.step?.(1 / 60, { state: st, phy, scene: window.sceneRenderer?.scene });
      if (phy.sparkGroup) { while (phy.sparkGroup.children.length) phy.sparkGroup.remove(phy.sparkGroup.children[0]); }
      rt.api.updateSceneAndTelemetry?.(); window.sceneRenderer?.render?.();
      const qaViolations = wd.sampleNow().filter((v) => /DOUBLE_SIDED|STRICT_MATERIAL|NO_AIRBORNE/.test(v.ruleId));
      return { diag: window.SafeLiftDestructionFx?.getDiagnostics?.()?.openTop, qa: wd.getLastSnapshot()?.destructionQa, qaViolations };
    });
    await setCamera(page, [8.4, 5.2, 10.6], [0.0, 1.35, 1.2]);
    fs.mkdirSync(OUT_DIR, { recursive: true });
    await page.screenshot({ path: path.join(OUT_DIR, 'v77_opentop_tires_double_sided.png') });
    expect(res.diag.containerShellVisible).toBe(true);
    expect(res.diag.wallPenetrationMm).toBe(0);
    expect(res.qa.frontSideShellCount).toBe(0);
    expect(res.qa.woodDebrisCount).toBe(0);
    expect(res.qaViolations).toEqual([]);
    expect(errors).toEqual([]);
  });

  test('4. Flat Rack 42P3 wooden OOG drop 3.5m -> 0 floating wood planks (maxSettledPlankMinY <= 0.04m), intact frame & 100% Reset', async ({ page }) => {
    const errors = await bootApp(page);
    await page.evaluate(() => {
      const rt = window.__LIFTING_RUNTIME__, st = rt.api.getState();
      st.transportMode = 'none'; st.beamType = 'spreader'; st.oogHasCargo = true; st.oogCargoStyle = 'crate';
      window.__ISO_SELECTOR_API__?.applyIsoSelection?.('42P3');
    });
    await page.waitForFunction(() => Boolean(window.sceneRenderer?.scene?.getObjectByName?.('flatRackOogCargo')), null, { timeout: 12000 });
    const res = await page.evaluate(() => {
      const rt = window.__LIFTING_RUNTIME__, st = rt.api.getState(), phy = rt.api.getPhy();
      const wd = window.__SAFELIFT_AAA_WATCHDOG__;
      st.oogHasCargo = true; st.oogCargoStyle = 'crate'; window.resetToInitialPreLiftState?.(); wd.resetReport();
      st.poseLock = false; phy.cargoPos.set(0, 3.5 + st.H * 0.5, 0); phy.cargoVel.set(0, -8.3, 0); phy.groundClearance = 3.5;
      (phy.cables || []).forEach((c) => { if (c.role === 'leg') c.broken = true; });
      (st.gear?.legs || []).forEach((l) => { if (l) l.broken = true; });
      window.SafeLiftDestructionFx?.evaluateCargoImpact?.({ state: st, phy, impactSpeedMps: 8.3, dropHeightM: 3.5, massKg: 22000, floorY: 0 });
      phy.cargoPos.set(0, st.H * 0.5, 0); phy.cargoVel.set(0, 0, 0); phy.groundClearance = 0;
      for (let i = 0; i < 310; i++) {
        rt.api.stepPhysicsEngine?.(1 / 60);
        window.SafeLiftDestructionFx?.step?.(1 / 60, { state: st, phy, scene: window.sceneRenderer?.scene });
      }
      if (phy.sparkGroup) { while (phy.sparkGroup.children.length) phy.sparkGroup.remove(phy.sparkGroup.children[0]); }
      rt.api.updateSceneAndTelemetry?.(); window.sceneRenderer?.render?.();
      const qaViolations = wd.sampleNow().filter((v) => /NO_FLOATING|DOUBLE_SIDED|NO_AIRBORNE/.test(v.ruleId));
      return { crate: window.SafeLiftDestructionFx?.getDiagnostics?.()?.crate, qa: wd.getLastSnapshot()?.destructionQa, qaViolations };
    });
    const sp = res.crate?.shellPos || [0, 0.9, 2.8];
    const bSgn = res.crate?.breachSideZ >= 0 ? 1 : -1;
    await setCamera(page, [sp[0] + 6.4, 3.6, sp[2] + bSgn * 7.2], [sp[0] + 0.3, 0.9, sp[2] * 0.55]);
    fs.mkdirSync(OUT_DIR, { recursive: true });
    await page.screenshot({ path: path.join(OUT_DIR, 'v77_flatrack_planks_grounded.png') });
    const afterReset = await page.evaluate(() => {
      window.resetToInitialPreLiftState?.();
      return window.SafeLiftDestructionFx?.getDiagnostics?.()?.crate;
    });
    expect(res.crate.shattered).toBe(true);
    expect(res.crate.allSleeping).toBe(true);
    expect(res.crate.maxSettledPlankMinY).toBeLessThanOrEqual(0.04);
    expect(res.crate.flatRackOverlapMm).toBe(0);
    expect(res.qaViolations).toEqual([]);
    expect(afterReset.shattered).toBe(false);
    expect(errors).toEqual([]);
  });
});
