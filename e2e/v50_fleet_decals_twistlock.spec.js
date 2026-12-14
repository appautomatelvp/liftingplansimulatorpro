// @purpose: Kiểm thử E2E Chromium 1920x1080 cho SafeLift3D v5.1 (Gù Twistlock 3D ISO 1161 & 4 góc FL/FR/RL/RR, Vật lý nâng bênh moóc khi khóa gù, Tem bám mặt /app/ & /academy/)
import { test, expect } from '@playwright/test';

test.describe('SafeLift3D v5.1 — Fleet CAD, Conformal Decals & 6-DOF Twistlock Physics', () => {
  test('1. /app/ loads fleet, supports 4-corner twistlocks, warns on locked lift & unlocks cleanly', async ({ page }) => {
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

    // Verify 4-corner partial lock chip works (FL/FR/RL/RR)
    const flChip = page.locator('[data-tw-corner="FL"]');
    await expect(flChip).toBeVisible({ timeout: 6000 });
    await flChip.click();
    await page.waitForTimeout(950);
    await expect(page.locator('#transport-twistlock-badge')).toContainText('3/4', { timeout: 6000 });
    // Re-lock FL back to 4/4 before testing locked lift hazard
    await flChip.click();
    await page.waitForTimeout(950);

    // Attempt lift while locked -> triggers real 6-DOF handover & safety warning
    await page.click('#btn-hoist-add1');
    await expect(page.locator('#transport-twistlock-warning')).toBeVisible({ timeout: 8000 });
    await page.waitForTimeout(500);
    await page.screenshot({ path: 'docs/ui-after/v51_app_fleet_twistlock.png' });

    // Reset back to ground, unlock all 4 twistlocks -> status turns UNLOCKED
    await page.evaluate(() => {
      window.SafeLiftUnifiedPhysics?.reset?.();
      window.__SAFELIFT_TWISTLOCK_INTERLOCK__?.toggleRigLock?.('A', false, { trailerMinY: 0 });
    });
    await expect(page.locator('#transport-twistlock-badge')).toContainText('ĐÃ MỞ GÙ', { timeout: 10000 });

    // Randomize Tractor-Trailer pair cleanly without WebGL errors
    await page.click('#btn-transport-randomize');
    await page.waitForTimeout(450);
    await expect(page.locator('#transport-twistlock-badge')).toContainText('ĐANG KHÓA');

    // Verify Maritime Tags mounted inside /app/ ISO container
    await page.click('[data-testid="tab-cargo"]');
    await page.click('#btn-iso-tags-rand');
    await page.waitForTimeout(450);
    const hasTagGroup = await page.evaluate(() => Boolean(window.sceneRenderer?.scene?.getObjectByName('MaritimeTagsGroup')));
    expect(hasTagGroup).toBe(true);

    expect(errors, `Console/page errors detected: ${errors.join(' | ')}`).toEqual([]);
  });

  test('2. /academy/ ISO 3D viewer renders container with conformal maritime tags and zero errors', async ({ page }) => {
    test.setTimeout(90000);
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
    await expect(page.locator('[data-ac3d-tags]')).toHaveClass(/is-active/);
    await page.click('[data-ac3d-tags-rand]');
    await page.waitForTimeout(500);
    await page.screenshot({ path: 'docs/ui-after/v51_academy_conformal_tags.png' });
    await page.click('[data-ac3d-close]');
    await expect(page.locator('#ac3d-viewer-backdrop')).toHaveCount(0);

    expect(errors, `Console/page errors detected in /academy/: ${errors.join(' | ')}`).toEqual([]);
  });
});
