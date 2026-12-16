// @purpose: Tầng L3 Physics Truth — Pairwise Covering-Array 55/55 ca chạy vật lý Rapier3D thật (phủ 100% cặp {11 cargo ISO+Project, beam, context, chaosAction, env}) + Tập Holdout cố định Headless Node
import { describe, it, expect } from 'vitest';
import { TwoWayCableCoupler } from '../../src/rigging/TwoWayCableCoupler.js';
import { DynamicRuptureHandler } from '../../src/rigging/DynamicRuptureHandler.js';
import { createTransportMultibodyController } from '../../src/rigging/TransportMultibodyPhysics.js';
import { computeTransferScenarioLayout } from '../../src/core/TractorTrailerCoupler.js';
import {
  L3_DOMAINS, L3_HOLDOUT_CASES, generatePairwiseCoveringArray, verifyPairwiseCoverage
} from './helpers/covering_array_gen.js';
import {
  FIXED_DT, createHeadlessBridge, stepFrames, makeInterlock,
  computeCompoundWorldAabb, computeCompoundPairMaxPenMm,
  getProjectCargoContractLoaded, buildProjectContractRigSpec, applyProjectContractToBridgeCargo
} from './helpers/truth_harness.js';

const ISO_CARGO_SPECS = Object.freeze({
  '22G1': { isIso: true, isoCode: '22G1', cargoType: 'iso20', L: 6.058, W: 2.438, H: 2.591, massKg: 20000 },
  '42G1': { isIso: true, isoCode: '42G1', cargoType: 'iso40', L: 12.192, W: 2.438, H: 2.591, massKg: 26000 },
  '42P3': { isIso: true, isoCode: '42P3', cargoType: 'flatrack', shape: 'flatrack', L: 12.192, W: 2.438, H: 2.591, massKg: 5200, oog: { L: 10.6, W: 2.3, H: 1.9, massKg: 14000, lashSecured: false } },
  '22T6': { isIso: true, isoCode: '22T6', cargoType: 'tank20', L: 6.058, W: 2.438, H: 2.591, massKg: 24000 }
});

function resolveL3CargoSpec(cargoId, isWet) {
  if (ISO_CARGO_SPECS[cargoId]) return { ...ISO_CARGO_SPECS[cargoId], projectRig: null };
  const loadedContract = getProjectCargoContractLoaded(cargoId);
  const rig = buildProjectContractRigSpec(loadedContract || cargoId, { isWet });
  if (!rig) throw new Error(`Missing physics contract for L3 cargo "${cargoId}"`);
  return {
    isIso: false,
    isoCode: null,
    cargoType: rig.assetId === 'wooden_crate' ? 'crate' : rig.assetId,
    L: rig.L,
    W: rig.W,
    H: rig.H,
    massKg: rig.massKg,
    cogLocal: rig.centerOfMass,
    friction: rig.friction,
    restitution: rig.restitution,
    projectRig: rig
  };
}

async function runHeadlessCase(tc) {
  const isWet = tc.env === 'high_wind_wet';
  const spec = resolveL3CargoSpec(tc.cargo, isWet);
  const bridge = await createHeadlessBridge();
  const defects = [];
  try {
    const coupler = new TwoWayCableCoupler(bridge);
    const rupture = new DynamicRuptureHandler({ bridge, coupler });
    const useTrailer = tc.context !== 'none' && spec.isIso;
    const layout = useTrailer ? computeTransferScenarioLayout({ mode: tc.context, isIsoContainer: true, isoCode: spec.isoCode, L: spec.L, W: spec.W, H: spec.H, seed: tc.seed }) : null;
    const baseY = (useTrailer && tc.context === 'trailer_to_ground') ? (layout?.supportYAtOrigin || 1.45) : 0;
    const lockedLift = tc.chaosAction === 'locked_twistlock_lift' && useTrailer;
    const startClearance = lockedLift ? 0.04 : 2.2;
    const cargoPos = { x: 0, y: baseY + spec.H * 0.5 + startClearance, z: 0 };
    const hasBeam = tc.beam !== 'bridle_sling';
    const beamY = cargoPos.y + spec.H * 0.5 + 2.4;
    const hookPos = { x: 0, y: hasBeam ? beamY + 3.2 : cargoPos.y + spec.H * 0.5 + 4.8, z: 0 };

    const beamSpec = hasBeam ? {
      id: 'spreader_beam',
      type: tc.beam === 'h_beam' ? 'h_beam' : (tc.beam === 'basket_spreader' ? 'basket' : 'spreader'),
      L: Math.max(1.8, Math.min(spec.L, 12.0)),
      W: tc.beam === 'h_beam' ? spec.W : 0.45,
      H: 0.44,
      massKg: 1400,
      pos: { x: 0, y: beamY, z: 0 }
    } : null;

    bridge.buildRiggingChain({
      hookPos,
      cargo: { ...spec, pos: cargoPos, friction: spec.friction ?? (isWet ? 0.25 : 0.45) },
      oogPayload: spec.oog || null,
      beam: beamSpec,
      floorY: 0
    });

    if (!spec.isIso && spec.projectRig) {
      applyProjectContractToBridgeCargo(bridge, getProjectCargoContractLoaded(tc.cargo) || tc.cargo, { isWet });
    }

    const hx = spec.L * 0.46, hz = spec.W * 0.44, hy = spec.H * 0.5;
    const upperBody = hasBeam ? 'spreader_beam' : 'hook_block';
    if (hasBeam) {
      for (let i = 0; i < 2; i++) {
        const bx = i === 0 ? hx * 0.85 : -hx * 0.85;
        const wA = bridge.localToWorld('hook_block', { x: 0, y: -0.25, z: 0 });
        const wB = bridge.localToWorld('spreader_beam', { x: bx, y: 0.22, z: 0 });
        coupler.registerCableLink({ id: `upper_${i}`, bodyA: 'hook_block', localAnchorA: { x: 0, y: -0.25, z: 0 }, bodyB: 'spreader_beam', localAnchorB: { x: bx, y: 0.22, z: 0 }, restLengthM: Math.hypot(wB.x - wA.x, wB.y - wA.y, wB.z - wA.z) });
      }
    }
    const anchors = spec.projectRig?.liftAnchors?.length === 4
      ? spec.projectRig.liftAnchors
      : [{ x: hx, y: hy, z: hz }, { x: hx, y: hy, z: -hz }, { x: -hx, y: hy, z: hz }, { x: -hx, y: hy, z: -hz }];
    anchors.forEach((c, i) => {
      const aLocal = hasBeam ? { x: c.x * 0.85, y: -0.22, z: tc.beam === 'h_beam' ? c.z : 0 } : { x: 0, y: -0.25, z: 0 };
      const bLocal = { x: c.x, y: c.y, z: c.z };
      const wA = bridge.localToWorld(upperBody, aLocal);
      const wB = bridge.localToWorld('cargo', bLocal);
      coupler.registerCableLink({ id: `leg_${i}`, bodyA: upperBody, localAnchorA: aLocal, bodyB: 'cargo', localAnchorB: bLocal, restLengthM: Math.hypot(wB.x - wA.x, wB.y - wA.y, wB.z - wA.z) });
    });

    let transport = null, interlock = null, trBoxes = null;
    if (useTrailer && layout) {
      const state = { L: spec.L, W: spec.W, H: spec.H, weight: spec.massKg / 1000, cargoType: spec.cargoType, isoCode: spec.isoCode, transportMode: tc.context };
      interlock = makeInterlock(layout, tc.context, lockedLift ? ['FL', 'FR', 'RL', 'RR'] : []);
      transport = createTransportMultibodyController(null);
      const mounted = transport.mountIntoBridge(bridge, state, layout, interlock);
      trBoxes = mounted[0]?.trProf?.compoundBoxes || null;
      const trMass0 = bridge.backend.bodies.get('trailer_A')?.mass?.() ?? 0;
      if (trMass0 <= 0) defects.push('trailer_mass_zero_init');
    }

    if (tc.chaosAction === 'cut_1_leg') rupture.queueManualCut('leg_0');
    else if (tc.chaosAction === 'cut_all_legs') { for (let i = 0; i < 4; i++) rupture.queueManualCut(`leg_${i}`); }
    else if (tc.chaosAction === 'cut_1_upper' && hasBeam) rupture.queueManualCut('upper_0');
    else if (tc.chaosAction === 'cut_1_upper' && !hasBeam) rupture.queueManualCut('leg_0');
    if (lockedLift) bridge.setHoistTarget({ x: 0, y: hookPos.y + 1.8, z: 0 }, { maxStepM: 0.04 });

    let prev = bridge.getTransform('cargo').position;
    const cargoCols = bridge.bodyMeta.get('cargo').colliders;
    if (!cargoCols?.length) defects.push('empty_cargo_colliders');
    stepFrames(bridge, 45, FIXED_DT, (f) => {
      if (f === 5) rupture.flushQueuedCuts();
      if (isWet) bridge.backend.addForceAtPoint('cargo', { x: 0, y: 0, z: 2200 }, bridge.getTransform('cargo').position);
      if (transport) transport.stepAndSync({ bridge, state: { L: spec.L, W: spec.W, H: spec.H, weight: spec.massKg / 1000 }, phy: {}, dt: FIXED_DT, interlockOverride: interlock });
      rupture.stepFrame(FIXED_DT);
      const cTf = bridge.getTransform('cargo');
      if (!Number.isFinite(cTf.position.x) || !Number.isFinite(cTf.position.y) || !Number.isFinite(cTf.position.z)) {
        defects.push(`nan_at_f${f}`); return;
      }
      const aabb = computeCompoundWorldAabb(cargoCols, cTf);
      if (aabb.minY < -0.012) defects.push(`floor_sink_${(aabb.minY * 1000).toFixed(1)}mm_f${f}`);
      const jump = Math.hypot(cTf.position.x - prev.x, cTf.position.y - prev.y, cTf.position.z - prev.z);
      if (jump > 0.45) defects.push(`jump_${jump.toFixed(2)}m_f${f}`);
      if (cTf.position.y > hookPos.y + 1.5) defects.push(`ufo_y=${cTf.position.y.toFixed(2)}m_f${f}`);
      if (trBoxes && bridge.backend.bodies.has('trailer_A')) {
        const pen = computeCompoundPairMaxPenMm(cargoCols, cTf, trBoxes, bridge.getTransform('trailer_A'));
        if (pen > 12.0) defects.push(`trailer_pen_${pen}mm_f${f}`);
      }
      prev = cTf.position;
    });
  } finally { bridge.dispose(); }
  return defects;
}

describe('L3 — Pairwise Covering-Array Fuzz (55/55 real Rapier3D cases, 100% 2-wise) + Fixed Holdout', () => {
  const cases = generatePairwiseCoveringArray(L3_DOMAINS, 8101);

  it('L3.1 Covering-Array guarantees 100% pairwise coverage across all 11 cargos & 5 dimensions (55 cases)', () => {
    const cov = verifyPairwiseCoverage(cases, L3_DOMAINS);
    expect(cov.coveragePct).toBe(100);
    expect(cases.length).toBe(55);
  });

  it('L3.2 All 55/55 Pairwise Covering-Array cases pass strict headless Rapier3D physics invariants', async () => {
    const failures = [];
    for (const tc of cases) {
      const defects = await runHeadlessCase(tc);
      if (defects.length > 0) failures.push(`${tc.id}(${tc.cargo}/${tc.beam}/${tc.context}/${tc.chaosAction}): ${defects[0]}`);
    }
    expect(failures, `Covering-Array failed ${failures.length}/${cases.length} cases:\n${failures.join('\n')}`).toEqual([]);
  }, 60000);

  it('L3.3 Fixed Holdout set (6 unseen combinations) passes all strict headless physics invariants', async () => {
    const failures = [];
    for (const tc of L3_HOLDOUT_CASES) {
      const defects = await runHeadlessCase(tc);
      if (defects.length > 0) failures.push(`${tc.id}(${tc.cargo}/${tc.beam}/${tc.context}/${tc.chaosAction}): ${defects[0]}`);
    }
    expect(failures, `Holdout failed ${failures.length}/${L3_HOLDOUT_CASES.length} cases:\n${failures.join('\n')}`).toEqual([]);
  }, 30000);
});
