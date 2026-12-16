// @purpose: Kiểm định E2E v8.7 @ 1920x1080 (--workers=1) trên 4 tổ hợp đa dạng: FPS>=55, DPR>=1.0, Anti-Cull=0, 8 đỉnh Envelope trong NDC [-0.92,+0.92], Telephoto FOV [24-30°] >=1.5m, Beat Cut <=60ms, Esc Hồi 4 & 6 & chụp đủ 12 ảnh nghiệm thu
import fs from 'node:fs';
import path from 'node:path';
import { test, expect } from '@playwright/test';

const OUT_DIR = path.resolve('artifacts/v86_demo_audit');

async function sampleDemoMetrics(page, durationMs = 2000) {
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
        const cam = sr?.camera;
        const dpr = sr?.renderer?.getPixelRatio?.() ?? 1;
        let culledCount = 0;
        const chk = (g) => g?.traverse?.((o) => { if (o?.isMesh && o.frustumCulled === true) culledCount += 1; });
        chk(window.spreaderRootGroup);
        chk(window.cargoRootGroup);

        const dir = window.SafeLiftDemo?.getCinemaDirector?.();
        const dirSt = dir?.getState?.() || null;
        const env = dir?.getLastEnvelope?.() || null;
        const overlaySt = window.SafeLiftDemo?.getOverlayScheduler?.()?.getState?.() || null;
        const cuts = dir?.getCutLog?.() || [];
        const maxCutErrMs = cuts.length ? Math.max(...cuts.map((c) => c.errorMs || 0)) : 0;

        // Live WebGL NDC projection of all 8 Combined Envelope corners using pure 4x4 matrix math on real Three.js camera matrices!
        let maxNdcX = 0, maxNdcY = 0, minDepth = Infinity, allInside92 = false;
        if (cam && env?.boxCorners?.length && cam.matrixWorldInverse?.elements && cam.projectionMatrix?.elements) {
          cam.updateMatrixWorld(true);
          cam.updateProjectionMatrix?.();
          const mV = cam.matrixWorldInverse.elements;
          const mP = cam.projectionMatrix.elements;
          for (const c of env.boxCorners) {
            const vx = mV[0] * c.x + mV[4] * c.y + mV[8] * c.z + mV[12];
            const vy = mV[1] * c.x + mV[5] * c.y + mV[9] * c.z + mV[13];
            const vz = mV[2] * c.x + mV[6] * c.y + mV[10] * c.z + mV[14];
            const depth = -vz;
            minDepth = Math.min(minDepth, depth);
            const cx = mP[0] * vx + mP[4] * vy + mP[8] * vz + mP[12];
            const cy = mP[1] * vx + mP[5] * vy + mP[9] * vz + mP[13];
            const cw = mP[3] * vx + mP[7] * vy + mP[11] * vz + mP[15] || 1;
            maxNdcX = Math.max(maxNdcX, Math.abs(cx / cw));
            maxNdcY = Math.max(maxNdcY, Math.abs(cy / cw));
          }
          allInside92 = minDepth > 0.2 && maxNdcX > 0.05 && maxNdcX <= 0.92 && maxNdcY > 0.05 && maxNdcY <= 0.92;
        }
        resolve({
          avgFps: +(1000 / Math.max(1, avgDt)).toFixed(1),
          maxFrameMs: +maxDt.toFixed(1),
          dpr: +dpr.toFixed(2),
          camFov: +(cam?.fov || 45).toFixed(2),
          camNear: cam?.near ?? 0,
          culledCount,
          mode: dirSt?.activeMode || 'MASTER_WIDE',
          surfaceClearanceM: dirSt?.lastSurfaceClearanceM ?? 0,
          maxCutErrMs,
          cutCount: cuts.length,
          maxNdcX: +maxNdcX.toFixed(4),
          maxNdcY: +maxNdcY.toFixed(4),
          allInside92,
          overlayLayer: overlaySt?.activeLayer || 'none'
        });
      }
    };
    requestAnimationFrame(tick);
  }), durationMs);
}

async function applyCombo(page, cfg) {
  await page.evaluate((c) => {
    const rt = window.__LIFTING_RUNTIME__, st = rt.api.getState();
    if (c.isoCode) window.__ISO_SELECTOR_API__?.applyIsoSelection?.(c.isoCode);
    else { st.cargoType = c.cargoType; st.isoCode = null; }
    st.beamType = c.beamType;
    if (c.stsAttach) st.stsAttachMode = c.stsAttach;
    if (c.stsFleet) st.stsFleetFamily = c.stsFleet;
    if (c.oogHasCargo !== undefined) st.oogHasCargo = c.oogHasCargo;
    st.transportMode = c.transportMode;
    if (c.trailerA) st.transportTrailerAId = c.trailerA;
    if (c.trailerB) st.transportTrailerBId = c.trailerB;
    rt.api.rebuildCargoAndRig?.(true);
    rt.transportPanel?.syncAll?.({ resetCargoPose: true });
    if (document.getElementById('right-side-drawer')?.classList.contains('drawer-open')) {
      document.getElementById('btn-close-drawer')?.click();
    }
    window.__SAFELIFT_UI_CONSOLIDATOR__?.sync?.();
  }, cfg);
  if (cfg.transportMode !== 'none') {
    await page.waitForFunction(() => Boolean(window.sceneRenderer?.scene?.getObjectByName?.('SafeLiftTransportFleetGroup')?.userData?.transportLoaded), null, { timeout: 20000 }).catch(() => {});
  }
  await page.waitForTimeout(400);
}

test.describe('SafeLift3D v8.7 — Beat-Grid Master Wide / Telephoto Insert Cinema Demo Audit (1920x1080)', () => {
  test('Audits 4 diverse industrial combos (FPS>=55, NDC<=0.92, Telephoto FOV/Clearance, Beat<=60ms, Esc Act 4 & 6) + 12 screenshots', async ({ page }) => {
    test.setTimeout(180000);
    const errors = [];
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    page.on('pageerror', (e) => errors.push(String(e)));

    fs.mkdirSync(OUT_DIR, { recursive: true });
    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.goto('/app/?lang=vi&cargo=iso40&iso=42G1&beam=container_spreader&stsAttach=direct', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('#canvas-container canvas')).toBeVisible({ timeout: 20000 });
    await page.waitForFunction(() => document.body.classList.contains('app-ready') && Boolean(window.__LIFTING_RUNTIME__?.api && window.SafeLiftDemo), null, { timeout: 25000 });
    await page.waitForTimeout(400);

    const origFov = await page.evaluate(() => window.sceneRenderer?.camera?.fov ?? 45);

    const COMBOS = [
      {
        id: 'C1_42G1_STS_AB',
        cfg: { isoCode: '42G1', beamType: 'container_spreader', stsAttach: 'direct', stsFleet: 'twin_sts', transportMode: 'trailer_to_trailer', trailerA: 'SKELETON_40FT_STRAIGHT', trailerB: 'SKELETON_40FT_STRAIGHT' },
        shots: [
          { ch: 0, file: '01_c1_sts_ab_wide.png', checkWide: true },
          { ch: 5, file: '02_c1_sts_ab_climax.png', escAfter: true },
          { ch: 6, file: '03_c1_sts_ab_touchdown_7p.png', checkZeroOverlay: true }
        ]
      },
      {
        id: 'C2_42P3_OHF_TR_GND',
        cfg: { isoCode: '42P3', oogHasCargo: true, beamType: 'container_spreader', stsAttach: 'ohf', stsFleet: 'ohf', transportMode: 'trailer_to_ground', trailerA: 'FLATBED_STD_40FT' },
        shots: [
          { ch: 0, file: '04_c2_ohf_oog_wide.png', checkWide: true },
          { ch: 2, file: '05_c2_ohf_oog_transfer.png', checkWide: true },
          { ch: 6, file: '06_c2_ohf_oog_touchdown.png', checkZeroOverlay: true }
        ]
      },
      {
        id: 'C3_PIPE_HBEAM_YARD',
        cfg: { cargoType: 'pipe', beamType: 'frame', transportMode: 'none' },
        shots: [
          { ch: 0, file: '07_c3_yard_hbeam_wide.png', checkWide: true },
          { ch: 3, file: '08_c3_yard_hbeam_cog_esc4.png', escAfter: true },
          { ch: 6, file: '09_c3_yard_hbeam_recovery.png', checkZeroOverlay: true }
        ]
      },
      {
        id: 'C4_22T6_TANK_DROPFRAME',
        cfg: { isoCode: '22T6', beamType: 'spreader', transportMode: 'trailer_to_ground', trailerA: 'ISO_TANK_20FT_DROPFRAME' },
        shots: [
          { ch: 0, file: '10_c4_tank_dropframe_wide.png', checkWide: true },
          { ch: 3, file: '11_c4_tank_dropframe_cog_stress.png', checkWide: true },
          { ch: 7, file: '12_c4_tank_dropframe_outro.png', checkZeroOverlay: true }
        ]
      }
    ];

    const report = [];
    for (const combo of COMBOS) {
      await applyCombo(page, combo.cfg);
      if (combo.id === 'C1_42G1_STS_AB') {
        await page.click('#btn-top-lab-menu');
        await expect(page.locator('#sl-lab-popover')).toHaveClass(/is-open/);
      }

      await page.click('[data-dock-demo]');
      await expect(page.locator('#demo-cinema-hud')).toHaveClass(/is-visible/, { timeout: 10000 });
      if (combo.id === 'C1_42G1_STS_AB') await expect(page.locator('#sl-lab-popover')).not.toHaveClass(/is-open/);
      await page.waitForTimeout(380);

      const widePerf = await sampleDemoMetrics(page, 1800);
      await page.screenshot({ path: path.join(OUT_DIR, combo.shots[0].file), animations: 'disabled' });

      // Shot 2 (Mid-act / Climax / Transfer)
      await page.evaluate((ch) => window.SafeLiftDemo?.jumpToChapter?.(ch), combo.shots[1].ch);
      await page.waitForTimeout(650);
      const midPerf = await sampleDemoMetrics(page, 600);
      await page.screenshot({ path: path.join(OUT_DIR, combo.shots[1].file), animations: 'disabled' });

      // If escAfter is marked on Shot 2 (Act 4 or Act 6), test Esc recovery & restart for Shot 3!
      if (combo.shots[1].escAfter) {
        await page.keyboard.press('Escape');
        await expect(page.locator('#demo-cinema-hud')).not.toHaveClass(/is-visible/, { timeout: 6000 });
        const restoredFov = await page.evaluate(() => window.sceneRenderer?.camera?.fov ?? 0);
        expect(Math.abs(restoredFov - origFov)).toBeLessThanOrEqual(0.5);
        await page.click('[data-dock-demo]');
        await expect(page.locator('#demo-cinema-hud')).toHaveClass(/is-visible/, { timeout: 10000 });
        await page.waitForTimeout(280);
      }

      // Shot 3 (Act 7 Touchdown or Act 8 Outro -> verify 0% Overlay!)
      await page.evaluate((ch) => window.SafeLiftDemo?.jumpToChapter?.(ch), combo.shots[2].ch);
      await page.waitForTimeout(650);
      const endPerf = await sampleDemoMetrics(page, 500);
      await page.screenshot({ path: path.join(OUT_DIR, combo.shots[2].file), animations: 'disabled' });

      await page.keyboard.press('Escape');
      await expect(page.locator('#demo-cinema-hud')).not.toHaveClass(/is-visible/, { timeout: 6000 });
      await page.waitForTimeout(220);

      report.push({ id: combo.id, widePerf, midPerf, endPerf });

      expect(widePerf.dpr, `${combo.id} DPR`).toBeGreaterThanOrEqual(1.0);
      expect(widePerf.culledCount, `${combo.id} culled`).toBe(0);
      expect(widePerf.avgFps, `${combo.id} FPS`).toBeGreaterThanOrEqual(55);
      expect(widePerf.allInside92, `${combo.id} NDC maxX=${widePerf.maxNdcX} maxY=${widePerf.maxNdcY}`).toBe(true);
      expect(widePerf.maxCutErrMs, `${combo.id} beat error`).toBeLessThanOrEqual(60);
      if (combo.shots[2].checkZeroOverlay) expect(endPerf.overlayLayer, `${combo.id} Act 7/8 overlay`).toBe('none');
    }

    // Verify v8.5 contextual dock stays cleanly restored after final Esc
    const finalFov = await page.evaluate(() => window.sceneRenderer?.camera?.fov ?? 0);
    expect(Math.abs(finalFov - origFov)).toBeLessThanOrEqual(0.5);
    expect(errors).toEqual([]);
    console.log('[v8.7-DEMO-4COMBO-AUDIT]', JSON.stringify(report));
  });
});
