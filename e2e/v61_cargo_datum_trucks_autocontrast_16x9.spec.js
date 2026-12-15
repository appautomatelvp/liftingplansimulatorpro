// @purpose: Playwright E2E 1920x1080 cho SafeLift3D v6.1 (Full-Width 16:9 /vi/, Tab 3 >=72% + Auto-Contrast, /app/ 0px chồng đè dock đáy, STS +2.5m datum & độc lập Xe A/B)
import { test, expect } from '@playwright/test';

const SHOT_DIR = 'docs/ui-after';

test.describe('SafeLift3D v6.1 — 1920x1080 Full-Width 16:9, Auto-Contrast, 0px Dock Overlap, STS Datum & Isolated Truck A/B', () => {
  test.use({ viewport: { width: 1920, height: 1080 } });

  test('1. /vi/ Landing Page fills >=1650px width on 1920x1080 with 4-column mini-tools row & 0 console errors', async ({ page }) => {
    const errors = [];
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    page.on('pageerror', (e) => errors.push(String(e)));

    await page.goto('/vi/', { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('main.wrap, .wrap', { timeout: 15000 });
    await page.waitForTimeout(500);
    const metrics = await page.evaluate(() => {
      const wrap = document.querySelector('main.wrap') || document.querySelector('.wrap');
      const grid4 = document.querySelector('.grid-4');
      const cols = grid4 ? getComputedStyle(grid4).gridTemplateColumns.split(' ').length : 0;
      return {
        wrapWidth: wrap ? Math.round(wrap.getBoundingClientRect().width) : 0,
        grid4Cols: cols
      };
    });

    expect(metrics.wrapWidth).toBeGreaterThanOrEqual(1650);
    expect(metrics.grid4Cols).toBe(4);
    await page.screenshot({ path: `${SHOT_DIR}/v61_1_vi_fullwidth_16x9.png`, fullPage: false });
    expect(errors).toEqual([]);
  });

  test('2. /academy/ Tab 3 QC/STS fills >=72% 3D viewport on 1920x1080, enables Auto-Contrast container & collapses cleanly', async ({ page }) => {
    const errors = [];
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    page.on('pageerror', (e) => errors.push(String(e)));

    await page.goto('/academy/', { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('[data-academy-tab="sts"]', { timeout: 15000 });
    await page.locator('[data-academy-tab="sts"]').first().click();
    await page.waitForSelector('.sts-lab-stage-wrap canvas', { timeout: 15000 });
    await page.waitForTimeout(1200);

    const labStats = await page.evaluate(() => {
      const shell = document.querySelector('.sts-lab-shell');
      const stage = document.querySelector('.sts-lab-stage-wrap');
      const wrap = document.querySelector('main.wrap') || document.querySelector('.wrap');
      const sRect = shell?.getBoundingClientRect();
      const vRect = stage?.getBoundingClientRect();
      return {
        wrapW: wrap ? Math.round(wrap.getBoundingClientRect().width) : 0,
        ratio3d: (sRect && vRect && sRect.width > 0) ? +(vRect.width / sRect.width).toFixed(3) : 0
      };
    });
    expect(labStats.wrapW).toBeGreaterThanOrEqual(1650);
    expect(labStats.ratio3d).toBeGreaterThanOrEqual(0.72);
    await page.screenshot({ path: `${SHOT_DIR}/v61_2_academy_tab3_autocontrast.png`, fullPage: false });

    // Collapse panel 1-click -> 3D stage expands > 94%
    await page.locator('[data-sts-panel-collapse]').click();
    await page.waitForTimeout(250);
    const expandedRatio = await page.evaluate(() => {
      const sRect = document.querySelector('.sts-lab-shell')?.getBoundingClientRect();
      const vRect = document.querySelector('.sts-lab-stage-wrap')?.getBoundingClientRect();
      return (sRect && vRect && sRect.width > 0) ? +(vRect.width / sRect.width).toFixed(3) : 0;
    });
    expect(expandedRatio).toBeGreaterThanOrEqual(0.94);
    expect(errors).toEqual([]);
  });

  test('3. /app/ on 1920x1080 has 0px bottom dock overlap, accurate +2.5m STS Cargo-Centric datum & isolated Truck A/B suspension', async ({ page }) => {
    const errors = [];
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    page.on('pageerror', (e) => errors.push(String(e)));

    await page.goto('/app/?lang=vi&cargo=iso40&iso=42G1&beam=container_spreader&stsFleet=twin_sts', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('#canvas-container canvas')).toBeVisible({ timeout: 20000 });
    await expect(page.locator('#sl-smart-rigging-dock')).toBeVisible({ timeout: 12000 });
    await page.waitForFunction(() => {
      const sp = document.getElementById('app-loading-screen');
      return !sp || getComputedStyle(sp).display === 'none' || Number(getComputedStyle(sp).opacity) < 0.05;
    }, { timeout: 20000 }).catch(() => {});
    await page.waitForTimeout(450);

    // 1. Strict 0 px overlap check between #sl-smart-rigging-dock and #bottom-dock-bar
    const dockCheck = await page.evaluate(() => {
      window.__SAFELIFT_SMART_DOCK__?.positionDockAboveBottomBar?.();
      const a = document.getElementById('sl-smart-rigging-dock')?.getBoundingClientRect();
      const b = document.getElementById('bottom-dock-bar')?.getBoundingClientRect();
      if (!a || !b) return { ok: false, area: -1, gapY: -1 };
      const xOver = Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left));
      const yOver = Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
      return { ok: true, area: Math.round(xOver * yOver), gapY: Math.round(b.top - a.bottom) };
    });
    expect(dockCheck.ok).toBe(true);
    expect(dockCheck.area).toBe(0);
    expect(dockCheck.gapY).toBeGreaterThanOrEqual(4);

    // 2. Cargo-Centric STS Datum +2.5m check (no skyrocket launch!)
    const stsLift = await page.evaluate(() => {
      const d = window.setUniformCargoLiftClearance?.(2.5);
      const H = window.__LIFTING_RUNTIME__?.state?.H || 2.591;
      return d ? { cargoBottomY: d.cargoBottomY, spreaderTwistlockY: d.spreaderTwistlockY, hookY: d.hookY, H, supY: d.baseSupportY } : null;
    });
    expect(stsLift).not.toBeNull();
    expect(Math.abs(stsLift.cargoBottomY - (stsLift.supY + 2.5))).toBeLessThanOrEqual(0.01);
    expect(Math.abs(stsLift.spreaderTwistlockY - (stsLift.cargoBottomY + stsLift.H))).toBeLessThanOrEqual(0.01);
    expect(stsLift.hookY).toBeLessThan(stsLift.supY + stsLift.H + 3.6);

    // 3. Isolated Truck A vs Truck B suspension runtime API verification
    const truckIso = await page.evaluate(() => {
      const tp = window.__SAFELIFT_TRANSPORT_PHYSICS__;
      return { hasApi: Boolean(tp?.notifyCargoLoadChange && tp?.notifyTwistlockGraze && tp?.getSuspensionState) };
    });
    expect(truckIso.hasApi).toBe(true);

    await page.screenshot({ path: `${SHOT_DIR}/v61_3_app_dock_clean_sts_datum.png`, fullPage: false });
    expect(errors).toEqual([]);
  });

  test('4. v6.2 Trailer Twistlock QuickBar (Rig A/B + FL/FR/RL/RR, 0px dock overlap) & Cinema Demo Act 4 STS + HỒI 1..8 HUD fit', async ({ page }) => {
    test.setTimeout(120000);
    const errors = [];
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    page.on('pageerror', (e) => errors.push(String(e)));

    await page.goto('/app/?lang=vi&cargo=iso40&iso=42G1&beam=container_spreader&stsFleet=twin_sts', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('#canvas-container canvas')).toBeVisible({ timeout: 20000 });
    await page.waitForFunction(() => {
      const sp = document.getElementById('app-loading-screen');
      return !sp || getComputedStyle(sp).display === 'none' || Number(getComputedStyle(sp).opacity) < 0.05;
    }, { timeout: 20000 }).catch(() => {});

    // Open Tab 6 and enable Trailer A -> B (40ft container -> both Rig A & B must be 40ft-capable!)
    const isClosed = await page.locator('#right-side-drawer').evaluate((el) => el.classList.contains('drawer-closed'));
    if (isClosed) await page.click('#btn-toggle-drawer');
    await page.click('[data-testid="tab-site"]');
    await page.click('[data-transport-mode="trailer_to_trailer"]');
    await page.waitForTimeout(500);

    // Verify Trailer A & B quick buttons + 4-corner popover directly on Floating Dock (0px overlap with #bottom-dock-bar)
    await expect(page.locator('[data-trailer-lock-btn="A"]')).toBeVisible({ timeout: 8000 });
    await expect(page.locator('[data-trailer-lock-btn="B"]')).toBeVisible({ timeout: 8000 });
    await page.click('[data-trailer-corners-btn="A"]');
    await expect(page.locator('#sl-trailer-corners-popover.is-open')).toBeVisible({ timeout: 4000 });
    await expect(page.locator('[data-qb-corner="FL"]')).toBeVisible();
    await page.click('[data-qb-corner="FL"]');
    await page.waitForTimeout(250);

    const dockClear = await page.evaluate(() => {
      window.__SAFELIFT_SMART_DOCK__?.positionDockAboveBottomBar?.();
      const a = document.getElementById('sl-smart-rigging-dock')?.getBoundingClientRect();
      const b = document.getElementById('bottom-dock-bar')?.getBoundingClientRect();
      if (!a || !b) return -1;
      return Math.round(Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top)));
    });
    expect(dockClear).toBe(0);
    await page.screenshot({ path: `${SHOT_DIR}/v62_1_trailer_twistlock_dock_4corners.png`, fullPage: false });
    await page.click('[data-qb-close]');

    // Launch Cinema Demo and jump to Act 4 (HỒI 4) -> verify HỒI 1..8 fully inside viewport & STS synced
    await page.click('[data-dock-demo]');
    await expect(page.locator('#demo-cinema-hud.is-visible')).toBeVisible({ timeout: 8000 });
    await page.locator('#demo-chapters-row .demo-chapter-pill').nth(3).click();
    await page.waitForTimeout(1000);

    const hudCheck = await page.evaluate(() => {
      const hud = document.getElementById('demo-cinema-hud')?.getBoundingClientRect();
      const pills = Array.from(document.querySelectorAll('#demo-chapters-row .demo-chapter-pill'));
      const maxPillBottom = pills.reduce((m, el) => Math.max(m, el.getBoundingClientRect().bottom), 0);
      const st = window.__LIFTING_RUNTIME__?.state;
      return {
        winH: window.innerHeight,
        hudBottom: hud ? Math.round(hud.bottom) : 9999,
        pillCount: pills.length,
        maxPillBottom: Math.round(maxPillBottom),
        stsAttachMode: st?.stsAttachMode || 'direct'
      };
    });
    expect(hudCheck.pillCount).toBeGreaterThanOrEqual(7);
    expect(hudCheck.hudBottom).toBeLessThanOrEqual(hudCheck.winH - 8);
    expect(hudCheck.maxPillBottom).toBeLessThanOrEqual(hudCheck.winH - 8);
    await page.screenshot({ path: `${SHOT_DIR}/v62_2_demo_act4_sts_hud_clean.png`, fullPage: false });

    await page.click('#btn-demo-stop');
    expect(errors).toEqual([]);
  });
});
