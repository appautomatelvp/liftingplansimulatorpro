// @purpose: Kiểm thử E2E trên Chromium thật cho Xưởng Thiết Kế Khối 3D Trực Quan (Visual 3D CAD Studio: Gizmo, 10+ khối, Sketch 2D Extrude, 1 tổng tải trọng 3B, Undo/Redo, Đưa thẳng lên Cẩu 3D)
import { test, expect } from '@playwright/test';

test.describe('SafeLift3D Visual 3D CAD Studio (Paint 3D + SolidCraft E2E)', () => {
  test('opens full-screen CAD Studio from right Cargo panel, adds primitives + 2D Extrude, updates total weight (3B), tests Undo/Redo, and mounts onto 3D Crane', async ({ page }) => {
    test.setTimeout(120000);
    const errors = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await page.goto('/app/', { waitUntil: 'domcontentloaded', timeout: 20000 });
    await page.waitForFunction(() => document.body.classList.contains('app-ready') && Boolean(window.__LIFTING_RUNTIME__?.api?.getState?.()), null, { timeout: 30000 });

    // 1. Ensure right drawer is open -> switch to Cargo tab -> click Visual 3D CAD Studio button (1A)
    await page.evaluate(() => {
      if (!document.body.classList.contains('drawer-open')) document.getElementById('btn-toggle-drawer')?.click();
      document.querySelector('[data-testid="tab-cargo"]')?.click();
      document.getElementById('btn-open-visual-cad-studio')?.click();
    });
    const studio = page.locator('#safelift-cad-studio-backdrop');
    await expect(studio).toBeVisible({ timeout: 15000 });
    await expect(studio.locator('[data-cad-viewport] canvas')).toBeVisible();

    // 2. Verify single total weight input (3B), gizmo modes (2A), Pro Boolean slot (2B), Export formats (4A)
    await studio.locator('[data-cad-total-weight]').fill('36');
    await studio.locator('[data-cad-total-weight]').dispatchEvent('change');
    await expect(studio.locator('[data-gizmo="translate"]')).toHaveClass(/is-active/);
    await studio.locator('[data-gizmo="rotate"]').click({ force: true });
    await expect(studio.locator('[data-gizmo="rotate"]')).toHaveClass(/is-active/);
    await studio.locator('[data-gizmo="scale"]').click({ force: true });
    await expect(studio.locator('[data-gizmo="scale"]')).toHaveClass(/is-active/);
    await expect(studio.locator('[data-cad-act="boolean-pro"]')).toBeVisible();
    await expect(studio.locator('[data-cad-export] option[value="glb"]')).toHaveCount(1);
    await expect(studio.locator('[data-cad-export] option[value="obj"]')).toHaveCount(1);
    await expect(studio.locator('[data-cad-export] option[value="stl"]')).toHaveCount(1);

    // 3. Add a primitive + create a 2D Sketch-to-Extrude 3D solid
    const initialCount = await studio.locator('[data-select-id]').count();
    await studio.locator('[data-add-shape="cylinder"]').click({ force: true });
    await expect(studio.locator('[data-select-id]')).toHaveCount(initialCount + 1);

    await studio.locator('[data-cad-act="sketch-2d"]').click({ force: true });
    const sketchModal = page.locator('.cad-sketch-backdrop');
    await expect(sketchModal).toBeVisible();
    await sketchModal.locator('[data-sk-preset="u_channel"]').click({ force: true });
    await sketchModal.locator('[data-sk="apply"]').click({ force: true });
    await expect(sketchModal).toHaveCount(0);
    await expect(studio.locator('[data-select-id]')).toHaveCount(initialCount + 2);

    // 4. Undo & Redo
    await studio.locator('[data-cad-act="undo"]').click({ force: true });
    await expect(studio.locator('[data-select-id]')).toHaveCount(initialCount + 1);
    await studio.locator('[data-cad-act="redo"]').click({ force: true });
    await expect(studio.locator('[data-select-id]')).toHaveCount(initialCount + 2);

    // 5. Mount straight onto 3D Crane stage (4A)
    await studio.locator('[data-cad-act="apply-3d"]').click({ force: true });
    await expect(studio).toHaveCount(0);

    const mounted = await page.evaluate(() => {
      const s = window.__LIFTING_RUNTIME__?.api?.getState?.();
      return { cargoType: s?.cargoType, weight: s?.weight, lugCount: s?.lugs?.length || 0, blockCount: s?.customCargoDef?.blocks?.length || 0 };
    });
    expect(mounted.cargoType).toBe('custom_composed');
    expect(mounted.weight).toBeCloseTo(36, 1);
    expect(mounted.lugCount).toBe(4);
    expect(mounted.blockCount).toBe(initialCount + 2);
    expect(errors).toEqual([]);
  });
});
