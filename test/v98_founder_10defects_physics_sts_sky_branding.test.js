// @purpose: Kiểm chứng định lượng 10 lỗi thực tế SafeLift3D v9.8 (vặn H-Beam, ma ní 0° & rũ, cáp chùng tỳ khối & wire U mượt, cửa công hướng xuống & móp tại chỗ, OHF/LED/Flipper/Tandem STS, 0 trùng tem/branding & 0 nháy trời)
import { describe, it, expect, beforeEach } from 'vitest';
import * as THREE from 'three';
import { computeAsymmetricBeamRollMetricsSI } from '../src/core/AsymmetricBeamRollEquilibrium.js';
import { stepDampedShackleBearing1Dof, resetMechanicalBearingStates } from '../src/rigging/MechanicalBearingAndJitterGuard.js';
import { computeSustainedSlingTensionN } from '../src/rigging/DemoRiggingCoherenceSync.js';
import { collectCargoCompoundLocalObbs, projectPolylineOutsideCargoObbs } from '../src/sim/rigging/pool/SlackSlingSolidDrapeGuard.js';
import { smoothSlingPolyline } from '../src/sim/rigging/pool/CatenaryAndPolylineUtils.js';
import { CableDynamicsXPBD } from '../src/rigging/CableDynamicsXPBD.js';
import { evaluateGravityDoorSelection, measureDoorwayGroundClearance, crushInteriorBoxesInPlace } from '../src/rigging/destruction/DoorClearanceAndCrushedSpillHelper.js';
import { unifyGlbShaderSignatures } from '../src/graphics/GlbShaderSignatureUnifier.js';
import { createStsFleetSuite } from '../src/graphics/sts/StsSuiteAssembler.js';
import { createStsLandingPinState, stepStsLandingPinAndSlack, applyStsLandingSlackVisuals } from '../src/rigging/StsLandingPinAndSlackController.js';
import { buildStsSpreaderMeshes } from '../src/sim/cargo/meshes/StsSpreaderMeshBuilder.js';
import { inspectBakedContainerMarkings, filterDeduplicatedPlacements } from '../src/graphics/SurfaceConformalDecal.js';
import { stampIsoContainerBrandStencils, stampExtendedSpreaderBrandStencils, stampFleetRigBrandStencils } from '../src/graphics/DiegeticBrandPlacementHelper.js';
import { createNative1080p58FpsPacer } from '../src/graphics/Native1080p60FpsBudgetHelper.js';
import { STS_SUITE_ISO } from '../src/core/sts/StsSuiteSpecs.js';

describe('SafeLift3D v9.8 — All 10 Real-World Physics, STS/OHF/Tandem, Door, Branding & Sky Fixes', () => {
  beforeEach(() => resetMechanicalBearingStates());

  it('1. (Defect A) H-Beam rolls significantly toward surviving side when 2 side lower legs are cut', () => {
    const metrics = computeAsymmetricBeamRollMetricsSI({
      beamType: 'lifting_beam',
      upperAnchorsLocal: [{ x: -3.2, y: 0.24, z: 0 }, { x: 3.2, y: 0.24, z: 0 }],
      lowerLegs: [
        { broken: true, localAnchorA: { x: -3.2, y: -0.22, z: 1.13 } },
        { broken: true, localAnchorA: { x: 3.2, y: -0.22, z: 1.13 } },
        { broken: false, localAnchorA: { x: -3.2, y: -0.22, z: -1.13 }, chainMassKg: 42 },
        { broken: false, localAnchorA: { x: 3.2, y: -0.22, z: -1.13 }, chainMassKg: 42 }
      ]
    });
    expect(metrics.hasAsymmetricCut).toBe(true);
    expect(metrics.loadedSideSignZ).toBe(-1);
    expect(Math.abs(THREE.MathUtils.radToDeg(metrics.loadedEquilibriumRollRad))).toBeGreaterThan(45);
    expect(metrics.unloadedChainTorqueNm).toBeLessThan(-700);
  });

  it('2. (Defect B) Shackles align collinearly (alpha >= 0.99) when taut & Demo keeps _kinked slings loaded', () => {
    const taut = stepDampedShackleBearing1Dof({
      shackleKey: 'v98_taut', tensionN: 1600, chordM: 4.0, restLengthM: 4.0, clearanceM: 0.5, targetAngleRad: 0.4, droopAngleRad: 1.32, isSuspendedLoad: true
    });
    expect(taut.engaged).toBe(true);
    expect(taut.tautAlpha).toBeGreaterThanOrEqual(0.99);

    const sustained = computeSustainedSlingTensionN({
      cable: { broken: false, role: 'leg', tensionT: 0.02, _kinked: true, L0: 3.0 },
      state: { weight: 24, demoActive: true },
      phy: { groundClearance: 1.2, cables: [{ broken: false, role: 'leg' }] },
      chordM: 2.98, restLengthM: 3.0
    });
    expect(sustained).toBeGreaterThan(20000);
  });

  it('3. (Defects C & D) Slack chains drape outside 22U6/42P1/42P0 OBBs & slack wire smooths without corkscrew waves', () => {
    const phy = { cargoPos: new THREE.Vector3(0, 2.0, 0), cargoQuat: new THREE.Quaternion(), oogState: { status: 'secured' } };
    const pts = [
      new THREE.Vector3(-3.0, 4.5, 1.35), new THREE.Vector3(-1.5, 2.0, 0.2),
      new THREE.Vector3(0, 1.7, 0), new THREE.Vector3(1.5, 2.0, 0.2), new THREE.Vector3(3.0, 4.5, 1.35)
    ];
    for (const cfg of [
      { cargoType: 'hardtop20', L: 6.058, W: 2.438, H: 2.591 },
      { cargoType: 'platform', L: 12.192, W: 2.438, H: 0.646, oogHasCargo: true },
      { cargoType: 'flatrack40fixed', L: 12.192, W: 2.438, H: 2.591, oogHasCargo: true }
    ]) {
      const obbs = collectCargoCompoundLocalObbs(cfg, phy, 0.032);
      expect(obbs.length).toBeGreaterThan(0);
      const res = projectPolylineOutsideCargoObbs(THREE, pts.map((p) => p.clone()), { state: cfg, phy, padM: 0.032 });
      const mid = res[2];
      const insideAny = obbs.some((o) => (
        Math.abs(mid.x - o.cx) < o.hx - 0.01 && Math.abs((mid.y - 2.0) - o.cy) < o.hy - 0.01 && Math.abs(mid.z - o.cz) < o.hz - 0.01
      ));
      expect(insideAny).toBe(false);
    }

    const wavy = [
      new THREE.Vector3(0, 5, 0), new THREE.Vector3(0.12, 4.3, 0.14), new THREE.Vector3(-0.14, 3.8, -0.12),
      new THREE.Vector3(0.14, 3.3, 0.12), new THREE.Vector3(-0.12, 2.9, -0.14), new THREE.Vector3(0, 5, 2)
    ];
    const smooth = smoothSlingPolyline(wavy, 3);
    expect(smooth.length).toBeGreaterThanOrEqual(wavy.length);
    const midSmooth = smooth.slice(2, -2);
    expect(Math.max(...midSmooth.map((p) => Math.abs(p.x)))).toBeLessThan(0.14);
    const wire = new CableDynamicsXPBD({ material: 'wire', lengthM: 10, segments: 12 });
    expect(wire.profile.bendRadiusDiameters).toBeGreaterThan(10);
  });

  it('4. (Defects E & I) Downward door blocks exterior carton spill until hoisted clear, crushes inside, & keeps stencils unblackened', () => {
    const cargo = new THREE.Group();
    const rearLeft = new THREE.Group(); rearLeft.name = 'Door_Left_Pivot';
    const frontLeft = new THREE.Group(); frontLeft.name = 'Front_Door_Left_Pivot';
    cargo.add(rearLeft, frontLeft);
    // Point rear (+X) UP (+Y) -> front (-X) points DOWN (-Y)
    cargo.quaternion.setFromAxisAngle(new THREE.Vector3(0, 0, 1), Math.PI * 0.5);
    const sel = evaluateGravityDoorSelection({ cargoRootGroup: cargo });
    expect(sel.selectedPair.end).toBe('front');
    expect(sel.allowBurst).toBe(true);

    const blocked = measureDoorwayGroundClearance({ maxDoorAngleDeg: 18, frame: { outDir: { y: -0.92 }, doorCenter: { y: 0.12 } }, floorY: 0 });
    expect(blocked.isBlockedByGround).toBe(true);
    expect(blocked.canPourBoxes).toBe(false);
    expect(blocked.canBulkTrickle).toBe(true);

    const clear = measureDoorwayGroundClearance({ maxDoorAngleDeg: 45, frame: { outDir: { y: -0.82 }, doorCenter: { y: 0.95 } }, floorY: 0 });
    expect(clear.isBlockedByGround).toBe(false);
    expect(clear.canPourBoxes).toBe(true);

    const interior = new THREE.Group();
    const boxMesh = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.6, 0.6), new THREE.MeshStandardMaterial({ color: 0xb45309 }));
    interior.add(boxMesh);
    expect(crushInteriorBoxesInPlace(interior, 1.0)).toBe(true);
    expect(boxMesh.scale.y).toBeLessThan(0.9);

    const doorGroup = new THREE.Group();
    const stencilTex = new THREE.Texture();
    const stencilMat = new THREE.MeshStandardMaterial({ name: 'door_stencil_mat', map: stencilTex, transparent: true, color: 0xffffff });
    const dMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.5), stencilMat);
    dMesh.name = 'door_stencil_overlay';
    doorGroup.add(dMesh);
    unifyGlbShaderSignatures(THREE, doorGroup, { deduplicateMaterials: false });
    expect(dMesh.material.map).toBe(stencilTex);
  });

  it('5. (Defects F & G) OHF Headblock stays at +2.438m, LED mast clears Twin Carriage, Flippers transition smoothly & Tandem matches 20ft', () => {
    const suite = createStsFleetSuite({ fleet: 'twin_sts', mode: '40ft', flippers: 180 });
    const ctrl = createStsLandingPinState();
    applyStsLandingSlackVisuals({ state: {}, phy: { beams: [{ group: suite.group }] }, ctrl });
    expect(suite.parts.headblockSingle.position.y).toBeCloseTo(0, 3);

    suite.setState({ fleet: 'ohf', mode: '40ft' }, true);
    applyStsLandingSlackVisuals({ state: {}, phy: { beams: [{ group: suite.group }] }, ctrl });
    expect(suite.parts.headblockSingle.position.y).toBeCloseTo(STS_SUITE_ISO.OHF_CLEAR_H, 3);

    const ledBank = suite.parts.twinSpreader.root.getObjectByName('Operator_LED_Signal_Bank');
    expect(ledBank.position.y).toBeGreaterThanOrEqual(1.28);

    suite.setState({ fleet: 'twin_sts', flippers: 0 }, false);
    const moved = suite.step(1 / 60);
    expect(moved).toBe(true);
    expect(suite.live.flippers.FL).toBeGreaterThan(20);
    expect(suite.live.flippers.FL).toBeLessThan(178);

    const spreaderRoot = new THREE.Group();
    const cargoRoot = new THREE.Group();
    const st = { cargoType: 'container', isoCode: '22G1', L: 6.058, W: 2.438, H: 2.591, stsFleetFamily: 'tandem_sts', stsIsoMode: '40ft', gear: { beam: {} } };
    buildStsSpreaderMeshes({
      THREE, state: st, spreaderRootGroup: spreaderRoot, cargoRootGroup: cargoRoot,
      resolveStsFitToCargo: () => ({ ft: 20, halfX: 2.9265, halfZ: 1.1295, cargoHalfX: 2.9265, cargoHalfZ: 1.1295 }),
      addPickMark: () => {}, addJointShackle: () => {}
    });
    expect(st.stsIsoMode).toBe('20ft');
    expect(cargoRoot.getObjectByName('Tandem_Lane2_Companion_Cargo')).toBeTruthy();
  });

  it('6. (Defects H & J) Deduplicates overlapping decals, stamps SAFELIFT3D.COM on all asset classes & locks composer on', () => {
    const bakedRoot = new THREE.Group();
    const bakedFront = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ name: 'front_stencil_baked' }));
    bakedRoot.add(bakedFront);
    const bakedInfo = inspectBakedContainerMarkings(bakedRoot);
    expect(bakedInfo.hasBakedFrontStencil).toBe(true);

    const filtered = filterDeduplicatedPlacements([
      { item: { id: 'decal_iso_owner_serial', dimensions_m: { width_m: 0.9, height_m: 0.4 } }, slot: { face: '-X', normal: [-1, 0, 0], pos: [-3, 1.2, 0] } },
      { item: { id: 'decal_gross_tare_1', dimensions_m: { width_m: 0.7, height_m: 0.5 } }, slot: { face: '+Z', normal: [0, 0, 1], pos: [1.0, 1.2, 1.22] } },
      { item: { id: 'decal_gross_tare_2', dimensions_m: { width_m: 0.7, height_m: 0.5 } }, slot: { face: '+Z', normal: [0, 0, 1], pos: [1.1, 1.25, 1.22] } }
    ], bakedInfo);
    expect(filtered.length).toBe(1);

    for (const sample of [
      { category: 'dry', isoCode: '42G1', L: 12.192, W: 2.438, H: 2.591, paintHex: '#1e40af' },
      { category: 'tank', isoCode: '22T6', L: 6.058, W: 2.438, H: 2.591, paintHex: '#f8fafc' },
      { category: 'flatrack', isoCode: '42P3', L: 12.192, W: 2.438, H: 2.591, paintHex: '#1e3a8a' }
    ]) {
      const grp = new THREE.Group();
      const decals = stampIsoContainerBrandStencils(THREE, grp, sample);
      expect(decals.length).toBe(2);
    }

    const frameGrp = new THREE.Group();
    frameGrp.add(new THREE.Mesh(new THREE.BoxGeometry(6, 0.2, 2.2), new THREE.MeshBasicMaterial()));
    expect(stampExtendedSpreaderBrandStencils(THREE, frameGrp, 'frame', 6).length).toBe(2);

    const tractor = new THREE.Group(); tractor.add(new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.8, 5.2), new THREE.MeshBasicMaterial()));
    const trailer = new THREE.Group(); trailer.add(new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.2, 12.2), new THREE.MeshBasicMaterial()));
    expect(stampFleetRigBrandStencils(THREE, { tractorObj: tractor, trailerObj: trailer, rig: { rigId: 'A' } }).length).toBe(4);

    const pacer = createNative1080p58FpsPacer();
    for (let i = 0; i < 120; i++) pacer.sampleFrame(1 / 25);
    expect(pacer.getState().ecoBypassComposer).toBe(false);
  });
});
