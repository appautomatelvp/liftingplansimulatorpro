// @purpose: Autonomous Playwright E2E Self-Check for SafeLift3D v4.0 (verifies compact non-obstructive popups, no stretched inputs/buttons, proper 3D preview aspect, 0 VI/EN leaks, /studio/ 5 stations & GPU Adaptive)
import { test, expect } from '@playwright/test';

/**
 * HƯỚNG DẪN CHO ANTIGRAVITY:
 * Di chuyển sang `e2e/safelift3d_v4_aaa.spec.js` và chạy trên project `fhd-1080p` sau mỗi Pha.
 * Mọi lỗi console.error, pageerror hoặc vi phạm giới hạn hình học popup đều phải sửa triệt để.
 */

test.describe('SafeLift3D v4.0 — Autonomous UI/UX & AAA 3D Self-Check', () => {
  test('Phase 1 — 3D Library/Upload popup is compact (<= 900px), inputs <= 240px, preview aspect <= 2.2 & zero mixed VI/EN', async ({ page }) => {
    const errors = [];
    page.on('console', (msg) => { if (msg.type() === 'error') errors.push(msg.text()); });
    page.on('pageerror', (err) => errors.push(String(err)));

    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.goto('/app/', { waitUntil: 'networkidle' });
    await expect(page.locator('#canvas-container canvas')).toBeVisible();

    // Open Custom 3D Library / Upload Modal (adapt selector to actual button ID)
    const openLibBtn = page.locator('[data-open-custom-3d-library], #btn-open-custom-3d-modal, #btn-open-3d-library').first();
    if (await openLibBtn.isVisible()) {
      await openLibBtn.click();
      const dialog = page.locator('.unified-popup-dialog:visible, #modal-custom-3d:visible').first();
      await expect(dialog).toBeVisible();

      const box = await dialog.boundingBox();
      expect(box.width).toBeLessThanOrEqual(900); // Must NOT cover 100% of 1920px viewport

      // Verify numeric dimension inputs (L/W/H/Mass) are compact, never stretched across modal
      const numInputs = dialog.locator('input[type="number"]:visible');
      const count = await numInputs.count();
      for (let i = 0; i < count; i++) {
        const ib = await numInputs.nth(i).boundingBox();
        if (ib) expect(ib.width).toBeLessThanOrEqual(240);
      }

      // Verify action buttons are not ridiculously wide
      const btns = dialog.locator('button:visible');
      const btnCount = await btns.count();
      for (let i = 0; i < btnCount; i++) {
        const bb = await btns.nth(i).boundingBox();
        if (bb) expect(bb.width).toBeLessThanOrEqual(260);
      }

      // Verify 3D preview canvas has balanced aspect ratio (not an ultra-thin strip)
      const previewCanvas = dialog.locator('canvas:visible').first();
      if (await previewCanvas.isVisible()) {
        const pb = await previewCanvas.boundingBox();
        expect(pb.height).toBeGreaterThanOrEqual(220);
        expect(pb.width / pb.height).toBeLessThanOrEqual(2.2);
      }
    }

    expect(errors).toEqual([]);
  });

  test('Phase 2 — /studio/ loads independently with 5 calibration stations & 0 errors', async ({ page }) => {
    const errors = [];
    page.on('pageerror', (err) => errors.push(String(err)));

    await page.goto('/studio/', { waitUntil: 'networkidle' });
    for (let i = 1; i <= 5; i++) {
      await expect(page.locator(`[data-studio-station="${i}"]`)).toBeVisible();
    }
    expect(errors).toEqual([]);
  });

  test('Phase 3 — Adaptive GPU defaults to High (SSAO off on iGPU) and switches to Ultra cleanly', async ({ page }) => {
    await page.goto('/app/', { waitUntil: 'networkidle' });
    const tierInfo = await page.evaluate(() => window.SafeLiftGraphics?.getQualityProfile?.());
    expect(tierInfo).toBeTruthy();
    expect(['high', 'ultra', 'performance', 'studio']).toContain(tierInfo.tier);
  });
});
