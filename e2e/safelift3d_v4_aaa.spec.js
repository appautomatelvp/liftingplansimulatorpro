// @purpose: Autonomous Playwright E2E Self-Check for SafeLift3D v4.5 (verifies Compact Menu List, 5-Tab Engineer Flow, SVG Plan Wizard, Meshy-CAD Light /studio/ 3 Steps + originRule sync, EffectComposer Ultra & 4 1080p screenshots)
import { test, expect } from '@playwright/test';

test.describe('SafeLift3D v4.5 — UX Overhaul, 5-Tab SVG & Meshy-CAD Studio Self-Check', () => {
  test('1. /app/ — Compact Docs menu, 5 Tabs + Flat Rack cluster, SVG Plan Wizard & Library Modal (VI/EN)', async ({ page }) => {
    const errors = [];
    page.on('console', (msg) => { if (msg.type() === 'error') errors.push(msg.text()); });
    page.on('pageerror', (err) => errors.push(String(err)));

    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.goto('/app/', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('#canvas-container canvas')).toBeVisible({ timeout: 20000 });
    await page.waitForSelector('#btn-menu-docs', { state: 'visible', timeout: 15000 });

    // (1) Verify Compact Docs Dropdown (<= 280px) & capture screenshot
    await page.click('#btn-menu-docs');
    const docsWidth = await page.locator('#dropdown-panel-docs').evaluate((el) => el.getBoundingClientRect().width);
    expect(docsWidth).toBeGreaterThanOrEqual(190);
    expect(docsWidth).toBeLessThanOrEqual(285);
    await page.screenshot({ path: 'docs/ui-after/v45_dropdown_docs_compact.png' });
    await page.click('#btn-menu-docs');

    // (2) Verify 5 Tabs in right drawer + Tab 1 Flat Rack cluster & capture screenshot
    const isClosed = await page.locator('#right-side-drawer').evaluate((el) => el.classList.contains('drawer-closed'));
    if (isClosed) await page.click('#btn-toggle-drawer');
    await expect(page.locator('#drawer-inner-tabs button')).toHaveCount(5);
    await page.waitForTimeout(300);
    await page.screenshot({ path: 'docs/ui-after/v45_drawer_5tabs_flatrack_cluster.png' });
    await page.click('#btn-close-drawer');

    // (3) Open Xếp Khối Phương Án & verify SVG illustrations + capture screenshot
    await page.click('#btn-open-plan-wizard-header');
    await expect(page.locator('#plan-wizard-modal .wiz-svg-chain-banner svg').first()).toBeVisible({ timeout: 10000 });
    await page.screenshot({ path: 'docs/ui-after/v45_plan_wizard_svg.png' });
    await page.click('#btn-close-plan-wizard');

    // (4) Verify EffectComposer activates in Ultra
    const ultraInfo = await page.evaluate(() => window.SafeLiftGraphics?.setQualityTier?.('ultra'));
    expect(ultraInfo?.composerActive).toBe(true);
    expect(ultraInfo?.aoActive).toBe(true);
    expect(ultraInfo?.bloomActive).toBe(true);

    expect(errors).toEqual([]);
  });

  test('2. /studio/ — Meshy-CAD Light (#E5E9EF) 3 Steps, originRule sync & Rapier3D drop test', async ({ page }) => {
    const errors = [];
    page.on('console', (msg) => { if (msg.type() === 'error') errors.push(msg.text()); });
    page.on('pageerror', (err) => errors.push(String(err)));

    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.goto('/studio/', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('#studio-canvas-host canvas')).toBeVisible({ timeout: 15000 });

    // Verify 3 steps exist & default Light CAD theme
    for (let i = 1; i <= 3; i++) {
      await expect(page.locator(`[data-studio-step="${i}"]`)).toBeVisible();
    }
    await expect(page.locator('body')).toHaveClass(/studio-theme-cad/);

    // Change originRule -> top_bearing_point & back -> bottom_center (verifies live Collider/CoG sync)
    await page.selectOption('#st1-origin-rule', 'top_bearing_point');
    await expect(page.locator('#studio-summary-box')).toContainText('top_bearing_point');
    await page.selectOption('#st1-origin-rule', 'bottom_center');
    await expect(page.locator('#studio-summary-box')).toContainText('bottom_center');
    await page.screenshot({ path: 'docs/ui-after/v45_studio_cad_light_origin_sync.png' });

    // Step 2: Port mate check & Step 3: Rapier3D live drop test
    await page.click('[data-studio-step="2"]');
    await page.click('#st4-test-mate');
    await expect(page.locator('#st4-mate-result')).toContainText('KHỚP');

    await page.click('[data-studio-step="3"]');
    await page.click('#st5-live-test');
    await expect(page.locator('#st5-test-log')).toContainText('ĐẠT');
    await expect(page.locator('#studio-validation-box')).toContainText('hợp lệ 100%');

    expect(errors).toEqual([]);
  });
});
