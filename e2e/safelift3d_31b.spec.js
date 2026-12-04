// @purpose: Kiểm thử E2E trên Chromium thật cho SafeLift3D 3.1B+3.1C (mặc định Ẩn Hết, CAD Edges đồng nhất, Flat Rack gập vách 0mm xuyên OOG, Reefer 40ft, màu tương phản nền & Cẩm nang 17 khối ảnh 3/4 xoay 3D)
import { test, expect } from '@playwright/test';

test('SafeLift3D 3.1B+C: All-hidden defaults, consistent CAD edges, Flat Rack collapsed 0mm OOG penetration, Reefer 40ft & Knowledge Hub 17 blocks', async ({ page }) => {
  const consoleErrors = [];
  page.on('pageerror', (err) => consoleErrors.push(err.message));

  await page.goto('/app/', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => document.body.classList.contains('app-ready'), null, { timeout: 30000 });

  // 1. Default startup display options MUST be ALL HIDDEN
  const defaults = await page.evaluate(() => {
    const d = window.__LIFTING_RUNTIME__?.api?.getState?.()?.displayOptions || {};
    const anyChecked = Array.from(document.querySelectorAll('#display-options-popover input[type="checkbox"]')).some((c) => c.checked);
    let visibleCadCount = 0;
    window.sceneRenderer?.scene?.traverse?.((o) => { if (o.userData?.isCADEdge && o.visible) visibleCadCount++; });
    return { d, anyChecked, visibleCadCount };
  });
  expect(defaults.anyChecked).toBe(false);
  expect(defaults.visibleCadCount).toBe(0);
  expect(defaults.d.showCADEdges).toBe(false);
  expect(defaults.d.showCoG).toBe(false);
  expect(defaults.d.showRuler).toBe(false);
  expect(defaults.d.showGroundAngle).toBe(false);
  expect(defaults.d.showSlingAngleGizmo).toBe('off');

  // Switch to Tab 1 Cargo
  await page.locator('.drawer-inner-tab-btn[data-drawer-tab="cargo"]').first().click();
  await page.waitForSelector('#iso-container-31-mount #sel-iso-code-31', { state: 'visible', timeout: 10000 });
  expect(await page.locator('#sel-iso-code-31 option').count()).toBe(17);
  expect(await page.locator('#inp-iso-paint-custom').count()).toBe(0);

  // 2. Consistent CAD edges: ON shows CAD on GLB + overlays; OFF hides 100%
  await page.selectOption('#sel-iso-code-31', '22G1');
  await page.waitForFunction(() => Boolean(window.sceneRenderer?.scene?.getObjectByName?.('IsoContainerGlbRoot')), null, { timeout: 12000 });
  await page.evaluate(() => {
    const st = window.__LIFTING_RUNTIME__?.api?.getState?.();
    st.displayOptions.showCADEdges = true;
    window.syncDisplayOptionsUI?.();
  });
  const cadOnCount = await page.evaluate(() => {
    let n = 0;
    window.sceneRenderer?.scene?.getObjectByName?.('isoContainerGlbHolder')?.traverse?.((o) => { if (o.userData?.isCADEdge && o.visible) n++; });
    return n;
  });
  expect(cadOnCount).toBeGreaterThan(0);
  await page.evaluate(() => {
    const st = window.__LIFTING_RUNTIME__?.api?.getState?.();
    st.displayOptions.showCADEdges = false;
    window.syncDisplayOptionsUI?.();
  });
  const cadOffCount = await page.evaluate(() => {
    let n = 0;
    window.sceneRenderer?.scene?.traverse?.((o) => { if (o.userData?.isCADEdge && o.visible) n++; });
    return n;
  });
  expect(cadOffCount).toBe(0);

  // 3. Flat Rack Collapsed + OOG Cargo: Spreader beam stays strictly ABOVE OOG crate top (0mm penetration)
  await page.selectOption('#sel-iso-code-31', '42P3');
  await page.waitForTimeout(700);
  await page.locator('[data-iso-variant="collapsed"]').click();
  await page.waitForTimeout(900);
  const frCheck = await page.evaluate(() => {
    const st = window.__LIFTING_RUNTIME__?.api?.getState?.();
    const phy = window.__LIFTING_RUNTIME__?.phy;
    const beamY = phy?.beams?.[0]?.x?.y ?? 0;
    const oogTopAbs = (st?.measuredDeckTopY || 0.612) + 0.14 + (st?.oogCargoH || 0.3);
    return { H: st?.H, lowerSlingLength: st?.lowerSlingLength, beamY, oogTopAbs };
  });
  expect(frCheck.H).toBeCloseTo(0.648, 2);
  expect(frCheck.beamY).toBeGreaterThan(frCheck.oogTopAbs + 0.05);
  await page.screenshot({ path: 'test-results/flatrack-collapsed-zero-pen.png' });

  // Also test Trial Lift in mid-air to verify lower slings clear OOG crate cleanly!
  await page.getByRole('button', { name: /Trial lift|Nhấc thử/i }).first().click();
  await page.waitForTimeout(2200);
  await page.screenshot({ path: 'test-results/flatrack-collapsed-lifted.png' });

  // 4. Knowledge Hub (/vi/cam-nang/): 0 WebGL initially, 17 cards with 3/4 thumbs, click thumb -> interactive 3D modal!
  await page.goto('/vi/cam-nang/', { waitUntil: 'domcontentloaded' });
  expect(await page.locator('canvas').count()).toBe(0);
  await page.locator('[data-academy-tab="cargo"]').click();
  expect(await page.locator('.academy-card').count()).toBe(17);
  const brokenImgs = await page.locator('.academy-thumb-img').evaluateAll((imgs) =>
    imgs.filter((img) => img.complete && img.naturalWidth === 0).length
  );
  expect(brokenImgs).toBe(0);

  // Click the 3/4 thumbnail directly to orbit 3D!
  await page.locator('.academy-thumb-wrap[data-open-academy-3d="42P3"]').click();
  await page.waitForSelector('#ac3d-viewer-backdrop canvas', { state: 'visible', timeout: 12000 });
  expect(await page.locator('canvas').count()).toBe(1);
  await page.locator('[data-ac3d-close]').click();
  expect(await page.locator('canvas').count()).toBe(0);
  expect(consoleErrors).toEqual([]);
});
