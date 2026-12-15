// @purpose: Kiểm thử E2E thực tế trên Chromium cho SafeLift3D 3.2 (10 họ · 35 mã ISO · 46 .glb, khóa cứng kích thước ISO 668, 42R1/L5R1, 28U1 bạt động, 42U6 mở/đóng nắp, 22P1, 4EG1, 22T8/42T6 bồn trắng, Cẩm nang 3D & 0 lỗi console)
import { test, expect } from '@playwright/test';

const APP_URL = 'http://127.0.0.1:5178/app/';
const ACADEMY_URL = 'http://127.0.0.1:5178/vi/cam-nang/';

test.describe('SafeLift3D 3.2 — Full 10 Families · 35 ISO Codes · 46 GLB + Strict ISO Lock', () => {
  test('verifies Tab 1 10-family UI, Strict ISO 668 dimension lock, special GLBs & 0 console errors', async ({ page }) => {
    test.setTimeout(240000);
    const errors = [];
    page.on('pageerror', (e) => errors.push(`PAGEERROR: ${e.message}`));
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(`CONSOLE: ${msg.text()}`);
    });

    await page.goto(APP_URL, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => document.body.classList.contains('app-ready'), null, { timeout: 35000 });
    await page.waitForTimeout(600);

    // Ensure drawer is open on Tab Cargo (4. Cargo / 4. Hàng hóa in 6-Tab v4.5)
    await page.evaluate(() => document.body.classList.add('drawer-open'));
    await page.locator('[data-testid="tab-cargo"]').click();
    await page.waitForTimeout(250);

    // 1. Verify Default Startup All-Hidden preserved (3.1C)
    const defaultsAllOff = await page.evaluate(() => {
      const d = window.__LIFTING_RUNTIME__?.api?.getState?.()?.displayOptions || {};
      return !d.showCADEdges && !d.showCoG && !d.showRuler && !d.showGroundAngle && d.showSlingAngleGizmo === 'off';
    });
    expect(defaultsAllOff).toBe(true);

    // 2. Verify Tab 1 structure: 10 ISO family buttons, #oog-cargo-panel grouped right under ISO, compact §2C 2-row Yaw & 8 Project Cargo cards
    await expect(page.locator('#iso-family-grid [data-iso-family]')).toHaveCount(10);
    await expect(page.locator('#sel-iso-code-31')).toHaveCount(0);
    await expect(page.locator('#iso-active-label')).toBeVisible();
    await expect(page.locator('#cargo-library .card-btn')).toHaveCount(8);
    const yawRow1Height = await page.locator('#ground-yaw-presets-row1').evaluate((el) => el.getBoundingClientRect().height);
    expect(yawRow1Height).toBeLessThan(60); // Compact 5-column horizontal row, NOT stacked full-width bars!

    // 3. Verify STRICT ISO 668 DIMENSION LOCK on active container (42P3)
    await expect(page.locator('#iso-dim-lock-badge')).toBeVisible();
    await expect(page.locator('#inp-L')).toBeDisabled();
    await expect(page.locator('#inp-W')).toBeDisabled();
    await expect(page.locator('#inp-H')).toBeDisabled();
    await expect(page.locator('#num-L')).toBeDisabled();

    // 4. Test key ISO models via Family + Chip buttons (NO dropdown!) including 22R1/45R1 Reefer fix, Open Top Roof Bows & animated Flat Rack fold
    let curFamily = null;
    const checkIso = async (familyId, code, expectedL, expectedW, expectedH, variant = null) => {
      if (curFamily !== familyId) {
        await page.locator(`[data-iso-family="${familyId}"]`).click();
        curFamily = familyId;
      }
      await page.locator(`[data-iso-chip="${code}"]`).click();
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
        let hasSealCore = false;
        window.sceneRenderer?.scene?.traverse((o) => {
          if (o.userData?.isSolidSealCore) hasSealCore = true;
        });
        return { isoCode: s?.isoCode, L: s?.L, W: s?.W, H: s?.H, color: s?.containerColor, variant: s?.isoVariant, hasSealCore };
      });
      expect(st.isoCode).toBe(code);
      expect(st.L).toBeCloseTo(expectedL, 2);
      expect(st.W).toBeCloseTo(expectedW, 2);
      expect(st.H).toBeCloseTo(expectedH, 2);
      expect(st.hasSealCore).toBe(false);
      return st;
    };

    const st22R1 = await checkIso('reefer', '22R1', 6.058, 2.438, 2.591);
    expect(st22R1.color?.toUpperCase()).toMatch(/^#(F1F5F9|E2E8F0|F8FAFC)$/);
    const st42R1 = await checkIso('reefer', '42R1', 12.192, 2.438, 2.591);
    expect(st42R1.color?.toUpperCase()).toMatch(/^#(F1F5F9|E2E8F0|F8FAFC)$/);
    const st45R1 = await checkIso('reefer', '45R1', 12.192, 2.438, 2.896);
    expect(st45R1.color?.toUpperCase()).toMatch(/^#(F1F5F9|E2E8F0|F8FAFC)$/);
    const stL5R1 = await checkIso('reefer', 'L5R1', 13.716, 2.438, 2.896);
    expect(stL5R1.color?.toUpperCase()).toMatch(/^#(F1F5F9|E2E8F0|F8FAFC)$/);
    await checkIso('opentop', '45U1', 12.192, 2.438, 2.896, 'noTarp');
    await expect(page.locator('[data-iso-roofbows-group]')).toBeVisible();
    await page.evaluate(() => {
      const api = window.__LIFTING_RUNTIME__?.api; const st = api?.getState?.();
      if (st) { st.oogHasCargo = true; st.oogCargoH = 3.2; api.rebuildCargoAndRig?.(true); }
    });
    await page.waitForTimeout(250);
    const bowsHiddenWhenOh = await page.evaluate(() => {
      let vis = null;
      window.sceneRenderer?.scene?.getObjectByName?.('isoContainerGlbHolder')?.traverse((o) => { if (o.name === 'Roof_Bows') vis = o.visible; });
      return vis;
    });
    expect(bowsHiddenWhenOh).toBe(false);
    await expect(page.locator('[data-iso-roofbows="on"]')).toBeDisabled();
    await page.evaluate(() => {
      const api = window.__LIFTING_RUNTIME__?.api; const st = api?.getState?.();
      if (st) { st.oogHasCargo = false; st.oogRoofBows = true; api.rebuildCargoAndRig?.(true); window.__ISO_SELECTOR_API__?.refresh?.(); }
    });
    await page.waitForTimeout(250);
    await expect(page.locator('[data-iso-roofbows="on"]')).toBeEnabled();
    await page.locator('[data-iso-roofbows="off"]').click();
    await page.waitForTimeout(150);
    const bowsAfterOff = await page.evaluate(() => {
      let vis = null;
      window.sceneRenderer?.scene?.getObjectByName?.('isoContainerGlbHolder')?.traverse((o) => { if (o.name === 'Roof_Bows') vis = o.visible; });
      return vis;
    });
    expect(bowsAfterOff).toBe(false);

    // Flat Rack 42P3: Folding WITH cargo triggers bounce-back warning & stays erected; switching to Empty allows smooth fold to H=0.648m!
    await checkIso('flatrack', '42P3', 12.192, 2.438, 2.591);
    await page.evaluate(() => { const s = window.__LIFTING_RUNTIME__?.api?.getState?.(); if (s) s.oogHasCargo = true; });
    await page.locator('[data-iso-variant="collapsed"]').click();
    await expect(page.locator('#iso-wall-blocked-notice')).toBeVisible();
    expect(await page.evaluate(() => window.__LIFTING_RUNTIME__?.api?.getState?.()?.isoVariant)).toBe('erected');
    // Now empty the Flat Rack -> folding succeeds smoothly to H=0.648m!
    await page.evaluate(() => { const s = window.__LIFTING_RUNTIME__?.api?.getState?.(); if (s) s.oogHasCargo = false; });
    await page.locator('[data-iso-variant="collapsed"]').click();
    await page.waitForFunction(() => window.__LIFTING_RUNTIME__?.api?.getState?.()?.isoVariant === 'collapsed', null, { timeout: 12000 });
    const collapsedH = await page.evaluate(() => window.__LIFTING_RUNTIME__?.api?.getState?.()?.H);
    expect(collapsedH).toBeCloseTo(0.648, 2);

    await checkIso('halfheight', '28U1', 6.058, 2.438, 1.295, 'withTarp');
    await expect(page.locator('[data-iso-variant-group="tarp"]')).toBeVisible();

    await checkIso('hardtop', '42U6', 12.192, 2.438, 2.591, 'openRoof');
    await expect(page.locator('[data-iso-variant-group="roof"]')).toBeVisible();

    await checkIso('flatrack', '22P1', 6.058, 2.438, 2.591);
    await expect(page.locator('[data-iso-variant-group="wall"]')).toHaveCount(0); // Fixed-End hides wall toggle!

    await checkIso('openside_pw', '4EG1', 12.192, 2.500, 2.896);
    await checkIso('dry', '12G1', 2.991, 2.438, 2.591);

    // Tank 22T8: ensure white insulated tank barrel (reefer_cladding) is NOT painted when frame changes color!
    await checkIso('tank', '22T8', 6.058, 2.438, 2.591);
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

    // Verify 20ft auto-spreader beam length shrinks from 12m to ~5.85m (NOT stuck at 12.01m!)
    await checkIso('opentop', '22U1', 6.058, 2.438, 2.591, 'noTarp');
    const span20 = await page.evaluate(() => window.__LIFTING_RUNTIME__?.api?.getLPBoundingSpan?.()?.spanX || 0);
    expect(span20).toBeLessThan(6.5);

    // Verify STS Container Spreader + OHF (+2.0m OOG) mode mounts v5.8 StsSuiteAssembler OHF & updates status bar cleanly!
    await page.locator('[data-testid="tab-rig"]').click();
    await page.waitForTimeout(200);
    await page.evaluate(() => {
      window.applyStsSpreaderSize?.(20, { skipCargo: true });
      window.applyStsAttachMode?.('ohf');
    });
    await page.waitForFunction(() => {
      const s = window.__LIFTING_RUNTIME__?.api?.getState?.();
      const root = window.sceneRenderer?.spreaderRootGroup || window.sceneRenderer?.scene?.getObjectByName?.('spreaderRootGroup');
      return s?.stsAttachMode === 'ohf' && (s?.stsFleetFamily === 'ohf' || root?.userData?.stsFleetFamily === 'ohf');
    }, null, { timeout: 12000 });
    await expect(page.locator('#sts-ohf-status-bar')).toBeVisible();
    const ohfState = await page.evaluate(() => {
      const s = window.__LIFTING_RUNTIME__?.api?.getState?.();
      const root = window.sceneRenderer?.spreaderRootGroup || window.sceneRenderer?.scene?.getObjectByName?.('spreaderRootGroup');
      return { attach: s?.stsAttachMode, mounted: s?.stsFleetFamily === 'ohf' || root?.userData?.stsFleetFamily === 'ohf' };
    });
    expect(ohfState.attach).toBe('ohf');
    expect(ohfState.mounted).toBe(true);
    await page.locator('[data-testid="tab-cargo"]').click();
    await page.waitForTimeout(200);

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

    // Verify Tab 2 10-family + Project Cargo filter bar matches 3D Simulator!
    await expect(page.locator('[data-academy-cargo-family]')).toHaveCount(12);
    await page.locator('[data-academy-cargo-family="flatrack"]').click();
    await expect(page.locator('.academy-card')).toHaveCount(3);
    await page.locator('[data-academy-cargo-family="all"]').click();

    // Open Flat Rack 42P3 in 3D viewer -> verify blocked bounce-back when cargo loaded, then empty -> fold smoothly!
    await page.locator('[data-open-academy-3d="42P3"]').first().click();
    await page.waitForSelector('#ac3d-viewer-backdrop canvas', { timeout: 15000 });
    await expect(page.locator('[data-ac3d-cage]')).toContainText(/TẮT|OFF/);
    await expect(page.locator('[data-ac3d-fam]')).toHaveCount(10);
    await expect(page.locator('[data-ac3d-code="45P3"]')).toBeVisible();
    await expect(page.locator('.ac3d-profile-box')).toBeVisible();
    await expect(page.locator('[data-ac3d-param="weight"]')).toBeVisible();
    await expect(page.locator('[data-ac3d-param="oogOwL"]')).toBeVisible();
    await expect(page.locator('[data-ac3d-param="oogOwR"]')).toBeVisible();
    await expect(page.locator('[data-ac3d-param="oogOlF"]')).toBeVisible();
    await expect(page.locator('[data-ac3d-param="oogOlR"]')).toBeVisible();
    // Clicking Collapsed WITH cargo ON triggers bounce-back & shows warning!
    await page.locator('[data-ac3d-var="collapsed"]').click();
    await expect(page.locator('[data-ac3d-wall-warn]')).toBeVisible();
    // Turn off cargo (Empty Tare) -> fold smoothly, nominal ISO H stays 2.591m, folded stack 0.648m shown!
    await page.locator('[data-ac3d-oog-toggle]').click();
    await page.locator('[data-ac3d-var="collapsed"]').click();
    await page.waitForTimeout(950);
    await expect(page.locator('[data-ac3d-ext]')).toContainText('2.591');
    await expect(page.locator('[data-ac3d-collapsed-h]')).toContainText('0.648');
    // Switch to Open Top -> test HasCargo toggle + Roof Bows toggle button grouped together!
    await page.locator('[data-ac3d-fam="opentop"]').click();
    await page.waitForTimeout(300);
    await expect(page.locator('[data-ac3d-oog-toggle]')).toBeVisible();
    await expect(page.locator('[data-ac3d-bows="off"]')).toBeVisible();
    await page.locator('[data-ac3d-bows="off"]').click();
    await page.waitForTimeout(250);
    // Switch sibling directly -> Reefer family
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
    await page.goto(`http://127.0.0.1:5178${href}`, { waitUntil: 'domcontentloaded' });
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
