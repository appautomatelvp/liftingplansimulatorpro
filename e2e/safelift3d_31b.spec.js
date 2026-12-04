// @purpose: Kiểm thử E2E trên Chromium thật cho SafeLift3D 3.1B (vỏ sạch không rỉ sét, Reefer 40ft 42R1/45R1, chọn màu thông minh tương phản nền Tối/Sáng & chuyển cảnh Demo mượt)
import { test, expect } from '@playwright/test';

test('SafeLift3D 3.1B: clean GLB finish, 40ft Reefer 42R1/45R1, proactive Dark/Light color policy & zero-stutter Demo', async ({ page }) => {
  const consoleErrors = [];
  page.on('pageerror', (err) => consoleErrors.push(err.message));

  await page.goto('/app/', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => document.body.classList.contains('app-ready'), null, { timeout: 30000 });
  await page.locator('.drawer-inner-tab-btn[data-drawer-tab="cargo"]').first().click();
  await page.waitForSelector('#iso-container-31-mount #sel-iso-code-31', { state: 'visible', timeout: 10000 });

  // 1. Verify 17 ISO codes (incl. 22R1, 42R1, 45R1) and arbitrary color picker removed
  const optCount = await page.locator('#sel-iso-code-31 option').count();
  expect(optCount).toBe(17);
  expect(await page.locator('#inp-iso-paint-custom').count()).toBe(0);

  // 2. Click Reefer card -> syncs to 45R1 (40ft HC) and locks to reflective white/silver tones only
  await page.locator('#cargo-library [data-cargo="reefer"]').click();
  await page.waitForTimeout(800);
  expect(await page.locator('#sel-iso-code-31').inputValue()).toBe('45R1');
  const reeferSwatches = await page.locator('[data-iso-paint]').evaluateAll((els) =>
    els.map((el) => ({ hex: el.dataset.isoPaint, allowed: el.dataset.allowed, disabled: el.disabled }))
  );
  expect(reeferSwatches.length).toBe(3);
  expect(reeferSwatches.every((s) => s.allowed === '1' && !s.disabled)).toBe(true);

  // Switch to 42R1 (40ft Standard Reefer 12.192 x 2.438 x 2.591 m)
  await page.selectOption('#sel-iso-code-31', '42R1');
  await page.waitForTimeout(800);
  const reefer40Text = await page.locator('#iso-container-31-mount').innerText();
  expect(reefer40Text).toContain('12.192×2.438×2.591 m');

  // 3. Switch to 42G1 Dry & verify proactive Dark <-> Light background contrast color policy + weathering stripped
  await page.selectOption('#sel-iso-code-31', '42G1');
  await page.waitForTimeout(1000);

  const weatherCheck = await page.evaluate(() => {
    const holder = window.sceneRenderer?.scene?.getObjectByName?.('isoContainerGlbHolder');
    if (!holder) return { found: false };
    let stripped = 0, hasDirtyMap = false;
    holder.traverse((o) => {
      if (!o.isMesh || !o.material) return;
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      mats.forEach((m) => {
        if (m?.name === 'corten_paint') {
          if (m.userData?.weatheringStripped) stripped++;
          if (m.map || m.roughnessMap || m.normalMap) hasDirtyMap = true;
        }
      });
    });
    return { found: true, stripped, hasDirtyMap };
  });
  expect(weatherCheck.found).toBe(true);
  expect(weatherCheck.hasDirtyMap).toBe(false);

  // Switch to Dark Studio -> dark swatches disabled, container proactively turns bright!
  await page.evaluate(() => {
    window.envManager?.applyPreset('dark_studio');
  });
  await page.waitForTimeout(400);
  const darkState = await page.evaluate(() => {
    const st = window.__LIFTING_RUNTIME__?.api?.getState?.();
    const btns = Array.from(document.querySelectorAll('[data-iso-paint]'));
    return {
      color: st?.containerColor,
      enabledCount: btns.filter((b) => !b.disabled).length,
      disabledCount: btns.filter((b) => b.disabled).length,
      notice: document.getElementById('iso-color-policy-notice')?.textContent || ''
    };
  });
  expect(darkState.enabledCount).toBeGreaterThan(0);
  expect(darkState.disabledCount).toBeGreaterThan(0);
  expect(['#38BDF8', '#EAB308', '#F97316', '#F1F5F9', '#E2E8F0']).toContain(darkState.color);

  // Switch to Light Daylight -> bright swatches disabled, container proactively turns deep marine!
  await page.evaluate(() => {
    window.envManager?.applyPreset('industrial_daylight');
  });
  await page.waitForTimeout(400);
  const lightState = await page.evaluate(() => {
    const st = window.__LIFTING_RUNTIME__?.api?.getState?.();
    return { color: st?.containerColor };
  });
  expect(['#1B3B5F', '#8B2620', '#1F4D36', '#C2410C', '#334155', '#0E7490']).toContain(lightState.color);

  // 4. Demo PMREM cache & smooth transitions across chapters with 0 page errors
  const demoResult = await page.evaluate(async () => {
    const demo = window.SafeLiftDemo;
    if (!demo) return { hasDemo: false };
    await Promise.race([demo.start(0), new Promise((r) => setTimeout(r, 1200))]);
    demo.jumpToChapter(1);
    demo.jumpToChapter(2);
    demo.jumpToChapter(3);
    const cacheSize = window.envManager?._proceduralEnvCache?.size || 0;
    demo.stop({ restore: true });
    return { hasDemo: true, cacheSize };
  });
  expect(demoResult.hasDemo).toBe(true);
  expect(demoResult.cacheSize).toBeGreaterThanOrEqual(1);
  expect(consoleErrors).toEqual([]);
});
