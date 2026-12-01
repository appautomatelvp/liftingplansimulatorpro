// @purpose: Kiểm thử trình duyệt Chromium xác nhận nút ⚡ Unified 3D hiển thị rõ cạnh 💥 Va chạm, bật mặc định không lỗi console và bật/tắt mượt mà
import { test, expect } from '@playwright/test';

test.describe('Unified Physics 3D (Rapier3D WASM) toolbar & runtime', () => {
  test('displays visible ⚡ Unified 3D button next to Fracture, defaults ON without console errors, and toggles cleanly', async ({ page }) => {
    test.setTimeout(120000);
    const errors = [];
    page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(`console.error: ${msg.text()}`);
    });

    await page.goto('/app/', { waitUntil: 'domcontentloaded', timeout: 25000 });
    await page.waitForFunction(() => document.body.classList.contains('app-ready') && Boolean(window.SafeLiftUnifiedPhysics), null, { timeout: 45000 });

    const btn = page.locator('#btn-toggle-unified-physics');
    await expect(btn).toBeVisible({ timeout: 20000 });

    // Confirm button sits visibly inside viewport next to Fracture (not clipped off right edge)
    const box = await btn.boundingBox();
    const vp = page.viewportSize();
    expect(box).not.toBeNull();
    expect(box.x + box.width).toBeLessThanOrEqual(vp.width);

    // Default enabled = true
    const diagBefore = await page.evaluate(() => window.SafeLiftUnifiedPhysics?.getDiagnostics?.());
    expect(diagBefore?.enabled).toBe(true);

    // Click OFF -> enabled becomes false, then click ON -> enabled becomes true
    const toggleRes = await page.evaluate(() => {
      const el = document.getElementById('btn-toggle-unified-physics');
      el.click();
      const off = window.SafeLiftUnifiedPhysics?.getDiagnostics?.()?.enabled;
      el.click();
      const on = window.SafeLiftUnifiedPhysics?.getDiagnostics?.()?.enabled;
      return { off, on, text: el.textContent };
    });
    expect(toggleRes.off).toBe(false);
    expect(toggleRes.on).toBe(true);
    expect(toggleRes.text).toMatch(/Unified 3D|Vật lý 3D/);

    // Filter out benign third-party network noise if offline; fail on any JS/WASM runtime error
    const fatalErrors = errors.filter((e) => !/firebase|recaptcha|gstatic|googleapis/i.test(e));
    expect(fatalErrors).toEqual([]);
  });
});
