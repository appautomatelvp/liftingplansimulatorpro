// @purpose: Bộ Golden Tests khóa chặt 3 lỗi thực tế: cáp căng thẳng tuyệt đối không rung rinh (< 1 mm lệch ngang), cắt 1 cáp trên Spreader làm đầu tự do chúi xuống > 3.0m & góc > 35° (con lắc thật + dây đứt rơi), và cáp nguyên vẹn luôn <= 1.01*L0 khi kiện nghiêng/rơi
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { RiggingMultibodyBridge } from '../src/core/physics-world/RiggingMultibodyBridge.js';
import { TwoWayCableCoupler } from '../src/rigging/TwoWayCableCoupler.js';
import { DynamicRuptureHandler } from '../src/rigging/DynamicRuptureHandler.js';

function maxPerpendicularDeviationM(worldPts) {
  if (!Array.isArray(worldPts) || worldPts.length < 3) return 0;
  const a = worldPts[0];
  const b = worldPts[worldPts.length - 1];
  const ab = new THREE.Vector3().subVectors(b, a);
  const len = ab.length();
  if (len < 1e-6) return 0;
  ab.divideScalar(len);
  let maxDev = 0;
  const ap = new THREE.Vector3();
  const cross = new THREE.Vector3();
  for (let i = 1; i < worldPts.length - 1; i++) {
    ap.subVectors(worldPts[i], a);
    cross.crossVectors(ap, ab);
    const dev = cross.length();
    if (dev > maxDev) maxDev = dev;
  }
  return maxDev;
}

describe('Zero-Jitter Taut Cables & True Pendulum Gravity (Anti-Flip / No-Stretch)', () => {
  it('1. Keeps every taut cable razor-straight (< 1 mm transverse jitter) for 60 frames after hoist stops with 25t cargo', async () => {
    const bridge = await new RiggingMultibodyBridge({ fixedDt: 1 / 60, substeps: 6 }).init();
    const startHookY = 8.95;
    bridge.buildRiggingChain({
      hookPos: { x: 0, y: startHookY, z: 0 },
      cargo: { shape: 'box', massKg: 25000, L: 6.0, W: 2.4, H: 2.4, pos: { x: 0, y: 1.22, z: 0 } },
      beam: { type: 'spreader', L: 5.6, W: 0.45, H: 0.45, massKg: 1500, pos: { x: 0, y: 5.4, z: 0 } },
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

    // Lift 25t cargo 2.5m off ground
    for (let f = 0; f < 150; f++) {
      bridge.setHoistTarget({ x: 0, y: startHookY + Math.min(2.5, (f + 1) * (1.0 / 60)), z: 0 }, { maxStepM: 0.04 });
      bridge.stepFrame(1 / 60);
      coupler.syncXpbdVisuals(1 / 60);
    }

    // Stop hoist and hold steady for 60 frames -> EVERY taut cable must have < 1 mm transverse jitter!
    let worstDeviationM = 0;
    let tautChecked = 0;
    for (let f = 0; f < 60; f++) {
      bridge.setHoistTarget({ x: 0, y: startHookY + 2.5, z: 0 }, { maxStepM: 0.04 });
      bridge.stepFrame(1 / 60);
      coupler.syncXpbdVisuals(1 / 60);
      for (const link of coupler.getActiveLinks()) {
        if (!link.slack && link.tensionT > 0.05) {
          tautChecked++;
          const dev = maxPerpendicularDeviationM(link.worldPts);
          if (dev > worstDeviationM) worstDeviationM = dev;
        }
      }
    }

    expect(tautChecked).toBeGreaterThan(200);
    expect(worstDeviationM).toBeLessThan(0.001); // < 1 mm transverse deviation (zero jitter!)

    bridge.dispose();
  });

  it('2. Cuts upper_0 on an 8m Spreader: free end drops > 3.0m below suspended end (> 35 deg pendulum drop) and broken remnants fall under gravity', async () => {
    const bridge = await new RiggingMultibodyBridge({ fixedDt: 1 / 60, substeps: 6 }).init();
    const hookY = 15.2;
    const beamY = 10.6;
    bridge.buildRiggingChain({
      hookPos: { x: 0, y: hookY, z: 0 },
      cargo: { shape: 'box', massKg: 20000, L: 6.0, W: 2.4, H: 2.4, pos: { x: 0, y: 1.22, z: 0 } },
      beam: { type: 'spreader', L: 8.0, W: 0.45, H: 0.45, massKg: 1500, pos: { x: 0, y: beamY, z: 0 } },
      floorY: 0
    });
    const coupler = new TwoWayCableCoupler(bridge);
    // Exact initial upper span = hypot(3.8, 4.13) = 5.61m -> restLengthM = 5.65m
    coupler.registerCableLink({ id: 'upper_0', bodyA: 'hook_block', localAnchorA: { x: 0, y: -0.25, z: 0 }, bodyB: 'spreader_beam', localAnchorB: { x: -3.8, y: 0.22, z: 0 }, restLengthM: 5.65, mblN: 1600000, createXpbd: true });
    coupler.registerCableLink({ id: 'upper_1', bodyA: 'hook_block', localAnchorA: { x: 0, y: -0.25, z: 0 }, bodyB: 'spreader_beam', localAnchorB: { x: 3.8, y: 0.22, z: 0 }, restLengthM: 5.65, mblN: 1600000, createXpbd: true });

    const rupture = new DynamicRuptureHandler({ bridge, coupler });
    for (let f = 0; f < 30; f++) {
      bridge.setHoistTarget({ x: 0, y: hookY, z: 0 }, { maxStepM: 0.04 });
      bridge.stepFrame(1 / 60);
      rupture.stepFrame(1 / 60);
    }

    const cutMidY = (bridge.localToWorld('hook_block', { x: 0, y: -0.25, z: 0 }).y + bridge.localToWorld('spreader_beam', { x: -3.8, y: 0.22, z: 0 }).y) * 0.5;

    // Sever LEFT upper sling (upper_0) -> LEFT free end (-3.8m) must plunge downward like a true pendulum!
    rupture.queueManualCut('upper_0');
    let maxDropDiff = -Infinity;
    let maxPitchDeg = 0;
    for (let f = 0; f < 120; f++) {
      bridge.setHoistTarget({ x: 0, y: hookY, z: 0 }, { maxStepM: 0.04 });
      bridge.stepFrame(1 / 60);
      rupture.stepFrame(1 / 60);

      const freeEnd = bridge.localToWorld('spreader_beam', { x: -3.8, y: 0, z: 0 });
      const suspEnd = bridge.localToWorld('spreader_beam', { x: 3.8, y: 0, z: 0 });
      const dropDiff = suspEnd.y - freeEnd.y;
      if (dropDiff > maxDropDiff) maxDropDiff = dropDiff;
      const pitchDeg = THREE.MathUtils.radToDeg(Math.asin(THREE.MathUtils.clamp(dropDiff / 7.6, -1, 1)));
      if (pitchDeg > maxPitchDeg) maxPitchDeg = pitchDeg;
    }

    const freeEndNow = bridge.localToWorld('spreader_beam', { x: -3.8, y: 0, z: 0 });
    const suspEndNow = bridge.localToWorld('spreader_beam', { x: 3.8, y: 0, z: 0 });
    // Free end drops > 3.0m below suspended end and swings > 35 deg downward (NEVER points upward!)
    expect(maxDropDiff).toBeGreaterThan(3.0);
    expect(maxPitchDeg).toBeGreaterThan(35.0);
    expect(freeEndNow.y).toBeLessThan(suspEndNow.y - 3.0);

    // Broken upper cable whip remnants drop strictly below initial cut midpoint (never float in mid-air!)
    const whip = rupture.getWhipPoints('upper_0');
    const tipU = whip.upperPoints[whip.upperPoints.length - 1];
    const tipL = whip.lowerPoints[whip.lowerPoints.length - 1];
    expect(tipU.y).toBeLessThan(cutMidY - 0.5);
    expect(tipL.y).toBeLessThan(cutMidY - 1.5);

    bridge.dispose();
  });

  it('3. Preserves intact cable lengths <= 1.01*L0 (both Rapier anchors and drawn worldPts) throughout violent cargo tilt after cutting 1 leg', async () => {
    const bridge = await new RiggingMultibodyBridge({ fixedDt: 1 / 60, substeps: 6 }).init();
    const startHookY = 8.95;
    bridge.buildRiggingChain({
      hookPos: { x: 0, y: startHookY, z: 0 },
      cargo: { shape: 'box', massKg: 25000, L: 6.0, W: 2.4, H: 2.4, pos: { x: 0, y: 1.22, z: 0 } },
      beam: { type: 'spreader', L: 5.6, W: 0.45, H: 0.45, massKg: 1500, pos: { x: 0, y: 5.4, z: 0 } },
      floorY: 0
    });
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

    const rupture = new DynamicRuptureHandler({ bridge, coupler });
    for (let f = 0; f < 150; f++) {
      bridge.setHoistTarget({ x: 0, y: startHookY + Math.min(2.5, (f + 1) * (1.0 / 60)), z: 0 }, { maxStepM: 0.04 });
      bridge.stepFrame(1 / 60);
      rupture.stepFrame(1 / 60);
    }

    rupture.queueManualCut('leg_0');
    for (let f = 0; f < 120; f++) {
      bridge.setHoistTarget({ x: 0, y: startHookY + 2.5, z: 0 }, { maxStepM: 0.04 });
      bridge.stepFrame(1 / 60);
      rupture.stepFrame(1 / 60);
      coupler.syncXpbdVisuals(1 / 60);

      for (const link of coupler.getActiveLinks()) {
        const wA = bridge.localToWorld(link.bodyA, link.localAnchorA);
        const wB = bridge.localToWorld(link.bodyB, link.localAnchorB);
        const physDist = Math.hypot(wB.x - wA.x, wB.y - wA.y, wB.z - wA.z);
        expect(physDist).toBeLessThanOrEqual(link.restLengthM * 1.01);

        const drawnA = link.worldPts[0];
        const drawnB = link.worldPts[link.worldPts.length - 1];
        expect(drawnA.distanceTo(drawnB)).toBeLessThanOrEqual(link.restLengthM * 1.01 + 1e-4);
      }
    }

    bridge.dispose();
  });
});
