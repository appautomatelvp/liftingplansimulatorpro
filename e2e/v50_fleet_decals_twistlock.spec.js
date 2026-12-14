// @purpose: Kiểm thử E2E Chromium 1920x1080 cho SafeLift3D v5.1 + v5.2 (Đội xe & Gù 4 góc, Cửa sau 4 khoang ISO 6346, ISO Tank né thang, Hover >=8 vùng Anatomy Inspector, Đổi tem động & Callout)
import { test, expect } from '@playwright/test';

test.describe('SafeLift3D v5.2 — Fleet 6-DOF, ISO 6346 4-Bay Doors, Conformal ISO Tank & Anatomy Inspector', () => {
  test('1. /app/ loads fleet, supports 4-corner twistlocks, warns on locked lift, unlocks cleanly & runs ISO Anatomy Inspector', async ({ page }) => {
    test.setTimeout(120000);
    const errors = [];
    page.on('console', (msg) => { if (msg.type() === 'error') errors.push(msg.text()); });
    page.on('pageerror', (err) => errors.push(String(err)));

    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.goto('/app/?lang=vi', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('#canvas-container canvas')).toBeVisible({ timeout: 20000 });
    await page.waitForSelector('#transport-scenario-mount', { state: 'attached', timeout: 15000 });
    if ((await page.locator('#btn-toggle-drawer').innerText()).includes('Parameters')) {
      if (!(await page.locator('#btn-lang').isVisible())) await page.click('#btn-menu-system');
      await page.click('#btn-lang');
      if (await page.locator('#dropdown-panel-system').isVisible()) await page.click('#btn-menu-system');
    }

    // Open Tab 6 and enable Trailer -> Ground transfer scenario
    const isClosed = await page.locator('#right-side-drawer').evaluate((el) => el.classList.contains('drawer-closed'));
    if (isClosed) await page.click('#btn-toggle-drawer');
    await page.click('[data-testid="tab-site"]');
    await page.click('[data-transport-mode="trailer_to_ground"]');
    await expect(page.locator('#transport-twistlock-badge')).toContainText('ĐANG KHÓA', { timeout: 10000 });

    // Partial corner toggle (FL) + relock
    const flChip = page.locator('[data-tw-corner="FL"]');
    await expect(flChip).toBeVisible({ timeout: 6000 });
    await flChip.click();
    await page.waitForTimeout(950);
    await expect(page.locator('#transport-twistlock-badge')).toContainText('3/4', { timeout: 6000 });
    await flChip.click();
    await page.waitForTimeout(950);

    // Locked lift warning + reset & unlock 4/4
    await page.click('#btn-hoist-add1');
    await expect(page.locator('#transport-twistlock-warning')).toBeVisible({ timeout: 8000 });
    await page.evaluate(() => {
      window.SafeLiftUnifiedPhysics?.reset?.();
      window.__SAFELIFT_TWISTLOCK_INTERLOCK__?.toggleRigLock?.('A', false, { trailerMinY: 0 });
    });
    await expect(page.locator('#transport-twistlock-badge')).toContainText('ĐÃ MỞ GÙ', { timeout: 10000 });

    // Randomize pair + verify Maritime Tags & ISO Anatomy Inspector in /app/
    await page.click('#btn-transport-randomize');
    await page.waitForTimeout(400);
    await page.click('[data-testid="tab-cargo"]');
    await page.click('#btn-iso-tags-rand');
    await page.waitForTimeout(450);
    const hasTagGroup = await page.evaluate(() => Boolean(window.sceneRenderer?.scene?.getObjectByName('MaritimeTagsGroup')));
    expect(hasTagGroup).toBe(true);

    // Activate /app/ ISO Hover Inspector & inspect Check Digit Mod-11 card
    const appHoverBtn = page.locator('#btn-app-iso-anatomy-hover');
    await expect(appHoverBtn).toBeVisible({ timeout: 8000 });
    await appHoverBtn.click();
    await page.evaluate(() => window.__SAFELIFT_ANATOMY_INSPECTOR__?.inspectHotspotById?.('iso_check_digit', { pin: true }));
    await expect(page.locator('.iso-anat-card')).toContainText('Mod-11', { timeout: 6000 });
    await page.screenshot({ path: 'docs/ui-after/v52_app_iso_inspector.png' });

    expect(errors, `Console/page errors detected in /app/: ${errors.join(' | ')}`).toEqual([]);
  });

  test('2. /academy/ ISO 45G1 & 22T6 Tank: hovers 8 anatomy hotspots, swaps IMDG 4-sides, enables ISO Callout & captures 1080p screenshots', async ({ page }) => {
    test.setTimeout(120000);
    const errors = [];
    page.on('console', (msg) => { if (msg.type() === 'error') errors.push(msg.text()); });
    page.on('pageerror', (err) => errors.push(String(err)));

    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.goto('/academy/', { waitUntil: 'domcontentloaded' });
    await page.click('[data-academy-tab="cargo"]');
    const trigger = page.locator('[data-open-academy-3d]').first();
    await expect(trigger).toBeVisible({ timeout: 15000 });
    await trigger.click();

    await expect(page.locator('#ac3d-viewer-backdrop')).toBeVisible({ timeout: 10000 });
    await expect(page.locator('[data-ac3d-canvas] canvas')).toBeVisible({ timeout: 15000 });
    await expect(page.locator('[data-ac3d-iso-hover]')).toHaveClass(/is-active/);

    // Switch to 45G1 (40ft Dry High Cube) so High Cube triangle + all 4 rear bays are present
    await page.click('[data-ac3d-code="45G1"]');
    await page.waitForTimeout(900);

    // Inspect 8 core ISO 6346 / IMDG anatomy hotspots and verify live decoded card text
    const expectedHotspots = [
      ['iso_owner_code', 'ISO'],
      ['iso_check_digit', 'Mod-11'],
      ['iso_size_type_code', '45G1'],
      ['weight_max_gross', 'MAX. GROSS'],
      ['csc_acep_plate', 'CSC'],
      ['seal_points_iso17712', 'ISO 17712'],
      ['hc_warning_triangle', '2.9m'],
      ['imdg_placard_and_marks', 'IMDG']
    ];
    for (const [hid, expectedText] of expectedHotspots) {
      await page.evaluate((id) => window.__SAFELIFT_ANATOMY_INSPECTOR__?.inspectHotspotById?.(id, { pin: id === 'imdg_placard_and_marks' }), hid);
      await expect(page.locator('.iso-anat-card')).toBeVisible({ timeout: 5000 });
      await expect(page.locator('.iso-anat-card')).toContainText(expectedText, { timeout: 5000 });
    }

    // Dynamic 4-side IMDG swap via pinned card button (Class 3 Flammable Liquid)
    await page.click('[data-swap-imdg="imdg_3_flammable_liquid"]');
    await page.waitForTimeout(600);
    await page.screenshot({ path: 'docs/ui-after/v52_academy_45G1_hover_swap.png' });

    // Toggle full ISO Callout mode and capture 1080p screenshot
    await page.click('[data-anat-close]');
    await page.click('[data-ac3d-iso-callout]');
    await page.waitForTimeout(400);
    await page.screenshot({ path: 'docs/ui-after/v52_academy_45G1_callout.png' });

    // Switch to ISO Tank family (22T6) and capture 1080p verification screenshot
    await page.click('[data-ac3d-iso-callout]');
    await page.click('[data-ac3d-fam="tank"]');
    await page.waitForTimeout(1000);
    await page.screenshot({ path: 'docs/ui-after/v52_academy_22T6_tank.png' });

    await page.click('[data-ac3d-close]');
    await expect(page.locator('#ac3d-viewer-backdrop')).toHaveCount(0);
    expect(errors, `Console/page errors detected in /academy/: ${errors.join(' | ')}`).toEqual([]);
  });
});
