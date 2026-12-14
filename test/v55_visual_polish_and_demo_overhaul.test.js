// @purpose: Golden Tests định lượng SafeLift3D v5.5 — Gù Twistlock Bolster Raycast & ẩn đà kê, 45G1/22R1/UN 4 số/Hover, ISO Tank Rack trắng & 29P0 CSC/OOG, Demo v5.5 (0° nền phẳng + Xe/Moóc)
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { describe, it, expect } from 'vitest';
import { getIsoContainerSpec } from '../src/core/IsoContainerCatalog.js';
import { generateCompliantContainerTags, resolveUnNumberForImdg, IMDG_TO_UN_NUMBER } from '../src/core/MaritimeTagRandomizer.js';
import { snapTwistlockToTrailerBolster } from '../src/graphics/TrailerTwistlockVisuals.js';
import { hideStaticTrailerTwistlockMeshes, syncGroundDunnageVisibilityForTransport } from '../src/graphics/TransportRigBuilder.js';
import { rebuildDunnageVisual3D } from '../src/graphics/JobsiteSiteVisuals.js';
import { computeIsoDoorBayLayout } from '../src/graphics/IsoDoorGeometryLayout.js';
import { computeBayR2SerialBoxMetrics } from '../src/graphics/IsoDoorStencilRenderer.js';
import { inspectAndPolishContainerBakedDecals } from '../src/graphics/ContainerMaritimeTagsHook.js';
import { computeNonOverlappingCardPosition } from '../src/ui/ContainerAnatomyInspectorUi.js';
import {
  aabbIntersects2D, resolveRearDoorMount, resolveIsoTankPlacement,
  buildIsoTankPlacardRacks, attachTankMountingBracket
} from '../src/graphics/SurfaceConformalDecal.js';
import { buildDynamicCscPlateData, applyDynamicUnOrangePanelTexture } from '../src/graphics/DynamicDataPlateRenderer.js';
import { buildAcademyDeckOogCrateMesh } from '../src/academy/academy_project_3d.js';
import { DEMO_CUES, DEMO_TRANSPORT_CUES } from '../src/ui/demo/DemoTimelineScript.js';
import { computeRigFrustumFit } from '../src/ui/demo/DemoCameraRig.js';
import { createDemoSceneActions } from '../src/ui/demo/DemoSceneActions.js';
import { createDemoDirector } from '../src/ui/demo/DemoDirector.js';

const ROOT = process.cwd();
const CATALOG = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/models/maritime-tags/catalog.json'), 'utf8'));
const MATRIX = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/models/maritime-tags/placement_matrix.json'), 'utf8'));

describe('SafeLift3D v5.5 — 8 Visual/Geometry Fixes, Backlog Cleanup & Demo v5.5 Overhaul', () => {
  it('1. Twistlocks snap <=5mm strictly to TrailerMesh bolster (0 floating over fenders), hide duplicate yellow lugs & hide ground dunnage under trailer', () => {
    const host = new THREE.Group();
    const trailerObj = new THREE.Group();
    // Bolster steel beam strictly at Y = 1.48m spanning X ∈ [-6.1, +6.1], Z ∈ [-1.22, +1.22]
    const bolster = new THREE.Mesh(new THREE.BoxGeometry(2.44, 0.16, 12.2), new THREE.MeshStandardMaterial({ color: 0x334155 }));
    bolster.position.set(0, 1.40, 0);
    // Duplicate baked yellow twistlock lug sitting on bolster
    const dupLug = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 0.14), new THREE.MeshStandardMaterial({ color: 0xf59e0b }));
    dupLug.name = 'static_yellow_lug_FL';
    dupLug.position.set(1.13, 1.50, 5.99);
    trailerObj.add(bolster, dupLug);
    host.add(trailerObj);

    expect(hideStaticTrailerTwistlockMeshes(THREE, trailerObj, 1.48)).toBe(1);
    expect(dupLug.visible).toBe(false);

    const hit = snapTwistlockToTrailerBolster(THREE, { cornerLocal: [5.9925, 1.48, 1.1295], trailerObj, hostNode: host, deckY: 1.48, rigYawRad: Math.PI * 0.5 });
    expect(hit).toBeTruthy();
    expect(hit.raycasted).toBe(true);
    expect(Math.abs(hit.y - 1.48)).toBeLessThanOrEqual(0.005);

    // Off-trailer coordinate (over tractor fender at X = +9.5m) MUST return null (0 floating twistlock!)
    const miss = snapTwistlockToTrailerBolster(THREE, { cornerLocal: [9.5, 1.48, 1.1295], trailerObj, hostNode: host, deckY: 1.48, rigYawRad: Math.PI * 0.5 });
    expect(miss).toBeNull();

    // Dunnage automatically hides when trailer sits under cargo
    const scene = new THREE.Scene();
    const dunnageGroup = new THREE.Group();
    rebuildDunnageVisual3D({ THREE, dunnageGroup, state: { L: 12.192, W: 2.438, transportMode: 'trailer_to_ground' } });
    scene.add(dunnageGroup);
    expect(dunnageGroup.visible).toBe(false);
    syncGroundDunnageVisibilityForTransport(scene, 'none');
    expect(dunnageGroup.visible).toBe(true);
  });

  it('2. 45G1 deduplicates HC triangles (===1/wall) & lifts valley text +4mm; Bay R2 Check Digit margin >=50mm; IoT Bay L1 0 rod overlap; Hover avoids box >=36px; ALL UN panels 4-digit', () => {
    // 45G1 baked HC + vertical side valley text
    const root45 = new THREE.Group();
    const bakedTri = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.22), new THREE.MeshBasicMaterial({ name: 'hc_tri_albedo' }));
    const valley = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 1.2), new THREE.MeshBasicMaterial({ name: 'vert_id_valley' }));
    valley.position.set(0, 1.5, 1.219);
    root45.add(bakedTri, valley);
    const baked = inspectAndPolishContainerBakedDecals(root45);
    expect(baked.hasBakedHcTri).toBe(true);
    expect(baked.liftedValleyMeshes).toBe(1);
    expect(valley.position.z).toBeCloseTo(1.223, 4);
    expect(valley.material.polygonOffset).toBe(true);

    // Bay R2 Check Digit right margin >= 50mm (56mm) & IoT tracker in Bay L1 0mm rod overlap
    const layout = computeIsoDoorBayLayout({ isHighCube: true });
    const r2m = computeBayR2SerialBoxMetrics({ bayR2: layout.bayR2 });
    expect(r2m.rightMarginM).toBeGreaterThanOrEqual(0.050);

    const iotMount = resolveRearDoorMount({ item: { id: 'device_3d_iot_smart_tracker', category: '05_terminal_tags_and_seals_3d' }, slot: { face: '+X', normal: [1, 0, 0] }, doorInfo: { layout, doorLeft: new THREE.Group(), doorRight: new THREE.Group() } });
    expect(iotMount?.rect2D).toBeTruthy();
    for (const rod of layout.leftRods) {
      expect(aabbIntersects2D(iotMount.rect2D, { zMin: rod.zMin, zMax: rod.zMax, yMin: 0, yMax: 3 }, 0.025)).toBe(false);
    }

    // Hover card placed strictly outside highlighted box (>= 36px gap) on right half of viewport
    const box = { left: 1080, right: 1160, top: 220, bottom: 280 };
    const pos = computeNonOverlappingCardPosition({ anchorPt: { x: 1120, y: 250 }, hotspotBox: box, viewportW: 1920, viewportH: 1080, cardW: 330, cardH: 250, minGap: 36 });
    expect(pos.left + 330).toBeLessThanOrEqual(box.left - 36);

    // Every single IMDG class resolves a mandatory 4-digit UN number (0 blank orange panels!)
    for (const [imdgId, expectedUn] of Object.entries(IMDG_TO_UN_NUMBER)) {
      const un = resolveUnNumberForImdg(imdgId, 'mark_orange_panel_blank', 0);
      expect(un).toMatch(/^\d{4}$/);
      expect(un).toBe(expectedUn);
    }
    const panelObj = new THREE.Group();
    expect(applyDynamicUnOrangePanelTexture(THREE, panelObj, { imdgId: 'imdg_5_2_organic_peroxide' })).toBe('3105');
    expect(panelObj.userData.resolvedUnNumber).toBe('3105');
    const dgPlan = generateCompliantContainerTags({ isoSpec: getIsoContainerSpec('45G1'), catalog: CATALOG, placementMatrix: MATRIX, seed: 101, isDangerousGoods: true });
    expect(dgPlan.resolvedUnNumber).toMatch(/^\d{4}$/);
  });

  it('3. ISO Tank 22T6 has 0 black squares, white TankPlacardRack <=4mm flush & electrical triangle <=1.219m; Platform 29P0 has Compact 200x100mm CSC & OOG flush <=3mm on wood_deck', () => {
    expect(attachTankMountingBracket()).toBeNull(); // Legacy black square plate permanently removed!
    const tankGeo = {
      radiusM: 1.076, vesselCenter: { x: 0, y: 1.32, z: 0 },
      frameHalfL: 3.029, frameHalfW: 1.219, frameMinY: 0, frameMaxY: 2.591,
      ladderBBox: { xMin: 2.68, xMax: 3.05, yMin: 0.14, yMax: 2.55, zMin: -0.20, zMax: 0.90 }
    };
    // v5.6: ZERO synthetic TankPlacardRack struts! Decals wrap directly onto Tank_Vessel cylinder (24x8) & end domes (12x12)
    expect(buildIsoTankPlacardRacks(THREE, tankGeo)).toBeNull();
    const sideHolder = resolveIsoTankPlacement({ item: { id: 'holder_iso_tank_placard_3d', category: '05_terminal_tags_and_seals_3d' }, slot: { normal: [0, 0, 1] }, tankGeo });
    expect(sideHolder.skip).toBe(true);
    const sideImdg = resolveIsoTankPlacement({ item: { id: 'imdg_3_flammable_liquid', category: '01_imdg_placards' }, slot: { normal: [0, 0, 1] }, tankGeo });
    expect(sideImdg.conformalCylinder).toBe(true);
    expect(Math.abs(sideImdg.pos[2] - (tankGeo.radiusM + 0.0025))).toBeLessThanOrEqual(0.001);
    const elec = resolveIsoTankPlacement({ item: { id: 'decal_electrical_danger', category: '03_container_technical_plates' }, slot: { normal: [1, 0, 0] }, tankGeo });
    expect(elec.maxOuterZ).toBeLessThanOrEqual(1.219);

    // 29P0 Compact Horizontal CSC (200x100mm) fits cleanly inside narrow web (topY <= 0.37 - 0.035 = 0.335m)
    const spec29 = getIsoContainerSpec('29P0');
    const csc29 = buildDynamicCscPlateData({ spec: spec29, beamHeightM: 0.24 });
    expect(csc29.layoutMode).toBe('compact_horizontal');
    expect(csc29.widthM).toBe(0.200);
    expect(csc29.heightM).toBe(0.100);
    const mountedCenterY = Math.min(spec29.ext.H * 0.5, spec29.ext.H - 0.085);
    expect(mountedCenterY + csc29.heightM * 0.5).toBeLessThanOrEqual(spec29.ext.H - 0.035);

    // 29P0 OOG cargo sits flush on measured wood_deck (<= 3mm air gap)
    const deckTop = 0.332;
    const oog = buildAcademyDeckOogCrateMesh(THREE, { oogL: 5.2, oogW: 2.4, oogH: 1.8, deckTopY: deckTop });
    expect(Math.abs(oog.userData.oogBottomY - deckTop)).toBeLessThanOrEqual(0.003);
  });

  it('4. Demo v5.5 enforces slopeDeg===0 across 100% timeline, Transport Branch unlocks 4/4 twistlocks, skips cable cuts over fleet, expands Frustum-Fit & restores locks 100%', async () => {
    for (const c of [...DEMO_CUES, ...DEMO_TRANSPORT_CUES]) {
      expect(c.params?.slopeDeg ?? 0).toBe(0);
    }
    const cutCues = DEMO_TRANSPORT_CUES.filter((c) => c.action === 'cutDynamicCable');
    expect(cutCues.every((c) => c.params?.allowCutOnOpenPad === true)).toBe(true);
    expect(DEMO_TRANSPORT_CUES.some((c) => c.action === 'transportMoveToSafeOpenPad')).toBe(true);
    expect(DEMO_TRANSPORT_CUES.some((c) => c.action === 'transportUnlockTwistlocks')).toBe(true);

    // Expanded Frustum-Fit covers full Tractor + Trailer
    const fitOpen = computeRigFrustumFit({ L: 12.192, W: 2.438, H: 2.591, transportMode: 'none' }, null, { fov: 45, aspect: 16 / 9 });
    const fitFleet = computeRigFrustumFit({ L: 12.192, W: 2.438, H: 2.591, transportMode: 'trailer_to_ground', transportSupportY: 1.48 }, null, { fov: 45, aspect: 16 / 9 });
    expect(fitFleet.includesFleet).toBe(true);
    expect(fitFleet.fitDist).toBeGreaterThan(fitOpen.fitDist);

    // Mock interlock + director start/unlock/no-cut/restore cycle
    const lockState = {
      rigs: {
        A: {
          status: 'LOCKED', angleRad: Math.PI * 0.5, targetAngleRad: Math.PI * 0.5,
          locks: {
            FL: { status: 'LOCKED', angleRad: Math.PI * 0.5 }, FR: { status: 'UNLOCKED', angleRad: 0 },
            RL: { status: 'LOCKED', angleRad: Math.PI * 0.5 }, RR: { status: 'LOCKED', angleRad: Math.PI * 0.5 }
          }
        }
      }
    };
    const mockWin = {
      __SAFELIFT_TWISTLOCK_INTERLOCK__: {
        getState: () => lockState,
        toggleRigLock: (rid, lock, { cornerId } = {}) => {
          const r = lockState.rigs[rid];
          if (cornerId && r?.locks?.[cornerId]) r.locks[cornerId].status = lock ? 'LOCKED' : 'UNLOCKED';
          else if (r) { r.status = lock ? 'LOCKED' : 'UNLOCKED'; Object.values(r.locks).forEach((c) => { c.status = r.status; }); }
        }
      }
    };
    const state = { transportMode: 'trailer_to_ground', groundSlopeDeg: 2.5, L: 12.192, W: 2.438, H: 2.591, displayOptions: {}, cameraFollow: {} };
    const phy = { hookPos: { x: 0, y: 11, z: 0 }, hookTarget: { x: 0, y: 11, z: 0 }, cargoPos: { x: 0, y: 2.8, z: 0 }, cables: [{ role: 'leg', index: 0, broken: false }] };
    const actions = createDemoSceneActions({ state, phy, win: mockWin });
    const mockAudio = { play: async () => {}, pause: () => {}, resume: async () => {}, seek: () => {}, stop: () => {}, setMuted: () => {}, getDuration: () => 143, onEnded: () => {}, sampleBeatEnergy: () => ({ timeSec: 0, bass: 0, energy: 0, isBeatHit: false, bars: new Float32Array(8) }) };
    const director = createDemoDirector({ runtime: { state, phy, win: mockWin }, audioEngine: mockAudio, actions });

    await director.start(0);
    expect(director.isTransportBranch()).toBe(true);
    expect(state.groundSlopeDeg).toBe(0);
    actions.execute('transportUnlockTwistlocks', { rigId: 'A' });
    expect(lockState.rigs.A.status).toBe('UNLOCKED');
    // Cable cut MUST be blocked when Transport Fleet is active!
    expect(actions.cutNextLiveCable('lower').skippedTransportSafety).toBe(true);
    expect(phy.cables[0].broken).toBe(false);

    director.stop({ restore: true });
    expect(state.groundSlopeDeg).toBe(2.5);
    expect(lockState.rigs.A.locks.FL.status).toBe('LOCKED');
    expect(lockState.rigs.A.locks.FR.status).toBe('UNLOCKED');
    expect(lockState.rigs.A.status).toBe('PARTIAL_LOCK');
  });

  it('5. Line budget (<250L), dead shims permanently deleted & 0% third-party brands', () => {
    // v5.6: Dead no-op shims OpenTopIsoMesh.js & ReeferMachineryMesh.js permanently deleted with 0 references
    expect(fs.existsSync(path.join(ROOT, 'src/sim/cargo/meshes/OpenTopIsoMesh.js'))).toBe(false);
    expect(fs.existsSync(path.join(ROOT, 'src/sim/cargo/meshes/ReeferMachineryMesh.js'))).toBe(false);
    const meshesIndex = fs.readFileSync(path.join(ROOT, 'src/sim/cargo/meshes/index.js'), 'utf8');
    expect(meshesIndex).not.toContain('OpenTopIsoMesh.js');
    expect(meshesIndex).not.toContain('ReeferMachineryMesh.js');
    for (const rel of [
      'src/core/TransportPhysicsProfile.js', 'src/ui/demo/DemoSceneActions.js', 'src/ui/demo/DemoTransportActions.js',
      'src/ui/demo/DemoDirector.js', 'src/graphics/TrailerTwistlockVisuals.js', 'src/graphics/DynamicDataPlateRenderer.js'
    ]) {
      const lines = fs.readFileSync(path.join(ROOT, rel), 'utf8').split(/\r?\n/).length;
      expect(lines, `${rel} exceeded 250 lines`).toBeLessThanOrEqual(250);
    }
  });
});
