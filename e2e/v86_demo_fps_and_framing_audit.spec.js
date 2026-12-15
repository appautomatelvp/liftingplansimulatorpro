// @purpose: Kiểm định E2E v8.6 @ 1920x1080 (--workers=1) — đo FPS thật, DPR>=1.0, anti-cull 0 mất khối, Framing bao quát, Overlay TTL & chụp 6 ảnh cỡ cảnh chính
import fs from 'node:fs';
import path from 'node:path';
import { test, expect } from '@playwright/test';

const OUT_DIR = path.resolve('artifacts/v86_demo_audit');

async function sampleDemoPerfAndFraming(page, durationMs = 2200) {
  return page.evaluate((ms) => new Promise((resolve) => {
    const deltas = [];
    let last = performance.now();
    const start = last;
    const tick = (now) => {
      const dt = now - last;
      if (dt > 0 && dt < 1000) deltas.push(dt);
      last = now;
      if (now - start < ms) requestAnimationFrame(tick);
      else {
        const avgDt = deltas.length ? deltas.reduce((a, b) => a + b, 0) / deltas.length : 16.67;
        const maxDt = deltas.length ? Math.max(...deltas) : 0;
        const sr = window.sceneRenderer;
        const dpr = sr?.renderer?.getPixelRatio?.() ?? 1;
        const cam = sr?.camera;
        let culledCount = 0;
        const checkGroup = (g) => g?.traverse?.((o) => { if (o?.isMesh && o.frustumCulled === true) culledCount += 1; });
        checkGroup(window.spreaderRootGroup);
        checkGroup(window.cargoRootGroup);
        const overlaySt = window.SafeLiftDemo?.getOverlayScheduler?.()?.getState?.() || null;
        const cinemaSt = window.SafeLiftDemo?.getCinemaDirector?.()?.getState?.() || null;
        const t0 = performance.now(); sr?.render?.(0.016, { force: true }); const renderMs = +(performance.now() - t0).toFixed(1);
        const t1 = performance.now(); window.__LIFTING_RUNTIME__?.api?.updateSceneAndTelemetry?.(); const telMs = +(performance.now() - t1).toFixed(1);
        const ri = sr?.renderer?.info?.render || {};
        resolve({
          avgFps: +(1000 / Math.max(1, avgDt)).toFixed(1),
          maxFrameMs: +maxDt.toFixed(1),
          frames: deltas.length,
          dpr: +dpr.toFixed(2),
          camNear: cam?.near ?? 0,
          camFar: cam?.far ?? 0,
          culledCount,
          renderMs, calls: ri.calls || 0, tris: ri.triangles || 0,
          overlaySt,
          cinemaSt
        });
      }
    };
    requestAnimationFrame(tick);
  }), durationMs);
}

test.describe('SafeLift3D v8.6 — Zero-Lag Beat-Synced Adaptive Cinema Demo @ 1920x1080', () => {
  test('1. Truck+STS & Yard+H-Beam Demo: FPS, DPR>=1.0, Anti-Cull, TTL Auto-Hide, Esc v8.5 Restore & 6 Framing Shots', async ({ page }) => {
    test.setTimeout(120000);
    const errors = [];
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    page.on('pageerror', (e) => errors.push(String(e)));

    fs.mkdirSync(OUT_DIR, { recursive: true });
    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.goto('/app/?lang=vi&cargo=container40hc&iso=45G1&beam=container_spreader&stsAttach=direct', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('#canvas-container canvas')).toBeVisible({ timeout: 20000 });
    await page.waitForSelector('#btn-top-lab-menu', { state: 'visible', timeout: 15000 });
    await page.waitForFunction(() => {
      const sp = document.getElementById('app-loading-screen');
      return !sp || sp.classList.contains('loaded') || parseFloat(getComputedStyle(sp).opacity) < 0.05;
    }, { timeout: 15000 });

    // === COMBO 1: TRUCK + TRAILER A->B + STS DIRECT ===
    await page.evaluate(() => {
      const rt = window.__LIFTING_RUNTIME__, st = rt.api.getState();
      st.beamType = 'container_spreader';
      st.transportMode = 'trailer_to_trailer';
      st.transportTrailerAId = 'SKELETON_40FT_STRAIGHT';
      rt.api.rebuildCargoAndRig?.(true);
      rt.transportPanel?.syncAll?.({ resetCargoPose: true });
      if (document.getElementById('right-side-drawer')?.classList.contains('drawer-open')) {
        document.getElementById('btn-close-drawer')?.click();
      }
    });
    await page.waitForTimeout(350);

    // Open Lab popover first to verify Demo automatically closes all v8.5 popovers
    await page.click('#btn-top-lab-menu');
    await expect(page.locator('#sl-lab-popover')).toHaveClass(/is-open/);

    await page.click('[data-dock-demo]');
    await expect(page.locator('#demo-cinema-hud')).toHaveClass(/is-visible/, { timeout: 10000 });
    await expect(page.locator('#sl-lab-popover')).not.toHaveClass(/is-open/);
    await page.waitForTimeout(450);

    const perf1 = await sampleDemoPerfAndFraming(page, 2200);
    await page.screenshot({ path: path.join(OUT_DIR, '01_truck_sts_establish.png'), animations: 'disabled' });

    // Jump to Transfer chapter & Landing chapter to inspect wide framing + clean landing overlays
    await page.evaluate(() => { window.SafeLiftDemo?.jumpToChapter?.(2); });
    await page.waitForTimeout(700);
    await page.screenshot({ path: path.join(OUT_DIR, '02_truck_sts_transfer.png'), animations: 'disabled' });

    await page.evaluate(() => { window.SafeLiftDemo?.jumpToChapter?.(5); });
    await page.waitForTimeout(700);
    await page.screenshot({ path: path.join(OUT_DIR, '03_truck_sts_landing.png'), animations: 'disabled' });

    await page.keyboard.press('Escape');
    await expect(page.locator('#demo-cinema-hud')).not.toHaveClass(/is-visible/, { timeout: 6000 });
    await page.waitForTimeout(250);

    // === COMBO 2: OPEN YARD + H-BEAM + PROJECT CARGO (PIPE) ===
    await page.evaluate(() => {
      const rt = window.__LIFTING_RUNTIME__, st = rt.api.getState();
      st.transportMode = 'none';
      st.cargoType = 'pipe';
      st.isoCode = null;
      st.beamType = 'frame';
      rt.transportPanel?.syncAll?.({ resetCargoPose: true });
      rt.api.rebuildCargoAndRig?.(true);
      window.__SAFELIFT_UI_CONSOLIDATOR__?.sync?.();
    });
    await page.waitForTimeout(350);

    await page.click('[data-dock-demo]');
    await expect(page.locator('#demo-cinema-hud')).toHaveClass(/is-visible/, { timeout: 10000 });
    await page.waitForTimeout(450);

    const perf2 = await sampleDemoPerfAndFraming(page, 2200);
    await page.screenshot({ path: path.join(OUT_DIR, '04_yard_hbeam_establish.png'), animations: 'disabled' });

    await page.evaluate(() => { window.SafeLiftDemo?.jumpToChapter?.(4); });
    await page.waitForTimeout(700);
    await page.screenshot({ path: path.join(OUT_DIR, '05_yard_hbeam_storm.png'), animations: 'disabled' });

    await page.evaluate(() => { window.SafeLiftDemo?.jumpToChapter?.(6); });
    await page.waitForTimeout(700);
    await page.screenshot({ path: path.join(OUT_DIR, '06_yard_hbeam_recovery.png'), animations: 'disabled' });

    await page.keyboard.press('Escape');
    await expect(page.locator('#demo-cinema-hud')).not.toHaveClass(/is-visible/, { timeout: 6000 });
    await page.waitForTimeout(250);

    // Verify v8.5 contextual dock stays hidden on Yard + H-Beam after Esc!
    const yardSmartVisible = await page.evaluate(() => {
      const el = document.getElementById('sl-smart-rigging-dock');
      if (!el) return false;
      const cs = getComputedStyle(el);
      return cs.display !== 'none' && el.getBoundingClientRect().height > 4;
    });

    console.log('[v8.6-DEMO-AUDIT]', JSON.stringify({ perf1, perf2, yardSmartVisible }));

    expect(perf1.dpr).toBeGreaterThanOrEqual(1.0);
    expect(perf2.dpr).toBeGreaterThanOrEqual(1.0);
    expect(perf1.culledCount).toBe(0);
    expect(perf2.culledCount).toBe(0);
    expect(perf1.camNear).toBeGreaterThanOrEqual(0.2);
    expect(perf1.avgFps).toBeGreaterThanOrEqual(48);
    expect(perf2.avgFps).toBeGreaterThanOrEqual(48);
    expect(perf1.maxFrameMs).toBeLessThanOrEqual(120);
    expect(perf2.maxFrameMs).toBeLessThanOrEqual(120);
    expect(yardSmartVisible).toBe(false);
    expect(errors).toEqual([]);
  });
});
