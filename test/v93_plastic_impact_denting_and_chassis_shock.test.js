// @purpose: Kiểm chứng Chặng 3 & 4 v9.3 — Nảy đàn-dẻo Thornton (e <= 0.04 @ 30.48t vs >= 0.14 @ 12kg), móp hướng 3D & nghiền đà gỗ + phục hồi < 0.0001m khi Reset, nhún 2.25t vs 30.48t + kịch bump-stop + cắt Kingpin 125 kN
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { computeElastoplasticRestitution } from '../src/core/PlasticImpactRestitutionModel.js';
import { applyDirectionalPlasticImpact, healDirectionalImpactAndDunnage } from '../src/graphics/DirectionalImpactDentHelper.js';
import { createTrailerSuspensionState, setTrailerSuspensionLoad, stepTrailerSuspension } from '../src/core/TrailerSuspensionPhysics.js';
import { buildTrailerSuspensionVisualRig } from '../src/graphics/TrailerSuspensionVisualRig.js';
import { buildCoupledTractorSuspensionRig } from '../src/graphics/SuspensionBellowsAndLeafRig.js';
import { evaluateHeavyDropOnTrailerChassis, computeDeckDropKingpinShockN } from '../src/rigging/HeavyDropChassisShockSolver.js';

describe('v9.3 Stage 3 & 4 — Elastoplastic Impact, Directional Denting, Dunnage Crush & Chassis Shock', () => {
  it('1. Thornton elastoplastic restitution eliminates toy bounce on 30.48t cargo while retaining bounce on light 12kg hardware', () => {
    const heavyConcrete = computeElastoplasticRestitution({
      massAKg: 30480, normalSpeedMps: 6.0, materialA: 'sheet_steel', materialB: 'concrete_quay'
    });
    expect(heavyConcrete.yielded).toBe(true);
    expect(heavyConcrete.restitution).toBeLessThanOrEqual(0.04);
    expect(heavyConcrete.plasticAbsorptionPct).toBeGreaterThanOrEqual(99.8);
    expect(heavyConcrete.dentRadiusM).toBeGreaterThan(0.25);

    const heavyWood = computeElastoplasticRestitution({
      massAKg: 30480, normalSpeedMps: 5.5, materialA: 'sheet_steel', materialB: 'timber_dunnage'
    });
    expect(heavyWood.restitution).toBeLessThanOrEqual(0.04);
    expect(heavyWood.dentDepthBM).toBeGreaterThan(heavyWood.dentDepthAM);

    const lightShackle = computeElastoplasticRestitution({
      massAKg: 12, normalSpeedMps: 1.4, materialA: 'forged_steel', materialB: 'ship_tanktop'
    });
    expect(lightShackle.restitution).toBeGreaterThanOrEqual(0.14);
  });

  it('2. Applies directional 3D mesh dent along impulse normal, paint scrape, timber dunnage crush, and restores < 0.0001m on Reset', () => {
    const scene = new THREE.Scene();
    const cargoRoot = new THREE.Group();
    const boxGeo = new THREE.BoxGeometry(6.0, 2.5, 2.4, 16, 8, 8);
    const mat = new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.45, metalness: 0.3 });
    const containerMesh = new THREE.Mesh(boxGeo, mat);
    containerMesh.position.set(0, 1.35, 0);
    cargoRoot.add(containerMesh);

    const dunnageGroup = new THREE.Group();
    dunnageGroup.name = 'Timber_Dunnage';
    const assembly = new THREE.Group();
    assembly.name = 'DunnageSiteAssembly';
    const beamGrp = new THREE.Group();
    const beamMesh = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.20, 2.6), new THREE.MeshStandardMaterial({ color: 0x92400e }));
    beamMesh.position.set(0, 0.10, 0);
    beamGrp.add(beamMesh);
    beamGrp.position.set(1.8, 0, 0);
    assembly.add(beamGrp);
    dunnageGroup.add(assembly);
    scene.add(cargoRoot, dunnageGroup);

    const origCoords = new Float32Array(containerMesh.geometry.attributes.position.array);
    const origColor = mat.color.getHex();
    const origBeamScaleY = beamGrp.scale.y;

    const res = applyDirectionalPlasticImpact({
      scene, targetRoot: cargoRoot,
      contactWorldPt: { x: 1.8, y: 0.15, z: 0 },
      impulseNormal: { x: 0, y: 1, z: 0 },
      tangentialVel: { x: 2.2, y: 0, z: 0 },
      massAKg: 30480, normalSpeedMps: 6.2,
      materialA: 'sheet_steel', materialB: 'timber_dunnage', dunnageGroup
    });
    expect(res.triggered).toBe(true);
    expect(res.movedVertices).toBeGreaterThan(5);
    expect(res.crushedDunnageCount).toBeGreaterThanOrEqual(1);
    expect(beamGrp.scale.y).toBeLessThan(origBeamScaleY * 0.85);
    expect(mat.color.getHex()).not.toBe(origColor);

    healDirectionalImpactAndDunnage({ scene, cargoRootGroup: cargoRoot, dunnageGroup });
    const afterCoords = containerMesh.geometry.attributes.position.array;
    let maxErrM = 0;
    for (let i = 0; i < origCoords.length; i++) {
      maxErrM = Math.max(maxErrM, Math.abs(afterCoords[i] - origCoords[i]));
    }
    expect(maxErrM).toBeLessThan(0.0001);
    expect(beamGrp.scale.y).toBeCloseTo(origBeamScaleY, 5);
    expect(mat.color.getHex()).toBe(origColor);
  });

  it('3. Contrasts 2.25t (6-10mm) vs 30.48t (45-70mm + tractor 15-30mm + 0.0mm twistlock drift), bump-stop & 125kN kingpin shear on 28t drop', () => {
    const emptySusp = createTrailerSuspensionState({ initialLoadT: 0, datum: 'unloaded' });
    setTrailerSuspensionLoad(emptySusp, 2.25);
    for (let i = 0; i < 180; i++) stepTrailerSuspension(emptySusp, 1 / 60);
    expect(emptySusp.offsetY).toBeLessThanOrEqual(-0.006);
    expect(emptySusp.offsetY).toBeGreaterThanOrEqual(-0.010);

    const trailerObj = new THREE.Group();
    const wMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.525, 0.525, 0.3, 8), new THREE.MeshStandardMaterial({ name: 'tire' }));
    wMesh.name = 'Wheel_R1'; wMesh.position.set(-1.1, 0.525, -3.0);
    const fMesh = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.25, 12.2, 8, 2, 12), new THREE.MeshStandardMaterial({ name: 'chassis_steel' }));
    fMesh.name = 'Main_Chassis_Deck'; fMesh.position.set(0, 1.35, 0);
    const twNode = new THREE.Group(); twNode.name = 'TwistlockMarkers_A'; twNode.position.set(1.1, 1.47, 5.9);
    trailerObj.add(wMesh, fMesh, twNode);

    const tractorObj = new THREE.Group();
    const twF = new THREE.Mesh(new THREE.CylinderGeometry(0.525, 0.525, 0.3, 8), new THREE.MeshStandardMaterial({ name: 'tire' }));
    twF.name = 'Front_Wheel'; twF.position.set(-1.0, 0.525, 2.2);
    const twR = new THREE.Mesh(new THREE.CylinderGeometry(0.525, 0.525, 0.3, 8), new THREE.MeshStandardMaterial({ name: 'tire' }));
    twR.name = 'Rear_Wheel'; twR.position.set(-1.0, 0.525, -1.5);
    const cab = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.8, 4.5), new THREE.MeshStandardMaterial({ name: 'cab' }));
    cab.name = 'Cab_Shell'; cab.position.set(0, 1.8, 0.5);
    tractorObj.add(twF, twR, cab);

    const suspRig = buildTrailerSuspensionVisualRig(THREE, trailerObj, { initialLoadT: 0, datum: 'unloaded', deckY: 1.45 });
    suspRig.bindTwistlockNodes([twNode]);
    const tractorRig = buildCoupledTractorSuspensionRig(THREE, tractorObj, { uniformScale: 1.0 });
    suspRig.bindCoupledTractorRig(tractorRig);

    const twBeforeY = twNode.position.y;
    suspRig.setLoadT(30.48);
    for (let i = 0; i < 180; i++) suspRig.step(1 / 60);
    expect(suspRig.state.offsetY).toBeLessThanOrEqual(-0.045);
    expect(suspRig.state.offsetY).toBeGreaterThanOrEqual(-0.070);
    expect(tractorRig.getRearSquatWorldM()).toBeLessThanOrEqual(-0.015);
    expect(tractorRig.getRearSquatWorldM()).toBeGreaterThanOrEqual(-0.030);
    expect(suspRig.wheelsAxlesGroup.position.y).toBe(0);
    expect(Math.abs(twNode.position.y - twBeforeY)).toBeLessThanOrEqual(1e-6);

    // 28t free-fall drop onto trailer deck (closingVy = 7.4 m/s, eccentric 1.2m) -> bump-stop hit + deck dent + >= 125 kN Kingpin shear
    const shockN = computeDeckDropKingpinShockN({ cargoMassKg: 28000, closingVyMps: 7.4, leverXM: 1.2 });
    expect(shockN).toBeGreaterThan(125000);
    let removedJoint = null;
    const mockBridge = {
      backend: {
        getTransform: () => ({ position: { x: 0, y: 1.0, z: 0 }, quaternion: { x: 0, y: 0, z: 0, w: 1 } }),
        applyImpulseAtPoint: () => {},
        removeImpulseJoint: (id) => { removedJoint = id; }
      }
    };
    const mockEntry = {
      trailerId: 'tr_A', tractorId: 'tc_A', kingpinJointId: 'kp_A', kingpinSheared: false, kingpinStressPct: 0,
      trProf: { massKg: 8200, deckTopY: 1.45, kingpinLocal: { x: 0, y: 0, z: 5.2 }, bodyOrigin: { x: 0, y: 1.0, z: 0 } },
      tcProf: { massKg: 8500 }
    };
    const dropRes = evaluateHeavyDropOnTrailerChassis({
      bridge: mockBridge, entry: mockEntry, suspRig, trNode: trailerObj, tcNode: tractorObj,
      closingVyMps: 7.4, cargoMassKg: 28000, cargoPos: { x: 1.2, y: 1.45, z: 0 }, kingpinBreakable: true
    });
    expect(dropRes.triggered).toBe(true);
    expect(dropRes.deckDented).toBe(true);
    expect(dropRes.kingpinShearedNow).toBe(true);
    expect(removedJoint).toBe('kp_A');
    expect(suspRig.wheelsAxlesGroup.position.y).toBe(0);
  });
});
