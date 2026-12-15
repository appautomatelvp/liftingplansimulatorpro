// @purpose: Đo FPS thực tế trên Chromium Intel Arc 1920x1080 (chạy đơn luồng --workers=1, Pha 5F) trên cảnh nặng (2 rơ-moóc + 2 đầu kéo + H-Beam + 42G1 + đứt cáp Rapier + XPBD) và xuất artifacts/v82_heavy_fps.json
import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const OUT_FILE = path.resolve(process.cwd(), 'artifacts', 'v82_heavy_fps.json');

test('Pha 5F — Heavy-Scene Real Chromium FPS @ 1920x1080 (workers=1)', async ({ page }) => {
  test.setTimeout(90_000);
  const pageErrors = [];
  page.on('pageerror', (e) => pageErrors.push(e.message));
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.goto('/app/?lang=vi', { waitUntil: 'domcontentloaded', timeout: 30000 });
  await page.waitForFunction(() => Boolean(window.__LIFTING_RUNTIME__?.api && window.__ISO_SELECTOR_API__ && window.__SAFELIFT_FAILURE_LAB__), null, { timeout: 25000 });

  // Stage worst-case heavy scene: 42G1 + H_Beam + trailer_to_trailer (2 trailers + 2 tractors) + dynamic cut_1_leg
  await page.evaluate(() => {
    window.SafeLiftAudio?.setMuted?.(true); window.simAudio?.setMuted?.(true);
    const d = document.getElementById('right-side-drawer');
    if (d?.classList?.contains('drawer-open')) document.getElementById('btn-toggle-drawer')?.click?.();
    const rt = window.__LIFTING_RUNTIME__, st = rt.api.getState(), phy = rt.api.getPhy();
    window.__ISO_SELECTOR_API__?.applyIsoSelection?.('42G1');
    st.beamType = 'frame';
    st.transportMode = 'trailer_to_trailer';
    st.transportTrailerAId = 'SKELETON_40FT_STRAIGHT';
    st.transportTrailerBId = 'SKELETON_40FT_STRAIGHT';
    rt.api.rebuildCargoAndRig?.(true);
    rt.transportPanel?.syncAll?.({ resetCargoPose: true });
    window.SafeLiftUnifiedPhysics?.reset?.();
  });

  await page.waitForFunction(() => {
    const sc = window.sceneRenderer?.scene;
    const up = window.SafeLiftUnifiedPhysics?.getDiagnostics?.();
    const fleet = sc?.getObjectByName?.('SafeLiftTransportFleetGroup');
    return (!up || up.warmReady || up.controlling) && Boolean(fleet?.userData?.transportLoaded);
  }, null, { timeout: 15000 });

  // Lift 2.8m and trigger cut_1_leg so Rapier3D 6-DOF + XPBD cables + 2 trailers + 2 tractors run live
  await page.evaluate(() => {
    const rt = window.__LIFTING_RUNTIME__, st = rt.api.getState(), phy = rt.api.getPhy();
    window.resetToInitialPreLiftState?.();
    st.poseLock = false;
    window.__SAFELIFT_TWISTLOCK_INTERLOCK__?.setAllRigLocks?.('A', false, { trailerMinY: 0 });
    rt.api.pretensionRig?.();
    if (phy.hookTarget) { phy.hookTarget.y += 2.8; phy.autoHoistActive = true; }
    for (let i = 0; i < 65; i++) rt.api.stepPhysicsEngine?.(1 / 60);
    window.__SAFELIFT_FAILURE_LAB__?.runScenario?.('snap_max_load', { immediate: true });
  });

  // Measure 120 real rAF frames (after 20 warmup frames) on Intel Arc GPU
  const metrics = await page.evaluate(() => new Promise((resolve) => {
    const dts = [];
    let count = 0, last = performance.now();
    const tick = (now) => {
      const dt = now - last;
      last = now;
      count++;
      if (count > 20 && dt > 0 && dt < 500) dts.push(dt);
      if (dts.length >= 120 || count >= 180) {
        dts.sort((a, b) => a - b);
        const avgMs = dts.reduce((s, v) => s + v, 0) / Math.max(1, dts.length);
        const p50Ms = dts[Math.floor(dts.length * 0.50)] || avgMs;
        const p95Ms = dts[Math.floor(dts.length * 0.95)] || avgMs;
        const br = window.SafeLiftUnifiedPhysics?.getBridge?.();
        resolve({
          frames: dts.length,
          avgFps: +(1000 / Math.max(1, avgMs)).toFixed(1),
          p5Fps: +(1000 / Math.max(1, p95Ms)).toFixed(1),
          frameP50Ms: +p50Ms.toFixed(2),
          frameP95Ms: +p95Ms.toFixed(2),
          rapierBodies: br?.bodyIds?.size || 0,
          rapierJoints: br?.backend?.joints?.size || 0,
          sceneLabel: '42G1 + H_Beam + trailer_to_trailer (2 trailers + 2 tractors) + live cut_1_leg Rapier+XPBD',
          measuredAt: new Date().toISOString()
        });
        return;
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }));

  fs.mkdirSync(path.dirname(OUT_FILE), { recursive: true });
  fs.writeFileSync(OUT_FILE, JSON.stringify(metrics, null, 2), 'utf8');
  console.log('[Pha 5F Heavy FPS]', metrics);
  expect(pageErrors).toEqual([]);
  expect(metrics.frames).toBeGreaterThanOrEqual(60);
  expect(metrics.avgFps).toBeGreaterThanOrEqual(24);
});
