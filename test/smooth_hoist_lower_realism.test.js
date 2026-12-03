// @purpose: Bộ Golden Tests thao tác Kéo/Hạ cơ bản 25 tấn: hạ giữa trời 4m -> 1m không chùng cáp ảo (100% taut), không nghiêng (< 3°), không quá tải giả (< 1.35x tải tĩnh), và hạ chạm đất 0.0° Spreader cân đối 2 đầu (< 0.15m, < 5°)
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { RiggingMultibodyBridge } from '../src/core/physics-world/RiggingMultibodyBridge.js';
import { TwoWayCableCoupler } from '../src/rigging/TwoWayCableCoupler.js';
import { computePolylineLength } from '../src/rigging/SlackCatenaryArc.js';

async function buildSuspended25tSpreaderRig() {
  const bridge = await new RiggingMultibodyBridge({ fixedDt: 1 / 60, substeps: 6 }).init();
  const cargoY = 5.22; // 4.0m ground clearance (H = 2.4m -> bottom = 4.02m)
  const beamY = 9.40;
  const hookY = 12.95;
  bridge.buildRiggingChain({
    hookPos: { x: 0, y: hookY, z: 0 },
    cargo: { shape: 'box', massKg: 25000, L: 6.0, W: 2.4, H: 2.4, pos: { x: 0, y: cargoY, z: 0 } },
    beam: { type: 'spreader', L: 5.6, W: 0.45, H: 0.45, massKg: 1500, pos: { x: 0, y: beamY, z: 0 } },
    floorY: 0
  });
  bridge.setBodyDamping('cargo', 0.04, 1.4);
  bridge.setBodyDamping('spreader_beam', 0.04, 2.8);

  const coupler = new TwoWayCableCoupler(bridge);
  // Exact taut geometry: upper = hypot(2.5, 3.08) = 3.97m -> L0 = 4.00m; leg = hypot(1.0, 2.76) = 2.94m -> L0 = 2.96m
  coupler.registerCableLink({ id: 'upper_0', bodyA: 'hook_block', localAnchorA: { x: 0, y: -0.25, z: 0 }, bodyB: 'spreader_beam', localAnchorB: { x: -2.5, y: 0.22, z: 0 }, restLengthM: 4.0, mblN: 1600000, createXpbd: true });
  coupler.registerCableLink({ id: 'upper_1', bodyA: 'hook_block', localAnchorA: { x: 0, y: -0.25, z: 0 }, bodyB: 'spreader_beam', localAnchorB: { x: 2.5, y: 0.22, z: 0 }, restLengthM: 4.0, mblN: 1600000, createXpbd: true });
  [
    { id: 'leg_0', topX: -2.5, local: { x: -2.5, y: 1.2, z: 1.0 } },
    { id: 'leg_1', topX: -2.5, local: { x: -2.5, y: 1.2, z: -1.0 } },
    { id: 'leg_2', topX: 2.5, local: { x: 2.5, y: 1.2, z: 1.0 } },
    { id: 'leg_3', topX: 2.5, local: { x: 2.5, y: 1.2, z: -1.0 } }
  ].forEach((l) => {
    coupler.registerCableLink({
      id: l.id, bodyA: 'spreader_beam', localAnchorA: { x: l.topX, y: -0.22, z: 0 },
      bodyB: 'cargo', localAnchorB: l.local, restLengthM: 2.96, mblN: 950000, createXpbd: true
    });
  });

  // Settle cleanly in taut static equilibrium for 30 frames before lowering begins
  for (let f = 0; f < 30; f++) {
    bridge.setHoistTarget({ x: 0, y: hookY, z: 0 }, { maxStepM: 0.04 });
    bridge.stepFrame(1 / 60);
    coupler.syncXpbdVisuals(1 / 60);
  }
  return { bridge, coupler, hookY };
}

function bodyTiltDeg(tf) {
  const up = new THREE.Vector3(0, 1, 0).applyQuaternion(
    new THREE.Quaternion(tf.quaternion.x, tf.quaternion.y, tf.quaternion.z, tf.quaternion.w)
  );
  return THREE.MathUtils.radToDeg(Math.acos(THREE.MathUtils.clamp(up.y, -1, 1)));
}

describe('Stable Crane Hoisting & Zero False Slack (25t Smooth Lowering & Level Touchdown)', () => {
  it('1. Lowers 25t cargo from 4m down to ~1.4m at 0.85 m/s over 180 frames: 100% cables taut, tilt < 3 deg, zero fake overload (< 1.35x static)', async () => {
    const { bridge, coupler, hookY } = await buildSuspended25tSpreaderRig();

    // Capture true steady-state static tensions right before lowering
    const staticTensionById = new Map(coupler.getActiveLinks().map((l) => [l.id, l.tensionT]));
    expect(staticTensionById.get('leg_0')).toBeGreaterThan(5.0);
    expect(staticTensionById.get('upper_0')).toBeGreaterThan(12.0);

    const lowerSpeedMps = 0.85;
    let curY = hookY;
    let anyFalseSlack = false;
    let maxCargoTiltDeg = 0;
    let worstOverloadRatio = 0;

    for (let f = 0; f < 180; f++) {
      curY -= lowerSpeedMps / 60; // -2.55m total -> stays airborne at ~1.45m clearance
      bridge.setHoistTarget({ x: 0, y: curY, z: 0 }, { maxStepM: 0.04 });
      bridge.stepFrame(1 / 60);
      coupler.syncXpbdVisuals(1 / 60);

      const cargoTf = bridge.getTransform('cargo');
      const tilt = bodyTiltDeg(cargoTf);
      if (tilt > maxCargoTiltDeg) maxCargoTiltDeg = tilt;

      for (const link of coupler.getActiveLinks()) {
        if (link.slack) anyFalseSlack = true;
        const baseT = staticTensionById.get(link.id) || 1;
        const ratio = link.tensionT / baseT;
        if (ratio > worstOverloadRatio) worstOverloadRatio = ratio;
      }
    }

    const endCargo = bridge.getTransform('cargo');
    expect(endCargo.position.y).toBeGreaterThan(2.0); // still cleanly airborne (~1.4m clearance)
    expect(anyFalseSlack).toBe(false);                // ZERO false mid-air slack across all 180 frames!
    expect(maxCargoTiltDeg).toBeLessThan(3.0);        // cargo stays dead-level (< 3 deg)
    expect(worstOverloadRatio).toBeLessThan(1.35);    // ZERO fake 400%-2700% overload spikes!

    bridge.dispose();
  });

  it('2. Continues lowering onto flat 0.0 deg floor + 1.0m extra pay-out: Spreader lands level (< 0.15m end diff, < 5 deg) with symmetric lower cables', async () => {
    const { bridge, coupler, hookY } = await buildSuspended25tSpreaderRig();

    // Lower 5.0m total (4.0m down to floor y=0 + 1.0m extra pay-out) at 0.85 m/s over 360 frames
    let curY = hookY;
    for (let f = 0; f < 360; f++) {
      curY -= 5.0 / 360;
      const onFloor = bridge.backend.hasContactBetween('cargo', 'floor');
      bridge.setBodyDamping('cargo', onFloor ? 0.35 : 0.04, onFloor ? 2.8 : 1.4);
      bridge.setBodyDamping('spreader_beam', 0.04, onFloor ? 4.2 : 2.8);
      bridge.setHoistTarget({ x: 0, y: curY, z: 0 }, { maxStepM: 0.04 });
      bridge.stepFrame(1 / 60);
      coupler.syncXpbdVisuals(1 / 60);
    }

    const cargoTf = bridge.getTransform('cargo');
    const beamTf = bridge.getTransform('spreader_beam');
    expect(bodyTiltDeg(cargoTf)).toBeLessThan(1.5); // cargo seated flat ~0.0 deg

    const leftEnd = bridge.localToWorld('spreader_beam', { x: -2.5, y: 0, z: 0 });
    const rightEnd = bridge.localToWorld('spreader_beam', { x: 2.5, y: 0, z: 0 });
    expect(Math.abs(leftEnd.y - rightEnd.y)).toBeLessThan(0.15);
    expect(bodyTiltDeg(beamTf)).toBeLessThan(5.0);

    // Left and right lower cables must have symmetric anchor spans AND conserved arc length L0
    const leg0 = coupler.links.get('leg_0');
    const leg2 = coupler.links.get('leg_2');
    expect(Math.abs(leg0.currentDistM - leg2.currentDistM)).toBeLessThan(0.15);
    for (const leg of [leg0, leg2]) {
      const arcLen = computePolylineLength(leg.worldPts);
      expect(arcLen).toBeGreaterThanOrEqual(leg.restLengthM * 0.98);
      expect(arcLen).toBeLessThanOrEqual(leg.restLengthM * 1.01);
    }

    bridge.dispose();
  });
});
