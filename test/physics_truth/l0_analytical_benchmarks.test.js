// @purpose: Tầng L0 Physics Truth — 9 benchmark giải tích thuần SI (rơi tự do, con lắc, mặt nghiêng khô/ướt, va chạm, bảo toàn năng lượng, cáp tĩnh/chùng/đứt/tách xích) chạy Headless Node
import { describe, it, expect } from 'vitest';
import { TwoWayCableCoupler } from '../../src/rigging/TwoWayCableCoupler.js';
import { DynamicRuptureHandler } from '../../src/rigging/DynamicRuptureHandler.js';
import { computePolylineLength } from '../../src/rigging/SlackCatenaryArc.js';
import { computeElasticSnapRecoil, CABLE_MATERIAL_PROFILES } from '../../src/rigging/BrokenCableWhipXPBD.js';
import { getContactFriction } from '../../src/core/MaterialFrictionMatrix.js';
import {
  FIXED_DT, createHeadlessBackend, createHeadlessBridge, stepFrames,
  quatFromAxisAngle, buildStandard4LegRig
} from './helpers/truth_harness.js';

const G = 9.81;

async function setupPendulum(L, thetaDeg, m = 1000) {
  const backend = await createHeadlessBackend();
  const rad = thetaDeg * Math.PI / 180, pivotY = 10.0;
  const q0 = quatFromAxisAngle(0, 0, 1, rad);
  backend.createBody({ id: 'pivot', type: 'fixed', position: { x: 0, y: pivotY, z: 0 } });
  backend.createBody({
    id: 'bob', type: 'dynamic', mass: m, linearDamping: 0, angularDamping: 0,
    position: { x: L * Math.sin(rad), y: pivotY - L * Math.cos(rad), z: 0 }, rotation: q0
  });
  backend.addCollider('bob', { type: 'sphere', radius: 0.05, density: 0 });
  backend.setBodyMassAndCoG('bob', m, { x: 0, y: 0, z: 0 }, { l: 0.1, h: 0.1, w: 0.1 });
  backend.createImpulseJoint({ id: 'rod', type: 'spherical', bodyA: 'pivot', bodyB: 'bob', anchorA: { x: 0, y: 0, z: 0 }, anchorB: { x: 0, y: L, z: 0 }, contactsEnabled: false });
  return { backend, lowestY: pivotY - L, m };
}

describe('L0 — Analytical Physics Benchmarks (9 Fundamental Laws, Headless Node)', () => {
  it('L0.1 Free fall under gravity: a_y = -9.81 m/s^2 within +-1%', async () => {
    const backend = await createHeadlessBackend();
    try {
      backend.createBody({ id: 'drop', type: 'dynamic', mass: 20000, position: { x: 0, y: 12, z: 0 }, linearDamping: 0, angularDamping: 0, ccdEnabled: true });
      backend.addCollider('drop', { type: 'box', hx: 1, hy: 1, hz: 1, density: 0, friction: 0.4, restitution: 0.1 });
      backend.setBodyMassAndCoG('drop', 20000, { x: 0, y: 0, z: 0 }, { l: 2, h: 2, w: 2 });
      for (let i = 0; i < 480; i++) backend.step(1 / 480);
      const tf = backend.getTransform('drop');
      expect(Math.abs(tf.linvel.y + G) / G).toBeLessThanOrEqual(0.01);
      expect(Math.abs((12 - tf.position.y) - 0.5 * G) / (0.5 * G)).toBeLessThanOrEqual(0.01);
    } finally { backend.dispose(); }
  });

  it('L0.2 Simple small-angle pendulum: T = 2*pi*sqrt(L/g) within <= 2%', async () => {
    const L = 4.0, { backend } = await setupPendulum(L, 6);
    try {
      const h = 1 / 480, crossings = [];
      let prevX = backend.getTransform('bob').position.x;
      for (let i = 1; i <= 480 * 9; i++) {
        backend.step(h);
        const x = backend.getTransform('bob').position.x;
        if (prevX > 0 && x <= 0) crossings.push(i * h);
        prevX = x;
      }
      expect(crossings.length).toBeGreaterThanOrEqual(2);
      const analyticT = 2 * Math.PI * Math.sqrt(L / G);
      expect(Math.abs((crossings[1] - crossings[0]) - analyticT) / analyticT).toBeLessThanOrEqual(0.02);
    } finally { backend.dispose(); }
  });

  it('L0.3 Inclined plane friction (Table 2.1 steel::concrete dry=0.40 sticks vs wet=0.25 slides at 18 deg)', async () => {
    const dry = getContactFriction('steel', 'concrete', { rainMmH: 0 });
    const wet = getContactFriction('steel', 'concrete', { rainMmH: 12 });
    expect(dry.mu).toBeCloseTo(0.40, 2);
    expect(wet.mu).toBeCloseTo(0.25, 2);
    const runSlope = async (mu) => {
      const backend = await createHeadlessBackend();
      try {
        const rad = 18 * Math.PI / 180, q = quatFromAxisAngle(0, 0, 1, -rad);
        backend.createBody({ id: 'ramp', type: 'fixed', position: { x: 0, y: 0, z: 0 }, rotation: q });
        backend.addCollider('ramp', { type: 'box', hx: 20, hy: 0.25, hz: 5, friction: mu, restitution: 0.0 });
        const off = 0.751;
        backend.createBody({ id: 'blk', type: 'dynamic', mass: 2000, linearDamping: 0, angularDamping: 0.5, position: { x: Math.sin(rad) * off, y: Math.cos(rad) * off, z: 0 }, rotation: q });
        backend.addCollider('blk', { type: 'box', hx: 1.0, hy: 0.5, hz: 1.0, density: 0, friction: mu, restitution: 0.0 });
        backend.setBodyMassAndCoG('blk', 2000, { x: 0, y: 0, z: 0 }, { l: 2, h: 1, w: 2 });
        const p0 = backend.getTransform('blk').position;
        for (let i = 0; i < 720; i++) backend.step(1 / 480);
        const p1 = backend.getTransform('blk').position;
        return Math.hypot(p1.x - p0.x, p1.y - p0.y);
      } finally { backend.dispose(); }
    };
    expect(await runSlope(dry.mu)).toBeLessThan(0.03);
    expect(await runSlope(wet.mu)).toBeGreaterThan(0.45);
  });

  it('L0.4 1D Elastic (e=0.85) & Inelastic (e=0.0) collisions conserve momentum (<=1%) & restitution (+-5%)', async () => {
    const runImpact = async (eTarget) => {
      const backend = await createHeadlessBackend({ gravityY: 0 });
      try {
        backend.createBody({ id: 'a', type: 'dynamic', mass: 2000, position: { x: -2.0, y: 0, z: 0 }, linearDamping: 0, angularDamping: 0, ccdEnabled: true });
        backend.addCollider('a', { type: 'box', hx: 0.5, hy: 0.5, hz: 0.5, density: 0, friction: 0, restitution: eTarget });
        backend.setBodyMassAndCoG('a', 2000, { x: 0, y: 0, z: 0 }, { l: 1, h: 1, w: 1 });
        backend.createBody({ id: 'b', type: 'dynamic', mass: 1000, position: { x: 0.0, y: 0, z: 0 }, linearDamping: 0, angularDamping: 0, ccdEnabled: true });
        backend.addCollider('b', { type: 'box', hx: 0.5, hy: 0.5, hz: 0.5, density: 0, friction: 0, restitution: eTarget });
        backend.setBodyMassAndCoG('b', 1000, { x: 0, y: 0, z: 0 }, { l: 1, h: 1, w: 1 });
        backend.setBodyVelocity('a', { x: 4.0, y: 0, z: 0 });
        for (let i = 0; i < 360; i++) backend.step(1 / 480);
        const va = backend.getTransform('a').linvel.x, vb = backend.getTransform('b').linvel.x;
        return { pErr: Math.abs((2000 * va + 1000 * vb) - 8000) / 8000, eMeas: (vb - va) / 4.0 };
      } finally { backend.dispose(); }
    };
    const el = await runImpact(0.85), pl = await runImpact(0.0);
    expect(el.pErr).toBeLessThanOrEqual(0.01);
    expect(Math.abs(el.eMeas - 0.85)).toBeLessThanOrEqual(0.05);
    expect(pl.pErr).toBeLessThanOrEqual(0.01);
    expect(Math.abs(pl.eMeas)).toBeLessThanOrEqual(0.05);
  });

  it('L0.5 Mechanical energy conservation over 10s free pendulum (< 1% drift)', async () => {
    const { backend, lowestY, m } = await setupPendulum(4.0, 10, 1000);
    try {
      const I = (m / 12) * (0.1 * 0.1 + 0.1 * 0.1);
      const energy = () => {
        const tf = backend.getTransform('bob');
        const v2 = tf.linvel.x ** 2 + tf.linvel.y ** 2 + tf.linvel.z ** 2;
        const w2 = tf.angvel.x ** 2 + tf.angvel.y ** 2 + tf.angvel.z ** 2;
        return m * G * (tf.position.y - lowestY) + 0.5 * m * v2 + 0.5 * I * w2;
      };
      const e0 = energy();
      for (let i = 0; i < 4800; i++) backend.step(1 / 480);
      expect(Math.abs(energy() - e0) / e0).toBeLessThan(0.01);
    } finally { backend.dispose(); }
  });

  it('L0.6 Static 4-leg suspended cable equilibrium: |sum(Fy) - W| <= 2% & per-leg T = W/(4*cos theta) <= 3%', async () => {
    const bridge = await createHeadlessBridge();
    try {
      const coupler = new TwoWayCableCoupler(bridge), massKg = 20000;
      const links = buildStandard4LegRig({ bridge, coupler, cargo: { L: 6.058, W: 2.438, H: 2.591, massKg, pos: { x: 0, y: 5.0, z: 0 } } });
      stepFrames(bridge, 120);
      const W = massKg * G;
      let sumFy = 0;
      for (const l of links) {
        const cosT = Math.abs(l.dirAB.y);
        sumFy += l.tensionN * cosT;
        const analyticLeg = W / (4 * cosT);
        expect(Math.abs(l.tensionN - analyticLeg) / analyticLeg).toBeLessThanOrEqual(0.03);
      }
      expect(Math.abs(sumFy - W) / W).toBeLessThanOrEqual(0.02);
    } finally { bridge.dispose(); }
  });

  it('L0.7 Slack catenary law: T === 0, arc in [0.985..1.015]*L0, hangs strictly below chord (midY < chordMidY)', async () => {
    const bridge = await createHeadlessBridge();
    try {
      const coupler = new TwoWayCableCoupler(bridge);
      const links = buildStandard4LegRig({ bridge, coupler, hookPos: { x: 0, y: 6.0, z: 0 }, cargo: { L: 6.058, W: 2.438, H: 2.591, massKg: 20000, pos: { x: 0, y: 1.296, z: 0 } }, legLenM: 5.8 });
      stepFrames(bridge, 45);
      coupler.syncXpbdVisuals(FIXED_DT);
      for (const l of links) {
        expect(l.slack).toBe(true);
        expect(l.tensionN).toBe(0);
        const arc = computePolylineLength(l.worldPts);
        expect(arc).toBeGreaterThanOrEqual(l.restLengthM * 0.985);
        expect(arc).toBeLessThanOrEqual(l.restLengthM * 1.015);
        expect(l.worldPts[Math.floor(l.worldPts.length / 2)].y).toBeLessThan(0.5 * (l.worldA.y + l.worldB.y));
      }
    } finally { bridge.dispose(); }
  });

  it('L0.8 Cable rupture elastic recoil matches true snap tension (no 12kN cap) & cargo free-falls at -9.81 m/s^2', async () => {
    const bridge = await createHeadlessBridge();
    try {
      const coupler = new TwoWayCableCoupler(bridge), rupture = new DynamicRuptureHandler({ bridge, coupler });
      const links = buildStandard4LegRig({ bridge, coupler, hookPos: { x: 0, y: 13.0, z: 0 }, cargo: { L: 6.058, W: 2.438, H: 2.591, massKg: 20000, pos: { x: 0, y: 7.0, z: 0 } } });
      stepFrames(bridge, 60);
      const preTensionN = links[0].tensionN;
      expect(preTensionN).toBeGreaterThan(45000);
      for (const l of links) rupture.queueManualCut(l.id);
      rupture.flushQueuedCuts();
      const vy0 = bridge.getTransform('cargo').linvel.y;
      stepFrames(bridge, 30, FIXED_DT, () => rupture.stepFrame(FIXED_DT));
      const ay = (bridge.getTransform('cargo').linvel.y - vy0) / 0.5;
      expect(Math.abs(ay + G) / G).toBeLessThanOrEqual(0.05);
      const ev0 = rupture.getSummary().events[0];
      const areaM2 = Math.PI * 0.012 ** 2;
      const linMass = Math.max(0.25, 7850 * areaM2 * CABLE_MATERIAL_PROFILES.wire.densityFactor);
      const analytic = computeElasticSnapRecoil({ tensionN: preTensionN, lengthM: links[0].restLengthM, youngsModulusPa: CABLE_MATERIAL_PROFILES.wire.youngsModulusPa, areaM2, linearMassKgM: linMass });
      expect(ev0.storedElasticEnergyJ).toBeGreaterThanOrEqual(analytic.storedElasticEnergyJ * 0.80);
    } finally { bridge.dispose(); }
  });

  it('L0.9 Chain rupture splits into 2 continuous halves with zero vanish, zero teleport, zero floor sink', async () => {
    const bridge = await createHeadlessBridge();
    try {
      const coupler = new TwoWayCableCoupler(bridge), rupture = new DynamicRuptureHandler({ bridge, coupler });
      buildStandard4LegRig({ bridge, coupler, material: 'chain', diameterMm: 20, hookPos: { x: 0, y: 12.0, z: 0 }, cargo: { L: 6.058, W: 2.438, H: 2.591, massKg: 20000, pos: { x: 0, y: 6.0, z: 0 } } });
      stepFrames(bridge, 30);
      rupture.queueManualCut('leg_0');
      rupture.flushQueuedCuts();
      let prevUpper = null, maxJump = 0, minNodeY = Infinity;
      stepFrames(bridge, 60, FIXED_DT, () => {
        rupture.stepFrame(FIXED_DT);
        const whip = rupture.getWhipPoints('leg_0');
        expect(whip?.upperPoints?.length).toBeGreaterThan(5);
        expect(whip?.lowerPoints?.length).toBeGreaterThan(5);
        for (const p of [...whip.upperPoints, ...whip.lowerPoints]) {
          expect(Number.isFinite(p.x) && Number.isFinite(p.y) && Number.isFinite(p.z)).toBe(true);
          if (p.y < minNodeY) minNodeY = p.y;
        }
        if (prevUpper) for (let k = 0; k < whip.upperPoints.length; k++) maxJump = Math.max(maxJump, whip.upperPoints[k].distanceTo(prevUpper[k]));
        prevUpper = whip.upperPoints.map((p) => p.clone());
      });
      expect(minNodeY).toBeGreaterThanOrEqual(-0.008);
      expect(maxJump).toBeLessThanOrEqual(0.45);
    } finally { bridge.dispose(); }
  });
});
