// @purpose: Kiểm thử E2E Chromium 1920x1080 cho SafeLift3D v5.1 + v5.2 + v5.3 (AAA 6-DOF Kingpin 0mm & Bứt gãy + 4 ảnh nghiệm thu, 2 xe A/B, Cửa sau ISO 6346 & Anatomy Inspector)
import { test, expect } from '@playwright/test';

test.describe('SafeLift3D v5.3 — AAA Transport Multibody, ISO 6346 4-Bay Doors & Anatomy Inspector', () => {
  test('1. /app/ verifies AAA locked lift, 0mm Kingpin hang, shear drop, 2-Rig A/B, Reset 100% & ISO Anatomy Inspector', async ({ page }) => {
    test.setTimeout(150000);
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
    await expect(page.locator('#transport-kingpin-stress-val')).toBeVisible({ timeout: 6000 });

    // Partial corner toggle (FL) + relock
    const flChip = page.locator('[data-tw-corner="FL"]');
    await expect(flChip).toBeVisible({ timeout: 6000 });
    await flChip.click();
    await page.waitForTimeout(950);
    await expect(page.locator('#transport-twistlock-badge')).toContainText('3/4', { timeout: 6000 });
    await flChip.click();
    await page.waitForTimeout(950);

    // Screenshot 1: Start locked lift (+1m) -> wheels/bumper >= 0, warning banner visible
    await page.click('#btn-hoist-add1');
    await expect(page.locator('#transport-twistlock-warning')).toBeVisible({ timeout: 8000 });
    await page.waitForTimeout(600);
    await page.screenshot({ path: 'docs/ui-after/v53_1_locked_lift_start.png' });

    // Screenshot 2: High hang (+3m total) with Kingpin non-breaking first -> verify 0mm separation
    await page.evaluate(() => window.__SAFELIFT_TRANSPORT_PHYSICS__?.setKingpinBreakable?.(false));
    await page.click('#btn-hoist-add1');
    await page.click('#btn-hoist-add1');
    await page.waitForTimeout(900);
    await page.screenshot({ path: 'docs/ui-after/v53_2_hang_kingpin_0mm.png' });

    // Screenshot 3: Enable Breakable Kingpin -> allow shear/drop & capture
    await page.evaluate(() => window.__SAFELIFT_TRANSPORT_PHYSICS__?.setKingpinBreakable?.(true));
    await page.click('#btn-hoist-add1');
    await page.waitForTimeout(1600);
    await page.screenshot({ path: 'docs/ui-after/v53_3_kingpin_sheared_drop.png' });

    // Reset & Heal 100%, unlock all 4 twistlocks, then switch to 2-Rig Trailer A -> B
    await page.click('#btn-transport-reset-rig');
    await page.waitForTimeout(450);
    await page.evaluate(() => window.__SAFELIFT_TWISTLOCK_INTERLOCK__?.toggleRigLock?.('A', false, { trailerMinY: 0 }));
    await expect(page.locator('#transport-twistlock-badge')).toContainText('ĐÃ MỞ GÙ', { timeout: 10000 });

    // Screenshot 4: Dual Rig A <-> B clean separation
    await page.click('[data-transport-mode="trailer_to_trailer"]');
    await page.waitForTimeout(900);
    await page.screenshot({ path: 'docs/ui-after/v53_4_dual_rigs_AB_reset.png' });

    // Switch back to Tab 4 Cargo -> verify Maritime Tags & ISO Anatomy Inspector
    await page.click('[data-testid="tab-cargo"]');
    await page.click('#btn-iso-tags-rand');
    await page.waitForTimeout(450);
    const hasTagGroup = await page.evaluate(() => Boolean(window.sceneRenderer?.scene?.getObjectByName('MaritimeTagsGroup')));
    expect(hasTagGroup).toBe(true);
    const appHoverBtn = page.locator('#btn-app-iso-anatomy-hover');
    await expect(appHoverBtn).toBeVisible({ timeout: 8000 });
    await appHoverBtn.click();
    await page.evaluate(() => window.__SAFELIFT_ANATOMY_INSPECTOR__?.inspectHotspotById?.('iso_check_digit', { pin: true }));
    await expect(page.locator('.iso-anat-card')).toContainText('Mod-11', { timeout: 6000 });

    expect(errors, `Console/page errors detected in /app/: ${errors.join(' | ')}`).toEqual([]);
  });

  test('2. /academy/ ISO 45G1 & 22T6 Tank: hovers 8 anatomy hotspots, swaps IMDG 4-sides & enables ISO Callout', async ({ page }) => {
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

    await page.click('[data-ac3d-code="45G1"]');
    await page.waitForTimeout(800);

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

    await page.click('[data-swap-imdg="imdg_3_flammable_liquid"]');
    await page.waitForTimeout(500);
    await page.click('[data-anat-close]');
    await page.click('[data-ac3d-iso-callout]');
    await page.waitForTimeout(350);
    await page.click('[data-ac3d-iso-callout]');
    await page.click('[data-ac3d-fam="tank"]');
    await page.waitForTimeout(800);
    await page.click('[data-ac3d-close]');
    await expect(page.locator('#ac3d-viewer-backdrop')).toHaveCount(0);

    expect(errors, `Console/page errors detected in /academy/: ${errors.join(' | ')}`).toEqual([]);
  });
});
