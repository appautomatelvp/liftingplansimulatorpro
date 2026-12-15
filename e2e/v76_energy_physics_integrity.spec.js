// @purpose: Kiểm chứng đối chứng v7.6 @ 1920x1080 Intel Arc (Rơi thấp 0.55m không bung cửa vs rơi cao 4.0m bung mạnh, OpenTop 0 biến mất & 0mm lốp xuyên thành, FlatRack vỡ "Cái Bát Vỡ" 0 mô-tơ xanh giả, cấm cáp dây thun <= 1.015*L0)
import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const OUT_DIR = path.resolve(process.cwd(), 'test-results', 'v76_physics');

async function bootApp(page) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(`PAGEERROR: ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(`CONSOLE_ERROR: ${m.text()}`); });
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.goto('/app/?aaa_probe=1&lang=vi', { waitUntil: 'domcontentloaded', timeout: 30000 });
  await page.waitForFunction(() => Boolean(window.__LIFTING_RUNTIME__?.api && window.SafeLiftDestructionFx && window.__ISO_SELECTOR_API__), null, { timeout: 25000 });
  await page.waitForFunction(() => { const s = document.getElementById('app-loading-screen'); return !s || getComputedStyle(s).display === 'none' || parseFloat(getComputedStyle(s).opacity) < 0.05; }, null, { timeout: 15000 }).catch(() => {});
  await page.waitForTimeout(150);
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
      if (!sr.__origRenderForV76) sr.__origRenderForV76 = sr.render.bind(sr);
      sr.render = () => sr.renderer.render(sr.scene, cam);
    }
  }, { pos, target });
  await page.waitForTimeout(60);
}

test.describe.configure({ mode: 'parallel' });

test.describe('SafeLift3D v7.6 — Kinetic Energy Tiers, Broken-Bowl Fracture, Solid 5-Wall Guard & Zero Rubber-Band Cables (1920x1080)', () => {
  test('1. Low drop 0.55m (42G1 24t) -> doors stay CLOSED (<5 deg), spillCount === 0, container 100% visible', async ({ page }) => {
    const errors = await bootApp(page);
    await page.evaluate(() => {
      const rt = window.__LIFTING_RUNTIME__, st = rt.api.getState();
      st.transportMode = 'none'; st.beamType = 'spreader'; st.weight = 24;
      window.__ISO_SELECTOR_API__?.applyIsoSelection?.('42G1');
    });
    await page.waitForFunction(() => Boolean(window.sceneRenderer?.scene?.getObjectByName?.('Door_Left_Pivot')), null, { timeout: 12000 });
    const res = await page.evaluate(() => {
      const rt = window.__LIFTING_RUNTIME__, st = rt.api.getState(), phy = rt.api.getPhy();
      st.weight = 24; window.resetToInitialPreLiftState?.();
      window.SafeLiftDestructionFx?.evaluateCargoImpact?.({ state: st, phy, impactSpeedMps: 3.28, dropHeightM: 0.55, massKg: 24000, floorY: 0 });
      for (let i = 0; i < 120; i++) window.SafeLiftDestructionFx?.step?.(1 / 60, { state: st, phy, scene: window.sceneRenderer?.scene });
      rt.api.updateSceneAndTelemetry?.(); window.sceneRenderer?.render?.();
      const root = window.sceneRenderer?.scene?.getObjectByName?.('Cargo_Payload_Root');
      return { visible: Boolean(root?.visible), diag: window.SafeLiftDestructionFx?.getDiagnostics?.() };
    });
    await setCamera(page, [10.6, 3.2, 6.4], [2.4, 1.3, 0]);
    fs.mkdirSync(OUT_DIR, { recursive: true });
    await page.screenshot({ path: path.join(OUT_DIR, 'v76_low_drop_no_burst.png') });
    expect(res.visible).toBe(true);
    expect(res.diag.lastEnergy.tier).toBe('light');
    expect(res.diag.doors.maxDoorAngleDeg).toBeLessThan(5);
    expect(res.diag.interior.cartonCount).toBe(0);
    expect(errors).toEqual([]);
  });

  test('2. High drop 4.0m (42G1 24t) -> doors burst >90 deg, energy-scaled spill, 0 overlap, sleeping', async ({ page }) => {
    const errors = await bootApp(page);
    await page.evaluate(() => {
      const rt = window.__LIFTING_RUNTIME__, st = rt.api.getState();
      st.transportMode = 'none'; st.beamType = 'spreader'; st.weight = 24;
      window.__ISO_SELECTOR_API__?.applyIsoSelection?.('42G1');
    });
    await page.waitForFunction(() => Boolean(window.sceneRenderer?.scene?.getObjectByName?.('Door_Left_Pivot')), null, { timeout: 12000 });
    const res = await page.evaluate(() => {
      const rt = window.__LIFTING_RUNTIME__, st = rt.api.getState(), phy = rt.api.getPhy();
      st.weight = 24; window.resetToInitialPreLiftState?.();
      st.poseLock = false; phy.cargoPos.set(0, 4.0 + st.H * 0.5, 0); phy.cargoVel.set(0, -8.85, 0); phy.groundClearance = 4.0;
      (phy.cables || []).forEach((c) => { if (c.role === 'leg') c.broken = true; });
      (st.gear?.legs || []).forEach((l) => { if (l) l.broken = true; });
      window.SafeLiftDestructionFx?.evaluateCargoImpact?.({ state: st, phy, impactSpeedMps: 8.85, dropHeightM: 4.0, massKg: 24000, floorY: 0 });
      phy.cargoPos.set(0, st.H * 0.5, 0); phy.cargoVel.set(0, 0, 0); phy.groundClearance = 0;
      for (let i = 0; i < 240; i++) window.SafeLiftDestructionFx?.step?.(1 / 60, { state: st, phy, scene: window.sceneRenderer?.scene });
      if (phy.sparkGroup) { while (phy.sparkGroup.children.length) phy.sparkGroup.remove(phy.sparkGroup.children[0]); }
      rt.api.updateSceneAndTelemetry?.(); window.sceneRenderer?.render?.();
      const dL = window.sceneRenderer?.scene?.getObjectByName?.('Door_Left_Pivot'), dR = window.sceneRenderer?.scene?.getObjectByName?.('Door_Right_Pivot');
      const doorX = (dL && dR) ? (dL.getWorldPosition(new (dL.position.constructor)()).x + dR.getWorldPosition(new (dR.position.constructor)()).x) * 0.5 : st.L * 0.5;
      return { diag: window.SafeLiftDestructionFx?.getDiagnostics?.(), doorSign: doorX >= 0 ? 1 : -1, doorX };
    });
    const ds = res.doorSign;
    await setCamera(page, [res.doorX + ds * 6.8, 2.75, 4.4], [res.doorX + ds * 1.15, 0.82, 0.05]);
    fs.mkdirSync(OUT_DIR, { recursive: true });
    await page.screenshot({ path: path.join(OUT_DIR, 'v76_high_drop_energy_burst.png') });
    expect(res.diag.lastEnergy.tier).toBe('severe');
    expect(res.diag.doors.maxDoorAngleDeg).toBeGreaterThan(90);
    expect(res.diag.interior.cartonCount).toBeGreaterThanOrEqual(14);
    expect(res.diag.interior.maxPairOverlapMm).toBeLessThanOrEqual(8.0);
    expect(res.diag.interior.allSleeping).toBe(true);
    expect(errors).toEqual([]);
  });

  test('3. Open Top 42U1 drop 3.5m -> steel shell stays 100% visible (0 vanish!), 0mm tire wall clip', async ({ page }) => {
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
      st.poseLock = false; phy.cargoPos.set(0, 3.5 + st.H * 0.5, 0); phy.cargoVel.set(0, -8.3, 0); phy.groundClearance = 3.5;
      (phy.cables || []).forEach((c) => { if (c.role === 'leg') c.broken = true; });
      (st.gear?.legs || []).forEach((l) => { if (l) l.broken = true; });
      window.SafeLiftDestructionFx?.evaluateCargoImpact?.({ state: st, phy, impactSpeedMps: 8.3, dropHeightM: 3.5, massKg: 22000, floorY: 0 });
      phy.cargoPos.set(0, st.H * 0.5, 0); phy.cargoVel.set(0, 0, 0); phy.groundClearance = 0;
      for (let i = 0; i < 260; i++) window.SafeLiftDestructionFx?.step?.(1 / 60, { state: st, phy, scene: window.sceneRenderer?.scene });
      if (phy.sparkGroup) { while (phy.sparkGroup.children.length) phy.sparkGroup.remove(phy.sparkGroup.children[0]); }
      rt.api.updateSceneAndTelemetry?.(); window.sceneRenderer?.render?.();
      return window.SafeLiftDestructionFx?.getDiagnostics?.()?.openTop;
    });
    await setCamera(page, [8.4, 5.4, 11.0], [0.0, 1.35, 1.2]);
    fs.mkdirSync(OUT_DIR, { recursive: true });
    await page.screenshot({ path: path.join(OUT_DIR, 'v76_opentop_zero_wall_clip.png') });
    expect(res.openTopBreached).toBe(true);
    expect(res.containerShellVisible).toBe(true);
    expect(res.wallPenetrationMm).toBe(0);
    expect(res.tarpRipped).toBe(true);
    expect(res.ejectedRealCargoCount).toBeGreaterThanOrEqual(1);
    expect(errors).toEqual([]);
  });

  test('4. Flat Rack 42P3 OOG Broken-Bowl fracture 3.5m -> original wood+polyHood preserved, 0 fake blue motor, 0mm steel clip', async ({ page }) => {
    const errors = await bootApp(page);
    await page.evaluate(() => {
      const rt = window.__LIFTING_RUNTIME__, st = rt.api.getState();
      st.transportMode = 'none'; st.beamType = 'spreader'; st.oogHasCargo = true; st.oogCargoStyle = 'crate';
      window.__ISO_SELECTOR_API__?.applyIsoSelection?.('42P3');
    });
    await page.waitForFunction(() => Boolean(window.sceneRenderer?.scene?.getObjectByName?.('flatRackOogCargo')), null, { timeout: 12000 });
    const res = await page.evaluate(() => {
      const rt = window.__LIFTING_RUNTIME__, st = rt.api.getState(), phy = rt.api.getPhy();
      st.oogHasCargo = true; st.oogCargoStyle = 'crate'; window.resetToInitialPreLiftState?.();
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
      return window.SafeLiftDestructionFx?.getDiagnostics?.()?.crate;
    });
    const sp = res?.shellPos || [0, 0.9, 2.8];
    const bSgn = res?.breachSideZ >= 0 ? 1 : -1;
    await setCamera(page, [sp[0] + 6.4, 3.7, sp[2] + bSgn * 7.2], [sp[0] + 0.3, 0.95, sp[2] * 0.55]);
    fs.mkdirSync(OUT_DIR, { recursive: true });
    await page.screenshot({ path: path.join(OUT_DIR, 'v76_flatrack_bowl_fracture.png') });
    expect(res.shattered).toBe(true);
    expect(res.breachedShellVisible).toBe(true);
    expect(res.hasFakeBlueMotor).toBe(false);
    expect(res.flatRackOverlapMm).toBe(0);
    expect(res.allSleeping).toBe(true);
    expect(errors).toEqual([]);
  });

  test('5. Zero rubber-band cables during aggressive hoist under LOCKED 90-deg twistlocks -> max(chord/L0) <= 1.015 or MBL snap + 100% Reset', async ({ page }) => {
    const errors = await bootApp(page);
    await page.evaluate(() => {
      const rt = window.__LIFTING_RUNTIME__, st = rt.api.getState();
      st.beamType = 'spreader'; st.slingType = 'chain'; st.transportMode = 'trailer_to_ground';
      window.__ISO_SELECTOR_API__?.applyIsoSelection?.('42G1');
    });
    await page.waitForTimeout(350);
    const res = await page.evaluate(() => {
      const rt = window.__LIFTING_RUNTIME__, st = rt.api.getState(), phy = rt.api.getPhy();
      window.resetToInitialPreLiftState?.();
      phy._twistlockPinned = true; st.poseLock = true;
      let maxRatio = 0, anySnapped = false;
      for (let i = 0; i < 45; i++) {
        phy.hookPos.y += 0.12; phy.hookTarget.y = phy.hookPos.y;
        rt.api.stepPhysicsEngine?.(1 / 60);
        for (const c of phy.cables || []) {
          if (!c || !(c.L0 > 0.25)) continue;
          if (c.broken) { anySnapped = true; continue; }
          if (c._liveA && c._liveB) { const r = c._liveA.distanceTo(c._liveB) / c.L0; if (r > maxRatio) maxRatio = r; }
        }
      }
      rt.api.updateSceneAndTelemetry?.(); window.sceneRenderer?.render?.();
      return { maxRatio: +maxRatio.toFixed(4), anySnapped };
    });
    await setCamera(page, [11.5, 4.6, 10.5], [0, 2.2, 0]);
    fs.mkdirSync(OUT_DIR, { recursive: true });
    await page.screenshot({ path: path.join(OUT_DIR, 'v76_zero_rubberband_hoist.png') });
    const resetOk = await page.evaluate(() => {
      window.resetToInitialPreLiftState?.();
      const phy = window.__LIFTING_RUNTIME__?.api?.getPhy?.();
      return (phy?.cables || []).every((c) => !c?.broken);
    });
    console.log('[v76-ZeroRubberband]', JSON.stringify({ res, resetOk }));
    expect(res.anySnapped || res.maxRatio <= 1.015).toBe(true);
    expect(resetOk).toBe(true);
    expect(errors).toEqual([]);
  });
});
