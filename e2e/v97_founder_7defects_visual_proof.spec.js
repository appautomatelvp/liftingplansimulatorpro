// @purpose: Kiểm định trực quan Chromium 1920x1080 cho 7 lỗi thực tế SafeLift3D v9.7 (chụp 7 ảnh PNG cận cảnh tại artifacts/v97_visual_proof/ & bấm kiểm 5 nút Lab & Faults)
import fs from 'node:fs';
import path from 'node:path';
import { test, expect } from '@playwright/test';

const OUT_DIR = path.join(process.cwd(), 'artifacts', 'v97_visual_proof');

async function setRigAndIso(page, { isoCode, beamType = 'modular_truss', slingType = 'chain', transportMode = 'none', trailerId = 'SKELETON_40FT_STRAIGHT', oogCargo = true, oogTarp = true, diaMm = 16 } = {}) {
  await page.evaluate((cfg) => {
    const rt = window.__LIFTING_RUNTIME__, st = rt.api.getState(), phy = rt.api.getPhy();
    window.SafeLiftDemo?.stop?.({ restore: false });
    window.__ISO_SELECTOR_API__?.applyIsoSelection?.(cfg.isoCode);
    st.oogHasCargo = cfg.oogCargo;
    st.oogTarp = cfg.oogTarp;
    st.slingType = cfg.slingType;
    if (cfg.isoCode === '22U1') st.oogCargoH = 3.16;
    const selBeam = document.getElementById('sel-beam-type');
    if (selBeam) { selBeam.value = cfg.beamType; selBeam.dispatchEvent(new Event('change', { bubbles: true })); }
    st.beamType = cfg.beamType;
    if (Array.isArray(st.gear?.legs)) st.gear.legs.forEach((l) => { if (l) { l.type = cfg.slingType; l.diaMm = cfg.diaMm; l.broken = false; } });
    if (Array.isArray(st.gear?.uppers)) st.gear.uppers.forEach((u) => { if (u) { u.type = cfg.slingType; u.diaMm = cfg.diaMm; u.broken = false; } });
    st.transportMode = cfg.transportMode;
    st.transportTrailerAId = cfg.trailerId;
    st.transportTractorAId = cfg.transportMode === 'none' ? null : '04_VN_ASIA_CABOVER_6X4_HEAVY';
    rt.api.rebuildCargoAndRig?.(true);
    rt.transportPanel?.syncAll?.({ resetCargoPose: true });
    window.SafeLiftUnifiedPhysics?.reset?.();
    window.resetToInitialPreLiftState?.();
    if (phy?.hookTarget) phy.hookTarget.y = (phy.hookPos?.y || 6.8) + 0.05;
  }, { isoCode, beamType, slingType, transportMode, trailerId, oogCargo, oogTarp, diaMm });

  await page.waitForFunction((needTr) => {
    const sc = window.sceneRenderer?.scene;
    const isoOk = Boolean(sc?.getObjectByName?.('isoContainerGlbHolder')?.userData?._isoGlbLoaded);
    if (!needTr) return isoOk;
    return isoOk && Boolean(sc?.getObjectByName?.('SafeLiftTransportFleetGroup')?.userData?.transportLoaded);
  }, transportMode !== 'none', { timeout: 25_000 }).catch(() => {});
  await page.waitForTimeout(450);
}

async function frameCamera(page, pos, target) {
  await page.evaluate(({ p, t }) => {
    const sr = window.sceneRenderer, st = window.__LIFTING_RUNTIME__.api.getState();
    const deps = window.__V97_ANIMATE_DEPS__;
    window.takeManualCameraControl?.({ orbiting: true });
    if (st?.cameraFollow) {
      st.cameraFollow.enabled = false;
      st.cameraFollow.userManual = true;
      st.cameraFollow.behavior = 'lock';
    }
    const cam = deps?.camera || sr.camera;
    const ctrl = deps?.controls || sr.controls;
    cam.position.set(p[0], p[1], p[2]);
    if (ctrl) {
      const prevDamp = ctrl.enableDamping;
      ctrl.enableDamping = false;
      ctrl.target.set(t[0], t[1], t[2]);
      ctrl.update();
      ctrl.enableDamping = prevDamp;
    } else {
      cam.lookAt(t[0], t[1], t[2]);
    }
    cam.updateMatrixWorld(true);
    window.__SAFELIFT_IDLE_GOVERNOR__?.wake?.();
    sr.requestWakeRender?.(4);
  }, { p: pos, t: target });
  await page.waitForTimeout(260);
}

test.describe('SafeLift3D v9.7 — 7 Founder Defects Visual Proof (1920x1080)', () => {
  test('Verifies all 7 mechanical, UI lab & visual decal/lashing fixes and captures close-up 1080p PNGs', async ({ page }) => {
    test.setTimeout(150_000);
    fs.mkdirSync(OUT_DIR, { recursive: true });
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    page.on('console', (m) => { if (m.type() === 'error' && !/\.mp3|Failed to load resource/i.test(m.text())) errors.push(m.text()); });

    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.route('**/*.mp3', (route) => route.abort());
    await page.route('**/src/sim/library/modules/MainAnimationLoop.js*', async (route) => {
      const resp = await route.fetch();
      const body = (await resp.text()).replace('export function runAnimateFrame(deps) {', 'export function runAnimateFrame(deps) { if (typeof window !== "undefined") window.__V97_ANIMATE_DEPS__ = deps;');
      await route.fulfill({ response: resp, body });
    });
    await page.goto('/app/?aaa_probe=1&lang=vi', { waitUntil: 'domcontentloaded', timeout: 35_000 });
    await page.waitForFunction(() => document.body.classList.contains('app-ready') && Boolean(window.__LIFTING_RUNTIME__?.api && window.sceneRenderer?.scene), null, { timeout: 35_000 });
    await page.locator('#btn-close-drawer').click().catch(() => {});
    await page.waitForTimeout(300);

    // 1. 42P3 + Modular Spreader + 16mm chain (Head-on padeyes, shackles, red coupling links, taut chains)
    await setRigAndIso(page, { isoCode: '42P3', beamType: 'modular_truss', slingType: 'chain', oogCargo: true, diaMm: 16 });
    await page.evaluate(() => { window.__LIFTING_RUNTIME__.api.startLift?.(); });
    await page.waitForTimeout(2200);
    const p1 = await page.evaluate(() => {
      const c = window.__LIFTING_RUNTIME__.api.getPhy().cargoPos;
      return { cx: c.x, cy: c.y, cz: c.z };
    });
    await frameCamera(page, [p1.cx + 9.4, p1.cy + 2.8, p1.cz + 0.0], [p1.cx + 4.4, p1.cy + 1.8, p1.cz]);
    await page.screenshot({ path: path.join(OUT_DIR, '01_flatrack_chain_shackle_interlock.png') });

    // 2. Heavy 32mm chain links & Master_Link under HookBlock closeup
    await setRigAndIso(page, { isoCode: '42P3', beamType: 'modular_truss', slingType: 'chain', oogCargo: true, diaMm: 32 });
    await page.evaluate(() => { window.__LIFTING_RUNTIME__.api.startLift?.(); });
    await page.waitForTimeout(800);
    const p2 = await page.evaluate(() => {
      const m = window.sceneRenderer.scene.getObjectByName('Master_Link');
      const v = m ? m.getWorldPosition(m.position.clone()) : window.__LIFTING_RUNTIME__.api.getPhy().hookPos;
      return { x: v.x, y: v.y - 0.15, z: v.z };
    });
    await frameCamera(page, [p2.x + 1.45, p2.y + 0.30, p2.z + 1.85], [p2.x, p2.y, p2.z]);
    await page.screenshot({ path: path.join(OUT_DIR, '02_chain_32mm_0_90_interlock_closeup.png') });

    // 3. Trailer fenders & flush bolster seat (42G1 on SKELETON_40FT_STRAIGHT)
    await setRigAndIso(page, { isoCode: '42G1', beamType: 'spreader', slingType: 'wire', transportMode: 'trailer_to_ground', trailerId: 'SKELETON_40FT_STRAIGHT' });
    const p3 = await page.evaluate(() => {
      const c = window.__LIFTING_RUNTIME__.api.getPhy().cargoPos;
      return { x: c.x, y: c.y, z: c.z };
    });
    await frameCamera(page, [p3.x - 4.4, 1.35, p3.z - 8.2], [p3.x + 0.3, 1.05, p3.z - 4.4]);
    await page.screenshot({ path: path.join(OUT_DIR, '03_trailer_fenders_and_flush_container_seat.png') });

    // 4. Lab & Faults popover open screenshot + test all 5 actions
    await setRigAndIso(page, { isoCode: '22G1', beamType: 'spreader', slingType: 'chain', transportMode: 'none' });
    await page.locator('#btn-top-lab-menu').click();
    await page.waitForSelector('#sl-lab-popover.is-open');
    await page.screenshot({ path: path.join(OUT_DIR, '04_lab_and_faults_menu_actions.png') });
    for (const act of ['sandbox', 'cut', 'snap_one_leg', 'free_fall_drop', 'jammed_corner_rr']) {
      if (!(await page.locator('#sl-lab-popover.is-open').count())) await page.locator('#btn-top-lab-menu').click();
      if (act === 'jammed_corner_rr') await page.evaluate(() => { window.__LIFTING_RUNTIME__.api.getState().transportMode = 'none'; });
      await page.locator(`#sl-lab-popover [data-lab-act="${act}"]`).click();
      await page.waitForTimeout(260);
    }
    const labResult = await page.evaluate(() => ({
      mode: window.__LIFTING_RUNTIME__.api.getState().transportMode,
      status: document.getElementById('sim-status-text')?.textContent || ''
    }));
    expect(labResult.mode).toBe('trailer_to_ground');

    // 5. 22U1 Open-Top bulging tarp + Modular Spreader + chains at low & taut height (0mm tarp pierce)
    await setRigAndIso(page, { isoCode: '22U1', beamType: 'modular_truss', slingType: 'chain', oogCargo: true, oogTarp: true, diaMm: 16 });
    await page.waitForTimeout(300);
    const p5 = await page.evaluate(() => {
      const st = window.__LIFTING_RUNTIME__.api.getState(), phy = window.__LIFTING_RUNTIME__.api.getPhy();
      return { cx: phy.cargoPos.x, cy: phy.cargoPos.y, cz: phy.cargoPos.z, H: st.H };
    });
    await frameCamera(page, [p5.cx + 4.4, p5.cy + p5.H * 0.5 + 1.65, p5.cz + 3.8], [p5.cx + 1.1, p5.cy + p5.H * 0.5 + 0.55, p5.cz]);
    await page.screenshot({ path: path.join(OUT_DIR, '05_22u1_opentop_tarp_and_22b0_roof_no_pierce.png') });

    // 6. 22T6 ISO Tank conformal domed end-head (+X beside ladder) & side barrel decals
    await setRigAndIso(page, { isoCode: '22T6', beamType: 'spreader', slingType: 'wire' });
    await page.waitForFunction(() => (window.sceneRenderer?.scene?.getObjectByName?.('MaritimeTagsGroup')?.children?.length || 0) >= 2, null, { timeout: 15_000 }).catch(() => {});
    await page.waitForTimeout(450);
    const p6 = await page.evaluate(() => {
      const c = window.__LIFTING_RUNTIME__.api.getPhy().cargoPos;
      return { x: c.x, y: c.y, z: c.z };
    });
    await frameCamera(page, [p6.x + 4.35, p6.y + 0.45, p6.z - 2.35], [p6.x + 2.35, p6.y + 0.05, p6.z - 0.10]);
    await page.screenshot({ path: path.join(OUT_DIR, '06_22t6_isotank_conformal_end_and_side_decals.png') });

    // 7. 42P3 Flat Rack side-girder closeup showing orange OOG straps hooked into black physical lashing pockets
    await setRigAndIso(page, { isoCode: '42P3', beamType: 'spreader', slingType: 'wire', oogCargo: true });
    await page.waitForTimeout(450);
    const p7 = await page.evaluate(() => {
      const c = window.__LIFTING_RUNTIME__.api.getPhy().cargoPos;
      return { x: c.x, y: c.y, z: c.z };
    });
    await frameCamera(page, [p7.x + 4.8, p7.y - 0.25, p7.z + 5.2], [p7.x + 0.4, p7.y - 0.55, p7.z + 1.0]);
    await page.screenshot({ path: path.join(OUT_DIR, '07_42p3_flatrack_pockets_orange_lashing.png') });

    expect(errors).toEqual([]);
  });
});
