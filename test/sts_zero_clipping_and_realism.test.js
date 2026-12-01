// @purpose: Bộ 3 Golden Tests khóa chặt STS Spreader: hạ quá thấp y=0.5m ở cả direct & cable không xuyên nóc container (spreaderBottomY >= cargoRoofY - 0.005), Kéo/Hạ 180 khung giữ thẳng < 0.3° không giật lắc, 4 sợi cáp dưới chùng 0 điểm xuyên vỏ container & 8 cáp Headblock Bromma tách 4 cụm puly đứng song song
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { RiggingMultibodyBridge } from '../src/core/physics-world/RiggingMultibodyBridge.js';
import { TwoWayCableCoupler } from '../src/rigging/TwoWayCableCoupler.js';
import {
  adjustStsNonPenetratingPose,
  registerStsLinksAndTwistlocks,
  enforceStsRoofContainment,
  stabilizeStsVerticalHoist
} from '../src/rigging/StsUnifiedPhysicsAdapter.js';
import { solveArcConservedSlackCurve, computePolylineLength } from '../src/rigging/SlackCatenaryArc.js';
import { BROMMA_SHEAVE_LOCALS, buildBrommaHeadblockVisual, applyBrommaStsChassisFinish } from '../src/rigging/StsBrommaVisualBuilder.js';
import { syncStsHeadblockHoistRopes } from '../src/rigging/StsSpreaderRealism.js';

function bodyTiltDeg(q) {
  const up = new THREE.Vector3(0, 1, 0).applyQuaternion(new THREE.Quaternion(q.x, q.y, q.z, q.w));
  return THREE.MathUtils.radToDeg(Math.acos(Math.max(-1, Math.min(1, up.y))));
}

describe('STS Spreader Zero-Clipping, Zero-Wobble & Bromma/ZPMC Realism', () => {
  it('1. Over-lowering STS Spreader down to y = 0.5 m (both direct & cable, normal_hoist & dynamic_event): spreaderBottomY >= cargoRoofY - 0.005 on 100% of frames', async () => {
    const L = 12.192, W = 2.438, H = 2.591;

    // (a) Direct & Cable in Rapier3D dynamic_event driven down to y = 0.5 m
    for (const mode of ['direct', 'cable']) {
      const cargoY0 = H * 0.5 + 0.01;
      const startBeamY = mode === 'cable' ? (cargoY0 + H * 0.5 + 2.2) : (cargoY0 + H * 0.5 + 0.35);
      const beamSpec = adjustStsNonPenetratingPose({
        beamSpec: { type: 'container_spreader', massKg: 9200, L, W, H: 0.68, pos: { x: 0, y: startBeamY, z: 0 } },
        cargoPos: { x: 0, y: cargoY0, z: 0 }, cargoH: H, L, W
      });
      const hookY0 = beamSpec.pos.y + 1.5;

      const bridge = await new RiggingMultibodyBridge({ fixedDt: 1 / 60, substeps: 6 }).init();
      bridge.buildRiggingChain({
        hookPos: { x: 0, y: hookY0, z: 0 },
        beam: beamSpec,
        cargo: { massKg: 25000, L, W, H, pos: { x: 0, y: cargoY0, z: 0 } },
        skipHookCollider: true,
        floorY: 0
      });
      const coupler = new TwoWayCableCoupler(bridge);
      const state = { beamType: 'container_spreader', stsAttachMode: mode, L, W, H, wllPerLeg: 25 };
      registerStsLinksAndTwistlocks({ bridge, coupler, state, phy: { cables: [] }, L, W, H });

      let minClearance = Infinity;
      for (let f = 0; f < 120; f++) {
        const targetHookY = Math.max(0.5, hookY0 - (f / 80) * (hookY0 - 0.5));
        bridge.setHoistTarget({ x: 0, y: targetHookY, z: 0 }, { maxStepM: 0.08 });
        bridge.stepFrame(1 / 60);

        const bTf = bridge.getTransform('spreader_beam');
        const cTf = bridge.getTransform('cargo');
        const spreaderBotY = bTf.position.y - beamSpec.H * 0.5;
        const cargoRoofY = cTf.position.y + H * 0.5;
        minClearance = Math.min(minClearance, spreaderBotY - cargoRoofY);
      }
      expect(minClearance).toBeGreaterThanOrEqual(-0.005);
      bridge.dispose();
    }

    // (b) Hard roof guard in normal_hoist even when XPBD attempts to sink beam to y = 0.5 m
    const simBeam = { x: new THREE.Vector3(0, 0.5, 0), v: new THREE.Vector3(0, -1.2, 0), group: new THREE.Group(), isRestingOnCargo: false };
    const phy = { cargoPos: new THREE.Vector3(0, H * 0.5, 0), beams: [simBeam] };
    const clamped = enforceStsRoofContainment({ state: { beamType: 'container_spreader', H }, phy });
    expect(clamped).toBe(true);
    expect(simBeam.x.y - 0.34).toBeGreaterThanOrEqual(H - 0.001);
    expect(simBeam.v.y).toBe(0);
    expect(simBeam.isRestingOnCargo).toBe(true);
  });

  it('2. Straight vertical Hoist 4m -> Lower 0m over 180 frames (direct & cable): container & STS stay level (< 0.3 deg, zero 2.5 deg wobble)', async () => {
    const L = 12.192, W = 2.438, H = 2.591;

    for (const mode of ['direct', 'cable']) {
      const cargoY0 = H * 0.5 + 0.01;
      const startBeamY = mode === 'cable' ? (cargoY0 + H * 0.5 + 2.0) : (cargoY0 + H * 0.5 + 0.35);
      const beamSpec = adjustStsNonPenetratingPose({
        beamSpec: { type: 'container_spreader', massKg: 9200, L, W, H: 0.68, pos: { x: 0, y: startBeamY, z: 0 } },
        cargoPos: { x: 0, y: cargoY0, z: 0 }, cargoH: H, L, W
      });
      const hookY0 = beamSpec.pos.y + 1.4;

      const bridge = await new RiggingMultibodyBridge({ fixedDt: 1 / 60, substeps: 6 }).init();
      bridge.buildRiggingChain({
        hookPos: { x: 0, y: hookY0, z: 0 },
        beam: beamSpec,
        cargo: { massKg: 25000, L, W, H, pos: { x: 0, y: cargoY0, z: 0 } },
        skipHookCollider: true,
        floorY: 0
      });
      const coupler = new TwoWayCableCoupler(bridge);
      const state = { beamType: 'container_spreader', stsAttachMode: mode, L, W, H, cogX: 0, cogZ: 0 };
      registerStsLinksAndTwistlocks({ bridge, coupler, state, phy: { cables: [] }, L, W, H });

      let maxCargoTiltDeg = 0;
      let maxBeamTiltDeg = 0;
      for (let f = 0; f < 180; f++) {
        const lift = f < 90 ? (f / 90) * 4.0 : ((180 - f) / 90) * 4.0;
        bridge.setHoistTarget({ x: 0, y: hookY0 + lift, z: 0 }, { maxStepM: 0.05 });
        bridge.stepFrame(1 / 60);
        const cTf = bridge.getTransform('cargo');
        const bTf = bridge.getTransform('spreader_beam');
        maxCargoTiltDeg = Math.max(maxCargoTiltDeg, bodyTiltDeg(cTf.quaternion));
        maxBeamTiltDeg = Math.max(maxBeamTiltDeg, bodyTiltDeg(bTf.quaternion));
      }
      expect(maxCargoTiltDeg).toBeLessThan(0.3);
      expect(maxBeamTiltDeg).toBeLessThan(0.3);
      bridge.dispose();
    }

    // Verify normal_hoist vertical stabilizer wipes out a simulated 2.6 deg wobble to < 0.01 deg
    const wobbleQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.045, 0.35, -0.032, 'YXZ'));
    const phyStab = {
      cargoQuat: wobbleQ.clone(),
      cargoOmega: new THREE.Vector3(0.2, 0, -0.15),
      beams: [{ q: wobbleQ.clone(), w: new THREE.Vector3(0.2, 0, 0.1), group: new THREE.Group() }],
      cables: []
    };
    const stabilized = stabilizeStsVerticalHoist({ state: { beamType: 'container_spreader', cogX: 0, cogZ: 0 }, phy: phyStab });
    expect(stabilized).toBe(true);
    expect(bodyTiltDeg(phyStab.cargoQuat)).toBeLessThan(0.01);
    expect(bodyTiltDeg(phyStab.beams[0].q)).toBeLessThan(0.01);
  });

  it('3. 4 slack lower cables in cable mode have 0 interior points inside container box, and Bromma Headblock separates 8 hoist ropes into 4 vertical corner pairs', () => {
    const L = 12.192, W = 2.438, H = 2.591;
    const halfL = L * 0.5, halfW = W * 0.5, halfH = H * 0.5;
    const cargoCenter = new THREE.Vector3(0, halfH, 0);
    const cargoQuat = new THREE.Quaternion();
    const cargoBox = { center: cargoCenter, quat: cargoQuat, hx: halfL, hy: halfH, hz: halfW, pad: 0.03 };
    const L0 = 2.4;

    const corners = [
      [5.99, 1.13], [-5.99, 1.13], [-5.99, -1.13], [5.99, -1.13]
    ];
    let insideCount = 0;
    for (const [cx, cz] of corners) {
      const a = new THREE.Vector3(cx, H + 0.45, cz);
      const b = new THREE.Vector3(cx, H + 0.02, cz);
      const pts = solveArcConservedSlackCurve(a, b, L0, { segments: 16, floorY: 0.028, outwardOrigin: cargoCenter, cargoBox });
      expect(computePolylineLength(pts)).toBeGreaterThanOrEqual(L0 * 0.97);
      for (let i = 1; i < pts.length - 1; i++) {
        const p = pts[i];
        const inside = Math.abs(p.x) < halfL && p.y < H && p.y > 0 && Math.abs(p.z) < halfW;
        if (inside) insideCount++;
      }
    }
    expect(insideCount).toBe(0);

    // Verify Bromma/ZPMC 4-corner twin-sheave Headblock separates 8 vertical hoist ropes cleanly (no center bunching)
    const vis = buildBrommaHeadblockVisual(THREE);
    expect(vis.ropes.length).toBe(8);
    syncStsHeadblockHoistRopes(vis, new THREE.Vector3(0, 6, 0), new THREE.Quaternion(), new THREE.Vector3(0, 12, 0), BROMMA_SHEAVE_LOCALS);
    const upY = new THREE.Vector3(0, 1, 0);
    vis.ropes.forEach((rope) => {
      expect(Math.abs(rope.position.x)).toBeGreaterThanOrEqual(1.0);
      expect(Math.abs(rope.position.z)).toBeGreaterThanOrEqual(0.7);
      const dir = upY.clone().applyQuaternion(rope.quaternion);
      expect(Math.abs(dir.y)).toBeGreaterThan(0.999);
    });

    // Verify Stinis Long-Twin / Bromma industrial chassis finish adds accents & applies Stinis deep-red flipper finish
    const mockSpreader = new THREE.Group();
    const redFlip = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.3, 0.1), new THREE.MeshStandardMaterial({ color: 0xdd1111 }));
    redFlip.name = 'Flipper_Red_CAD';
    mockSpreader.add(redFlip);
    const accents = applyBrommaStsChassisFinish(THREE, mockSpreader, { outerL: L, outerW: W, halfX: 5.99, halfZ: 1.13 });
    expect(accents).toBeTruthy();
    expect(redFlip.material.color.getHex()).toBe(0xb91c1c);
  });
});
