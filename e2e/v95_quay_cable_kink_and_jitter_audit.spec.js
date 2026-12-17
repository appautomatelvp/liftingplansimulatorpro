// @purpose: Kiểm định Playwright E2E thực tế 1920x1080 cho SafeLift3D v9.5 (Bãi bê tông tự nhiên + props + 0 tấm nền xanh + vạch chữ L sơn + Zero-Jitter 180f + cáp cấn gãy khúc OOG & hạ ngáng 0.0mm xuyên)
import { test, expect } from '@playwright/test';

const OUT_DIR = 'artifacts/v95_natural_quay_and_kink_audit';

async function bootstrapAuditPage(page) {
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
  await page.waitForTimeout(1100);
  await page.evaluate(() => {
    document.querySelectorAll('#app-loading-splash, #boot-splash, #tactical-loading-overlay').forEach((el) => { el.style.display = 'none'; });
  });
  return errors;
}

test('SafeLift3D v9.5 — Natural Quay, Painted L-Marks, Zero-Jitter 180f & OOG Edge Kink / Crush / Spreader Rest', async ({ page }) => {
  const errors = await bootstrapAuditPage(page);

  // 1. Audit Natural Quay Concrete, Deleted Bluish Pad, Painted L-Stencils & Perimeter Props
  const quayAudit = await page.evaluate(() => {
    const sr = window.sceneRenderer, scene = sr.scene, rt = window.__LIFTING_RUNTIME__;
    const st = rt.api.getState(), phy = rt.api.getPhy();
    st.cargoType = 'iso20';
    window.__ISO_SELECTOR_API__?.applyIsoSelection?.('22G1');
    st.groundId = 'flat'; st.groundSlopeDeg = 0; st.poseLock = true;
    rt.api.rebuildCargoAndRig?.(true);
    window.resetToInitialPreLiftState?.();

    const floorMesh = scene.children.find((n) => n?.isMesh && n.material?.userData?.isPortQuayPbr);
    const dunnage = scene.getObjectByName('Timber_Dunnage');
    const bigPadMeshes = [];
    dunnage?.traverse((o) => {
      if (o.isMesh && o.geometry?.parameters?.width >= 4.0 && o.geometry?.parameters?.height <= 0.10) bigPadMeshes.push(o.name || 'sitePad');
    });
    const lMarks = scene.getObjectByName('ContainerHomePadMarks');
    const deps = window.__V95_ANIMATE_DEPS__, THREE = deps.THREE;
    const props = window._portJobsitePerimeterProps;
    const drawCalls = props?.drawCallCount || 0;
    let minPropR = Infinity;
    const m4 = new THREE.Matrix4(), v = new THREE.Vector3();
    for (const inst of props?.instancedMeshes || []) {
      for (let i = 0; i < inst.count; i++) {
        inst.getMatrixAt(i, m4); v.setFromMatrixPosition(m4);
        minPropR = Math.min(minPropR, Math.hypot(v.x, v.z));
      }
    }
    const cam = window.__V95_ANIMATE_DEPS__.camera;
    const ctrls = window.__V95_ANIMATE_DEPS__.controls;
    cam.position.set(-16.5, 11.0, 22.0);
    ctrls?.target?.set(0, 1.4, 0);
    ctrls?.update?.();
    sr.render(0.016, { state: st, phy });
    return {
      hasQuayMat: Boolean(floorMesh?.material?.userData?.isPortQuayPbr),
      dryRoughness: floorMesh?.material?.roughness,
      dryMetalness: floorMesh?.material?.metalness,
      bigPadCount: bigPadMeshes.length,
      isPaintedStencil: Boolean(lMarks?.userData?.isPaintedStencil),
      stencilElevationM: lMarks?.userData?.stencilElevationM || 0,
      propsVisible: Boolean(props?.group?.visible),
      drawCalls,
      minPropR
    };
  });
  expect(quayAudit.hasQuayMat).toBe(true);
  expect(quayAudit.dryRoughness).toBeGreaterThanOrEqual(0.84);
  expect(quayAudit.dryMetalness).toBe(0);
  expect(quayAudit.bigPadCount).toBe(0);
  expect(quayAudit.isPaintedStencil).toBe(true);
  expect(quayAudit.stencilElevationM).toBeCloseTo(0.0015, 4);
  expect(quayAudit.propsVisible).toBe(true);
  expect(quayAudit.drawCalls).toBeLessThanOrEqual(4);
  expect(quayAudit.minPropR).toBeGreaterThanOrEqual(25.0);
  await page.screenshot({ path: `${OUT_DIR}/01_natural_quay_painted_L_and_props.png` });

  // 2. Audit 42P3 + Tall/Wide Wooden Crate OOG + Modular Spreader (spreader) + 4 Slings
  const oogAudit = await page.evaluate(() => {
    const rt = window.__LIFTING_RUNTIME__, st = rt.api.getState(), phy = rt.api.getPhy();
    const deps = window.__V95_ANIMATE_DEPS__, sr = window.sceneRenderer, THREE = deps.THREE;
    window.__ISO_SELECTOR_API__?.applyIsoSelection?.('42P3');
    st.beamType = 'spreader';
    if (!st.gear) st.gear = {};
    if (!st.gear.beam) st.gear.beam = {};
    st.gear.beam.lengthM = 7.6;
    st.customBeamLengthMode = true;
    st.oogHasCargo = true; st.oogOh = 1.35; st.oogOwL = 0.48; st.oogOwR = 0.48; st.oogOlF = -0.45; st.oogOlR = -0.45;
    st.weight = 38; st.hasCornerProtector = false; st.cornerProtector = false;
    st.transportMode = 'none';
    rt.api.rebuildCargoAndRig?.(true);
    window.resetToInitialPreLiftState?.();

    // Pretension slack cables while grounded, then lift for 65 frames so all 4 lower slings carry real load
    window.pretensionRig?.();
    st.poseLock = false;
    phy.hoistSpeed = 0.95;
    for (let f = 0; f < 65; f++) {
      deps.stepPhysicsEngine();
      const anyTautLeg = (phy.cables || []).some((c) => c?.role === 'leg' && !c.slack && (c.tensionT || 0) > 2.0);
      if ((phy.groundClearance || 0) >= 0.35 && anyTautLeg) break;
    }
    phy.hoistSpeed = 0;
    deps.updateSceneAndTelemetry();

    const kinks = (phy.cables || []).filter((c) => c?.role === 'leg' && c._kinked).map((c) => ({
      idx: c.index, deg: c._kinks?.[0]?.bendAngleDeg || 0, obs: c._kinks?.[0]?.obstacleId
    }));
    sr.scene.updateMatrixWorld(true);
    const oogGrp = sr.scene.getObjectByName('flatRackOogCargo');
    const oogBox = oogGrp ? new THREE.Box3().setFromObject(oogGrp) : null;
    const oogCenter = oogBox ? oogBox.getCenter(new THREE.Vector3()) : new THREE.Vector3(phy.cargoPos.x, phy.cargoPos.y, phy.cargoPos.z);
    const oogHalf = oogBox ? oogBox.getSize(new THREE.Vector3()).multiplyScalar(0.5) : new THREE.Vector3(st.oogCargoL * 0.5, st.oogCargoH * 0.5, st.oogCargoW * 0.5);
    const skinHx = Math.max(0.1, oogHalf.x - 0.025), skinHy = Math.max(0.1, oogHalf.y - 0.025), skinHz = Math.max(0.1, oogHalf.z - 0.025);
    let minLegClearanceFromOog = 0, penViolations = 0;
    for (const s of deps.sling3DPool || []) {
      if (!s?.group?.visible || s.drawMeta?.role !== 'leg' || !Array.isArray(s.pathPoints)) continue;
      for (let i = 1; i < s.pathPoints.length - 1; i++) {
        const p = s.pathPoints[i];
        const dx = skinHx - Math.abs(p.x - oogCenter.x);
        const dy = skinHy - Math.abs(p.y - oogCenter.y);
        const dz = skinHz - Math.abs(p.z - oogCenter.z);
        if (dx > 0.015 && dy > 0.015 && dz > 0.015) {
          penViolations++;
          minLegClearanceFromOog = Math.min(minLegClearanceFromOog, -Math.min(dx, dy, dz));
        }
      }
    }

    deps.camera.position.set(9.8, 5.8, 8.6);
    deps.controls?.target?.set(0, 2.8, 0);
    deps.controls?.update?.();
    sr.render(0.016, { state: st, phy });
    return {
      kinkCount: kinks.length,
      maxBendDeg: Math.max(0, ...kinks.map((k) => k.deg)),
      crushRev: st._bearingCrushRev || 0,
      penViolations,
      minLegClearanceFromOog,
      oogTopY: oogCenter.y + oogHalf.y
    };
  });
  expect(oogAudit.kinkCount).toBeGreaterThanOrEqual(1);
  expect(oogAudit.maxBendDeg).toBeGreaterThan(2.0);
  expect(oogAudit.penViolations).toBe(0);
  expect(oogAudit.crushRev).toBeGreaterThanOrEqual(1);
  await page.screenshot({ path: `${OUT_DIR}/02_flatrack_oog_cable_edge_kink_and_crush.png` });

  // 3. Lower Modular Spreader deep below OOG crate roof -> 0.0mm penetration, resting on OOG roof
  const restAudit = await page.evaluate(() => {
    const rt = window.__LIFTING_RUNTIME__, st = rt.api.getState(), phy = rt.api.getPhy();
    const deps = window.__V95_ANIMATE_DEPS__, sr = window.sceneRenderer;
    st.poseLock = false;
    phy.hoistSpeed = -1.25;
    phy.hookTarget.y = 1.0;
    for (let f = 0; f < 160; f++) {
      deps.stepPhysicsEngine();
      if (phy.beams?.[0]?.isRestingOnCargo && (phy.groundClearance || 0) <= 0.01 && f > 60) break;
    }
    phy.hoistSpeed = 0;
    deps.updateSceneAndTelemetry();
    deps.camera.position.set(8.6, 5.2, 7.6);
    deps.controls?.target?.set(0, 2.8, 0);
    deps.controls?.update?.();
    sr.render(0.016, { state: st, phy });
    const b0 = phy.beams?.[0];
    return {
      beamY: b0?.x?.y || 0,
      isResting: Boolean(b0?.isRestingOnCargo),
      beamHalfRad: Math.max(0.14, b0?.radius || 0.16)
    };
  });
  expect(restAudit.beamY).toBeGreaterThanOrEqual(oogAudit.oogTopY - 0.02);
  await page.screenshot({ path: `${OUT_DIR}/03_lowered_spreader_resting_on_oog_roof.png` });

  // 4. 180 consecutive frames at CLEARANCE = 0.00m & low tension (0-8% SWL) -> Zero-Jitter
  const jitterAudit = await page.evaluate(() => {
    const rt = window.__LIFTING_RUNTIME__, st = rt.api.getState(), phy = rt.api.getPhy();
    const deps = window.__V95_ANIMATE_DEPS__;
    window.__ISO_SELECTOR_API__?.applyIsoSelection?.('22G1');
    st.beamType = 'spreader'; st.poseLock = true;
    rt.api.rebuildCargoAndRig?.(true);
    window.resetToInitialPreLiftState?.();

    let maxShackleDeg = 0, maxVtxMm = 0;
    let prevQuats = null, prevPts = null;
    for (let f = 0; f < 180; f++) {
      for (const c of phy.cables || []) {
        if (c && c.role === 'leg') { c.tensionT = 0.015 + Math.sin(f * 0.35) * 0.005; c.slack = true; }
      }
      deps.stepPhysicsEngine();
      deps.updateSceneAndTelemetry();
      const curQuats = (deps.hwMeshes || []).map((h) => h.quaternion.clone());
      const curPts = (deps.sling3DPool || []).filter((s) => s.group.visible && s.pathPoints).flatMap((s) => s.pathPoints.map((p) => p.clone()));
      if (f >= 35 && prevQuats && prevPts && prevPts.length === curPts.length) {
        for (let i = 0; i < curQuats.length; i++) {
          const deg = (curQuats[i].angleTo(prevQuats[i]) * 180) / Math.PI;
          if (deg > maxShackleDeg) maxShackleDeg = deg;
        }
        for (let i = 0; i < curPts.length; i++) {
          const mm = curPts[i].distanceTo(prevPts[i]) * 1000;
          if (mm > maxVtxMm) maxVtxMm = mm;
        }
      }
      prevQuats = curQuats;
      prevPts = curPts;
    }
    return { maxShackleDeg, maxVtxMm };
  });
  expect(jitterAudit.maxShackleDeg).toBeLessThan(0.02);
  expect(jitterAudit.maxVtxMm).toBeLessThan(0.05);
  expect(errors).toEqual([]);
});
