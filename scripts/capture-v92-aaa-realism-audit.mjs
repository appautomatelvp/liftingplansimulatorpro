// @purpose: Chụp bộ 6 ảnh nghiệm thu trực quan 1920x1080 cho SafeLift3D v9.2 vào artifacts/v92_aaa_realism_audit/ chứng minh chất lượng cơ khí, hệ treo, tem ISO & đồ họa bãi cảng PBR
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { chromium } from '@playwright/test';

const OUT_DIR = path.resolve('artifacts/v92_aaa_realism_audit');
fs.mkdirSync(OUT_DIR, { recursive: true });
async function probeUrl(url) { try { const r = await fetch(url); return r.ok; } catch { return false; } }
async function ensureServer() {
  const port = 5184, base = `http://127.0.0.1:${port}`;
  const proc = spawn(process.platform === 'win32' ? 'npx.cmd' : 'npx', ['vite', '--host', '127.0.0.1', '--port', String(port), '--strictPort'], {
    env: { ...process.env, VITE_APP_ENV: 'development', VITE_AUTH_DEV_BYPASS: 'true' }, stdio: 'ignore', shell: process.platform === 'win32'
  });
  for (let i = 0; i < 60; i++) {
    if (await probeUrl(`${base}/app/`)) return { base, proc };
    await new Promise((r) => setTimeout(r, 350));
  }
  throw new Error('Vite server failed to start for v9.2 visual audit');
}
async function lockCameraAndRender(page, camPos, lookTarget) {
  await page.evaluate(([cp, lt]) => {
    const rt = window.__LIFTING_RUNTIME__, st = rt?.api?.getState?.(), phy = rt?.api?.getPhy?.();
    if (st?.cameraFollow) { st.cameraFollow.enabled = false; st.cameraFollow.behavior = 'lock'; st.cameraFollow.userManual = true; }
    rt?.api?.updateSceneAndTelemetry?.();
    const sr = window.sceneRenderer, cam = sr?.camera;
    if (!sr || !cam) return;
    cam.clearViewOffset?.(); cam.position.set(cp[0], cp[1], cp[2]); cam.lookAt(lt[0], lt[1], lt[2]); cam.updateMatrixWorld(true);
    const Vec3 = sr.camera.position.constructor;
    window.GFX?.updateTightFocusSunShadows?.({ Vector3: Vec3 }, { envManager: sr.envManager, scene: sr.scene, phy, state: st, aoPass: sr.aoPass });
    sr.shadowFreeze?.invalidate?.(4); sr.aaaGovernor?.enforceSharpnessNow?.(sr.scene);
    for (let i = 0; i < 3; i++) sr.render(0.016, { force: true, state: st, phy });
  }, [camPos, lookTarget]);
  await page.waitForTimeout(180);
}
async function snap(page, filename) {
  await page.screenshot({ path: path.join(OUT_DIR, filename), fullPage: false });
  console.log(`[v9.2 Audit] Saved ${filename}`);
}
async function run() {
  const { base, proc } = await ensureServer();
  const browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1.25 });
    await page.goto(`${base}/app/?lang=vi`, { waitUntil: 'domcontentloaded', timeout: 30000 });
    await page.waitForFunction(() => Boolean(window.__LIFTING_RUNTIME__?.api && window.__ISO_SELECTOR_API__ && window.sceneRenderer), null, { timeout: 25000 });
    await page.waitForTimeout(900);

    await page.evaluate(() => {
      window.SafeLiftAudio?.setMuted?.(true); window.simAudio?.setMuted?.(true);
      window.__SAFELIFT_DETERMINISTIC_STEP_MODE__ = true;
      window.sceneRenderer?.envManager?.applyPreset?.('overcast');
      document.querySelectorAll('#right-side-drawer,#left-quick-panel,#top-bar,#bottom-dock-bar,.floating-toast,#app-loading-screen,#twistlock-hud-bar').forEach((el) => { el.style.display = 'none'; });
    });

    // Shot 1: Wide 2-Rig Fleet on Multi-Layer PBR Concrete Port Quay Slabs + Texel-Snapped 2048 Shadows
    await page.evaluate(() => {
      const rt = window.__LIFTING_RUNTIME__, st = rt.api.getState();
      window.__ISO_SELECTOR_API__.applyIsoSelection('42G1');
      st.beamType = 'spreader'; st.weight = 26.5; st.transportMode = 'trailer_to_trailer';
      st.transportTrailerAId = 'SKELETON_40FT_STRAIGHT'; st.transportTrailerBId = 'FLATBED_40FT_3AXLE';
      rt.api.rebuildCargoAndRig(true); rt.transportPanel?.syncAll?.({ resetCargoPose: true });
      rt.api.updateSceneAndTelemetry?.();
    });
    await page.waitForFunction(() => Boolean(window.sceneRenderer?.scene?.getObjectByName('SafeLiftTransportFleetGroup')?.userData?.transportLoaded), null, { timeout: 15000 });
    await page.waitForTimeout(450);
    await lockCameraAndRender(page, [-14.2, 7.2, 15.6], [0.6, 2.2, -0.4]);
    await snap(page, '01_port_ground_shadows_fleet_wide.png');

    // Shot 2: Trailer Rear 3-Axle Dual Wheels (1.05m round on Y=0) + Compressed Air-Ride Rubber Bellows under 30.4t Load
    const bogieTarget = await page.evaluate(() => {
      const rt = window.__LIFTING_RUNTIME__, st = rt.api.getState();
      st.weight = 30.4; st.transportMode = 'trailer_to_ground'; st.transportTrailerAId = 'SKELETON_40FT_STRAIGHT';
      rt.api.rebuildCargoAndRig(true); rt.transportPanel?.syncAll?.({ resetCargoPose: true });
      for (let i = 0; i < 45; i++) rt.api.stepPhysicsEngine?.(1 / 60);
      rt.api.updateSceneAndTelemetry?.();
      const sc = window.sceneRenderer.scene; sc.updateMatrixWorld(true);
      const rigA = sc.getObjectByName('TrailerRig_A') || sc.getObjectByName('SafeLiftTransportFleetGroup')?.children?.[0];
      const bellowsList = [];
      (rigA || sc).traverse((o) => { if (o.name === 'Suspension_Air_Bellows') bellowsList.push(o.getWorldPosition(sc.position.clone())); });
      if (!bellowsList.length) return [4.2, 0.58, -1.8];
      bellowsList.sort((a, b) => b.x - a.x);
      const aft = bellowsList[0];
      return [aft.x, aft.y, aft.z];
    });
    await lockCameraAndRender(page, [bogieTarget[0] + 2.35, 1.02, bogieTarget[2] + 3.25], [bogieTarget[0] - 0.85, 0.66, bogieTarget[2] - 0.15]);
    await snap(page, '02_dual_wheels_airbag_squat_30t.png');

    // Shot 3: Macro Forged Bow Shackle (Hex Bolt + Nut + Cotter Pin) in Padeye w/ Weld Bead + Teardrop Thimble + Ferrule + 2d Tail
    const shackleTarget = await page.evaluate(() => {
      const rt = window.__LIFTING_RUNTIME__, st = rt.api.getState(), phy = rt.api.getPhy();
      st.transportMode = 'none'; st.cargoType = 'crate'; st.L = 4.2; st.W = 2.2; st.H = 2.0; st.weight = 18.0;
      st.beamType = 'none'; st.slingType = 'wire'; st.poseLock = false;
      rt.api.rebuildCargoAndRig(true); rt.transportPanel?.syncAll?.({ resetCargoPose: true });
      rt.api.pretensionRig?.();
      if (phy.hookTarget) { phy.hookTarget.y += 0.65; phy.autoHoistActive = true; }
      for (let i = 0; i < 55; i++) rt.api.stepPhysicsEngine?.(1 / 60);
      rt.api.updateSceneAndTelemetry?.();
      const sc = window.sceneRenderer.scene; sc.updateMatrixWorld(true);
      let bow = null;
      sc.traverse((o) => { if (!bow && o.name === 'Shackle_Bow' && o.parent?.visible) bow = o; });
      const p = bow ? bow.getWorldPosition(sc.position.clone()) : { x: 1.8, y: 2.3, z: 0.9 };
      return [p.x, p.y, p.z];
    });
    await lockCameraAndRender(page, [shackleTarget[0] + 0.48, shackleTarget[1] + 0.18, shackleTarget[2] + 0.54], [shackleTarget[0] - 0.04, shackleTarget[1] + 0.10, shackleTarget[2] - 0.02]);
    await snap(page, '03_forged_shackle_thimble_padeye_macro.png');

    // Shot 4: Modular Flanged Spreader Beam (10-Bolt Flanges + Gussets + Drop-Link) & Forged Crane Hook Block w/ Safety Latch
    const spreaderFocus = await page.evaluate(() => {
      const rt = window.__LIFTING_RUNTIME__, st = rt.api.getState(), phy = rt.api.getPhy();
      st.cargoType = 'crate'; st.L = 4.4; st.W = 2.1; st.H = 1.8; st.weight = 22.0; st.beamType = 'spreader'; st.slingType = 'wire'; st.poseLock = false;
      rt.api.rebuildCargoAndRig(true); rt.api.pretensionRig?.();
      if (phy.hookTarget) { phy.hookTarget.y += 0.40; phy.autoHoistActive = true; }
      for (let i = 0; i < 45; i++) rt.api.stepPhysicsEngine?.(1 / 60);
      rt.api.updateSceneAndTelemetry?.();
      const sc = window.sceneRenderer.scene; sc.updateMatrixWorld(true);
      let flange = null, latch = null;
      sc.traverse((o) => {
        if (!flange && o.name === 'Modular_Bolted_Flange_Joint_1') flange = o;
        if (!latch && o.name === 'Hook_Spring_Safety_Latch') latch = o;
      });
      const fp = flange ? flange.getWorldPosition(sc.position.clone()) : { x: 0, y: 3.4, z: 0 };
      const lp = latch ? latch.getWorldPosition(sc.position.clone()) : { x: 0, y: 6.4, z: 0 };
      return [fp.x, (fp.y + lp.y) * 0.5, fp.z, Math.abs(lp.y - fp.y)];
    });
    const dist4 = Math.max(5.8, spreaderFocus[3] * 1.72);
    await lockCameraAndRender(page, [-dist4 * 0.48, spreaderFocus[1] + 0.35, dist4], [0, spreaderFocus[1] + 0.05, 0]);
    await snap(page, '04_modular_flanged_spreader_and_hook_latch.png');

    // Shot 5: Marine Boat V-Hull Cradled by 2 Wide Belly-Band Slings + Hull Wear Pads + Anti-Crush Spreader Cross-Bars
    await page.evaluate(() => {
      const rt = window.__LIFTING_RUNTIME__, st = rt.api.getState(), phy = rt.api.getPhy();
      st.cargoType = 'boat'; st.L = 9.2; st.W = 2.85; st.H = 2.6; st.weight = 14.5; st.beamType = 'frame'; st.slingType = 'web'; st.poseLock = false;
      rt.api.rebuildCargoAndRig(true); rt.api.pretensionRig?.();
      if (phy.hookTarget) { phy.hookTarget.y += 0.70; phy.autoHoistActive = true; }
      for (let i = 0; i < 55; i++) rt.api.stepPhysicsEngine?.(1 / 60);
      rt.api.updateSceneAndTelemetry?.();
    });
    await lockCameraAndRender(page, [6.4, 2.35, 6.2], [-0.2, 1.65, 0]);
    await snap(page, '05_boat_belly_sling_cradle_rig.png');

    // Shot 6: 40ft Container (42G1) Crisp Anisotropic Door Stencils & Clean Bottom Side Rail (0 Bogus FORKLIFT Markings)
    await page.evaluate(() => {
      const rt = window.__LIFTING_RUNTIME__, st = rt.api.getState();
      st.poseLock = true; st.beamType = 'spreader'; st.transportMode = 'none';
      window.__ISO_SELECTOR_API__.applyIsoSelection('42G1');
      rt.api.rebuildCargoAndRig(true); rt.api.updateSceneAndTelemetry?.();
    });
    await page.waitForTimeout(450);
    await lockCameraAndRender(page, [7.8, 1.75, 4.35], [1.6, 1.18, 0.2]);
    await snap(page, '06_40ft_clean_rail_no_forklift_marking.png');
  } finally {
    await browser.close();
    try { proc?.kill?.('SIGTERM'); } catch { /* ignore */ }
  }
}

run().catch((err) => { console.error('❌ [capture-v92-aaa-realism-audit]:', err); process.exit(1); });
