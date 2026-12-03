// @purpose: Golden Tests kiểm chứng Hyper-Realistic Unified Physics Engine (Rapier3D WASM + Two-Way XPBD + Breakable Joints) trên 3 kịch bản: nâng kiện 20t lệch CoG, đứt 1/4 cáp ở 5m & rơi đập sàn gãy chi tiết fragile
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { RiggingMultibodyBridge } from '../src/core/physics-world/RiggingMultibodyBridge.js';
import { TwoWayCableCoupler } from '../src/rigging/TwoWayCableCoupler.js';
import { DynamicRuptureHandler } from '../src/rigging/DynamicRuptureHandler.js';
import { BreakableJointFracture, applyLocalVertexDenting, restoreDentedMesh } from '../src/rigging/BreakableJointFracture.js';

function createFourPointLiftRig(bridge, { hookY = 10.5, cargoY = 5.0, L = 6.0, W = 2.4, H = 2.4, massKg = 20000, cogX = 0, cogZ = 0, legLen = 5.2, mblN = 900000 } = {}) {
  bridge.buildRiggingChain({
    hookPos: { x: 0, y: hookY, z: 0 },
    cargo: { massKg, L, W, H, pos: { x: 0, y: cargoY, z: 0 }, cogLocal: { x: cogX, y: 0, z: cogZ } },
    beam: null,
    floorY: 0
  });
  const coupler = new TwoWayCableCoupler(bridge, { dampingRatio: 0.78 });
  const hx = L * 0.42, hy = H * 0.5, hz = W * 0.42;
  const lugs = [
    { id: 'leg_0', local: { x: hx, y: hy, z: hz } },
    { id: 'leg_1', local: { x: hx, y: hy, z: -hz } },
    { id: 'leg_2', local: { x: -hx, y: hy, z: hz } },
    { id: 'leg_3', local: { x: -hx, y: hy, z: -hz } }
  ];
  for (const lug of lugs) {
    coupler.registerCableLink({
      id: lug.id,
      bodyA: 'hook_block', localAnchorA: { x: 0, y: -0.25, z: 0 },
      bodyB: 'cargo', localAnchorB: lug.local,
      restLengthM: legLen, diameterMm: 28, material: 'wire', mblN,
      createXpbd: false
    });
  }
  return coupler;
}

describe('Hyper-Realistic Unified Physics Engine (Rapier3D WASM + Two-Way XPBD + Breakable Joints)', () => {
  it('1. Lifts a 20t eccentric-CoG cargo smoothly to stable static equilibrium tilt without explosion or NaN', async () => {
    const bridge = await new RiggingMultibodyBridge({ fixedDt: 1 / 60, substeps: 6 }).init();
    const coupler = createFourPointLiftRig(bridge, { hookY: 11.0, cargoY: 5.2, massKg: 20000, cogX: 0.65, legLen: 5.2 });

    // Step 4 seconds (240 frames @ 60Hz * 6 substeps = 1440 Rapier substeps)
    for (let f = 0; f < 240; f++) {
      bridge.setHoistTarget({ x: 0, y: 11.0, z: 0 });
      bridge.stepFrame(1 / 60);
    }

    const tf = bridge.getTransform('cargo');
    expect(Number.isFinite(tf.position.y)).toBe(true);
    expect(tf.position.y).toBeGreaterThan(2.5); // cleanly suspended in mid-air

    // Heavy +X end must hang noticeably lower than -X end (real CoG pitch equilibrium!)
    const frontW = bridge.localToWorld('cargo', { x: 2.5, y: 0, z: 0 });
    const rearW = bridge.localToWorld('cargo', { x: -2.5, y: 0, z: 0 });
    expect(frontW.y).toBeLessThan(rearW.y - 0.15);

    // No numerical explosion: velocity damped near equilibrium
    const speed = Math.hypot(tf.linvel.x, tf.linvel.y, tf.linvel.z);
    expect(speed).toBeLessThan(0.8);

    // Sum of vertical cable tensions supports ~20t cargo weight
    const totalVerticalT = coupler.getActiveLinks().reduce((sum, l) => sum + (l.tensionN * Math.abs(l.dirAB.y)) / 9810, 0);
    expect(totalVerticalT).toBeGreaterThan(17.5);
    expect(totalVerticalT).toBeLessThan(23.5);

    bridge.dispose();
  });

  it('2. Severs 1 of 4 slings at 5m height: surviving legs spike DAF, cargo pitches toward cut corner, and full drop never penetrates floor', async () => {
    const bridge = await new RiggingMultibodyBridge({ fixedDt: 1 / 60, substeps: 6 }).init();
    const coupler = createFourPointLiftRig(bridge, { hookY: 11.5, cargoY: 5.6, massKg: 20000, cogX: 0.45, cogZ: 0.25, legLen: 5.2 });
    const rupture = new DynamicRuptureHandler({ bridge, coupler });

    // Settle suspended at ~5m clearance first
    for (let f = 0; f < 120; f++) {
      bridge.setHoistTarget({ x: 0, y: 11.5, z: 0 });
      bridge.stepFrame(1 / 60);
      rupture.stepFrame(1 / 60);
    }
    const cornerBefore = bridge.localToWorld('cargo', { x: 2.5, y: 1.2, z: 1.0 });

    // Cut leg_0 (+X, +Z) mid-air
    rupture.queueManualCut('leg_0');
    for (let f = 0; f < 90; f++) {
      bridge.setHoistTarget({ x: 0, y: 11.5, z: 0 });
      bridge.stepFrame(1 / 60);
      rupture.stepFrame(1 / 60);
    }

    const summaryAfterOneCut = rupture.getSummary();
    expect(summaryAfterOneCut.ruptureCount).toBe(1);
    expect(summaryAfterOneCut.peakDaf).toBeGreaterThan(1.12);
    expect(rupture.getWhipPoints('leg_0')?.upperPoints?.length).toBeGreaterThan(4);

    // Severed corner (+X, +Z) drops noticeably lower than intact opposite corner (-X, -Z)
    const cutCornerNow = bridge.localToWorld('cargo', { x: 2.5, y: 1.2, z: 1.0 });
    const intactCornerNow = bridge.localToWorld('cargo', { x: -2.5, y: 1.2, z: -1.0 });
    expect(cutCornerNow.y).toBeLessThan(cornerBefore.y - 0.15);
    expect(cutCornerNow.y).toBeLessThan(intactCornerNow.y - 0.1);

    // Now cut the remaining 3 legs -> 20t cargo free-falls onto floor y = 0 without tunneling through!
    rupture.queueManualCut('leg_1');
    rupture.queueManualCut('leg_2');
    rupture.queueManualCut('leg_3');
    for (let f = 0; f < 180; f++) {
      bridge.stepFrame(1 / 60);
      rupture.stepFrame(1 / 60);
    }
    const fallenTf = bridge.getTransform('cargo');
    expect(fallenTf.position.y).toBeGreaterThan(0.8); // H=2.4m -> center rests >= 1.1m (never tunnels below y=0!)
    expect(fallenTf.position.y).toBeLessThan(2.0);
    expect(rupture.getSummary().peakFloorImpactMps).toBeGreaterThan(1.5);

    bridge.dispose();
  });

  it('3. Breaks fragile FixedJoint on hard floor impact into independent bouncing debris and applies reversible local vertex denting on thin_shell', async () => {
    const bridge = await new RiggingMultibodyBridge({ fixedDt: 1 / 60, substeps: 6 }).init();
    bridge.buildRiggingChain({
      hookPos: { x: 0, y: 12, z: 0 },
      cargo: { massKg: 2400, L: 4.5, W: 1.9, H: 1.4, pos: { x: 0, y: 4.2, z: 0 } },
      beam: null,
      floorY: 0
    });
    const coupler = new TwoWayCableCoupler(bridge);
    const rupture = new DynamicRuptureHandler({ bridge, coupler });
    const fracture = new BreakableJointFracture({ bridge });

    fracture.attachFragileParts({
      parentBodyId: 'cargo',
      parts: [{
        partId: 'car_mirror_L', labelVi: 'Gương chiếu hậu trái', labelEn: 'Left Side Mirror',
        grade: 'fragile', breakForceT: 0.08, mode: 'detach', massKg: 2.5,
        localPos: { x: 0.4, y: 0.1, z: 1.05 }, halfExtents: { x: 0.07, y: 0.05, z: 0.09 }
      }]
    });

    // Free-fall cargo onto floor y = 0 -> hard impact shock must snap the fragile FixedJoint!
    for (let f = 0; f < 180; f++) {
      bridge.stepFrame(1 / 60);
      const rInfo = rupture.stepFrame(1 / 60);
      fracture.evaluateFrame({ cargoFloorImpactMps: rInfo.speedDrop });
    }

    const fSum = fracture.getSummary();
    expect(fSum.fracturedCount).toBe(1);
    expect(fSum.events[0].partId).toBe('car_mirror_L');

    const detached = fracture.getDetachedTransforms();
    expect(detached).toHaveLength(1);
    expect(detached[0].transform.position.y).toBeGreaterThanOrEqual(0);
    expect(detached[0].transform.position.y).toBeLessThan(1.5);

    // Local vertex denting on thin_shell mesh & clean reset
    const roofMesh = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.2, 1.5, 6, 2, 6), new THREE.MeshStandardMaterial());
    const beforeY = roofMesh.geometry.attributes.position.getY(0);
    const dented = applyLocalVertexDenting(roofMesh, new THREE.Vector3(0, 0.1, 0), new THREE.Vector3(0, -1, 0), { dentDepthM: 0.1, radiusM: 1.8 });
    expect(dented).toBe(true);
    expect(restoreDentedMesh(roofMesh)).toBe(true);
    expect(roofMesh.geometry.attributes.position.getY(0)).toBeCloseTo(beforeY, 5);

    bridge.dispose();
  });
});
