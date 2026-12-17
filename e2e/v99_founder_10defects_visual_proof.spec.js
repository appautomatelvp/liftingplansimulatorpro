// @purpose: Kiểm định Playwright E2E 1920x1080 chụp trọn vẹn 10 ảnh chứng minh khắc phục 10 lỗi Founder SafeLift3D v9.9
import { test, expect } from '@playwright/test';
import fs from 'fs';

const OUT_DIR = 'artifacts/v99_visual_proof';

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

async function setupRigAndShot(page, { iso, beamType = 'spreader', slingType = 'chain', transportMode = 'none', tractorId = null, trailerId = null, oog = false, liftM = 0, cam = null, tgt = null, focusObjName = null, focusOffset = [-3, 1.5, 3], frames = 24, outFile }) {
  await page.evaluate(async ({ iso, beamType, slingType, transportMode, tractorId, trailerId, oog, liftM, cam, tgt, focusObjName, focusOffset, frames }) => {
    const deps = window.__V95_ANIMATE_DEPS__, rt = window.__LIFTING_RUNTIME__, st = rt.api.getState(), phy = rt.api.getPhy();
    st.poseLock = true;
    st.groundId = 'flat'; st.groundSlopeDeg = 0;
    st.beamType = beamType;
    st.slingType = slingType;
    st.oogHasCargo = oog;
    st.oogTarp = iso === '28U1' || iso === '22U1';
    window._v99BulkCleanup?.(); window._v99BulkGroup?.parent?.remove(window._v99BulkGroup);
    window.__ISO_SELECTOR_API__?.applyIsoSelection?.(iso);
    st.transportMode = transportMode;
    st.transportTractorAId = tractorId || null;
    st.transportTrailerAId = trailerId || null;
    rt.api.rebuildCargoAndRig?.(true);
    rt.transportPanel?.syncAll?.({ resetCargoPose: transportMode !== 'none' });
    await new Promise((r) => setTimeout(r, transportMode !== 'none' ? 1100 : 550));
    if (liftM > 0) window.setUniformCargoLiftClearance?.(liftM);
    else {
      window.resetToInitialPreLiftState?.();
      if (phy.hookTarget) phy.hookTarget.y = Math.max(1.2, (phy.hookPos?.y || 4.0) - 0.85);
    }
    for (let i = 0; i < frames; i++) deps.stepPhysicsEngine(1 / 60);
    if (focusObjName) {
      const obj = deps.scene.getObjectByName(focusObjName);
      if (obj) {
        const box = new deps.THREE.Box3().setFromObject(obj);
        const c = box.getCenter(new deps.THREE.Vector3());
        deps.camera.position.set(c.x + focusOffset[0], c.y + focusOffset[1], c.z + focusOffset[2]);
        deps.controls.target.set(c.x, c.y, c.z);
      }
    } else if (cam && tgt) {
      deps.camera.position.set(...cam);
      deps.controls.target.set(...tgt);
    }
    deps.controls.update();
    deps.sceneRenderer.render(1 / 60, { state: st, phy });
  }, { iso, beamType, slingType, transportMode, tractorId, trailerId, oog, liftM, cam, tgt, focusObjName, focusOffset, frames });
  await page.waitForTimeout(180);
  await page.screenshot({ path: `${OUT_DIR}/${outFile}` });
}

test('SafeLift3D v9.9 — 10-Defect Visual Proof @ 1920x1080', async ({ page }) => {
  test.setTimeout(120000);
  const errors = await bootApp(page);

  // 01: Frame close on live Modular Spreader left end-cap & drop-link shackles while lifted
  await page.evaluate(async () => {
    const deps = window.__V95_ANIMATE_DEPS__, rt = window.__LIFTING_RUNTIME__, st = rt.api.getState(), phy = rt.api.getPhy();
    st.poseLock = true; st.groundId = 'flat'; st.beamType = 'spreader'; st.slingType = 'chain'; st.transportMode = 'none'; st.oogHasCargo = true;
    window.__ISO_SELECTOR_API__?.applyIsoSelection?.('42P3');
    rt.api.rebuildCargoAndRig?.(true);
    await new Promise((r) => setTimeout(r, 450));
    window.resetToInitialPreLiftState?.();
    window.setUniformCargoLiftClearance?.(1.5);
    for (let i = 0; i < 40; i++) deps.stepPhysicsEngine(1 / 60);
    const bPos = phy.beams?.[0]?.x || phy.cargoPos;
    const endX = (bPos?.x || 0) - ((st.beamLength || 12) * 0.5) + 0.25;
    const endY = (bPos?.y || 4.8);
    const endZ = (bPos?.z || 0);
    deps.camera.position.set(endX - 2.3, endY + 0.15, endZ + 1.9);
    deps.controls.target.set(endX + 0.1, endY - 0.12, endZ);
    deps.controls.update();
    deps.sceneRenderer.render(1 / 60, { state: st, phy });
  });
  await page.waitForTimeout(150);
  await page.screenshot({ path: `${OUT_DIR}/01_modular_shackles.png` });

  await setupRigAndShot(page, { iso: '28U1', beamType: 'spreader', slingType: 'chain', oog: true, liftM: 0, cam: [-6.4, 3.4, 5.8], tgt: [0, 1.9, 0], outFile: '02_slack_beam_28U1_tarp.png' });
  await setupRigAndShot(page, { iso: '42P3', beamType: 'spreader', slingType: 'chain', oog: true, liftM: 0, cam: [-11.5, 4.2, 7.5], tgt: [-2.0, 2.2, 0], outFile: '03_slack_chain_42P3_wall_oog.png' });
  await setupRigAndShot(page, { iso: '42P0', beamType: 'spreader', slingType: 'chain', oog: true, liftM: 0, cam: [-10.5, 3.2, 7.2], tgt: [-2.0, 1.5, 0], outFile: '04_slack_chain_42P0_platform.png' });
  await setupRigAndShot(page, { iso: '22T6', beamType: 'spreader', slingType: 'chain', oog: false, liftM: 0.4, cam: [0.3, 1.7, 5.4], tgt: [0.2, 1.5, 0], outFile: '05_iso_tank_22T6_decal_bay.png' });

  // 06: 22B0 Open doors + tipped 82° on side showing interior grain settled at TRUE world gravity bottom!
  await page.evaluate(async () => {
    const deps = window.__V95_ANIMATE_DEPS__, st = window.__LIFTING_RUNTIME__.api.getState(), phy = window.__LIFTING_RUNTIME__.api.getPhy();
    window.__ISO_SELECTOR_API__?.applyIsoSelection?.('22B0');
    window.__LIFTING_RUNTIME__.api.rebuildCargoAndRig?.(true);
    await new Promise((r) => setTimeout(r, 400));
    const dL = deps.cargoRootGroup.getObjectByName('Door_Left_Pivot'), dR = deps.cargoRootGroup.getObjectByName('Door_Right_Pivot');
    if (dL) dL.rotation.y = -1.85;
    if (dR) dR.rotation.y = 1.85;
    deps.cargoRootGroup.rotation.set(Math.PI * 0.45, 0, 0);
    deps.cargoRootGroup.position.set(0, 1.55, 0);
    deps.cargoRootGroup.updateMatrixWorld(true);
    const { createOrganicBulkFlowSystem } = await import('/src/rigging/destruction/BulkOrganicFlowMesh.js');
    const THREE = deps.THREE;
    const frame = { doorSignX: 1, doorCenter: new THREE.Vector3(3.0, 1.55, 0), outDir: new THREE.Vector3(1, 0, 0), rightAxis: new THREE.Vector3(0, 0, 1), sillY: 0.55 };
    const bulk = createOrganicBulkFlowSystem({ cargoRootGroup: deps.cargoRootGroup, frame, state: { L: 6.058, W: 2.438, H: 2.591 }, floorY: 0 });
    window._v99BulkGroup = bulk.group; window._v99BulkCleanup = bulk.cleanup;
    deps.scene.add(bulk.group);
    for (let i = 0; i < 45; i++) bulk.step(1 / 30, { cargoQuat: deps.cargoRootGroup.quaternion, liveFrame: frame });
    deps.camera.position.set(6.4, 2.5, 1.8);
    deps.controls.target.set(0.8, 1.35, 0);
    deps.controls.update();
    deps.sceneRenderer.render(1 / 60, { state: st, phy });
  });
  await page.waitForTimeout(150);
  await page.screenshot({ path: `${OUT_DIR}/06_bulk_22B0_gravity_slump.png` });

  // 07, 08, 09: US Conventional Tractor + Skeleton 40ft Trailer flush bolster seam, intact fenders, metallic chrome
  await setupRigAndShot(page, {
    iso: '22G1', beamType: 'sts_spreader', slingType: 'chain', transportMode: 'trailer_to_ground',
    tractorId: '05_US_CONVENTIONAL_6X4_DAYCAB', trailerId: 'SKELETON_40FT_STRAIGHT', liftM: 0,
    cam: [-6.8, 1.75, 4.4], tgt: [-3.5, 1.45, 0], outFile: '07_22G1_flush_on_skeleton_trailer.png'
  });
  await page.evaluate(() => {
    const deps = window.__V95_ANIMATE_DEPS__, st = window.__LIFTING_RUNTIME__.api.getState(), phy = window.__LIFTING_RUNTIME__.api.getPhy();
    const tr = deps.scene.getObjectByName('TransportTrailerBody_A');
    const b = tr ? new deps.THREE.Box3().setFromObject(tr) : null;
    if (b) {
      deps.camera.position.set(b.max.x - 0.8, 1.35, b.max.z + 2.9);
      deps.controls.target.set(b.max.x - 2.4, 0.68, 0);
    }
    deps.controls.update();
    deps.sceneRenderer.render(1 / 60, { state: st, phy });
  });
  await page.waitForTimeout(150);
  await page.screenshot({ path: `${OUT_DIR}/08_trailer_fenders_intact.png` });

  await page.evaluate(() => {
    const deps = window.__V95_ANIMATE_DEPS__, st = window.__LIFTING_RUNTIME__.api.getState(), phy = rtOrPhy(deps, 'phy');
    function rtOrPhy(d, k) { return window.__LIFTING_RUNTIME__.api.getPhy(); }
    const tc = deps.scene.getObjectByName('TransportTractorBody_A');
    const b = tc ? new deps.THREE.Box3().setFromObject(tc) : null;
    if (b) {
      const c = b.getCenter(new deps.THREE.Vector3());
      deps.camera.position.set(b.min.x - 3.6, c.y + 0.65, c.z + 3.4);
      deps.controls.target.set(c.x, c.y - 0.15, c.z);
    }
    deps.controls.update();
    deps.sceneRenderer.render(1 / 60, { state: st, phy });
  });
  await page.waitForTimeout(150);
  await page.screenshot({ path: `${OUT_DIR}/09_tractor_metallic_chrome.png` });

  // 10: Quay Seawall Drop-Off from seaward diagonal showing curb + vertical wall + rubber fenders + recessed water Y=-2.35m + 0 bollards
  await page.evaluate(() => {
    const deps = window.__V95_ANIMATE_DEPS__, st = window.__LIFTING_RUNTIME__.api.getState(), phy = window.__LIFTING_RUNTIME__.api.getPhy();
    window._portQuayWaterfrontRig?.update?.(1.6);
    deps.camera.position.set(16.0, 3.6, -45.5);
    deps.controls.target.set(-2.0, -0.85, -33.2);
    deps.controls.update();
    deps.sceneRenderer.render(1 / 60, { state: st, phy });
  });
  await page.waitForTimeout(150);
  await page.screenshot({ path: `${OUT_DIR}/10_quay_seawall_recessed_water_no_bollards.png` });

  expect(errors, `Console/Page errors: ${errors.join('; ')}`).toEqual([]);
});
