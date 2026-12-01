// @purpose: Bộ 3 Golden Tests khóa chặt 4 lỗi video thực tế: Flat Rack + OOG không xuyên đáy/đâm chéo chữ X, Spreader/H-Beam/Basket 2 thanh không rơi xuyên nóc hàng & không quay chong chóng (|angvel.y| < 3 rad/s), và dây đứt màu đỏ rơi thật theo trọng lực
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { RiggingMultibodyBridge } from '../src/core/physics-world/RiggingMultibodyBridge.js';
import { TwoWayCableCoupler } from '../src/rigging/TwoWayCableCoupler.js';
import { DynamicRuptureHandler } from '../src/rigging/DynamicRuptureHandler.js';
import { registerLinksFromSimCables, syncLinksToSimCables } from '../src/rigging/UnifiedCableSync.js';
import { syncOogVisualFromBridge } from '../src/rigging/UnifiedOogAndBeamSync.js';

function bodyTiltDeg(q) {
  const up = new THREE.Vector3(0, 1, 0).applyQuaternion(new THREE.Quaternion(q.x, q.y, q.z, q.w));
  return THREE.MathUtils.radToDeg(Math.acos(Math.max(-1, Math.min(1, up.y))));
}

describe('Solid Containment, Dual-Bar Basket & Gravity-Falling Stubs', () => {
  it('1. Flat Rack + 12t OOG tilted & dropped on 2-sling cut: crate never penetrates Flat Rack deck or floor, and world->local sync matches 1:1 (< 1 mm)', async () => {
    const L = 12.192, W = 2.438, H = 2.591, deckTopLocalY = -H * 0.5 + 0.42;
    const pL = 7.2, pW = 2.2, pH = 1.8;
    const cargoY = 4.3, hookY = 12.0;

    const bridge = await new RiggingMultibodyBridge({ fixedDt: 1 / 60, substeps: 6 }).init();
    bridge.buildRiggingChain({
      hookPos: { x: 0, y: hookY, z: 0 },
      cargo: {
        shape: 'flatrack', massKg: 4800, L, W, H,
        deckThickness: 0.42, wallThickness: 0.28, deckTopLocalY,
        pos: { x: 0, y: cargoY, z: 0 }
      },
      oogPayload: {
        massKg: 12000, L: pL, W: pW, H: pH,
        localCenter: { x: 0, y: deckTopLocalY + pH * 0.5 + 0.02, z: 0 },
        lashSecured: false
      },
      floorY: 0
    });

    const coupler = new TwoWayCableCoupler(bridge);
    const corners = [
      { x: 5.5, y: H * 0.5, z: 1.05 }, { x: 5.5, y: H * 0.5, z: -1.05 },
      { x: -5.5, y: H * 0.5, z: 1.05 }, { x: -5.5, y: H * 0.5, z: -1.05 }
    ];
    corners.forEach((lug, i) => {
      const pA = bridge.localToWorld('hook_block', { x: 0, y: -0.25, z: 0 });
      const pB = bridge.localToWorld('cargo', lug);
      const span = Math.hypot(pB.x - pA.x, pB.y - pA.y, pB.z - pA.z);
      coupler.registerCableLink({
        id: `leg_${i}`, bodyA: 'hook_block', localAnchorA: { x: 0, y: -0.25, z: 0 },
        bodyB: 'cargo', localAnchorB: lug, restLengthM: span, jointMaxLength: span + 0.002, mblN: 1200000
      });
    });

    const rupture = new DynamicRuptureHandler({ bridge, coupler });
    rupture.queueManualCut('leg_0');
    rupture.queueManualCut('leg_1');
    rupture.flushQueuedCuts();

    const qInv = new THREE.Quaternion(), vLocal = new THREE.Vector3();
    let minLocalOogBottomY = Infinity;
    let minWorldOogBottomY = Infinity;
    let peakCargoTiltDeg = 0;

    // Mock Three.js visual hierarchy to verify exact 6-DOF world->local OOG transform
    const oogVisualCenter = { x: 0, y: deckTopLocalY + pH * 0.5 + 0.02, z: 0 };
    const oogGroup = new THREE.Group();
    oogGroup.name = 'flatRackOogCargo';
    const visualRoot = new THREE.Group();
    visualRoot.add(oogGroup);

    for (let f = 0; f < 120; f++) {
      bridge.setHoistTarget({ x: 0, y: hookY, z: 0 });
      bridge.stepFrame(1 / 60);
      rupture.stepFrame(1 / 60);

      const cTf = bridge.getTransform('cargo');
      const oTf = bridge.getTransform('oog_payload');
      const cQ = new THREE.Quaternion(cTf.quaternion.x, cTf.quaternion.y, cTf.quaternion.z, cTf.quaternion.w);
      const oQ = new THREE.Quaternion(oTf.quaternion.x, oTf.quaternion.y, oTf.quaternion.z, oTf.quaternion.w);
      peakCargoTiltDeg = Math.max(peakCargoTiltDeg, bodyTiltDeg(cTf.quaternion));

      // Verify OOG crate bottom never drops below floor y = 0
      const upOog = new THREE.Vector3(0, 1, 0).applyQuaternion(oQ);
      const worldHalfY = Math.abs(upOog.y) * (pH * 0.5) + Math.abs(upOog.x) * (pL * 0.5) * 0.1;
      const approxBotWorld = oTf.position.y - Math.min(pH * 0.5, worldHalfY);
      if (approxBotWorld < minWorldOogBottomY) minWorldOogBottomY = approxBotWorld;

      // Verify when OOG is within the Flat Rack deck footprint it never clips through the bottom deck slab
      qInv.copy(cQ).invert();
      vLocal.set(oTf.position.x - cTf.position.x, oTf.position.y - cTf.position.y, oTf.position.z - cTf.position.z).applyQuaternion(qInv);
      if (Math.abs(vLocal.x) <= L * 0.5 - 0.35 && Math.abs(vLocal.z) <= W * 0.5) {
        const locBot = vLocal.y - pH * 0.5;
        if (locBot < minLocalOogBottomY) minLocalOogBottomY = locBot;
      }

      // Verify world->local sync reconstructs exact Rapier3D OOG world position (< 1 mm)
      syncOogVisualFromBridge({ bridge, cTf, cargoQuat: cQ, oogVisualCenter, activeCargoVisual: visualRoot });
      const reconstructedW = new THREE.Vector3(oogVisualCenter.x, oogVisualCenter.y, oogVisualCenter.z)
        .applyQuaternion(oogGroup.quaternion)
        .add(oogGroup.position)
        .applyQuaternion(cQ)
        .add(new THREE.Vector3(cTf.position.x, cTf.position.y, cTf.position.z));
      expect(reconstructedW.distanceTo(new THREE.Vector3(oTf.position.x, oTf.position.y, oTf.position.z))).toBeLessThan(0.001);
    }

    expect(peakCargoTiltDeg).toBeGreaterThan(8.0);
    expect(minLocalOogBottomY).toBeGreaterThanOrEqual(deckTopLocalY - 0.05);
    expect(minWorldOogBottomY).toBeGreaterThanOrEqual(-0.08);
    bridge.dispose();
  });

  it('2. Spreader lands solidly on cargo roof, H-Beam tilts 3-22 deg with |angvel.y| < 3 rad/s (no helicopter spin), and Dual-Bar Basket drops BOTH bars', async () => {
    // (a) Dual-Bar Basket Spreader (2 dynamic bars along Z) -> cut all uppers -> BOTH bars fall solidly onto cargo roof!
    const cargoH = 2.4, cargoY = 1.22, beamY = 5.4, hookY = 9.6;
    const basketBridge = await new RiggingMultibodyBridge({ fixedDt: 1 / 60, substeps: 6 }).init();
    basketBridge.buildRiggingChain({
      hookPos: { x: 0, y: hookY, z: 0 },
      beams: [
        { id: 'spreader_beam_0', type: 'basket', axis: 'z', massKg: 700, L: 2.8, W: 0.38, H: 0.38, pos: { x: 2.6, y: beamY, z: 0 } },
        { id: 'spreader_beam_1', type: 'basket', axis: 'z', massKg: 700, L: 2.8, W: 0.38, H: 0.38, pos: { x: -2.6, y: beamY, z: 0 } }
      ],
      cargo: { massKg: 25000, L: 6.4, W: 2.5, H: cargoH, pos: { x: 0, y: cargoY, z: 0 } },
      floorY: 0
    });
    const bCoupler = new TwoWayCableCoupler(basketBridge);
    const bRupture = new DynamicRuptureHandler({ bridge: basketBridge, coupler: bCoupler });
    bCoupler.registerCableLink({ id: 'upper_0', bodyA: 'hook_block', localAnchorA: { x: 0, y: -0.25, z: 0 }, bodyB: 'spreader_beam_0', localAnchorB: { x: 0, y: 0.19, z: 0 }, restLengthM: 4.8 });
    bCoupler.registerCableLink({ id: 'upper_1', bodyA: 'hook_block', localAnchorA: { x: 0, y: -0.25, z: 0 }, bodyB: 'spreader_beam_1', localAnchorB: { x: 0, y: 0.19, z: 0 }, restLengthM: 4.8 });
    bRupture.queueManualCut('upper_0');
    bRupture.queueManualCut('upper_1');
    bRupture.flushQueuedCuts();

    for (let f = 0; f < 120; f++) { basketBridge.stepFrame(1 / 60); bRupture.stepFrame(1 / 60); }
    const b0Tf = basketBridge.getTransform('spreader_beam_0');
    const b1Tf = basketBridge.getTransform('spreader_beam_1');
    const cargoTopY = basketBridge.getTransform('cargo').position.y + cargoH * 0.5;
    // BOTH Basket bars fell > 1.5 m from beamY=5.4 and rested solidly on cargo roof (never floating, never clipping through!)
    expect(b0Tf.position.y).toBeLessThan(beamY - 1.5);
    expect(b1Tf.position.y).toBeLessThan(beamY - 1.5);
    expect(b0Tf.position.y - 0.19).toBeGreaterThanOrEqual(cargoTopY - 0.05);
    expect(b1Tf.position.y - 0.19).toBeGreaterThanOrEqual(cargoTopY - 0.05);
    basketBridge.dispose();

    // (b) H-Beam 1-leg cut -> realistic tilt (3-22 deg) & anti-helicopter spin (|angvel.y| < 3.0 rad/s)
    const hBridge = await new RiggingMultibodyBridge({ fixedDt: 1 / 60, substeps: 6 }).init();
    hBridge.buildRiggingChain({
      hookPos: { x: 0, y: 12.6, z: 0 },
      beam: { type: 'lifting_beam', massKg: 1500, L: 5.6, W: 2.25, H: 0.44, pos: { x: 0, y: 9.0, z: 0 } },
      cargo: { massKg: 25000, L: 6.2, W: 2.5, H: 2.4, pos: { x: 0, y: 4.2, z: 0 } },
      floorY: 0
    });
    const hCoupler = new TwoWayCableCoupler(hBridge);
    const upSpan = Math.hypot(2.6, 12.35 - 9.22);
    hCoupler.registerCableLink({ id: 'upper_0', bodyA: 'hook_block', localAnchorA: { x: 0, y: -0.25, z: 0 }, bodyB: 'spreader_beam', localAnchorB: { x: -2.6, y: 0.22, z: 0 }, restLengthM: upSpan, jointMaxLength: upSpan + 0.002 });
    hCoupler.registerCableLink({ id: 'upper_1', bodyA: 'hook_block', localAnchorA: { x: 0, y: -0.25, z: 0 }, bodyB: 'spreader_beam', localAnchorB: { x: 2.6, y: 0.22, z: 0 }, restLengthM: upSpan, jointMaxLength: upSpan + 0.002 });
    [{ x: 2.6, z: 1.05 }, { x: 2.6, z: -1.05 }, { x: -2.6, z: 1.05 }, { x: -2.6, z: -1.05 }].forEach((c, i) => {
      hCoupler.registerCableLink({ id: `leg_${i}`, bodyA: 'spreader_beam', localAnchorA: { x: c.x, y: -0.22, z: c.z }, bodyB: 'cargo', localAnchorB: { x: c.x, y: 1.2, z: c.z }, restLengthM: 3.38, jointMaxLength: 3.382 });
    });
    const hRupture = new DynamicRuptureHandler({ bridge: hBridge, coupler: hCoupler });
    hRupture.queueManualCut('leg_0');
    hRupture.flushQueuedCuts();

    let maxBeamTiltDeg = 0, maxAbsYawRadS = 0;
    for (let f = 0; f < 90; f++) {
      hBridge.setHoistTarget({ x: 0, y: 12.6, z: 0 });
      hBridge.stepFrame(1 / 60);
      hRupture.stepFrame(1 / 60);
      const bTf = hBridge.getTransform('spreader_beam');
      maxBeamTiltDeg = Math.max(maxBeamTiltDeg, bodyTiltDeg(bTf.quaternion));
      maxAbsYawRadS = Math.max(maxAbsYawRadS, Math.abs(bTf.angvel.y));
    }
    expect(maxBeamTiltDeg).toBeGreaterThan(3.0);
    expect(maxBeamTiltDeg).toBeLessThan(22.0);
    expect(maxAbsYawRadS).toBeLessThan(3.0);
    hBridge.dispose();
  });

  it('3. Severed red cable halves fall continuously under gravity (90 frames at 8m height): upper tip hangs below anchor, lower tip drops onto cargo/floor, and sync exposes full point arrays', async () => {
    const bridge = await new RiggingMultibodyBridge({ fixedDt: 1 / 60, substeps: 6 }).init();
    bridge.buildRiggingChain({
      hookPos: { x: 0, y: 12.0, z: 0 },
      cargo: { massKg: 20000, L: 6.0, W: 2.4, H: 2.4, pos: { x: 0, y: 3.5, z: 0 } },
      floorY: 0
    });
    const coupler = new TwoWayCableCoupler(bridge);
    const lugs = [
      { x: 2.5, y: 1.2, z: 1.0 }, { x: 2.5, y: 1.2, z: -1.0 },
      { x: -2.5, y: 1.2, z: 1.0 }, { x: -2.5, y: 1.2, z: -1.0 }
    ];
    lugs.forEach((lug, i) => {
      const pA = bridge.localToWorld('hook_block', { x: 0, y: -0.25, z: 0 });
      const pB = bridge.localToWorld('cargo', lug);
      const span = Math.hypot(pB.x - pA.x, pB.y - pA.y, pB.z - pA.z);
      coupler.registerCableLink({ id: `leg_${i}`, bodyA: 'hook_block', localAnchorA: { x: 0, y: -0.25, z: 0 }, bodyB: 'cargo', localAnchorB: lug, restLengthM: span, jointMaxLength: span + 0.002 });
    });

    const rupture = new DynamicRuptureHandler({ bridge, coupler });
    const simCable = { role: 'leg', index: 0, tensionT: 5, slack: false };
    const phy = { legTensions: [5, 5, 5, 5], legSlacks: [false, false, false, false], cables: [simCable] };

    rupture.queueManualCut('leg_0');
    rupture.flushQueuedCuts();
    const halfLen = coupler.links.get('leg_0').restLengthM * 0.5;

    for (let f = 0; f < 90; f++) {
      bridge.setHoistTarget({ x: 0, y: 12.0, z: 0 });
      bridge.stepFrame(1 / 60);
      rupture.stepFrame(1 / 60);
      syncLinksToSimCables({ coupler, rupture, phy, frameDt: 1 / 60 });
    }

    const whip = rupture.getWhipPoints('leg_0');
    const anchorA = bridge.localToWorld('hook_block', { x: 0, y: -0.25, z: 0 });
    const anchorB = bridge.localToWorld('cargo', lugs[0]);
    expect(whip.upperPoints.length).toBeGreaterThanOrEqual(6);
    expect(whip.lowerPoints.length).toBeGreaterThanOrEqual(6);
    expect(whip.upperTip.y).toBeLessThan(anchorA.y - 0.5 * halfLen);
    expect(whip.lowerTip.y).toBeLessThan(anchorB.y + 0.35);
    expect(whip.lowerTip.y).toBeGreaterThanOrEqual(-0.05);
    expect(simCable.unifiedWhipUpperPts?.length).toBe(whip.upperPoints.length);
    expect(simCable.unifiedWhipLowerPts?.length).toBe(whip.lowerPoints.length);

    bridge.dispose();
  });
});
