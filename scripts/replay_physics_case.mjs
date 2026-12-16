// @purpose: Công cụ tái hiện tất định 1 chạm (npm run replay <id>) chạy lại đúng kịch bản/seed trên Headless Rapier3D (1/60s, substeps=8), in mốc khung hình & lưu trace artifacts/physics_replays/<id>.json
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { RiggingMultibodyBridge } from '../src/core/physics-world/RiggingMultibodyBridge.js';
import { TwoWayCableCoupler } from '../src/rigging/TwoWayCableCoupler.js';
import { DynamicRuptureHandler } from '../src/rigging/DynamicRuptureHandler.js';
import { createTransportMultibodyController } from '../src/rigging/TransportMultibodyPhysics.js';
import { computeTransferScenarioLayout } from '../src/core/TractorTrailerCoupler.js';
import { createTwistlockInterlockState, setCornerLocksImmediate } from '../src/core/TrailerTwistlockInterlock.js';
import { generateStochasticScenario } from '../src/core/StochasticScenarioEngine.js';
import { getProjectCargoContract } from '../src/core/PhysicsContractSchema.js';
import { L3_DOMAINS, L3_HOLDOUT_CASES, generatePairwiseCoveringArray } from '../test/physics_truth/helpers/covering_array_gen.js';
import { computeCompoundWorldAabb, computeCompoundPairMaxPenMm, applyProjectContractToBridgeCargo } from '../test/physics_truth/helpers/truth_harness.js';

const ROOT = process.cwd();
const OUT_DIR = path.join(ROOT, 'artifacts', 'physics_replays');
const FIXED_DT = 1 / 60;

function resolveReplaySpec(caseId) {
  const id = String(caseId || 'seed-20').trim().toLowerCase();
  if (id === 'seed-8') return { id, label: 'Seed #8 Locked Twistlock Lift', L: 6.058, W: 2.438, H: 2.591, massKg: 20000, isoCode: '22G1', context: 'trailer_to_ground', lockedCorners: ['FL', 'FR', 'RL', 'RR'], action: 'lift_3m' };
  if (id === 'seed-20') return { id, label: 'Seed #20 42P3 FlatRack + 11.60m OOG cut_2_legs', L: 12.192, W: 2.438, H: 2.591, massKg: 5200, isoCode: '42P3', shape: 'flatrack', oog: { L: 11.60, W: 2.30, H: 2.0, massKg: 14000, lashSecured: false }, context: 'none', lockedCorners: [], action: 'cut_2_legs' };
  if (id === 'seed-21') return { id, label: 'Seed #21 22T6 Partial Twistlocks FL+FR', L: 6.058, W: 2.438, H: 2.591, massKg: 22000, isoCode: '22T6', context: 'trailer_to_ground', lockedCorners: ['FL', 'FR'], action: 'lift_rear' };
  if (id.startsWith('holdout-')) {
    const idx = Math.max(0, (parseInt(id.split('-')[1], 10) || 1) - 1);
    const tc = L3_HOLDOUT_CASES[idx % L3_HOLDOUT_CASES.length];
    return { id, label: `Holdout ${tc.id} (${tc.cargo}/${tc.beam}/${tc.chaosAction})`, L: tc.cargo.startsWith('42') ? 12.192 : 6.058, W: 2.438, H: tc.cargo === 'pipe' ? 0.90 : 2.591, massKg: 20000, isoCode: tc.cargo.startsWith('2') || tc.cargo.startsWith('4') ? tc.cargo : null, context: tc.context, lockedCorners: tc.chaosAction === 'locked_twistlock_lift' ? ['FL', 'FR', 'RL', 'RR'] : [], action: tc.chaosAction };
  }
  if (id.startsWith('ca-')) {
    const cases = generatePairwiseCoveringArray(L3_DOMAINS, 8101);
    const idx = Math.max(0, (parseInt(id.split('-')[1], 10) || 1) - 1);
    const tc = cases[idx % cases.length];
    const pc = getProjectCargoContract(tc.cargo);
    const isIso = tc.cargo.startsWith('2') || tc.cargo.startsWith('4');
    return { id, label: `Covering-Array ${tc.id} (${tc.cargo}/${tc.beam}/${tc.chaosAction})`, cargoId: tc.cargo, L: pc ? pc.dims.L : (tc.cargo.startsWith('42') ? 12.192 : 6.058), W: pc ? pc.dims.W : 2.438, H: pc ? pc.dims.H : 2.591, massKg: pc ? pc.massKg : 20000, isoCode: isIso ? tc.cargo : null, context: tc.context, lockedCorners: tc.chaosAction === 'locked_twistlock_lift' && isIso ? ['FL', 'FR', 'RL', 'RR'] : [], action: tc.chaosAction };
  }
  const num = parseInt(id.replace(/^seed-/, ''), 10) || 42;
  const sc = generateStochasticScenario(num);
  return { id: `seed-${num}`, label: `Stochastic Seed #${num} (${sc.cargo.labelEn})`, L: sc.cargo.L, W: sc.cargo.W, H: sc.cargo.H, massKg: Math.round(sc.cargo.massT * 1000), isoCode: sc.cargo.isoCode, context: sc.transportMode, lockedCorners: sc.jammedCorners || [], action: 'cut_1_leg' };
}

export async function replayPhysicsCase(caseId, { quiet = false } = {}) {
  const sp = resolveReplaySpec(caseId);
  const bridge = await new RiggingMultibodyBridge({ fixedDt: FIXED_DT, substeps: 8 }).init();
  const trace = [];
  try {
    const coupler = new TwoWayCableCoupler(bridge);
    const rupture = new DynamicRuptureHandler({ bridge, coupler });
    const useTrailer = sp.context !== 'none' && Boolean(sp.isoCode);
    const layout = useTrailer ? computeTransferScenarioLayout({ mode: sp.context, isIsoContainer: true, isoCode: sp.isoCode, L: sp.L, W: sp.W, H: sp.H, seed: 21 }) : null;
    const baseY = useTrailer ? ((layout?.supportYAtOrigin || 1.45) + 0.038) : 0;
    const startH = useTrailer ? 0 : (sp.id === 'seed-20' ? (5.5 - sp.H * 0.5) : 4.0);
    const cargoPos = { x: 0, y: baseY + sp.H * 0.5 + startH, z: 0 };
    const hookPos = { x: 0, y: sp.id === 'seed-20' ? 13.5 : (cargoPos.y + sp.H * 0.5 + 5.2), z: 0 };

    bridge.buildRiggingChain({
      hookPos,
      cargo: { shape: sp.shape || 'box', cargoType: sp.shape || 'iso20', L: sp.L, W: sp.W, H: sp.H, massKg: sp.massKg, deckThickness: 0.42, wallThickness: 0.28, pos: cargoPos },
      oogPayload: sp.oog || null,
      floorY: 0
    });
    if (!sp.isoCode && sp.cargoId) applyProjectContractToBridgeCargo(bridge, sp.cargoId);
    const hx = sp.L * 0.47, hz = sp.W * 0.45, hy = sp.H * 0.5;
    [[hx, hz], [hx, -hz], [-hx, hz], [-hx, -hz]].forEach(([cx, cz], i) => {
      const wA = bridge.localToWorld('hook_block', { x: 0, y: -0.25, z: 0 });
      const wB = bridge.localToWorld('cargo', { x: cx, y: hy, z: cz });
      coupler.registerCableLink({ id: `leg_${i}`, bodyA: 'hook_block', localAnchorA: { x: 0, y: -0.25, z: 0 }, bodyB: 'cargo', localAnchorB: { x: cx, y: hy, z: cz }, restLengthM: Math.hypot(wB.x - wA.x, wB.y - wA.y, wB.z - wA.z) });
    });

    let transport = null, interlock = null, trBoxes = null;
    if (useTrailer && layout) {
      const state = { L: sp.L, W: sp.W, H: sp.H, weight: sp.massKg / 1000, isoCode: sp.isoCode, transportMode: sp.context };
      interlock = setCornerLocksImmediate(createTwistlockInterlockState({ mode: sp.context, isIsoContainer: true, layout }), 'A', sp.lockedCorners);
      transport = createTransportMultibodyController(null);
      const mounted = transport.mountIntoBridge(bridge, state, layout, interlock);
      trBoxes = mounted[0]?.trProf?.compoundBoxes || null;
    }

    if (sp.action === 'lift_3m' || sp.action === 'lift_rear' || sp.action === 'locked_twistlock_lift') {
      bridge.setHoistTarget({ x: 0, y: hookPos.y + 2.5, z: 0 }, { maxStepM: 0.04 });
    }
    const cargoCols = bridge.bodyMeta.get('cargo').colliders;
    const oogCols = sp.oog ? bridge.bodyMeta.get('oog_payload')?.colliders : null;
    let peakPenMm = 0;

    const cutFrame = sp.id === 'seed-20' ? 20 : 15;
    for (let f = 0; f < 90; f++) {
      if (f === cutFrame) {
        if (sp.action === 'cut_1_leg') rupture.queueManualCut('leg_0');
        else if (sp.action === 'cut_2_legs') { rupture.queueManualCut('leg_0'); rupture.queueManualCut('leg_1'); }
        else if (sp.action === 'cut_all_legs') { for (let i = 0; i < 4; i++) rupture.queueManualCut(`leg_${i}`); }
        rupture.flushQueuedCuts();
      }
      bridge.stepFrame(FIXED_DT);
      if (transport) transport.stepAndSync({ bridge, state: { L: sp.L, W: sp.W, H: sp.H, weight: sp.massKg / 1000 }, phy: {}, dt: FIXED_DT, interlockOverride: interlock });
      rupture.stepFrame(FIXED_DT);
      const cTf = bridge.getTransform('cargo');
      const aabb = computeCompoundWorldAabb(cargoCols, cTf);
      let penMm = 0;
      if (trBoxes && bridge.backend.bodies.has('trailer_A')) penMm = Math.max(penMm, computeCompoundPairMaxPenMm(cargoCols, cTf, trBoxes, bridge.getTransform('trailer_A')));
      if (oogCols && bridge.bodyIds.has('oog_payload')) penMm = Math.max(penMm, computeCompoundPairMaxPenMm(cargoCols, cTf, oogCols, bridge.getTransform('oog_payload')));
      if (penMm > peakPenMm) peakPenMm = penMm;
      if (f % 15 === 0 || f === 89) {
        const v2 = cTf.linvel.x ** 2 + cTf.linvel.y ** 2 + cTf.linvel.z ** 2;
        const energyJ = +(sp.massKg * 9.81 * Math.max(0, cTf.position.y) + 0.5 * sp.massKg * v2).toFixed(1);
        const contacts = bridge.collectBodyContactPairs('cargo').map((p) => p.otherBodyId);
        trace.push({ frame: f, minY: +aabb.minY.toFixed(4), vy: +cTf.linvel.y.toFixed(3), maxPenMm: penMm, energyJ, contacts });
      }
    }
    fs.mkdirSync(OUT_DIR, { recursive: true });
    const outPath = path.join(OUT_DIR, `${sp.id}.json`);
    const payload = { id: sp.id, label: sp.label, peakPenMm, frames: trace };
    fs.writeFileSync(outPath, JSON.stringify(payload, null, 2), 'utf8');
    if (!quiet) {
      console.log(`=== REPLAY [${sp.id}] ${sp.label} ===`);
      for (const r of trace) console.log(`  f=${String(r.frame).padStart(2, '0')} | minY=${r.minY.toFixed(3)}m | vy=${r.vy.toFixed(2)}m/s | pen=${r.maxPenMm.toFixed(1)}mm | E=${r.energyJ}J | contacts=[${r.contacts.join(',')}]`);
      console.log(`✅ Trace saved -> ${path.relative(ROOT, outPath)} (peakPenMm=${peakPenMm.toFixed(2)}mm)`);
    }
    return payload;
  } finally { bridge.dispose(); }
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url))) {
  const id = process.argv[2] || 'seed-20';
  replayPhysicsCase(id).catch((err) => { console.error('❌ [replay_physics_case]:', err); process.exit(1); });
}
