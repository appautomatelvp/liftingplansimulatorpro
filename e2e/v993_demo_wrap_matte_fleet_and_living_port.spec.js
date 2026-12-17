// @purpose: Kiểm định Playwright E2E 1920x1080 cho v9.9.3 (cáp tầng trên Demo 42P3+OOG không xuyên hàng, chắn bùn cao su đen lì & thép khung lì, vành đai côn 30m + điều phối viên + hải âu)
import { test, expect } from '@playwright/test';
import fs from 'fs';

const OUT_DIR = 'artifacts/v993_visual_proof';

async function bootApp(page) {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => {
    if (m.type() === 'error' && !/safelift-demo-theme\.mp3|Failed to load resource/i.test(m.text())) errors.push(m.text());
  });
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.route('**/*.mp3', (r) => r.abort());
  await page.route('**/src/sim/library/modules/MainAnimationLoop.js*', async (route) => {
    const resp = await route.fetch();
    const body = (await resp.text()).replace(
      'export function runAnimateFrame(deps) {',
      'export function runAnimateFrame(deps) { if (typeof window !== "undefined") window.__V95_ANIMATE_DEPS__ = deps;'
    );
    await route.fulfill({ response: resp, body });
  });
  await page.goto('/app/?aaa_probe=1&lang=vi', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => Boolean(window.__LIFTING_RUNTIME__?.api && window.__V95_ANIMATE_DEPS__?.stepPhysicsEngine && window.sceneRenderer?.renderer), null, { timeout: 30000 });
  await page.waitForTimeout(900);
  await page.evaluate(() => {
    document.querySelectorAll('#app-loading-splash, #boot-splash, #tactical-loading-overlay').forEach((el) => { el.style.display = 'none'; });
    window.envManager?.applyPreset?.('industrial_daylight');
    window.envManager?.applyVietnamHorizonAtmosphere?.(null, new Date('2026-06-15T12:00:00+07:00'));
  });
  return errors;
}

test('SafeLift3D v9.9.3 — Zero Demo Cable Penetration, Matte Fenders/Steel & 30m Safety Zone @ 1920x1080', async ({ page }) => {
  test.setTimeout(150000);
  const errors = await bootApp(page);

  // 01: Load 42P3 + OOG + Modular Spreader + Web Sling + 2 Trucks & test lowered Demo cable state over OOG crate
  await page.evaluate(async () => {
    const rt = window.__LIFTING_RUNTIME__, st = rt.api.getState();
    st.transportMode = 'trailer_to_trailer';
    st.transportTrailerAId = 'SKELETON_40FT_STRAIGHT';
    st.transportTractorAId = '02_EU_CABOVER_4X2_LOWDECK_MEGA';
    st.transportTrailerBId = 'SKELETON_40FT_STRAIGHT';
    st.transportTractorBId = '04_VN_ASIA_CABOVER_6X4_HEAVY';
    st.beamType = 'spreader'; st.slingType = 'web'; st.oogHasCargo = true;
    st.upperSlingLength = 4.2; st.lowerSlingLength = 2.0;
    window.__ISO_SELECTOR_API__?.applyIsoSelection?.('42P3');
    rt.api.rebuildCargoAndRig?.(true);
    await new Promise((r) => setTimeout(r, 350));
    rt.transportPanel?.syncAll?.({ resetCargoPose: true });
  });
  await page.waitForFunction(() => {
    const f = window.sceneRenderer?.scene?.getObjectByName?.('SafeLiftTransportFleetGroup');
    return Boolean(f?.userData?.transportLoaded && f?.getObjectByName?.('TransportTrailerBody_B')?.children?.length);
  }, null, { timeout: 25000 });

  const demoStats = await page.evaluate(async () => {
    const deps = window.__V95_ANIMATE_DEPS__, rt = window.__LIFTING_RUNTIME__, st = rt.api.getState(), phy = rt.api.getPhy();
    st.demoActive = true; st.poseLock = true;
    window.resetToInitialPreLiftState?.();
    if (phy.hookTarget) { phy.hookTarget.z = 1.25; phy.hookTarget.y = 6.35; }
    if (phy.hookPos) { phy.hookPos.z = 1.25; phy.hookPos.y = 6.35; }
    for (let i = 0; i < 40; i++) {
      deps.stepPhysicsEngine(1 / 60);
      deps.updateSceneAndTelemetry?.();
      deps.RIG?.syncRiggingChainCoherence?.({
        THREE: deps.THREE, state: st, phy,
        cargoRootGroup: deps.cargoRootGroup, spreaderRootGroup: deps.spreaderRootGroup,
        hookAssemblyGroup: deps.hookAssemblyGroup, padEyeMeshes: deps.padEyeMeshes,
        hwMeshes: deps.hwMeshes, jointLinks: deps.jointLinks,
        sling3DPool: deps.sling3DPool, attachWorld: deps.attachWorld
      });
    }
    window._portLivingEnvironmentRig?.update?.(2.8, { windMps: 6.5 });
    deps.camera.position.set(11.5, 8.2, 16.5);
    deps.controls.target.set(0.0, 2.8, 0.5);
    deps.controls.update();
    deps.sceneRenderer.render(1 / 60, { state: st, phy });

    const { collectActiveSolidObstaclesSI } = await import('/src/core/ConvexEdgeCableDeflectionSolver.js');
    const obs = collectActiveSolidObstaclesSI({ state: st, phy });
    const oog = obs.find((o) => o.id === 'cargo_oog');
    let maxUpperInsidePts = 0;
    for (const sl of phy.slings3D || []) {
      if (!sl?.group?.visible || sl.drawMeta?.role !== 'upper' || !Array.isArray(sl.pathPoints)) continue;
      for (let k = 1; k < sl.pathPoints.length - 1; k++) {
        const p = sl.pathPoints[k];
        if (oog && Math.abs(p.x - oog.center.x) < oog.halfExtents.x - 0.015 && Math.abs(p.y - oog.center.y) < oog.halfExtents.y - 0.015 && Math.abs(p.z - oog.center.z) < oog.halfExtents.z - 0.015) {
          maxUpperInsidePts++;
        }
      }
    }
    return { maxUpperInsidePts, hasOog: Boolean(oog), beamY: phy.beams?.[0]?.x?.y || 0, oogTop: oog ? oog.center.y + oog.halfExtents.y : 0 };
  });
  expect(demoStats.hasOog).toBe(true);
  expect(demoStats.maxUpperInsidePts).toBe(0);
  await page.waitForTimeout(200);
  await page.screenshot({ path: `${OUT_DIR}/01_demo_42p3_oog_web_sling_zero_penetration.png` });

  // 02: Close-up Fleet Matte Black Rubber Fenders & Matte/Satin Steel Calibration (Trailer A + Tractor A rear fender)
  const fleetMats = await page.evaluate(() => {
    const deps = window.__V95_ANIMATE_DEPS__, rt = window.__LIFTING_RUNTIME__, st = rt.api.getState(), phy = rt.api.getPhy();
    st.demoActive = false;
    const fleet = deps.scene.getObjectByName('SafeLiftTransportFleetGroup');
    let fenderMats = 0, badGlossFenders = 0, badSteel = 0, rearFenders = 0;
    const isWheel = (o) => {
      let c = o;
      while (c) { if (c.userData?.isIntactWheelAssembly || /WheelsAxles_Unsprung/i.test(c.name || '')) return true; c = c.parent; }
      return false;
    };
    fleet?.traverse((o) => {
      if (!o.isMesh || !o.material) return;
      const ms = Array.isArray(o.material) ? o.material : [o.material];
      const inWheel = isWheel(o);
      for (const m of ms) {
        if (m.name === 'FleetMatteBlackFender') {
          fenderMats++;
          if (o.userData?.isRearFenderRubber) rearFenders++;
          if ((m.roughness ?? 0) < 0.80 || (m.metalness ?? 1) > 0.10) badGlossFenders++;
        }
        if (!inWheel && /forged_darksteel|chassis_steel|aluminum_brushed|alu_brushed/i.test(m.name || '')) {
          if ((m.roughness ?? 0) < 0.60) badSteel++;
        }
      }
    });
    deps.camera.position.set(6.8, 1.9, 6.2);
    deps.controls.target.set(3.2, 0.85, 0.0);
    deps.controls.update();
    deps.sceneRenderer.render(1 / 60, { state: st, phy });
    return { fenderMats, rearFenders, badGlossFenders, badSteel };
  });
  expect(fleetMats.fenderMats).toBeGreaterThan(0);
  expect(fleetMats.badGlossFenders).toBe(0);
  expect(fleetMats.badSteel).toBe(0);
  await page.waitForTimeout(200);
  await page.screenshot({ path: `${OUT_DIR}/02_matte_black_fenders_and_satin_steel_fleet.png` });

  // 03: Wide Port View of ~30m Safety Cone Perimeter, High-Vis Banksman in Safe Zone, Windsock & Coastal Seagulls
  const livingStats = await page.evaluate(() => {
    const deps = window.__V95_ANIMATE_DEPS__, rt = window.__LIFTING_RUNTIME__, st = rt.api.getState(), phy = rt.api.getPhy();
    window._portLivingEnvironmentRig?.update?.(5.4, { windMps: 8.0 });
    window._portQuayWaterfrontRig?.update?.(5.4, { envManager: window.envManager, scene: deps.scene });
    deps.camera.position.set(-28.0, 9.5, 42.0);
    deps.controls.target.set(-14.0, 1.8, 8.0);
    deps.controls.update();
    deps.sceneRenderer.render(1 / 60, { state: st, phy });
    const cones = window._portJobsitePerimeterProps?.safetyConeCount || 0;
    const banksmen = window._portLivingEnvironmentRig?.personnelCoords || [];
    return { cones, banksmen, gulls: window._portLivingEnvironmentRig?.seagullMesh?.count || 0 };
  });
  expect(livingStats.cones).toBeGreaterThanOrEqual(44);
  expect(livingStats.banksmen.length).toBe(2);
  expect(livingStats.gulls).toBe(16);
  await page.waitForTimeout(200);
  await page.screenshot({ path: `${OUT_DIR}/03_living_port_30m_safety_zone_banksmen_and_seagulls.png` });

  expect(errors, `Errors: ${errors.join(' | ')}`).toEqual([]);
});
