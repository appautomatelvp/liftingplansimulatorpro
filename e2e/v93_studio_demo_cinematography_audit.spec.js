// @purpose: Kiểm định E2E Studio Cinema Demo v9.6 @ 1920x1080 (--workers=1): 80-85% Bao Quát Toàn Cảnh đảo hướng, tối đa 20% Trung Cận >=3.8m (cấm <3.5m), 6 Archetypes HUD, 0 Raycast che khuất & FPS>=50
import fs from 'node:fs';
import path from 'node:path';
import { test, expect } from '@playwright/test';

const OUT_DIR = path.resolve('artifacts/v93_studio_demo_audit');

async function sampleStudioShot(page, durationMs = 1500) {
  return page.evaluate((ms) => new Promise((resolve) => {
    const deltas = [];
    const cam = window.sceneRenderer?.camera;
    const ctrls = window.sceneRenderer?.controls;
    let last = performance.now();
    let start = last;
    let count = 0;
    let prev = cam?.position ? { x: cam.position.x, y: cam.position.y, z: cam.position.z } : null;
    let totalDist = 0, moveSec = 0, minCamDistM = Infinity;

    const tick = (now) => {
      const dt = now - last;
      last = now;
      count += 1;
      if (count <= 15) {
        start = now;
        prev = cam?.position ? { x: cam.position.x, y: cam.position.y, z: cam.position.z } : null;
        requestAnimationFrame(tick);
        return;
      }
      if (dt > 0 && dt < 1000) {
        deltas.push(dt);
        if (cam?.position && ctrls?.target) {
          minCamDistM = Math.min(minCamDistM, Math.hypot(cam.position.x - ctrls.target.x, cam.position.y - ctrls.target.y, cam.position.z - ctrls.target.z));
        }
        if (cam?.position && prev) {
          const d = Math.hypot(cam.position.x - prev.x, cam.position.y - prev.y, cam.position.z - prev.z);
          if (d < 1.8) { totalDist += d; moveSec += dt / 1000; }
          prev = { x: cam.position.x, y: cam.position.y, z: cam.position.z };
        }
      }
      if (now - start < ms) requestAnimationFrame(tick);
      else {
        const avgDt = deltas.length ? deltas.reduce((a, b) => a + b, 0) / deltas.length : 16.67;
        const dir = window.SafeLiftDemo?.getCinemaDirector?.();
        const st = dir?.getState?.() || {};
        const tel = dir?.getActiveShotTelemetry?.() || {};
        const cuts = dir?.getCutLog?.() || [];
        const dna = window.SafeLiftDemo?.getSceneDna?.() || null;
        const plan = dir?.getShotPlan?.() || null;
        resolve({
          avgFps: +(1000 / Math.max(1, avgDt)).toFixed(1),
          dpr: +(window.sceneRenderer?.renderer?.getPixelRatio?.() ?? 1).toFixed(2),
          archetypeId: st.archetypeId,
          shotId: st.activeShotId,
          mode: st.activeMode,
          wideRatio: st.wideRatio ?? 0,
          wideShotCountRatio: st.wideShotCountRatio ?? 0,
          closeUpShotCount: st.closeUpShotCount ?? 0,
          minWideGapBetweenCloseUps: st.minWideGapBetweenCloseUps ?? 0,
          minCloseUpDistanceM: st.minCloseUpDistanceM ?? null,
          minCamDistM: Number.isFinite(minCamDistM) ? +minCamDistM.toFixed(3) : 99,
          quadrantsCovered: st.quadrantsCovered || 0,
          centerRayClear: tel.centerRayClear !== false,
          visibilityRatio: tel.visibilityRatio ?? 1.0,
          cameraSpeedMps: +(totalDist / Math.max(0.1, moveSec)).toFixed(3),
          maxCutErrMs: cuts.length ? Math.max(...cuts.map((c) => c.errorMs || 0)) : 0,
          hasAnyTruck: Boolean(dna?.supportDna?.hasAnyTruck),
          riggingKind: dna?.riggingDna?.kind || '',
          plannedAnchors: (plan?.shots || []).map((s) => s.anchorId)
        });
      }
    };
    requestAnimationFrame(tick);
  }), durationMs);
}

async function switchCombo(page, cfg) {
  await page.evaluate((c) => {
    const rt = window.__LIFTING_RUNTIME__, st = rt.api.getState();
    if (c.isoCode) window.__ISO_SELECTOR_API__?.applyIsoSelection?.(c.isoCode);
    else { st.cargoType = c.cargoType; st.isoCode = null; st.beamL = undefined; }
    st.beamType = c.beamType;
    if (c.hitchType) st.hitchType = c.hitchType;
    if (c.stsAttach) st.stsAttachMode = c.stsAttach;
    if (c.stsFleet) st.stsFleetFamily = c.stsFleet;
    if (c.oogHasCargo !== undefined) st.oogHasCargo = c.oogHasCargo;
    st.transportMode = c.transportMode;
    if (c.trailerA) st.transportTrailerAId = c.trailerA;
    if (c.trailerB) st.transportTrailerBId = c.trailerB;
    rt.api.rebuildCargoAndRig?.(true);
    if (!c.isoCode) document.getElementById('btn-fit-beam-cargo')?.click?.();
    rt.transportPanel?.syncAll?.({ resetCargoPose: true });
    if (document.getElementById('right-side-drawer')?.classList.contains('drawer-open')) {
      document.getElementById('btn-close-drawer')?.click();
    }
  }, cfg);
  if (cfg.transportMode !== 'none') {
    await page.waitForFunction(() => Boolean(window.sceneRenderer?.scene?.getObjectByName?.('SafeLiftTransportFleetGroup')?.userData?.transportLoaded), null, { timeout: 20000 }).catch(() => {});
  }
  if (cfg.isoCode) {
    await page.waitForFunction(() => Boolean(window.sceneRenderer?.scene?.getObjectByName?.('IsoContainerGlbRoot')), null, { timeout: 15000 }).catch(() => {});
  }
  await page.waitForTimeout(350);
}

test.describe('SafeLift3D v9.3 — Studio Demo Cinematography & 6 Archetypes Audit (1920x1080)', () => {
  test('Audits 6 Director Archetypes HUD cycling, 0-Truck Yard Ground, Boat V-Cradle & OOG Modular Spreader with 0 Raycast Occlusion & FPS>=50', async ({ page }) => {
    test.setTimeout(180000);
    const errors = [];
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    page.on('pageerror', (e) => errors.push(String(e)));

    fs.mkdirSync(OUT_DIR, { recursive: true });
    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.goto('/app/?lang=vi&cargo=iso40&iso=42G1&beam=container_spreader&stsAttach=direct', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('#canvas-container canvas')).toBeVisible({ timeout: 20000 });
    await page.waitForFunction(() => document.body.classList.contains('app-ready') && Boolean(window.__LIFTING_RUNTIME__?.api && window.SafeLiftDemo), null, { timeout: 25000 });

    // Combo 1: 42G1 + STS Direct + 2 Trucks + cycle through ALL 6 Archetypes via HUD button
    await switchCombo(page, { isoCode: '42G1', beamType: 'container_spreader', stsAttach: 'direct', stsFleet: 'twin_sts', transportMode: 'trailer_to_trailer', trailerA: 'SKELETON_40FT_STRAIGHT', trailerB: 'FLATBED_STD_40FT' });
    await page.click('[data-dock-demo]');
    await expect(page.locator('#demo-cinema-hud')).toHaveClass(/is-visible/, { timeout: 10000 });
    await expect(page.locator('#btn-demo-cycle-archetype')).toBeVisible();

    const seenArch = new Set();
    for (let i = 0; i < 6; i++) {
      const id = await page.evaluate(() => window.SafeLiftDemo?.getActiveArchetype?.()?.id);
      const badgeTxt = await page.locator('#demo-archetype-badge').textContent();
      expect(badgeTxt?.trim().length).toBeGreaterThan(4);
      seenArch.add(id);
      await page.locator('#btn-demo-cycle-archetype').evaluate((b) => b.click());
      await page.waitForTimeout(240);
    }
    expect(seenArch.size).toBe(6);

    await page.evaluate(() => window.SafeLiftDemo?.setArchetype?.('FORCE_CHAIN_ANATOMY'));
    await page.evaluate(() => window.SafeLiftDemo?.jumpToChapter?.(1));
    await page.waitForTimeout(1050);
    const c1Mid = await sampleStudioShot(page, 1500);
    await page.screenshot({ path: path.join(OUT_DIR, '01_c1_2trucks_force_chain.png'), animations: 'disabled' });
    expect(c1Mid.hasAnyTruck).toBe(true);
    expect(c1Mid.wideRatio).toBeGreaterThanOrEqual(0.80);
    expect(c1Mid.closeUpShotCount).toBeLessThanOrEqual(2);
    expect(c1Mid.minWideGapBetweenCloseUps).toBeGreaterThanOrEqual(3);
    expect(c1Mid.minCamDistM).toBeGreaterThanOrEqual(3.8);
    expect(c1Mid.centerRayClear).toBe(true);
    expect(c1Mid.visibilityRatio).toBeGreaterThanOrEqual(0.8);
    expect(c1Mid.cameraSpeedMps).toBeGreaterThan(0.05);
    expect(c1Mid.avgFps).toBeGreaterThanOrEqual(50);
    expect(c1Mid.dpr).toBeGreaterThanOrEqual(1.0);
    expect(c1Mid.maxCutErrMs).toBeLessThanOrEqual(25);
    await page.keyboard.press('Escape');
    await expect(page.locator('#demo-cinema-hud')).not.toHaveClass(/is-visible/, { timeout: 6000 });

    // Combo 2: Transformer + H-Beam + Yard Ground (0 Trucks!)
    await switchCombo(page, { cargoType: 'transformer', beamType: 'frame', transportMode: 'none' });
    await page.click('[data-dock-demo]');
    await expect(page.locator('#demo-cinema-hud')).toHaveClass(/is-visible/, { timeout: 10000 });
    await page.evaluate(() => window.SafeLiftDemo?.jumpToChapter?.(2));
    await page.waitForTimeout(1050);
    const c2Yard = await sampleStudioShot(page, 1500);
    await page.screenshot({ path: path.join(OUT_DIR, '02_c2_transformer_hbeam_yard_0truck.png'), animations: 'disabled' });
    expect(c2Yard.hasAnyTruck).toBe(false);
    expect(c2Yard.wideRatio).toBeGreaterThanOrEqual(0.80);
    expect(c2Yard.minCamDistM).toBeGreaterThanOrEqual(3.8);
    expect(c2Yard.plannedAnchors).not.toContain('TRAILER_TWISTLOCK_NEAREST');
    expect(c2Yard.plannedAnchors).not.toContain('AIR_BELLOWS_AND_FIFTH_WHEEL');
    expect(c2Yard.centerRayClear).toBe(true);
    expect(c2Yard.avgFps).toBeGreaterThanOrEqual(50);
    await page.keyboard.press('Escape');
    await expect(page.locator('#demo-cinema-hud')).not.toHaveClass(/is-visible/, { timeout: 6000 });

    // Combo 3: Boat + Webbing V-Cradle + Yard Ground (0 Trucks!)
    await switchCombo(page, { cargoType: 'boat', beamType: 'basket', hitchType: 'basket', transportMode: 'none' });
    await page.click('[data-dock-demo]');
    await expect(page.locator('#demo-cinema-hud')).toHaveClass(/is-visible/, { timeout: 10000 });
    await page.evaluate(() => window.SafeLiftDemo?.jumpToChapter?.(1));
    await page.waitForTimeout(1050);
    const c3Boat = await sampleStudioShot(page, 1500);
    await page.screenshot({ path: path.join(OUT_DIR, '03_c3_boat_vcradle_yard.png'), animations: 'disabled' });
    expect(c3Boat.hasAnyTruck).toBe(false);
    expect(c3Boat.wideRatio).toBeGreaterThanOrEqual(0.80);
    expect(c3Boat.minCamDistM).toBeGreaterThanOrEqual(3.8);
    expect(c3Boat.plannedAnchors).toContain('BOAT_BELLY_VCRADLE');
    expect(c3Boat.centerRayClear).toBe(true);
    expect(c3Boat.avgFps).toBeGreaterThanOrEqual(50);
    await page.keyboard.press('Escape');
    await expect(page.locator('#demo-cinema-hud')).not.toHaveClass(/is-visible/, { timeout: 6000 });

    // Combo 4: 42P3 FlatRack OOG + Modular Spreader + 1 Truck
    await switchCombo(page, { isoCode: '42P3', oogHasCargo: true, beamType: 'spreader', transportMode: 'trailer_to_ground', trailerA: 'FLATBED_STD_40FT' });
    await page.click('[data-dock-demo]');
    await expect(page.locator('#demo-cinema-hud')).toHaveClass(/is-visible/, { timeout: 10000 });
    await page.evaluate(() => window.SafeLiftDemo?.jumpToChapter?.(1));
    await page.waitForTimeout(1050);
    const c4Mod = await sampleStudioShot(page, 1500);
    await page.screenshot({ path: path.join(OUT_DIR, '04_c4_42p3_modular_1truck.png'), animations: 'disabled' });
    expect(c4Mod.riggingKind).toBe('Modular_Spreader');
    expect(c4Mod.wideRatio).toBeGreaterThanOrEqual(0.80);
    expect(c4Mod.closeUpShotCount).toBeLessThanOrEqual(2);
    expect(c4Mod.minCamDistM).toBeGreaterThanOrEqual(3.8);
    expect(c4Mod.plannedAnchors).toContain('MODULAR_FLANGE_DROPLINK');
    expect(c4Mod.centerRayClear).toBe(true);
    expect(c4Mod.avgFps).toBeGreaterThanOrEqual(50);

    await page.evaluate(() => window.SafeLiftDemo?.setArchetype?.('MACRO_ENGINEERING_REVIEW'));
    await page.evaluate(() => window.SafeLiftDemo?.jumpToChapter?.(1));
    await page.waitForTimeout(2650);
    const c4Close = await sampleStudioShot(page, 1200);
    expect(c4Close.minCamDistM).toBeGreaterThanOrEqual(3.8);
    expect(c4Close.minCloseUpDistanceM).toBeGreaterThanOrEqual(3.8);
    expect(c4Close.centerRayClear).toBe(true);
    expect(c4Close.avgFps).toBeGreaterThanOrEqual(50);
    await page.keyboard.press('Escape');
    await expect(page.locator('#demo-cinema-hud')).not.toHaveClass(/is-visible/, { timeout: 6000 });

    expect(errors).toEqual([]);
    console.log('[v9.3-STUDIO-DEMO-AUDIT]', JSON.stringify({ c1Mid, c2Yard, c3Boat, c4Mod, c4Close }));
  });
});
