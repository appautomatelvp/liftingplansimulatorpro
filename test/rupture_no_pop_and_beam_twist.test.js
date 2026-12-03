// @purpose: Bộ Golden Tests khóa chặt 3 lỗi cắt cáp thực tế: Zero Upward Pop (cắt 1-2 cáp lúc bàn giao span > L0 không bao giờ nảy lên y <= y0+0.01, vy <= 0.05 m/s) và True 3D H-Beam Twist (cắt 1 cáp dưới trên H-Beam làm H-Beam nghiêng/vặn > 3° và kiện đối xứng chúi góc cắt > 2°)
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { RiggingMultibodyBridge } from '../src/core/physics-world/RiggingMultibodyBridge.js';
import { buildOogPayloadBodySpec } from '../src/core/physics-world/RiggingCompoundColliders.js';
import { TwoWayCableCoupler } from '../src/rigging/TwoWayCableCoupler.js';
import { DynamicRuptureHandler } from '../src/rigging/DynamicRuptureHandler.js';
import { registerLinksFromSimCables } from '../src/rigging/UnifiedCableSync.js';

function bodyTiltDeg(quat) {
  const up = new THREE.Vector3(0, 1, 0).applyQuaternion(
    new THREE.Quaternion(quat.x, quat.y, quat.z, quat.w)
  );
  return THREE.MathUtils.radToDeg(Math.acos(Math.max(-1, Math.min(1, up.y))));
}

function buildHBeamSimFixture({ stretchOffsetM = 0.02 } = {}) {
  const L = 6.2, W = 2.5, H = 2.4;
  const cargoY = 4.2;
  const beamY = 9.0;
  const hookY = 12.6;
  const halfX = 2.6, halfZ = 1.05;
  const beamTopY = 0.22, beamBotY = -0.22;
  const lugY = H * 0.5;

  const corners = [
    { x: halfX, z: halfZ },
    { x: halfX, z: -halfZ },
    { x: -halfX, z: halfZ },
    { x: -halfX, z: -halfZ }
  ];

  const upperSpan = Math.hypot(halfX, (hookY - 0.25) - (beamY + beamTopY));
  const legSpan = Math.hypot(0, (beamY + beamBotY) - (cargoY + lugY));

  const cables = [
    {
      role: 'upper', index: 0, L0: upperSpan - stretchOffsetM, tensionT: 14.5,
      a: { kind: 'hook', p: new THREE.Vector3(0, hookY - 0.25, 0) },
      b: { kind: 'body', p: new THREE.Vector3(-halfX, beamY + beamTopY, 0) }
    },
    {
      role: 'upper', index: 1, L0: upperSpan - stretchOffsetM, tensionT: 14.5,
      a: { kind: 'hook', p: new THREE.Vector3(0, hookY - 0.25, 0) },
      b: { kind: 'body', p: new THREE.Vector3(halfX, beamY + beamTopY, 0) }
    },
    ...corners.map((c, idx) => ({
      role: 'leg', index: idx, L0: legSpan - stretchOffsetM, tensionT: 6.25,
      a: { kind: 'body', p: new THREE.Vector3(c.x, beamY + beamBotY, c.z) },
      b: { kind: 'cargo', p: new THREE.Vector3(c.x, cargoY + lugY, c.z) }
    }))
  ];

  const state = {
    L, W, H, weight: 25, beamType: 'lifting_beam', beamMassT: 1.5,
    slingType: 'wire', wllPerLeg: 16,
    lugs: corners.map((c) => ({ x: c.x, y: lugY, z: c.z }))
  };
  const phy = {
    hookPos: new THREE.Vector3(0, hookY, 0),
    cargoPos: new THREE.Vector3(0, cargoY, 0),
    cargoQuat: new THREE.Quaternion(),
    beams: [{ x: new THREE.Vector3(0, beamY, 0), q: new THREE.Quaternion(), half: new THREE.Vector3(L * 0.45, 0.22, W * 0.45) }],
    cables
  };
  const attachWorld = (end) => end.p.clone();
  return { L, W, H, cargoY, beamY, hookY, halfX, halfZ, lugY, state, phy, attachWorld };
}

describe('Zero-Pop Rupture Handover & True 3D H-Beam Twist', () => {
  it('1. Zero Upward Pop: cutting 2 legs right at handover when live span exceeds L0 by 2 cm keeps y <= y0 + 0.01 and vy <= 0.05 m/s across all 30 frames', async () => {
    const fx = buildHBeamSimFixture({ stretchOffsetM: 0.02 });
    const bridge = await new RiggingMultibodyBridge({ fixedDt: 1 / 60, substeps: 6 }).init();
    bridge.buildRiggingChain({
      hookPos: { x: 0, y: fx.hookY, z: 0 },
      beam: { type: 'lifting_beam', massKg: 1500, L: fx.L * 0.9, W: fx.W * 0.9, H: 0.44, pos: { x: 0, y: fx.beamY, z: 0 } },
      cargo: { massKg: 25000, L: fx.L, W: fx.W, H: fx.H, pos: { x: 0, y: fx.cargoY, z: 0 }, cogLocal: { x: 0, y: 0, z: 0 } },
      floorY: 0
    });

    const coupler = new TwoWayCableCoupler(bridge);
    registerLinksFromSimCables({
      bridge, coupler, state: fx.state, phy: fx.phy, attachWorld: fx.attachWorld,
      hasBeam: true, L: fx.L, W: fx.W, H: fx.H
    });
    const rupture = new DynamicRuptureHandler({ bridge, coupler });

    const y0 = bridge.getTransform('cargo').position.y;
    rupture.queueManualCut('leg_0');
    rupture.queueManualCut('leg_1');
    rupture.flushQueuedCuts();
    bridge.armUpwardClamp('cargo', 36, 0.02);

    let maxY = -Infinity;
    let maxVy = -Infinity;
    let minY = Infinity;

    for (let f = 0; f < 30; f++) {
      bridge.setHoistTarget({ x: 0, y: fx.hookY, z: 0 });
      bridge.stepFrame(1 / 60);
      rupture.stepFrame(1 / 60);
      const tf = bridge.getTransform('cargo');
      if (tf.position.y > maxY) maxY = tf.position.y;
      if (tf.position.y < minY) minY = tf.position.y;
      if (tf.linvel.y > maxVy) maxVy = tf.linvel.y;
    }

    expect(maxY).toBeLessThanOrEqual(y0 + 0.01);
    expect(maxVy).toBeLessThanOrEqual(0.05);
    expect(minY).toBeLessThan(y0 - 0.05);

    // Also verify OOG payload spawn clearance on Flat Rack deck >= 0.012 m (> 8 mm)
    const oogSpec = buildOogPayloadBodySpec({
      cargo: { L: 12.192, W: 2.438, H: 2.591, deckThickness: 0.42, pos: { x: 0, y: 1.3, z: 0 } },
      oog: { massKg: 14000, L: 7.5, W: 2.2, H: 1.8 }
    });
    const deckTopLocalY = -2.591 * 0.5 + 0.42;
    const clearanceM = (oogSpec.localCenter.y - oogSpec.dims.h * 0.5) - deckTopLocalY;
    expect(clearanceM).toBeGreaterThanOrEqual(0.0119);

    bridge.dispose();
  });

  it('2. True 3D H-Beam Twist & Symmetric Cargo Dip: cutting 1 of 4 lower legs tilts H-Beam > 3 deg and dips symmetric 25t cargo > 2 deg without popping up', async () => {
    const fx = buildHBeamSimFixture({ stretchOffsetM: 0.015 });
    const bridge = await new RiggingMultibodyBridge({ fixedDt: 1 / 60, substeps: 6 }).init();
    bridge.buildRiggingChain({
      hookPos: { x: 0, y: fx.hookY, z: 0 },
      beam: { type: 'lifting_beam', massKg: 1500, L: fx.L * 0.9, W: fx.W * 0.9, H: 0.44, pos: { x: 0, y: fx.beamY, z: 0 } },
      cargo: { massKg: 25000, L: fx.L, W: fx.W, H: fx.H, pos: { x: 0, y: fx.cargoY, z: 0 }, cogLocal: { x: 0, y: 0, z: 0 } },
      floorY: 0
    });

    const coupler = new TwoWayCableCoupler(bridge);
    registerLinksFromSimCables({
      bridge, coupler, state: fx.state, phy: fx.phy, attachWorld: fx.attachWorld,
      hasBeam: true, L: fx.L, W: fx.W, H: fx.H
    });

    // Verify H-Beam 3D crossbar lever arm Z (±1.05 m) is preserved on every leg anchor
    for (let i = 0; i < 4; i++) {
      const link = coupler.links.get(`leg_${i}`);
      expect(Math.abs(link.localAnchorA.z)).toBeGreaterThan(0.95);
    }

    const rupture = new DynamicRuptureHandler({ bridge, coupler });
    const y0 = bridge.getTransform('cargo').position.y;

    rupture.queueManualCut('leg_0');
    rupture.flushQueuedCuts();

    let maxBeamTiltDeg = 0;
    let maxCargoTiltDeg = 0;
    let maxCargoY = -Infinity;
    let maxCargoVy30 = -Infinity;
    let minCutMinusIntactY = Infinity;

    for (let f = 0; f < 60; f++) {
      bridge.setHoistTarget({ x: 0, y: fx.hookY, z: 0 });
      bridge.stepFrame(1 / 60);
      rupture.stepFrame(1 / 60);

      const cTf = bridge.getTransform('cargo');
      const bTf = bridge.getTransform('spreader_beam');
      const bTilt = bodyTiltDeg(bTf.quaternion);
      const cTilt = bodyTiltDeg(cTf.quaternion);
      if (bTilt > maxBeamTiltDeg) maxBeamTiltDeg = bTilt;
      if (cTilt > maxCargoTiltDeg) maxCargoTiltDeg = cTilt;
      if (cTf.position.y > maxCargoY) maxCargoY = cTf.position.y;
      if (f < 30 && cTf.linvel.y > maxCargoVy30) maxCargoVy30 = cTf.linvel.y;

      const cutCorner = bridge.localToWorld('cargo', { x: fx.halfX, y: fx.lugY, z: fx.halfZ });
      const oppCorner = bridge.localToWorld('cargo', { x: -fx.halfX, y: fx.lugY, z: -fx.halfZ });
      const diff = cutCorner.y - oppCorner.y;
      if (diff < minCutMinusIntactY) minCutMinusIntactY = diff;
    }

    expect(maxCargoY).toBeLessThanOrEqual(y0 + 0.01);
    expect(maxCargoVy30).toBeLessThanOrEqual(0.05);
    expect(maxBeamTiltDeg).toBeGreaterThan(3.0);
    expect(maxCargoTiltDeg).toBeGreaterThan(2.0);
    expect(minCutMinusIntactY).toBeLessThan(-0.12);

    bridge.dispose();
  });
});
