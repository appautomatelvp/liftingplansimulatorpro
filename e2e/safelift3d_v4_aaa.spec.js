// @purpose: Full Playwright E2E Self-Check for SafeLift3D v4.6 (6-Tab 3x2 load-path + hotkeys 1..6 + VI/EN, Tab 3 13 SVG 2-col cards, Tab 6 VI clean, /studio/ drag-drop 3D pad-eyes + 4-corner symmetry + RoomEnvironment CAD lighting + originRule sync, Ultra EffectComposer & 4 1080p screenshots)
import { test, expect } from '@playwright/test';

test.describe('SafeLift3D v4.6 — 6-Tab Load Path, 13 SVG Rigging Cards & /studio/ Drag-Attach', () => {
  test('1. /app/ — 6 Tabs (3x2), hotkeys 1..6, VI/EN, Tab 3 13 SVG cards, Tab 6 clean VI, Library Modal & Ultra EffectComposer', async ({ page }) => {
    test.setTimeout(120000);
    const errors = [];
    page.on('console', (msg) => { if (msg.type() === 'error') errors.push(msg.text()); });
    page.on('pageerror', (err) => errors.push(String(err)));

    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.goto('/app/?lang=vi', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('#canvas-container canvas')).toBeVisible({ timeout: 20000 });
    await page.waitForSelector('#btn-menu-docs', { state: 'visible', timeout: 15000 });
    if ((await page.locator('#btn-toggle-drawer').innerText()).includes('Parameters')) {
      if (!(await page.locator('#btn-lang').isVisible())) await page.click('#btn-menu-system');
      await page.click('#btn-lang');
      if (await page.locator('#dropdown-panel-system').isVisible()) await page.click('#btn-menu-system');
    }

    // (1) Compact Docs Dropdown (<= 285px) + Screenshot #4
    await page.click('#btn-menu-docs');
    const docsWidth = await page.locator('#dropdown-panel-docs').evaluate((el) => el.getBoundingClientRect().width);
    expect(docsWidth).toBeGreaterThanOrEqual(190);
    expect(docsWidth).toBeLessThanOrEqual(285);
    await page.screenshot({ path: 'docs/ui-after/v46_topbar_dropdown_compact.png', animations: 'disabled' });
    await page.click('#btn-menu-docs');

    // (2) Right drawer 6 Tabs (3x2) exact load-path order + top button "Thông Số (1-6)"
    await expect(page.locator('#btn-toggle-drawer')).toContainText('Thông Số (1-6)');
    const isClosed = await page.locator('#right-side-drawer').evaluate((el) => el.classList.contains('drawer-closed'));
    if (isClosed) await page.click('#btn-toggle-drawer');

    const tabIds = await page.locator('#drawer-inner-tabs button').evaluateAll((els) => els.map((e) => e.dataset.drawerTab));
    expect(tabIds).toEqual(['crane', 'rig', 'gear', 'cargo', 'lugs', 'site']);

    // Hotkeys 1..6 map 1:1 to load-path tabs
    const expectedOrder = ['crane', 'rig', 'gear', 'cargo', 'lugs', 'site'];
    for (let k = 1; k <= 6; k++) {
      await page.keyboard.press(String(k));
      await expect(page.locator(`#drawer-page-${expectedOrder[k - 1]}`)).toHaveClass(/active/);
    }

    // (3) Tab 3 (Cáp treo & Phụ kiện): 13 SVG cards in 2-col grid, no card > 55% drawer width + Screenshot #1
    await page.click('[data-testid="tab-gear"]');
    await expect(page.locator('#drawer-page-gear .rig-svg-card svg')).toHaveCount(13);
    const cardWidthsOk = await page.evaluate(() => {
      const drawerW = document.getElementById('right-side-drawer')?.getBoundingClientRect().width || 390;
      const cards = Array.from(document.querySelectorAll('#drawer-page-gear .rig-svg-card'));
      return cards.every((c) => c.getBoundingClientRect().width <= drawerW * 0.55);
    });
    expect(cardWidthsOk).toBe(true);
    await page.waitForTimeout(200);
    await page.screenshot({ path: 'docs/ui-after/v46_drawer_6tabs_tab3_svg.png', animations: 'disabled' });

    // (4) Tab 6 (Hiện trường): 3 clean Accordions (6.1/6.2/6.3), 100% Vietnamese (0 English leaks) + Screenshot #2
    await page.click('[data-testid="tab-site"]');
    await expect(page.locator('#site-acc-61')).toBeVisible();
    await expect(page.locator('#site-acc-62')).toBeVisible();
    await expect(page.locator('#site-acc-63')).toBeVisible();
    await page.locator('#site-acc-63 > summary').click();
    const tab6Text = await page.locator('#site-acc-63').innerText();
    expect(tab6Text).not.toMatch(/Mission Route Preset|Target Rotation Yaw|Stand-off|Marine & Port Obstacles|LINE_OF_FIRE|LINE OF FIRE/);
    await page.waitForTimeout(200);
    await page.screenshot({ path: 'docs/ui-after/v46_tab6_site_vi_clean.png', animations: 'disabled' });

    // (5) Language toggle VI -> EN -> VI verifies 6 tab labels translate cleanly
    if (!(await page.locator('#btn-lang').isVisible())) await page.click('#btn-menu-system');
    await page.click('#btn-lang');
    await expect(page.locator('[data-testid="tab-crane"]')).toContainText('1. Hook');
    await expect(page.locator('[data-testid="tab-site"]')).toContainText('6. Site');
    if (!(await page.locator('#btn-lang').isVisible())) await page.click('#btn-menu-system');
    await page.click('#btn-lang');
    await expect(page.locator('[data-testid="tab-crane"]')).toContainText('1. Biên móc');
    if (await page.locator('#dropdown-panel-system').isVisible()) await page.click('#btn-menu-system');
    if (!(await page.locator('#right-side-drawer').evaluate((el) => el.classList.contains('drawer-closed')))) {
      await page.click('#btn-close-drawer');
    }

    // (6) Compact Library Modal geometry check (<= 900px, inputs <= 240px, buttons <= 260px)
    await page.click('#btn-menu-docs');
    await page.click('#btn-open-3d-library');
    await expect(page.locator('#library-studio-modal')).toBeVisible({ timeout: 10000 });
    const modalMetrics = await page.evaluate(() => {
      const dlg = document.querySelector('#library-studio-modal > .cad-panel');
      const maxInp = Math.max(0, ...Array.from(dlg.querySelectorAll('input[type="number"]')).map((i) => i.getBoundingClientRect().width));
      const maxBtn = Math.max(0, ...Array.from(dlg.querySelectorAll('button')).map((b) => b.getBoundingClientRect().width));
      return { w: dlg.getBoundingClientRect().width, maxInp, maxBtn };
    });
    expect(modalMetrics.w).toBeLessThanOrEqual(900);
    expect(modalMetrics.maxInp).toBeLessThanOrEqual(240);
    expect(modalMetrics.maxBtn).toBeLessThanOrEqual(260);
    await page.click('#btn-close-3d-library');

    // (7) EffectComposer activates in Ultra
    const ultraInfo = await page.evaluate(() => window.SafeLiftGraphics?.setQualityTier?.('ultra'));
    expect(ultraInfo?.composerActive).toBe(true);
    expect(ultraInfo?.aoActive).toBe(true);
    expect(ultraInfo?.bloomActive).toBe(true);

    expect(errors).toEqual([]);
  });

  test('2. /studio/ — CAD Light RoomEnvironment, Drag/Stamp 3D Pad-Eye, 4-Corner Symmetry, originRule sync & Rapier3D drop test', async ({ page }) => {
    const errors = [];
    page.on('console', (msg) => { if (msg.type() === 'error') errors.push(msg.text()); });
    page.on('pageerror', (err) => errors.push(String(err)));

    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.goto('/studio/', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('#studio-canvas-host canvas')).toBeVisible({ timeout: 15000 });

    // Verify 3 steps exist & default Light CAD theme + RoomEnvironment IBL active
    for (let i = 1; i <= 3; i++) await expect(page.locator(`[data-studio-step="${i}"]`)).toBeVisible();
    await expect(page.locator('body')).toHaveClass(/studio-theme-cad/);
    const hasEnv = await page.evaluate(() => Boolean(window.__STUDIO_API__?.scene?.environment));
    expect(hasEnv).toBe(true);

    // Switch to Horizontal Pressure Vessel (🛢️ Trụ/Bồn) & verify originRule sync
    await page.click('#st1-prim-cyl');
    await page.selectOption('#st1-origin-rule', 'top_bearing_point');
    await expect(page.locator('#studio-summary-box')).toContainText('top_bearing_point');
    await page.selectOption('#st1-origin-rule', 'bottom_center');
    await expect(page.locator('#studio-summary-box')).toContainText('bottom_center');

    // Step 2: verify 4 SVG palette cards, no old 3A/4A numbering, no clipped PADEYE_HOLE dropdown
    await page.click('[data-studio-step="2"]');
    await expect(page.locator('.studio-palette-card svg')).toHaveCount(4);
    const leftText = await page.locator('#studio-station-body').innerText();
    expect(leftText).not.toMatch(/\b(3A|3B|4A|4B)\./);
    const selectWidth = await page.locator('#st4-type').evaluate((el) => el.getBoundingClientRect().width);
    expect(selectWidth).toBeGreaterThanOrEqual(180);

    // Stamp a PADEYE_HOLE directly on the vessel upper-front-right surface & apply 4-corner symmetry
    await page.click('#st-port-stamp-toggle');
    const box = await page.locator('#studio-canvas-host canvas').boundingBox();
    await page.mouse.click(box.x + box.width * 0.56, box.y + box.height * 0.44);
    await page.click('#st-port-stamp-toggle');
    await page.click('#st-sym-4');

    const portStats = await page.evaluate(() => ({
      count: window.__STUDIO_API__?.manifest?.ports?.length || 0,
      meshCount: window.__STUDIO_API__?.portGroup?.children?.length || 0,
      firstChildren: window.__STUDIO_API__?.portGroup?.children?.[0]?.children?.length || 0
    }));
    expect(portStats.count).toBeGreaterThanOrEqual(4);
    expect(portStats.meshCount).toBe(portStats.count);
    expect(portStats.firstChildren).toBeGreaterThanOrEqual(5);

    // Mate test + Screenshot #3 (CAD light vessel with 4 tangible 3D pad-eyes)
    await page.click('#st4-test-mate');
    await expect(page.locator('#st4-mate-result')).toContainText('KHỚP');
    await page.waitForTimeout(250);
    await page.screenshot({ path: 'docs/ui-after/v46_studio_cad_light_4ports_vessel.png', animations: 'disabled' });

    // Step 3: Rapier3D live drop test
    await page.click('[data-studio-step="3"]');
    await page.click('#st5-live-test');
    await expect(page.locator('#st5-test-log')).toContainText('ĐẠT');
    await expect(page.locator('#studio-validation-box')).toContainText('hợp lệ 100%');

    expect(errors).toEqual([]);
  });
});
