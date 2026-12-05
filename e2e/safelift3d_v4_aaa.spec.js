// @purpose: Autonomous Playwright E2E Self-Check for SafeLift3D v4.0 Phase 1 (verifies compact non-obstructive popups <=900px, inputs <=240px, buttons <=260px, 4:3 preview aspect <=2.2, zero alias cards & zero VI/EN leaks)
import { test, expect } from '@playwright/test';

test.describe('SafeLift3D v4.0 — Phase 1 UI/UX Popup Overhaul Self-Check', () => {
  test('Phase 1 — 3D Library popup is compact (<= 900px), inputs <= 240px, buttons <= 260px, preview aspect <= 2.2, no alias cards & zero VI leaks in EN', async ({ page }) => {
    const errors = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text());
    });
    page.on('pageerror', (err) => errors.push(String(err)));

    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.goto('/app/', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('#canvas-container canvas')).toBeVisible({ timeout: 20000 });
    await page.waitForSelector('#btn-menu-docs', { state: 'visible', timeout: 15000 });

    // Verify Top-Bar Popovers are compact (<= 330px)
    await page.click('#btn-menu-camera');
    const camWidth = await page.locator('#dropdown-panel-camera').evaluate((el) => el.getBoundingClientRect().width);
    expect(camWidth).toBeGreaterThan(100);
    expect(camWidth).toBeLessThanOrEqual(330);
    await page.click('#btn-menu-camera');

    // Open 3D Library Modal via Docs popover
    await page.click('#btn-menu-docs');
    await page.click('#btn-open-3d-library');

    const dialog = page.locator('#library-studio-modal .unified-popup-dialog');
    await expect(dialog).toBeVisible();
    await page.waitForTimeout(150);

    // Measure dialog, all visible numeric inputs, all visible buttons & preview canvas strictly
    const metrics = await dialog.evaluate((dlg) => {
      const isVisible = (el) => {
        const st = window.getComputedStyle(el);
        const r = el.getBoundingClientRect();
        return st.display !== 'none' && st.visibility !== 'hidden' && r.width > 0 && r.height > 0;
      };
      const dRect = dlg.getBoundingClientRect();
      const inputWidths = Array.from(dlg.querySelectorAll('input[type="number"]'))
        .filter(isVisible)
        .map((el) => ({ id: el.id, width: el.getBoundingClientRect().width }));
      const btnWidths = Array.from(dlg.querySelectorAll('button'))
        .filter(isVisible)
        .map((el) => ({ id: el.id || el.textContent.trim().slice(0, 24), width: el.getBoundingClientRect().width }));
      const canvas = dlg.querySelector('#studio-preview-container canvas');
      const cRect = canvas ? canvas.getBoundingClientRect() : null;
      const gridText = dlg.querySelector('#lib-items-grid')?.innerText || '';
      return {
        dialogWidth: dRect.width,
        dialogHeight: dRect.height,
        inputWidths,
        btnWidths,
        previewWidth: cRect?.width || 0,
        previewHeight: cRect?.height || 0,
        hasAlias: gridText.includes('(alias)')
      };
    });

    expect(metrics.dialogWidth).toBeLessThanOrEqual(900);
    expect(metrics.hasAlias).toBe(false);
    expect(metrics.inputWidths.length).toBeGreaterThanOrEqual(4);
    for (const inp of metrics.inputWidths) {
      expect(inp.width, `input ${inp.id}`).toBeLessThanOrEqual(240);
    }
    for (const btn of metrics.btnWidths) {
      expect(btn.width, `button ${btn.id}`).toBeLessThanOrEqual(260);
    }
    expect(metrics.previewHeight).toBeGreaterThanOrEqual(220);
    expect(metrics.previewWidth / metrics.previewHeight).toBeLessThanOrEqual(2.2);

    // Click quick preview angles & capture VI modal screenshot
    await dialog.locator('[data-preview-view="front"]').click();
    await dialog.locator('[data-preview-view="iso"]').click();
    await page.screenshot({ path: 'docs/ui-after/v4_modal_library_vi.png' });

    // Switch to EN, reopen, verify 0 leaked Vietnamese labels & capture EN modal screenshot
    await page.click('#btn-close-3d-library');
    await page.evaluate(() => {
      window.SafeLift?.i18n?.setLang?.('en');
    });
    await page.waitForTimeout(200);

    await page.click('#btn-menu-docs');
    await page.click('#btn-open-3d-library');
    await expect(dialog).toBeVisible();
    await page.screenshot({ path: 'docs/ui-after/v4_modal_library_en.png' });

    const enModalText = await dialog.innerText();
    expect(enModalText).not.toContain('Cao H (m)');
    expect(enModalText).not.toContain('Đang chọn:');
    expect(enModalText).not.toContain('Đã tối ưu vỏ ngoài');

    await page.click('#btn-close-3d-library');
    expect(errors).toEqual([]);
  });

  test('Phase 2 — /studio/ loads independently with 5 calibration stations, runs live drop test & 0 errors', async ({ page }) => {
    const errors = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text());
    });
    page.on('pageerror', (err) => errors.push(String(err)));

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/studio/', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('#studio-canvas-host canvas')).toBeVisible({ timeout: 15000 });

    for (let i = 1; i <= 5; i++) {
      await expect(page.locator(`[data-studio-station="${i}"]`)).toBeVisible();
    }

    // Switch through Station 3 (TransformControls), Station 4 (Port Protocol mate check) & Station 5 (Rapier3D Drop Test)
    await page.click('[data-studio-station="3"]');
    await page.locator('[data-gizmo-col="0"]').click();
    await page.click('[data-studio-station="4"]');
    await page.click('#st4-test-mate');
    await expect(page.locator('#st4-mate-result')).toContainText('KHỚP');

    await page.click('[data-studio-station="5"]');
    await page.click('#st5-live-test');
    await expect(page.locator('#st5-test-log')).toContainText('ĐẠT');
    await expect(page.locator('#studio-validation-box')).toContainText('hợp lệ 100%');
    await page.screenshot({ path: 'docs/ui-after/v4_studio_5stations.png' });

    expect(errors).toEqual([]);
  });

  test('Phase 3 — Adaptive GPU 3A activates REAL EffectComposer in Ultra & captures impact/Ultra screenshot', async ({ page }) => {
    const errors = [];
    page.on('console', (msg) => { if (msg.type() === 'error') errors.push(msg.text()); });
    page.on('pageerror', (err) => errors.push(String(err)));

    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.goto('/app/', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('#canvas-container canvas')).toBeVisible({ timeout: 20000 });

    const tierInfo = await page.evaluate(() => window.SafeLiftGraphics?.getQualityProfile?.());
    expect(tierInfo).toBeTruthy();
    expect(['high', 'ultra', 'performance', 'studio']).toContain(tierInfo.tier);

    const ultraInfo = await page.evaluate(() => window.SafeLiftGraphics?.setQualityTier?.('ultra'));
    expect(ultraInfo?.tier).toBe('ultra');
    expect(ultraInfo?.composerActive).toBe(true);
    expect(ultraInfo?.aoActive).toBe(true);
    expect(ultraInfo?.bloomActive).toBe(true);

    await page.screenshot({ path: 'docs/ui-after/v4_app_ultra_composer.png' });
    expect(errors).toEqual([]);
  });
});
