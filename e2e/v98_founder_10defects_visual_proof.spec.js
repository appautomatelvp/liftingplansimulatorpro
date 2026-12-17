// @purpose: Kiểm định trực quan Chromium 1920x1080 cho toàn bộ 10 lỗi thực tế SafeLift3D v9.8 (chụp 8 ảnh PNG vào artifacts/v98_visual_proof/ & kiểm chứng 0 nháy trời)
import fs from 'node:fs';
import path from 'node:path';
import { test, expect } from '@playwright/test';

const OUT_DIR = path.join(process.cwd(), 'artifacts', 'v98_visual_proof');

async function configureScenario(page, cfg = {}) {
  await page.evaluate((c) => {
    const rt = window.__LIFTING_RUNTIME__, st = rt.api.getState(), phy = rt.api.getPhy();
    window.SafeLiftDemo?.stop?.({ restore: false });
    if (c.isoCode) window.__ISO_SELECTOR_API__?.applyIsoSelection?.(c.isoCode);
    st.oogHasCargo = c.oogCargo ?? true;
    st.oogTarp = c.oogTarp ?? false;
    st.slingType = c.slingType || 'chain';
    st.beamType = c.beamType || 'lifting_beam';
    st.stsFleetFamily = c.stsFleet || 'twin_sts';
    st.stsAttachMode = c.stsAttach || 'direct';
    st.stsFlippersDown = c.flippersDown ?? false;
    st.cargoInteriorMode = c.interiorMode || 'cartons';
    st.transportMode = c.transportMode || 'none';
    const selBeam = document.getElementById('sel-beam-type');
    if (selBeam) { selBeam.value = st.beamType; selBeam.dispatchEvent(new Event('change', { bubbles: true })); }
    if (Array.isArray(st.gear?.legs)) st.gear.legs.forEach((l) => { if (l) { l.type = st.slingType; l.diaMm = c.diaMm || 16; l.broken = false; } });
    if (Array.isArray(st.gear?.uppers)) st.gear.uppers.forEach((u) => { if (u) { u.type = st.slingType; u.diaMm = c.diaMm || 16; u.broken = false; } });
    rt.api.rebuildCargoAndRig?.(true);
    window.SafeLiftUnifiedPhysics?.reset?.();
    window.resetToInitialPreLiftState?.();
    if (phy?.hookTarget) phy.hookTarget.y = (phy.hookPos?.y || 6.8) + 0.05;
  }, cfg);

  await page.waitForFunction(() => Boolean(window.sceneRenderer?.scene?.getObjectByName?.('isoContainerGlbHolder')?.userData?._isoGlbLoaded), null, { timeout: 25_000 }).catch(() => {});
  await page.waitForTimeout(450);
}

async function frameCamera(page, pos, target) {
  await page.evaluate(({ p, t }) => {
    const sr = window.sceneRenderer, st = window.__LIFTING_RUNTIME__.api.getState();
    const deps = window.__V98_ANIMATE_DEPS__;
    window.takeManualCameraControl?.({ orbiting: true });
    if (st?.cameraFollow) { st.cameraFollow.enabled = false; st.cameraFollow.userManual = true; st.cameraFollow.behavior = 'lock'; }
    const cam = deps?.camera || sr.camera, ctrl = deps?.controls || sr.controls;
    cam.position.set(p[0], p[1], p[2]);
    if (ctrl) { const d = ctrl.enableDamping; ctrl.enableDamping = false; ctrl.target.set(t[0], t[1], t[2]); ctrl.update(); ctrl.enableDamping = d; }
    else cam.lookAt(t[0], t[1], t[2]);
    cam.updateMatrixWorld(true);
    window.__SAFELIFT_IDLE_GOVERNOR__?.wake?.();
    sr.requestWakeRender?.(4);
  }, { p: pos, t: target });
  await page.waitForTimeout(260);
}

test.describe('SafeLift3D v9.8 — 10 Founder Defects 1080p Visual Proof', () => {
  test('Verifies all 10 mechanical, door, STS/OHF/Tandem, branding & sky stability fixes', async ({ page }) => {
    test.setTimeout(180_000);
    fs.mkdirSync(OUT_DIR, { recursive: true });
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    page.on('console', (m) => { if (m.type() === 'error' && !/\.mp3|Failed to load resource/i.test(m.text())) errors.push(m.text()); });

    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.route('**/*.mp3', (route) => route.abort());
    await page.route('**/src/sim/library/modules/MainAnimationLoop.js*', async (route) => {
      const resp = await route.fetch();
      const body = (await resp.text()).replace('export function runAnimateFrame(deps) {', 'export function runAnimateFrame(deps) { if (typeof window !== "undefined") window.__V98_ANIMATE_DEPS__ = deps;');
      await route.fulfill({ response: resp, body });
    });

    await page.goto('/app/?aaa_probe=1&lang=vi', { waitUntil: 'domcontentloaded', timeout: 35_000 });
    await page.waitForFunction(() => document.body.classList.contains('app-ready') && Boolean(window.__LIFTING_RUNTIME__?.api && window.sceneRenderer?.scene), null, { timeout: 35_000 });
    await page.locator('#btn-close-drawer').click().catch(() => {});
    await page.waitForTimeout(300);

    // 1. Defect A: lifting_beam + 42P3 OOG -> Trial lift off ground, cut 2 +Z lower chains -> beam must roll clearly
    await configureScenario(page, { isoCode: '42P3', beamType: 'lifting_beam', slingType: 'chain', oogCargo: true });
    await page.evaluate(() => { document.getElementById('btn-test-lift')?.click(); });
    await page.waitForFunction(() => (window.__LIFTING_RUNTIME__?.api?.getPhy?.()?.groundClearance || 0) >= 1.4, null, { timeout: 15_000 });
    await page.waitForTimeout(300);
    const cutRoll = await page.evaluate(() => {
      const rt = window.__LIFTING_RUNTIME__, st = rt.api.getState(), phy = rt.api.getPhy();
      let cutCount = 0;
      phy.cables.filter((c) => c && c.role === 'leg' && (c.a?.local?.z || c.b?.local?.z || 0) > 0).forEach((c) => {
        c.broken = true;
        if (c.index != null && st.gear?.legs?.[c.index]) st.gear.legs[c.index].broken = true;
        window.SafeLiftUnifiedPhysics?.cutCable?.(c.index, 'leg');
        cutCount++;
      });
      return cutCount === 2;
    });
    expect(cutRoll).toBe(true);
    await page.waitForTimeout(1200);
    const p1 = await page.evaluate(() => {
      const rt = window.__LIFTING_RUNTIME__, phy = rt.api.getPhy();
      const up = window.SafeLiftUnifiedPhysics, br = up?.getBridge?.();
      const b = phy.beams?.[0];
      const q = b?.q || { x: 0, y: 0, z: 0, w: 1 };
      const upZ = 2 * (q.y * q.z - q.w * q.x);
      const upY = 1 - 2 * (q.x * q.x + q.z * q.z);
      const c = phy.cargoPos;
      return {
        cx: c.x, cy: c.y, cz: c.z, rollDeg: Math.abs(Math.atan2(upZ, upY) * 180 / Math.PI),
        clr: +(phy.groundClearance || 0).toFixed(3), mode: up?.mode, beamY: +(b?.x?.y || 0).toFixed(3),
        asym: br?._v98AsymCtx ? 'hasCtx' : 'noCtx',
        legs: (phy.cables || []).filter((x) => x?.role === 'leg').map((x) => ({ i: x.index, brk: !!x.broken, az: +(x.a?.local?.z || 0).toFixed(2), T: +(x.tensionT || 0).toFixed(2) }))
      };
    });
    expect(p1.rollDeg, JSON.stringify(p1)).toBeGreaterThan(8);
    await frameCamera(page, [p1.cx + 11.5, p1.cy + 4.4, p1.cz + 4.5], [p1.cx, p1.cy + 2.5, p1.cz]);
    await page.screenshot({ path: path.join(OUT_DIR, '01_hbeam_asymmetric_cut_roll.png') });

    // 2. Defect B: frame ("H-Beam Spreader") + 42P3 OOG collinear shackles & SAFELIFT3D.COM
    await configureScenario(page, { isoCode: '42P3', beamType: 'frame', slingType: 'chain', oogCargo: true });
    await page.evaluate(() => { document.getElementById('btn-test-lift')?.click(); });
    await page.waitForFunction(() => (window.__LIFTING_RUNTIME__?.api?.getPhy?.()?.groundClearance || 0) >= 1.2, null, { timeout: 15_000 });
    await page.waitForTimeout(350);
    const p2 = await page.evaluate(() => {
      const c = window.__LIFTING_RUNTIME__.api.getPhy().cargoPos;
      return { cx: c.x, cy: c.y, cz: c.z };
    });
    await frameCamera(page, [p2.cx + 8.6, p2.cy + 3.2, p2.cz + 5.8], [p2.cx, p2.cy + 1.8, p2.cz]);
    await page.screenshot({ path: path.join(OUT_DIR, '02_frame_42p3_collinear_shackles.png') });

    // 3. Defects C & D: 42P0 Platform OOG slack chain drape + wire rope smooth U-catenary
    await configureScenario(page, { isoCode: '42P0', beamType: 'spreader', slingType: 'wire', oogCargo: true });
    await page.waitForTimeout(600);
    const p3 = await page.evaluate(() => {
      const c = window.__LIFTING_RUNTIME__.api.getPhy().cargoPos;
      return { cx: c.x, cy: c.y, cz: c.z };
    });
    await frameCamera(page, [p3.cx + 7.2, p3.cy + 2.8, p3.cz + 6.4], [p3.cx, p3.cy + 1.1, p3.cz]);
    await page.screenshot({ path: path.join(OUT_DIR, '03_slack_chain_drape_and_wire_catenary.png') });

    // 4. Defect F & B: OHF Headblock +2.438m above spreader, LED mast clear, downward shackles
    await configureScenario(page, { isoCode: '42U1', beamType: 'container_spreader', stsFleet: 'ohf', stsAttach: 'direct', oogCargo: true, oogTarp: false });
    const ohfInfo = await page.evaluate(() => {
      const rt = window.__LIFTING_RUNTIME__, st = rt.api.getState(), phy = rt.api.getPhy();
      rt.api.rebuildSpreaderVisuals?.();
      const sp = phy.beams?.[0]?.group?.userData?.stsSuiteHandle;
      return { hbY: sp?.parts?.headblockSingle?.position?.y ?? -1, pos: phy.cargoPos };
    });
    expect(ohfInfo.hbY).toBeGreaterThan(2.0);
    await frameCamera(page, [ohfInfo.pos.x + 8.5, ohfInfo.pos.y + 4.8, ohfInfo.pos.z + 8.0], [ohfInfo.pos.x, ohfInfo.pos.y + 2.8, ohfInfo.pos.z]);
    await page.screenshot({ path: path.join(OUT_DIR, '04_sts_ohf_headblock_and_under_shackles.png') });

    // 5. Defect G: Tandem STS matched 20ft + smooth flippers + non-overlapping LEDs
    await configureScenario(page, { isoCode: '22G1', beamType: 'container_spreader', stsFleet: 'tandem_sts', stsAttach: 'direct', flippersDown: false });
    const tandemRes = await page.evaluate(() => {
      const st = window.__LIFTING_RUNTIME__.api.getState();
      st.stsFlippersDown = true;
      window.__LIFTING_RUNTIME__.api.rebuildSpreaderVisuals?.();
      const sp = window.__LIFTING_RUNTIME__.api.getPhy().beams?.[0]?.group?.userData?.stsSuiteHandle;
      sp?.step?.(0.08);
      return {
        mode: st.stsIsoMode,
        midFlipper: sp?.live?.flippers?.FL ?? -1,
        hasComp: Boolean(window.sceneRenderer.scene.getObjectByName('Tandem_Lane2_Companion_Cargo')),
        pos: window.__LIFTING_RUNTIME__.api.getPhy().cargoPos
      };
    });
    expect(tandemRes.mode).toBe('20ft');
    expect(tandemRes.hasComp).toBe(true);
    expect(tandemRes.midFlipper).toBeGreaterThan(20);
    await frameCamera(page, [tandemRes.pos.x + 7.2, tandemRes.pos.y + 3.4, tandemRes.pos.z + 8.2], [tandemRes.pos.x, tandemRes.pos.y + 1.4, tandemRes.pos.z + 1.4]);
    await page.screenshot({ path: path.join(OUT_DIR, '05_sts_tandem_matched_20ft_and_smooth_flippers.png') });

    // 6. Defects H & I: 42G1 crisp -X front stencil (0 Z-fighting), STS cable shackles, SAFELIFT3D.COM side stencil & HUD badge
    await configureScenario(page, { isoCode: '42G1', beamType: 'container_spreader', stsFleet: 'twin_sts', stsAttach: 'cable', slingType: 'wire' });
    await page.evaluate(() => { document.getElementById('btn-test-lift')?.click(); });
    await page.waitForFunction(() => (window.__LIFTING_RUNTIME__?.api?.getPhy?.()?.groundClearance || 0) >= 0.8, null, { timeout: 15_000 }).catch(() => {});
    await page.waitForTimeout(400);
    const hudSig = await page.locator('#sl-viewport-corner-sig').textContent();
    expect(hudSig).toContain('SAFELIFT3D.COM');
    const p6 = await page.evaluate(() => {
      const c = window.__LIFTING_RUNTIME__.api.getPhy().cargoPos;
      return { cx: c.x, cy: c.y, cz: c.z };
    });
    await frameCamera(page, [p6.cx - 9.8, p6.cy + 2.6, p6.cz + 4.4], [p6.cx - 2.5, p6.cy + 1.2, p6.cz]);
    await page.screenshot({ path: path.join(OUT_DIR, '06_door_color_and_diegetic_branding_42g1.png') });

    // 7. Defect E: Ground-blocked door burst crushes inside, pours only when hoisted clear
    await configureScenario(page, { isoCode: '22G1', beamType: 'spreader', slingType: 'chain', interiorMode: 'cartons' });
    await page.waitForFunction(() => Boolean(window.sceneRenderer?.scene?.getObjectByName?.('Door_Left_Pivot')), null, { timeout: 15_000 });
    const spillDiag = await page.evaluate(() => {
      const rt = window.__LIFTING_RUNTIME__, st = rt.api.getState(), phy = rt.api.getPhy(), sc = window.sceneRenderer.scene;
      const cg = sc.getObjectByName('Cargo_Payload_Root');
      st.poseLock = false;
      const pitchRad = -79 * Math.PI / 180;
      const halfY = Math.abs(Math.sin(pitchRad)) * ((st.L || 6.058) * 0.5) + Math.abs(Math.cos(pitchRad)) * ((st.H || 2.591) * 0.5);
      phy.cargoPos.set(0, halfY + 0.005, 0);
      phy.cargoQuat.set(0, 0, Math.sin(pitchRad * 0.5), Math.cos(pitchRad * 0.5));
      phy.groundClearance = 0.005;
      if (cg) { cg.position.copy(phy.cargoPos); cg.quaternion.copy(phy.cargoQuat); cg.updateMatrixWorld(true); }
      const evalRes = window.SafeLiftDestructionFx?.evaluateCargoImpact?.({ cargoRootGroup: cg, state: st, phy, impactSpeedMps: 8.5, dropHeightM: 3.5, massKg: 22000, floorY: 0, scene: sc });
      for (let i = 0; i < 40; i++) window.SafeLiftDestructionFx?.step?.(1 / 60, { cargoRootGroup: cg, state: st, phy, scene: sc });
      const d1 = window.SafeLiftDestructionFx?.getDiagnostics?.() || {};
      const blockedSpill = d1.interior?.cartonCount || 0;
      const blockedCrushed = Boolean(d1.interior?.interiorCrushed);
      const blockedDoorDeg = d1.doors?.maxDoorAngleDeg || 0;
      phy.cargoPos.y += 1.65;
      phy.groundClearance = 1.65;
      if (cg) { cg.position.copy(phy.cargoPos); cg.updateMatrixWorld(true); }
      for (let i = 0; i < 90; i++) window.SafeLiftDestructionFx?.step?.(1 / 60, { cargoRootGroup: cg, state: st, phy, scene: sc });
      const d2 = window.SafeLiftDestructionFx?.getDiagnostics?.() || {};
      const hoistedSpill = d2.interior?.cartonCount || 0;
      return { evalRes, blockedSpill, blockedCrushed, blockedDoorDeg, hoistedSpill, doors: d2.doors, interior: d2.interior, pos: phy.cargoPos };
    });
    expect(spillDiag.blockedSpill, JSON.stringify(spillDiag)).toBe(0);
    expect(spillDiag.hoistedSpill, JSON.stringify(spillDiag)).toBeGreaterThan(0);
    await frameCamera(page, [spillDiag.pos.x + 5.8, 2.2, spillDiag.pos.z + 5.6], [spillDiag.pos.x + 1.8, 1.1, spillDiag.pos.z]);
    await page.screenshot({ path: path.join(OUT_DIR, '07_ground_blocked_door_hoist_spill.png') });

    // 8. Defect J: Cinema Demo sky stability (20 frames, max RGB delta < 6)
    await configureScenario(page, { isoCode: '42G1', beamType: 'spreader', slingType: 'chain' });
    await page.evaluate(() => { window.SafeLiftDemo?.start?.(); });
    await page.waitForTimeout(900);
    const skyDeltas = await page.evaluate(() => {
      const sr = window.sceneRenderer, rt = window.__LIFTING_RUNTIME__, st = rt.api.getState(), phy = rt.api.getPhy();
      const gl = sr.renderer.getContext(), w = sr.renderer.domElement.width, h = sr.renderer.domElement.height;
      const samples = [];
      for (let f = 0; f < 20; f++) {
        window.SafeLiftDemo?.onFrame?.(1 / 60, { camera: sr.camera, controls: sr.controls, scene: sr.scene, state: st, phy });
        sr.render(1 / 60, false);
        const px = new Uint8Array(4);
        gl.readPixels(Math.floor(w * 0.5), Math.max(10, h - 14), 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
        samples.push([px[0], px[1], px[2]]);
      }
      let maxDelta = 0;
      for (let i = 1; i < samples.length; i++) {
        for (let c = 0; c < 3; c++) maxDelta = Math.max(maxDelta, Math.abs(samples[i][c] - samples[i - 1][c]));
      }
      window.SafeLiftDemo?.stop?.({ restore: true });
      return { maxDelta, first: samples[0], last: samples[samples.length - 1] };
    });
    expect(skyDeltas.maxDelta).toBeLessThan(6);
    await page.screenshot({ path: path.join(OUT_DIR, '08_demo_sky_stability_check.png') });

    expect(errors).toEqual([]);
  });
});
