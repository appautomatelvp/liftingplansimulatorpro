// @purpose: Kiểm định E2E 1920x1080 V9.9.5 (0 vồng ngược cáp chùng trên 42P3+OOG, cảnh báo cấm kéo công >=40ft bằng chùm cáp/basket, khung 3D Container cỡ lớn & 0 nhảy bố cục Academy)
import { test, expect } from '@playwright/test';
import fs from 'node:fs';

const OUT_DIR = 'artifacts/v995_audit';

async function bootAppWithProbe(page) {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => {
    if (m.type() === 'error' && !/safelift-demo-theme\.mp3|Failed to load resource/i.test(m.text())) errors.push(m.text());
  });
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.route('**/*.mp3', (r) => r.abort());
  await page.route('**/src/sim/library/modules/MainAnimationLoop.js*', async (route) => {
    const resp = await route.fetch();
    const body = (await resp.text()).replace(
      'export function runAnimateFrame(deps) {',
      'export function runAnimateFrame(deps) { if (typeof window !== "undefined") window.__V995_ANIMATE_DEPS__ = deps;'
    );
    await route.fulfill({ response: resp, body });
  });
  await page.goto('/app/?aaa_probe=1&lang=vi', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => Boolean(window.__LIFTING_RUNTIME__?.api && window.__V995_ANIMATE_DEPS__?.stepPhysicsEngine && window.sceneRenderer?.renderer), null, { timeout: 35000 });
  await page.waitForTimeout(800);
  await page.evaluate(() => {
    document.querySelectorAll('#app-loading-splash, #boot-splash, #tactical-loading-overlay, #app-loading-screen').forEach((el) => { el.style.display = 'none'; });
  });
  return errors;
}

test.describe('SafeLift3D V9.9.5 — Slack Gravity Drape, 40ft+ Container Rigging Alert & Academy Large 3D Stages', () => {
  test('1. /app/ eliminates upward slack arch on 42P3+OOG 4-leg chain and triggers 40ft+ buckling hazard alerts', async ({ page }) => {
    test.setTimeout(90000);
    const errors = await bootAppWithProbe(page);

    // Configure 42P3 Flat Rack 40ft + OOG + trailer_to_trailer + 4-Leg Bridle Chain + lower hook to slack
    await page.evaluate(() => {
      const rt = window.__LIFTING_RUNTIME__;
      const st = rt.api.getState(), phy = rt.api.getPhy();
      window.__ISO_SELECTOR_API__?.applyIsoSelection?.('42P3');
      st.oogHasCargo = true;
      st.weight = 24.0;
      st.transportMode = 'trailer_to_trailer';
      st.beamType = 'none';
      st.slingType = 'chain';
      st.poseLock = true;
      rt.api.rebuildCargoAndRig?.(true);
      window.resetToInitialPreLiftState?.();
      // Drop hook ~1.2m below taut ceiling so chains go slack naturally
      if (phy.hookTarget) phy.hookTarget.y = Math.max(5.8, phy.hookTarget.y - 1.2);
      if (phy.hookPos) phy.hookPos.y = phy.hookTarget ? phy.hookTarget.y : phy.hookPos.y - 1.2;
      phy.groundClearance = 0;
    });
    await page.waitForTimeout(900);

    // Verify 0 upward convex arch on any slack sling & verify 40ft+ warnings in UI
    const audit = await page.evaluate(() => {
      const deps = window.__V995_ANIMATE_DEPS__;
      const st = deps.state, phy = deps.phy;
      const obs = window.RIG?.collectActiveSolidObstaclesSI?.({ state: st, phy }) || [];
      const arches = [];
      for (const sl of deps.sling3DPool || []) {
        if (!sl?.group?.visible || !Array.isArray(sl.pathPoints) || sl.pathPoints.length < 3) continue;
        const pts = sl.pathPoints;
        const res = window.RIG?.detectAntiGravitySlackArchSI?.(pts, pts[0], pts[pts.length - 1], obs, { floorY: 1.4 });
        const wi = res?.worstIndex ?? -1;
        arches.push({
          role: sl.drawMeta?.role, idx: sl.drawMeta?.index, len: pts.length,
          hasUpwardArch: Boolean(res?.hasUpwardArch), maxArch: +(res?.maxArchAboveChordM || 0).toFixed(4),
          wi, wp: wi >= 0 ? [+pts[wi].x.toFixed(3), +pts[wi].y.toFixed(3), +pts[wi].z.toFixed(3)] : null,
          oog: obs.find(o => o.id === 'cargo_oog') || null
        });
      }
      return {
        arches,
        fitBannerVisible: getComputedStyle(document.getElementById('fit-banner')).display !== 'none',
        fitBannerText: document.getElementById('fit-banner')?.textContent || '',
        hudRiskText: document.getElementById('hud-risk')?.textContent || ''
      };
    });
    console.log('V995_ARCH_DETAIL:', JSON.stringify(audit.arches[0]));

    expect(audit.arches.length).toBeGreaterThanOrEqual(4);
    for (const a of audit.arches) {
      expect(a.hasUpwardArch).toBe(false);
      expect(a.maxArch).toBeLessThanOrEqual(0.015);
    }
    expect(audit.fitBannerVisible).toBe(true);
    expect(audit.fitBannerText).toContain('NGUY CƠ GÃY CÔNG');
    expect(audit.hudRiskText).toMatch(/NGUY HIỂM|DANGER/i);

    // Open Tab 2 Rigging & verify inline 40ft danger box appears cleanly without clipping or overlap
    await page.evaluate(() => document.body.classList.add('drawer-open'));
    await page.locator('[data-testid="tab-rig"]').click();
    await page.locator('#beam-store .card-btn[data-beam="none"]').click();
    await page.waitForTimeout(450);
    await expect(page.locator('#long-container-rig-warning')).toBeVisible();
    await expect(page.locator('#long-container-rig-warning')).toContainText('CẤM KÉO CONTAINER 40ft');
    const overlapCheck = await page.evaluate(() => {
      const fb = document.getElementById('fit-banner')?.getBoundingClientRect();
      const dock = document.getElementById('sl-smart-rigging-dock')?.getBoundingClientRect();
      if (!fb || !dock) return 0;
      const ox = Math.max(0, Math.min(fb.right, dock.right) - Math.max(fb.left, dock.left));
      const oy = Math.max(0, Math.min(fb.bottom, dock.bottom) - Math.max(fb.top, dock.top));
      return Math.round(ox * oy);
    });
    expect(overlapCheck).toBe(0);
    await page.screenshot({ path: `${OUT_DIR}/01_app_42p3_slack_drape_and_40ft_warning.png` });

    // One-click fix switches to Modular Spreader Beam -> warning clears cleanly
    await page.locator('#btn-fix-40ft-beam').click();
    await page.waitForTimeout(450);
    await expect(page.locator('#long-container-rig-warning')).toBeHidden();
    const beamAfter = await page.evaluate(() => window.__LIFTING_RUNTIME__?.api?.getState?.()?.beamType);
    expect(beamAfter).toBe('spreader');
    expect(errors).toEqual([]);
  });

  test('2. /vi/cam-nang/#cargo pre-mounts large Container 3D stage (>= 680px, >= 72% width) with zero layout shift and instant STS stage', async ({ page }) => {
    test.setTimeout(90000);
    fs.mkdirSync(OUT_DIR, { recursive: true });
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });

    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.goto('/vi/cam-nang/#cargo', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('.ac3d-inline-stage')).toBeVisible({ timeout: 15000 });
    await expect(page.locator('.ac3d-inline-stage canvas')).toBeVisible({ timeout: 15000 });
    await page.waitForFunction(() => {
      const l = document.querySelector('.ac3d-inline-stage [data-ac3d-loading]');
      return !l || getComputedStyle(l).display === 'none';
    }, null, { timeout: 20000 });
    await page.waitForTimeout(500);

    const beforeRect = await page.evaluate(() => {
      const st = document.querySelector('.ac3d-inline-stage').getBoundingClientRect();
      const vp = document.querySelector('.ac3d-inline-stage .ac3d-viewport').getBoundingClientRect();
      return { w: Math.round(st.width), h: Math.round(st.height), ratio: +(vp.width / st.width).toFixed(3), modalCount: document.querySelectorAll('.ac3d-backdrop').length };
    });
    expect(beforeRect.w).toBeGreaterThanOrEqual(1500);
    expect(beforeRect.h).toBeGreaterThanOrEqual(680);
    expect(beforeRect.ratio).toBeGreaterThanOrEqual(0.72);
    expect(beforeRect.modalCount).toBe(0);

    // Click another Container card below -> switches model in-place inside fixed stage (0px height jump, 0 popup)
    await page.locator('[data-open-academy-3d="42P3"]').first().click();
    await page.waitForTimeout(350);
    const afterRect = await page.evaluate(() => {
      const st = document.querySelector('.ac3d-inline-stage').getBoundingClientRect();
      return { h: Math.round(st.height), title: document.querySelector('.ac3d-inline-stage [data-ac3d-title]')?.textContent || '', modalCount: document.querySelectorAll('.ac3d-backdrop').length };
    });
    expect(Math.abs(afterRect.h - beforeRect.h)).toBeLessThanOrEqual(2);
    expect(afterRect.modalCount).toBe(0);
    expect(afterRect.title).toContain('42P3');
    await page.screenshot({ path: `${OUT_DIR}/02_academy_large_container_3d_stage.png` });

    // Switch to STS Tab -> instant pre-sized .sts-lab-shell (>= 680px immediately without 60px collapse)
    await page.locator('[data-academy-tab="sts"]').click();
    const immediateStsH = await page.evaluate(() => Math.round(document.querySelector('[data-academy-grid]')?.getBoundingClientRect()?.height || 0));
    expect(immediateStsH).toBeGreaterThanOrEqual(680);
    await expect(page.locator('.sts-lab-stage-wrap canvas')).toBeVisible({ timeout: 15000 });
    expect(errors).toEqual([]);
  });
});
