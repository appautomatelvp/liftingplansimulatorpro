// @purpose: Kiểm định định lượng Chặng 2/3 v9.6: SlingStaticDrawCache 0 đóng băng khi Demo chạy, chống lật bản lề ma ní 180f khi T=0 tức thời & chuỗi Cáp-Ma ní-Tai cẩu khít <=2.0mm qua 240 frame Demo
import * as THREE from 'three';
import { describe, it, expect, beforeEach } from 'vitest';
import { canReuseSettledSlingDraw, recordStaticSlingDraw } from '../src/rigging/SlingStaticDrawCache.js';
import { resetMechanicalBearingStates, stepDampedShackleBearing1Dof } from '../src/rigging/MechanicalBearingAndJitterGuard.js';
import {
  computeSustainedSlingTensionN,
  syncRiggingChainCoherence,
  measureRiggingChainCoherence
} from '../src/rigging/DemoRiggingCoherenceSync.js';

function buildChainRigFixture(look = 'wire') {
  const state = {
    beamType: 'spreader', slingType: look, hwType: 'bow_shackle', demoActive: true, weight: 24,
    gear: { beam: { lengthM: 5.6, massT: 1.4 }, shackles: Array.from({ length: 4 }, () => ({ jawMm: 44 })) },
    lugs: [
      new THREE.Vector3(2.8, 1.3, 1.1), new THREE.Vector3(-2.8, 1.3, 1.1),
      new THREE.Vector3(-2.8, 1.3, -1.1), new THREE.Vector3(2.8, 1.3, -1.1)
    ],
    lugNormals: Array.from({ length: 4 }, () => new THREE.Vector3(0, 1, 0))
  };
  const cargoRootGroup = new THREE.Group();
  const spreaderRootGroup = new THREE.Group();
  const hookAssemblyGroup = new THREE.Group();
  const beam = { id: 'main', x: new THREE.Vector3(0, 4.9, 0), q: new THREE.Quaternion(), group: spreaderRootGroup, isRestingOnCargo: false };
  const phy = {
    cargoPos: new THREE.Vector3(0, 1.3, 0), cargoQuat: new THREE.Quaternion(),
    hookPos: new THREE.Vector3(0, 8.2, 0), hookVel: new THREE.Vector3(), cargoVel: new THREE.Vector3(),
    groundClearance: 0.0, autoHoistActive: true, beams: [beam], cables: []
  };
  const attachWorld = (end) => {
    if (end.kind === 'hook') return new THREE.Vector3(phy.hookPos.x, phy.hookPos.y - 0.56, phy.hookPos.z);
    if (end.kind === 'cargo') {
      const i = end.index || 0, n = state.lugNormals[i].clone().normalize().applyQuaternion(phy.cargoQuat);
      return state.lugs[i].clone().applyQuaternion(phy.cargoQuat).add(phy.cargoPos).addScaledVector(n, 0.12);
    }
    return end.local.clone().applyQuaternion(end.body.q).add(end.body.x);
  };
  const padEyeMeshes = state.lugs.map((lug) => {
    const pe = new THREE.Group();
    pe.position.copy(lug); pe.userData = { pinCenterLocalY: 0.12 };
    cargoRootGroup.add(pe);
    return pe;
  });
  const hwMeshes = state.lugs.map((lug) => {
    const hw = new THREE.Group();
    hw.position.set(lug.x, lug.y + 0.12, lug.z);
    cargoRootGroup.add(hw);
    return hw;
  });
  const jointLinks = [];
  for (let i = 0; i < 2; i++) {
    const loc = new THREE.Vector3(i === 0 ? -2.5 : 2.5, 0.22, 0);
    phy.cables.push({ role: 'upper', index: i, a: { kind: 'hook', index: i }, b: { kind: 'body', body: beam, local: loc, index: i }, L0: 2.95, tensionT: 13.0, swlT: 25 });
    const j = new THREE.Group(); j.userData = { jointLink: { role: 'upper', index: i } }; j.position.copy(loc);
    spreaderRootGroup.add(j); jointLinks.push(j);
  }
  state.lugs.forEach((_, i) => {
    const sx = (i === 0 || i === 3) ? 1 : -1, sz = (i === 0 || i === 1) ? 1 : -1;
    const loc = new THREE.Vector3(sx * 2.75, -0.22, sz * 0.16);
    phy.cables.push({ role: 'leg', index: i, a: { kind: 'body', body: beam, local: loc, index: i }, b: { kind: 'cargo', index: i }, L0: 2.15, tensionT: 6.2, swlT: 16 });
    const j = new THREE.Group(); j.userData = { jointLink: { role: 'leg', index: i } }; j.position.copy(loc);
    spreaderRootGroup.add(j); jointLinks.push(j);
  });
  const diaMm = look === 'chain' ? 16 : (look === 'web' ? 50 : 20);
  const segGeo = new THREE.CylinderGeometry(0.018, 0.018, 1, 6);
  const segMat = new THREE.MeshStandardMaterial();
  const sling3DPool = phy.cables.map((c) => {
    const grp = new THREE.Group();
    const pA = attachWorld(c.a), pB = attachWorld(c.b);
    const pts = Array.from({ length: 8 }, (_, k) => new THREE.Vector3().lerpVectors(pA, pB, k / 7));
    const segs = Array.from({ length: 7 }, () => { const m = new THREE.Mesh(segGeo, segMat); grp.add(m); return m; });
    const sl = {
      group: grp, drawMeta: { role: c.role, index: c.index, broken: false, slingType: look, diaMm, parts: 1, partIndex: 0 },
      _lastLook: look, pathPoints: pts, segments: segs,
      pinA: pA.clone(), pinB: pB.clone(), bowAxisA: new THREE.Vector3(0, -1, 0), bowAxisB: new THREE.Vector3(0, 1, 0),
      parentNormalA: new THREE.Vector3(0, 0, 1), parentNormalB: new THREE.Vector3(0, 0, 1)
    };
    if (look === 'chain') {
      sl.chainTopA = new THREE.Group(); sl.chainBotB = new THREE.Group();
      sl.linkInstances = new THREE.InstancedMesh(segGeo, segMat, 32); sl.linkInstances.count = 20;
      grp.add(sl.chainTopA, sl.chainBotB, sl.linkInstances);
    } else if (look === 'web') {
      sl.webEyeA = new THREE.Group(); sl.webEyeB = new THREE.Group();
      grp.add(sl.webEyeA, sl.webEyeB);
    } else {
      sl.endEyeA = new THREE.Group(); sl.endEyeB = new THREE.Group();
      grp.add(sl.endEyeA, sl.endEyeB);
    }
    return sl;
  });
  return { state, phy, cargoRootGroup, spreaderRootGroup, hookAssemblyGroup, padEyeMeshes, hwMeshes, jointLinks, sling3DPool, attachWorld };
}

describe('SafeLift3D v9.6 Stage 2/3 — Demo Rigging Chain Coherence & Zero Jitter', () => {
  beforeEach(() => {
    resetMechanicalBearingStates();
  });

  it('1. SlingStaticDrawCache NEVER freezes moving slings during Demo (0.5mm gate vs old 140-180mm lag)', () => {
    const slingObj = { ropeSim: {}, _settledFrames: 12, _unifiedStableFrames: 12 };
    const pA = new THREE.Vector3(0, 8.0, 0), pB = new THREE.Vector3(2.8, 3.0, 1.1);
    const state = { demoActive: true, cargoType: 'iso40', beamType: 'spreader', L: 12.192, W: 2.438, H: 2.591 };
    const phy = { autoHoistActive: false, hoistSpeed: 0, cargoVel: new THREE.Vector3(0, 0, 0), hookVel: new THREE.Vector3(0, 0, 0) };
    const params = { slingObj, meta: { role: 'leg', index: 0 }, cable: { tensionT: 6.2 }, pointA: pA, end: pB, renderLen: 5.2, look: 'wire', diaMm: 20, physicallyTaut: true, beamResting: false, isOverloaded: false, state, phy, actualTension: 6.2 };

    recordStaticSlingDraw(params);
    expect(canReuseSettledSlingDraw(params)).toBe(true);

    // Move endpoint by 1.5 mm while Demo is stationary -> invalidates immediately
    params.pointA = new THREE.Vector3(0, 8.0015, 0);
    expect(canReuseSettledSlingDraw(params)).toBe(false);

    // While hoisting/moving -> NEVER reuse across any frame
    phy.autoHoistActive = true;
    phy.hookVel.set(0, 0.35, 0);
    recordStaticSlingDraw(params);
    expect(canReuseSettledSlingDraw(params)).toBe(false);
  });

  it('2. Sustained tension + slackHold>=4 prevent shackle hinge flips during 180 Demo airborne frames even if solver tension drops to 0', () => {
    const state = { demoActive: true, weight: 24, gear: { beam: { massT: 1.5 } } };
    const legCables = Array.from({ length: 4 }, (_, i) => ({ role: 'leg', index: i, broken: false, L0: 2.2, tensionT: 6.0 }));
    const phy = { groundClearance: 1.8, autoHoistActive: true, cables: legCables };
    let prevAngle = null, maxDeltaDeg = 0, everDrooped = false;

    for (let f = 0; f < 180; f++) {
      // Simulate periodic XPBD solver tension chatter (drops to 0 every 5th frame)
      legCables[0].tensionT = (f % 5 === 2) ? 0 : 6.0 + Math.sin(f * 0.25) * 1.4;
      const chordM = 2.19 + Math.sin(f * 0.15) * 0.008;
      const tenN = computeSustainedSlingTensionN({ cable: legCables[0], state, phy, chordM, restLengthM: 2.2 });
      const res = stepDampedShackleBearing1Dof({
        shackleKey: 'demo_no_flip_shackle', tensionN: tenN, chordM, restLengthM: 2.2,
        clearanceM: phy.groundClearance, targetAngleRad: 0.24 + Math.sin(f * 0.08) * 0.05,
        droopAngleRad: 1.326, isSuspendedLoad: true, dt: 1 / 60
      });
      if (res.tautAlpha < 0.85 || !res.engaged) everDrooped = true;
      if (prevAngle !== null) maxDeltaDeg = Math.max(maxDeltaDeg, (Math.abs(res.angleRad - prevAngle) * 180) / Math.PI);
      prevAngle = res.angleRad;
    }
    expect(everDrooped).toBe(false);
    expect(maxDeltaDeg).toBeLessThanOrEqual(2.5);

    // Touchdown with genuine slack >= 4 frames smoothly disengages shackle
    phy.groundClearance = 0; phy.autoHoistActive = false; legCables[0].tensionT = 0;
    let lastTouch = null;
    for (let f = 0; f < 10; f++) {
      lastTouch = stepDampedShackleBearing1Dof({
        shackleKey: 'demo_no_flip_shackle', tensionN: 0, chordM: 2.05, restLengthM: 2.2,
        clearanceM: 0, targetAngleRad: 0.24, droopAngleRad: 1.326, isSuspendedLoad: false, dt: 1 / 60
      });
    }
    expect(lastTouch.engaged).toBe(false);
  });

  it('3. Full 3D Chain Coherence across 240 Demo frames (wire, chain, web): Padeye->Shackle->Eye->Rope <= 2.0mm & 0 hinge flip every frame', () => {
    for (const look of ['wire', 'chain', 'web']) {
      resetMechanicalBearingStates();
      const fx = buildChainRigFixture(look);
      const { state, phy, cargoRootGroup, spreaderRootGroup, hookAssemblyGroup, padEyeMeshes, hwMeshes, jointLinks, sling3DPool, attachWorld } = fx;
      const prevQuats = new Map();
      let worstPadeyeMm = 0, worstBeamMm = 0, worstCrownMm = 0, worstEyeRopeMm = 0, maxHingeStepDeg = 0;

      for (let f = 0; f < 240; f++) {
        const u = f / 239;
        const liftY = u < 0.15 ? 0 : Math.sin(Math.min(1, (u - 0.15) / 0.85) * Math.PI) * 3.4;
        const latZ = Math.max(0, (u - 0.25) / 0.75) * 4.8;
        const tiltX = u > 0.45 ? Math.sin((u - 0.45) * 8) * 0.08 : 0;
        const swayZ = u > 0.25 ? Math.sin((u - 0.25) * 11) * 0.06 : 0;

        phy.cargoPos.set(Math.sin(u * 5) * 0.18, 1.3 + liftY, latZ);
        phy.cargoQuat.setFromEuler(new THREE.Euler(tiltX, u * 0.35, swayZ, 'YXZ'));
        phy.groundClearance = liftY;
        phy.beams[0].x.set(phy.cargoPos.x * 1.03, phy.cargoPos.y + 3.6 + 0.02 * Math.sin(f * 0.3), phy.cargoPos.z + swayZ * 0.4);
        phy.beams[0].q.setFromEuler(new THREE.Euler(tiltX * 0.7, u * 0.35, swayZ * 0.7, 'YXZ'));
        phy.hookPos.set(phy.beams[0].x.x, phy.beams[0].x.y + 3.3, phy.beams[0].x.z);

        // Sync host transforms & inject deliberate 1-frame stale endpoints into slings (simulating pre-sync draw lag)
        hookAssemblyGroup.position.copy(phy.hookPos);
        cargoRootGroup.position.copy(phy.cargoPos); cargoRootGroup.quaternion.copy(phy.cargoQuat);
        spreaderRootGroup.position.copy(phy.beams[0].x); spreaderRootGroup.quaternion.copy(phy.beams[0].q);
        for (const sl of sling3DPool) {
          const c = phy.cables.find((k) => k.role === sl.drawMeta.role && k.index === sl.drawMeta.index);
          c.tensionT = liftY > 0.02 ? (f % 7 === 0 ? 0 : 6.2) : 0.9;
          for (const p of sl.pathPoints) { p.x += 0.035; p.y -= 0.04; }
        }

        syncRiggingChainCoherence({ THREE, state, phy, cargoRootGroup, spreaderRootGroup, hookAssemblyGroup, padEyeMeshes, hwMeshes, jointLinks, sling3DPool, attachWorld });
        const m = measureRiggingChainCoherence({ THREE, state, phy, cargoRootGroup, spreaderRootGroup, hookAssemblyGroup, padEyeMeshes, hwMeshes, jointLinks, sling3DPool, attachWorld });
        worstPadeyeMm = Math.max(worstPadeyeMm, m.maxPadeyeToPinMm);
        worstBeamMm = Math.max(worstBeamMm, m.maxBeamLugToPinMm);
        worstCrownMm = Math.max(worstCrownMm, m.maxCrownToEyeMm);
        worstEyeRopeMm = Math.max(worstEyeRopeMm, m.maxEyeToRopeMm);

        [...hwMeshes, ...jointLinks].forEach((node, idx) => {
          const q = node.quaternion.clone();
          const prev = prevQuats.get(idx);
          if (prev && f > 2) {
            const angDeg = (prev.angleTo(q) * 180) / Math.PI;
            maxHingeStepDeg = Math.max(maxHingeStepDeg, angDeg);
          }
          prevQuats.set(idx, q);
        });
      }

      expect(worstPadeyeMm, `${look} padeye-pin gap`).toBeLessThanOrEqual(2.0);
      expect(worstBeamMm, `${look} beam-lug-pin gap`).toBeLessThanOrEqual(2.0);
      expect(worstCrownMm, `${look} crown-eye gap`).toBeLessThanOrEqual(2.0);
      expect(worstEyeRopeMm, `${look} eye-rope gap`).toBeLessThanOrEqual(2.0);
      expect(maxHingeStepDeg, `${look} max per-frame shackle rotation`).toBeLessThanOrEqual(4.0);
    }
  });
});
