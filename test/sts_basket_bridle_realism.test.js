// @purpose: Bộ 3 Golden Tests khóa chặt STS Container Spreader (Gắp trực tiếp 40ft thẳng ngang < 2° không xuyên nóc không văng), Basket Spreader 2 thanh bám khít điểm neo dây không bay lơ lửng, và Bridle Sling 4-Leg cắt 1 dây LP1 chúi > 3° không nảy lên trời
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { RiggingMultibodyBridge } from '../src/core/physics-world/RiggingMultibodyBridge.js';
import { TwoWayCableCoupler } from '../src/rigging/TwoWayCableCoupler.js';
import { DynamicRuptureHandler } from '../src/rigging/DynamicRuptureHandler.js';
import { registerLinksFromSimCables } from '../src/rigging/UnifiedCableSync.js';
import { adjustStsNonPenetratingPose, registerStsLinksAndTwistlocks } from '../src/rigging/StsUnifiedPhysicsAdapter.js';

function bodyTiltDeg(q) {
  const up = new THREE.Vector3(0, 1, 0).applyQuaternion(new THREE.Quaternion(q.x, q.y, q.z, q.w));
  return THREE.MathUtils.radToDeg(Math.acos(Math.max(-1, Math.min(1, up.y))));
}

describe('True STS Twistlock Physics, Locked Basket Anchors & Bridle 4-Leg Realism', () => {
  it('1. STS Container Spreader (40ft Direct Twistlock): lifts 25t container by 4m over 180 frames staying level (< 2 deg), zero roof penetration, zero skyward fly-off', async () => {
    const L = 12.192, W = 2.438, H = 2.591;
    const cargoY0 = H * 0.5 + 0.02;
    const rawBeam = { type: 'sts_spreader', massKg: 9200, L, W, H: 0.44, pos: { x: 0, y: cargoY0 + H * 0.5 + 0.1, z: 0 } };
    const beamSpec = adjustStsNonPenetratingPose({ beamSpec: rawBeam, cargoPos: { x: 0, y: cargoY0, z: 0 }, cargoH: H, L, W });
    const hookY0 = beamSpec.pos.y + 1.2;

    const bridge = await new RiggingMultibodyBridge({ fixedDt: 1 / 60, substeps: 6 }).init();
    bridge.buildRiggingChain({
      hookPos: { x: 0, y: hookY0, z: 0 },
      beam: beamSpec,
      cargo: { massKg: 25000, L, W, H, pos: { x: 0, y: cargoY0, z: 0 } },
      floorY: 0
    });

    const coupler = new TwoWayCableCoupler(bridge);
    const state = { beamType: 'sts_spreader', stsAttachMode: 'direct', wllPerLeg: 25 };
    const ok = registerStsLinksAndTwistlocks({ bridge, coupler, state, phy: { cables: [] }, L, W, H });
    expect(ok).toBe(true);

    let maxBeamTiltDeg = 0;
    let minSpreaderMinusRoof = Infinity;
    let maxAbsY = 0;
    let maxSpeedMps = 0;

    for (let f = 0; f < 180; f++) {
      const targetHookY = hookY0 + Math.min(4.0, (f / 140) * 4.0);
      bridge.setHoistTarget({ x: 0, y: targetHookY, z: 0 }, { maxStepM: 0.05 });
      bridge.stepFrame(1 / 60);

      const bTf = bridge.getTransform('spreader_beam');
      const cTf = bridge.getTransform('cargo');
      maxBeamTiltDeg = Math.max(maxBeamTiltDeg, bodyTiltDeg(bTf.quaternion));
      const spreaderBotY = bTf.position.y - beamSpec.H * 0.5;
      const cargoTopY = cTf.position.y + H * 0.5;
      minSpreaderMinusRoof = Math.min(minSpreaderMinusRoof, spreaderBotY - cargoTopY);
      maxAbsY = Math.max(maxAbsY, Math.abs(bTf.position.y), Math.abs(cTf.position.y));
      maxSpeedMps = Math.max(maxSpeedMps, Math.hypot(bTf.linvel.x, bTf.linvel.y, bTf.linvel.z));
    }

    const finalCargoY = bridge.getTransform('cargo').position.y;
    expect(finalCargoY).toBeGreaterThan(cargoY0 + 2.5);
    expect(maxBeamTiltDeg).toBeLessThan(2.0);
    expect(minSpreaderMinusRoof).toBeGreaterThanOrEqual(-0.02);
    expect(maxAbsY).toBeLessThan(30);
    expect(maxSpeedMps).toBeLessThanOrEqual(15.5);
    bridge.dispose();
  });

  it('2. Basket Spreader 2 bars: cutting 1 upper sling keeps every intact cable locked to its bar anchor (<= 2% L0) while the severed bar end drops under gravity', async () => {
    const L = 6.2, W = 2.4, H = 2.4, cargoY = 3.8, beamY = 7.4, hookY = 12.2;
    const halfX = 2.6, halfZ = 1.05;
    const barPos = { id: 'barPos', length: 2.6, axis: 'z', x: new THREE.Vector3(halfX, beamY, 0), q: new THREE.Quaternion() };
    const barNeg = { id: 'barNeg', length: 2.6, axis: 'z', x: new THREE.Vector3(-halfX, beamY, 0), q: new THREE.Quaternion() };

    const bridge = await new RiggingMultibodyBridge({ fixedDt: 1 / 60, substeps: 6 }).init();
    bridge.buildRiggingChain({
      hookPos: { x: 0, y: hookY, z: 0 },
      beams: [
        { id: 'spreader_beam_0', type: 'basket', axis: 'z', massKg: 550, L: 2.6, W: 0.24, H: 0.24, pos: { x: halfX, y: beamY, z: 0 } },
        { id: 'spreader_beam_1', type: 'basket', axis: 'z', massKg: 550, L: 2.6, W: 0.24, H: 0.24, pos: { x: -halfX, y: beamY, z: 0 } }
      ],
      cargo: { massKg: 25000, L, W, H, pos: { x: 0, y: cargoY, z: 0 } },
      floorY: 0
    });

    const hookAnchor = new THREE.Vector3(0, hookY - 0.25, 0);
    const makeUpper = (idx, body, zOff) => {
      const loc = new THREE.Vector3(0, 0.14, zOff);
      const wB = body.x.clone().add(loc);
      return { role: 'upper', index: idx, L0: hookAnchor.distanceTo(wB), tensionT: 7.5, a: { kind: 'hook', w: hookAnchor }, b: { kind: 'body', body, id: body.id, local: loc, w: wB } };
    };
    const makeLeg = (idx, body, zOff) => {
      const loc = new THREE.Vector3(0, -0.14, zOff);
      const wA = body.x.clone().add(loc);
      const wB = new THREE.Vector3(body.x.x, cargoY + H * 0.5, zOff);
      return { role: 'leg', index: idx, L0: wA.distanceTo(wB), tensionT: 6.25, a: { kind: 'body', body, id: body.id, local: loc, w: wA }, b: { kind: 'cargo', index: idx, w: wB } };
    };

    const cables = [
      makeUpper(0, barPos, halfZ), makeUpper(3, barPos, -halfZ),
      makeUpper(1, barNeg, halfZ), makeUpper(2, barNeg, -halfZ),
      makeLeg(0, barPos, halfZ), makeLeg(3, barPos, -halfZ),
      makeLeg(1, barNeg, halfZ), makeLeg(2, barNeg, -halfZ)
    ];

    const coupler = new TwoWayCableCoupler(bridge);
    registerLinksFromSimCables({
      bridge, coupler, state: { beamType: 'basket', slingType: 'wire', wllPerLeg: 16 },
      phy: { beams: [barPos, barNeg], cables }, attachWorld: (e) => e.w.clone(), hasBeam: true, L, W, H
    });

    const rupture = new DynamicRuptureHandler({ bridge, coupler });
    const cutEndBeforeY = bridge.localToWorld('spreader_beam_0', { x: 0, y: 0.14, z: halfZ }).y;
    rupture.queueManualCut('upper_0');
    rupture.flushQueuedCuts();

    let maxIntactStretchRatio = 0;
    let minCutEndY = Infinity;
    for (let f = 0; f < 90; f++) {
      bridge.setHoistTarget({ x: 0, y: hookY, z: 0 });
      bridge.stepFrame(1 / 60);
      rupture.stepFrame(1 / 60);

      for (const link of coupler.getActiveLinks()) {
        const pA = bridge.localToWorld(link.bodyA, link.localAnchorA);
        const pB = bridge.localToWorld(link.bodyB, link.localAnchorB);
        const dist = Math.hypot(pB.x - pA.x, pB.y - pA.y, pB.z - pA.z);
        const overRatio = (dist - link.restLengthM) / link.restLengthM;
        if (overRatio > maxIntactStretchRatio) maxIntactStretchRatio = overRatio;
      }
      const cutEndNowY = bridge.localToWorld('spreader_beam_0', { x: 0, y: 0.14, z: halfZ }).y;
      if (cutEndNowY < minCutEndY) minCutEndY = cutEndNowY;
    }

    expect(maxIntactStretchRatio).toBeLessThanOrEqual(0.02);
    expect(minCutEndY).toBeLessThan(cutEndBeforeY - 0.35);
    bridge.dispose();
  });

  it('3. Bridle Sling 4-Leg cutting 1 sling (LP1 / leg_0): symmetric 25t cargo visibly tilts > 3 deg toward cut corner and never pops upward', async () => {
    const L = 6.2, W = 2.4, H = 2.4, cargoY = 4.2, hookY = 10.6;
    const bridge = await new RiggingMultibodyBridge({ fixedDt: 1 / 60, substeps: 6 }).init();
    bridge.buildRiggingChain({
      hookPos: { x: 0, y: hookY, z: 0 },
      beam: null,
      cargo: { massKg: 25000, L, W, H, pos: { x: 0, y: cargoY, z: 0 }, cogLocal: { x: 0, y: 0, z: 0 } },
      floorY: 0
    });

    const coupler = new TwoWayCableCoupler(bridge);
    const lugs = [
      { x: 2.6, y: H * 0.5, z: 1.05 }, { x: 2.6, y: H * 0.5, z: -1.05 },
      { x: -2.6, y: H * 0.5, z: 1.05 }, { x: -2.6, y: H * 0.5, z: -1.05 }
    ];
    lugs.forEach((lug, i) => {
      const pA = bridge.localToWorld('hook_block', { x: 0, y: -0.25, z: 0 });
      const pB = bridge.localToWorld('cargo', lug);
      const span = Math.hypot(pB.x - pA.x, pB.y - pA.y, pB.z - pA.z);
      coupler.registerCableLink({
        id: `leg_${i}`, bodyA: 'hook_block', localAnchorA: { x: 0, y: -0.25, z: 0 },
        bodyB: 'cargo', localAnchorB: lug, restLengthM: span, jointMaxLength: span + 0.002, initialTensionN: 75000
      });
    });

    const rupture = new DynamicRuptureHandler({ bridge, coupler });
    const y0 = bridge.getTransform('cargo').position.y;
    rupture.queueManualCut('leg_0');
    rupture.flushQueuedCuts();

    let maxCargoTiltDeg = 0;
    let maxCargoY = -Infinity;
    let minCutMinusOppY = Infinity;

    for (let f = 0; f < 60; f++) {
      bridge.setHoistTarget({ x: 0, y: hookY, z: 0 });
      bridge.stepFrame(1 / 60);
      rupture.stepFrame(1 / 60);
      const cTf = bridge.getTransform('cargo');
      maxCargoTiltDeg = Math.max(maxCargoTiltDeg, bodyTiltDeg(cTf.quaternion));
      maxCargoY = Math.max(maxCargoY, cTf.position.y);
      const cutW = bridge.localToWorld('cargo', lugs[0]);
      const oppW = bridge.localToWorld('cargo', lugs[3]);
      minCutMinusOppY = Math.min(minCutMinusOppY, cutW.y - oppW.y);
    }

    expect(maxCargoTiltDeg).toBeGreaterThan(3.0);
    expect(minCutMinusOppY).toBeLessThan(-0.15);
    expect(maxCargoY).toBeLessThanOrEqual(y0 + 0.01);
    bridge.dispose();
  });
});
