// @purpose: Tầng L2 Physics Truth — Tái lập tất định 4 kịch bản sự cố thực tế từ Pha 0 (Seed #8 UFO gù khóa, Seed #9 pipe treo lơ lửng, Seed #20 FlatRack×OOG, Seed #21/23 xuyên moóc)
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { TwoWayCableCoupler } from '../../src/rigging/TwoWayCableCoupler.js';
import { DynamicRuptureHandler } from '../../src/rigging/DynamicRuptureHandler.js';
import { createTransportMultibodyController } from '../../src/rigging/TransportMultibodyPhysics.js';
import { syncUniversalSolidColliders } from '../../src/rigging/UniversalSolidColliderSync.js';
import { enforceBeamCargoNonPenetration } from '../../src/rigging/SolidCollisionGuard.js';
import { computeTransferScenarioLayout } from '../../src/core/TractorTrailerCoupler.js';
import {
  FIXED_DT, createHeadlessBridge, stepFrames, buildStandard4LegRig, makeInterlock,
  computeCompoundPairMaxPenMm
} from './helpers/truth_harness.js';

describe('L2 — Deterministic Scenario Replays of Pha 0 Real Defects (Headless Node)', () => {
  it('L2.1 Replay Seed #8 (4-lock twistlock lift + UniversalSolidColliderSync): NO UFO skyrocket, NO vy=1.5 clamp, NO jump > 0.45m', async () => {
    const bridge = await createHeadlessBridge();
    try {
      const coupler = new TwoWayCableCoupler(bridge);
      const layout = computeTransferScenarioLayout({ mode: 'trailer_to_ground', isIsoContainer: true, isoCode: '22G1', L: 6.058, W: 2.438, H: 2.591, seed: 8 });
      const supportY = layout.supportYAtOrigin || 1.45;
      const state = { L: 6.058, W: 2.438, H: 2.591, weight: 20, cargoType: 'iso20', isoCode: '22G1', transportMode: 'trailer_to_ground' };
      const cargoPos0 = { x: 0, y: supportY + 2.591 * 0.5 + 0.35, z: 0 };
      const hookPos0 = { x: 0, y: cargoPos0.y + 5.5, z: 0 };
      buildStandard4LegRig({ bridge, coupler, hookPos: hookPos0, cargo: { L: 6.058, W: 2.438, H: 2.591, massKg: 20000, pos: cargoPos0 } });
      bridge.setHoistTarget({ x: 0, y: hookPos0.y + 3.0, z: 0 }, { maxStepM: 0.08 });

      const interlock = makeInterlock(layout, 'trailer_to_ground', ['FL', 'FR', 'RL', 'RR']);
      const transport = createTransportMultibodyController(null);
      transport.mountIntoBridge(bridge, state, layout, interlock);

      const phy = { cargoPos: new THREE.Vector3(cargoPos0.x, cargoPos0.y, cargoPos0.z) };
      let maxCargoY = 0, maxJumpM = 0, vyClampHits = 0;
      let prevPos = bridge.getTransform('cargo').position;

      stepFrames(bridge, 90, FIXED_DT, () => {
        transport.stepAndSync({ bridge, state, phy, dt: FIXED_DT, interlockOverride: interlock });
        syncUniversalSolidColliders({ bridge, state, phy, scene: null });
        const cTf = bridge.getTransform('cargo');
        const jump = Math.hypot(cTf.position.x - prevPos.x, cTf.position.y - prevPos.y, cTf.position.z - prevPos.z);
        if (jump > maxJumpM) maxJumpM = jump;
        if (cTf.position.y > maxCargoY) maxCargoY = cTf.position.y;
        if (Math.abs(cTf.linvel.y - 1.5) < 1e-4) vyClampHits++;
        prevPos = cTf.position;
      });

      expect(maxCargoY, 'Seed #8 cargo must NOT skyrocket above hook height like a UFO').toBeLessThan(hookPos0.y);
      expect(maxJumpM, 'Seed #8 frame jump must stay <= 0.45 m/frame').toBeLessThanOrEqual(0.45);
      expect(vyClampHits, 'UniversalSolidColliderSync must NOT mask explosions by clamping vy=1.5').toBe(0);
      expect(transport.getTelemetry()?.kingpinSheared, 'Locked twistlock lift from rest must NOT instantaneously shear kingpin via solver explosion').toBe(false);
    } finally { bridge.dispose(); }
  });

  it('L2.2 Replay Seed #9 (SolidCollisionGuard API bug & beam-into-pipe penetration): enforceBeamCargoNonPenetration must actually move Rapier beam body', async () => {
    const bridge = await createHeadlessBridge();
    try {
      const truePipeH = 0.90;
      bridge.buildRiggingChain({
        hookPos: { x: 0, y: 10, z: 0 },
        cargo: { cargoType: 'pipe', L: 11.8, W: 0.90, H: truePipeH, massKg: 18000, pos: { x: 0, y: truePipeH * 0.5, z: 0 } },
        beam: { id: 'spreader_beam', type: 'spreader', L: 6.0, W: 0.45, H: 0.44, massKg: 1400, pos: { x: 0, y: truePipeH * 0.5 + 0.30, z: 0 } },
        floorY: 0
      });
      const yBefore = bridge.getTransform('spreader_beam').position.y;
      const pushed = enforceBeamCargoNonPenetration({ bridge, phy: {}, state: { cargoType: 'pipe', L: 11.8, W: 0.90, H: truePipeH } });
      const yAfter = bridge.getTransform('spreader_beam').position.y;
      expect(pushed).toBe(true);
      expect(yAfter - yBefore, 'SolidCollisionGuard.js:129 must call valid setBodyTranslation (not undefined setTranslation)').toBeGreaterThan(0.15);
    } finally { bridge.dispose(); }
  });

  it('L2.3 Replay Seed #20 (42P3 Flat Rack + 11.60m OOG crate, cut_2_legs): visual OOG mesh must NOT penetrate FlatRack_WallR > 12mm', async () => {
    const bridge = await createHeadlessBridge();
    try {
      const coupler = new TwoWayCableCoupler(bridge);
      const rupture = new DynamicRuptureHandler({ bridge, coupler });
      const frL = 12.192, frW = 2.438, frH = 2.591, visualOogL = 11.60, visualOogW = 2.30, visualOogH = 2.0;
      const hookPos = { x: 0, y: 13.5, z: 0 };
      const cargo = {
        shape: 'flatrack', cargoType: 'flatrack', L: frL, W: frW, H: frH, massKg: 5200,
        deckThickness: 0.42, wallThickness: 0.28, pos: { x: 0, y: 5.5, z: 0 }
      };
      const oogPayload = { L: visualOogL, W: visualOogW, H: visualOogH, massKg: 14000, lashSecured: false };
      bridge.buildRiggingChain({ hookPos, cargo, oogPayload, floorY: 0 });

      const hx = frL * 0.47, hz = frW * 0.45, hy = frH * 0.5;
      const corners = [
        { id: 'leg_0', x: hx, z: hz }, { id: 'leg_1', x: hx, z: -hz },
        { id: 'leg_2', x: -hx, z: hz }, { id: 'leg_3', x: -hx, z: -hz }
      ];
      for (const c of corners) {
        const wA = bridge.localToWorld('hook_block', { x: 0, y: -0.25, z: 0 });
        const wB = bridge.localToWorld('cargo', { x: c.x, y: hy, z: c.z });
        const L0 = Math.hypot(wB.x - wA.x, wB.y - wA.y, wB.z - wA.z);
        coupler.registerCableLink({ id: c.id, bodyA: 'hook_block', localAnchorA: { x: 0, y: -0.25, z: 0 }, bodyB: 'cargo', localAnchorB: { x: c.x, y: hy, z: c.z }, restLengthM: L0 });
      }
      stepFrames(bridge, 20);
      rupture.queueManualCut('leg_0');
      rupture.queueManualCut('leg_1');
      rupture.flushQueuedCuts();

      const frCols = bridge.bodyMeta.get('cargo').colliders;
      const visualOogBox = [{ hx: visualOogL * 0.5, hy: visualOogH * 0.5, hz: visualOogW * 0.5, offset: { x: 0, y: 0, z: 0 } }];
      let maxPenMm = 0;
      stepFrames(bridge, 75, FIXED_DT, () => {
        rupture.stepFrame(FIXED_DT);
        const pen = computeCompoundPairMaxPenMm(frCols, bridge.getTransform('cargo'), visualOogBox, bridge.getTransform('oog_payload'));
        if (pen > maxPenMm) maxPenMm = pen;
      });
      expect(maxPenMm, 'Visual OOG crate must NOT penetrate FlatRack end walls or deck > 12mm').toBeLessThanOrEqual(12.0);
    } finally { bridge.dispose(); }
  });

  it('L2.4 Replay Seeds #21/#23 (Partial twistlocks FL+FR jammed on Skeleton/Tipper): rear cargo lift must NOT slice > 12mm into trailer deck', async () => {
    const bridge = await createHeadlessBridge();
    try {
      const coupler = new TwoWayCableCoupler(bridge);
      const layout = computeTransferScenarioLayout({ mode: 'trailer_to_ground', isIsoContainer: true, isoCode: '22T6', L: 6.058, W: 2.438, H: 2.591, seed: 21 });
      const supportY = layout.supportYAtOrigin || 1.45;
      const state = { L: 6.058, W: 2.438, H: 2.591, weight: 22, cargoType: 'tank20', isoCode: '22T6', transportMode: 'trailer_to_ground' };
      const cargoY0 = supportY + 2.591 * 0.5;
      bridge.buildRiggingChain({
        hookPos: { x: -2.0, y: cargoY0 + 5.5, z: 0 },
        cargo: { L: 6.058, W: 2.438, H: 2.591, massKg: 22000, pos: { x: 0, y: cargoY0, z: 0 } },
        floorY: 0
      });
      const interlock = makeInterlock(layout, 'trailer_to_ground', ['FL', 'FR']);
      const transport = createTransportMultibodyController(null);
      const mounted = transport.mountIntoBridge(bridge, state, layout, interlock);
      const trBoxes = mounted[0].trProf.compoundBoxes;

      const anchorA = { x: 0, y: -0.25, z: 0 }, anchorB = { x: -2.9, y: 2.591 * 0.5, z: 0 };
      const wA = bridge.localToWorld('hook_block', anchorA), wB = bridge.localToWorld('cargo', anchorB);
      coupler.registerCableLink({ id: 'leg_rear', bodyA: 'hook_block', localAnchorA: anchorA, bodyB: 'cargo', localAnchorB: anchorB, restLengthM: Math.hypot(wB.x - wA.x, wB.y - wA.y, wB.z - wA.z) });
      bridge.setHoistTarget({ x: -2.0, y: cargoY0 + 7.2, z: 0 }, { maxStepM: 0.04 });

      let maxPenMm = 0;
      const cargoCols = bridge.bodyMeta.get('cargo').colliders;
      stepFrames(bridge, 60, FIXED_DT, () => {
        transport.stepAndSync({ bridge, state, phy: {}, dt: FIXED_DT, interlockOverride: interlock });
        const pen = computeCompoundPairMaxPenMm(cargoCols, bridge.getTransform('cargo'), trBoxes, bridge.getTransform('trailer_A'));
        if (pen > maxPenMm) maxPenMm = pen;
      });
      expect(maxPenMm, 'Partial twistlock lift must keep solid contact and prevent cargo slicing > 12mm into trailer').toBeLessThanOrEqual(12.0);
    } finally { bridge.dispose(); }
  });
});
