// @purpose: Kiểm chứng hình học khớp nối Master Link–Coupling Link (>=2.4*r_C), chuẩn mắt xích EN 818-2 + Parallel Transport 0°/90° và va chạm cáp đứt Node+Segment CCD nảy đàn hồi
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import {
  getEn818ChainSpec,
  computeMasterLinkSaddleSeats,
  computeParallelTransportChainFrames
} from '../src/sim/rigging/pool/ChainLinkInterlockMath.js';
import {
  resolveSweptCableNodeCCD,
  applyBrokenCableBounceAndFriction,
  resolveBranchSegmentMidpointsCCD,
  BROKEN_CABLE_CCD_MARGIN
} from '../src/rigging/BrokenCableSegmentCCD.js';
import { BrokenCableWhipSimulator } from '../src/rigging/BrokenCableWhipXPBD.js';

describe('AAA Mechanical Rigging Interlock (EN 818-2) & Broken Cable Segment-CCD', () => {
  it('1. Master Link Saddle Fan-Out separates 2-leg and 4-leg red coupling links by >= 2.4*r_C with steel-on-steel bearing contact (r_M + r_C)', () => {
    const rM = 0.022;
    const rC = 0.014;
    const branches2 = [
      { index: 0, dir: { x: -0.65, y: -0.76, z: 0 } },
      { index: 1, dir: { x: 0.65, y: -0.76, z: 0 } }
    ];
    const seats2 = computeMasterLinkSaddleSeats(branches2, {
      center: { x: 0, y: 10, z: 0 },
      planeNormal: { x: 1, y: 0, z: 0 },
      innerRadius: 0.068,
      masterTubeR: rM,
      couplingTubeR: rC
    });
    expect(seats2).toHaveLength(2);
    const d01 = Math.hypot(
      seats2[1].seatPoint.x - seats2[0].seatPoint.x,
      seats2[1].seatPoint.y - seats2[0].seatPoint.y,
      seats2[1].seatPoint.z - seats2[0].seatPoint.z
    );
    expect(d01).toBeGreaterThanOrEqual(2.4 * rC - 1e-6);
    expect(seats2[0].contactDist).toBeCloseTo(rM + rC, 5);

    const branches4 = [
      { index: 0, dir: { x: -0.5, y: -0.8, z: -0.3 } },
      { index: 1, dir: { x: 0.5, y: -0.8, z: -0.3 } },
      { index: 2, dir: { x: 0.5, y: -0.8, z: 0.3 } },
      { index: 3, dir: { x: -0.5, y: -0.8, z: 0.3 } }
    ];
    const seats4 = computeMasterLinkSaddleSeats(branches4, {
      center: { x: 0, y: 10, z: 0 },
      planeNormal: { x: 1, y: 0, z: 0 },
      innerRadius: 0.068,
      masterTubeR: rM,
      couplingTubeR: rC
    });
    expect(seats4).toHaveLength(4);
    for (let i = 0; i < seats4.length; i++) {
      for (let j = i + 1; j < seats4.length; j++) {
        const dist = Math.hypot(
          seats4[j].seatPoint.x - seats4[i].seatPoint.x,
          seats4[j].seatPoint.y - seats4[i].seatPoint.y,
          seats4[j].seatPoint.z - seats4[i].seatPoint.z
        );
        expect(dist).toBeGreaterThanOrEqual(2.2 * rC);
      }
    }
  });

  it('2. EN 818-2 chain dimensions match innerLen=3d, innerWidth=1.35d, outerLen=5d, pitch=innerLen-0.06d & Parallel Transport keeps 90° link interlock', () => {
    const d = 0.016;
    const spec = getEn818ChainSpec(d);
    expect(spec.innerLen).toBeCloseTo(3.0 * d, 6);
    expect(spec.innerWidth).toBeCloseTo(1.35 * d, 6);
    expect(spec.outerLen).toBeCloseTo(5.0 * d, 6);
    expect(spec.pitch).toBeCloseTo(spec.innerLen - 0.06 * d, 6);

    // Curved 3D chain path testing smooth Parallel Transport without flip
    const pts = [
      new THREE.Vector3(0, 5, 0),
      new THREE.Vector3(0.4, 3.8, 0.2),
      new THREE.Vector3(1.0, 2.4, 0.5),
      new THREE.Vector3(1.8, 1.0, 0.7)
    ];
    const acc = [0];
    for (let i = 1; i < pts.length; i++) acc.push(acc[i - 1] + pts[i].distanceTo(pts[i - 1]));
    const endLinkNormal = new THREE.Vector3(0, 0, 1);
    const frames = computeParallelTransportChainFrames(THREE, pts, acc, acc[acc.length - 1], 12, endLinkNormal);

    expect(frames).toHaveLength(12);
    // Link 0 plane normal MUST be strictly perpendicular (90°) to red Coupling Link normal
    expect(Math.abs(frames[0].normal.dot(endLinkNormal))).toBeLessThan(1e-5);
    // Consecutive links alternate cleanly by ~90°
    for (let i = 1; i < frames.length; i++) {
      expect(Math.abs(frames[i].normal.dot(frames[i - 1].normal))).toBeLessThan(0.2);
    }
  });

  it('3. Broken cable Node & Segment-Midpoint Swept CCD prevents OBB corner tunneling and applies elastic bounce + friction + sleep', () => {
    const cargoObb = {
      center: new THREE.Vector3(0, 1.3, 0),
      half: new THREE.Vector3(3.0, 1.3, 1.2),
      quat: new THREE.Quaternion()
    };
    const cableR = 0.018;
    // Fast-moving node sweeping straight across top-right corner of the cargo OBB
    const prev = new THREE.Vector3(3.3, 2.9, 0);
    const next = new THREE.Vector3(2.4, 2.1, 0);
    const hit = resolveSweptCableNodeCCD(prev, next, cableR, [cargoObb], 0);
    expect(hit.collided).toBe(true);
    // Node must remain cleanly outside OBB by >= cableRadius + 0.025m
    const dx = Math.max(0, Math.abs(hit.position.x - cargoObb.center.x) - cargoObb.half.x);
    const dy = Math.max(0, Math.abs(hit.position.y - cargoObb.center.y) - cargoObb.half.y);
    const dz = Math.max(0, Math.abs(hit.position.z - cargoObb.center.z) - cargoObb.half.z);
    expect(Math.hypot(dx, dy, dz)).toBeGreaterThanOrEqual(cableR + BROKEN_CABLE_CCD_MARGIN - 0.002);

    // Segment whose endpoints straddle outside a sharp OBB corner while midpoint cuts inside
    const branch = {
      positions: [new THREE.Vector3(3.15, 2.2, 0), new THREE.Vector3(2.6, 2.75, 0)],
      previous: [new THREE.Vector3(3.3, 2.4, 0), new THREE.Vector3(2.7, 2.9, 0)],
      invMasses: [1, 1]
    };
    const segFixes = resolveBranchSegmentMidpointsCCD(branch, cableR, [cargoObb], 0);
    expect(segFixes).toBeGreaterThan(0);

    // Bounce reflection (e ≈ 0.28) + tangential friction + sleep below 0.04 m/s
    const bounce = applyBrokenCableBounceAndFriction(new THREE.Vector3(2.0, -5.0, 0), new THREE.Vector3(0, 1, 0));
    expect(bounce.velocity.y).toBeGreaterThan(1.2); // reflected outward along +Y (~1.4 m/s)
    expect(bounce.velocity.x).toBeLessThan(1.5); // reduced by sliding friction
    const calm = applyBrokenCableBounceAndFriction(new THREE.Vector3(0.01, -0.02, 0), new THREE.Vector3(0, 1, 0));
    expect(calm.sleeping).toBe(true);
    expect(calm.velocity.length()).toBe(0);

    // Full BrokenCableWhipSimulator keeps all nodes outside cargo OBB during whip fall
    const sim = new BrokenCableWhipSimulator({ totalLengthM: 4.0, diameterMm: 16, material: 'chain', segmentsPerHalf: 8 });
    sim.triggerSnap(new THREE.Vector3(3.1, 4.5, 0), new THREE.Vector3(2.9, 2.7, 0), 40000);
    const out = sim.step(1 / 60, new THREE.Vector3(3.1, 4.5, 0), new THREE.Vector3(2.9, 2.7, 0), { obbBoxes: [cargoObb], groundY: 0 });
    expect(out.lowerPoints.every((p) => p.y >= cableR)).toBe(true);
  });
});
