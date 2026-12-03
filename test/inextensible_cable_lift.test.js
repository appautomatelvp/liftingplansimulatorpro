// @purpose: Bộ Golden Tests kiểm chứng Hard RopeJoint không giãn thun (< 1% độ giãn) khi nâng kiện 25 tấn qua Spreader 1.5 tấn, chống bắn ngáng Spreader và gỡ RopeJoint tức thì khi cắt cáp
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { RiggingMultibodyBridge } from '../src/core/physics-world/RiggingMultibodyBridge.js';
import { TwoWayCableCoupler } from '../src/rigging/TwoWayCableCoupler.js';
import { DynamicRuptureHandler } from '../src/rigging/DynamicRuptureHandler.js';

async function buildHeavySpreaderLiftRig() {
  const bridge = await new RiggingMultibodyBridge({ fixedDt: 1 / 60, substeps: 6 }).init();
  const startHookY = 8.95;
  const startBeamY = 5.4;
  bridge.buildRiggingChain({
    hookPos: { x: 0, y: startHookY, z: 0 },
    cargo: { shape: 'box', massKg: 25000, L: 6.0, W: 2.4, H: 2.4, pos: { x: 0, y: 1.22, z: 0 } },
    beam: { type: 'spreader', L: 5.6, W: 0.45, H: 0.45, massKg: 1500, pos: { x: 0, y: startBeamY, z: 0 } },
    floorY: 0
  });
  bridge.setBodyDamping('spreader_beam', 2.4, 3.2);
  bridge.setBodyDamping('cargo', 0.85, 1.25);

  const coupler = new TwoWayCableCoupler(bridge);
  // Exact initial anchor spans: upper = hypot(2.5, 3.08) = 3.97m -> restLengthM = 4.05m; leg = hypot(1.0, 2.76) = 2.94m -> restLengthM = 3.00m
  coupler.registerCableLink({
    id: 'upper_0', bodyA: 'hook_block', localAnchorA: { x: 0, y: -0.25, z: 0 },
    bodyB: 'spreader_beam', localAnchorB: { x: 2.5, y: 0.22, z: 0 },
    restLengthM: 4.05, diameterMm: 32, material: 'wire', mblN: 1600000, createXpbd: false
  });
  coupler.registerCableLink({
    id: 'upper_1', bodyA: 'hook_block', localAnchorA: { x: 0, y: -0.25, z: 0 },
    bodyB: 'spreader_beam', localAnchorB: { x: -2.5, y: 0.22, z: 0 },
    restLengthM: 4.05, diameterMm: 32, material: 'wire', mblN: 1600000, createXpbd: false
  });

  const lugs = [
    { id: 'leg_0', topX: 2.5, local: { x: 2.5, y: 1.2, z: 1.0 } },
    { id: 'leg_1', topX: 2.5, local: { x: 2.5, y: 1.2, z: -1.0 } },
    { id: 'leg_2', topX: -2.5, local: { x: -2.5, y: 1.2, z: 1.0 } },
    { id: 'leg_3', topX: -2.5, local: { x: -2.5, y: 1.2, z: -1.0 } }
  ];
  lugs.forEach((l) => {
    coupler.registerCableLink({
      id: l.id, bodyA: 'spreader_beam', localAnchorA: { x: l.topX, y: -0.22, z: 0 },
      bodyB: 'cargo', localAnchorB: l.local,
      restLengthM: 3.0, diameterMm: 28, material: 'chain', mblN: 950000, createXpbd: false
    });
  });

  return { bridge, coupler, startHookY };
}

describe('Inextensible Rapier3D Hard RopeJoints (< 1% Stretch & Anti-Bounce Spreader)', () => {
  it('1. Lifts a 25t cargo via a 1.5t Spreader by 4m with < 1% cable stretch on every upper & lower sling at every frame', async () => {
    const { bridge, coupler, startHookY } = await buildHeavySpreaderLiftRig();
    const hoistSpeedMps = 1.0; // 4.0m over 240 frames (4.0s)
    let worstStretchRatio = 0;

    for (let f = 0; f < 240; f++) {
      const targetY = startHookY + Math.min(4.0, (f + 1) * (hoistSpeedMps / 60));
      bridge.setHoistTarget({ x: 0, y: targetY, z: 0 }, { maxStepM: 0.04 });
      bridge.stepFrame(1 / 60);

      for (const link of coupler.getActiveLinks()) {
        const wA = bridge.localToWorld(link.bodyA, link.localAnchorA);
        const wB = bridge.localToWorld(link.bodyB, link.localAnchorB);
        const dist = Math.hypot(wB.x - wA.x, wB.y - wA.y, wB.z - wA.z);
        const stretchRatio = Math.max(0, (dist - link.restLengthM) / link.restLengthM);
        if (stretchRatio > worstStretchRatio) worstStretchRatio = stretchRatio;
        // STRICT < 1% stretch ceiling on every cable at every frame!
        expect(dist).toBeLessThanOrEqual(link.restLengthM * 1.01);
      }
    }

    const cargoTf = bridge.getTransform('cargo');
    expect(cargoTf.position.y).toBeGreaterThan(4.2); // 25t cargo lifted > 3.0m clear off floor
    expect(worstStretchRatio).toBeLessThan(0.01);

    bridge.dispose();
  });

  it('2. Keeps the 1.5t Spreader smooth during the 25t lift (|vy| <= 2.5x hoist speed, settled tilt < 3 deg, zero bungee shoot-up)', async () => {
    const { bridge, startHookY } = await buildHeavySpreaderLiftRig();
    const hoistSpeedMps = 1.0;
    let peakBeamVy = 0;

    for (let f = 0; f < 240; f++) {
      const targetY = startHookY + Math.min(4.0, (f + 1) * (hoistSpeedMps / 60));
      bridge.setHoistTarget({ x: 0, y: targetY, z: 0 }, { maxStepM: 0.04 });
      bridge.stepFrame(1 / 60);

      const bTf = bridge.getTransform('spreader_beam');
      const absVy = Math.abs(bTf.linvel.y);
      if (absVy > peakBeamVy) peakBeamVy = absVy;
    }

    // Hold briefly (30 frames) to verify Spreader settles completely flat
    for (let f = 0; f < 30; f++) {
      bridge.setHoistTarget({ x: 0, y: startHookY + 4.0, z: 0 }, { maxStepM: 0.04 });
      bridge.stepFrame(1 / 60);
    }

    const finalBeam = bridge.getTransform('spreader_beam');
    const up = new THREE.Vector3(0, 1, 0).applyQuaternion(
      new THREE.Quaternion(finalBeam.quaternion.x, finalBeam.quaternion.y, finalBeam.quaternion.z, finalBeam.quaternion.w)
    );
    const tiltDeg = THREE.MathUtils.radToDeg(Math.acos(THREE.MathUtils.clamp(up.y, -1, 1)));

    expect(peakBeamVy).toBeLessThanOrEqual(hoistSpeedMps * 2.5);
    expect(tiltDeg).toBeLessThan(3.0);

    bridge.dispose();
  });

  it('3. Removes the Rapier3D RopeJoint immediately on cable cut, tilts cargo realistically, and keeps surviving cables < 1% stretch', async () => {
    const { bridge, coupler, startHookY } = await buildHeavySpreaderLiftRig();
    const rupture = new DynamicRuptureHandler({ bridge, coupler });

    // Hoist 25t cargo cleanly off ground first
    for (let f = 0; f < 150; f++) {
      const targetY = startHookY + Math.min(2.5, (f + 1) * (1.0 / 60));
      bridge.setHoistTarget({ x: 0, y: targetY, z: 0 }, { maxStepM: 0.04 });
      bridge.stepFrame(1 / 60);
      rupture.stepFrame(1 / 60);
    }

    const beforeCutCorner = bridge.localToWorld('cargo', { x: 2.5, y: 1.2, z: 1.0 });

    // Cut leg_0 (+X, +Z) mid-air -> RopeJoint must be removed from Rapier immediately
    rupture.queueManualCut('leg_0');
    let worstSurvivingStretch = 0;
    for (let f = 0; f < 120; f++) {
      bridge.setHoistTarget({ x: 0, y: startHookY + 2.5, z: 0 }, { maxStepM: 0.04 });
      bridge.stepFrame(1 / 60);
      rupture.stepFrame(1 / 60);

      for (const link of coupler.getActiveLinks()) {
        const wA = bridge.localToWorld(link.bodyA, link.localAnchorA);
        const wB = bridge.localToWorld(link.bodyB, link.localAnchorB);
        const dist = Math.hypot(wB.x - wA.x, wB.y - wA.y, wB.z - wA.z);
        const ratio = Math.max(0, (dist - link.restLengthM) / link.restLengthM);
        if (ratio > worstSurvivingStretch) worstSurvivingStretch = ratio;
      }
    }

    expect(bridge.jointMeta.get('rope_leg_0')?.broken).toBe(true);
    expect(bridge.backend.joints.has('rope_leg_0')).toBe(false);
    expect(rupture.getSummary().ruptureCount).toBe(1);
    expect(worstSurvivingStretch).toBeLessThan(0.01);

    // Cut corner drops below intact opposite corner
    const cutCorner = bridge.localToWorld('cargo', { x: 2.5, y: 1.2, z: 1.0 });
    const oppositeCorner = bridge.localToWorld('cargo', { x: -2.5, y: 1.2, z: -1.0 });
    expect(cutCorner.y).toBeLessThan(beforeCutCorner.y - 0.05);
    expect(cutCorner.y).toBeLessThan(oppositeCorner.y);

    bridge.dispose();
  });
});
