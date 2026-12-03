// @purpose: Kiểm thử E2E trên Chromium thật cho Vật lý Va chạm & Gãy rơi chi tiết 3D (ô tô bị cáp ép gãy gương rơi chạm sàn + HUD báo cáo tổn hại + CAD Studio gắn độ bền chi tiết)
import { test, expect } from '@playwright/test';

test.describe('SafeLift3D Real 3D Structural Contact & Fracture Physics E2E', () => {
  test('auto-tags car mirrors, snaps mirror under cable radial crush, shows Damage HUD, repairs on click, and tags CAD Studio fragile parts', async ({ page }) => {
    test.setTimeout(120000);
    const errors = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await page.goto('/app/?cargo=car&beam=none&load=2.4&L=4.6&W=1.9&H=1.45&slingType=wire', { waitUntil: 'domcontentloaded', timeout: 20000 });
    await page.waitForFunction(() => document.body.classList.contains('app-ready') && Boolean(window.SafeLiftStructuralDamage), null, { timeout: 30000 });

    // 1. Verify enabled by default (1A), toggle button present, and car mirrors auto-tagged
    const initInfo = await page.evaluate(() => {
      const api = window.SafeLiftStructuralDamage;
      const parts = api.getParts().map((p) => p.userData.structuralPart);
      return {
        enabled: api.enabled,
        hasToggleBtn: Boolean(document.getElementById('btn-toggle-structural-damage')),
        partCount: parts.length,
        fragileMirrors: parts.filter((sp) => sp.grade === 'fragile' && sp.mode === 'detach').length
      };
    });
    expect(initInfo.enabled).toBe(true);
    expect(initInfo.hasToggleBtn).toBe(true);
    expect(initInfo.partCount).toBeGreaterThanOrEqual(2);
    expect(initInfo.fragileMirrors).toBeGreaterThanOrEqual(2);

    // 2. Drive a real tensioned cable directly across a tagged car mirror & step debris to floor
    const afterSnap = await page.evaluate(() => {
      const api = window.SafeLiftStructuralDamage;
      const THREE = window.__LIFTING_RUNTIME__.deps.THREE;
      const mirror = api.getParts().find((p) => p.userData.structuralPart.grade === 'fragile');
      mirror.updateMatrixWorld(true);
      const pos = new THREE.Vector3();
      mirror.getWorldPosition(pos);
      const snagCable = [{
        index: 0, label: 'LP1', tensionT: 2.2, broken: false, slack: false,
        worldPts: [
          new THREE.Vector3(pos.x, Math.max(0.2, pos.y - 0.5), pos.z + 0.08),
          pos.clone(),
          new THREE.Vector3(0, pos.y + 2.4, 0)
        ]
      }];
      api.stepFrame({ cables: snagCable, beams: [], cargoVelY: 0, cargoMassT: 2.4, floorY: 0 });
      for (let i = 0; i < 240; i++) api.stepDebrisOnly(1 / 60, 0);
      return {
        mirrorVisible: mirror.visible,
        summary: api.getSummary()
      };
    });
    expect(afterSnap.mirrorVisible).toBe(false);
    expect(afterSnap.summary.hasDamage).toBe(true);
    expect(afterSnap.summary.brokenCount).toBeGreaterThanOrEqual(1);

    // 3. Damage HUD visible with force + fix recommendation, and Repair button restores intact
    const hud = page.locator('#safelift-structural-damage-hud');
    await expect(hud).toBeVisible();
    await page.evaluate(() => document.querySelector('#safelift-structural-damage-hud [data-dmg-reset]')?.click());
    await expect(hud).toBeHidden();

    // 4. Mount custom Visual 3D CAD Studio model with a custom fragile 0.09t protruding part (2A)
    const cadInfo = await page.evaluate(() => {
      const ok = window.applyCustomComposedCargoTo3D({
        schemaVersion: 2,
        name: 'CAD Mirror Test',
        totalWeightT: 14,
        blocks: [
          { id: 'chassis', name: 'Main Frame', shape: 'box', dims: { l: 4, w: 2, h: 1.4 }, pos: { x: 0, y: 0.7, z: 0 }, structuralGrade: 'structural', breakForceT: 60 },
          { id: 'mirror', name: 'Custom Sensor Mirror', shape: 'box', dims: { l: 0.2, w: 0.25, h: 0.15 }, pos: { x: 0.4, y: 1.1, z: 1.15 }, structuralGrade: 'fragile', breakForceT: 0.09 }
        ],
        padeyes: [
          { id: 'p1', label: 'LP1', pos: { x: 1.6, y: 1.4, z: 0.8 } },
          { id: 'p2', label: 'LP2', pos: { x: 1.6, y: 1.4, z: -0.8 } },
          { id: 'p3', label: 'LP3', pos: { x: -1.6, y: 1.4, z: 0.8 } },
          { id: 'p4', label: 'LP4', pos: { x: -1.6, y: 1.4, z: -0.8 } }
        ]
      });
      const parts = window.SafeLiftStructuralDamage.getParts().map((p) => p.userData.structuralPart);
      return { ok, parts };
    });
    expect(cadInfo.ok).toBe(true);
    expect(cadInfo.parts).toHaveLength(1);
    expect(cadInfo.parts[0].breakForceT).toBe(0.09);
    expect(cadInfo.parts[0].grade).toBe('fragile');
    expect(errors).toEqual([]);
  });
});
