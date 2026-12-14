// @purpose: Bộ 3 Golden Tests khóa chặt STS Stinis Long-Twin & Ma ní không bay lơ lửng: (1) cắt 4 cáp ở 40ft rồi đổi sang 20ft -> mọi ma ní bám sát <= 0.15 m tại 4 góc 20ft mới, (2) cắt 2 cáp dưới bên phải (leg_2 & leg_3) khi 8 cáp tời trên còn nguyên -> góc nghiêng ngáng STS < 15° (không ngửa 45°), (3) kiểm chứng lưới 3D Stinis Long-Twin (twinLiftBoxes, 4 Flipper đỏ chữ V #B91C1C, tủ thủy lực, thang bảo trì, Headblock gắn liền, khổ ISO <= 2.45 m)
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { RiggingMultibodyBridge } from '../src/core/physics-world/RiggingMultibodyBridge.js';
import { TwoWayCableCoupler } from '../src/rigging/TwoWayCableCoupler.js';
import { DynamicRuptureHandler } from '../src/rigging/DynamicRuptureHandler.js';
import { syncShacklesToLiveAnchors } from '../src/rigging/UnifiedShackleSync.js';
import {
  STS_TWISTLOCK_OFFSET,
  computeStsCableTautBeamY,
  adjustStsNonPenetratingPose,
  registerStsLinksAndTwistlocks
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

describe('STS Stinis Long-Twin & Zero Floating Shackles', () => {
  it('1. Cutting all 4 legs at 40ft then resizing Spreader to 20ft: 0 floating shackles (all stay <= 0.15 m of 20ft corners)', () => {
    const spreaderRoot = new THREE.Group();
    const cargoRoot = new THREE.Group();
    const signs = [[1, 1], [-1, 1], [-1, -1], [1, -1]];
    const halfX40 = 11.985 * 0.5;
    const halfZ = 2.259 * 0.5;

    // Seed 4 shackles & 4 broken cables at stale 40ft coordinates (±5.9925 m)
    const jointLinks = [];
    const cables = [];
    const hwMeshes = [];
    const lugs = [];
    signs.forEach(([sx, sz], i) => {
      const sh = new THREE.Group();
      sh.position.set(sx * halfX40, -0.28, sz * halfZ);
      sh.userData.jointLink = { role: 'leg', index: i };
      spreaderRoot.add(sh);
      jointLinks.push(sh);

      cables.push({
        role: 'leg', index: i, broken: true,
        a: { kind: 'body', local: new THREE.Vector3(sx * halfX40, -0.28, sz * halfZ) },
        b: { kind: 'cargo', local: new THREE.Vector3(sx * halfX40, 1.295, sz * halfZ) }
      });

      const lug = { x: sx * 2.9265, y: 1.295, z: sz * halfZ };
      lugs.push(lug);
      const cargoSh = new THREE.Group();
      cargoSh.position.set(sx * halfX40, 1.35, sz * halfZ); // stale drifted position
      cargoRoot.add(cargoSh);
      hwMeshes.push(cargoSh);
    });

    // Also include 1 detached orphan shackle (no parent) to confirm it is hidden instead of floating
    const orphanSh = new THREE.Group();
    orphanSh.position.set(5.99, 4.0, 1.13);
    orphanSh.userData.jointLink = { role: 'leg', index: 0 };
    jointLinks.push(orphanSh);

    // Resize Spreader from 40ft -> 20ft AFTER all 4 cables were cut
    const state = {
      beamType: 'container_spreader',
      stsAttachMode: 'cable',
      stsSizeFt: 20,
      gear: { beam: { lengthM: 5.853, widthM: 2.259 } },
      lugs
    };
    syncShacklesToLiveAnchors({ phy: { cables }, state, hwMeshes, jointLinks, cargoRootGroup: cargoRoot });

    const halfX20 = 5.853 * 0.5;
    for (let i = 0; i < 4; i++) {
      const [sx, sz] = signs[i];
      const sh = jointLinks[i];
      const target = new THREE.Vector3(sx * (halfX20 - 0.035), -0.1658, sz * 0.875);
      expect(sh.position.distanceTo(target)).toBeLessThanOrEqual(0.15);
      expect(Math.abs(sh.position.x)).toBeLessThan(3.1); // strictly NOT at old 40ft (±5.99 m)
      expect(cables[i].a.local.distanceTo(target)).toBeLessThanOrEqual(0.15);

      // Cargo shackle re-anchored onto live lug
      const cDist = Math.hypot(hwMeshes[i].position.x - lugs[i].x, hwMeshes[i].position.z - lugs[i].z);
      expect(cDist).toBeLessThanOrEqual(0.15);
    }
    expect(orphanSh.visible).toBe(false);
  });

  it('2. Cutting 2 right-side lower legs (leg_2 & leg_3) while 8 upper trolley falls remain intact: STS spreader stays < 15 deg (no 45 deg skyward flip)', async () => {
    const L = 12.192, W = 2.438, H = 2.591, L0 = 2.5;
    const cargoY0 = H * 0.5 + 3.0; // suspended 3 m above floor
    const roofY0 = cargoY0 + H * 0.5;
    const startBeamY = computeStsCableTautBeamY({ cargoRoofY: roofY0, lowerSlingL0: L0 });
    const beamSpec = adjustStsNonPenetratingPose({
      beamSpec: { type: 'container_spreader', massKg: 9200, L, W, H: 0.68, pos: { x: 0, y: startBeamY, z: 0 } },
      cargoPos: { x: 0, y: cargoY0, z: 0 }, cargoH: H, L, W, directMode: false
    });
    const hookY0 = beamSpec.pos.y + 1.8;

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

    // Settle briefly under taut suspended load, then cut BOTH right-side lower legs (leg_2 & leg_3)
    for (let f = 0; f < 25; f++) bridge.stepFrame(1 / 60);
    const rupture = new DynamicRuptureHandler({ bridge, coupler });
    rupture.queueManualCut('leg_2');
    rupture.queueManualCut('leg_3');
    rupture.flushQueuedCuts();

    let maxBeamTiltDeg = 0;
    let maxCargoTiltDeg = 0;
    for (let f = 0; f < 120; f++) {
      bridge.stepFrame(1 / 60);
      rupture.stepFrame(1 / 60);
      const bTf = bridge.getTransform('spreader_beam');
      const cTf = bridge.getTransform('cargo');
      maxBeamTiltDeg = Math.max(maxBeamTiltDeg, bodyTiltDeg(bTf.quaternion));
      maxCargoTiltDeg = Math.max(maxCargoTiltDeg, bodyTiltDeg(cTf.quaternion));
    }

    expect(maxBeamTiltDeg).toBeLessThan(15);
    expect(maxCargoTiltDeg).toBeGreaterThan(3); // container genuinely reacts to asymmetric 2-leg rupture
    bridge.dispose();
  });

  it('3. Stinis Long-Twin 3D verification: beefy height preserved, center twinLiftBoxes, 4 deep-red V-funnel flippers (#B91C1C), cabinet, ladder, integrated Headblock & exact ISO 2.438 m width', () => {
    for (const [ft, expectedL] of [[20, 6.058], [40, 12.192]]) {
      const spec = computeIsoContainerSpreaderSpec(expectedL, 2.438, ft);
      const spreaderRoot = new THREE.Group();
      const mockCad = new THREE.Group();
      const chassis = new THREE.Mesh(new THREE.BoxGeometry(expectedL, 1.12, 2.438), new THREE.MeshStandardMaterial({ color: 0xe5a910 }));
      chassis.name = 'EndBeam_Stinis_Main';
      mockCad.add(chassis);

      const cal = calibrateStsCadToIsoEnvelope(mockCad, spec);
      // Beefy industrial height preserved (NOT squashed to 0.68 m pancake!)
      expect(cal.outerY).toBeGreaterThanOrEqual(0.95);
      expect(cal.outerZ).toBeLessThanOrEqual(2.44);

      spreaderRoot.add(mockCad);
      const accents = applyBrommaStsChassisFinish(THREE, spreaderRoot, { outerL: spec.outerLength, outerW: spec.outerWidth, halfX: spec.halfX, halfZ: spec.halfZ });
      expect(accents).toBeTruthy();

      // Center Twin-Lift assembly (2 dual Twistlock boxes)
      expect(accents.getObjectByName('Stinis_TwinLift_Center')).toBeTruthy();
      expect(accents.userData.twinLiftBoxes).toHaveLength(2);

      // 4 deep-red V-funnel Flippers (#B91C1C, each has rotary hub + 2 V-chute wings)
      expect(accents.userData.vFlippers).toHaveLength(4);
      accents.userData.vFlippers.forEach((vFlip) => {
        expect(vFlip.children.length).toBeGreaterThanOrEqual(3);
        const redWing = vFlip.children.find((m) => m.material?.color?.getHex?.() === 0xb91c1c);
        expect(redWing).toBeTruthy();
      });

      // Industrial deck details: Hydraulic cabinet & Maintenance access ladder
      expect(accents.getObjectByName('Stinis_Hydraulic_Cabinet')).toBeTruthy();
      expect(accents.getObjectByName('Stinis_Access_Ladder')).toBeTruthy();

      // Exact ISO outer width <= 2.45 m (2.438 m standard, zero ugly overhang)
      spreaderRoot.updateMatrixWorld(true);
      const envBox = new THREE.Box3();
      spreaderRoot.traverse((o) => { if (o.isMesh && o.visible) envBox.expandByObject(o); });
      const envSize = new THREE.Vector3();
      envBox.getSize(envSize);
      expect(envSize.z).toBeLessThanOrEqual(2.45);
    }

    // Integrated Headblock mounted directly on Spreader top (<= 0.15 m gap) with 8 vertical trolley ropes
    const vis = buildBrommaHeadblockVisual(THREE);
    const beamPos = new THREE.Vector3(0, 4.0, 0);
    syncStsHeadblockHoistRopes(vis, beamPos, new THREE.Quaternion(), new THREE.Vector3(0, 12.0, 0), BROMMA_SHEAVE_LOCALS);
    vis.root.updateMatrixWorld(true);
    const hbBox = new THREE.Box3().setFromObject(vis.block);
    expect(Math.abs(hbBox.min.y - (beamPos.y + STS_TWISTLOCK_OFFSET))).toBeLessThanOrEqual(0.15);
    expect(vis.ropes).toHaveLength(8);
  });
});
