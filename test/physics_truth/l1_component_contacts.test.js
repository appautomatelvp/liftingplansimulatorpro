// @purpose: Tầng L1 Physics Truth — Ma trận tiếp xúc từng cặp tài sản thật (Container×Floor, Container×Trailer 4-gù/1-gù, FlatRack×OOG, Beam×Container, Crate×Floor, Pipe×Floor) & Stack 3 Container 10s
import { describe, it, expect } from 'vitest';
import { TwoWayCableCoupler } from '../../src/rigging/TwoWayCableCoupler.js';
import { createTransportMultibodyController } from '../../src/rigging/TransportMultibodyPhysics.js';
import { computeTransferScenarioLayout } from '../../src/core/TractorTrailerCoupler.js';
import { buildOogPayloadBodySpec, buildCargoColliders } from '../../src/core/physics-world/RiggingCompoundColliders.js';
import {
  FIXED_DT, createHeadlessBackend, createHeadlessBridge, stepFrames, makeInterlock,
  computeCompoundWorldAabb, computeCompoundPairMaxPenMm
} from './helpers/truth_harness.js';

describe('L1 — Asset-Pair Component Contacts & 3-Container 10s Stack (Headless Node)', () => {
  it('L1.1 Container x Floor: settles within +-8mm AND collectBodyContactPairs reports real floor contact point', async () => {
    const bridge = await createHeadlessBridge();
    try {
      const cargo = { L: 6.058, W: 2.438, H: 2.591, massKg: 24000, pos: { x: 0, y: 2.591 * 0.5 + 0.15, z: 0 } };
      bridge.buildRiggingChain({ hookPos: { x: 0, y: 12, z: 0 }, cargo, floorY: 0 });
      stepFrames(bridge, 90);
      const tf = bridge.getTransform('cargo');
      const aabb = computeCompoundWorldAabb(bridge.bodyMeta.get('cargo').colliders, tf);
      expect(aabb.minY).toBeGreaterThanOrEqual(-0.008);
      expect(aabb.minY).toBeLessThanOrEqual(0.008);
      const pairs = bridge.collectBodyContactPairs('cargo');
      const floorPair = pairs.find((p) => p.otherBodyId === 'floor');
      expect(floorPair, 'collectBodyContactPairs must report true floor contact manifold').toBeDefined();
      expect(Math.abs(floorPair.worldPoint.y)).toBeLessThanOrEqual(0.05);
    } finally { bridge.dispose(); }
  });

  it('L1.2a Container x Trailer (4 locked twistlocks + 50mm anchor offset): ZERO Baumgarte skyrocket explosion & instant trailer mass > 0', async () => {
    const bridge = await createHeadlessBridge();
    try {
      const layout = computeTransferScenarioLayout({ mode: 'trailer_to_ground', isIsoContainer: true, isoCode: '22G1', L: 6.058, W: 2.438, H: 2.591, seed: 8 });
      const supportY = layout.supportYAtOrigin || 1.45;
      const state = { L: 6.058, W: 2.438, H: 2.591, weight: 20, cargoType: 'iso20', isoCode: '22G1', transportMode: 'trailer_to_ground' };
      bridge.buildRiggingChain({
        hookPos: { x: 0, y: 10.5, z: 0 },
        cargo: { L: 6.058, W: 2.438, H: 2.591, massKg: 20000, pos: { x: 0, y: supportY + 2.591 * 0.5 + 0.05, z: 0 } },
        floorY: 0
      });
      const interlock = makeInterlock(layout, 'trailer_to_ground', ['FL', 'FR', 'RL', 'RR']);
      const transport = createTransportMultibodyController(null);
      transport.mountIntoBridge(bridge, state, layout, interlock);

      const trMassImmediate = bridge.backend.bodies.get('trailer_A')?.mass?.() ?? 0;
      let maxCargoY = 0, maxVy = 0;
      stepFrames(bridge, 60, FIXED_DT, () => {
        transport.stepAndSync({ bridge, state, phy: {}, dt: FIXED_DT, interlockOverride: interlock });
        const cTf = bridge.getTransform('cargo');
        if (cTf.position.y > maxCargoY) maxCargoY = cTf.position.y;
        if (Math.abs(cTf.linvel.y) > maxVy) maxVy = Math.abs(cTf.linvel.y);
      });
      expect(maxCargoY, 'Baumgarte explosion must NOT launch cargo skyward').toBeLessThan(4.5);
      expect(maxVy).toBeLessThan(2.0);
      expect(transport.getTelemetry()?.kingpinSheared).toBe(false);
      expect(trMassImmediate, 'trailer_A mass must be initialized immediately after mountIntoBridge').toBeGreaterThan(1000);
    } finally { bridge.dispose(); }
  });

  it('L1.2b Container x Trailer (1 locked corner FL): unlocked rear corners MUST NOT penetrate trailer deck > 12mm', async () => {
    const bridge = await createHeadlessBridge();
    try {
      const coupler = new TwoWayCableCoupler(bridge);
      const layout = computeTransferScenarioLayout({ mode: 'trailer_to_ground', isIsoContainer: true, isoCode: '22G1', L: 6.058, W: 2.438, H: 2.591, seed: 21 });
      const supportY = layout.supportYAtOrigin || 1.45;
      const state = { L: 6.058, W: 2.438, H: 2.591, weight: 20, cargoType: 'iso20', isoCode: '22G1', transportMode: 'trailer_to_ground' };
      const cargoY0 = supportY + 2.591 * 0.5;
      bridge.buildRiggingChain({
        hookPos: { x: 0, y: cargoY0 + 5.0, z: 0 },
        cargo: { L: 6.058, W: 2.438, H: 2.591, massKg: 20000, pos: { x: 0, y: cargoY0, z: 0 } },
        floorY: 0
      });
      const interlock = makeInterlock(layout, 'trailer_to_ground', ['FL']);
      const transport = createTransportMultibodyController(null);
      const mounted = transport.mountIntoBridge(bridge, state, layout, interlock);
      const trBoxes = mounted[0].trProf.compoundBoxes;

      // Lift rear end (-X) upward while FL (+X,+Z) is jammed -> front/opposite corners tilt into trailer deck
      const anchorA = { x: -2.9, y: -0.25, z: 0 }, anchorB = { x: -2.9, y: 2.591 * 0.5, z: 0 };
      const wA = bridge.localToWorld('hook_block', anchorA), wB = bridge.localToWorld('cargo', anchorB);
      const L0 = Math.hypot(wB.x - wA.x, wB.y - wA.y, wB.z - wA.z);
      coupler.registerCableLink({ id: 'leg_rear', bodyA: 'hook_block', localAnchorA: anchorA, bodyB: 'cargo', localAnchorB: anchorB, restLengthM: L0 });
      bridge.setHoistTarget({ x: 0, y: cargoY0 + 6.5, z: 0 }, { maxStepM: 0.04 });

      let maxPenMm = 0;
      const cargoCols = bridge.bodyMeta.get('cargo').colliders;
      stepFrames(bridge, 60, FIXED_DT, () => {
        transport.stepAndSync({ bridge, state, phy: {}, dt: FIXED_DT, interlockOverride: interlock });
        const pen = computeCompoundPairMaxPenMm(cargoCols, bridge.getTransform('cargo'), trBoxes, bridge.getTransform('trailer_A'));
        if (pen > maxPenMm) maxPenMm = pen;
      });
      expect(maxPenMm).toBeLessThanOrEqual(12.0);
    } finally { bridge.dispose(); }
  });

  it('L1.3 FlatRack x OOG: collider length must match visual OOG length (<= 10mm mismatch, no silent shrink)', () => {
    const requestedOogL = 11.65;
    const spec = buildOogPayloadBodySpec({
      cargo: { L: 12.192, W: 2.438, H: 2.591, deckThickness: 0.42, wallThickness: 0.28, pos: { x: 0, y: 1.3, z: 0 } },
      oog: { L: requestedOogL, W: 2.30, H: 2.0, massKg: 14000, lashSecured: false }
    });
    expect(Math.abs(spec.dims.l - requestedOogL) * 1000).toBeLessThanOrEqual(10.0);
  });

  it('L1.4 Beam x Container: spreader settles cleanly onto cargo roof under gravity (no hover, no sink)', async () => {
    const bridge = await createHeadlessBridge();
    try {
      const cargoH = 2.591, beamH = 0.44;
      bridge.buildRiggingChain({
        hookPos: { x: 0, y: 10.0, z: 0 },
        cargo: { L: 6.058, W: 2.438, H: cargoH, massKg: 20000, pos: { x: 0, y: cargoH * 0.5, z: 0 } },
        beam: { id: 'spreader_beam', type: 'spreader', L: 6.0, W: 0.45, H: beamH, massKg: 1400, pos: { x: 0, y: cargoH + 0.55, z: 0 } },
        floorY: 0
      });
      stepFrames(bridge, 120);
      const cAabb = computeCompoundWorldAabb(bridge.bodyMeta.get('cargo').colliders, bridge.getTransform('cargo'));
      const bTf = bridge.getTransform('spreader_beam');
      const bAabb = computeCompoundWorldAabb(bridge.bodyMeta.get('spreader_beam').colliders, bTf);
      const gap = bAabb.minY - cAabb.maxY;
      expect(gap).toBeGreaterThanOrEqual(-0.008);
      expect(gap).toBeLessThanOrEqual(0.018);
      expect(Math.abs(bTf.linvel.y)).toBeLessThan(0.05);
    } finally { bridge.dispose(); }
  });

  it('L1.5 Wooden Crate x Floor (2.5m drop): zero floor sink AND real floor impact manifold reported', async () => {
    const bridge = await createHeadlessBridge();
    try {
      const H = 2.4;
      bridge.buildRiggingChain({
        hookPos: { x: 0, y: 14, z: 0 },
        cargo: { cargoType: 'crate', L: 5.8, W: 2.3, H, massKg: 19000, pos: { x: 0, y: H * 0.5 + 2.5, z: 0 } },
        floorY: 0
      });
      let sawFloorContact = false, minFloorY = Infinity;
      stepFrames(bridge, 100, FIXED_DT, () => {
        const aabb = computeCompoundWorldAabb(bridge.bodyMeta.get('cargo').colliders, bridge.getTransform('cargo'));
        if (aabb.minY < minFloorY) minFloorY = aabb.minY;
        const pairs = bridge.collectBodyContactPairs('cargo');
        if (pairs.some((p) => p.otherBodyId === 'floor' && p.normalForceN > 1000)) sawFloorContact = true;
      });
      expect(minFloorY).toBeGreaterThanOrEqual(-0.008);
      expect(sawFloorContact, 'wooden_crate drop must register real floor contact manifold').toBe(true);
    } finally { bridge.dispose(); }
  });

  it('L1.6 Pipe x Floor: settles at true diameter (center.y < 0.60m, minY in [-8, +15]mm)', async () => {
    const bridge = await createHeadlessBridge();
    try {
      const pipeH = 0.90;
      const cols = buildCargoColliders({ cargoType: 'pipe', L: 11.8, W: 0.90, H: pipeH });
      expect(cols.length).toBeGreaterThanOrEqual(2);
      bridge.buildRiggingChain({
        hookPos: { x: 0, y: 10, z: 0 },
        cargo: { cargoType: 'pipe', L: 11.8, W: 0.90, H: pipeH, massKg: 18000, pos: { x: 0, y: 1.5, z: 0 } },
        floorY: 0
      });
      stepFrames(bridge, 120);
      const tf = bridge.getTransform('cargo');
      const aabb = computeCompoundWorldAabb(bridge.bodyMeta.get('cargo').colliders, tf);
      expect(aabb.minY).toBeGreaterThanOrEqual(-0.008);
      expect(aabb.minY).toBeLessThanOrEqual(0.015);
      expect(tf.position.y).toBeLessThan(0.60);
    } finally { bridge.dispose(); }
  });

  it('L1.7 3-Container 10s Stack Test: 3 stacked 20ft ISO containers (20t each) stay stable >= 10s (no jitter/drift/sink)', async () => {
    const backend = await createHeadlessBackend();
    try {
      const L = 6.058, W = 2.438, H = 2.591, m = 20000;
      backend.createBody({ id: 'floor', type: 'fixed', position: { x: 0, y: -0.5, z: 0 } });
      backend.addCollider('floor', { type: 'box', hx: 40, hy: 0.5, hz: 40, friction: 0.65, restitution: 0.02 });
      const ids = ['c0', 'c1', 'c2'];
      ids.forEach((id, idx) => {
        backend.createBody({ id, type: 'dynamic', mass: m, position: { x: 0, y: H * (idx + 0.5), z: 0 }, linearDamping: 0.1, angularDamping: 0.5, ccdEnabled: true });
        backend.addCollider(id, { type: 'box', hx: L * 0.5, hy: H * 0.5, hz: W * 0.5, density: 0, friction: 0.55, restitution: 0.02 });
        backend.setBodyMassAndCoG(id, m, { x: 0, y: 0, z: 0 }, { l: L, h: H, w: W });
      });

      const h = FIXED_DT / 8;
      let maxFinalVy = 0;
      for (let f = 0; f < 600; f++) { // 10.0 s
        for (let s = 0; s < 8; s++) backend.step(h);
        if (f >= 480) {
          for (const id of ids) {
            const vy = Math.abs(backend.getTransform(id).linvel.y);
            if (vy > maxFinalVy) maxFinalVy = vy;
          }
        }
      }
      const box = { hx: L * 0.5, hy: H * 0.5, hz: W * 0.5 };
      const tfs = ids.map((id) => backend.getTransform(id));
      const a0 = computeCompoundWorldAabb([box], tfs[0]);
      expect(a0.minY).toBeGreaterThanOrEqual(-0.008);
      for (let i = 0; i < 3; i++) {
        expect(Math.hypot(tfs[i].position.x, tfs[i].position.z)).toBeLessThanOrEqual(0.02);
      }
      expect(computeCompoundPairMaxPenMm([box], tfs[0], [box], tfs[1])).toBeLessThanOrEqual(12.0);
      expect(computeCompoundPairMaxPenMm([box], tfs[1], [box], tfs[2])).toBeLessThanOrEqual(12.0);
      expect(maxFinalVy).toBeLessThanOrEqual(0.05);
    } finally { backend.dispose(); }
  });
});
