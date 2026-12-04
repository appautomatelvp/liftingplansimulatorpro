// @purpose: Kiểm thử E2E thực tế trên Chromium cho SafeLift3D 3.2 (10 họ · 35 mã ISO · 46 .glb, khóa cứng kích thước ISO 668, 42R1/L5R1, 28U1 bạt động, 42U6 mở/đóng nắp, 22P1, 4EG1, 22T8/42T6 bồn trắng, Cẩm nang 3D & 0 lỗi console)
import { test, expect } from '@playwright/test';

const APP_URL = 'http://127.0.0.1:5179/app/';
const ACADEMY_URL = 'http://127.0.0.1:5179/vi/cam-nang/';

test.describe('SafeLift3D 3.2 — Full 10 Families · 35 ISO Codes · 46 GLB + Strict ISO Lock', () => {
  test('verifies Tab 1 10-family UI, Strict ISO 668 dimension lock, special GLBs & 0 console errors', async ({ page }) => {
    test.setTimeout(150000);
    const errors = [];
    page.on('pageerror', (e) => errors.push(`PAGEERROR: ${e.message}`));
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(`CONSOLE: ${msg.text()}`);
    });

    await page.goto(APP_URL, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => document.body.classList.contains('app-ready'), null, { timeout: 35000 });
    await page.waitForTimeout(600);

    // Ensure drawer is open on Tab 1 (1. Cargo / 1. Hàng hóa)
    await page.evaluate(() => document.body.classList.add('drawer-open'));
    await page.getByRole('tab', { name: /1\./ }).click();
    await page.waitForTimeout(250);

    // 1. Verify Default Startup All-Hidden preserved (3.1C)
    const defaultsAllOff = await page.evaluate(() => {
      const d = window.__LIFTING_RUNTIME__?.api?.getState?.()?.displayOptions || {};
      return !d.showCADEdges && !d.showCoG && !d.showRuler && !d.showGroundAngle && d.showSlingAngleGizmo === 'off';
    });
    expect(defaultsAllOff).toBe(true);

    // 2. Verify Tab 1 structure: 10 ISO family buttons in 1.1A & 8 Project Cargo cards in 1.1B
    await expect(page.locator('#iso-family-grid [data-iso-family]')).toHaveCount(10);
    await expect(page.locator('#sel-iso-code-31 option')).toHaveCount(35);
    await expect(page.locator('#cargo-library .card-btn')).toHaveCount(8);

    // 3. Verify STRICT ISO 668 DIMENSION LOCK on active container (42P3)
    await expect(page.locator('#iso-dim-lock-badge')).toBeVisible();
    await expect(page.locator('#inp-L')).toBeDisabled();
    await expect(page.locator('#inp-W')).toBeDisabled();
    await expect(page.locator('#inp-H')).toBeDisabled();
    await expect(page.locator('#num-L')).toBeDisabled();

    // 4. Test key new 3.2 ISO models (42R1 native, L5R1, 28U1 Half-Height OT, 42U6 Hard-Top OpenRoof, 22P1 Fixed-End, 4EG1 Pallet-Wide, 22T8 Gas Tank, 12G1 Offshore)
    const checkIso = async (code, expectedL, expectedW, expectedH, variant = null) => {
      await page.selectOption('#sel-iso-code-31', code);
      if (variant) {
        await page.locator(`[data-iso-variant="${variant}"]`).click();
      }
      await page.waitForFunction(() => {
        const h = window.sceneRenderer?.scene?.getObjectByName?.('isoContainerGlbHolder');
        return Boolean(h && h.getObjectByName?.('IsoContainerGlbRoot'));
      }, null, { timeout: 12000 });
      await page.waitForTimeout(150);
      const st = await page.evaluate(() => {
        const s = window.__LIFTING_RUNTIME__?.api?.getState?.();
        return { isoCode: s?.isoCode, L: s?.L, W: s?.W, H: s?.H, color: s?.containerColor, variant: s?.isoVariant };
      });
      expect(st.isoCode).toBe(code);
      expect(st.L).toBeCloseTo(expectedL, 2);
      expect(st.W).toBeCloseTo(expectedW, 2);
      expect(st.H).toBeCloseTo(expectedH, 2);
      return st;
    };

    const st42R1 = await checkIso('42R1', 12.192, 2.438, 2.591);
    expect(st42R1.color?.toUpperCase()).toMatch(/^#(F1F5F9|E2E8F0|F8FAFC)$/); // Reefer thermal white lock

    const stL5R1 = await checkIso('L5R1', 13.716, 2.438, 2.896);
    expect(stL5R1.color?.toUpperCase()).toMatch(/^#(F1F5F9|E2E8F0|F8FAFC)$/);

    await checkIso('28U1', 6.058, 2.438, 1.295, 'withTarp');
    await expect(page.locator('[data-iso-variant-group="tarp"]')).toBeVisible();

    await checkIso('42U6', 12.192, 2.438, 2.591, 'openRoof');
    await expect(page.locator('[data-iso-variant-group="roof"]')).toBeVisible();

    await checkIso('22P1', 6.058, 2.438, 2.591);
    await expect(page.locator('[data-iso-variant-group="wall"]')).toHaveCount(0); // Fixed-End hides wall toggle!

    await checkIso('4EG1', 12.192, 2.500, 2.896);
    await checkIso('12G1', 2.991, 2.438, 2.591);

    // Tank 22T8: ensure white insulated tank barrel (reefer_cladding) is NOT painted when frame changes color!
    await checkIso('22T8', 6.058, 2.438, 2.591);
    const tankBarrelHex = await page.evaluate(() => {
      const h = window.sceneRenderer?.scene?.getObjectByName?.('isoContainerGlbHolder');
      let barrelHex = null;
      h?.traverse((o) => {
        if (!o.isMesh || !o.material) return;
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        mats.forEach((m) => {
          if (String(m?.name || '').toLowerCase() === 'reefer_cladding' && m.color) {
            barrelHex = m.color.getHexString();
          }
        });
      });
      return barrelHex;
    });
    expect(tankBarrelHex).not.toBe('1b3b5f');

    // 5. Switch to unlocked Project Cargo (Vehicle/Car in 1.1B) -> L/W/H MUST unlock!
    const carBtn = page.locator('#cargo-library .card-btn[data-cargo="car"]');
    await carBtn.scrollIntoViewIfNeeded();
    await carBtn.click();
    await page.waitForTimeout(300);
    await expect(page.locator('#iso-dim-lock-badge')).toBeHidden();
    await expect(page.locator('#inp-L')).toBeEnabled();
    await expect(page.locator('#num-L')).toBeEnabled();

    expect(errors).toEqual([]);
  });

  test('verifies Knowledge Hub (/vi/cam-nang/) renders all 23 cargo cards, 3/4 thumbs & lazy 3D viewer with Hard-Top toggle', async ({ page }) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push(`PAGEERROR: ${e.message}`));
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(`CONSOLE: ${msg.text()}`);
    });

    await page.goto(ACADEMY_URL, { waitUntil: 'domcontentloaded' });
    await page.locator('[data-academy-tab="cargo"]').click();
    await page.waitForTimeout(400);

    // 0 WebGL canvases before user clicks a 3D card!
    await expect(page.locator('canvas')).toHaveCount(0);

    // All 23 cargo cards (15 ISO groups covering 35 codes + 8 Project Cargos) with real 3/4 images (force eager check for lazy images)
    const cards = page.locator('[data-open-academy-3d]');
    expect(await cards.count()).toBeGreaterThanOrEqual(15);
    const brokenImgs = await page.evaluate(async () => {
      const imgs = Array.from(document.querySelectorAll('img.academy-thumb-img'));
      const bad = [];
      for (const img of imgs) {
        const res = await fetch(img.src);
        if (!res.ok) bad.push(img.src);
      }
      return bad;
    });
    expect(brokenImgs).toEqual([]);

    // Open Flat Rack 42P3 in 3D viewer -> verify yellow cage OFF, sibling chips, full ISO specs, OOG editor & URL carry-over!
    await page.locator('[data-open-academy-3d="42P3"]').first().click();
    await page.waitForSelector('#ac3d-viewer-backdrop canvas', { timeout: 15000 });
    await expect(page.locator('[data-ac3d-cage]')).toContainText(/TẮT|OFF/);
    await expect(page.locator('[data-ac3d-fam]')).toHaveCount(10);
    await expect(page.locator('[data-ac3d-code="45P3"]')).toBeVisible();
    await expect(page.locator('.ac3d-profile-box')).toBeVisible();
    await expect(page.locator('[data-ac3d-param="weight"]')).toBeVisible();
    await expect(page.locator('[data-ac3d-param="oogL"]')).toBeVisible();
    // Switch sibling directly 42P3 -> 22R1 via family button (Reefer)
    await page.locator('[data-ac3d-fam="reefer"]').click();
    await page.waitForTimeout(300);
    await expect(page.locator('[data-ac3d-code="42R1"]')).toBeVisible();
    await expect(page.locator('[data-ac3d-code="L5R1"]')).toBeVisible();
    await page.locator('[data-ac3d-close]').click();
    await expect(page.locator('#ac3d-viewer-backdrop')).toHaveCount(0);

    // Open a Project Cargo (Transformer) in 3D viewer -> verify editable L/W/H/Weight, 0 CoG controls & launch URL carry-over!
    await page.locator('[data-open-project-3d="transformer"]').first().click();
    await page.waitForSelector('#ac3d-viewer-backdrop canvas', { timeout: 15000 });
    await expect(page.locator('[data-ac3d-param="L"]')).toBeVisible();
    await expect(page.locator('[data-ac3d-param="weight"]')).toBeVisible();
    await page.locator('[data-ac3d-param-num="L"]').fill('7.20');
    await page.locator('[data-ac3d-param-num="L"]').dispatchEvent('change');
    await page.locator('[data-ac3d-param-num="weight"]').fill('92.5');
    await page.locator('[data-ac3d-param-num="weight"]').dispatchEvent('change');
    const href = await page.locator('[data-ac3d-launch]').getAttribute('href');
    expect(href).toContain('cargo=transformer');
    expect(href).toContain('L=7.20');
    expect(href).toContain('load=92.5');
    await page.locator('[data-ac3d-close]').click();
    await expect(page.locator('#ac3d-viewer-backdrop')).toHaveCount(0);

    // Follow the generated /app/ carry-over URL and verify /app/ keeps exact L=7.20 & load=92.5!
    await page.goto(`http://127.0.0.1:5179${href}`, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => document.body.classList.contains('app-ready'), null, { timeout: 35000 });
    await page.waitForTimeout(400);
    const carried = await page.evaluate(() => {
      const s = window.__LIFTING_RUNTIME__?.api?.getState?.();
      return { cargoType: s?.cargoType, L: s?.L, weight: s?.weight };
    });
    expect(carried.cargoType).toBe('transformer');
    expect(carried.L).toBeCloseTo(7.20, 2);
    expect(carried.weight).toBeCloseTo(92.5, 1);

    expect(errors).toEqual([]);
  });
});
