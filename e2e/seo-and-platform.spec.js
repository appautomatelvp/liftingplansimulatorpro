// @purpose: Kiểm thử E2E trên Chromium thật cho SEO song ngữ (/ & /vi/), 4 công cụ tính miễn phí, Thư viện mẫu (/gallery/) và Nền tảng 3D Cargo Composer (/app/)
import { test, expect } from '@playwright/test';

test.describe('SafeLift3D Platform 2.0 — SEO & 3D Authoring E2E', () => {
  test('serves bilingual static SEO landing pages (/ and /vi/) with canonical, hreflang, JSON-LD, and /app/ CTA', async ({ page }) => {
    await page.goto('/', { waitUntil: 'domcontentloaded', timeout: 15000 });
    await expect(page.locator('h1')).toContainText(/3D Rigging Simulator & Lifting Plan/i);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://safelift3d.com/');
    await expect(page.locator('link[hreflang="vi"]')).toHaveAttribute('href', 'https://safelift3d.com/vi/');
    const ldCount = await page.locator('script[type="application/ld+json"]').count();
    expect(ldCount).toBeGreaterThanOrEqual(1);
    const ldRaw = await page.locator('script[type="application/ld+json"]').first().textContent();
    expect(ldRaw).toContain('SoftwareApplication');
    expect(ldRaw).toContain('FAQPage');
    await expect(page.locator('a[href="/app/"]').first()).toBeVisible();

    await page.goto('/vi/', { waitUntil: 'domcontentloaded', timeout: 15000 });
    await expect(page.locator('h1')).toContainText(/Mô Phỏng Nâng Hạ 3D.*Lập Phương Án/i);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://safelift3d.com/vi/');
    await expect(page.locator('a[href="/app/"]').first()).toBeVisible();
  });

  test('runs live engineering calculations on EN & VI free calculators and builds /app/ launch link', async ({ page }) => {
    await page.goto('/tools/sling-tension-calculator/', { waitUntil: 'domcontentloaded', timeout: 15000 });
    await expect(page.locator('[data-tool-output]')).toContainText(/SAFE|CAUTION|OVER LIMIT/);
    await page.locator('[name="loadT"]').fill('24');
    await page.locator('[name="angleDeg"]').fill('60');
    await expect(page.locator('[data-launch-3d]')).toHaveAttribute('href', /\/app\/\?fromTool=sling/);

    await page.goto('/vi/cong-cu/tinh-luc-cang-cap/', { waitUntil: 'domcontentloaded', timeout: 15000 });
    await expect(page.locator('[data-tool-output]')).toContainText(/AN TOÀN|CẢNH BÁO|VƯỢT GIỚI HẠN/);
    await expect(page.locator('[data-launch-3d]')).toHaveAttribute('href', /\/app\/\?fromTool=sling/);
  });

  test('renders 8 public 3D sample templates on /gallery/ and /vi/thu-vien-mau/ and launches all 8 exact 3D samples', async ({ page }) => {
    const errors = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await page.goto('/gallery/', { waitUntil: 'domcontentloaded', timeout: 15000 });
    await expect(page.locator('article.card')).toHaveCount(8);

    await page.goto('/vi/thu-vien-mau/', { waitUntil: 'domcontentloaded', timeout: 15000 });
    await expect(page.locator('article.card')).toHaveCount(8);

    const sampleUrls = await page.locator('article.card a[href^="/app/?sample="]').evaluateAll((els) => els.map((a) => a.getAttribute('href')));
    expect(sampleUrls).toHaveLength(8);

    for (const url of sampleUrls) {
      const qs = new URLSearchParams(url.split('?')[1] || '');
      await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 20000 });
      await page.waitForFunction(() => Boolean(window.__LIFTING_RUNTIME__?.api?.getState?.()), null, { timeout: 25000 });
      const actual = await page.evaluate(() => {
        const s = window.__LIFTING_RUNTIME__?.api?.getState?.();
        const activeCargo = document.querySelector('#cargo-library .card-btn.active')?.dataset?.cargo
          || (s?.isoCode ? s.cargoType : null);
        const activeBeam = document.querySelector('#beam-store .card-btn.active')?.dataset?.beam || null;
        const activeCrane = document.querySelector('#crane-store .card-btn.active')?.dataset?.crane || null;
        const activeSling = document.querySelector('#sling-store .card-btn.active')?.dataset?.sling || null;
        return {
          cargoType: s?.cargoType, beamType: s?.beamType, craneType: s?.craneType,
          slingType: s?.slingType, weight: s?.weight, cogX: s?.cogX,
          activeCargo, activeBeam, activeCrane, activeSling
        };
      });
      if (qs.get('cargo')) {
        expect(actual.cargoType).toBe(qs.get('cargo'));
        expect(actual.activeCargo).toBe(qs.get('cargo'));
      }
      if (qs.get('beam')) {
        expect(actual.beamType).toBe(qs.get('beam'));
        expect(actual.activeBeam).toBe(qs.get('beam'));
      }
      if (qs.get('crane')) {
        expect(actual.craneType).toBe(qs.get('crane'));
        expect(actual.activeCrane).toBe(qs.get('crane'));
      }
      if (qs.get('slingType')) {
        expect(actual.slingType).toBe(qs.get('slingType'));
        expect(actual.activeSling).toBe(qs.get('slingType'));
      }
      if (qs.get('load')) expect(actual.weight).toBeCloseTo(Number(qs.get('load')), 1);
      if (qs.get('cogX')) expect(actual.cogX).toBeCloseTo(Number(qs.get('cogX')), 2);
    }
    expect(errors).toEqual([]);
  });

  test('boots /app/ cleanly and mounts a custom composed 3D cargo onto the XPBD simulation stage', async ({ page }) => {
    const errors = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await page.goto('/app/?fromTool=sling&load=18&angle=60', { waitUntil: 'domcontentloaded', timeout: 20000 });
    await page.locator('#btn-menu-system').waitFor({ state: 'visible', timeout: 20000 });

    const mounted = await page.evaluate(() => {
      const def = {
        name: 'E2E Skid Tank',
        blocks: [
          { id: 'b1', shape: 'skid', dims: { l: 4.4, w: 2.2, h: 0.35 }, pos: { x: 0, y: 0.175, z: 0 }, rotDeg: { x: 0, y: 0, z: 0 }, massT: 3.5, material: 'painted_steel', color: '#334155' },
          { id: 'b2', shape: 'cylinder', dims: { l: 3.4, w: 1.5, h: 1.5 }, pos: { x: 0, y: 1.1, z: 0 }, rotDeg: { x: 0, y: 0, z: 0 }, massT: 11.5, material: 'stainless', color: '#94a3b8' }
        ],
        padeyes: [
          { id: 'p1', label: 'L1', pos: { x: 1.8, y: 0.35, z: 0.9 } },
          { id: 'p2', label: 'L2', pos: { x: 1.8, y: 0.35, z: -0.9 } },
          { id: 'p3', label: 'L3', pos: { x: -1.8, y: 0.35, z: 0.9 } },
          { id: 'p4', label: 'L4', pos: { x: -1.8, y: 0.35, z: -0.9 } }
        ]
      };
      const ok = typeof window.applyCustomComposedCargoTo3D === 'function' && window.applyCustomComposedCargoTo3D(def);
      const st = window.__LIFTING_RUNTIME__?.api?.getState?.();
      return { ok, cargoType: st?.cargoType, weight: st?.weight, lugCount: st?.lugs?.length || 0 };
    });

    expect(mounted.ok).toBe(true);
    expect(mounted.cargoType).toBe('custom_composed');
    expect(mounted.weight).toBeCloseTo(15, 1);
    expect(mounted.lugCount).toBe(4);
    expect(errors).toEqual([]);
  });
});
