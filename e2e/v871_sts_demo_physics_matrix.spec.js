// @purpose: Kiểm định E2E ma trận pairwise v8.7.1 trên bước cố định 1/60s (mọi khung hình, 0 lấy mẫu thưa) cho 6 luật DEMO-P1..P6 trên 6 loại dầm × họ container × bối cảnh cảng
import { test, expect } from '@playwright/test';
import { createDemoPhysicsRuleEvaluator } from '../src/debug/AaaDemoPhysicsRules.js';

async function bootstrapDemoPage(page) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error' && !/safelift-demo-theme\.mp3|Failed to load resource/i.test(m.text())) errors.push(m.text()); });
  // Force deterministic virtual clock (performance.now) in fixed-step 1/60s test by blocking real-time wall-clock MP3 playback
  await page.route('**/*.mp3', (route) => route.abort());
  await page.route('**/src/sim/library/modules/MainAnimationLoop.js*', async (route) => {
    const resp = await route.fetch();
    const body = (await resp.text()).replace(
      'export function runAnimateFrame(deps) {',
      'export function runAnimateFrame(deps) { if (typeof window !== "undefined") window.__V871_ANIMATE_DEPS__ = deps;'
    );
    await route.fulfill({ response: resp, body });
  });
  await page.goto('/app/?aaa_probe=1&lang=vi', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => Boolean(window.__LIFTING_RUNTIME__?.api && window.SafeLiftDemo?.start && window.__V871_ANIMATE_DEPS__?.stepPhysicsEngine), null, { timeout: 30000 });
  await page.waitForTimeout(300);
  return errors;
}

async function configureScenario(page, cfg) {
  await page.evaluate((c) => {
    const rt = window.__LIFTING_RUNTIME__, st = rt.api.getState();
    window.SafeLiftDemo?.stop?.({ restore: false });
    if (c.isoCode && window.__ISO_SELECTOR_API__?.applyIsoSelection) window.__ISO_SELECTOR_API__.applyIsoSelection(c.isoCode);
    else if (c.cargoType) { st.cargoType = c.cargoType; st.isoCode = null; }
    const selBeam = document.getElementById('sel-beam-type');
    if (selBeam && c.beamType) { selBeam.value = c.beamType; selBeam.dispatchEvent(new Event('change', { bubbles: true })); }
    st.beamType = c.beamType;
    if (c.stsAttach) st.stsAttachMode = c.stsAttach;
    st.stsTwistlocksLocked = true;
    if (c.oogHasCargo !== undefined) st.oogHasCargo = c.oogHasCargo;
    st.transportMode = c.transportMode || 'none';
    if (c.trailerA) st.transportTrailerAId = c.trailerA;
    if (c.trailerB) st.transportTrailerBId = c.trailerB;
    st.transportSeed = c.seed ?? 101;
    rt.api.rebuildCargoAndRig?.(true);
    rt.transportPanel?.syncAll?.({ resetCargoPose: true });
    if (c.stsAttach && typeof window.applyStsAttachMode === 'function') window.applyStsAttachMode(c.stsAttach);
    window.SafeLiftUnifiedPhysics?.reset?.();
    window.resetToInitialPreLiftState?.();
  }, cfg);
  await page.waitForTimeout(350);
}

async function runFixedStepDemoFrames(page, { maxFrames = 1800, trackWriters = false } = {}) {
  return page.evaluate(async ({ maxFrames: limit, trackWriters: traceW }) => {
    const rt = window.__LIFTING_RUNTIME__, st = rt.api.getState(), phy = rt.api.getPhy();
    const sr = window.sceneRenderer, ad = window.__V871_ANIMATE_DEPS__;
    const dt = 1 / 60;
    const realRaf = window.requestAnimationFrame;
    const realPerfNow = performance.now.bind(performance);
    let simMs = 100000;
    window.requestAnimationFrame = () => 0;
    performance.now = () => simMs;

    const writerFiles = new Set();
    const modeSwaps = [];
    const authSwitches = [];
    let brokenOnStsDirect = 0;
    let prevMode = st.stsAttachMode || 'direct';
    let prevAuth = phy.physicsAuthority || 'legacy';
    const spied = new WeakSet();
    let recWrites = false;

    const cleanWriter = (stack) => {
      for (const ln of String(stack || '').split('\n').slice(1)) {
        if (ln.includes('Object.set') || ln.includes('three.js') || ln.includes('node_modules')) continue;
        const m = ln.match(/src\/([^?:)]+)/);
        if (m) return m[1];
      }
      return null;
    };
    const spyVec = (vec) => {
      if (!traceW || !vec || spied.has(vec)) return;
      spied.add(vec);
      for (const axis of ['x', 'y', 'z']) {
        let cur = vec[axis];
        Object.defineProperty(vec, axis, {
          configurable: true, enumerable: true, get: () => cur,
          set: (v) => { if (recWrites && Math.abs(v - cur) > 0.0005 && window.SafeLiftDemo?.isActive?.()) { const f = cleanWriter(new Error().stack); if (f) writerFiles.add(f); } cur = v; }
        });
      }
    };
    const qRot = (v, q) => {
      if (!q) return { x: v.x, y: v.y, z: v.z };
      const ix = q.w * v.x + q.y * v.z - q.z * v.y, iy = q.w * v.y + q.z * v.x - q.x * v.z, iz = q.w * v.z + q.x * v.y - q.y * v.x, iw = -q.x * v.x - q.y * v.y - q.z * v.z;
      return { x: ix * q.w - iw * q.x - iy * q.z + iz * q.y, y: iy * q.w - iw * q.y - iz * q.x + ix * q.z, z: iz * q.w - iw * q.z - ix * q.y + iy * q.x };
    };
    const attachW = (ep) => {
      if (!ep) return { x: 0, y: 0, z: 0 };
      if (ep.kind === 'hook') return { x: phy.hookPos.x, y: phy.hookPos.y - 0.56, z: phy.hookPos.z };
      if (ep.kind === 'cargo') {
        const lug = st.lugs?.[ep.index || 0];
        if (!lug) return { x: phy.cargoPos.x, y: phy.cargoPos.y, z: phy.cargoPos.z };
        const r = qRot(lug, phy.cargoQuat);
        const directPin = (st.beamType === 'container_spreader' && (st.stsAttachMode || 'direct') !== 'cable')
          || (st.beamType === 'lifting_beam' && st.liftingBeamBottomMode === 'direct');
        const n = st.lugNormals?.[ep.index || 0] || { x: 0, y: 1, z: 0 };
        const nr = qRot(n, phy.cargoQuat);
        const add = directPin ? 0 : 0.12;
        return { x: phy.cargoPos.x + r.x + nr.x * add, y: phy.cargoPos.y + r.y + nr.y * add, z: phy.cargoPos.z + r.z + nr.z * add };
      }
      if (!ep.body?.x) return { x: 0, y: 0, z: 0 };
      const r = qRot(ep.local || { x: 0, y: 0, z: 0 }, ep.body.q);
      return { x: ep.body.x.x + r.x, y: ep.body.x.y + r.y, z: ep.body.x.z + r.z };
    };

    const frames = [];
    const frameCtx = { camera: sr?.camera, controls: sr?.controls, scene: sr?.scene, envManager: window.envManager, state: st, phy, deferCamera: true };
    try {
      await window.SafeLiftDemo.start(0);
      spyVec(phy.beams?.[0]?.x); spyVec(phy.beams?.[0]?.group?.position);
      recWrites = true;
      for (let f = 0; f < limit; f++) {
        if (!window.SafeLiftDemo.isActive()) break;
        simMs += dt * 1000;
        window.SafeLiftDemo.onFrame(dt, frameCtx);
        if (!window.SafeLiftDemo.isActive()) break;
        spyVec(phy.beams?.[0]?.x); spyVec(phy.beams?.[0]?.group?.position);
        ad.stepPhysicsEngine();
        window.SafeLiftDestructionFx?.step?.(dt, { state: st, phy, scene: sr?.scene });
        ad.updateSceneAndTelemetry();

        const curMode = st.stsAttachMode || 'direct';
        if (curMode !== prevMode) { modeSwaps.push({ f, from: prevMode, to: curMode }); prevMode = curMode; }
        const curAuth = phy.physicsAuthority || 'legacy';
        if (curAuth !== prevAuth) { authSwitches.push({ f, from: prevAuth, to: curAuth }); prevAuth = curAuth; }

        const isStsDir = st.beamType === 'container_spreader' && curMode !== 'cable';
        const beam = phy.beams?.[0];
        const H = Number(st.H) || 2.591;
        const ohfM = curMode === 'ohf' ? 2.438 : 0;
        const roofY = (phy.cargoPos?.y || H * 0.5) + H * 0.5 + 0.34 + ohfM;
        const cables = (phy.cables || []).map((c, idx) => {
          if (isStsDir && c.broken) brokenOnStsDirect++;
          const pA = attachW(c.a), pB = attachW(c.b);
          const chord = Math.hypot(pB.x - pA.x, pB.y - pA.y, pB.z - pA.z);
          return {
            id: `${c.role}_${c.index ?? idx}`, role: c.role, L0: Number(c.L0) || 0, chord, arc: chord,
            tensionT: Number(c.tensionT) || 0, broken: Boolean(c.broken), virtualConstraint: Boolean(c.virtualConstraint)
          };
        });
        const actId = (window.SafeLiftDemo.getCurrentChapterIndex?.() ?? 0) + 1;
        const anyBroken = cables.some((c) => c.broken);
        const twState = window.__SAFELIFT_TWISTLOCK_INTERLOCK__?.getState?.();
        const rigALocked = twState?.rigs?.A?.status === 'LOCKED';
        const rigAUnlocked = twState?.rigs?.A?.status === 'UNLOCKED';
        const suite = beam?.group?.userData?.stsSuiteHandle || window.spreaderRootGroup?.userData?.stsSuiteHandle
          || sr?.scene?.children?.find?.((o) => o?.userData?.stsSuiteHandle)?.userData?.stsSuiteHandle || null;
        const flpDeg = suite?.live?.flippers?.FL ?? suite?.state?.flippers?.FL ?? (st.stsFlippersDown ? 0 : 180);
        frames.push({
          frame: f, tSec: +(f * dt).toFixed(4), motionPhase: phy._demoMotionPhase || 'idle', hasSuite: Boolean(suite), stFlipDown: Boolean(st.stsFlippersDown),
          beamType: st.beamType, stsAttachMode: curMode, stsLocked: st.stsTwistlocksLocked !== false,
          flippersDeg: Number(flpDeg), rigAUnlocked, groundClearance: Number(phy.groundClearance) || 0,
          cargoH: H, ohfStackM: ohfM,
          hookPos: phy.hookPos ? { x: phy.hookPos.x, y: phy.hookPos.y, z: phy.hookPos.z } : null,
          spreaderPos: beam?.x ? { x: beam.x.x, y: beam.x.y, z: beam.x.z } : null,
          cargoPos: phy.cargoPos ? { x: phy.cargoPos.x, y: phy.cargoPos.y, z: phy.cargoPos.z } : null,
          expectedHeadblockGapM: 0.22, cables,
          isIntentionalFaultFrame: anyBroken || (actId === 6 && !isStsDir) || Boolean(phy.freeFall),
          trailerLockedUnderLoad: rigALocked && (phy.groundClearance || 0) > 0.12,
          pinErrorM: beam?.x && phy.cargoPos ? Math.hypot(beam.x.x - phy.cargoPos.x, beam.x.z - phy.cargoPos.z) : 0,
          heightAboveRoofM: beam?.x ? Math.max(0, beam.x.y - roofY) : 0
        });
      }
      recWrites = false;
      window.SafeLiftDemo.stop({ restore: false });
    } finally {
      window.requestAnimationFrame = realRaf;
      performance.now = realPerfNow;
    }
    return { frameCount: frames.length, modeSwaps, authSwitches, brokenOnStsDirect, writerFiles: [...writerFiles], frames };
  }, { maxFrames, trackWriters });
}

test.describe('SafeLift3D v8.7.1 — Fixed-Step 1/60s Pairwise Demo Physics Matrix (DEMO-P1..P6)', () => {
  test.setTimeout(180000);

  test('1. Full 8-Act STS Direct (42G1 trailer_to_trailer A->B) passes DEMO-P1..P6 on EVERY frame with <=2 writers', async ({ page }) => {
    const errors = await bootstrapDemoPage(page);
    await configureScenario(page, {
      isoCode: '42G1', beamType: 'container_spreader', stsAttach: 'direct', ohfEnabled: false,
      transportMode: 'trailer_to_trailer', trailerA: 'SKELETON_40FT_STRAIGHT', trailerB: 'SKELETON_40FT_STRAIGHT', seed: 101
    });
    const res = await runFixedStepDemoFrames(page, { maxFrames: 9000, trackWriters: true });
    expect(errors).toEqual([]);
    expect(res.frameCount).toBeGreaterThanOrEqual(8500);
    expect(res.modeSwaps).toEqual([]);
    expect(res.authSwitches).toEqual([]);
    expect(res.brokenOnStsDirect).toBe(0);
    expect(res.writerFiles.length, `Writers: ${JSON.stringify(res.writerFiles)}`).toBeLessThanOrEqual(2);

    const evaluator = createDemoPhysicsRuleEvaluator({ dt: 1 / 60 });
    for (const snap of res.frames) evaluator.evaluateFrame(snap);
    const summary = evaluator.getSummary();
    expect(summary.counts, `Violations: ${JSON.stringify(summary.sample)}`).toEqual({
      'DEMO-P1': 0, 'DEMO-P2': 0, 'DEMO-P3': 0, 'DEMO-P4': 0, 'DEMO-P5': 0, 'DEMO-P6': 0
    });
    // v8.7.2 SOP Proofs: (1) Flippers visibly folded DOWN (<=5°) before lock & UP (>=175°) after lock;
    // (2) Trailer A unlocked BEFORE first lift; (3) Container landed flush on Trailer B (|zB| > 5.0m, clearance <= 0.03m) before STS unlocked!
    const firstFlipDown = res.frames.find((x) => x.flippersDeg <= 5);
    const firstFlipUpAfterDown = firstFlipDown ? res.frames.find((x) => x.frame > firstFlipDown.frame && x.stsLocked && x.flippersDeg >= 175) : null;
    const firstRigAUnlock = res.frames.find((x) => x.rigAUnlocked);
    const firstLiftOff = res.frames.find((x) => x.groundClearance > 0.10);
    const landedOnB = res.frames.find((x) => x.frame > (firstLiftOff?.frame || 0) && Math.abs(x.cargoPos?.z || 0) > 5.0 && x.groundClearance <= 0.03);
    const releaseAfterB = landedOnB ? res.frames.find((x) => x.frame >= landedOnB.frame && !x.stsLocked) : null;
    const minFlp = Math.min(...res.frames.map((x) => x.flippersDeg));
    const maxFlp = Math.max(...res.frames.map((x) => x.flippersDeg));
    const phases = [...new Set(res.frames.map((x) => x.motionPhase))];
    const anyStDown = res.frames.some((x) => x.stFlipDown);
    const anySuite = res.frames.some((x) => x.hasSuite);
    expect(Boolean(firstFlipDown), `Flippers must fold DOWN (0°) (min=${minFlp}, max=${maxFlp}, anyStDown=${anyStDown}, anySuite=${anySuite}, phases=${JSON.stringify(phases)})`).toBe(true);
    expect(Boolean(firstFlipUpAfterDown), 'Flippers must fold UP (180°) after locking onto container').toBe(true);
    expect(Boolean(firstRigAUnlock && firstLiftOff && firstRigAUnlock.frame < firstLiftOff.frame), 'Trailer A twistlocks must UNLOCK before lifting container').toBe(true);
    expect(Boolean(landedOnB && releaseAfterB), 'Container must land flush on Trailer B before STS unlocks (0 mid-air drop)').toBe(true);
  });

  test('2. Pairwise STS OHF (42P3+OOG), STS Cable (22G1), & STS Tipper (45G1) pass DEMO-P1..P6 fixed-step', async ({ page }) => {
    const errors = await bootstrapDemoPage(page);
    const matrix = [
      { name: 'STS_OHF_42P3', isoCode: '42P3', beamType: 'container_spreader', stsAttach: 'ohf', oogHasCargo: true, transportMode: 'trailer_to_ground', trailerA: 'FLATBED_STD_40FT', maxFrames: 1800 },
      { name: 'STS_Cable_22G1', isoCode: '22G1', beamType: 'container_spreader', stsAttach: 'cable', transportMode: 'trailer_to_trailer', trailerA: 'SKELETON_20FT_2AXLE', trailerB: 'SKELETON_20FT_2AXLE', maxFrames: 1600 },
      { name: 'STS_Tipper_45G1', isoCode: '45G1', beamType: 'container_spreader', stsAttach: 'direct', transportMode: 'trailer_to_ground', trailerA: 'CONTAINER_TIPPER_40FT', maxFrames: 1600 }
    ];
    for (const item of matrix) {
      await configureScenario(page, item);
      const res = await runFixedStepDemoFrames(page, { maxFrames: item.maxFrames });
      expect(res.frameCount).toBeGreaterThan(1000);
      if (item.stsAttach === 'direct') {
        expect(res.modeSwaps, `${item.name} modeSwaps`).toEqual([]);
        expect(res.brokenOnStsDirect, `${item.name} brokenOnStsDirect`).toBe(0);
      }
      const evaluator = createDemoPhysicsRuleEvaluator({ dt: 1 / 60 });
      for (const snap of res.frames) evaluator.evaluateFrame(snap);
      const summary = evaluator.getSummary();
      expect(summary.total, `${item.name}: ${JSON.stringify(summary.sample)}`).toBe(0);
    }
    expect(errors).toEqual([]);
  });

  test('3. Pairwise Flexible Beams (Modular Spreader 22T6, H-Beam 42G1, Lifting Beam & Bridle Open Yard) pass DEMO-P1..P6', async ({ page }) => {
    const errors = await bootstrapDemoPage(page);
    const matrix = [
      { name: 'ModularSpreader_22T6', isoCode: '22T6', beamType: 'spreader', transportMode: 'trailer_to_ground', trailerA: 'ISO_TANK_20FT_DROPFRAME', maxFrames: 1200 },
      { name: 'HBeam_42G1_Yard', isoCode: '42G1', beamType: 'frame', transportMode: 'none', maxFrames: 1200 },
      { name: 'LiftingBeam_22G1_Yard', isoCode: '22G1', beamType: 'lifting_beam', transportMode: 'none', maxFrames: 1200 },
      { name: 'Bridle_22G1_Yard', isoCode: '22G1', beamType: 'none', transportMode: 'none', maxFrames: 1200 }
    ];
    for (const item of matrix) {
      await configureScenario(page, item);
      const res = await runFixedStepDemoFrames(page, { maxFrames: item.maxFrames });
      expect(res.frameCount).toBeGreaterThan(800);
      const evaluator = createDemoPhysicsRuleEvaluator({ dt: 1 / 60 });
      for (const snap of res.frames) evaluator.evaluateFrame(snap);
      const summary = evaluator.getSummary();
      expect(summary.total, `${item.name}: ${JSON.stringify(summary.sample)}`).toBe(0);
    }
    expect(errors).toEqual([]);
  });
});
