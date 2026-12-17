// @purpose: Chaos Fuzzer 24-Seed (+ Holdout 12-Seed) chạy song song 4 worker Intel Arc @ 1920x1080 kiểm định 4 Luật Phổ Quát AAA-U1..U4 & chụp 3 mốc hình/Seed
import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { createMulberry32 } from '../src/core/StochasticScenarioEngine.js';

const START_SEED = Math.max(1, Number(process.env.CHAOS_SEED_START) || 1);
const SEED_COUNT = Math.max(1, Number(process.env.CHAOS_SEED_COUNT) || 24);
const ALLOW_FAIL = process.env.CHAOS_ALLOW_FAIL === '1';
const PHASE_TAG = process.env.CHAOS_PHASE_TAG || (ALLOW_FAIL ? 'BEFORE' : 'AFTER');
const OUT_ROOT = path.resolve(process.cwd(), 'artifacts', 'v81_chaos_sheets');
const FRAMES_DIR = path.join(OUT_ROOT, 'frames');
const SHARDS_DIR = path.join(OUT_ROOT, 'shards');

const CARGO_POOL = [
  { kind: 'iso', id: '22G1', label: '22G1 20ft Dry', isIso: true, lenFt: 20 },
  { kind: 'iso', id: '42G1', label: '42G1 40ft Dry', isIso: true, lenFt: 40 },
  { kind: 'iso', id: '45G1', label: '45G1 40ft HC', isIso: true, lenFt: 40 },
  { kind: 'iso', id: '22T6', label: '22T6 ISO Tank', isIso: true, lenFt: 20 },
  { kind: 'iso', id: '42P3', label: '42P3 FlatRack+OOG', isIso: true, lenFt: 40, oog: true },
  { kind: 'iso', id: '22P3', label: '22P3 FlatRack+OOG', isIso: true, lenFt: 20, oog: true },
  { kind: 'iso', id: '42P0', label: '42P0 Platform+OOG', isIso: true, lenFt: 40, oog: true },
  { kind: 'iso', id: '42U1', label: '42U1 OpenTop+OOG', isIso: true, lenFt: 40, oog: true },
  { kind: 'proj', id: 'crate', label: 'Wooden Crate', isIso: false, lenFt: 20 },
  { kind: 'proj', id: 'pipe', label: 'Steel Pipe OOG', isIso: false, lenFt: 40 },
  { kind: 'proj', id: 'transformer', label: 'Transformer OOG', isIso: false, lenFt: 20 },
  { kind: 'proj', id: 'car', label: 'Project Vehicle', isIso: false, lenFt: 20 }
];
const BEAMS = [
  { id: 'container_spreader', stsMode: 'direct', label: 'STS_Direct' },
  { id: 'container_spreader', stsMode: 'cable', label: 'STS_Cable' },
  { id: 'frame', stsMode: 'cable', label: 'H_Beam' },
  { id: 'spreader', stsMode: 'cable', label: 'Modular_Spreader' },
  { id: 'lifting_beam', stsMode: 'cable', label: 'Lifting_Beam' },
  { id: 'basket', stsMode: 'cable', label: 'Basket_Spreader' },
  { id: 'none', stsMode: 'cable', label: 'Bridle_Sling' }
];
const ACTIONS = ['cut_1_leg', 'cut_2_legs', 'free_drop_35m', 'slam_beam_down', 'jammed_twistlock_lift', 'wind_gust_eccentric_cog'];

function buildSeedSpec(seed) {
  const rng = createMulberry32(seed * 7919 + 131);
  const pick = (arr) => arr[Math.floor(rng() * arr.length) % arr.length];
  const cargo = pick(CARGO_POOL);
  const validBeams = cargo.isIso ? BEAMS : BEAMS.filter((b) => !(b.id === 'container_spreader' && b.stsMode === 'direct'));
  const beam = pick(validBeams);
  const ctxPool = cargo.isIso
    ? (cargo.lenFt === 40 && cargo.id !== '22T6' ? ['none', 'trailer_to_ground', 'trailer_to_trailer', 'tipper_40ft'] : ['none', 'trailer_to_ground', 'trailer_to_trailer'])
    : ['none', 'trailer_to_ground'];
  const context = pick(ctxPool);
  let action = pick(ACTIONS);
  if (action === 'jammed_twistlock_lift' && (!cargo.isIso || context === 'none')) action = 'wind_gust_eccentric_cog';
  if ((action === 'cut_1_leg' || action === 'cut_2_legs') && beam.id === 'container_spreader' && beam.stsMode === 'direct') action = 'slam_beam_down';
  const cogX = +((rng() * 2 - 1) * 0.55).toFixed(2);
  const cogZ = +((rng() * 2 - 1) * 0.22).toFixed(2);
  const jamCount = rng() < 0.55 ? 1 : 2;
  return { seed, cargo, beam, context, action, cogX, cogZ, jamCount };
}

async function bootFuzzerPage(page) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(`PAGEERROR: ${e.message}`));
  await page.addInitScript(() => { window.__SAFELIFT_DETERMINISTIC_STEP_MODE__ = true; });
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.goto('/app/?aaa_probe=1&lang=vi', { waitUntil: 'domcontentloaded', timeout: 30000 });
  await page.waitForFunction(() => Boolean(window.__LIFTING_RUNTIME__?.api && window.__LIFTING_RUNTIME__?.transportPanel && window.__SAFELIFT_AAA_WATCHDOG__ && window.SafeLiftDestructionFx && window.__ISO_SELECTOR_API__), null, { timeout: 25000 });
  await page.waitForFunction(() => { const s = document.getElementById('app-loading-screen'); return !s || getComputedStyle(s).display === 'none' || parseFloat(getComputedStyle(s).opacity) < 0.05; }, null, { timeout: 5000 }).catch(() => {});
  await page.evaluate(() => {
    window.SafeLiftAudio?.setMuted?.(true); window.simAudio?.setMuted?.(true);
    const d = document.getElementById('right-side-drawer');
    if (d?.classList?.contains('drawer-open')) document.getElementById('btn-toggle-drawer')?.click?.();
  });
  return errors;
}

async function frameCamera(page, dist = 14.5) {
  await page.evaluate((d) => {
    const rt = window.__LIFTING_RUNTIME__, st = rt.api.getState(), phy = rt.api.getPhy(), sr = window.sceneRenderer;
    if (st?.cameraFollow) { st.cameraFollow.enabled = false; st.cameraFollow.smart = false; st.cameraFollow.userManual = true; }
    if (sr?.camera && sr?.controls) {
      const cy = Math.max(1.2, (phy.cargoPos?.y || 1.6));
      sr.camera.position.set(d * 0.72, cy + d * 0.36, d * 0.78);
      sr.controls.target.set(phy.cargoPos?.x || 0, cy * 0.75, phy.cargoPos?.z || 0);
      sr.controls.update(); sr.invalidateShadows?.(); sr.render?.(0.016, { force: true });
    }
  }, dist);
}

async function runSingleSeed(page, spec) {
  const pad = String(spec.seed).padStart(2, '0');
  const prePng = `seed_${pad}_pre.png`, peakPng = `seed_${pad}_peak.png`, setPng = `seed_${pad}_settled.png`;
  await page.evaluate((sp) => {
    const rt = window.__LIFTING_RUNTIME__, st = rt.api.getState(), phy = rt.api.getPhy();
    window.SafeLiftDemo?.stop?.({ restore: true });
    st.windSpeed = 0; st.cogX = 0; st.cogZ = 0; st.oogHasCargo = Boolean(sp.cargo.oog); st.oogCargoStyle = 'crate';
    if (sp.cargo.isIso) window.__ISO_SELECTOR_API__?.applyIsoSelection?.(sp.cargo.id);
    else { st.isoCode = ''; st.cargoType = sp.cargo.id; st.weight = sp.cargo.id === 'transformer' ? 28 : (sp.cargo.id === 'car' ? 2.4 : 14); }
    st.beamType = sp.beam.id;
    st.stsTwistlocksLocked = true;
    if (sp.beam.id === 'container_spreader') st.stsAttachMode = sp.beam.stsMode;
    st.transportMode = sp.context === 'tipper_40ft' ? 'trailer_to_ground' : sp.context;
    if (sp.context === 'tipper_40ft') st.transportTrailerAId = 'CONTAINER_TIPPER_40FT';
    else if (sp.context !== 'none') {
      const tid = sp.cargo.isIso ? (sp.cargo.lenFt === 20 ? 'SKELETON_20FT_2AXLE' : 'SKELETON_40FT_STRAIGHT') : 'FLATBED_STD_40FT';
      st.transportTrailerAId = tid; st.transportTrailerBId = tid;
    }
    rt.api.rebuildCargoAndRig?.(true);
    rt.transportPanel?.syncAll?.({ resetCargoPose: true });
    window.SafeLiftUnifiedPhysics?.reset?.();
  }, spec);
  await page.waitForFunction((sp) => {
    const sc = window.sceneRenderer?.scene;
    const up = window.SafeLiftUnifiedPhysics?.getDiagnostics?.();
    const warmOk = !up || up.warmReady || up.controlling;
    const fleet = sc?.getObjectByName?.('SafeLiftTransportFleetGroup');
    const trOk = sp.context === 'none' || Boolean(fleet?.userData?.transportLoaded);
    const cargo = sc?.getObjectByName?.('Cargo_Payload_Root');
    let isoOk = !sp.cargo.isIso;
    if (sp.cargo.isIso && cargo) cargo.traverse((o) => { if (o.userData?._isoGlbLoaded === true && o.userData?._isoCode === sp.cargo.id) isoOk = true; });
    return warmOk && trOk && isoOk;
  }, spec, { timeout: 10000 }).catch(() => {});
  await page.evaluate((sp) => {
    let s = (sp.seed * 9973 + 7) >>> 0;
    Math.random = () => { s = (s + 0x6D2B79F5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const rt = window.__LIFTING_RUNTIME__, phy = rt.api.getPhy();
    if (phy) { phy.simFrame = 0; phy.windTime = 0; }
    window.resetToInitialPreLiftState?.();
    if (sp.beam.id !== 'container_spreader') window.relieveCableOverstretch?.({ rising: false, margin: 0.01, persistToState: true });
    if (phy?.sparkGroup) { while (phy.sparkGroup.children.length) phy.sparkGroup.remove(phy.sparkGroup.children[0]); }
  }, spec);

  // Pre-stage hoist for elevated chaos actions + capture PRE frame
  await page.evaluate((sp) => {
    const rt = window.__LIFTING_RUNTIME__, st = rt.api.getState(), phy = rt.api.getPhy(), wd = window.__SAFELIFT_AAA_WATCHDOG__;
    wd.resetReport(); wd.start({ scenario: `seed_${sp.seed}`, actOrPhase: `${sp.cargo.id}_${sp.beam.label}_${sp.action}` });
    st.poseLock = false; phy._setDownActive = false;
    if (sp.context !== 'none' && sp.action !== 'jammed_twistlock_lift') {
      window.__SAFELIFT_TWISTLOCK_INTERLOCK__?.setAllRigLocks?.('A', false, { trailerMinY: 0 });
    }
    const hoistNeed = sp.action === 'free_drop_35m' ? 3.5 : (sp.action === 'cut_1_leg' || sp.action === 'cut_2_legs' ? 3.0 : (sp.action === 'slam_beam_down' ? 1.8 : 0));
    if (hoistNeed > 0 && phy.hookTarget) {
      rt.api.pretensionRig?.();
      phy.hookTarget.y += hoistNeed; phy.autoHoistActive = true;
      for (let i = 0; i < 80; i++) { rt.api.stepPhysicsEngine?.(1 / 60); }
    }
    rt.api.updateSceneAndTelemetry?.(); wd.markExpectedJump(2);
  }, spec);
  await frameCamera(page, spec.cargo.lenFt === 40 ? 17.5 : 13.5);
  await page.screenshot({ path: path.join(FRAMES_DIR, prePng) });

  // Trigger Chaos action + step to PEAK (55 frames)
  await page.evaluate((sp) => {
    const rt = window.__LIFTING_RUNTIME__, st = rt.api.getState(), phy = rt.api.getPhy(), wd = window.__SAFELIFT_AAA_WATCHDOG__;
    const flab = window.__SAFELIFT_FAILURE_LAB__;
    const stepN = (n) => {
      for (let i = 0; i < n; i++) {
        rt.api.stepPhysicsEngine?.(1 / 60);
        window.SafeLiftDestructionFx?.step?.(1 / 60, { state: st, phy, scene: window.sceneRenderer?.scene });
        if (i % 5 === 4) { rt.api.updateSceneAndTelemetry?.(); wd.sampleNow(5); }
      }
      rt.api.updateSceneAndTelemetry?.();
    };
    if (sp.action === 'cut_1_leg') { flab?.runScenario?.('snap_max_load', { immediate: true }); stepN(55); }
    else if (sp.action === 'cut_2_legs') { flab?.runScenario?.('snap_max_load', { immediate: true }); stepN(18); flab?.runScenario?.('snap_max_load', { immediate: true }); stepN(42); }
    else if (sp.action === 'free_drop_35m') { flab?.runScenario?.('free_fall_drop', { immediate: true }); stepN(55); }
    else if (sp.action === 'slam_beam_down') { if (phy.hookTarget) { phy.hookTarget.y = Math.max(0.4, (phy.cargoPos?.y || 1.3) - 0.8); phy.autoHoistActive = true; } stepN(55); }
    else if (sp.action === 'jammed_twistlock_lift') {
      const tw = window.__SAFELIFT_TWISTLOCK_INTERLOCK__;
      ['FL', 'FR', 'RL', 'RR'].forEach((c, idx) => tw?.toggleRigLock?.('A', idx < sp.jamCount, { cornerId: c, trailerMinY: 0 }));
      if (phy.hookTarget) { phy.hookTarget.y += 2.2; phy.autoHoistActive = true; }
      stepN(55);
    } else {
      st.windSpeed = 19.2; st.cogX = sp.cogX; st.cogZ = sp.cogZ;
      if (phy.hookTarget) { phy.hookTarget.y += 2.4; phy.autoHoistActive = true; }
      stepN(55);
    }
  }, spec);
  await frameCamera(page, spec.cargo.lenFt === 40 ? 17.5 : 13.5);
  await page.screenshot({ path: path.join(FRAMES_DIR, peakPng) });

  // Step +2.0s to SETTLED (120 frames) & collect AAA-U1..U4 report
  const result = await page.evaluate((sp) => {
    const rt = window.__LIFTING_RUNTIME__, st = rt.api.getState(), phy = rt.api.getPhy(), wd = window.__SAFELIFT_AAA_WATCHDOG__;
    for (let i = 0; i < 120; i++) {
      rt.api.stepPhysicsEngine?.(1 / 60);
      window.SafeLiftDestructionFx?.step?.(1 / 60, { state: st, phy, scene: window.sceneRenderer?.scene });
      if (i % 5 === 4) { rt.api.updateSceneAndTelemetry?.(); wd.sampleNow(5); }
    }
    rt.api.updateSceneAndTelemetry?.();
    const rep = wd.getReport?.() || { violations: [] };
    const uViol = (rep.violations || []).filter((v) => /^AAA-U[1-4]$/.test(v.ruleId));
    const byRule = { 'AAA-U1': 0, 'AAA-U2': 0, 'AAA-U3': 0, 'AAA-U4': 0 };
    const samples = [];
    const seen = new Set();
    for (const v of uViol) {
      byRule[v.ruleId] = (byRule[v.ruleId] || 0) + 1;
      const key = `${v.ruleId}:${(v.objectsInvolved || []).join('+')}:${String(v.measuredValue || '').slice(0, 28)}`;
      if (!seen.has(key) && samples.length < 8) { seen.add(key); samples.push({ ruleId: v.ruleId, objects: v.objectsInvolved, measured: v.measuredValue, threshold: v.threshold, files: v.suspectedFiles }); }
    }
    return { totalViolations: uViol.length, byRule, samples };
  }, spec);
  await frameCamera(page, spec.cargo.lenFt === 40 ? 17.5 : 13.5);
  await page.screenshot({ path: path.join(FRAMES_DIR, setPng) });
  return { ...spec, phase: PHASE_TAG, frames: { pre: prePng, peak: peakPng, settled: setPng }, ...result, passed: result.totalViolations === 0 };
}

test.describe.configure({ mode: 'parallel' });
const WORKER_BUCKETS = 4;
const allSeeds = Array.from({ length: SEED_COUNT }, (_, i) => START_SEED + i);

test.describe(`SafeLift3D v8.0 Chaos Physics Fuzzer [${PHASE_TAG}] (Seeds ${START_SEED}..${START_SEED + SEED_COUNT - 1})`, () => {
  for (let w = 0; w < WORKER_BUCKETS; w++) {
    const bucket = allSeeds.filter((_, idx) => idx % WORKER_BUCKETS === w);
    if (!bucket.length) continue;
    test(`Worker ${w + 1}/${WORKER_BUCKETS} (Seeds: ${bucket.join(',')})`, async ({ page }) => {
      test.setTimeout(180_000);
      fs.mkdirSync(FRAMES_DIR, { recursive: true }); fs.mkdirSync(SHARDS_DIR, { recursive: true });
      const errors = await bootFuzzerPage(page);
      const records = [];
      try {
        for (const seed of bucket) {
          const spec = buildSeedSpec(seed);
          console.log(`[v8.0-CHAOS][${PHASE_TAG}] Seed ${seed}: ${spec.cargo.id} | ${spec.beam.label} | ${spec.context} | ${spec.action}`);
          records.push(await runSingleSeed(page, spec));
        }
      } finally {
        await page.evaluate(() => { window.__SAFELIFT_DETERMINISTIC_STEP_MODE__ = false; }).catch(() => {});
      }
      fs.writeFileSync(path.join(SHARDS_DIR, `shard_${PHASE_TAG}_${w}.json`), JSON.stringify({ phase: PHASE_TAG, worker: w, pageErrors: errors, records }, null, 2));
      expect(errors).toEqual([]);
      if (!ALLOW_FAIL) {
        const failed = records.filter((r) => !r.passed).map((r) => `Seed ${r.seed} (${r.cargo.id}/${r.beam.label}/${r.action}): ${JSON.stringify(r.byRule)} ${r.samples[0]?.measured || ''}`);
        expect(failed).toEqual([]);
      }
    });
  }
});
