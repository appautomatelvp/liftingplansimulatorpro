// @purpose: Kiểm thử E2E trên Chromium thật cho SEO song ngữ (/ & /vi/), 4 công cụ tính miễn phí, Thư viện mẫu (/gallery/) và Nền tảng 3D Cargo Composer (/app/)
import { test, expect } from '@playwright/test';

test.describe('SafeLift3D Platform 2.0 — SEO & 3D Authoring E2E', () => {
  test('serves bilingual static SEO landing pages (/ and /vi/) with canonical, hreflang, JSON-LD, and /app/ CTA', async ({ page }) => {
    await page.goto('/', { waitUntil: 'domcontentloaded', timeout: 15000 });
    await expect(page.locator('h1')).toContainText(/3D Lifting Plan/i);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://safelift3d.com/');
    await expect(page.locator('link[hreflang="vi"]')).toHaveAttribute('href', 'https://safelift3d.com/vi/');
    await expect(page.locator('script[type="application/ld+json"]')).toHaveCount(2);
    await expect(page.locator('a[href="/app/"]').first()).toBeVisible();

    await page.goto('/vi/', { waitUntil: 'domcontentloaded', timeout: 15000 });
    await expect(page.locator('h1')).toContainText(/Lập Phương Án Nâng Hạ 3D/i);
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

  test('renders 8 public 3D sample templates on /gallery/ and /vi/thu-vien-mau/ and launches exact 3D sample on click', async ({ page }) => {
    const errors = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await page.goto('/gallery/', { waitUntil: 'domcontentloaded', timeout: 15000 });
    await expect(page.locator('article.card')).toHaveCount(8);

    await page.goto('/vi/thu-vien-mau/', { waitUntil: 'domcontentloaded', timeout: 15000 });
    await expect(page.locator('article.card')).toHaveCount(8);

    // Click "Mở chạy thử 3D →" on the 65t Transformer card and verify 3D state matches exactly!
    await page.locator('a[href*="sample=oog-transformer-lift"]').click();
    await page.waitForFunction(() => Boolean(window.__LIFTING_RUNTIME__?.api?.getState?.()), null, { timeout: 25000 });
    const simState = await page.evaluate(() => {
      const s = window.__LIFTING_RUNTIME__?.api?.getState?.();
      return { cargoType: s?.cargoType, beamType: s?.beamType, weight: s?.weight, slingType: s?.slingType, cogX: s?.cogX, oogHasCargo: s?.oogHasCargo };
    });
    expect(simState).toMatchObject({ cargoType: 'transformer', beamType: 'frame', weight: 65, slingType: 'wire', oogHasCargo: false });
    expect(simState.cogX).toBeCloseTo(0.35, 2);

    // Also verify STS Port Gantry sample loads Gantry + ISO40 + Container Spreader cleanly
    await page.goto('/app/?sample=sts-container-direct&cargo=iso40&beam=container_spreader&crane=gantry&load=30&L=12.19&W=2.44&H=2.59', { waitUntil: 'domcontentloaded', timeout: 20000 });
    await page.waitForFunction(() => Boolean(window.__LIFTING_RUNTIME__?.api?.getState?.()), null, { timeout: 25000 });
    const stsState = await page.evaluate(() => {
      const s = window.__LIFTING_RUNTIME__?.api?.getState?.();
      return { cargoType: s?.cargoType, beamType: s?.beamType, craneType: s?.craneType, weight: s?.weight };
    });
    expect(stsState).toMatchObject({ cargoType: 'iso40', beamType: 'container_spreader', craneType: 'gantry', weight: 30 });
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
