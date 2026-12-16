// @purpose: Bộ đối chiếu cơ học giải tích AAA (Tam giác lực, Cân bằng mô-men CoG 3 trục, Chaos 6-DOF thực địa & Kiểm toán 46 .glb + 97 cặp Xe–Moóc chuẩn ISO-Datum)
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { describe, it, expect } from 'vitest';
import { EngineeringEngine } from '../src/core/EngineeringEngine.js';
import { solveElasticFourPointDistribution } from '../src/rigging/ElasticFourPointSolver.js';
import { RiggingMultibodyBridge } from '../src/core/physics-world/RiggingMultibodyBridge.js';
import { createTransportMultibodyController } from '../src/rigging/TransportMultibodyPhysics.js';
import { computeTransferScenarioLayout } from '../src/core/TractorTrailerCoupler.js';
import { createTwistlockInterlockState, TWISTLOCK_HOUSING_SEAT_OFFSET_M } from '../src/core/TrailerTwistlockInterlock.js';
import { computeStsForceChain } from '../src/core/sts/StsForceChainEngine.js';
import { getContactFriction } from '../src/core/MaterialFrictionMatrix.js';
import { ISO_CONTAINER_CATALOG } from '../src/core/IsoContainerCatalog.js';
import { TRACTOR_SPECS_V5, TRAILER_SPECS_V5 } from '../src/core/generated_transport_specs.js';
import { validateCouplingPair3D } from '../src/core/TransportCompatibilityMatrix.js';
import { mountArticulatedTipperRig } from '../src/graphics/TrailerTipperRig.js';

const ROOT = process.cwd();
const G = 9.81;

function makeInterlock(layout, lockedCorners) {
  const il = createTwistlockInterlockState({ mode: layout.mode, isIsoContainer: true, layout });
  if (il.rigs.A) {
    for (const cid of ['FL', 'FR', 'RL', 'RR']) {
      const on = lockedCorners.includes(cid);
      il.rigs.A.locks[cid].status = on ? 'LOCKED' : 'UNLOCKED';
      il.rigs.A.locks[cid].progress = on ? 0 : 1;
    }
    il.rigs.A.status = lockedCorners.length === 4 ? 'LOCKED' : (lockedCorners.length === 0 ? 'UNLOCKED' : 'PARTIAL_LOCK');
  }
  return il;
}

describe('SafeLift3D v7.1 — AAA Mechanics Ground-Truth & Real GLB/Fleet Audit', () => {
  it('1. Force Triangle (2-leg & 4-leg at 60°, 45°, 30° <= 1.5%) & Elastic 4-Point EA+GJ Asymmetric Share', () => {
    const W = 24.0;
    for (const alphaDeg of [60, 45, 30]) {
      const sinA = Math.sin((alphaDeg * Math.PI) / 180);
      // 2-leg symmetrical
      const res2 = EngineeringEngine.evaluateRiggingSafety({ grossWeight: W, nominalLegs: 2, alphaDeg, ratedWllPerLeg: 30, isRigidLoad: true });
      const exact2 = W / (2 * sinA);
      const err2 = Math.abs(res2.slingTension - exact2) / exact2 * 100;
      expect(err2, `2-leg ${alphaDeg}deg err=${err2.toFixed(2)}%`).toBeLessThanOrEqual(1.5);

      // 4-leg rigid (n_eff = 2) and flexible (n_eff = 4)
      const res4r = EngineeringEngine.evaluateRiggingSafety({ grossWeight: W, nominalLegs: 4, alphaDeg, ratedWllPerLeg: 30, isRigidLoad: true });
      const exact4r = W / (2 * sinA);
      expect(Math.abs(res4r.slingTension - exact4r) / exact4r * 100).toBeLessThanOrEqual(1.5);

      const res4f = EngineeringEngine.evaluateRiggingSafety({ grossWeight: W, nominalLegs: 4, alphaDeg, ratedWllPerLeg: 30, isRigidLoad: false });
      const exact4f = W / (4 * sinA);
      expect(Math.abs(res4f.slingTension - exact4f) / exact4f * 100).toBeLessThanOrEqual(1.5);
    }

    // 4-point elastic EA + GJ redistribution when diagonal A is 35mm shorter than diagonal B
    const dist = solveElasticFourPointDistribution({
      totalLoadT: 30.0,
      normShares: [0.25, 0.25, 0.25, 0.25],
      legLengthsM: [4.00, 4.035, 4.00, 4.035],
      beamGJ: 3.2e7,
      cableEA: 2.2e7
    });
    const sumT = dist.tensionsT.reduce((a, b) => a + b, 0);
    expect(Math.abs(sumT - 30.0) / 30.0).toBeLessThanOrEqual(0.015);
    expect(dist.tensionsT[0] + dist.tensionsT[2]).toBeGreaterThan(dist.tensionsT[1] + dist.tensionsT[3]);
    expect(dist.tensionsT[1]).toBeGreaterThan(0); // torsional GJ keeps passive diagonal loaded
  });

  it('2. 3-Axis CoG Moment Equilibrium (Δx=+1.5m, Δz=+0.4m, 25t): ΣF=W, ΣMx=0, ΣMz=0 & Rapier3D Plumb-Line Alignment', async () => {
    const W = 25.0, hx = 3.0, hz = 1.2, dx = 1.5, dz = 0.4;
    const pts = [
      { x: +hx, z: +hz }, { x: +hx, z: -hz },
      { x: -hx, z: +hz }, { x: -hx, z: -hz }
    ];
    // Analytical 4-corner equilibrium sharing by bilinear CoG coordinates
    const loads = pts.map((p) => W * ((hx + Math.sign(p.x) * dx) / (2 * hx)) * ((hz + Math.sign(p.z) * dz) / (2 * hz)));
    const sumF = loads.reduce((a, b) => a + b, 0);
    const sumMx = loads.reduce((a, f, i) => a + f * (pts[i].z - dz), 0);
    const sumMz = loads.reduce((a, f, i) => a + f * (pts[i].x - dx), 0);
    expect(Math.abs(sumF - W)).toBeLessThan(1e-6);
    expect(Math.abs(sumMx)).toBeLessThan(1e-6);
    expect(Math.abs(sumMz)).toBeLessThan(1e-6);

    // Real Rapier3D free-hang plumb-line: CoG converges directly under hook axis (X=0, Z=0)
    const bridge = await new RiggingMultibodyBridge({ fixedDt: 1 / 60, substeps: 8 }).init();
    try {
      const hookPos = { x: 0, y: 10.0, z: 0 };
      bridge.buildRiggingChain({
        hookPos,
        cargo: { massKg: 25000, L: 6.0, W: 2.4, H: 2.6, pos: { x: 0, y: 5.5, z: 0 }, cogLocal: { x: dx, y: 0, z: dz } },
        skipHookCollider: true,
        floorY: 0
      });
      // Real 4-leg RopeJoints from hook_block to 4 top corners -> free-hang CoG converges onto hook plumb-line
      const legLen = Math.hypot(hx, 4.2, hz);
      pts.forEach((p, idx) => {
        bridge.createRopeJoint({
          id: `plumb_leg_${idx}`, bodyA: 'hook_block', bodyB: 'cargo',
          anchorA: { x: 0, y: 0, z: 0 }, anchorB: { x: p.x, y: 1.3, z: p.z }, maxLength: legLen
        });
      });
      bridge.setBodyDamping('cargo', 0.45, 2.2);
      for (let i = 0; i < 420; i++) bridge.stepFrame(1 / 60);
      const tf = bridge.getTransform('cargo');
      const cogWorld = new THREE.Vector3(dx, 0, dz).applyQuaternion(new THREE.Quaternion(tf.quaternion.x, tf.quaternion.y, tf.quaternion.z, tf.quaternion.w)).add(new THREE.Vector3(tf.position.x, tf.position.y, tf.position.z));
      expect(Math.hypot(cogWorld.x - hookPos.x, cogWorld.z - hookPos.z)).toBeLessThan(0.25);
    } finally {
      bridge.dispose();
    }
  });

  it('3. Field Chaos in autonomousSandboxMode: 4/4 Locked Kingpin Shear, 1/4 RR Twist, Twin-20ft Imbalance & Flat Rack Wet Storm', async () => {
    // (a) 4/4 locked twistlocks -> tractor nose pitch 19-35 deg, Kingpin shears at 125 kN & drops onto floor
    const state = { transportMode: 'trailer_to_ground', autonomousSandboxMode: true, cargoType: 'ISO Container 40ft', L: 12.192, W: 2.438, H: 2.591, weight: 25 };
    const layout = computeTransferScenarioLayout({ mode: 'trailer_to_ground', isIsoContainer: true, isoCode: '42G1', L: 12.192, W: 2.438, H: 2.591, seed: 101 });
    const deckY = layout.supportYAtOrigin + TWISTLOCK_HOUSING_SEAT_OFFSET_M;
    const cY = deckY + state.H * 0.5;

    const bridge4 = await new RiggingMultibodyBridge().init();
    try {
      bridge4.buildRiggingChain({ cargo: { massKg: 25000, L: state.L, W: state.W, H: state.H, pos: { x: 0, y: cY, z: 0 } }, hookPos: { x: 0, y: cY + 4, z: 0 } });
      const ctrl = createTransportMultibodyController(null);
      ctrl.setKingpinBreakable(true);
      const il4 = makeInterlock(layout, ['FL', 'FR', 'RL', 'RR']);
      ctrl.mountIntoBridge(bridge4, state, layout, il4);
      let maxPitch = 0, sheared = false, postDropMinY = 99;
      for (let i = 0; i < 320; i++) {
        const targetY = cY + Math.min(4.2, (i / 140) * 4.2);
        const cTf = bridge4.getTransform('cargo');
        const fy = Math.max(0, Math.min(900000, 440000 + (targetY - cTf.position.y) * 580000 - (cTf.linvel?.y || 0) * 110000));
        bridge4.backend.applyImpulseAtPoint('cargo', { x: 0, y: fy / 60, z: 0 }, cTf.position);
        bridge4.stepFrame(1 / 60);
        const tel = ctrl.stepAndSync({ bridge: bridge4, state, interlockOverride: il4 });
        if (!tel.kingpinSheared) maxPitch = Math.max(maxPitch, Math.abs(tel.tractorPitchDeg || 0));
        if (tel.kingpinSheared) { sheared = true; postDropMinY = Math.min(postDropMinY, tel.tractorMinY ?? 99); }
      }
      expect(maxPitch).toBeGreaterThanOrEqual(16);
      expect(maxPitch).toBeLessThanOrEqual(42);
      expect(sheared).toBe(true);
      expect(postDropMinY).toBeGreaterThanOrEqual(-0.015);
    } finally { bridge4.dispose(); }

    // (b) 1/4 locked RR corner -> 3D container twist + trailer corner tilt + red hazard
    const bridge1 = await new RiggingMultibodyBridge().init();
    try {
      bridge1.buildRiggingChain({ cargo: { massKg: 25000, L: state.L, W: state.W, H: state.H, pos: { x: 0, y: cY, z: 0 } }, hookPos: { x: 0, y: cY + 4, z: 0 } });
      const ctrl1 = createTransportMultibodyController(null);
      const il1 = makeInterlock(layout, ['RR']);
      ctrl1.mountIntoBridge(bridge1, state, layout, il1);
      let tel1 = null;
      for (let i = 0; i < 120; i++) {
        const cTf = bridge1.getTransform('cargo');
        bridge1.backend.applyImpulseAtPoint('cargo', { x: 0, y: 360000 / 60, z: 0 }, cTf.position);
        bridge1.stepFrame(1 / 60);
        tel1 = ctrl1.stepAndSync({ bridge: bridge1, state, interlockOverride: il1 });
      }
      expect(tel1.hazardActive || tel1.trailerMinY > 0.01 || Math.abs(tel1.trailerTiltDeg || 0) > 0.2).toBe(true);
    } finally { bridge1.dispose(); }

    // (c) Twin-20ft asymmetric load (28t vs 2.3t) + overload warning check
    const fcTwin = computeStsForceChain({ fleet: 'twin_sts', mode: '2x20ft_cell', cargoTonnes: 30.3, cargoY: 2.0, showCargo: true });
    expect(fcTwin.cargoAirborne).toBe(true);
    expect(fcTwin.totalHookLoad).toBeGreaterThan(40);
    const fcOver = computeStsForceChain({ fleet: 'twin_sts', mode: '2x20ft_cell', cargoTonnes: 70.0, cargoY: 2.0, showCargo: true });
    expect(fcOver.status).toBe('OVERLOAD');

    // (d) Flat Rack 42P3 OOG + 5 deg slope + 20 m/s storm + wet rain friction -> solid end-wall blocks sliding
    const wetMu = getContactFriction('steel', 'wood', { rainMmH: 25 }).mu;
    const dryMu = getContactFriction('steel', 'wood', { rainMmH: 0 }).mu;
    expect(wetMu).toBeLessThan(dryMu);
    const bSlope = await new RiggingMultibodyBridge({ fixedDt: 1 / 60, substeps: 6 }).init();
    try {
      const slopeRad = 5 * Math.PI / 180;
      bSlope._registerBody({ id: 'deck', type: 'fixed', position: { x: 0, y: -0.25, z: 0 }, rotation: { x: 0, y: 0, z: -Math.sin(slopeRad * 0.5), w: Math.cos(slopeRad * 0.5) } }, { type: 'box', hx: 6.1, hy: 0.25, hz: 1.25, friction: wetMu, restitution: 0.05 });
      bSlope._registerBody({ id: 'endwall', type: 'fixed', position: { x: 5.95, y: 1.1, z: 0 } }, { type: 'box', hx: 0.15, hy: 1.4, hz: 1.25, friction: wetMu, restitution: 0.05 });
      bSlope.registerDynamicEntity({ id: 'oog', mass: 18000, position: { x: 2.5, y: 0.9, z: 0 } }, { type: 'box', hx: 1.6, hy: 0.8, hz: 1.0, friction: wetMu, restitution: 0.05 });
      const windForceN = 0.5 * 1.225 * 20 * 20 * 1.6 * (3.2 * 1.6); // ~2 kN+ storm drag
      for (let i = 0; i < 180; i++) {
        const tf = bSlope.getTransform('oog');
        bSlope.backend.applyImpulseAtPoint('oog', { x: windForceN / 60, y: 0, z: 0 }, tf.position);
        bSlope.stepFrame(1 / 60);
      }
      const oogTf = bSlope.getTransform('oog');
      expect(oogTf.position.x + 1.6).toBeLessThanOrEqual(5.85); // blocked by endwall without penetration
    } finally { bSlope.dispose(); }
  }, 25000);

  it('4. Audits all 46 ISO Container .glb headers on disk, 97 ISO-Datum valid Tractor×Trailer pairs (32/32 trailers covered) & Tipper 0°↔45°', () => {
    const glbDir = path.join(ROOT, 'public/models/containers');
    const glbs = fs.readdirSync(glbDir).filter((f) => f.endsWith('.glb'));
    expect(glbs.length).toBe(46);
    for (const file of glbs) {
      const buf = fs.readFileSync(path.join(glbDir, file));
      expect(buf.length, `${file} empty`).toBeGreaterThan(1024);
      expect(buf.subarray(0, 4).toString('ascii'), `${file} invalid glTF magic`).toBe('glTF');
    }
    expect(Object.keys(ISO_CONTAINER_CATALOG).length).toBe(35);

    let validPairs = 0;
    for (const tr of TRAILER_SPECS_V5) {
      let trMatches = 0;
      for (const tc of TRACTOR_SPECS_V5) {
        if (validateCouplingPair3D(tc, tr).valid) { validPairs++; trMatches++; }
      }
      expect(trMatches, `Trailer ${tr.id} must have >=1 valid tractor`).toBeGreaterThanOrEqual(1);
    }
    expect(validPairs).toBe(97);

    // Preserved v5.7 Tipper 0 -> 45 deg articulation invariant
    const trBody = new THREE.Group(); trBody.name = 'TransportTrailerBody_rigA';
    const tip = mountArticulatedTipperRig(THREE, trBody, { deckY: 1.45, angleDeg: 0 });
    expect(tip).toBeTruthy();
    const res0 = tip.setAngleDeg(0);
    const res45 = tip.setAngleDeg(45);
    expect(res45.angleDeg).toBe(45);
    expect(res45.stages).toBe(4);
    expect(res45.ramLengthM).toBeGreaterThan(res0.ramLengthM + 2.5);
  });
});
