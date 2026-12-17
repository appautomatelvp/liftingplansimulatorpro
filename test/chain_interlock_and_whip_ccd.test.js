// @purpose: Kiểm chứng công thức lồng vòng xuyên lỗ rỗng 0mm xuyên (Hook→Master→Coupling→Xích), làm mượt xích chùng Laplacian+Resampling & CCD cáp đứt hình Hộp + Hình Trụ (Pressure Vessel 19.75m)
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import {
  getShortLinkChainSpec,
  computeRingInterlockPose,
  computeMasterLinkSaddleSeats,
  smoothAndResampleChainPolyline,
  computeParallelTransportChainFrames
} from '../src/sim/rigging/pool/ChainLinkInterlockMath.js';
import {
  resolveCargoColliderShapeType,
  resolveSweptCableNodeCCD,
  applyBrokenCableBounceAndFriction,
  resolveBranchSegmentMidpointsCCD,
  enforcePostSolveSurfaceGuard,
  BROKEN_CABLE_CCD_MARGIN
} from '../src/rigging/BrokenCableSegmentCCD.js';
import { BrokenCableWhipSimulator } from '../src/rigging/BrokenCableWhipXPBD.js';

describe('AAA Ring-Through-Ring 0mm Interlock, Smooth Slack Chain & Box/Cylinder Broken Cable CCD', () => {
  it('1. True Ring-Through-Ring Interlock enforces P_B = P_barA + (a_B - r_A)*u, 0mm steel penetration (r_A + r_B) & 90° plane orthogonality', () => {
    const rA = 0.022; // Master Link bar radius
    const rB = 0.014; // Red Coupling Link bar radius
    const aB = 0.048; // Coupling Link inner hollow half-length (> rA)
    const lock = computeRingInterlockPose({
      parentBarPos: { x: 0, y: 10.0, z: 0 },
      parentBarTangent: { x: 0, y: 0, z: 1 },
      parentTubeR: rA,
      pullDir: { x: 0, y: -1, z: 0 },
      childTubeR: rB,
      childInnerHalf: aB
    });

    // Exact center displacement = a_B - r_A along pullDir
    expect(lock.center.y).toBeCloseTo(10.0 - (aB - rA), 6);
    // Top bar of ring B sits ABOVE parent bar A at exact centerline spacing r_A + r_B (0mm overlap!)
    expect(lock.topBarCenter.y).toBeCloseTo(10.0 + (rA + rB), 6);
    expect(lock.barToBarDist).toBeCloseTo(rA + rB, 6);
    // Plane normal of ring B is strictly perpendicular (90°) to pullDir and aligned with parent bar tangent
    const dotPull = Math.abs(lock.planeNormal.y);
    expect(dotPull).toBeLessThan(1e-6);

    // 2-leg & 4-leg red Coupling Links fanned cleanly on Master Link bottom semicircle arc
    const branches2 = [
      { index: 0, dir: { x: -0.65, y: -0.76, z: 0 } },
      { index: 1, dir: { x: 0.65, y: -0.76, z: 0 } }
    ];
    const seats2 = computeMasterLinkSaddleSeats(branches2, {
      arcCenter: { x: 0, y: 10, z: 0 }, arcRadius: 0.090,
      planeNormal: { x: 1, y: 0, z: 0 }, masterTubeR: rA, couplingTubeR: rB
    });
    expect(seats2).toHaveLength(2);
    const d01 = Math.hypot(
      seats2[1].seatPoint.x - seats2[0].seatPoint.x,
      seats2[1].seatPoint.y - seats2[0].seatPoint.y,
      seats2[1].seatPoint.z - seats2[0].seatPoint.z
    );
    expect(d01).toBeGreaterThanOrEqual(2.4 * rB - 1e-6);
    expect(seats2[0].contactDist).toBeCloseTo(rA + rB, 5);
  });

  it('2. Short-link chain pitch = innerLen (3.0*d), 2-pass Laplacian + uniform arc-length resampling eliminates kinks & keeps 0°/90° Parallel Transport', () => {
    const d = 0.016;
    const spec = getShortLinkChainSpec(d);
    expect(spec.innerLen).toBeCloseTo(3.0 * d, 6);
    expect(spec.innerWidth).toBeCloseTo(1.35 * d, 6);
    expect(spec.outerLen).toBeCloseTo(5.0 * d, 6);
    expect(spec.pitch).toBeCloseTo(spec.innerLen, 6);

    // Jagged slack chain input with sharp zig-zag wrinkle in the middle
    const jagged = [
      new THREE.Vector3(0, 4.0, 0),
      new THREE.Vector3(0.3, 3.2, 0.25),
      new THREE.Vector3(0.6, 2.7, -0.25),
      new THREE.Vector3(0.9, 2.3, 0.22),
      new THREE.Vector3(1.2, 2.1, 0)
    ];
    const smooth = smoothAndResampleChainPolyline(THREE, jagged, spec.pitch);
    // Endpoints stay strictly pinned
    expect(smooth[0].distanceTo(jagged[0])).toBeLessThan(1e-6);
    expect(smooth[smooth.length - 1].distanceTo(jagged[jagged.length - 1])).toBeLessThan(1e-6);
    // Max z-wrinkle amplitude significantly reduced & segment lengths uniform
    const maxZ = Math.max(...smooth.map((p) => Math.abs(p.z)));
    expect(maxZ).toBeLessThan(0.15);
    const segLens = [];
    for (let i = 1; i < smooth.length; i++) segLens.push(smooth[i].distanceTo(smooth[i - 1]));
    expect(Math.max(...segLens) - Math.min(...segLens)).toBeLessThan(0.01);

    const acc = [0];
    for (let i = 1; i < smooth.length; i++) acc.push(acc[i - 1] + smooth[i].distanceTo(smooth[i - 1]));
    const endLinkNormal = new THREE.Vector3(0, 0, 1);
    const frames = computeParallelTransportChainFrames(THREE, smooth, acc, acc[acc.length - 1], 12, endLinkNormal);
    expect(Math.abs(frames[0].normal.dot(endLinkNormal))).toBeLessThan(1e-5);
    for (let i = 1; i < frames.length; i++) {
      expect(Math.abs(frames[i].normal.dot(frames[i - 1].normal))).toBeLessThan(0.2);
    }
  });

  it('3. Broken cable CCD + Post-Solve Surface Guard prevents penetration into BOTH Box OBB AND Cylinder Hull (Pressure Vessel 19.75m, 42T)', () => {
    expect(resolveCargoColliderShapeType('vessel')).toBe('cylinder');
    expect(resolveCargoColliderShapeType('pipe')).toBe('cylinder');
    expect(resolveCargoColliderShapeType('container')).toBe('box');

    const cableR = 0.018;
    const minClear = cableR + BROKEN_CABLE_CCD_MARGIN; // >= cableR + 0.03m

    // Case A: Box OBB corner tunneling + segment midpoint check
    const boxObb = { center: new THREE.Vector3(0, 1.3, 0), half: new THREE.Vector3(3.0, 1.3, 1.2), quat: new THREE.Quaternion(), shapeType: 'box' };
    const hitBox = resolveSweptCableNodeCCD(new THREE.Vector3(3.3, 2.9, 0), new THREE.Vector3(2.4, 2.1, 0), cableR, [boxObb], 0);
    expect(hitBox.collided).toBe(true);
    const bdx = Math.max(0, Math.abs(hitBox.position.x - boxObb.center.x) - boxObb.half.x);
    const bdy = Math.max(0, Math.abs(hitBox.position.y - boxObb.center.y) - boxObb.half.y);
    expect(Math.hypot(bdx, bdy)).toBeGreaterThanOrEqual(minClear - 0.002);

    const branch = {
      positions: [new THREE.Vector3(3.15, 2.2, 0), new THREE.Vector3(2.6, 2.75, 0)],
      previous: [new THREE.Vector3(3.3, 2.4, 0), new THREE.Vector3(2.7, 2.9, 0)],
      invMasses: [1, 1]
    };
    expect(resolveBranchSegmentMidpointsCCD(branch, cableR, [boxObb], 0)).toBeGreaterThan(0);

    // Case B: Pressure Vessel 19.75m Cylindrical Hull (L=19.75, W=2.68, H=2.68 -> R=1.34m)
    const vesselCyl = {
      center: new THREE.Vector3(0, 1.54, 0),
      half: new THREE.Vector3(19.75 * 0.5, 1.34, 1.34),
      quat: new THREE.Quaternion(),
      shapeType: 'cylinder'
    };
    const hitCyl = resolveSweptCableNodeCCD(new THREE.Vector3(2.0, 3.2, 0.2), new THREE.Vector3(2.0, 1.9, 0.2), cableR, [vesselCyl], 0);
    expect(hitCyl.collided).toBe(true);
    const radDist = Math.hypot(hitCyl.position.y - vesselCyl.center.y, hitCyl.position.z - vesselCyl.center.z);
    expect(radDist).toBeGreaterThanOrEqual(1.34 + minClear - 0.003);

    // Post-Solve Surface Guard ejects any straggling nodes cleanly outside cylindrical vessel shell
    const sim = new BrokenCableWhipSimulator({ totalLengthM: 6.0, diameterMm: 18, material: 'chain', segmentsPerHalf: 20 });
    sim.triggerSnap(new THREE.Vector3(4.0, 5.5, 0), new THREE.Vector3(4.0, 2.9, 0), 60000);
    let out;
    for (let f = 0; f < 30; f++) {
      out = sim.step(1 / 60, new THREE.Vector3(4.0, 5.5, 0), new THREE.Vector3(4.0, 2.9, 0), { obbBoxes: [vesselCyl], groundY: 0 });
    }
    enforcePostSolveSurfaceGuard(out.lowerPoints, cableR, [vesselCyl], 0, true);
    for (let idx = 1; idx < out.lowerPoints.length; idx++) {
      const p = out.lowerPoints[idx];
      expect(p.y).toBeGreaterThanOrEqual(cableR - 0.001);
      if (Math.abs(p.x - vesselCyl.center.x) < vesselCyl.half.x) {
        const r = Math.hypot(p.y - vesselCyl.center.y, p.z - vesselCyl.center.z);
        expect(r).toBeGreaterThanOrEqual(1.34 + minClear - 0.005);
      }
    }

    // Bounce reflection (e = 0.30) + friction + sleep below 0.04 m/s
    const bounce = applyBrokenCableBounceAndFriction(new THREE.Vector3(2.0, -5.0, 0), new THREE.Vector3(0, 1, 0));
    expect(bounce.velocity.y).toBeCloseTo(1.5, 2);
    expect(bounce.velocity.x).toBeLessThan(1.5);
    expect(applyBrokenCableBounceAndFriction(new THREE.Vector3(0.01, -0.02, 0), new THREE.Vector3(0, 1, 0)).sleeping).toBe(true);
  });
});
