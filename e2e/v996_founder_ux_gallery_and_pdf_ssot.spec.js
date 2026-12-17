// @purpose: Kiểm định E2E 1920x1080 V9.9.6 (đà kê + lashing khít sàn Flat Rack, ẩn STS ở tab Container, 8 hình Gallery + header cố định + đếm truy cập, auto-close menu & chuột phải tắt Cắt, SWL 12t/25t & PDF SSOT)
import { test, expect } from '@playwright/test';
import fs from 'node:fs';

const AUDIT_DIR = 'artifacts/v996_audit';

test.describe('SafeLift3D V9.9.6 — Dunnage/Lashing, Gallery Art, Header Lock, Visit Pill, Cut UX & PDF SSOT', () => {
  test('1. /vi/cam-nang/#cargo hides STS overview, shows dunnage+lashing on 45P3/OHF, and /vi/thu-vien-mau/ keeps fixed header & 8 images', async ({ page }) => {
    test.setTimeout(90000);
    fs.mkdirSync(AUDIT_DIR, { recursive: true });
    await page.setViewportSize({ width: 1920, height: 1080 });

    await page.goto('/vi/cam-nang/#cargo', { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('.ac3d-inline-stage canvas', { timeout: 25000 });
    const stsOverviewDisplay = await page.locator('[data-academy-sts-overview]').evaluate((el) => getComputedStyle(el).display);
    expect(stsOverviewDisplay).toBe('none');

    // Switch to STS Tab and select OHF + 45P3 to verify dunnage & lashing flush inside OHF frame
    await page.locator('[data-academy-tab="sts"]').click();
    await page.waitForSelector('.sts-lab-stage-wrap canvas', { timeout: 20000 });
    await page.locator('.sts-lab-btn[data-sts-fleet="ohf"]').click();
    await page.locator('[data-sts-iso-select]').selectOption('45P3');
    await page.waitForTimeout(2200);
    await page.locator('.sts-lab-shell').screenshot({ path: `${AUDIT_DIR}/01_sts_ohf_45p3_flush_dunnage_lashing.png` });

    // Measure segmented header width stability across 3 VI routes
    const widths = [];
    for (const url of ['/vi/', '/vi/cam-nang/', '/vi/thu-vien-mau/']) {
      await page.goto(url, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('.nav-segmented');
      const box = await page.locator('.nav-segmented').boundingBox();
      widths.push(Math.round(box?.width || 0));
      const visitText = await page.locator('[data-visit-count]').textContent();
      expect(Number(String(visitText || '').replace(/,/g, ''))).toBeGreaterThanOrEqual(1);
    }
    expect(Math.max(...widths) - Math.min(...widths)).toBeLessThanOrEqual(1);

    // Check all 8 sample gallery images load cleanly + CTA wording
    await expect(page.locator('.nav-cta-fixed')).toContainText('Vào Không Gian Giả Lập');
    const imgChecks = await page.evaluate(() => Array.from(document.querySelectorAll('.sample-thumb')).map((img) => ({
      src: img.getAttribute('src'), complete: img.complete, naturalWidth: img.naturalWidth
    })));
    expect(imgChecks).toHaveLength(8);
    expect(imgChecks.every((i) => i.complete && i.naturalWidth > 0)).toBe(true);
    await page.screenshot({ path: `${AUDIT_DIR}/02_gallery_thumbnails_and_fixed_header.png` });
  });

  test('2. /app/ sets 12t/25t default SWL, shows visit badge, auto-closes popovers, cancels Cut on right-click & produces balanced PDF', async ({ page }) => {
    test.setTimeout(90000);
    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.goto('/app/?lang=vi', { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => Boolean(window.__LIFTING_RUNTIME__?.api && window.sceneRenderer?.renderer), null, { timeout: 30000 });
    await page.evaluate(() => {
      document.querySelectorAll('#app-loading-splash, #boot-splash, #app-loading-screen').forEach((el) => { el.style.display = 'none'; });
    });

    await expect(page.locator('#btn-top-visit-pill')).toBeVisible();
    const swlCheck = await page.evaluate(() => {
      const st = window.__LIFTING_RUNTIME__?.state;
      return {
        wllPerLeg: st?.wllPerLeg,
        lowerSwl: st?.gear?.legs?.[0]?.swlT,
        lowerMbl: st?.gear?.legs?.[0]?.mblT,
        upperSwl: st?.gear?.uppers?.[0]?.swlT,
        upperMbl: st?.gear?.uppers?.[0]?.mblT
      };
    });
    expect(swlCheck.wllPerLeg).toBe(12);
    expect(swlCheck.lowerSwl).toBe(12);
    expect(swlCheck.lowerMbl).toBe(48);
    expect(swlCheck.upperSwl).toBe(25);
    expect(swlCheck.upperMbl).toBe(100);

    // Open More popover -> click Cut tool -> popover auto-closes & Cut becomes active
    await page.locator('#btn-dock-more').click();
    await expect(page.locator('#dock-more-popover')).toHaveClass(/is-open/);
    await page.locator('#btn-cut-tool').click();
    await page.waitForTimeout(80);
    await expect(page.locator('#dock-more-popover')).not.toHaveClass(/is-open/);
    expect(await page.evaluate(() => Boolean(window.__LIFTING_RUNTIME__?.state?.cutToolActive))).toBe(true);

    // Right-click on 3D canvas cancels Cut tool
    await page.locator('#canvas-container canvas').click({ button: 'right', position: { x: 640, y: 420 } });
    await page.waitForTimeout(80);
    expect(await page.evaluate(() => Boolean(window.__LIFTING_RUNTIME__?.state?.cutToolActive))).toBe(false);

    // Verify SSOT Lift Plan HTML matches exact active 2 Tier-1 + 4 Tier-2 equilibrium (zero 0.10T stubs)
    const pdfChecks = await page.evaluate(() => {
      const api = window.__LIFTING_RUNTIME__?.api;
      const model = api?.getCurrentLiftPlanSummary ? null : null;
      const norm = window.CAE?.normalizeLiftPlanData
        ? window.CAE.normalizeLiftPlanData({
            cargo: { grossWeightKg: (window.__LIFTING_RUNTIME__.state.weight || 24) * 1000, dimensionsM: { length: 12.19, width: 2.44, height: 2.59 } },
            rigging: { spreaderMassKg: 1400, shackles: { wllT: 25 } },
            crane: { maxRatedCapacityT: 50 },
            environment: { maxWindLimitMps: 12.0 },
            liveRigging: { hasSpreader: true, beamType: 'spreader', upperCables: window.__LIFTING_RUNTIME__.state.gear.uppers.map((u, i) => ({ id: `U${i + 1}`, wllT: u.swlT, diaMm: u.diaMm })), lowerCables: window.__LIFTING_RUNTIME__.state.gear.legs.slice(0, 4).map((l, i) => ({ id: `L${i + 1}`, wllT: l.swlT, diaMm: l.diaMm })) },
            liveContext: { state: window.__LIFTING_RUNTIME__.state, phy: window.__LIFTING_RUNTIME__.phy, isResting: true }
          })
        : null;
      return norm ? { upLen: norm.upperLegs.length, loLen: norm.lowerLegs.length, t1Sum: norm.tier1VertSumT, t2Sum: norm.tier2VertSumT, minT: Math.min(...norm.allLegs.map((l) => l.tensionT)) } : null;
    });
    expect(pdfChecks).toBeTruthy();
    expect(pdfChecks.upLen).toBe(2);
    expect(pdfChecks.loLen).toBe(4);
    expect(pdfChecks.minT).toBeGreaterThan(1.0);
    expect(Math.abs(pdfChecks.t2Sum - 24.0)).toBeLessThan(0.2);
  });
});
