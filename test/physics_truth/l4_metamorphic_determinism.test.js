// @purpose: Tầng L4 Physics Truth — 4 tính chất Metamorphic & Determinism (đối xứng xoay X↔Z, bất biến khối lượng rơi tự do, lặp cùng seed trùng từng khung, hội tụ bước thời gian h vs h/2)
import { describe, it, expect } from 'vitest';
import { TwoWayCableCoupler } from '../../src/rigging/TwoWayCableCoupler.js';
import { DynamicRuptureHandler } from '../../src/rigging/DynamicRuptureHandler.js';
import { createMulberry32 } from '../../src/core/StochasticScenarioEngine.js';
import {
  FIXED_DT, createHeadlessBackend, createHeadlessBridge, stepFrames, buildStandard4LegRig
} from './helpers/truth_harness.js';

function tiltDegFromQuat(q) {
  const upY = 1 - 2 * ((q.x || 0) ** 2 + (q.z || 0) ** 2);
  return Math.acos(Math.max(-1, Math.min(1, upY))) * 180 / Math.PI;
}

async function runSymmetricLift({ rotated90 = false }) {
  const bridge = await createHeadlessBridge({ substeps: 8 });
  try {
    const coupler = new TwoWayCableCoupler(bridge);
    const L = rotated90 ? 2.438 : 6.058;
    const W = rotated90 ? 6.058 : 2.438;
    const cogLocal = rotated90 ? { x: 0, y: 0, z: -0.55 } : { x: 0.55, y: 0, z: 0 };
    const links = buildStandard4LegRig({
      bridge, coupler,
      hookPos: { x: 0, y: 12.0, z: 0 },
      cargo: { L, W, H: 2.591, massKg: 20000, pos: { x: 0, y: 5.0, z: 0 }, cogLocal }
    });
    stepFrames(bridge, 90);
    const tf = bridge.getTransform('cargo');
    let sumFy = 0;
    for (const l of links) sumFy += l.tensionN * Math.abs(l.dirAB.y);
    return { y: tf.position.y, vy: tf.linvel.y, tiltDeg: tiltDegFromQuat(tf.quaternion), sumFy };
  } finally { bridge.dispose(); }
}

async function runSeededRuptureTrace(seed = 81042, substeps = 8) {
  const rng = createMulberry32(seed);
  const bridge = await createHeadlessBridge({ substeps });
  const frames = [];
  try {
    const coupler = new TwoWayCableCoupler(bridge);
    const rupture = new DynamicRuptureHandler({ bridge, coupler });
    const cogX = (rng() * 2 - 1) * 0.45;
    const cogZ = (rng() * 2 - 1) * 0.25;
    buildStandard4LegRig({
      bridge, coupler,
      hookPos: { x: 0, y: 12.5, z: 0 },
      cargo: { L: 6.058, W: 2.438, H: 2.591, massKg: 22000, pos: { x: 0, y: 5.5, z: 0 }, cogLocal: { x: cogX, y: 0, z: cogZ } }
    });
    stepFrames(bridge, 60, FIXED_DT, (f) => {
      if (f === 15) { rupture.queueManualCut('leg_0'); rupture.flushQueuedCuts(); }
      rupture.stepFrame(FIXED_DT);
      const tf = bridge.getTransform('cargo');
      frames.push({
        pos: { ...tf.position }, quat: { ...tf.quaternion },
        linvel: { ...tf.linvel }, angvel: { ...tf.angvel }
      });
    });
  } finally { bridge.dispose(); }
  return frames;
}

describe('L4 — Metamorphic & Determinism Properties (4 Invariants, Headless Node)', () => {
  it('L4.1 Rotation symmetry (X <-> Z by 90 deg): y, tiltDeg & sumFy match within <= 2%', async () => {
    const base = await runSymmetricLift({ rotated90: false });
    const rot = await runSymmetricLift({ rotated90: true });
    expect(Math.abs(base.y - rot.y)).toBeLessThanOrEqual(0.02);
    expect(Math.abs(base.tiltDeg - rot.tiltDeg) / Math.max(1, base.tiltDeg)).toBeLessThanOrEqual(0.02);
    expect(Math.abs(base.sumFy - rot.sumFy) / base.sumFy).toBeLessThanOrEqual(0.02);
  });

  it('L4.2 Free-fall mass invariance (10t vs 20t): identical y(t) & vy(t) trajectories', async () => {
    const runDrop = async (massKg) => {
      const backend = await createHeadlessBackend();
      const samples = [];
      try {
        backend.createBody({ id: 'c', type: 'dynamic', mass: massKg, position: { x: 0, y: 12, z: 0 }, linearDamping: 0, angularDamping: 0, ccdEnabled: true });
        backend.addCollider('c', { type: 'box', hx: 3, hy: 1.2, hz: 1.2, density: 0, friction: 0.4, restitution: 0.1 });
        backend.setBodyMassAndCoG('c', massKg, { x: 0, y: 0, z: 0 }, { l: 6, h: 2.4, w: 2.4 });
        const h = FIXED_DT / 8;
        for (let f = 0; f < 60; f++) {
          for (let s = 0; s < 8; s++) backend.step(h);
          const tf = backend.getTransform('c');
          samples.push({ y: tf.position.y, vy: tf.linvel.y });
        }
      } finally { backend.dispose(); }
      return samples;
    };

    const s10 = await runDrop(10000);
    const s20 = await runDrop(20000);
    for (let i = 0; i < s10.length; i++) {
      expect(Math.abs(s10[i].y - s20[i].y)).toBeLessThanOrEqual(0.002);
      expect(Math.abs(s10[i].vy - s20[i].vy)).toBeLessThanOrEqual(0.01);
    }
  });

  it('L4.3 Same-seed determinism: two independent runs produce bit-identical frame transforms (<= 1e-6)', async () => {
    const runA = await runSeededRuptureTrace(81042, 8);
    const runB = await runSeededRuptureTrace(81042, 8);
    expect(runA.length).toBe(runB.length);
    let maxPosDiff = 0, maxQuatDiff = 0, maxVelDiff = 0;
    for (let i = 0; i < runA.length; i++) {
      const dp = Math.hypot(runA[i].pos.x - runB[i].pos.x, runA[i].pos.y - runB[i].pos.y, runA[i].pos.z - runB[i].pos.z);
      const dq = Math.hypot(runA[i].quat.x - runB[i].quat.x, runA[i].quat.y - runB[i].quat.y, runA[i].quat.z - runB[i].quat.z, runA[i].quat.w - runB[i].quat.w);
      const dv = Math.hypot(runA[i].linvel.x - runB[i].linvel.x, runA[i].linvel.y - runB[i].linvel.y, runA[i].linvel.z - runB[i].linvel.z);
      if (dp > maxPosDiff) maxPosDiff = dp;
      if (dq > maxQuatDiff) maxQuatDiff = dq;
      if (dv > maxVelDiff) maxVelDiff = dv;
    }
    expect(maxPosDiff).toBeLessThanOrEqual(1e-6);
    expect(maxQuatDiff).toBeLessThanOrEqual(1e-6);
    expect(maxVelDiff).toBeLessThanOrEqual(1e-5);
  });

  it('L4.4 Timestep convergence (substeps=8 vs substeps=16, h vs h/2): final state converges cleanly', async () => {
    const coarse = await runSeededRuptureTrace(81042, 8);
    const fine = await runSeededRuptureTrace(81042, 16);
    const cEnd = coarse[coarse.length - 1];
    const fEnd = fine[fine.length - 1];
    const posDiff = Math.hypot(cEnd.pos.x - fEnd.pos.x, cEnd.pos.y - fEnd.pos.y, cEnd.pos.z - fEnd.pos.z);
    const velDiff = Math.hypot(cEnd.linvel.x - fEnd.linvel.x, cEnd.linvel.y - fEnd.linvel.y, cEnd.linvel.z - fEnd.linvel.z);
    expect(posDiff).toBeLessThanOrEqual(0.08);
    expect(velDiff).toBeLessThanOrEqual(0.20);
  });
});
