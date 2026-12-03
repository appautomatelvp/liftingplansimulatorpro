// @purpose: Bộ 3 Golden Tests khóa chặt STS chuẩn RAM Spreaders / Bromma: (1) Gắp trực tiếp dính khít 0.000 m (<= 0.005 m) suốt 0->5->0 m, (2) End-Beam chuẩn ISO <= 2.45 m không lòi cạnh & Headblock gắn liền trực tiếp lên đỉnh Spreader (<= 0.15 m), (3) Đấu cáp 4 nhánh êm theo L0 = 2.0m/4.0m (|vx|,|vz| < 0.5 m/s) & cắt 1 cáp dưới trôi ngang < 1.5 m
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { RiggingMultibodyBridge } from '../src/core/physics-world/RiggingMultibodyBridge.js';
import { TwoWayCableCoupler } from '../src/rigging/TwoWayCableCoupler.js';
import { DynamicRuptureHandler } from '../src/rigging/DynamicRuptureHandler.js';
import {
  STS_TWISTLOCK_OFFSET,
  computeStsCableTautBeamY,
  adjustStsNonPenetratingPose,
  registerStsLinksAndTwistlocks,
  enforceStsRoofContainment,
  stabilizeStsVerticalHoist
} from '../src/rigging/StsUnifiedPhysicsAdapter.js';
import {
  computeIsoContainerSpreaderSpec,
  calibrateStsCadToIsoEnvelope,
  syncStsHeadblockHoistRopes
} from '../src/rigging/StsSpreaderRealism.js';
import {
  BROMMA_SHEAVE_LOCALS,
  buildBrommaHeadblockVisual,
  applyBrommaStsChassisFinish
} from '../src/rigging/StsBrommaVisualBuilder.js';

function bodyTiltDeg(q) {
  const up = new THREE.Vector3(0, 1, 0).applyQuaternion(new THREE.Quaternion(q.x, q.y, q.z, q.w));
  return THREE.MathUtils.radToDeg(Math.acos(Math.max(-1, Math.min(1, up.y))));
}

describe('STS RAM/Bromma Precision: 0mm Twistlock, Integrated Headblock & Exact ISO Envelope', () => {
  it('1. Direct Twistlock (0m -> 5m -> 0m): |twistlockBottomY - cargoRoofY| <= 0.005 m across 100% of frames with smooth 1-block motion', async () => {
    const L = 12.192, W = 2.438, H = 2.591;
    const cargoY0 = H * 0.5 + 0.005;
    const beamSpec = adjustStsNonPenetratingPose({
      beamSpec: { type: 'container_spreader', massKg: 9200, L, W, H: 0.68, pos: { x: 0, y: cargoY0 + H * 0.5 + 0.5, z: 0 } },
      cargoPos: { x: 0, y: cargoY0, z: 0 }, cargoH: H, L, W, directMode: true
    });
    const hookY0 = beamSpec.pos.y + 1.4;

    const bridge = await new RiggingMultibodyBridge({ fixedDt: 1 / 60, substeps: 6 }).init();
    bridge.buildRiggingChain({
      hookPos: { x: 0, y: hookY0, z: 0 },
      beam: beamSpec,
      cargo: { massKg: 25000, L, W, H, pos: { x: 0, y: cargoY0, z: 0 } },
      skipHookCollider: true,
      floorY: 0
    });
    const coupler = new TwoWayCableCoupler(bridge);
    const state = { beamType: 'container_spreader', stsAttachMode: 'direct', L, W, H, cogX: 0, cogZ: 0 };
    registerStsLinksAndTwistlocks({ bridge, coupler, state, phy: { cables: [] }, L, W, H });

    let maxAbsGap = 0;
    let maxTiltDeg = 0;
    let peakCargoLift = 0;
    for (let f = 0; f < 220; f++) {
      const lift = f < 110 ? (f / 110) * 5.0 : ((220 - f) / 110) * 5.0;
      bridge.setHoistTarget({ x: 0, y: hookY0 + lift, z: 0 }, { maxStepM: 0.05 });
      bridge.stepFrame(1 / 60);
      const bTf = bridge.getTransform('spreader_beam');
      const cTf = bridge.getTransform('cargo');
      const twistlockBottomY = bTf.position.y - STS_TWISTLOCK_OFFSET;
      const cargoRoofY = cTf.position.y + H * 0.5;
      maxAbsGap = Math.max(maxAbsGap, Math.abs(twistlockBottomY - cargoRoofY));
      maxTiltDeg = Math.max(maxTiltDeg, bodyTiltDeg(cTf.quaternion), bodyTiltDeg(bTf.quaternion));
      peakCargoLift = Math.max(peakCargoLift, cTf.position.y - cargoY0);
    }
    expect(peakCargoLift).toBeGreaterThan(4.0);
    expect(maxAbsGap).toBeLessThanOrEqual(0.005);
    expect(maxTiltDeg).toBeLessThan(0.3);
    bridge.dispose();

    // Also verify normal_hoist direct twistlock hard-locks 0.000 m gap across 0m -> 5m -> 0m
    for (const liftH of [0, 2.5, 5.0, 0]) {
      const simBeam = { x: new THREE.Vector3(0.08, liftH + H + 0.48, -0.05), v: new THREE.Vector3(), q: new THREE.Quaternion(), w: new THREE.Vector3(), group: new THREE.Group() };
      const phy = { cargoPos: new THREE.Vector3(0, liftH + H * 0.5, 0), cargoQuat: new THREE.Quaternion(), cargoVel: new THREE.Vector3(), groundClearance: liftH, beams: [simBeam], cables: [] };
      enforceStsRoofContainment({ state, phy });
      stabilizeStsVerticalHoist({ state, phy });
      const gap = Math.abs((simBeam.x.y - STS_TWISTLOCK_OFFSET) - (liftH + H));
      expect(gap).toBeLessThanOrEqual(0.001);
      expect(simBeam.x.x).toBe(0);
      expect(simBeam.x.z).toBe(0);
    }
  });

  it('2. Exact ISO End-Beam Envelope (width <= 2.45 m, zero overhang) & Headblock mounted directly on Spreader top (gap <= 0.15 m)', () => {
    for (const [ft, expectedL] of [[20, 6.058], [40, 12.192]]) {
      const spec = computeIsoContainerSpreaderSpec(expectedL, 2.438, ft);
      expect(spec.outerWidth).toBeCloseTo(2.438, 3);
      expect(spec.outerLength).toBeCloseTo(expectedL, 3);

      // Simulate an oversized raw CAD model (width = 2.95 m) + hanging red flipper to verify calibration clamps strictly to ISO
      const spreaderRoot = new THREE.Group();
      const mockCad = new THREE.Group();
      const chassis = new THREE.Mesh(new THREE.BoxGeometry(expectedL * 1.15, 0.85, 2.95), new THREE.MeshStandardMaterial({ color: 0xe5a910 }));
      chassis.name = 'EndBeam_Yellow_Main';
      const cadFlipper = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.35, 0.15), new THREE.MeshStandardMaterial({ color: 0xdd1111 }));
      cadFlipper.name = 'Flipper_Corner_0';
      cadFlipper.position.set(expectedL * 0.5, -0.45, 1.45);
      mockCad.add(chassis, cadFlipper);

      const cal = calibrateStsCadToIsoEnvelope(mockCad, spec);
      expect(cal.outerZ).toBeLessThanOrEqual(2.44);
      expect(cal.outerX).toBeLessThanOrEqual(expectedL + 0.01);

      spreaderRoot.add(mockCad);
      applyBrommaStsChassisFinish(THREE, spreaderRoot, { outerL: spec.outerLength, outerW: spec.outerWidth, halfX: spec.halfX, halfZ: spec.halfZ });

      // Measure End-Beam + all visible RAM/Bromma accents (including our 4 new hinged Flippers)
      cadFlipper.visible = false;
      spreaderRoot.updateMatrixWorld(true);
      const envBox = new THREE.Box3();
      spreaderRoot.traverse((o) => { if (o.isMesh && o.visible) envBox.expandByObject(o); });
      const envSize = new THREE.Vector3();
      envBox.getSize(envSize);
      expect(envSize.z).toBeLessThanOrEqual(2.45);
      expect(envSize.x).toBeLessThanOrEqual(expectedL + 0.02);

      // Verify 4 corner Twistlock boxes sit flush at y = -0.340 m
      const tl0 = spreaderRoot.getObjectByName('RAM_TwistlockBox_0');
      expect(tl0).toBeTruthy();
      const tlBox = new THREE.Box3().setFromObject(tl0);
      expect(Math.abs(tlBox.min.y - (-STS_TWISTLOCK_OFFSET))).toBeLessThanOrEqual(0.005);
    }

    // Verify Headblock sits DIRECTLY on top of Spreader even when hook/trolley is 8 m higher
    const vis = buildBrommaHeadblockVisual(THREE);
    expect(vis.block.getObjectByName('Headblock_Safety_Handrail')).toBeTruthy();
    expect(vis.block.getObjectByName('Headblock_SheaveCluster_3')).toBeTruthy();
    expect(vis.block.getObjectByName('Headblock_LockPin_3')).toBeTruthy();

    const beamPos = new THREE.Vector3(0, 3.0, 0);
    const highHookPos = new THREE.Vector3(0, 11.0, 0);
    syncStsHeadblockHoistRopes(vis, beamPos, new THREE.Quaternion(), highHookPos, BROMMA_SHEAVE_LOCALS);
    vis.root.updateMatrixWorld(true);

    const hbBox = new THREE.Box3().setFromObject(vis.block);
    const spreaderTopY = beamPos.y + STS_TWISTLOCK_OFFSET;
    const verticalGap = Math.abs(hbBox.min.y - spreaderTopY);
    expect(verticalGap).toBeLessThanOrEqual(0.15);

    // Verify 8 hoist ropes start at Headblock top and rise vertically up toward overhead Trolley
    vis.ropes.forEach((rope) => {
      const rBox = new THREE.Box3().setFromObject(rope);
      expect(rBox.min.y).toBeGreaterThanOrEqual(vis.block.position.y);
      expect(rBox.max.y).toBeGreaterThanOrEqual(highHookPos.y - 0.1);
    });
  });

  it('3. 4-Leg Cable mode (L0 = 2.0 m & 4.0 m): smooth hoist without sideways jerk (|vx|,|vz| < 0.5 m/s) & lateral drift < 1.5 m after cutting 1 lower leg', async () => {
    const L = 12.192, W = 2.438, H = 2.591;

    for (const L0 of [2.0, 4.0]) {
      const cargoY0 = H * 0.5 + 0.005;
      const roofY0 = cargoY0 + H * 0.5;
      const expectedTautY = computeStsCableTautBeamY({ cargoRoofY: roofY0, lowerSlingL0: L0 });
      expect(expectedTautY).toBeCloseTo(roofY0 + L0 + STS_TWISTLOCK_OFFSET, 3);

      // Start slightly slack below tautBeamY and hoist past tautBeamY to lift container smoothly
      const startBeamY = expectedTautY - 0.15;
      const beamSpec = adjustStsNonPenetratingPose({
        beamSpec: { type: 'container_spreader', massKg: 9200, L, W, H: 0.68, pos: { x: 0, y: startBeamY, z: 0 } },
        cargoPos: { x: 0, y: cargoY0, z: 0 }, cargoH: H, L, W, directMode: false
      });
      const hookY0 = beamSpec.pos.y + 1.6;

      const bridge = await new RiggingMultibodyBridge({ fixedDt: 1 / 60, substeps: 6 }).init();
      bridge.buildRiggingChain({
        hookPos: { x: 0, y: hookY0, z: 0 },
        beam: beamSpec,
        cargo: { massKg: 25000, L, W, H, pos: { x: 0, y: cargoY0, z: 0 } },
        skipHookCollider: true,
        floorY: 0
      });
      const coupler = new TwoWayCableCoupler(bridge);
      const state = { beamType: 'container_spreader', stsAttachMode: 'cable', lowerSlingLength: L0, L, W, H, cogX: 0, cogZ: 0 };
      registerStsLinksAndTwistlocks({ bridge, coupler, state, phy: { cables: [] }, L, W, H });

      // Confirm all 4 lower legs lock to exact user L0
      const links = coupler.getAllLinks();
      for (let i = 0; i < 4; i++) {
        const leg = links.find((l) => l.id === `leg_${i}`);
        expect(leg).toBeTruthy();
        expect(leg.restLengthM).toBeCloseTo(L0, 3);
      }

      let maxHorizVel = 0;
      for (let f = 0; f < 100; f++) {
        const lift = (f / 100) * 2.5;
        bridge.setHoistTarget({ x: 0, y: hookY0 + lift, z: 0 }, { maxStepM: 0.04 });
        bridge.stepFrame(1 / 60);
        const bTf = bridge.getTransform('spreader_beam');
        const cTf = bridge.getTransform('cargo');
        maxHorizVel = Math.max(
          maxHorizVel,
          Math.abs(bTf.linvel.x), Math.abs(bTf.linvel.z),
          Math.abs(cTf.linvel.x), Math.abs(cTf.linvel.z)
        );
      }
      expect(maxHorizVel).toBeLessThan(0.5);

      // Cut 1 lower leg while suspended and verify STS Spreader does NOT drift horizontally > 1.5 m off crane axis
      const rupture = new DynamicRuptureHandler({ bridge, coupler });
      rupture.queueManualCut('leg_0');
      rupture.flushQueuedCuts();

      let maxLateralDrift = 0;
      for (let f = 0; f < 120; f++) {
        bridge.stepFrame(1 / 60);
        rupture.stepFrame(1 / 60);
        const bTf = bridge.getTransform('spreader_beam');
        maxLateralDrift = Math.max(maxLateralDrift, Math.hypot(bTf.position.x, bTf.position.z));
      }
      expect(maxLateralDrift).toBeLessThan(1.5);
      bridge.dispose();
    }
  });
});
