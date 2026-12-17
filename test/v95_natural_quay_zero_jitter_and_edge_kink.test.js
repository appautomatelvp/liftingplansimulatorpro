// @purpose: Kiểm định định lượng SafeLift3D v9.5 (Bãi bê tông tự nhiên, 0 tấm nền chữ nhật dưới hàng, vạch chữ L sơn +1.5mm, props R>=25m <=4 draw calls, Zero-Jitter 180 frames, cáp cấn gãy khúc OOG & móp mép 0.0mm xuyên)
import * as THREE from 'three';
import { describe, it, expect, beforeEach } from 'vitest';
import { createPortQuayPbrMaterial, syncPortQuayGeologyStyle } from '../src/graphics/PortQuayPbrGroundBuilder.js';
import { rebuildDunnageVisual3D } from '../src/graphics/JobsiteSiteVisuals.js';
import { updateContainerHomePadMarks } from '../src/sim/scene/CompassAndHomePadMarks.js';
import { createPortJobsitePerimeterProps } from '../src/graphics/PortJobsitePerimeterProps.js';
import {
  resetMechanicalBearingStates,
  stepDampedShackleBearing1Dof,
  computeBishopParallelTransportFrames,
  stabilizeSlingPolylineMicroJitter
} from '../src/rigging/MechanicalBearingAndJitterGuard.js';
import {
  collectActiveSolidObstaclesSI,
  solveConvexEdgeCableDeflection,
  resamplePolylinePreservingKinksSI
} from '../src/core/ConvexEdgeCableDeflectionSolver.js';
import { computeCableEdgeBearingStress, syncCableBearingCrush, resetBearingCrushAndStiction } from '../src/rigging/CableAndGearBearingCrushSync.js';
import { enforceBeamZeroCargoPenetration, enforceHookZeroCargoAndBeamPenetration } from '../src/rigging/GearOnCargoSolidRestSolver.js';

function segmentInsideObb(a, b, obb, margin = -0.0005) {
  const qInv = new THREE.Quaternion(-obb.quat.x, -obb.quat.y, -obb.quat.z, obb.quat.w);
  const c = new THREE.Vector3(obb.center.x, obb.center.y, obb.center.z);
  const la = new THREE.Vector3(a.x, a.y, a.z).sub(c).applyQuaternion(qInv);
  const lb = new THREE.Vector3(b.x, b.y, b.z).sub(c).applyQuaternion(qInv);
  for (let s = 1; s < 16; s++) {
    const p = la.clone().lerp(lb, s / 16);
    if (Math.abs(p.x) < obb.halfExtents.x + margin && Math.abs(p.y) < obb.halfExtents.y + margin && Math.abs(p.z) < obb.halfExtents.z + margin) {
      return true;
    }
  }
  return false;
}

describe('SafeLift3D v9.5 — Natural Quay, Zero-Jitter Bearing & Convex-Edge Kink/Crush + 0.0mm Gear Depenetration', () => {
  beforeEach(() => {
    resetMechanicalBearingStates();
    resetBearingCrushAndStiction();
  });

  it('1. 42P3 + Tall/Wide Wooden Crate OOG + Modular_Spreader: crisp edge kink >2deg, 0.0mm penetration, unpadded edge crush, & 0.0mm lowered spreader rest', () => {
    const state = {
      cargoType: 'flatrack', L: 12.192, W: 2.438, H: 2.591,
      oogHasCargo: true, oogCargoL: 9.2, oogCargoW: 3.12, oogCargoH: 3.25,
      oogMaterialClass: 'wood_crate', beamType: 'modular_truss', beamLength: 10.2,
      measuredDeckTopY: 0.620, hasCornerProtector: false
    };
    const phy = {
      cargoPos: new THREE.Vector3(0, 1.2955, 0),
      cargoQuat: new THREE.Quaternion(),
      hookPos: new THREE.Vector3(0, 8.8, 0),
      hookVel: new THREE.Vector3(0, 0, 0),
      beams: [{ id: 'main', x: new THREE.Vector3(0, 5.4, 0), q: new THREE.Quaternion(), v: new THREE.Vector3(), len: 10.2, radius: 0.20, axis: 'x' }]
    };

    const obs = collectActiveSolidObstaclesSI({ state, phy });
    const oogObb = obs.find((o) => o.id === 'cargo_oog');
    expect(oogObb).toBeTruthy();
    expect(oogObb.halfExtents.z).toBeGreaterThan(state.W * 0.5 + 0.30);

    // Lower sling from narrower Modular Spreader end (+5.0, +5.2, +0.92) down to FlatRack bottom padeye (+5.8, +0.62, +1.18) across wider OOG crate
    const anchorTop = { x: 4.1, y: 5.2, z: 0.85 };
    const anchorBot = { x: 4.5, y: 0.65, z: 1.18 };
    const prevStic = new Map();
    const res = solveConvexEdgeCableDeflection({
      anchorA: anchorTop, anchorB: anchorBot, obstacles: obs, cableRadiusM: 0.012, clearanceM: 0.002, prevStictionState: prevStic
    });
    expect(res.deflected).toBe(true);
    expect(res.kinks.length).toBeGreaterThanOrEqual(1);
    expect(res.kinks[0].bendAngleDeg).toBeGreaterThan(2.0);
    expect(res.kinks[0].obstacleId).toBe('cargo_oog');

    const resampled = resamplePolylinePreservingKinksSI(res.points, res.kinkIndices, 16);
    for (let i = 0; i < resampled.length - 1; i++) {
      expect(segmentInsideObb(resampled[i], resampled[i + 1], oogObb, -0.001)).toBe(false);
    }

    // Stiction holds kink coordinate stationary under tiny lateral perturbation
    const perturbed = solveConvexEdgeCableDeflection({
      anchorA: { x: anchorTop.x + 0.04, y: anchorTop.y, z: anchorTop.z },
      anchorB: anchorBot, obstacles: obs, cableRadiusM: 0.012, clearanceM: 0.002,
      prevStictionState: res.stictionState, frictionMuS: 0.32
    });
    expect(Math.abs(perturbed.kinks[0].worldPoint.x - res.kinks[0].worldPoint.x)).toBeLessThan(1e-5);

    // Unpadded heavy edge crush triggers localized mesh dent on OOG crate at P_kink; CornerProtector blocks dent
    const crateMesh = new THREE.Mesh(new THREE.BoxGeometry(state.oogCargoL, state.oogCargoH, state.oogCargoW), new THREE.MeshStandardMaterial());
    crateMesh.position.set(oogObb.center.x, oogObb.center.y, oogObb.center.z);
    const oogGroup = new THREE.Group();
    oogGroup.name = 'flatRackOogCargo';
    oogGroup.add(crateMesh);
    const activeCargoVisual = new THREE.Group();
    activeCargoVisual.add(oogGroup);

    const protectedStress = computeCableEdgeBearingStress({ kink: res.kinks[0], tensionN: 120000, cableDiaMm: 24, hasCornerProtector: true });
    expect(protectedStress.exceedsYield).toBe(false);
    const crush = syncCableBearingCrush({ kinks: res.kinks, tensionN: 140000, cableDiaMm: 24, state, activeCargoVisual });
    expect(crush.crushedCount).toBeGreaterThanOrEqual(1);
    expect(state._bearingCrushRev).toBeGreaterThanOrEqual(1);

    // Deep-lowered Modular_Spreader & HookBlock rest cleanly atop OOG crate roof with 0.0mm penetration
    const oogRoofY = oogObb.center.y + oogObb.halfExtents.y;
    const beam = phy.beams[0];
    beam.x.y = oogRoofY - 1.25; // deliberately push beam deep inside OOG crate
    const beamClamp = enforceBeamZeroCargoPenetration(beam, { state, phy, beamPadM: 0.18 });
    expect(beamClamp.clamped).toBe(true);
    expect(beamClamp.resting).toBe(true);
    expect(beam.x.y - 0.18).toBeGreaterThanOrEqual(oogRoofY - 1e-4);

    phy.hookPos.y = oogRoofY - 0.5;
    const hookClamp = enforceHookZeroCargoAndBeamPenetration({ phy, state, hookCenter: phy.hookPos });
    expect(hookClamp.clamped).toBe(true);
    expect(phy.hookPos.y).toBeGreaterThan(beam.x.y);
  });

  it('2. Zero-Jitter at CLEARANCE=0.00m & 0-8% SWL over 180 frames: shackle delta <0.02deg, cable vertex <0.05mm, zero Bishop 180deg flip', () => {
    let maxDeltaDeg = 0;
    let prevAngle = null;
    for (let f = 0; f < 180; f++) {
      const microOscN = 140 + Math.sin(f * 0.4) * 55; // oscillates inside [T_release=95N, T_engage=260N]
      const res = stepDampedShackleBearing1Dof({
        shackleKey: 'zero_jitter_test',
        tensionN: microOscN,
        chordM: 3.18,
        restLengthM: 3.20,
        clearanceM: 0.0,
        targetAngleRad: 0.12 + Math.sin(f * 0.5) * 0.006,
        droopAngleRad: 1.326,
        dt: 1 / 60
      });
      if (f >= 30 && prevAngle !== null) {
        maxDeltaDeg = Math.max(maxDeltaDeg, (Math.abs(res.angleRad - prevAngle) * 180) / Math.PI);
      }
      prevAngle = res.angleRad;
    }
    expect(maxDeltaDeg).toBeLessThan(0.02);

    // Cable vertex micro-jitter deadzone < 0.05 mm when stationary
    let maxVtxDeltaMm = 0;
    let prevPts = null;
    for (let f = 0; f < 180; f++) {
      const jitter = Math.sin(f * 0.9) * 0.00035; // 0.35 mm solver tremor
      const pts = [
        new THREE.Vector3(1.5, 4.0, 1.0),
        new THREE.Vector3(1.5 + jitter, 2.5 - jitter * 0.5, 1.0 + jitter * 0.4),
        new THREE.Vector3(1.5, 1.0, 1.0)
      ];
      stabilizeSlingPolylineMicroJitter(pts, { cacheKey: 'cable_jitter_test', cargoVel: { x: 0, y: 0, z: 0 } });
      if (f >= 5 && prevPts) {
        for (let i = 0; i < pts.length; i++) maxVtxDeltaMm = Math.max(maxVtxDeltaMm, pts[i].distanceTo(prevPts[i]) * 1000);
      }
      prevPts = pts.map((p) => p.clone());
    }
    expect(maxVtxDeltaMm).toBeLessThan(0.05);

    // Vertical cable near (0, -1, 0) crossing Z=0 must NEVER flip 180 deg with Bishop frames
    const vPtsA = [new THREE.Vector3(0, 5, 0.001), new THREE.Vector3(0, 3, 0.0005), new THREE.Vector3(0, 1, 0.001)];
    const vPtsB = [new THREE.Vector3(0, 5, -0.001), new THREE.Vector3(0, 3, -0.0005), new THREE.Vector3(0, 1, -0.001)];
    const fA = computeBishopParallelTransportFrames(THREE, vPtsA, new THREE.Vector3(0, 0, 1), 'vert_bishop');
    const fB = computeBishopParallelTransportFrames(THREE, vPtsB, new THREE.Vector3(0, 0, 1), 'vert_bishop');
    expect(fA[0].normal.dot(fB[0].normal)).toBeGreaterThan(0.99);
  });

  it('3. Natural matte quay concrete, zero under-cargo bluish pad, painted L-stencils +1.5mm & perimeter props R>=25m <=4 draw calls', () => {
    const quayMat = createPortQuayPbrMaterial(THREE, { maxAnisotropy: 16, rainMmH: 0 });
    expect(quayMat.roughness).toBeGreaterThanOrEqual(0.84);
    expect(quayMat.roughness).toBeLessThanOrEqual(0.95);
    expect(quayMat.metalness).toBe(0);
    expect(quayMat.userData.__naturalQuayMacroAttached).toBe(true);
    expect(syncPortQuayGeologyStyle(quayMat, { soilType: 'asphalt', groundId: 'flat' })).toBe('asphalt');
    expect(syncPortQuayGeologyStyle(quayMat, { soilType: 'concrete', groundId: 'flat' })).toBe('concrete');

    const dunnageGroup = new THREE.Group();
    rebuildDunnageVisual3D({ THREE, dunnageGroup, state: { L: 6.06, W: 2.44, groundId: 'flat', groundSlopeDeg: 0, dunnageQty: '2' }, MATS: {} });
    const meshes = [];
    dunnageGroup.traverse((o) => { if (o.isMesh) meshes.push(o); });
    const bigFlatPads = meshes.filter((m) => m.geometry?.parameters?.width >= 5.0 && m.geometry?.parameters?.height <= 0.10);
    expect(bigFlatPads.length).toBe(0);

    const scene = new THREE.Scene();
    const deps = { THREE, scene, phy: { cargoPos: new THREE.Vector3(0, 1.3, 0), groundClearance: 0 }, state: { cargoType: 'container', poseLock: true, L: 6.058, W: 2.438 } };
    updateContainerHomePadMarks(deps);
    expect(deps.containerHomePadGroup.userData.isPaintedStencil).toBe(true);
    expect(deps.containerHomePadGroup.userData.stencilElevationM).toBeCloseTo(0.0015, 4);
    expect(deps.containerHomePadGroup.children.length).toBe(8);
    expect(deps.containerHomePadGroup.children[0].position.y).toBeCloseTo(0.0015, 4);

    const props = createPortJobsitePerimeterProps(THREE);
    expect(props.drawCallCount).toBeLessThanOrEqual(4);
    const mat4 = new THREE.Matrix4(), pos = new THREE.Vector3();
    for (const inst of props.instancedMeshes) {
      for (let i = 0; i < inst.count; i++) {
        inst.getMatrixAt(i, mat4);
        pos.setFromMatrixPosition(mat4);
        expect(Math.hypot(pos.x, pos.z)).toBeGreaterThanOrEqual(25.0);
      }
    }
    expect(props.syncVisibility({ presetId: 'dark_studio' })).toBe(false);
    expect(props.syncVisibility({ presetId: 'industrial_daylight', is2dCad: true })).toBe(false);
    expect(props.syncVisibility({ presetId: 'industrial_daylight', is2dCad: false })).toBe(true);
    props.dispose();
  });
});
