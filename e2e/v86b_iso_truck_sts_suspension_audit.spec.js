// @purpose: Kiểm định 3D thực tế 1920x1080 cho 4 sửa lỗi v8.6B: đầu kéo nguyên khối, STS không mất nét sau rebuild, Twin-Lift & 12-lock Flatbed khớp 0mm, giảm xóc moóc 3-DOF sống
import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const OUT_DIR = path.resolve('artifacts/v86b_audit');

async function setCamera(page, pos, target) {
  await page.evaluate(({ p, t }) => {
    const cam = window.sceneRenderer?.camera;
    const ctrl = window.sceneRenderer?.controls;
    if (cam) cam.position.set(p[0], p[1], p[2]);
    if (ctrl) { ctrl.target.set(t[0], t[1], t[2]); ctrl.update(); }
    window.sceneRenderer?.render?.();
  }, { p: pos, t: target });
  await page.waitForTimeout(260);
}

test('v8.6B Visual & Geometric Audit (1920x1080): Solid Tractor, Solid STS, ISO Twin-Lift & Flatbed Pockets, Live 3-DOF Suspension', async ({ page }) => {
  test.setTimeout(90_000);
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));

  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.goto('/app/?aaa_probe=1&cargo=iso40&iso=42G1&beam=container_spreader&stsFleet=twin_sts', { waitUntil: 'domcontentloaded', timeout: 30_000 });
  await page.waitForFunction(() => document.body.classList.contains('app-ready') && Boolean(window.__LIFTING_RUNTIME__?.api && window.sceneRenderer?.scene), null, { timeout: 35_000 });
  await page.locator('#btn-close-drawer').click().catch(() => {});
  await page.waitForTimeout(450);

  // 1) Mount 2x FLATBED_STD_40FT (trailer_to_trailer) + switch STS Spreader 40ft -> Twin-Lift 2x20ft x3 cycles!
  await page.evaluate(() => {
    const rt = window.__LIFTING_RUNTIME__;
    const st = rt.api.getState();
    st.weight = 26;
    st.transportMode = 'trailer_to_trailer';
    st.transportTrailerAId = 'FLATBED_STD_40FT';
    st.transportTrailerBId = 'FLATBED_STD_40FT';
    st.transportTractorAId = '04_VN_ASIA_CABOVER_6X4_HEAVY';
    st.transportTractorBId = '04_VN_ASIA_CABOVER_6X4_HEAVY';
    rt.transportPanel?.syncAll?.({ resetCargoPose: true });
  });

  await page.waitForFunction(() => {
    const f = window.sceneRenderer?.scene?.getObjectByName?.('SafeLiftTransportFleetGroup');
    return Boolean(f?.userData?.transportLoaded && f?.getObjectByName?.('TransportTractorBody_A')?.children?.length);
  }, null, { timeout: 25_000 });
  await page.waitForTimeout(400);

  // Stress-test 4 STS rebuild cycles via the real Smart Dock / selector (40ft -> 45ft -> 2x20ft -> 20ft -> 40ft -> 45ft -> 2x20ft)
  await page.evaluate(() => {
    const sel = document.getElementById('sts-fleet-cad-select');
    const modes = ['40ft', '2x20ft_sep', '40ft', '2x20ft_sep'];
    for (const m of modes) {
      if (sel) {
        sel.value = m;
        sel.dispatchEvent(new Event('change', { bubbles: true }));
      } else {
        const btn = document.querySelector('[data-smart-cycle="sts-size"]');
        if (btn) btn.click();
      }
    }
    const st = window.__LIFTING_RUNTIME__.api.getState();
    st.stsTwinLift = true;
    st.stsIsoMode = '2x20ft_sep';
    window.rebuildCargoAndRig?.();
    window.rebuildSpreaderVisuals?.();
    window.resetToInitialPreLiftState?.();
  });
  await page.waitForTimeout(550);

  const audit1 = await page.evaluate(() => {
    const sc = window.sceneRenderer.scene;
    const st = window.__LIFTING_RUNTIME__.api.getState();
    sc.updateMatrixWorld(true);
    const fg = sc.getObjectByName('SafeLiftTransportFleetGroup');
    const tcA = fg?.getObjectByName('TransportTractorBody_A');
    let tractorRearMaxY = 0;
    tcA?.traverse((o) => {
      if (!o.isMesh || !o.visible || !o.geometry) return;
      if (/low_r|fw_mid/i.test(o.name || '')) {
        if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
        const b = o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld);
        tractorRearMaxY = Math.max(tractorRearMaxY, b.max.y);
      }
    });

    let stsValidMeshCount = 0, stsZeroVertCount = 0, stsMinY = Infinity, stsMaxY = -Infinity;
    sc.traverse((o) => {
      if (!o.isMesh || !o.visible || o.userData?.memberId !== 'spreader_main') return;
      const cnt = o.geometry?.attributes?.position?.count || 0;
      if (cnt > 0) {
        stsValidMeshCount++;
        if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
        const b = o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld);
        stsMinY = Math.min(stsMinY, b.min.y); stsMaxY = Math.max(stsMaxY, b.max.y);
      } else stsZeroVertCount++;
    });

    const trB = fg?.getObjectByName('TransportTrailerBody_B');
    const markersB = trB?.getObjectByName('TwistlockMarkers_B');
    let deckMinX = Infinity, deckMaxX = -Infinity;
    trB?.traverse((o) => {
      if (!o.isMesh || !o.visible || o.userData?.isTwistlockHardware) return;
      if (/DiamondPlate|deck/i.test(`${o.name} ${o.material?.name || ''}`)) {
        if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
        const b = o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld);
        deckMinX = Math.min(deckMinX, b.min.x); deckMaxX = Math.max(deckMaxX, b.max.x);
      }
    });
    const lockPositions = [];
    markersB?.children?.forEach((ch) => {
      const wp = ch.getWorldPosition(ch.position.clone());
      lockPositions.push({ name: ch.name, x: +wp.x.toFixed(4), y: +wp.y.toFixed(4), z: +wp.z.toFixed(4) });
    });
    const outOfDeckLocks = lockPositions.filter((lp) => Number.isFinite(deckMinX) && (lp.x < deckMinX - 0.02 || lp.x > deckMaxX + 0.02));

    return {
      beamType: st.beamType,
      stsIsoMode: st.stsIsoMode,
      tractorRearMaxY: +tractorRearMaxY.toFixed(3),
      stsValidMeshCount,
      stsZeroVertCount,
      stsMainHeight: Number.isFinite(stsMinY) ? +(stsMaxY - stsMinY).toFixed(3) : 0,
      lockCountB: lockPositions.length,
      deckMinX: Number.isFinite(deckMinX) ? +deckMinX.toFixed(3) : null,
      deckMaxX: Number.isFinite(deckMaxX) ? +deckMaxX.toFixed(3) : null,
      outOfDeckLockCount: outOfDeckLocks.length
    };
  });

  // Shot 1: Unobstructed Tractor A rear coupling side view (-X tractor side, -Z opposite to Rig B)
  await setCamera(page, [-8.8, 2.0, -7.2], [-6.8, 1.0, 0]);
  await page.screenshot({ path: path.join(OUT_DIR, '01_tractor_rear_coupling.png') });

  // Shot 2: Full STS Twin-Lift 2x20ft on 40ft Flatbed side view (matching Founder Screenshot 2!)
  await setCamera(page, [1.5, 4.0, -18.5], [1.0, 2.6, 0]);
  await page.screenshot({ path: path.join(OUT_DIR, '02_sts_twin20_solid_and_aligned.png') });

  // Shot 3: Top-down angle on empty FLATBED_STD_40FT Rig B (matching Founder Screenshot 3!)
  await setCamera(page, [-1.5, 10.5, 14.5], [0.0, 1.4, 5.2]);
  await page.screenshot({ path: path.join(OUT_DIR, '03_flatbed_topdown_pockets.png') });

  // 2) Verify Live 3-DOF Trailer Suspension Sag & Rebound during REAL user Hoist & Set-down (2x hoist speed)
  await page.evaluate(() => {
    window.__SAFELIFT_TWISTLOCK_INTERLOCK__?.setAllRigLocks?.(false);
    window.__LIFTING_RUNTIME__.api.getState().hoistSpeedScale = 2.0;
  });
  const loadedY = await page.evaluate(async () => {
    const fg = window.sceneRenderer.scene.getObjectByName('SafeLiftTransportFleetGroup');
    const rigA = fg?.userData?.suspensionRigs?.A;
    await new Promise((r) => setTimeout(r, 350));
    return { y: +rigA.chassisSprungGroup.position.y.toFixed(4), wy: +rigA.wheelsAxlesGroup.position.y.toFixed(4) };
  });

  // Hold real UI Hoist button (#btn-hoist-up pointerdown -> pointerup) to lift container >= 0.6m off Trailer A
  await page.locator('#btn-hoist-up').dispatchEvent('pointerdown', { pointerId: 1 });
  await page.waitForFunction(() => (window.__LIFTING_RUNTIME__?.api?.getPhy?.()?.groundClearance || 0) >= 0.6, null, { timeout: 12_000 });
  await page.locator('#btn-hoist-up').dispatchEvent('pointerup', { pointerId: 1 });
  await page.waitForTimeout(1300);
  const unloadedState = await page.evaluate(() => {
    const fg = window.sceneRenderer.scene.getObjectByName('SafeLiftTransportFleetGroup');
    const rigA = fg?.userData?.suspensionRigs?.A;
    const phy = window.__LIFTING_RUNTIME__.api.getPhy();
    return {
      y: +rigA.chassisSprungGroup.position.y.toFixed(4),
      clearance: +(phy.groundClearance || 0).toFixed(3),
      wy: +rigA.wheelsAxlesGroup.position.y.toFixed(4)
    };
  });

  // Set eccentric CoG + click real UI Set down (#btn-reset-initial) -> smooth landing & frame-by-frame twistlock bolster weld check!
  await page.evaluate(() => {
    window.__LIFTING_RUNTIME__.api.getState().cogX = 0.95;
    const fg = window.sceneRenderer.scene.getObjectByName('SafeLiftTransportFleetGroup');
    const rigA = fg?.userData?.suspensionRigs?.A, markers = fg?.getObjectByName('TransportRig_A')?.getObjectByName('TwistlockMarkers_A');
    const probe = { active: true, maxDriftM: 0, frames: 0, samples: [] };
    if (rigA && markers?.children?.length) {
      const sprung = rigA.chassisSprungGroup;
      const anchors = markers.children.map((u) => {
        const wp = u.getWorldPosition(u.position.clone());
        return sprung.worldToLocal(wp.clone());
      });
      const sample = () => {
        if (!probe.active) return;
        window.sceneRenderer.scene.updateMatrixWorld(true);
        const vTmp = anchors[0].clone();
        markers.children.forEach((u, i) => {
          const lockY = u.getWorldPosition(vTmp.clone()).y;
          const bolY = sprung.localToWorld(anchors[i].clone()).y;
          probe.maxDriftM = Math.max(probe.maxDriftM, Math.abs(lockY - bolY));
        });
        probe.frames++;
        requestAnimationFrame(sample);
      };
      requestAnimationFrame(sample);
    }
    window.__v86bTwDriftProbe = probe;
  });
  await page.locator('#btn-reset-initial').click();
  await page.waitForFunction(() => {
    const gc = Number(window.__LIFTING_RUNTIME__?.api?.getPhy?.()?.groundClearance);
    return Number.isFinite(gc) && gc <= 0.02;
  }, null, { timeout: 25_000 });
  await page.waitForTimeout(1200);
  const pressedState = await page.evaluate(() => {
    const p = window.__v86bTwDriftProbe;
    if (p) p.active = false;
    const fg = window.sceneRenderer.scene.getObjectByName('SafeLiftTransportFleetGroup');
    const rigA = fg?.userData?.suspensionRigs?.A;
    const phy = window.__LIFTING_RUNTIME__.api.getPhy();
    return {
      y: +rigA.chassisSprungGroup.position.y.toFixed(4),
      pitchRad: +rigA.chassisSprungGroup.rotation.x.toFixed(4),
      clearance: +(phy.groundClearance || 0).toFixed(3),
      wy: +rigA.wheelsAxlesGroup.position.y.toFixed(4),
      twMaxDriftM: +(p?.maxDriftM || 0).toFixed(5),
      twFrames: p?.frames || 0
    };
  });

  const suspMetrics = {
    loadedY: loadedY.y,
    unloadedY: unloadedState.y,
    pressedY: pressedState.y,
    pitchRad: pressedState.pitchRad,
    wheelY1: loadedY.wy,
    wheelY2: pressedState.wy,
    clearanceUp: unloadedState.clearance,
    clearanceDown: pressedState.clearance,
    reboundDeltaM: +(unloadedState.y - loadedY.y).toFixed(4),
    sagDeltaM: +(pressedState.y - unloadedState.y).toFixed(4)
  };

  // Shot 4: Close-up of Trailer A suspension & wheels under 26t + STS load
  await setCamera(page, [4.5, 2.2, -9.2], [0.0, 1.3, 0]);
  await page.screenshot({ path: path.join(OUT_DIR, '04_trailer_suspension_sag_rebound.png') });

  console.log('AUDIT_V86B_1:', JSON.stringify(audit1));
  console.log('AUDIT_V86B_SUSP:', JSON.stringify(suspMetrics));

  expect(errors).toEqual([]);
  expect(audit1.beamType).toBe('container_spreader');
  expect(audit1.tractorRearMaxY).toBeGreaterThanOrEqual(0.95);
  expect(audit1.stsIsoMode).toBe('2x20ft_cell');
  expect(audit1.stsZeroVertCount).toBe(0);
  expect(audit1.stsValidMeshCount).toBeGreaterThanOrEqual(30);
  expect(audit1.stsMainHeight).toBeGreaterThan(2.0);
  expect(audit1.lockCountB).toBe(8);
  expect(audit1.outOfDeckLockCount).toBe(0);
  expect(suspMetrics.reboundDeltaM).toBeGreaterThanOrEqual(0.040);
  expect(suspMetrics.sagDeltaM).toBeLessThanOrEqual(-0.024);
  expect(Math.abs(suspMetrics.pitchRad)).toBeGreaterThanOrEqual(0.008);
  expect(suspMetrics.wheelY1).toBe(0);
  expect(suspMetrics.wheelY2).toBe(0);
  expect(pressedState.twFrames).toBeGreaterThanOrEqual(10);
  expect(pressedState.twMaxDriftM).toBeLessThanOrEqual(0.0005);
});
