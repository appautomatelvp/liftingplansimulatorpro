// @purpose: Kiểm toán định lượng Chặng 3 SafeLift3D v9.2 (Ma ní thép rèn + chốt 4 phần + Padeye vảy hàn, khớp bản lề 1-DOF <=2mm rũ trọng lực/thẳng phương lực, bẹn cáp Thimble/đuôi 2d, dầm mặt bích Drop-Link, puly móc & khung đai bẹ tàu/xuồng)
import * as THREE from 'three';
import { describe, it, expect } from 'vitest';
import { buildForgedShackleGroup, buildForgedPadeyeGroup } from '../src/graphics/rigging/ForgedShackleAndPadeyeBuilder.js';
import { verifyPinInPadeyeClearance, solveShackle1DofHingeBasis } from '../src/rigging/ShackleHingeKinematicsSolver.js';
import {
  resolveMaterialSlackBendingProfile,
  buildWireThimbleAndFerruleTermination,
  buildChainHammerlockAndClutchGroup
} from '../src/graphics/rigging/SlingTerminationAndRopeDetailBuilder.js';
import { createWebEyeGroup } from '../src/rigging/WebbingSlingMeshBuilder.js';
import {
  dressBoltedFlangedModularStrut,
  buildBoltedModularEndAndDropLink,
  updateModularDropLinkAngles,
   attachMarineBoatBellyBandCradle
} from '../src/graphics/rigging/ModularBeamAndMarineCradleBuilder.js';
import { updateHookBlockMechanicalKinematics } from '../src/graphics/rigging/HookBlockLatchAndMasterLinkRig.js';
import { buildHookAndRiggingPool } from '../src/sim/rigging/pool/HookBlockAndPoolBuilder.js';
import { addRealisticShip } from '../src/sim/cargo/meshes/VesselShipMesh.js';

function makeTestMats() {
  return {
    forgedAlloy: new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.35, metalness: 0.82 }),
    galvSteel: new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.32, metalness: 0.85 }),
    darkSteel: new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.48, metalness: 0.72 }),
    redMaster: new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.38, metalness: 0.45 }),
    chainPowderRed: new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.4, metalness: 0.4 }),
    yellowHazard: new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.36, metalness: 0.45 }),
    lpHighlight: new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.4, metalness: 0.5 }),
    wireRope: new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.4, metalness: 0.8 }),
    ferruleSilver: new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.3, metalness: 0.85 }),
    webGreen: new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.8, metalness: 0.05 }),
    boatHull: new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.3, metalness: 0.1 }),
    boxMaroon: new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.6, metalness: 0.1 }),
    timberWood: new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.8, metalness: 0.02 }),
    glassDark: new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.15, metalness: 0.3 }),
    orangeBeam: new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.45, metalness: 0.4 })
  };
}

describe('SafeLift3D v9.2 Stage 3 — Forged Below-the-Hook Mechanics, 1-DOF Shackle, Thimble/Ferrule, Flanged Spreader & Boat Cradle', () => {
  it('1. Forged Shackle & Padeye Geometry + Pin-in-Padeye <= 2.0mm Clearance + True 1-DOF Gravity Droop (T=0) vs Collinear Snap (T>0)', () => {
    const MATS = makeTestMats();
    const bowGroup = new THREE.Group();
    expect(buildForgedShackleGroup('bow_shackle', bowGroup, { THREE, MATS })).toBe(true);

    // Must include all 4 parts of safety bolt pin + forged bow + WLL mark + bossed eyes
    expect(bowGroup.getObjectByName('Shackle_Bow')).toBeTruthy();
    expect(bowGroup.getObjectByName('Safety_Bolt_Pin')).toBeTruthy();
    expect(bowGroup.getObjectByName('Safety_Hex_Bolt_Head')).toBeTruthy();
    expect(bowGroup.getObjectByName('Safety_Hex_Nut')).toBeTruthy();
    expect(bowGroup.getObjectByName('Safety_Cotter_Pin')).toBeTruthy();
    expect(bowGroup.getObjectByName('Shackle_WLL_Forged_Mark')).toBeTruthy();

    const padeye = buildForgedPadeyeGroup(0, { THREE, MATS });
    expect(padeye.getObjectByName('Padeye_Fillet_Weld_Bead')).toBeTruthy();
    expect(padeye.getObjectByName('Padeye_Cheek_Boss_Front')).toBeTruthy();
    expect(padeye.getObjectByName('Padeye_Cheek_Boss_Rear')).toBeTruthy();

    const fit = verifyPinInPadeyeClearance({
      pinDiaMm: bowGroup.userData.pinDiaMm,
      holeDiaMm: padeye.userData.holeDiaMm,
      pinCenterWorld: { x: 1.5, y: 2.62, z: 1.2 },
      holeCenterWorld: { x: 1.5, y: 2.6204, z: 1.2 }
    });
    expect(fit.valid).toBe(true);
    expect(fit.diametralClearanceMm).toBeLessThanOrEqual(2.0);
    expect(fit.coaxialOffsetMm).toBeLessThanOrEqual(2.0);

    // 1-DOF Hinge: Slack (T=0) droops downward under gravity resting on padeye base stop (~76 deg)
    const holeAxis = new THREE.Vector3(0, 0, 1);
    const padUp = new THREE.Vector3(0, 1, 0);
    const pullDir = new THREE.Vector3(-0.5, 0.866, 0).normalize(); // 30 deg inward pull

    const slackPose = solveShackle1DofHingeBasis(THREE, {
      slingPullDirWorld: pullDir, holeAxisWorld: holeAxis, padeyeUpWorld: padUp, tensionN: 0
    });
    expect(slackPose.isDrooped).toBe(true);
    expect(slackPose.tautAlpha).toBe(0);
    expect(slackPose.hingeAngleFromUpDeg).toBeGreaterThanOrEqual(70);
    expect(Math.abs(slackPose.bowAxis.dot(holeAxis))).toBeLessThanOrEqual(1e-6); // strictly 1-DOF around pin axis!

    // Taut (T = 25 kN): snaps collinear with projected sling tension vector (0.00 deg error) & reports out-of-plane sideLoadDeg
    const tautPose = solveShackle1DofHingeBasis(THREE, {
      slingPullDirWorld: pullDir, holeAxisWorld: holeAxis, padeyeUpWorld: padUp, tensionN: 25000
    });
    expect(tautPose.isDrooped).toBe(false);
    expect(tautPose.tautAlpha).toBe(1);
    expect(tautPose.collinearErrDeg).toBeLessThanOrEqual(0.05);

    const skewedPull = new THREE.Vector3(-0.4, 0.8, 0.5).normalize();
    const skewedPose = solveShackle1DofHingeBasis(THREE, {
      slingPullDirWorld: skewedPull, holeAxisWorld: holeAxis, padeyeUpWorld: padUp, tensionN: 25000
    });
    expect(skewedPose.sideLoadDeg).toBeGreaterThan(25);
  });

  it('2. Wire Teardrop Thimble + Swaged Ferrule + 2d Tail, Chain Hammerlock + Clutch, Webbing Leather Sleeve & EI Slack Differentiation', () => {
    const MATS = makeTestMats();
    const wireTerm = buildWireThimbleAndFerruleTermination({ THREE, MATS });
    expect(wireTerm.getObjectByName('Grooved_Teardrop_Thimble')).toBeTruthy();
    expect(wireTerm.getObjectByName('Ferrule_Wire_Rope_Sleeve')).toBeTruthy();
    expect(wireTerm.getObjectByName('Ferrule_Wire_Rope_Tip')).toBeTruthy();
    expect(wireTerm.getObjectByName('Ferrule_Dead_End_Tail_2d')).toBeTruthy();
    expect(wireTerm.userData.deadEndTailLengthD).toBeGreaterThanOrEqual(2.0);

    // Thimble inner saddle sits cleanly above y >= -0.012m (0.0mm cutting through shackle bow steel at y < -0.025m)
    const thimbleBox = new THREE.Box3().setFromObject(wireTerm.getObjectByName('Grooved_Teardrop_Thimble'));
    expect(thimbleBox.min.y).toBeGreaterThanOrEqual(-0.012);

    const chainTop = buildChainHammerlockAndClutchGroup(true, { THREE, MATS });
    expect(chainTop.getObjectByName('Chain_Hammerlock_Coupler')).toBeTruthy();
    expect(chainTop.getObjectByName('Chain_Shortening_Clutch')).toBeTruthy();

    const webEye = createWebEyeGroup(THREE, MATS);
    expect(webEye.getObjectByName('Web_Wear_Sleeve')).toBeTruthy();
    expect(webEye.getObjectByName('Web_Eye_Loop')).toBeTruthy();

    const eiWire = resolveMaterialSlackBendingProfile('wire', 24);
    const eiChain = resolveMaterialSlackBendingProfile('chain', 16);
    const eiWeb = resolveMaterialSlackBendingProfile('web', 100);
    expect(eiWire.bendingStiffnessNm2).toBeGreaterThan(1000);
    expect(eiWire.minBendRadiusM).toBeGreaterThanOrEqual(0.22);
    expect(eiChain.bendingStiffnessNm2).toBe(0);
    expect(eiChain.maxLinkFoldDeg).toBe(90);
    expect(eiWeb.minBendRadiusM).toBeLessThanOrEqual(0.02);
  });

  it('3. Bolted Flanged Modular Spreader + Free-Pivoting Drop-Links, Marine Boat V-Hull Belly-Band Cradle & Hook Block Sheave/Latch Kinematics', () => {
    const MATS = makeTestMats();
    const spreaderRootGroup = new THREE.Group();
    const deps = {
      THREE, MATS, spreaderRootGroup, state: { gear: { selection: [] } },
      memberDiameter: () => 0.24,
      tagMember: (m) => spreaderRootGroup.add(m),
      addLugPlate: () => {}
    };
    dressBoltedFlangedModularStrut(6.0, 0, 'x', 'main', 0, 0, deps);
    buildBoltedModularEndAndDropLink(3.0, 0, 'main', 1, true, deps);
    buildBoltedModularEndAndDropLink(-3.0, 0, 'main', -1, true, deps);

    expect(spreaderRootGroup.getObjectByName('Modular_Bolted_Flange_Joint_1')).toBeTruthy();
    expect(spreaderRootGroup.getObjectByName('Modular_Drop_Link_Pivot_R_0')).toBeTruthy();
    const pivotedCount = updateModularDropLinkAngles(spreaderRootGroup, { x: 0.25, y: -0.95, z: 0.12 });
    expect(pivotedCount).toBe(4);
    expect(Math.abs(spreaderRootGroup.getObjectByName('Modular_Drop_Link_Pivot_R_0').rotation.z)).toBeGreaterThan(0.15);

    // Marine boat Deep-V hull + 2 Wide Belly-Band Slings + Anti-Crush Spreader Cross-Bars
    const boatGroup = new THREE.Group();
    addRealisticShip(boatGroup, 9.2, 2.8, 2.6, { THREE, MATS });
    const cradle = boatGroup.getObjectByName('Marine_Boat_Belly_Sling_Cradle') || attachMarineBoatBellyBandCradle(boatGroup, 9.2, 2.8, 2.6, { THREE, MATS });
    expect(cradle).toBeTruthy();
    expect(cradle.getObjectByName('Wide_Belly_Band_Sling_Fore')).toBeTruthy();
    expect(cradle.getObjectByName('Wide_Belly_Band_Sling_Aft')).toBeTruthy();
    expect(cradle.getObjectByName('Marine_AntiCrush_Spreader_Fore')).toBeTruthy();
    const cradleBox = new THREE.Box3().setFromObject(cradle);
    expect(cradleBox.max.y).toBeLessThanOrEqual(2.6 * 0.5);
    expect(cradleBox.min.y).toBeGreaterThanOrEqual(-2.6 * 0.5);
    expect(cradleBox.max.z).toBeLessThanOrEqual(2.8 * 0.5);

    // Hook Block Spring Safety Latch, Rotating Sheaves with ΔhookY & Master Link Saddle Settle
    const scene = new THREE.Scene();
    const built = buildHookAndRiggingPool({
      THREE, MATS, GFX: null, scene, HOOK_MASTER_OFFSET_Y: -0.56,
      padEyeMeshes: [], hwMeshes: [], forceArrows: [], sling3DPool: [],
      createArticulated3DSling: () => ({ group: new THREE.Group() })
    });
    const hookBlock = built.hookAssemblyGroup;
    expect(hookBlock.getObjectByName('Hook_Spring_Safety_Latch')).toBeTruthy();
    expect(hookBlock.getObjectByName('Hook_Swivel_Trunnion_Nut')).toBeTruthy();
    expect(hookBlock.getObjectByName('Master_Sub_Links_Pair')).toBeTruthy();

    updateHookBlockMechanicalKinematics(hookBlock, { hookY: 8.0, upperTensionT: 24, hasSubLinks: true });
    const k1 = updateHookBlockMechanicalKinematics(hookBlock, { hookY: 9.2, upperTensionT: 24, hasSubLinks: true });
    expect(Math.abs(k1.sheaveAngleRad)).toBeGreaterThan(10); // sheaves rotated visibly with +1.2m hoist!
    expect(k1.masterLinkSettledOffsetM).toBe(0);

    let kSlack = null;
    for (let s = 0; s < 20; s++) {
      kSlack = updateHookBlockMechanicalKinematics(hookBlock, { hookY: 9.2, upperTensionT: 0, hasSubLinks: true });
    }
    expect(kSlack.masterLinkSettledOffsetM).toBeLessThan(-0.008); // Master link settled gently in hook saddle when slack!

    // 4. 0.0mm Mechanical Fit Audit: single safety latch, threaded swivel stem, seated sub-links, zero flange/clutch gaps
    const swivelHook = hookBlock.getObjectByName('Swivel_Hook');
    const visibleLatches = swivelHook.children.filter((c) => c.visible !== false && c.isMesh && c.geometry?.type === 'BoxGeometry' && c.position.y < -0.11);
    expect(visibleLatches.length).toBe(0);
    expect(hookBlock.getObjectByName('Hook_Swivel_Threaded_Stem')).toBeTruthy();

    updateHookBlockMechanicalKinematics(hookBlock, { hookY: 9.2, upperTensionT: 24, hasSubLinks: true });
    hookBlock.updateMatrixWorld(true);
    const ml = hookBlock.getObjectByName('Master_Link');
    const mlBarTopWorldY = ml.userData.bearing.bottomY + ml.userData.bearing.tubeR;
    const subLBox = new THREE.Box3().setFromObject(hookBlock.getObjectByName('Master_Sub_Link_L'));
    const subBarDia = 0.030;
    expect(subLBox.max.y).toBeGreaterThanOrEqual(mlBarTopWorldY + subBarDia - 0.008);
    expect(subLBox.max.y).toBeLessThanOrEqual(mlBarTopWorldY + subBarDia + 0.004);

    const flange1 = spreaderRootGroup.getObjectByName('Modular_Bolted_Flange_Joint_1');
    const plateBoxes = flange1.children.filter((c) => c.geometry?.type === 'CylinderGeometry' && c.geometry.parameters?.height === 0.026)
      .map((p) => new THREE.Box3().setFromObject(p));
    expect(plateBoxes.length).toBe(2);
    expect(Math.abs(plateBoxes[0].max.x - plateBoxes[1].min.x)).toBeLessThanOrEqual(0.0005);

    const chainTop = buildChainHammerlockAndClutchGroup(true, { THREE, MATS });
    const clutchBox = new THREE.Box3().setFromObject(chainTop.getObjectByName('Chain_Shortening_Clutch'));
    const hammerBox = new THREE.Box3().setFromObject(chainTop.getObjectByName('Chain_Hammerlock_Coupler'));
    expect(clutchBox.min.y - hammerBox.max.y).toBeLessThanOrEqual(0.0005);
  });
});
