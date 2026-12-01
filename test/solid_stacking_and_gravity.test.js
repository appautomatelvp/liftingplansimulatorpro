// @purpose: Bộ Golden Tests chống xuyên & chống bay (Full Solid-Body Collision & Strict Gravity): thả rơi Spreader 1.5t lên nóc kiện, nghiêng Flat Rack 35° cho kiện gỗ OOG trượt cấn vách đỏ không xuyên, và khóa cáp chùng lực = 0 rũ xuống sàn
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { RiggingMultibodyBridge } from '../src/core/physics-world/RiggingMultibodyBridge.js';
import { TwoWayCableCoupler } from '../src/rigging/TwoWayCableCoupler.js';
import { DynamicRuptureHandler } from '../src/rigging/DynamicRuptureHandler.js';

describe('Full Solid-Body Collision & Strict Gravity (Anti-Clipping / Anti-Floating)', () => {
  it('1. Drops a 1.5t Spreader Beam under strict gravity onto the cargo roof when upper slings are severed (never floats, never clips inside)', async () => {
    const bridge = await new RiggingMultibodyBridge({ fixedDt: 1 / 60, substeps: 6 }).init();
    bridge.buildRiggingChain({
      hookPos: { x: 0, y: 8.8, z: 0 },
      cargo: { shape: 'box', massKg: 24000, L: 6.0, W: 2.4, H: 2.4, pos: { x: 0, y: 1.22, z: 0 } },
      beam: { type: 'spreader', L: 5.6, W: 0.45, H: 0.45, massKg: 1500, pos: { x: 0, y: 5.0, z: 0 } },
      floorY: 0
    });

    const coupler = new TwoWayCableCoupler(bridge, { dampingRatio: 0.75 });
    coupler.registerCableLink({ id: 'upper_0', bodyA: 'hook_block', localAnchorA: { x: 0, y: -0.25, z: 0 }, bodyB: 'spreader_beam', localAnchorB: { x: 2.5, y: 0.22, z: 0 }, restLengthM: 4.3, mblN: 900000, createXpbd: false });
    coupler.registerCableLink({ id: 'upper_1', bodyA: 'hook_block', localAnchorA: { x: 0, y: -0.25, z: 0 }, bodyB: 'spreader_beam', localAnchorB: { x: -2.5, y: 0.22, z: 0 }, restLengthM: 4.3, mblN: 900000, createXpbd: false });
    // Lower chains are slack when beam drops onto roof (restLengthM = 3.5m > roof-to-lug span)
    const lugs = [
      { x: 2.5, y: 1.2, z: 1.0 }, { x: 2.5, y: 1.2, z: -1.0 },
      { x: -2.5, y: 1.2, z: 1.0 }, { x: -2.5, y: 1.2, z: -1.0 }
    ];
    lugs.forEach((l, i) => {
      coupler.registerCableLink({
        id: `leg_${i}`, bodyA: 'spreader_beam', localAnchorA: { x: l.x >= 0 ? 2.5 : -2.5, y: -0.22, z: 0 },
        bodyB: 'cargo', localAnchorB: l, restLengthM: 3.5, material: 'chain', mblN: 600000, createXpbd: false
      });
    });

    const rupture = new DynamicRuptureHandler({ bridge, coupler });
    const startBeamY = bridge.getTransform('spreader_beam').position.y;

    // Sever both upper slings -> Spreader must free-fall under g = -9.81 m/s^2 and land solidly on cargo roof (y = 2.4m)
    rupture.queueManualCut('upper_0');
    rupture.queueManualCut('upper_1');

    let contactedCargo = false;
    for (let f = 0; f < 180; f++) {
      bridge.setHoistTarget({ x: 0, y: 8.8, z: 0 });
      bridge.stepFrame(1 / 60);
      const rInfo = rupture.stepFrame(1 / 60);
      if (rInfo.spreaderResting) contactedCargo = true;
    }

    const beamTf = bridge.getTransform('spreader_beam');
    const cargoTf = bridge.getTransform('cargo');
    const cargoRoofY = cargoTf.position.y + 1.2;

    // Lower slack chains must exert ZERO upward prop force!
    const activeLowerTensions = coupler.getActiveLinks().map((l) => l.tensionN);
    expect(activeLowerTensions.every((t) => t === 0)).toBe(true);

    // Spreader dropped > 1.8m from its suspended height (no floating!) and stopped on top of cargo roof (no clipping!)
    expect(beamTf.position.y).toBeLessThan(startBeamY - 1.8);
    expect(beamTf.position.y).toBeGreaterThanOrEqual(cargoRoofY + 0.14); // half beam height = 0.225m -> center >= roof + 0.14m
    expect(beamTf.position.y).toBeLessThan(cargoRoofY + 0.65);
    expect(contactedCargo).toBe(true);

    bridge.dispose();
  });

  it('2. Flat Rack 3-collider U-frame + independent 12t OOG crate tilted ~35 deg by asymmetric slings: crate slides along deck, arrests against red bulkhead, never clips through deck or wall', async () => {
    const bridge = await new RiggingMultibodyBridge({ fixedDt: 1 / 60, substeps: 6 }).init();
    const L = 12.192, W = 2.438, H = 2.591, deckThickness = 0.42, wallThickness = 0.24;

    // Suspend the 40ft Flat Rack on 4 real asymmetric slings (unstretched 8.0m on -X, 14.2m on +X) so it naturally tilts ~38° under gravity!
    bridge.buildRiggingChain({
      hookPos: { x: 0, y: 16.5, z: 0 },
      cargo: {
        shape: 'flatrack', massKg: 4800, L, W, H, deckThickness, wallThickness,
        pos: { x: 0, y: 9.5, z: 0 }
      },
      oogPayload: {
        massKg: 12000, L: 6.0, W: 2.0, H: 1.6,
        localCenter: { x: -1.4, y: -H * 0.5 + deckThickness + 0.8 + 0.015, z: 0 },
        lashSecured: false
      },
      beam: null,
      floorY: 0
    });

    const coupler = new TwoWayCableCoupler(bridge, { dampingRatio: 0.85 });
    const hx = L * 0.46, hy = H * 0.5, hz = W * 0.45;
    const slingSpecs = [
      { id: 'leg_0', local: { x: -hx, y: hy, z: hz }, restLengthM: 8.0 },
      { id: 'leg_1', local: { x: -hx, y: hy, z: -hz }, restLengthM: 8.0 },
      { id: 'leg_2', local: { x: hx, y: hy, z: hz }, restLengthM: 14.2 },
      { id: 'leg_3', local: { x: hx, y: hy, z: -hz }, restLengthM: 14.2 }
    ];
    slingSpecs.forEach((s) => coupler.registerCableLink({
      id: s.id, bodyA: 'hook_block', localAnchorA: { x: 0, y: -0.25, z: 0 },
      bodyB: 'cargo', localAnchorB: s.local, restLengthM: s.restLengthM, diameterMm: 28, material: 'wire', mblN: 1200000, createXpbd: false
    }));

    const toFrLocal = (worldPos) => {
      const frTf = bridge.getTransform('cargo');
      const qInv = new THREE.Quaternion(frTf.quaternion.x, frTf.quaternion.y, frTf.quaternion.z, frTf.quaternion.w).invert();
      return new THREE.Vector3(worldPos.x - frTf.position.x, worldPos.y - frTf.position.y, worldPos.z - frTf.position.z).applyQuaternion(qInv);
    };

    const startLocal = toFrLocal(bridge.getTransform('oog_payload').position);
    let minDeckClearance = Infinity;
    let peakTiltDeg = 0;

    for (let f = 0; f < 240; f++) {
      bridge.setHoistTarget({ x: 0, y: 16.5, z: 0 });
      bridge.stepFrame(1 / 60);
      const frTf = bridge.getTransform('cargo');
      const upVec = new THREE.Vector3(0, 1, 0).applyQuaternion(new THREE.Quaternion(frTf.quaternion.x, frTf.quaternion.y, frTf.quaternion.z, frTf.quaternion.w));
      const tiltDeg = THREE.MathUtils.radToDeg(Math.acos(THREE.MathUtils.clamp(upVec.y, -1, 1)));
      if (tiltDeg > peakTiltDeg) peakTiltDeg = tiltDeg;

      const loc = toFrLocal(bridge.getTransform('oog_payload').position);
      const deckTopY = -H * 0.5 + deckThickness;
      const crateBottomY = loc.y - 0.8;
      if (Math.abs(loc.x) < L * 0.45 && Math.abs(loc.z) < W * 0.45) {
        minDeckClearance = Math.min(minDeckClearance, crateBottomY - deckTopY);
      }
    }

    const endOogWorld = bridge.getTransform('oog_payload').position;
    const endLocal = toFrLocal(endOogWorld);
    const innerRightWallX = L * 0.5 - wallThickness;
    const crateRightFaceX = endLocal.x + 3.0;

    expect(peakTiltDeg).toBeGreaterThan(22);
    // Crate MUST slide downward (+X) along the tilted steel deck
    expect(endLocal.x - startLocal.x).toBeGreaterThan(1.0);
    // Crate MUST be physically arrested by the +X red bulkhead (never clips through wall!)
    expect(crateRightFaceX).toBeLessThanOrEqual(innerRightWallX + 0.15);
    // Crate bottom MUST stay on top of the steel deck (never clips through Flat Rack deck!)
    expect(minDeckClearance).toBeGreaterThan(-0.1);
    // Crate never tunnels below ground floor y = 0
    expect(endOogWorld.y).toBeGreaterThan(0.5);

    bridge.dispose();
  });

  it('3. Guarantees zero compressive push when cable is slack and drapes XPBD chain downward under gravity onto floor', async () => {
    const bridge = await new RiggingMultibodyBridge({ fixedDt: 1 / 60, substeps: 6 }).init();
    bridge.buildRiggingChain({
      hookPos: { x: 3.6, y: 3.6, z: 0 },
      cargo: { shape: 'box', massKg: 10000, L: 4.0, W: 2.0, H: 2.0, pos: { x: 0, y: 1.02, z: 0 } },
      beam: null,
      floorY: 0
    });

    const coupler = new TwoWayCableCoupler(bridge);
    const link = coupler.registerCableLink({
      id: 'leg_0', bodyA: 'hook_block', localAnchorA: { x: 0, y: -0.25, z: 0 },
      bodyB: 'cargo', localAnchorB: { x: 2.0, y: 1.0, z: 0 },
      restLengthM: 6.0, material: 'chain', diameterMm: 22, mblN: 400000, createXpbd: true
    });

    for (let f = 0; f < 90; f++) {
      bridge.setHoistTarget({ x: 3.6, y: 3.6, z: 0 });
      bridge.stepFrame(1 / 60);
      coupler.syncXpbdVisuals(1 / 60);
    }

    // Distance between anchors (~2.1m) < restLengthM (6.0m) -> STRICT tensionN === 0
    expect(link.slack).toBe(true);
    expect(link.tensionN).toBe(0);

    // XPBD chain interior must drape downward under gravity onto open floor (never stand upright above anchors) and never pass below floor y = 0
    const midPt = link.worldPts[Math.floor(link.worldPts.length / 2)];
    const minAnchorY = Math.min(link.worldA.y, link.worldB.y);
    expect(midPt.y).toBeLessThan(minAnchorY - 0.5);
    expect(link.worldPts.every((p) => p.y >= -0.005)).toBe(true);

    bridge.dispose();
  });
});
