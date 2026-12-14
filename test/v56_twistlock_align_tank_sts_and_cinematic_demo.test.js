// @purpose: Golden Tests v5.6 — Khóa khít gù <=3mm, diệt trùng EMPTY LIFT ONLY, dán thân trụ 24×8 & chỏm cầu 12×12 ISO Tank, 100% Ngáng STS 3D CAD, Demo 6 góc quay/4 kịch bản & dọn shim chết
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';

import { getTrailerSpecById } from '../src/core/TransportFleetCatalog.js';
import {
  resolveTrailerBolsterCenterZ, computeCoupledRigTransform,
  resolveActiveTwistlockCornersLocal, computeTransferScenarioLayout
} from '../src/core/TractorTrailerCoupler.js';
import { buildTrailerPhysicsProfile } from '../src/core/TransportPhysicsProfile.js';
import { hideStaticTrailerTwistlockMeshes } from '../src/graphics/TransportRigBuilder.js';
import { snapTwistlockToTrailerBolster } from '../src/graphics/TrailerTwistlockVisuals.js';
import {
  inspectBakedContainerMarkings, filterDeduplicatedPlacements,
  buildIsoTankPlacardRacks, resolveIsoTankPlacement,
  conformDecalToCylinder, projectDecalOntoDomedSurface
} from '../src/graphics/SurfaceConformalDecal.js';
import {
  STS_FLEET_CATALOG, STS_FLEET_ASSET_VERSION, getStsFleetGlbUrl,
  listSelectableStsFleetModels, resolveStsFleetModelForState
} from '../src/core/StsFleetCatalog.js';
import { calibrateStsFleetCadMesh } from '../src/graphics/StsFleetCadLoader.js';
import {
  CINEMATIC_CAMERA_PRESETS, resolveDemoScriptForMode,
  DEMO_CUES, DEMO_TRAILER_TO_TRAILER_CUES, DEMO_TRAILER_TO_GROUND_CUES, DEMO_GROUND_TO_TRAILER_CUES
} from '../src/ui/demo/DemoTimelineScript.js';
import { createDemoCameraRig, CAMERA_PRESET_TUNING } from '../src/ui/demo/DemoCameraRig.js';
import { createDemoSmoothTransitions } from '../src/ui/demo/DemoSmoothTransitions.js';
import { executeTransportDemoAction } from '../src/ui/demo/DemoTransportActions.js';
import { createTwistlockInterlockState, TWISTLOCK_HOUSING_SEAT_OFFSET_M } from '../src/core/TrailerTwistlockInterlock.js';

const ROOT = process.cwd();

describe('SafeLift3D v5.6 — Zero-Offset Bolster Twistlocks, Barrel-Wrapped ISO Tank, 100% 3D STS CAD & Cinematic Demo', () => {
  it('1. Aligns active trailer bolsters to container Corner Castings within <=3mm & hides merged static twistlock bands', () => {
    const cases = [
      ['SKELETON_20FT_2AXLE', 6.058, -0.5535],
      ['SKELETON_20FT_US_SLIDER', 6.058, -1.8935],
      ['ISO_TANK_20FT_DROPFRAME', 6.058, 1.15],
      ['SKELETON_40FT_STRAIGHT', 12.192, 0],
      ['EXTENDABLE_COMBI_EU', 13.716, 0],
      ['LOWBED_5AXLE_RAMPS', 12.192, -1.4],
      ['STEP_DECK_53FT', 12.192, -1.7]
    ];
    for (const [id, cargoL, expectedCenterZ] of cases) {
      const tr = getTrailerSpecById(id);
      expect(resolveTrailerBolsterCenterZ(tr, cargoL)).toBeCloseTo(expectedCenterZ, 3);
      const tf = computeCoupledRigTransform({ trailer: tr, tractor: null, cargoL, worldCenterX: 0, worldCenterZ: 0 });
      expect(tf.cargoAlignOffsetX).toBeCloseTo(-expectedCenterZ, 3);
      // Shifted bolster center lands strictly at X = 0.000m (<= 3mm)
      expect(Math.abs(tf.trailerLocal[2] + tf.bolsterCenterLocalX)).toBeLessThanOrEqual(0.003);
      const prof = buildTrailerPhysicsProfile({ rigId: 'A', trailer: tr, transform: tf });
      expect(prof.cargoAlignOffsetX).toBeCloseTo(tf.cargoAlignOffsetX, 3);
    }

    // Active 45ft twistlock span matches ISO 668 13.509m (halfX = 6.7545m)
    const corners45 = resolveActiveTwistlockCornersLocal(getTrailerSpecById('EXTENDABLE_COMBI_EU'), { cargoL: 13.716 });
    expect(corners45).toHaveLength(4);
    expect(Math.abs(corners45[0][0] - 6.7545)).toBeLessThanOrEqual(0.001);

    // Merged Meshopt PaletteMaterial004 twistlock band (12/16 locks) hidden 100%, active snap locks X/Z <= 3mm
    const trailerMesh = new THREE.Group();
    const deck = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.22, 12.4), new THREE.MeshStandardMaterial({ name: 'Paint_NavySlate', color: 0x1e293b }));
    deck.position.set(0, 1.37, 0);
    const band = new THREE.Mesh(new THREE.BoxGeometry(2.40, 0.18, 12.04), new THREE.MeshStandardMaterial({ name: 'PaletteMaterial004', color: 0xf59e0b }));
    band.position.set(0, 1.46, 0);
    trailerMesh.add(deck, band);
    expect(hideStaticTrailerTwistlockMeshes(THREE, trailerMesh, 1.48)).toBe(1);
    expect(band.visible).toBe(false);
    expect(deck.visible).toBe(true);

    const snapped = snapTwistlockToTrailerBolster(THREE, { cornerLocal: [5.9925, 1.48, 1.1295], trailerObj: trailerMesh, hostNode: null, deckY: 1.48, rigYawRad: Math.PI * 0.5 });
    expect(snapped).not.toBeNull();
    expect(Math.abs(snapped.x - 5.9925)).toBeLessThanOrEqual(0.003);
    expect(Math.abs(snapped.z - 1.1295)).toBeLessThanOrEqual(0.003);
    expect(Math.abs(snapped.y - 1.48)).toBeLessThanOrEqual(0.005);
  });

  it('2. Blocks duplicate EMPTY LIFT ONLY decals, eliminates TankPlacardRack & wraps ISO Tank barrel (24x8) + end domes (12x12)', () => {
    const flatRack = new THREE.Group();
    const rail = new THREE.Mesh(new THREE.BoxGeometry(6, 0.3, 0.1), new THREE.MeshStandardMaterial({ name: 'empty_lift_rail' }));
    flatRack.add(rail);
    const baked = inspectBakedContainerMarkings(flatRack);
    expect(baked.hasBakedEmptyLift).toBe(true);
    const filtered = filterDeduplicatedPlacements([
      { item: { id: 'decal_forklift_empty_only' }, slot: { face: '+Z', slotId: 'bottom_rail_center_left' } },
      { item: { id: 'plate_csc_combined' }, slot: { face: '+X', slotId: 'rear_door_left_lower' } },
      { item: { id: 'plate_csc_combined' }, slot: { face: '+X', slotId: 'rear_door_left_lower' } }
    ], baked);
    expect(filtered.map((p) => p.item.id)).toEqual(['plate_csc_combined']);

    // ZERO synthetic TankPlacardRack struts!
    const tankGeo = {
      radiusM: 1.076, cylLengthM: 4.8, vesselHalfL: 2.86,
      vesselCenter: { x: 0, y: 1.32, z: 0 }, frameHalfL: 3.029, frameHalfW: 1.219, frameMinY: 0, frameMaxY: 2.591,
      vesselMeshes: [], frameMeshes: [],
      ladderBBox: { xMin: 2.68, xMax: 3.05, yMin: 0.14, yMax: 2.55, zMin: -0.20, zMax: 0.90 }
    };
    expect(buildIsoTankPlacardRacks(THREE, tankGeo)).toBeNull();
    expect(resolveIsoTankPlacement({ item: { id: 'holder_iso_tank_placard_3d' }, slot: { normal: [0, 0, 1] }, tankGeo }).skip).toBe(true);

    // Side IMDG + UN panel wrap conformally (24x8) directly onto Tank_Vessel cylinder at R + 2.5mm
    const sideImdg = resolveIsoTankPlacement({ item: { id: 'imdg_3_flammable_liquid', category: '01_imdg_placards' }, slot: { normal: [0, 0, 1] }, tankGeo });
    const sideUn = resolveIsoTankPlacement({ item: { id: 'mark_orange_panel_un1203', category: '02_imdg_subsidiary_marks' }, slot: { normal: [0, 0, 1] }, tankGeo });
    expect(sideImdg.conformalCylinder).toBe(true);
    expect(sideImdg.segsU).toBe(24); expect(sideImdg.segsV).toBe(8);
    expect(Math.abs(sideImdg.pos[0])).toBeGreaterThanOrEqual(0.45); // Clear of center vertical tank frame post (x=0)!
    expect(sideUn.pos[0] - sideImdg.pos[0]).toBeCloseTo(0.36, 2);

    const barrelGroup = new THREE.Group();
    const qSide = new THREE.Mesh(new THREE.PlaneGeometry(0.3536, 0.3536), new THREE.MeshBasicMaterial());
    barrelGroup.add(qSide);
    expect(conformDecalToCylinder(THREE, barrelGroup, { radiusM: tankGeo.radiusM, radialOffsetM: 0.0025 })).toBe(true);
    expect(qSide.geometry.attributes.position.count).toBe(25 * 9);

    // End dome projection (12x12) clear of ladder >= 140mm
    const endImdg = resolveIsoTankPlacement({ item: { id: 'imdg_3_flammable_liquid', category: '01_imdg_placards' }, slot: { normal: [1, 0, 0] }, tankGeo });
    expect(endImdg.conformalDome).toBe(true);
    expect(endImdg.pos[2]).toBeLessThan(tankGeo.ladderBBox.zMin - 0.14);
    const domeGroup = new THREE.Group();
    const qEnd = new THREE.Mesh(new THREE.PlaneGeometry(0.3536, 0.3536), new THREE.MeshBasicMaterial());
    domeGroup.add(qEnd);
    expect(projectDecalOntoDomedSurface(THREE, domeGroup, { localPos: endImdg.pos, localNormal: endImdg.normal })).toBe(true);
    expect(qEnd.geometry.attributes.position.count).toBe(13 * 13);
    expect(qEnd.userData.isDomedConformal).toBe(true);
  });

  it('3. Activates 100% default 13-model 3D STS Fleet CAD (?v=v56), removes legacy OBJ shadow & seats twistlocks <=5mm', () => {
    expect(STS_FLEET_CATALOG).toHaveLength(13);
    expect(listSelectableStsFleetModels()).toHaveLength(12);
    for (const m of STS_FLEET_CATALOG) {
      expect(fs.existsSync(path.join(ROOT, 'public', m.url))).toBe(true);
      expect(getStsFleetGlbUrl(m)).toContain(`?v=${STS_FLEET_ASSET_VERSION}`);
    }
    const builderSrc = fs.readFileSync(path.join(ROOT, 'src/sim/cargo/meshes/StsSpreaderMeshBuilder.js'), 'utf8');
    expect(builderSrc).not.toContain('customBeamMeshes');
    expect(builderSrc).toContain('mountStsFleetCadIntoGroup');

    // Calibrated STS CAD tags isStsCadModel=true and seats bottom flush at -0.340m (<=5mm)
    const dummyCad = new THREE.Group();
    dummyCad.add(new THREE.Mesh(new THREE.BoxGeometry(12.2, 1.4, 2.44), new THREE.MeshStandardMaterial()));
    const cal = calibrateStsFleetCadMesh(dummyCad, { targetOuterL: 12.192, targetOuterW: 2.438, endBeamBottomY: -0.34, fleetEntry: resolveStsFleetModelForState({ stsSizeFt: 40 }) });
    expect(cal.userData.isStsCadModel).toBe(true);
    expect(Math.abs(cal.userData.twistlockBottomY - (-0.34))).toBeLessThanOrEqual(0.005);
    expect(cal.userData.headblockAttachY).toBeGreaterThan(0.5);
  });

  it('4. Cinematic Demo v5.6 locks slopeDeg===0, implements all 6 camera presets & completes full T2T/T2G/G2T touchdown + destination lock', () => {
    expect(CINEMATIC_CAMERA_PRESETS).toHaveLength(6);
    for (const p of CINEMATIC_CAMERA_PRESETS) expect(CAMERA_PRESET_TUNING[p]).toBeDefined();

    const allCues = [...DEMO_CUES, ...DEMO_TRAILER_TO_TRAILER_CUES, ...DEMO_TRAILER_TO_GROUND_CUES, ...DEMO_GROUND_TO_TRAILER_CUES];
    const usedPresets = new Set(allCues.map((c) => c.camPreset));
    for (const p of CINEMATIC_CAMERA_PRESETS) expect(usedPresets.has(p)).toBe(true);
    for (const c of allCues) expect(c.params?.slopeDeg ?? 0).toBe(0);

    // Verify all 4 mode branches resolve cleanly
    expect(resolveDemoScriptForMode({ transportMode: 'trailer_to_trailer' }).branchId).toBe('trailer_to_trailer');
    expect(resolveDemoScriptForMode({ transportMode: 'trailer_to_ground' }).branchId).toBe('trailer_to_ground');
    expect(resolveDemoScriptForMode({ transportMode: 'ground_to_trailer' }).branchId).toBe('ground_to_trailer');
    expect(resolveDemoScriptForMode({ transportMode: 'none' }).branchId).toBe('open_yard');

    // Simulate full trailer_to_trailer Demo cycle: Unlock A -> Lift -> Transfer to B -> Precision Set-Down <=10mm -> Lock 4/4 B
    const state = { transportMode: 'trailer_to_trailer', isoCode: '42G1', L: 12.192, W: 2.438, H: 2.591, groundSlopeDeg: 0, transportTrailerAId: 'SKELETON_40FT_STRAIGHT', transportTrailerBId: 'GOOSENECK_40FT_HC' };
    const layout = computeTransferScenarioLayout({ mode: 'trailer_to_trailer', isIsoContainer: true, isoCode: '42G1', L: 12.192, W: 2.438, H: 2.591, preferredTrailerA: 'SKELETON_40FT_STRAIGHT', preferredTrailerB: 'GOOSENECK_40FT_HC' });
    const interlock = createTwistlockInterlockState({ mode: 'trailer_to_trailer', isIsoContainer: true, layout });
    const mockWin = { __SAFELIFT_TWISTLOCK_INTERLOCK__: { getState: () => interlock, toggleRigLock: () => true } };
    const phy = {
      hookPos: { x: 0, y: 12.0, z: 0 }, hookTarget: { x: 0, y: 12.0, z: 0 },
      cargoPos: { x: 0, y: 6.0, z: 0 }, groundClearance: 3.2
    };
    const transitions = createDemoSmoothTransitions({ getState: () => state, getPhy: () => phy });

    executeTransportDemoAction('transportUnlockTwistlocks', { rigId: 'A', ensureTargetOpenRigId: 'B' }, { state, phy, transitions, win: mockWin });
    expect(interlock.rigs.A.status).toBe('UNLOCKED');
    expect(interlock.rigs.B.status).toBe('UNLOCKED');

    executeTransportDemoAction('transportTransferToTarget', { durSec: 2.0 }, { state, phy, transitions, win: mockWin });
    for (let i = 0; i < 125; i++) transitions.step(1 / 60);
    expect(Math.abs(phy.cargoPos.z - layout.dropTarget.z)).toBeLessThanOrEqual(0.01);

    const sd = executeTransportDemoAction('transportPrecisionSetDown', { rigId: 'B', durSec: 2.0 }, { state, phy, transitions, win: mockWin });
    for (let i = 0; i < 125; i++) transitions.step(1 / 60);
    expect(Math.abs((phy.cargoPos.y - state.H * 0.5) - sd.targetSupportY)).toBeLessThanOrEqual(0.010);

    executeTransportDemoAction('transportRelockTwistlocks', { rigId: 'B' }, { state, phy, transitions, win: mockWin });
    expect(interlock.rigs.B.status).toBe('LOCKED');

    // Camera rig supports TWISTLOCK_MACRO & TOUCHDOWN_PRECISION without NaN
    const camRig = createDemoCameraRig();
    const cam = { fov: 45, aspect: 16 / 9, position: { x: 14, y: 8, z: 14 }, lookAt() {}, updateMatrixWorld() {} };
    const ctrl = { target: { x: 0, y: 2, z: 0 } };
    const out = camRig.step({ dt: 1 / 60, cue: DEMO_TRAILER_TO_TRAILER_CUES[1], beat: { timeSec: 5.5, bass: 0.2 }, camera: cam, controls: ctrl, state, phy });
    expect(out.camPreset).toBe('TWISTLOCK_MACRO');
    expect(Number.isFinite(out.camDist)).toBe(true);
  });

  it('5. Enforces <250L budget across v5.6 modules, 0 dead shims & v5.6 truth in SYSTEM_3D_SPECS_AND_LINKING_SPEC.md', () => {
    expect(fs.existsSync(path.join(ROOT, 'src/sim/cargo/meshes/OpenTopIsoMesh.js'))).toBe(false);
    expect(fs.existsSync(path.join(ROOT, 'src/sim/cargo/meshes/ReeferMachineryMesh.js'))).toBe(false);
    const specMd = fs.readFileSync(path.join(ROOT, 'auto_memory/SYSTEM_3D_SPECS_AND_LINKING_SPEC.md'), 'utf8');
    expect(specMd).toContain('SAFELIFT3D v5.6');
    expect(specMd).not.toContain('18 × 32 = 576');
    expect(specMd).not.toContain('imdg_rear_door_right');

    for (const rel of [
      'src/core/TractorTrailerCoupler.js', 'src/core/TransportPhysicsProfile.js', 'src/core/StsFleetCatalog.js',
      'src/graphics/TransportRigBuilder.js', 'src/graphics/TrailerTwistlockVisuals.js',
      'src/graphics/CurvedSurfaceDecalHelper.js', 'src/graphics/SurfaceConformalDecal.js', 'src/graphics/ContainerMaritimeTagsHook.js',
      'src/graphics/StsFleetCadLoader.js', 'src/sim/cargo/meshes/StsSpreaderMeshBuilder.js',
      'src/sim/session/modules/StsAndBeamModeUi.js', 'src/sim/session/modules/StsAttachAndSizeActions.js',
      'src/ui/demo/DemoTransportTimeline.js', 'src/ui/demo/DemoTimelineScript.js', 'src/ui/demo/DemoCameraRig.js',
      'src/ui/demo/DemoSmoothTransitions.js', 'src/ui/demo/DemoTransportActions.js', 'src/ui/demo/DemoDirector.js'
    ]) {
      const lines = fs.readFileSync(path.join(ROOT, rel), 'utf8').split(/\r?\n/).length;
      expect(lines, `${rel} exceeded 250 lines (${lines})`).toBeLessThanOrEqual(250);
    }
  });
});
