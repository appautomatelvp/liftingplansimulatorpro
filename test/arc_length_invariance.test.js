// @purpose: Bộ Golden Tests khóa cứng bảo toàn tổng chiều dài cung dây 100% (0.98*L0 <= sum(|P[i+1]-P[i]|) <= 1.01*L0) khi hạ móc chùng cáp, Smooth Touchdown 25t không bật dựng Spreader (< 15 deg) và restLengthM bất biến 100%
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { RiggingMultibodyBridge } from '../src/core/physics-world/RiggingMultibodyBridge.js';
import { TwoWayCableCoupler } from '../src/rigging/TwoWayCableCoupler.js';
import { computePolylineLength } from '../src/rigging/SlackCatenaryArc.js';

async function buildSpreaderTouchdownRig({ cargoY = 1.22, beamY = 5.4, hookY = 8.95 } = {}) {
  const bridge = await new RiggingMultibodyBridge({ fixedDt: 1 / 60, substeps: 6 }).init();
  bridge.buildRiggingChain({
    hookPos: { x: 0, y: hookY, z: 0 },
    cargo: { shape: 'box', massKg: 25000, L: 6.0, W: 2.4, H: 2.4, pos: { x: 0, y: cargoY, z: 0 } },
    beam: { type: 'spreader', L: 5.6, W: 0.45, H: 0.45, massKg: 1500, pos: { x: 0, y: beamY, z: 0 } },
    floorY: 0
  });
  bridge.setBodyDamping('spreader_beam', 2.4, 3.2);
  bridge.setBodyDamping('cargo', 0.85, 1.25);

  const coupler = new TwoWayCableCoupler(bridge);
  coupler.registerCableLink({ id: 'upper_0', bodyA: 'hook_block', localAnchorA: { x: 0, y: -0.25, z: 0 }, bodyB: 'spreader_beam', localAnchorB: { x: -2.5, y: 0.22, z: 0 }, restLengthM: 4.05, mblN: 1600000, createXpbd: true });
  coupler.registerCableLink({ id: 'upper_1', bodyA: 'hook_block', localAnchorA: { x: 0, y: -0.25, z: 0 }, bodyB: 'spreader_beam', localAnchorB: { x: 2.5, y: 0.22, z: 0 }, restLengthM: 4.05, mblN: 1600000, createXpbd: true });
  [
    { id: 'leg_0', topX: -2.5, local: { x: -2.5, y: 1.2, z: 1.0 } },
    { id: 'leg_1', topX: -2.5, local: { x: -2.5, y: 1.2, z: -1.0 } },
    { id: 'leg_2', topX: 2.5, local: { x: 2.5, y: 1.2, z: 1.0 } },
    { id: 'leg_3', topX: 2.5, local: { x: 2.5, y: 1.2, z: -1.0 } }
  ].forEach((l) => {
    coupler.registerCableLink({
      id: l.id, bodyA: 'spreader_beam', localAnchorA: { x: l.topX, y: -0.22, z: 0 },
      bodyB: 'cargo', localAnchorB: l.local, restLengthM: 3.0, mblN: 950000, createXpbd: true
    });
  });
  return { bridge, coupler, hookY };
}

function getBodyTiltDeg(tf) {
  const up = new THREE.Vector3(0, 1, 0).applyQuaternion(
    new THREE.Quaternion(tf.quaternion.x, tf.quaternion.y, tf.quaternion.z, tf.quaternion.w)
  );
  return THREE.MathUtils.radToDeg(Math.acos(THREE.MathUtils.clamp(up.y, -1, 1)));
}

describe('Strict Arc-Length Conservation & Smooth Touchdown (Anti-Antenna / Anti-Flip)', () => {
  it('1. Conserves 100% arc length (0.98*L0 <= arcLen <= 1.01*L0) and drapes downward when hook lowers by 2.5m into slack', async () => {
    const { bridge, coupler, hookY } = await buildSpreaderTouchdownRig();

    // Step A: Hoist 25t cargo up by 1.5m
    let curY = hookY;
    for (let f = 0; f < 90; f++) {
      curY += 1.5 / 90;
      bridge.setHoistTarget({ x: 0, y: curY, z: 0 }, { maxStepM: 0.04 });
      bridge.stepFrame(1 / 60);
      coupler.syncXpbdVisuals(1 / 60);
    }

    // Step B: Lower hook by 4.0m (1.5m to touchdown + 2.5m extra slack pay-out!)
    for (let f = 0; f < 240; f++) {
      curY -= 4.0 / 240;
      const onFloor = bridge.backend.hasContactBetween('cargo', 'floor');
      bridge.setBodyDamping('cargo', onFloor ? 1.8 : 0.85, onFloor ? 2.6 : 1.25);
      bridge.setBodyDamping('spreader_beam', onFloor ? 1.8 : 2.4, onFloor ? 4.2 : 3.2);
      bridge.setHoistTarget({ x: 0, y: curY, z: 0 }, { maxStepM: 0.04 });
      bridge.stepFrame(1 / 60);
      coupler.syncXpbdVisuals(1 / 60);
    }

    // Check EVERY slack upper and lower cable: strictly arc-length conserved & draped below straight chord!
    let slackChecked = 0;
    for (const link of coupler.getActiveLinks()) {
      const dist = Math.hypot(
        link.worldB.x - link.worldA.x,
        link.worldB.y - link.worldA.y,
        link.worldB.z - link.worldA.z
      );
      if (dist < link.restLengthM * 0.995) {
        slackChecked++;
        expect(link.slack).toBe(true);
        expect(link.tensionN).toBe(0);

        const arcLen = computePolylineLength(link.worldPts);
        expect(arcLen).toBeGreaterThanOrEqual(link.restLengthM * 0.98);
        expect(arcLen).toBeLessThanOrEqual(link.restLengthM * 1.01);

        const midPt = link.worldPts[Math.floor(link.worldPts.length / 2)];
        const chordMidY = (link.worldA.y + link.worldB.y) * 0.5;
        // Must sag strictly below the straight chord line (never a straight shortened antenna!)
        const minExpectedSag = link.id.startsWith('upper_') && dist < link.restLengthM * 0.9 ? 0.15 : 0.04;
        expect(midPt.y).toBeLessThan(chordMidY - minExpectedSag);
      }
    }
    expect(slackChecked).toBeGreaterThanOrEqual(4);

    bridge.dispose();
  });

  it('2. Sets down a 25t cargo from 3m height + lowers hook 1.5m more: Spreader never flips (< 15 deg), never clips cargo, and lower cables stay <= 1.01*L0', async () => {
    const { bridge, coupler, hookY } = await buildSpreaderTouchdownRig({ cargoY: 4.22, beamY: 8.4, hookY: 11.95 });

    // Lower hook smoothly by 4.5m total (3.0m touchdown + 1.5m slack pay-out)
    let curY = hookY;
    let maxPostTouchdownTiltDeg = 0;
    let touchedFloor = false;

    for (let f = 0; f < 300; f++) {
      curY -= 4.5 / 300;
      const onFloor = bridge.backend.hasContactBetween('cargo', 'floor');
      if (onFloor) touchedFloor = true;
      bridge.setBodyDamping('cargo', onFloor ? 1.8 : 0.85, onFloor ? 2.6 : 1.25);
      bridge.setBodyDamping('spreader_beam', onFloor ? 1.8 : 2.4, onFloor ? 4.2 : 3.2);
      bridge.setHoistTarget({ x: 0, y: curY, z: 0 }, { maxStepM: 0.04 });
      bridge.stepFrame(1 / 60);
      coupler.syncXpbdVisuals(1 / 60);

      if (touchedFloor) {
        const beamTf = bridge.getTransform('spreader_beam');
        const cargoTf = bridge.getTransform('cargo');
        const tilt = getBodyTiltDeg(beamTf);
        if (tilt > maxPostTouchdownTiltDeg) maxPostTouchdownTiltDeg = tilt;

        // Spreader never clips inside cargo roof
        expect(beamTf.position.y).toBeGreaterThanOrEqual(cargoTf.position.y + 1.2 + 0.14);

        // Every lower leg stays strictly <= 1.01 * L0 physically and conserves arc length visually
        for (const link of coupler.getActiveLinks().filter((l) => l.id.startsWith('leg_'))) {
          const wA = bridge.localToWorld(link.bodyA, link.localAnchorA);
          const wB = bridge.localToWorld(link.bodyB, link.localAnchorB);
          const physDist = Math.hypot(wB.x - wA.x, wB.y - wA.y, wB.z - wA.z);
          expect(physDist).toBeLessThanOrEqual(link.restLengthM * 1.01);
          const arcLen = computePolylineLength(link.worldPts);
          expect(arcLen).toBeGreaterThanOrEqual(link.restLengthM * 0.98);
          expect(arcLen).toBeLessThanOrEqual(link.restLengthM * 1.01);
        }
      }
    }

    expect(touchedFloor).toBe(true);
    expect(maxPostTouchdownTiltDeg).toBeLessThan(15.0);

    bridge.dispose();
  });

  it('3. Keeps restLengthM 100% immutable across full Hoist -> Lower to ground -> Re-Hoist cycle', async () => {
    const { bridge, coupler, hookY } = await buildSpreaderTouchdownRig();
    const initialLengths = new Map(coupler.getAllLinks().map((l) => [l.id, l.restLengthM]));

    // Attempted mutation must fail (strict-mode non-writable property)
    const sampleLink = coupler.getAllLinks()[0];
    expect(() => { sampleLink.restLengthM = 1.0; }).toThrow();

    let curY = hookY;
    for (let f = 0; f < 90; f++) { curY += 2.0 / 90; bridge.setHoistTarget({ x: 0, y: curY, z: 0 }, { maxStepM: 0.04 }); bridge.stepFrame(1 / 60); coupler.syncXpbdVisuals(1 / 60); }
    for (let f = 0; f < 120; f++) { curY -= 3.5 / 120; bridge.setHoistTarget({ x: 0, y: curY, z: 0 }, { maxStepM: 0.04 }); bridge.stepFrame(1 / 60); coupler.syncXpbdVisuals(1 / 60); }
    for (let f = 0; f < 90; f++) { curY += 2.5 / 90; bridge.setHoistTarget({ x: 0, y: curY, z: 0 }, { maxStepM: 0.04 }); bridge.stepFrame(1 / 60); coupler.syncXpbdVisuals(1 / 60); }

    for (const link of coupler.getAllLinks()) {
      expect(link.restLengthM).toBe(initialLengths.get(link.id));
    }

    bridge.dispose();
  });
});
