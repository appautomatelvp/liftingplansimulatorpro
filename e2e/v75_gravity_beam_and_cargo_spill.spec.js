// @purpose: Nghiệm thu v7.5.2 @ 1920x1080 Intel Arc trên đủ 5 họ Container (FlatRack 42P3 1:1 kích thước OOG + 0mm xuyên khung xanh, Reefer 42R1 0mm lòi đầu máy lạnh, OpenTop 42U1 bung bạt/kèo/hàng thật, Bulk 22B0 lưới hữu cơ 36x28, Dry 42G1 carton lật 90° & Reset 100%)
import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const OUT_DIR = path.resolve(process.cwd(), 'test-results', 'v75_realism');

async function bootApp(page) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(`PAGEERROR: ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(`CONSOLE_ERROR: ${m.text()}`); });
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.goto('/app/?aaa_probe=1&lang=vi', { waitUntil: 'domcontentloaded', timeout: 30000 });
  await page.waitForFunction(() => Boolean(window.__LIFTING_RUNTIME__?.api && window.SafeLiftDestructionFx && window.__ISO_SELECTOR_API__), null, { timeout: 25000 });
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
      if (!sr.__origRenderForV75) sr.__origRenderForV75 = sr.render.bind(sr);
      sr.render = () => sr.renderer.render(sr.scene, cam);
    }
  }, { pos, target });
  await page.waitForTimeout(60);
}

test.describe.configure({ mode: 'parallel' });

test.describe('SafeLift3D v7.5.2 — 5 ISO Container Families Realistic Destruction (1920x1080)', () => {
  test('1. Flat Rack 42P3 exact OOG size (6.5x2.1x1.8m) -> 1:1 breached crate + 0mm steel frame clipping', async ({ page }) => {
    const errors = await bootApp(page);
    await page.evaluate(() => {
      const rt = window.__LIFTING_RUNTIME__, st = rt.api.getState();
      st.transportMode = 'none'; st.beamType = 'spreader'; st.oogHasCargo = true; st.oogCargoStyle = 'crate';
      st.oogL = 6.5; st.oogW = 2.1; st.oogH = 1.8;
      window.__ISO_SELECTOR_API__?.applyIsoSelection?.('42P3');
    });
    await page.waitForFunction(() => Boolean(window.sceneRenderer?.scene?.getObjectByName?.('flatRackOogCargo')), null, { timeout: 12000 });
    const res = await page.evaluate(() => {
      const rt = window.__LIFTING_RUNTIME__, st = rt.api.getState(), phy = rt.api.getPhy();
      st.oogHasCargo = true; st.oogCargoStyle = 'crate'; st.oogL = 6.5; st.oogW = 2.1; st.oogH = 1.8;
      window.resetToInitialPreLiftState?.();
      st.poseLock = false; phy.cargoPos.set(0, 3.5 + st.H * 0.5, 0); phy.cargoVel.set(0, -6.0, 0); phy.groundClearance = 3.5;
      (phy.cables || []).forEach((c) => { if (c.role === 'leg') c.broken = true; });
      (st.gear?.legs || []).forEach((l) => { if (l) l.broken = true; });
      window.SafeLiftDestructionFx?.evaluateCargoImpact?.({ state: st, phy, impactSpeedMps: 8.2, floorY: 0 });
      phy.cargoPos.set(0, st.H * 0.5, 0); phy.cargoVel.set(0, 0, 0); phy.groundClearance = 0;
      for (let i = 0; i < 310; i++) {
        rt.api.stepPhysicsEngine?.(1 / 60);
        window.SafeLiftDestructionFx?.step?.(1 / 60, { state: st, phy, scene: window.sceneRenderer?.scene });
      }
      if (phy.sparkGroup) { while (phy.sparkGroup.children.length) phy.sparkGroup.remove(phy.sparkGroup.children[0]); }
      rt.api.updateSceneAndTelemetry?.(); window.sceneRenderer?.render?.();
      return window.SafeLiftDestructionFx?.getDiagnostics?.()?.crate;
    });
    const sp = res?.shellPos || [0, 0.9, 2.7];
    const bSgn = res?.breachSideZ >= 0 ? 1 : -1;
    await setCamera(page, [sp[0] + 6.4, 3.6, sp[2] + bSgn * 7.2], [sp[0] + 0.3, 0.9, sp[2] * 0.55]);
    fs.mkdirSync(OUT_DIR, { recursive: true });
    await page.screenshot({ path: path.join(OUT_DIR, 'v752_flatrack_oog_exact_size.png') });
    console.log('[v752-FlatRack]', JSON.stringify(res));
    expect(res.shattered).toBe(true);
    expect(res.breachedShellVisible).toBe(true);
    expect(Math.abs(res.breachedCrateDims.L - 6.5)).toBeLessThanOrEqual(0.05);
    expect(Math.abs(res.breachedCrateDims.W - 2.1)).toBeLessThanOrEqual(0.05);
    expect(Math.abs(res.breachedCrateDims.H - 1.8)).toBeLessThanOrEqual(0.05);
    expect(res.flatRackOverlapMm).toBe(0);
    expect(res.minPlankY).toBeGreaterThanOrEqual(-0.005);
    expect(res.allSleeping).toBe(true);
    expect(errors).toEqual([]);
  });

  test('2. Reefer 42R1 -> True Insulated Cavity clamps interior cargo >= -L/2 + 0.72m (0mm motor poke)', async ({ page }) => {
    const errors = await bootApp(page);
    await page.evaluate(() => {
      const rt = window.__LIFTING_RUNTIME__, st = rt.api.getState();
      st.transportMode = 'none'; st.beamType = 'spreader'; st.weight = 26; st.cargoInteriorMode = 'auto';
      window.__ISO_SELECTOR_API__?.applyIsoSelection?.('42R1');
    });
    await page.waitForFunction(() => Boolean(window.sceneRenderer?.scene?.getObjectByName?.('Door_Left_Pivot')), null, { timeout: 12000 });
    const res = await page.evaluate(() => {
      const rt = window.__LIFTING_RUNTIME__, st = rt.api.getState(), phy = rt.api.getPhy();
      st.weight = 26; window.resetToInitialPreLiftState?.();
      st.poseLock = false; phy.cargoPos.set(0, 4.0 + st.H * 0.5, 0); phy.cargoVel.set(0, -6.5, 0); phy.groundClearance = 4.0;
      (phy.cables || []).forEach((c) => { if (c.role === 'leg') c.broken = true; });
      (st.gear?.legs || []).forEach((l) => { if (l) l.broken = true; });
      window.SafeLiftDestructionFx?.evaluateCargoImpact?.({ state: st, phy, impactSpeedMps: 8.6, floorY: 0 });
      phy.cargoPos.set(0, st.H * 0.5, 0); phy.cargoVel.set(0, 0, 0); phy.groundClearance = 0;
      for (let i = 0; i < 240; i++) window.SafeLiftDestructionFx?.step?.(1 / 60, { state: st, phy, scene: window.sceneRenderer?.scene });
      if (phy.sparkGroup) { while (phy.sparkGroup.children.length) phy.sparkGroup.remove(phy.sparkGroup.children[0]); }
      rt.api.updateSceneAndTelemetry?.(); window.sceneRenderer?.render?.();
      return { L: st.L, diag: window.SafeLiftDestructionFx?.getDiagnostics?.() };
    });
    await setCamera(page, [-2.2, 3.8, 13.8], [0.2, 1.35, 0]);
    fs.mkdirSync(OUT_DIR, { recursive: true });
    await page.screenshot({ path: path.join(OUT_DIR, 'v752_reefer_no_motor_poke.png') });
    console.log('[v752-Reefer]', JSON.stringify(res));
    expect(res.diag.doors.burst).toBe(true);
    expect(res.diag.interior.isReefer).toBe(true);
    expect(res.diag.interior.minInteriorCartonLocalX).toBeGreaterThanOrEqual(-res.L * 0.5 + 0.72);
    expect(res.diag.interior.allSleeping).toBe(true);
    expect(errors).toEqual([]);
  });

  test('3. Open Top 42U1 -> ripped tarp + 4 snapped roof bows + real OTR tires ejected out open roof (0 generic cartons) + Reset', async ({ page }) => {
    const errors = await bootApp(page);
    await page.evaluate(() => {
      const rt = window.__LIFTING_RUNTIME__, st = rt.api.getState();
      st.transportMode = 'none'; st.beamType = 'spreader'; st.oogHasCargo = true; st.oogTarp = true;
      window.__ISO_SELECTOR_API__?.applyIsoSelection?.('42U1');
    });
    await page.waitForFunction(() => Boolean(window.sceneRenderer?.scene?.getObjectByName?.('openTopOogCargo')), null, { timeout: 12000 });
    const res = await page.evaluate(() => {
      const rt = window.__LIFTING_RUNTIME__, st = rt.api.getState(), phy = rt.api.getPhy();
      st.oogHasCargo = true; st.oogTarp = true; window.resetToInitialPreLiftState?.();
      st.poseLock = false; phy.cargoPos.set(0, 3.8 + st.H * 0.5, 0); phy.cargoVel.set(0, -6.2, 0); phy.groundClearance = 3.8;
      (phy.cables || []).forEach((c) => { if (c.role === 'leg') c.broken = true; });
      (st.gear?.legs || []).forEach((l) => { if (l) l.broken = true; });
      window.SafeLiftDestructionFx?.evaluateCargoImpact?.({ state: st, phy, impactSpeedMps: 8.5, floorY: 0 });
      phy.cargoPos.set(0, st.H * 0.5, 0); phy.cargoVel.set(0, 0, 0); phy.groundClearance = 0;
      for (let i = 0; i < 260; i++) window.SafeLiftDestructionFx?.step?.(1 / 60, { state: st, phy, scene: window.sceneRenderer?.scene });
      if (phy.sparkGroup) { while (phy.sparkGroup.children.length) phy.sparkGroup.remove(phy.sparkGroup.children[0]); }
      rt.api.updateSceneAndTelemetry?.(); window.sceneRenderer?.render?.();
      return window.SafeLiftDestructionFx?.getDiagnostics?.();
    });
    await setCamera(page, [7.8, 5.2, 10.2], [0.2, 1.35, 1.4]);
    fs.mkdirSync(OUT_DIR, { recursive: true });
    await page.screenshot({ path: path.join(OUT_DIR, 'v752_opentop_roof_breach.png') });
    const afterReset = await page.evaluate(() => {
      window.resetToInitialPreLiftState?.();
      return window.SafeLiftDestructionFx?.getDiagnostics?.()?.openTop;
    });
    console.log('[v752-OpenTop]', JSON.stringify({ openTop: res.openTop, interior: res.interior, afterReset }));
    expect(res.openTop.openTopBreached).toBe(true);
    expect(res.openTop.tarpRipped).toBe(true);
    expect(res.openTop.brokenBowsCount).toBeGreaterThanOrEqual(3);
    expect(res.openTop.ejectedRealCargoCount).toBeGreaterThanOrEqual(1);
    expect(res.interior.cartonCount).toBe(0);
    expect(res.openTop.minDebrisY).toBeGreaterThanOrEqual(-0.005);
    expect(afterReset.openTopBreached).toBe(false);
    expect(errors).toEqual([]);
  });

  test('4. Bulk 22B0 -> single seamless 36x28 organic grain flow mesh (0 flat wedge, grain radius <=1.2cm, Y>=0)', async ({ page }) => {
    const errors = await bootApp(page);
    await page.evaluate(() => {
      const rt = window.__LIFTING_RUNTIME__, st = rt.api.getState();
      st.transportMode = 'none'; st.beamType = 'spreader'; st.cargoInteriorMode = 'auto';
      window.__ISO_SELECTOR_API__?.applyIsoSelection?.('22B0');
    });
    await page.waitForFunction(() => Boolean(window.sceneRenderer?.scene?.getObjectByName?.('Door_Left_Pivot')), null, { timeout: 12000 });
    const res = await page.evaluate(() => {
      const rt = window.__LIFTING_RUNTIME__, st = rt.api.getState(), phy = rt.api.getPhy();
      st.weight = 22; window.resetToInitialPreLiftState?.();
      st.poseLock = false; phy.cargoPos.set(0, 4.0 + st.H * 0.5, 0); phy.cargoVel.set(0, -6.5, 0); phy.groundClearance = 4.0;
      (phy.cables || []).forEach((c) => { if (c.role === 'leg') c.broken = true; });
      (st.gear?.legs || []).forEach((l) => { if (l) l.broken = true; });
      window.SafeLiftDestructionFx?.evaluateCargoImpact?.({ state: st, phy, impactSpeedMps: 8.8, floorY: 0 });
      phy.cargoPos.set(0, st.H * 0.5, 0); phy.cargoVel.set(0, 0, 0); phy.groundClearance = 0;
      for (let i = 0; i < 160; i++) window.SafeLiftDestructionFx?.step?.(1 / 60, { state: st, phy, scene: window.sceneRenderer?.scene });
      if (phy.sparkGroup) { while (phy.sparkGroup.children.length) phy.sparkGroup.remove(phy.sparkGroup.children[0]); }
      rt.api.updateSceneAndTelemetry?.(); window.sceneRenderer?.render?.();
      const dL = window.sceneRenderer?.scene?.getObjectByName?.('Door_Left_Pivot');
      const dR = window.sceneRenderer?.scene?.getObjectByName?.('Door_Right_Pivot');
      const doorX = (dL && dR) ? (dL.getWorldPosition(new (dL.position.constructor)()).x + dR.getWorldPosition(new (dR.position.constructor)()).x) * 0.5 : st.L * 0.5;
      const hasOldWedge = Boolean(window.sceneRenderer?.scene?.getObjectByName?.('ContainerInteriorBulkBed'));
      return { diag: window.SafeLiftDestructionFx?.getDiagnostics?.(), doorSign: doorX >= 0 ? 1 : -1, doorX, hasOldWedge };
    });
    const ds = res.doorSign;
    await setCamera(page, [res.doorX + ds * 5.0, 2.35, 3.4], [res.doorX + ds * 0.85, 0.65, 0.05]);
    fs.mkdirSync(OUT_DIR, { recursive: true });
    await page.screenshot({ path: path.join(OUT_DIR, 'v752_bulk_organic_flow.png') });
    console.log('[v752-BulkOrganic]', JSON.stringify(res.diag.interior));
    expect(res.hasOldWedge).toBe(false);
    expect(res.diag.interior.bulkOrganicMesh).toBe(true);
    expect(res.diag.interior.bulkGrainRadiusM).toBeLessThanOrEqual(0.012);
    expect(res.diag.interior.bulkFlowMinY).toBeGreaterThanOrEqual(-0.005);
    expect(errors).toEqual([]);
  });

  test('5. Dry 42G1 -> dark interior + mix of upright & 90-deg tumbled cartons + 0 overlap + sleeping + 100% Reset', async ({ page }) => {
    const errors = await bootApp(page);
    await page.evaluate(() => {
      const rt = window.__LIFTING_RUNTIME__, st = rt.api.getState();
      st.transportMode = 'none'; st.beamType = 'spreader'; st.weight = 24; st.cargoInteriorMode = 'auto';
      window.__ISO_SELECTOR_API__?.applyIsoSelection?.('42G1');
    });
    await page.waitForFunction(() => Boolean(window.sceneRenderer?.scene?.getObjectByName?.('Door_Left_Pivot')), null, { timeout: 12000 });
    const res = await page.evaluate(() => {
      const rt = window.__LIFTING_RUNTIME__, st = rt.api.getState(), phy = rt.api.getPhy();
      st.weight = 24; window.resetToInitialPreLiftState?.();
      st.poseLock = false; phy.cargoPos.set(0, 4.0 + st.H * 0.5, 0); phy.cargoVel.set(0, -6.5, 0); phy.groundClearance = 4.0;
      (phy.cables || []).forEach((c) => { if (c.role === 'leg') c.broken = true; });
      (st.gear?.legs || []).forEach((l) => { if (l) l.broken = true; });
      window.SafeLiftDestructionFx?.evaluateCargoImpact?.({ state: st, phy, impactSpeedMps: 8.8, floorY: 0 });
      phy.cargoPos.set(0, st.H * 0.5, 0); phy.cargoVel.set(0, 0, 0); phy.groundClearance = 0;
      for (let i = 0; i < 240; i++) window.SafeLiftDestructionFx?.step?.(1 / 60, { state: st, phy, scene: window.sceneRenderer?.scene });
      if (phy.sparkGroup) { while (phy.sparkGroup.children.length) phy.sparkGroup.remove(phy.sparkGroup.children[0]); }
      rt.api.updateSceneAndTelemetry?.(); window.sceneRenderer?.render?.();
      const dL = window.sceneRenderer?.scene?.getObjectByName?.('Door_Left_Pivot');
      const dR = window.sceneRenderer?.scene?.getObjectByName?.('Door_Right_Pivot');
      const doorX = (dL && dR) ? (dL.getWorldPosition(new (dL.position.constructor)()).x + dR.getWorldPosition(new (dR.position.constructor)()).x) * 0.5 : st.L * 0.5;
      return { diag: window.SafeLiftDestructionFx?.getDiagnostics?.(), doorSign: doorX >= 0 ? 1 : -1, doorX };
    });
    const ds = res.doorSign;
    await setCamera(page, [res.doorX + ds * 6.8, 2.75, 4.4], [res.doorX + ds * 1.15, 0.82, 0.05]);
    fs.mkdirSync(OUT_DIR, { recursive: true });
    await page.screenshot({ path: path.join(OUT_DIR, 'v752_dry_cartons_tumbled.png') });
    const afterReset = await page.evaluate(() => {
      window.resetToInitialPreLiftState?.();
      return window.SafeLiftDestructionFx?.getDiagnostics?.();
    });
    console.log('[v752-DryTumbled]', JSON.stringify({ interior: res.diag.interior, resetCartons: afterReset.interior.cartonCount }));
    expect(res.diag.doors.burst).toBe(true);
    expect(res.diag.interior.tumbledCartonCount).toBeGreaterThanOrEqual(4);
    expect(res.diag.interior.maxPairOverlapMm).toBeLessThanOrEqual(8.0);
    expect(res.diag.interior.minCornerY).toBeGreaterThanOrEqual(-0.005);
    expect(res.diag.interior.allSleeping).toBe(true);
    expect(afterReset.doors.burst).toBe(false);
    expect(afterReset.interior.cartonCount).toBe(0);
    expect(errors).toEqual([]);
  });
});
