// @purpose: Kiểm thử trình duyệt Chromium xác nhận chế độ Vật lý 3D hợp nhất duy nhất luôn bật mặc định (không chia nút Bật/Tắt gây nhiễu) và chạy sạch không lỗi console/WASM
import { test, expect } from '@playwright/test';

test.describe('Unified Single Physics Engine (Always-On Seamless Hybrid 3D)', () => {
  test('runs unified 3D physics always-on by default with no split ON/OFF button and zero console errors', async ({ page }) => {
    test.setTimeout(120000);
    const errors = [];
    page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(`console.error: ${msg.text()}`);
    });

    await page.goto('/app/', { waitUntil: 'domcontentloaded', timeout: 25000 });
    await page.waitForFunction(() => document.body.classList.contains('app-ready') && Boolean(window.SafeLiftUnifiedPhysics), null, { timeout: 45000 });

    // Confirm the confusing split ON/OFF button is removed from the dock bar
    await expect(page.locator('#btn-toggle-unified-physics')).toHaveCount(0);

    // Unified physics engine MUST be enabled by default in normal_hoist mode
    const diag = await page.evaluate(() => window.SafeLiftUnifiedPhysics?.getDiagnostics?.());
    expect(diag?.enabled).toBe(true);
    expect(diag?.mode).toBe('normal_hoist');

    // Filter out benign third-party network noise if offline; fail on any JS/WASM runtime error
    const fatalErrors = errors.filter((e) => !/firebase|recaptcha|gstatic|googleapis/i.test(e));
    expect(fatalErrors).toEqual([]);
  });
});
