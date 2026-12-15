// @purpose: Tầng L1 Production-Path (Pha 5B.2) — 6 kịch bản 10s dùng chung ProductionColliderBuilder + RiggingMultibodyBridge phơi bày trung thực cụm lỗi AAA-U1 trên Headless Node
import { describe, it, expect } from 'vitest';
import { TwoWayCableCoupler } from '../../src/rigging/TwoWayCableCoupler.js';
import { createTransportMultibodyController } from '../../src/rigging/TransportMultibodyPhysics.js';
import { computeTransferScenarioLayout } from '../../src/core/TractorTrailerCoupler.js';
import { buildOogPayloadBodySpec } from '../../src/core/physics-world/RiggingCompoundColliders.js';
import { buildTrailerDeckGuardCollider, buildContractCompoundBoxes } from '../../src/core/ProductionColliderBuilder.js';
import {
  FIXED_DT, createHeadlessBridge, stepFrames, makeInterlock,
  computeCompoundWorldAabb, computeCompoundPairMaxPenMm,
  buildProductionCargoColliders, buildHBeamCrossColliders,
  getIsoContainerContract, getTransportContract
} from './helpers/truth_harness.js';

function attachCargoExtras(bridge, opts) {
  const full = buildProductionCargoColliders(opts);
  const meta = bridge.bodyMeta.get('cargo');
  const have = new Set((meta?.colliders || []).map((c) => c.name));
  for (const col of full) if (!have.has(col.name)) { bridge.backend.addCollider('cargo', col); meta.colliders.push(col); }
  return meta.colliders;
}

function addDunnage(bridge, L = 12.0, W = 2.4, h = 0.15) {
  return [-L * 0.26, L * 0.26].map((x, i) => {
    const id = `dunnage_live_${i}`, c = [{ name: id, type: 'box', hx: 0.15, hy: h * 0.5, hz: W * 0.55, friction: 0.60, restitution: 0.06 }];
    bridge.registerDynamicEntity({ id, type: 'fixed', position: { x, y: h * 0.5, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } }, c);
    return { id, col: c[0], tf: bridge.getTransform(id) };
  });
}

function attach4LegRig(bridge, coupler, L, W, H, beamType = 'frame') {
  if (beamType === 'frame' && bridge.bodyIds.has('spreader_beam')) {
    const meta = bridge.bodyMeta.get('spreader_beam');
    for (const c of buildHBeamCrossColliders({ L, W })) { bridge.backend.addCollider('spreader_beam', c); meta.colliders.push(c); }
  }
  const hasBeam = bridge.bodyIds.has('spreader_beam'), hx = L * 0.45, hz = W * 0.45, hy = H * 0.5;
  if (hasBeam) {
    [-hx * 0.85, hx * 0.85].forEach((bx, i) => {
      const wA = bridge.localToWorld('hook_block', { x: 0, y: -0.25, z: 0 }), wB = bridge.localToWorld('spreader_beam', { x: bx, y: 0.22, z: 0 });
      coupler.registerCableLink({ id: `upper_${i}`, bodyA: 'hook_block', localAnchorA: { x: 0, y: -0.25, z: 0 }, bodyB: 'spreader_beam', localAnchorB: { x: bx, y: 0.22, z: 0 }, restLengthM: Math.hypot(wB.x - wA.x, wB.y - wA.y, wB.z - wA.z), diameterMm: 28, material: 'wire', mblN: 450000 });
    });
  }
  [[hx, hz], [hx, -hz], [-hx, hz], [-hx, -hz]].forEach(([cx, cz], i) => {
    const parent = hasBeam ? 'spreader_beam' : 'hook_block', aLoc = hasBeam ? { x: cx, y: -0.22, z: cz } : { x: 0, y: -0.25, z: 0 };
    const wA = bridge.localToWorld(parent, aLoc), wB = bridge.localToWorld('cargo', { x: cx, y: hy, z: cz });
    coupler.registerCableLink({ id: `leg_${i}`, bodyA: parent, localAnchorA: aLoc, bodyB: 'cargo', localAnchorB: { x: cx, y: hy, z: cz }, restLengthM: Math.hypot(wB.x - wA.x, wB.y - wA.y, wB.z - wA.z), diameterMm: 22, material: 'wire', mblN: 360000 });
  });
}

describe('L1 Production-Path Bridge (Pha 5B.2 — 10s Headless Node via ProductionColliderBuilder)', () => {
  it('5B.2a Dunnage drop/rest (pipe, 42U1, transformer — 10s): pen <= 12mm', async () => {
    const cases = [
      { name: 'pipe', cargoType: 'pipe', isoCode: '', L: 11.8, W: 2.2, H: 2.2, massKg: 14000, dropH: 0.8 },
      { name: '42U1', cargoType: 'iso40', isoCode: '42U1', L: 12.192, W: 2.438, H: 2.591, massKg: 24000, dropH: 0.3 },
      { name: 'transformer', cargoType: 'transformer', isoCode: '', L: 4.8, W: 2.6, H: 3.1, massKg: 28000, dropH: 0.4 }
    ];
    for (const c of cases) {
      const bridge = await createHeadlessBridge();
      try {
        bridge.buildRiggingChain({ hookPos: { x: 0, y: 12, z: 0 }, cargo: { cargoType: c.cargoType, L: c.L, W: c.W, H: c.H, massKg: c.massKg, pos: { x: 0, y: 0.15 + c.H * 0.5 + c.dropH, z: 0 } }, floorY: 0 });
        const cargoCols = attachCargoExtras(bridge, { ...c, isoContract: c.isoCode ? getIsoContainerContract(c.isoCode) : null });
        const dunnage = addDunnage(bridge, c.L, c.W, 0.15);
        let peakPenMm = 0, minY = Infinity;
        stepFrames(bridge, 600, FIXED_DT, () => {
          const tf = bridge.getTransform('cargo'), aabb = computeCompoundWorldAabb(cargoCols, tf);
          if (aabb.minY < minY) minY = aabb.minY;
          for (const d of dunnage) peakPenMm = Math.max(peakPenMm, computeCompoundPairMaxPenMm(cargoCols, tf, [d.col], d.tf));
        });
        expect(minY, `${c.name} floor minY`).toBeGreaterThanOrEqual(-0.008);
        expect(peakPenMm, `${c.name} × dunnage peakPenMm`).toBeLessThanOrEqual(12.0);
      } finally { bridge.dispose(); }
    }
  }, 25000);

  it('5B.2b H_Beam + cut_1_leg over Skeleton Trailers (42G1×40ft & 22T6×20ft — 10s, #1/#8/#12)', async () => {
    const cases = [
      { id: '42G1_skel40', iso: '42G1', L: 12.192, W: 2.438, H: 2.591, massKg: 24000, trId: 'SKELETON_40FT_STRAIGHT' },
      { id: '22T6_skel20', iso: '22T6', L: 6.058, W: 2.438, H: 2.591, massKg: 22000, trId: 'SKELETON_20FT_2AXLE' }
    ];
    for (const c of cases) {
      const bridge = await createHeadlessBridge();
      try {
        const layout = computeTransferScenarioLayout({ mode: 'trailer_to_ground', isIsoContainer: true, isoCode: c.iso, L: c.L, W: c.W, H: c.H, trailerAId: c.trId, seed: 1 });
        const supY = layout.supportYAtOrigin || 1.45, startY = supY + c.H * 0.5 + 0.75;
        const state = { L: c.L, W: c.W, H: c.H, weight: c.massKg / 1000, cargoType: 'iso', isoCode: c.iso, beamType: 'frame', transportMode: 'trailer_to_ground', transportTrailerAId: c.trId };
        bridge.buildRiggingChain({
          hookPos: { x: 0, y: startY + c.H * 0.5 + 5.2, z: 0 },
          beam: { id: 'spreader_beam', type: 'h_beam', L: c.L * 0.9, W: c.W * 0.96, H: 0.44, massKg: 2200, pos: { x: 0, y: startY + c.H * 0.5 + 2.4, z: 0 } },
          cargo: { L: c.L, W: c.W, H: c.H, massKg: c.massKg, pos: { x: 0, y: startY, z: 0 } }, floorY: 0
        });
        const cargoCols = attachCargoExtras(bridge, { cargoType: 'iso', isoCode: c.iso, isoContract: getIsoContainerContract(c.iso), L: c.L, W: c.W, H: c.H });
        const coupler = new TwoWayCableCoupler(bridge);
        attach4LegRig(bridge, coupler, c.L, c.W, c.H, 'frame');
        const interlock = makeInterlock(layout, 'trailer_to_ground', []);
        const transport = createTransportMultibodyController(null);
        transport.mountIntoBridge(bridge, state, layout, interlock);
        const trMeta = bridge.bodyMeta.get('trailer_A');
        const trGuard = buildTrailerDeckGuardCollider({ deckFootprintWorld: layout.rigs[0]?.transform?.deckFootprintWorld, trailerOrigin: bridge.getTransform('trailer_A').position, deckTopY: supY });
        if (trGuard && trMeta) { bridge.backend.addCollider('trailer_A', trGuard); trMeta.colliders.push(trGuard); }
        const trProf = transport.getMountedRig?.('A')?.trProf || { bodyOrigin: bridge.getTransform('trailer_A').position, meshOriginWorld: { x: 0, y: 0, z: 0 } };
        const trBakedCols = buildContractCompoundBoxes(getTransportContract('trailer', c.trId), {
          originOffset: { x: trProf.bodyOrigin.x - (trProf.meshOriginWorld?.x || 0), y: trProf.bodyOrigin.y, z: 0 }
        });
        coupler.detachCableLink('leg_0');

        let peakColPenMm = 0, peakBakedPenMm = 0;
        stepFrames(bridge, 600, FIXED_DT, () => {
          transport.stepAndSync({ bridge, state, phy: {}, dt: FIXED_DT, interlockOverride: interlock });
          const cTf = bridge.getTransform('cargo'), trTf = bridge.getTransform('trailer_A');
          peakColPenMm = Math.max(peakColPenMm, computeCompoundPairMaxPenMm(cargoCols, cTf, trMeta.colliders, trTf));
          if (trBakedCols.length) peakBakedPenMm = Math.max(peakBakedPenMm, computeCompoundPairMaxPenMm(cargoCols, cTf, trBakedCols, trTf));
        });
        expect(peakColPenMm, `${c.id} collider×collider pen`).toBeLessThanOrEqual(12.0);
        expect(peakBakedPenMm, `${c.id} cargo×bakedTrailerMesh pen`).toBeLessThanOrEqual(12.0);
      } finally { bridge.dispose(); }
    }
  }, 30000);

  it('5B.2c Trailer × Tractor Kingpin/Fifth-Wheel (20ft skeleton × cabover — 10s lateral load)', async () => {
    const bridge = await createHeadlessBridge();
    try {
      const layout = computeTransferScenarioLayout({ mode: 'trailer_to_ground', isIsoContainer: true, isoCode: '22G1', L: 6.058, W: 2.438, H: 2.591, trailerAId: 'SKELETON_20FT_2AXLE', seed: 19 });
      const supY = layout.supportYAtOrigin || 1.45;
      const state = { L: 6.058, W: 2.438, H: 2.591, weight: 20, cargoType: 'iso20', isoCode: '22G1', transportMode: 'trailer_to_ground' };
      bridge.buildRiggingChain({ hookPos: { x: 0, y: 12, z: 0 }, cargo: { L: 6.058, W: 2.438, H: 2.591, massKg: 20000, pos: { x: 0, y: supY + 2.591 * 0.5 + 0.01, z: 0 } }, floorY: 0 });
      const interlock = makeInterlock(layout, 'trailer_to_ground', ['FL', 'FR', 'RL', 'RR']);
      const transport = createTransportMultibodyController(null);
      transport.mountIntoBridge(bridge, state, layout, interlock);
      let maxKpGapMm = 0, maxNonCouplerPenMm = 0;
      const trCols = bridge.bodyMeta.get('trailer_A').colliders;
      const tcCols = bridge.bodyMeta.get('tractor_A').colliders.filter((c) => !/fifthwheel|chassis/i.test(c.name || ''));
      stepFrames(bridge, 600, FIXED_DT, (f) => {
        if (f === 60) bridge.backend.applyImpulseAtPoint('trailer_A', { x: 0, y: 0, z: 18000 }, bridge.getTransform('trailer_A').position);
        transport.stepAndSync({ bridge, state, phy: {}, dt: FIXED_DT, interlockOverride: interlock });
        const tel = transport.getTelemetry();
        if (tel?.kingpinSeparationM != null) maxKpGapMm = Math.max(maxKpGapMm, tel.kingpinSeparationM * 1000);
        maxNonCouplerPenMm = Math.max(maxNonCouplerPenMm, computeCompoundPairMaxPenMm(trCols, bridge.getTransform('trailer_A'), tcCols, bridge.getTransform('tractor_A')));
      });
      expect(maxKpGapMm, 'Kingpin separation mm').toBeLessThanOrEqual(25.0);
      expect(maxNonCouplerPenMm, 'Trailer × Tractor cab/wheel pen mm').toBeLessThanOrEqual(12.0);
    } finally { bridge.dispose(); }
  }, 20000);

  it('5B.2d Flat Rack 42P3 × OOG (11.60m crate — eccentric hoist + cut_2_legs 10s, #20)', async () => {
    const bridge = await createHeadlessBridge();
    try {
      const L = 12.192, W = 2.438, H = 2.591, deckH = 0.654, deckTopLocalY = -H * 0.5 + deckH;
      const cargo = { shape: 'flatrack', L, W, H, massKg: 5200, deckThickness: deckH, deckTopLocalY, wallThickness: 0.28, pos: { x: 0, y: 4.5, z: 0 }, cogLocal: { x: 0.45, y: 0, z: 0.15 } };
      const oogPayload = { massKg: 18000, L: 11.60, W: 2.30, H: 1.90, localCenter: { x: 0, y: deckTopLocalY + 0.95 + 0.03, z: 0 }, lashSecured: false };
      bridge.buildRiggingChain({ hookPos: { x: 0, y: 12.5, z: 0 }, cargo, oogPayload, floorY: 0 });
      const coupler = new TwoWayCableCoupler(bridge);
      attach4LegRig(bridge, coupler, L, W, H, 'none');
      coupler.detachCableLink('leg_0'); coupler.detachCableLink('leg_1');
      const frCols = bridge.bodyMeta.get('cargo').colliders, oogCols = bridge.bodyMeta.get('oog_payload')?.colliders || [buildOogPayloadBodySpec({ cargo, oog: oogPayload }).collider].filter(Boolean);
      let peakPenMm = 0;
      stepFrames(bridge, 600, FIXED_DT, () => {
        peakPenMm = Math.max(peakPenMm, computeCompoundPairMaxPenMm(frCols, bridge.getTransform('cargo'), oogCols, bridge.getTransform('oog_payload')));
      });
      expect(peakPenMm, '42P3 FlatRack × OOG pen mm').toBeLessThanOrEqual(12.0);
    } finally { bridge.dispose(); }
  }, 20000);

  it('5B.2e Flatbed Drop after cut_2_legs (transformer & pipe × FLATBED_STD_40FT — 10s, #2/#14)', async () => {
    const cases = [
      { name: 'transformer', cargoType: 'transformer', L: 4.8, W: 2.6, H: 3.1, massKg: 28000 },
      { name: 'pipe', cargoType: 'pipe', L: 11.8, W: 2.2, H: 2.2, massKg: 14000 }
    ];
    for (const c of cases) {
      const bridge = await createHeadlessBridge();
      try {
        const layout = computeTransferScenarioLayout({ mode: 'trailer_to_ground', isIsoContainer: false, L: c.L, W: c.W, H: c.H, trailerAId: 'FLATBED_STD_40FT', seed: 2 });
        const supY = layout.supportYAtOrigin || 1.45, startY = supY + c.H * 0.5 + 3.0;
        const state = { L: c.L, W: c.W, H: c.H, weight: c.massKg / 1000, cargoType: c.cargoType, transportMode: 'trailer_to_ground', transportTrailerAId: 'FLATBED_STD_40FT' };
        bridge.buildRiggingChain({ hookPos: { x: 0, y: startY + c.H * 0.5 + 5.0, z: 0 }, cargo: { cargoType: c.cargoType, L: c.L, W: c.W, H: c.H, massKg: c.massKg, pos: { x: 0, y: startY, z: 0 } }, floorY: 0 });
        const cargoCols = attachCargoExtras(bridge, c);
        const coupler = new TwoWayCableCoupler(bridge);
        attach4LegRig(bridge, coupler, c.L, c.W, c.H, 'none');
        const interlock = makeInterlock(layout, 'trailer_to_ground', []);
        const transport = createTransportMultibodyController(null);
        transport.mountIntoBridge(bridge, state, layout, interlock);
        const trMeta = bridge.bodyMeta.get('trailer_A');
        const trGuard = buildTrailerDeckGuardCollider({ deckFootprintWorld: layout.rigs[0]?.transform?.deckFootprintWorld, trailerOrigin: bridge.getTransform('trailer_A').position, deckTopY: supY });
        if (trGuard && trMeta) { bridge.backend.addCollider('trailer_A', trGuard); trMeta.colliders.push(trGuard); }
        coupler.detachCableLink('leg_0'); coupler.detachCableLink('leg_1');
        let peakPenMm = 0;
        stepFrames(bridge, 600, FIXED_DT, () => {
          transport.stepAndSync({ bridge, state, phy: {}, dt: FIXED_DT, interlockOverride: interlock });
          peakPenMm = Math.max(peakPenMm, computeCompoundPairMaxPenMm(cargoCols, bridge.getTransform('cargo'), trMeta.colliders, bridge.getTransform('trailer_A')));
        });
        expect(peakPenMm, `${c.name} × FLATBED_STD_40FT pen mm`).toBeLessThanOrEqual(12.0);
      } finally { bridge.dispose(); }
    }
  }, 30000);

  it('5B.2f 3-Container Vertical Stack (22G1 × 3 — 10s stability, drift < 30mm, pen <= 12mm)', async () => {
    const bridge = await createHeadlessBridge();
    try {
      bridge.registerDynamicEntity({ id: 'floor', type: 'fixed', position: { x: 0, y: -0.25, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } }, [{ name: 'floor_slab', type: 'box', hx: 40, hy: 0.25, hz: 40, friction: 0.7, restitution: 0.04 }]);
      const L = 6.058, W = 2.438, H = 2.591, cols = buildProductionCargoColliders({ cargoType: 'iso20', isoCode: '22G1', isoContract: getIsoContainerContract('22G1'), L, W, H });
      for (let i = 0; i < 3; i++) {
        bridge.registerDynamicEntity({ id: `stack_${i}`, type: 'dynamic', mass: 24000, position: { x: 0, y: H * (i + 0.5) + 0.002 * i, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, linearDamping: 0.15, angularDamping: 0.35 }, cols, { x: 0, y: 0, z: 0 }, { l: L, h: H, w: W });
      }
      let peakPenMm = 0;
      stepFrames(bridge, 600, FIXED_DT, () => {
        for (let i = 0; i < 2; i++) peakPenMm = Math.max(peakPenMm, computeCompoundPairMaxPenMm(cols, bridge.getTransform(`stack_${i}`), cols, bridge.getTransform(`stack_${i + 1}`)));
      });
      const top = bridge.getTransform('stack_2');
      expect(peakPenMm, 'Stack inter-layer pen mm').toBeLessThanOrEqual(12.0);
      expect(Math.hypot(top.position.x, top.position.z) * 1000, 'Top drift mm').toBeLessThan(30.0);
      expect(Math.hypot(top.linvel.x, top.linvel.y, top.linvel.z), 'Top speed m/s').toBeLessThan(0.05);
    } finally { bridge.dispose(); }
  }, 20000);
});
