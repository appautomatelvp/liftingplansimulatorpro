// @purpose: Kiểm định Playwright E2E 1920x1080 chụp 4 ảnh chứng minh 6 lỗi v9.9.1 (mặt nước/chân trời + cọc bích 20m, Demo êm/tua sáng, Tandem Twin gù giữa khít, moóc khóa gù chúc đuôi nặng)
import { test, expect } from '@playwright/test';
import fs from 'fs';

const OUT_DIR = 'artifacts/v991_visual_proof';

async function bootApp(page) {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => {
    if (m.type() === 'error' && !/safelift-demo-theme\.mp3|Failed to load resource/i.test(m.text())) {
      errors.push(m.text());
    }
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
  });
  return errors;
}

test('SafeLift3D v9.9.1 — 6-Defect Visual Proof @ 1920x1080', async ({ page }) => {
  test.setTimeout(120000);
  const errors = await bootApp(page);

  // 01a/01b/01c: Quay waterfront edge, 19 ULCV bollards @ 20m & 3-preset distant coastal horizon (420..1760m)
  const horizonShots = [
    { preset: 'industrial_daylight', file: '01a_port_daylight_teal_cobalt_horizon.png' },
    { preset: 'sunset', file: '01b_port_golden_coastal_horizon.png' },
    { preset: 'overcast', file: '01c_port_overcast_marine_horizon.png' }
  ];
  for (const shot of horizonShots) {
    const wfStats = await page.evaluate(async (presetId) => {
      const deps = window.__V95_ANIMATE_DEPS__, rt = window.__LIFTING_RUNTIME__, st = rt.api.getState(), phy = rt.api.getPhy();
      st.poseLock = true; st.groundId = 'flat'; st.transportMode = 'none';
      window.envManager?.applyPreset?.(presetId);
      if (presetId === 'industrial_daylight') {
        window.envManager?.applyVietnamHorizonAtmosphere?.(null, new Date('2026-06-15T12:00:00+07:00'));
      }
      window._portQuayWaterfrontRig?.syncVisibility?.({ presetId, sceneId: st.sceneId, is2dCad: false, groundId: 'flat', floorMaterial: window._quayFloorMaterial });
      window._portQuayWaterfrontRig?.update?.(2.2, { envManager: window.envManager, scene: deps.scene });
      deps.camera.position.set(-42, 10.5, -6);
      deps.controls.target.set(42, -1.2, -72);
      deps.controls.update();
      deps.sceneRenderer.render(1 / 60, { state: st, phy });
      return {
        count: window._portQuayWaterfrontRig?.bollardCount || 0,
        spacing: window._portQuayWaterfrontRig?.bollardSpacingM || 0
      };
    }, shot.preset);
    expect(wfStats.count).toBe(19);
    expect(wfStats.spacing).toBe(20);
    await page.waitForTimeout(180);
    await page.screenshot({ path: `${OUT_DIR}/${shot.file}` });
  }

  // 02: Demo Time-Lapse smooth night->dawn transition (t=3.3s) + zero cable drift while camera orbits
  const cableDrift = await page.evaluate(async () => {
    const deps = window.__V95_ANIMATE_DEPS__, rt = window.__LIFTING_RUNTIME__, st = rt.api.getState(), phy = rt.api.getPhy();
    st.poseLock = false; st.demoActive = true; st.beamType = 'spreader'; st.slingType = 'chain'; st.transportMode = 'none'; st.oogHasCargo = true;
    window.__ISO_SELECTOR_API__?.applyIsoSelection?.('42P3');
    rt.api.rebuildCargoAndRig?.(true);
    await new Promise((r) => setTimeout(r, 550));
    window.resetToInitialPreLiftState?.();
    if (phy.hookTarget) phy.hookTarget.y = (phy.hookPos?.y || 4.0) - 0.7;
    for (let i = 0; i < 45; i++) deps.stepPhysicsEngine(1 / 60);
    const tl = await import('/src/ui/demo/DemoTimeLapseSky.js');
    tl.applyTimeLapseAtmosphere(3.3, window.envManager);
    window._portQuayWaterfrontRig?.update?.(3.3, { envManager: window.envManager, scene: deps.scene });

    const sampleMid = () => {
      const sl = (phy.slings3D || [])[0] || window.sling3DPool?.[0];
      const p = sl?.pathPoints?.[Math.floor((sl?.pathPoints?.length || 1) / 2)];
      return p ? [p.x, p.y, p.z] : null;
    };
    deps.sceneRenderer.render(1 / 60, { state: st, phy });
    const base = sampleMid();
    let maxDrift = 0;
    for (let k = 0; k < 20; k++) {
      const ang = (k / 20) * 0.45;
      deps.camera.position.set(Math.sin(ang) * 14, 6.2, Math.cos(ang) * 14);
      deps.controls.target.set(0, 2.2, 0);
      deps.controls.update();
      deps.stepPhysicsEngine(1 / 60);
      deps.sceneRenderer.render(1 / 60, { state: st, phy });
      const cur = sampleMid();
      if (base && cur) maxDrift = Math.max(maxDrift, Math.hypot(cur[0] - base[0], cur[1] - base[1], cur[2] - base[2]));
    }
    st.demoActive = false;
    return maxDrift;
  });
  expect(cableDrift).toBeLessThanOrEqual(0.002);
  await page.waitForTimeout(180);
  await page.screenshot({ path: `${OUT_DIR}/02_demo_cable_calm_and_smooth_timelapse.png` });

  // 03: Tandem STS 2x20ft_cell center Twin_Drop_Box twistlocks flush 0.000m into 20ft container castings
  const twinDropYs = await page.evaluate(async () => {
    const deps = window.__V95_ANIMATE_DEPS__, rt = window.__LIFTING_RUNTIME__, st = rt.api.getState(), phy = rt.api.getPhy();
    window.envManager?.applyPreset?.('industrial_daylight');
    st.poseLock = true; st.transportMode = 'none'; st.oogHasCargo = false; st.beamType = 'container_spreader';
    st.stsFleetFamily = 'tandem_sts'; st.stsAttachMode = 'direct'; st.stsTwistlocksLocked = true;
    st.stsTwinLift = true; st.stsIsoMode = '2x20ft_cell'; st.L = 12.192; st.W = 2.438; st.H = 2.591;
    rt.api.rebuildCargoAndRig?.(false);
    window.rebuildSpreaderVisuals?.();
    await new Promise((r) => setTimeout(r, 750));
    for (let i = 0; i < 12; i++) deps.stepPhysicsEngine(1 / 60);
    const ys = [];
    deps.scene.traverse((o) => { if (o.name?.startsWith('Twin_Drop_Box_')) ys.push(o.position.y); });
    deps.camera.position.set(-1.55, 2.84, 4.65);
    deps.controls.target.set(0.0, 2.54, 0.85);
    deps.controls.update();
    deps.sceneRenderer.render(1 / 60, { state: st, phy });
    return ys;
  });
  expect(twinDropYs.length).toBeGreaterThanOrEqual(4);
  twinDropYs.forEach((y) => expect(Math.abs(y)).toBeLessThan(0.002));
  await page.waitForTimeout(180);
  await page.screenshot({ path: `${OUT_DIR}/03_sts_twin_tandem_center_twistlocks_flush.png` });

  // 04: Locked 20ft container lift on 3-axle SKELETON_40FT_STRAIGHT shows heavy rear droop
  await page.evaluate(async () => {
    const rt = window.__LIFTING_RUNTIME__, st = rt.api.getState();
    st.stsTwinLift = false; st.beamType = 'spreader'; st.slingType = 'wire';
    st.upperSlingLength = 5.0; st.lowerSlingLength = 2.4; st.slingLength = 5.0; st.wllPerLeg = 36;
    st.isoCode = '22G1'; st.cargoType = 'container'; st.L = 6.058; st.W = 2.438; st.H = 2.591; st.weight = 20;
    rt.api.rebuildCargoAndRig?.(true);
    await new Promise((r) => setTimeout(r, 250));
    st.transportMode = 'trailer_to_ground';
    st.transportTrailerAId = 'SKELETON_40FT_STRAIGHT';
    st.transportTractorAId = '04_VN_ASIA_CABOVER_6X4_HEAVY';
    rt.transportPanel?.syncAll?.({ resetCargoPose: true });
  });
  await page.waitForFunction(() => {
    const f = window.sceneRenderer?.scene?.getObjectByName?.('SafeLiftTransportFleetGroup');
    return Boolean(f?.userData?.transportLoaded && f?.getObjectByName?.('TransportTractorBody_A')?.children?.length);
  }, null, { timeout: 25000 });
  const pitchTel = await page.evaluate(async () => {
    const deps = window.__V95_ANIMATE_DEPS__, rt = window.__LIFTING_RUNTIME__, st = rt.api.getState(), phy = rt.api.getPhy();
    window.pretensionRig?.();
    await new Promise((r) => setTimeout(r, 80));
    st.poseLock = false;
    window.__SAFELIFT_TWISTLOCK_INTERLOCK__?.toggleRigLock?.('A', true, { trailerMinY: 0 });
    phy.hoistSpeed = 1.25;
    if (phy.hookTarget) phy.hookTarget.y = (phy.hookPos?.y || 10.5) + 3.5;
    for (let w = 0; w < 60 && !window.SafeLiftUnifiedPhysics?.isControlling?.(); w++) {
      deps.stepPhysicsEngine(1 / 60);
      await new Promise((r) => setTimeout(r, 25));
    }
    for (let i = 0; i < 220; i++) deps.stepPhysicsEngine(1 / 60);
    const br = window.SafeLiftUnifiedPhysics?.getBridge?.();
    const diag = window.SafeLiftUnifiedPhysics?.getDiagnostics?.();
    const trTf = br?.backend?.getTransform?.('trailer_A');
    const q = trTf?.quaternion || { x: 0, y: 0, z: 0, w: 1 };
    const fwdY = 2 * (q.x * q.y + q.w * q.z);
    const pitchDeg = Math.asin(Math.max(-1, Math.min(1, fwdY))) * 180 / Math.PI;
    deps.camera.position.set(1.2, 3.6, 17.5);
    deps.controls.target.set(0.0, 2.2, 0.0);
    deps.controls.update();
    deps.sceneRenderer.render(1 / 60, { state: st, phy });
    return {
      controlling: diag?.controlling, reason: diag?.eventReason,
      hasTw: br ? [...br.jointMeta.keys()].filter((k) => k.startsWith('tw_')) : [],
      trY: trTf?.position?.y || 0,
      tailDownDeg: Number((-pitchDeg).toFixed(2))
    };
  });
  expect(pitchTel.tailDownDeg, JSON.stringify(pitchTel)).toBeGreaterThan(2.5);
  await page.waitForTimeout(200);
  await page.screenshot({ path: `${OUT_DIR}/04_locked_trailer_lift_gravity_rear_droop.png` });

  expect(errors, `Errors: ${errors.map((e) => e.replace(/\s+/g, ' ').slice(0, 600)).join(' || ')}`).toEqual([]);
});
