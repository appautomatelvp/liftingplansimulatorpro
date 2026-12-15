// @purpose: Kiểm chứng thực chiến v7.3B (1920x1080 Intel Arc): Cửa container quay đuôi moóc, Xích văng 2 nửa mắt hàn, Bung cửa bản lề Container >25° & Vỡ thùng gỗ lộ máy + Reset sạch 100%
import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const OUT_DIR = path.resolve('test-results/v73b_destruction');

async function bootApp(page) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.goto('/app/?aaa_probe=1&lang=en', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => Boolean(window.__LIFTING_RUNTIME__?.api && window.SafeLiftDestructionFx && window.__SAFELIFT_AAA_AUDITOR__), { timeout: 35_000 });
  await page.evaluate(() => {
    document.querySelectorAll('#safelift-splash, #splash-screen, .splash-overlay, #tour-overlay').forEach((el) => el.remove());
    document.getElementById('btn-close-drawer')?.click?.();
    const st = window.__LIFTING_RUNTIME__?.api?.getState?.();
    if (st) { st.demoActive = false; st.cameraFollow = false; }
  });
  await page.waitForTimeout(500);
  return errors;
}

async function captureAtAngle(page, pos, target, outPath) {
  await page.evaluate(([p, t]) => {
    const sr = window.sceneRenderer;
    if (!sr?.camera || !sr?.renderer || !sr?.scene) return;
    const cam = sr.camera.clone();
    cam.aspect = (window.innerWidth || 1920) / Math.max(1, window.innerHeight || 1080);
    cam.position.set(p[0], p[1], p[2]); cam.lookAt(t[0], t[1], t[2]);
    cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
    window.__v73bOrigRender = sr.render.bind(sr);
    sr.render = () => sr.renderer.render(sr.scene, cam);
    sr.renderer.render(sr.scene, cam);
  }, [pos, target]);
  await page.waitForTimeout(40);
  await page.screenshot({ path: outPath });
  await page.evaluate(() => {
    const sr = window.sceneRenderer;
    if (sr && window.__v73bOrigRender) { sr.render = window.__v73bOrigRender; window.__v73bOrigRender = null; }
  });
}

test.describe('SafeLift3D v7.3B — Structured AAA Destruction & Rear Door Verification (1920x1080)', () => {
  test('4 real scenarios: Rear Door on Gooseneck, Chain C-Half-Links, Container Door Burst & Crate Shatter + 100% Reset', async ({ page }) => {
    test.setTimeout(120_000);
    fs.mkdirSync(OUT_DIR, { recursive: true });
    const errors = await bootApp(page);

    // 1. Container 42G1 on GOOSENECK_40FT_HC -> doors face trailer REAR (opposite tractor)
    await page.evaluate(() => {
      const rt = window.__LIFTING_RUNTIME__, st = rt.api.getState();
      window.__ISO_SELECTOR_API__?.applyIsoSelection?.('42G1');
      st.transportMode = 'trailer_to_ground'; st.transportTrailerAId = 'GOOSENECK_40FT_HC'; st.transportTractorAId = null;
      rt.api.rebuildCargoAndRig?.(true); rt.transportPanel?.syncAll?.({ resetCargoPose: true });
    });
    await page.waitForFunction(() => window.sceneRenderer?.scene?.getObjectByName?.('SafeLiftTransportFleetGroup')?.userData?.transportLoaded === true, { timeout: 25_000 });
    await page.waitForTimeout(450);
    const s1 = await page.evaluate(() => {
      const sc = window.sceneRenderer.scene; sc.updateMatrixWorld(true);
      let doorX = null, tcSumX = 0, tcN = 0;
      sc.getObjectByName('Cargo_Payload_Root')?.traverse((o) => { if (doorX == null && /door_right_pivot/i.test(o.name || '')) doorX = +o.matrixWorld.elements[12].toFixed(3); });
      sc.getObjectByName('TransportTractorBody_A')?.traverse((o) => { if (o.isMesh && o.visible) { tcSumX += o.matrixWorld.elements[12]; tcN++; } });
      const aud = window.__SAFELIFT_AAA_AUDITOR__?.auditTrailerCargoSubMeshClearance?.('A');
      return { doorX, tractorX: tcN ? +(tcSumX / tcN).toFixed(3) : null, penY: aud?.maxPenYmm ?? -1, twErr: aud?.maxTwErrMm ?? -1 };
    });
    await captureAtAngle(page, [14.5, 4.8, 12.0], [-0.4, 2.1, 0], path.join(OUT_DIR, 'v73b_trailer_door_rear.png'));
    console.log('[v73B-1] RearDoor:', JSON.stringify(s1));
    expect(s1.doorX).toBeGreaterThan(3.0); expect(s1.tractorX).toBeLessThan(-3.0);
    expect(s1.penY).toBeLessThanOrEqual(2.0); expect(s1.twErr).toBeLessThanOrEqual(5.0);

    // 2. Chain rupture at 3m -> 2 welded C-half-links fly & bounce + upper/lower stubs drop
    await page.evaluate(() => {
      const rt = window.__LIFTING_RUNTIME__, st = rt.api.getState(), phy = rt.api.getPhy();
      st.transportMode = 'none'; rt.transportPanel?.syncAll?.({ resetCargoPose: false });
      window.__ISO_SELECTOR_API__?.applyIsoSelection?.('22G1');
      st.beamType = 'spreader'; st.slingType = 'chain';
      (st.gear?.legs || []).forEach((g) => { if (g) g.type = 'chain'; });
      (st.gear?.uppers || []).forEach((g) => { if (g) g.type = 'chain'; });
      rt.api.rebuildCargoAndRig?.(true); window.resetToInitialPreLiftState?.(); window.SafeLiftUnifiedPhysics?.reset?.();
      rt.api.pretensionRig?.(); for (let i = 0; i < 40; i++) rt.api.stepPhysicsEngine?.(1 / 60);
      if (phy.hookTarget) phy.hookTarget.y += 3.0;
      for (let i = 0; i < 95; i++) rt.api.stepPhysicsEngine?.(1 / 60);
      if (st.gear?.legs?.[0]) st.gear.legs[0].broken = true;
      const c0 = (phy.cables || []).find((c) => c.role === 'leg' && c.index === 0); if (c0) c0.broken = true;
      window.SafeLiftUnifiedPhysics?.cutCable?.(0, 'leg');
      for (let i = 0; i < 16; i++) { rt.api.stepPhysicsEngine?.(1 / 60); window.SafeLiftDestructionFx?.step?.(1 / 60, { state: st, phy, scene: window.sceneRenderer?.scene }); }
      window.sceneRenderer?.render?.();
    });
    const s2 = await page.evaluate(() => {
      const sc = window.sceneRenderer.scene, phy = window.__LIFTING_RUNTIME__.api.getPhy();
      const c0 = (phy.cables || []).find((c) => c.role === 'leg' && c.index === 0);
      const hl = sc.getObjectByName('SafeLiftSlingRuptureDebrisGroup')?.children?.find((ch) => ch.name === 'BrokenChainHalfLink');
      return { diag: window.SafeLiftDestructionFx?.getDiagnostics?.()?.sling, hasBreak: Boolean(c0?.broken), focus: hl ? [+hl.position.x.toFixed(2), +hl.position.y.toFixed(2), +hl.position.z.toFixed(2)] : [2.8, 5.2, 0.8] };
    });
    await captureAtAngle(page, [s2.focus[0] + 2.8, s2.focus[1] + 0.6, s2.focus[2] + 3.4], s2.focus, path.join(OUT_DIR, 'v73b_chain_link_fly.png'));
    const s2Land = await page.evaluate(() => {
      const rt = window.__LIFTING_RUNTIME__, st = rt.api.getState(), phy = rt.api.getPhy();
      for (let i = 0; i < 95; i++) window.SafeLiftDestructionFx?.step?.(1 / 60, { state: st, phy, scene: window.sceneRenderer?.scene });
      return window.SafeLiftDestructionFx?.getDiagnostics?.()?.sling;
    });
    console.log('[v73B-2] ChainRupture:', JSON.stringify({ midAir: s2.diag, landed: s2Land }));
    expect(s2.hasBreak).toBe(true); expect(s2Land.chainHalfLinksCount).toBeGreaterThanOrEqual(2); expect(s2Land.minDebrisY).toBeGreaterThanOrEqual(-0.008);

    // 3. ISO 42G1 drop from 4m -> real Door_Left/Right_Pivot burst > 25 deg + floor minY >= -8mm + fallen lower chains
    await page.evaluate(() => {
      const rt = window.__LIFTING_RUNTIME__, st = rt.api.getState();
      window.resetToInitialPreLiftState?.(); window.__ISO_SELECTOR_API__?.applyIsoSelection?.('42G1');
      st.beamType = 'spreader'; rt.api.rebuildCargoAndRig?.(true); window.resetToInitialPreLiftState?.(); window.SafeLiftUnifiedPhysics?.reset?.();
    });
    await page.waitForFunction(() => Boolean(window.SafeLiftUnifiedPhysics?.getDiagnostics?.()?.warmReady), null, { timeout: 5000 }).catch(() => {});
    await page.evaluate(() => {
      const rt = window.__LIFTING_RUNTIME__, st = rt.api.getState(), phy = rt.api.getPhy();
      rt.api.pretensionRig?.(); for (let i = 0; i < 40; i++) rt.api.stepPhysicsEngine?.(1 / 60);
      if (phy.hookTarget) phy.hookTarget.y += 4.0;
      for (let i = 0; i < 120; i++) { rt.api.stepPhysicsEngine?.(1 / 60); window.SafeLiftDestructionFx?.step?.(1 / 60, { state: st, phy, scene: window.sceneRenderer?.scene }); }
      (st.gear?.legs || []).forEach((g, i) => { if (g) g.broken = true; window.SafeLiftUnifiedPhysics?.cutCable?.(i, 'leg'); });
      (phy.cables || []).forEach((c) => { if (c.role === 'leg') c.broken = true; });
      for (let i = 0; i < 120; i++) { rt.api.stepPhysicsEngine?.(1 / 60); window.SafeLiftDestructionFx?.step?.(1 / 60, { state: st, phy, scene: window.sceneRenderer?.scene }); }
      rt.api.updateSceneAndTelemetry?.(); window.sceneRenderer?.render?.();
    });
    await captureAtAngle(page, [11.8, 3.4, 5.4], [5.8, 1.4, 0], path.join(OUT_DIR, 'v73b_container_doors_burst.png'));
    const s3 = await page.evaluate(() => {
      const rt = window.__LIFTING_RUNTIME__, st = rt.api.getState(), phy = rt.api.getPhy();
      const roofY = Number(phy?.cargoPos?.y || 1.3) + (Number(st?.H) || 2.591) * 0.5;
      let maxLowerTipY = -99, maxRenderedLowerY = -99;
      (phy?.cables || []).forEach((c) => {
        if (!c?.broken || c.role !== 'leg') return;
        const pts = c.unifiedWhipLowerPts;
        const tipY = pts?.length ? pts[pts.length - 1].y : (c.break?.tipL?.y ?? -99);
        if (tipY > maxLowerTipY) maxLowerTipY = tipY;
      });
      const chainDiag = [];
      window.sceneRenderer?.scene?.traverse?.((o) => {
        if (o?.visible && o.name === 'Chain_Sling') {
          const im = o.children.find((ch) => ch.isInstancedMesh && ch.count > 0);
          if (im?.instanceMatrix?.array) {
            const ys = [];
            for (let k = 0; k < im.count; k++) ys.push(+im.instanceMatrix.array[k * 16 + 13].toFixed(2));
            const maxY = Math.max(...ys), minY = Math.min(...ys);
            chainDiag.push({ n: im.count, y0: ys[0], yN: ys[ys.length - 1], minY, maxY });
            if (minY < roofY + 0.5 && maxY > maxRenderedLowerY) maxRenderedLowerY = maxY;
          }
        }
      });
      return { doors: window.SafeLiftDestructionFx?.getDiagnostics?.()?.doors, cargoMinY: +(Number(phy?.cargoPos?.y || 0) - (Number(st?.H) || 2.591) * 0.5).toFixed(4), roofY: +roofY.toFixed(3), maxLowerTipY: +maxLowerTipY.toFixed(3), maxRenderedLowerY: +maxRenderedLowerY.toFixed(3), unifiedCtrl: Boolean(window.SafeLiftUnifiedPhysics?.isControlling?.()), chainDiag };
    });
    console.log('[v73B-3] DoorBurst:', JSON.stringify(s3));
    expect(s3.doors.burst).toBe(true); expect(s3.doors.maxDoorAngleDeg).toBeGreaterThan(25); expect(s3.cargoMinY).toBeGreaterThanOrEqual(-0.008);
    expect(s3.maxLowerTipY).toBeLessThanOrEqual(s3.roofY + 0.35);
    expect(s3.maxRenderedLowerY).toBeGreaterThan(0);
    expect(s3.maxRenderedLowerY).toBeLessThanOrEqual(s3.roofY + 0.35);

    // 4. Wooden Crate drop from 3.5m -> >= 8 wood planks + internal machinery revealed + 100% Reset heal
    await page.evaluate(() => {
      const rt = window.__LIFTING_RUNTIME__, st = rt.api.getState(), phy = rt.api.getPhy();
      window.resetToInitialPreLiftState?.();
      st.cargoType = 'crate'; st.isoCode = ''; st.L = 4.0; st.W = 2.2; st.H = 2.0; st.weight = 4.5; st.beamType = 'none';
      rt.api.rebuildCargoAndRig?.(true); window.resetToInitialPreLiftState?.(); window.SafeLiftUnifiedPhysics?.reset?.();
      rt.api.pretensionRig?.(); for (let i = 0; i < 35; i++) rt.api.stepPhysicsEngine?.(1 / 60);
      if (phy.hookTarget) phy.hookTarget.y += 3.5;
      for (let i = 0; i < 110; i++) { rt.api.stepPhysicsEngine?.(1 / 60); window.SafeLiftDestructionFx?.step?.(1 / 60, { state: st, phy, scene: window.sceneRenderer?.scene }); }
      (st.gear?.legs || []).forEach((g, i) => { if (g) g.broken = true; window.SafeLiftUnifiedPhysics?.cutCable?.(i, 'leg'); });
      (phy.cables || []).forEach((c) => { if (c.role === 'leg') c.broken = true; });
      for (let i = 0; i < 115; i++) { rt.api.stepPhysicsEngine?.(1 / 60); window.SafeLiftDestructionFx?.step?.(1 / 60, { state: st, phy, scene: window.sceneRenderer?.scene }); }
      window.sceneRenderer?.render?.();
    });
    const s4 = await page.evaluate(() => {
      const sc = window.sceneRenderer.scene; sc.updateMatrixWorld(true);
      const shackleYs = [];
      for (let i = 1; i <= 4; i++) {
        const sh = sc.getObjectByName(`Shackle_Hardware_LP${i}`);
        if (sh?.visible) shackleYs.push(+sh.matrixWorld.elements[13].toFixed(3));
      }
      return { ...window.SafeLiftDestructionFx?.getDiagnostics?.()?.crate, shackleYs, maxShackleY: shackleYs.length ? Math.max(...shackleYs) : 0 };
    });
    await captureAtAngle(page, [6.4, 3.1, 6.4], [0, 0.85, 0], path.join(OUT_DIR, 'v73b_crate_shatter.png'));
    console.log('[v73B-4] CrateShatter:', JSON.stringify(s4));
    expect(s4.shattered).toBe(true); expect(s4.plankCount).toBeGreaterThanOrEqual(8); expect(s4.internalCargoRevealed).toBe(true);
    expect(s4.minPlankY).toBeGreaterThanOrEqual(-0.008); expect(s4.internalMinY).toBeGreaterThanOrEqual(-0.008);
    expect(s4.maxShackleY).toBeLessThanOrEqual(0.45);

    const afterReset = await page.evaluate(() => { window.resetToInitialPreLiftState?.(); window.sceneRenderer?.render?.(); return window.SafeLiftDestructionFx?.getDiagnostics?.(); });
    console.log('[v73B-Reset]', JSON.stringify(afterReset));
    expect(afterReset.sling.chainHalfLinksCount).toBe(0); expect(afterReset.doors.burst).toBe(false); expect(afterReset.doors.maxDoorAngleDeg).toBe(0);
    expect(afterReset.crate.shattered).toBe(false); expect(afterReset.crate.plankCount).toBe(0); expect(afterReset.crate.internalCargoRevealed).toBe(false);
    expect(errors).toEqual([]);
  });
});
