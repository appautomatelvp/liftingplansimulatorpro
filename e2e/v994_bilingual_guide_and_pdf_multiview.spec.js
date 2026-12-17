// @purpose: Kiểm định Playwright E2E 1920x1080 cho V9.9 (Version badge, font Tiếng Việt, User Guide song ngữ, Bộ đếm Zero-PII & PDF 4 góc nhìn 3D/2D)
import { test, expect } from '@playwright/test';
import fs from 'node:fs';

const OUT_DIR = 'artifacts/v994_visual_proof';

async function bootApp(page, url = '/app/?aaa_probe=1&lang=vi') {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => {
    if (m.type() === 'error' && !/safelift-demo-theme\.mp3|Failed to load resource/i.test(m.text())) errors.push(m.text());
  });
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.route('**/*.mp3', (r) => r.abort());
  await page.goto(url, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => Boolean(window.__LIFTING_RUNTIME__?.api && window.sceneRenderer?.renderer), null, { timeout: 30000 });
  await page.waitForTimeout(900);
  await page.evaluate(() => {
    document.querySelectorAll('#app-loading-splash, #boot-splash, #tactical-loading-overlay, #app-loading-screen').forEach((el) => { el.style.display = 'none'; });
    window.envManager?.applyPreset?.('industrial_daylight');
  });
  return errors;
}

test('SafeLift3D V9.9 — Version V9.9, Bilingual Guide/UI, Visit Counter & Multi-View 2D/3D Lift Plan Modal', async ({ page }) => {
  test.setTimeout(120000);
  const errors = await bootApp(page);

  // 1. Check Version badge & Be Vietnam Pro font
  await expect(page.locator('#top-brand-version')).toHaveText('V9.9');
  const hasBeVietnamFont = await page.evaluate(() =>
    Array.from(document.querySelectorAll('link[rel="stylesheet"]')).some((l) => l.href.includes('Be+Vietnam+Pro'))
  );
  expect(hasBeVietnamFont).toBe(true);

  // 2. Open Bilingual User Guide modal via Docs menu
  await page.locator('#btn-menu-docs').click();
  await page.locator('#btn-open-user-guide').click();
  await expect(page.locator('[data-testid="user-guide-modal"]')).toBeVisible();
  await expect(page.locator('[data-testid="user-guide-modal"]')).toContainText('SAFELIFT3D V9.9');
  await expect(page.locator('[data-testid="user-guide-modal"]')).toContainText('Hướng Dẫn Sử Dụng');
  await page.screenshot({ path: `${OUT_DIR}/01_user_guide_vi.png` });

  // Toggle Guide to EN right inside modal and check EN terminology
  await page.locator('[data-ug-lang]').click();
  await page.waitForTimeout(250);
  await expect(page.locator('[data-testid="user-guide-modal"]')).toContainText('Interactive User Guide');
  await page.locator('[data-ug-close]').click();

  // Check Lab & Faults popover in EN has zero leftover Vietnamese labels
  await page.locator('#btn-top-lab-menu').click();
  await expect(page.locator('#sl-lab-popover')).toContainText('Physics Lab & Fault Scenarios');
  await expect(page.locator('#sl-lab-popover')).not.toContainText('Thử Nghiệm & Sự Cố');
  await page.keyboard.press('Escape');

  // Switch back to VI (V9.9.6 auto-closes system dropdown after action) and reopen to click Visit Counter
  await page.locator('#btn-menu-system').click();
  await page.locator('#btn-lang').click();
  await page.waitForTimeout(150);
  await expect(page.locator('#dropdown-panel-system')).toBeHidden();
  await page.locator('#btn-menu-system').click();
  await page.locator('#btn-open-visit-counter').click();
  await expect(page.locator('[data-testid="visit-counter-modal"]')).toBeVisible();
  await expect(page.locator('[data-testid="visit-counter-modal"]')).toContainText('Zero-PII');
  await page.screenshot({ path: `${OUT_DIR}/02_visit_counter_vi.png` });
  await page.locator('[data-vc-close]').click();

  // 3. Configure 42P3 Flat Rack OOG + Chain Slings + Spreader & open Lift Plan Modal (with 4 live 3D/2D views)
  await page.evaluate(async () => {
    const rt = window.__LIFTING_RUNTIME__, st = rt.api.getState();
    st.cargoType = 'iso_flatrack_40';
    st.isoCode = '42P3';
    st.beamType = 'spreader';
    st.slingType = 'chain';
    st.oogEnabled = true;
    st.oogL = 11.4;
    st.oogW = 2.95;
    st.oogH = 3.05;
    st.oogTarp = true;
    await rt.api.rebuildCargoAndRig();
  });
  await page.waitForTimeout(600);

  await page.locator('#btn-menu-docs').click();
  await page.locator('#btn-open-liftplan').click();
  await expect(page.locator('#liftplan-modal')).toBeVisible();
  await page.waitForTimeout(400);

  const reportHtml = await page.locator('#liftplan-report-container').innerHTML();
  expect(reportHtml).toContain('SafeLift3D V9.9');
  expect(reportHtml).toContain('42P3');
  expect(reportHtml).toContain('4:1');
  const imgCount = await page.locator('#liftplan-report-container img[src^="data:image/jpeg"]').count();
  expect(imgCount).toBe(4);
  await page.screenshot({ path: `${OUT_DIR}/03_liftplan_multiview_modal.png` });

  // Verify Compliance HUD bilingual EN toggle
  await page.locator('#btn-close-liftplan-modal').click();
  await page.locator('#btn-menu-docs').click();
  await page.locator('#btn-open-compliance').click();
  await expect(page.locator('#compliance-hud-panel')).toBeVisible();
  await page.screenshot({ path: `${OUT_DIR}/04_compliance_hud.png` });

  expect(errors, `Console/page errors detected: ${errors.join('; ')}`).toEqual([]);
});
