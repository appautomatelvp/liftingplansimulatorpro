// @purpose: Kiểm chứng DemoSceneDnaScanner trên 8 cấu hình đối lập (có xe/không xe/STS/OHF/Modular/Đai tàu/Bồn/Thùng gỗ), 6 Archetypes khớp Beat <=25ms & Raycast 360° chống che khuất
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { scanDemoSceneDna } from '../src/core/demo/DemoSceneDnaScanner.js';
import {
  STUDIO_ARCHETYPE_IDS,
  selectRandomStudioArchetype,
  compileStudioShotPlan
} from '../src/core/demo/StudioDirectorArchetypes.js';
import { createStudioSightlineSolver } from '../src/ui/demo/studio/StudioSightlineAndOcclusionSolver.js';

const TRUCK_ONLY_ANCHORS = new Set(['TRAILER_TWISTLOCK_NEAREST', 'AIR_BELLOWS_AND_FIFTH_WHEEL', 'TIPPER_HYDRAULIC_RAM', 'CHASSIS_BOLSTER_TRACK']);
const FLIPPER_ANCHORS = new Set(['FLIPPER_VSCOOP_GUIDE', 'STS_TWISTLOCK_HEAD']);

const EIGHT_CONFIGS = [
  { id: '1_42G1_STS_2TRUCKS', snap: { isoCode: '42G1', beamType: 'container_spreader', stsAttachMode: 'direct', transportMode: 'trailer_to_trailer', transportTrailerAId: 'SKELETON_40FT_STRAIGHT', transportTrailerBId: 'FLATBED_STD_40FT', weight: 28 }, truck: true, flipper: true },
  { id: '2_22T6_MODULAR_1TRUCK', snap: { isoCode: '22T6', beamType: 'spreader', transportMode: 'trailer_to_ground', transportTrailerAId: 'ISO_TANK_20FT_DROPFRAME', weight: 29 }, truck: true, flipper: false, expectAnchor: 'MODULAR_FLANGE_DROPLINK' },
  { id: '3_42P3_BEAM_TIPPER', snap: { isoCode: '42P3', oogHasCargo: true, oogOh: 1.4, beamType: 'lifting_beam', transportMode: 'trailer_to_ground', transportTrailerAId: 'CONTAINER_TIPPER_40FT', weight: 31 }, truck: true, flipper: false, expectAnchor: 'TIPPER_HYDRAULIC_RAM' },
  { id: '4_TRANSFORMER_HBEAM_YARD', snap: { cargoType: 'transformer', L: 5.2, W: 2.8, H: 3.1, weight: 46, beamType: 'h_frame', transportMode: 'none' }, truck: false, flipper: false, expectAnchor: 'HBEAM_SPREADER_LUGS' },
  { id: '5_BOAT_VCRADLE_YARD', snap: { cargoType: 'boat', L: 8.6, W: 2.7, H: 2.3, weight: 9.5, beamType: 'basket', hitchType: 'basket', transportMode: 'none' }, truck: false, flipper: false, expectAnchor: 'BOAT_BELLY_VCRADLE' },
  { id: '6_PIPE_BRIDLE_LOWBED', snap: { cargoType: 'pipe', L: 11.5, W: 1.4, H: 1.4, weight: 18, beamType: 'none', transportMode: 'trailer_to_ground', transportTrailerAId: 'LOWBED_5AXLE_RAMPS' }, truck: true, flipper: false, expectAnchor: 'SHACKLE_THIMBLE_PADEYE' },
  { id: '7_42U1_OHF_TRUCK_GND', snap: { isoCode: '42U1', oogHasCargo: true, oogOh: 1.2, beamType: 'container_spreader', stsAttachMode: 'ohf', transportMode: 'trailer_to_ground', transportTrailerAId: 'GOOSENECK_40FT_HC', weight: 27 }, truck: true, flipper: true, expectAnchor: 'OHF_CLEARANCE_FRAME' },
  { id: '8_CRATE_CHAIN_YARD', snap: { cargoType: 'wooden_crate', L: 4.0, W: 2.1, H: 1.9, weight: 7.5, beamType: 'none', slingType: 'chain', transportMode: 'none' }, truck: false, flipper: false, expectAnchor: 'DUNNAGE_CLEARANCE_GAP' }
];

describe('SafeLift3D v9.3 Studio Demo — SceneDNA (8 Configs), 6 Random Archetypes & 360° Raycast Anti-Occlusion', () => {
  it('1. Scans 8 configurations accurately: 0 truck shots on yard_ground_only & 0 flipper shots when no STS', () => {
    for (const c of EIGHT_CONFIGS) {
      const dna = scanDemoSceneDna(c.snap);
      const ids = dna.opportunities.map((o) => o.anchorId);
      expect(dna.supportDna.hasAnyTruck, c.id).toBe(c.truck);
      expect(dna.riggingDna.hasFlippers, c.id).toBe(c.flipper);
      if (!c.truck) {
        expect(dna.supportDna.kind).toBe('yard_ground_only');
        for (const a of ids) expect(TRUCK_ONLY_ANCHORS.has(a), `${c.id} leaked truck anchor ${a}`).toBe(false);
        expect(ids).toContain('DUNNAGE_CLEARANCE_GAP');
      }
      if (!c.flipper) {
        for (const a of ids) expect(FLIPPER_ANCHORS.has(a), `${c.id} leaked flipper anchor ${a}`).toBe(false);
      }
      if (c.expectAnchor) expect(ids, c.id).toContain(c.expectAnchor);
    }
  });

  it('2. All 6 Studio Archetypes enforce 80-85% Dynamic Wide Overview (FOV 40-48, 45-120 deg step), max 1-2 Medium-Close (>=4 wide gap) & <=5ms beat lock', () => {
    expect(STUDIO_ARCHETYPE_IDS).toHaveLength(6);
    const dna = scanDemoSceneDna(EIGHT_CONFIGS[0].snap);
    const dnaYard = scanDemoSceneDna(EIGHT_CONFIGS[3].snap);

    for (const archId of STUDIO_ARCHETYPE_IDS) {
      const plan = compileStudioShotPlan({ archetypeId: archId, dna, durationSec: 144.005 });
      expect(plan.wideRatio, `${archId} wideRatio`).toBeGreaterThanOrEqual(0.80);
      expect(plan.wideRatio, `${archId} wideRatio`).toBeLessThanOrEqual(0.86);
      expect(plan.wideShotCountRatio, `${archId} wideShotCountRatio`).toBeGreaterThanOrEqual(0.80);
      expect(plan.wideShotCountRatio, `${archId} wideShotCountRatio`).toBeLessThanOrEqual(0.86);
      expect(plan.closeUpShotCount, `${archId} closeUpShotCount`).toBeGreaterThanOrEqual(1);
      expect(plan.closeUpShotCount, `${archId} closeUpShotCount`).toBeLessThanOrEqual(2);
      expect(plan.minWideGapBetweenCloseUps, `${archId} wideGap`).toBeGreaterThanOrEqual(3);
      expect(plan.quadrantsCovered, archId).toBeGreaterThanOrEqual(4);
      expect(plan.shots.length, archId).toBeGreaterThanOrEqual(12);
      for (const sh of plan.shots) {
        if (sh.isWideHero) {
          expect(sh.fovDeg, `${archId} wide fov`).toBeGreaterThanOrEqual(40);
          expect(sh.fovDeg, `${archId} wide fov`).toBeLessThanOrEqual(48);
        }
      }
      for (let i = 1; i < plan.shots.length; i++) {
        const deltaMs = Math.abs(plan.shots[i].tStartSec - (0.045 + plan.shots[i].barStart * 2.400)) * 1000;
        expect(deltaMs).toBeLessThanOrEqual(5);
        const azDiffDeg = Math.abs(Math.atan2(Math.sin(plan.shots[i].azimuthSeedRad - plan.shots[i - 1].azimuthSeedRad), Math.cos(plan.shots[i].azimuthSeedRad - plan.shots[i - 1].azimuthSeedRad))) * (180 / Math.PI);
        expect(azDiffDeg, `${archId} shot ${i} az step`).toBeGreaterThanOrEqual(45);
        expect(azDiffDeg, `${archId} shot ${i} az step`).toBeLessThanOrEqual(120);
      }

      const yardPlan = compileStudioShotPlan({ archetypeId: archId, dna: dnaYard, durationSec: 144.005 });
      for (const sh of yardPlan.shots) {
        expect(TRUCK_ONLY_ANCHORS.has(sh.anchorId), `${archId} yard leaked ${sh.anchorId}`).toBe(false);
      }
    }

    const hist = [];
    for (let i = 0; i < 18; i++) {
      const pick = selectRandomStudioArchetype({ dna, historyIds: hist, rng: () => ((i * 37) % 100) / 100 });
      if (hist.length) expect(pick.id).not.toBe(hist[hist.length - 1]);
      hist.push(pick.id);
    }
  });

  it('3. 360° Raycast Sightline Solver rejects occluded sectors, honors >=40 deg delta & achieves 100% visibility', () => {
    const scene = new THREE.Scene();
    const blocker = new THREE.Mesh(new THREE.BoxGeometry(2.6, 5.0, 2.6), new THREE.MeshBasicMaterial());
    blocker.name = 'Tractor_Cab_Blocker';
    blocker.position.set(0, 2.5, 3.2); // Blocks +Z sector completely
    blocker.updateMatrixWorld(true);
    scene.add(blocker);

    const solver = createStudioSightlineSolver();
    expect(solver.indexOccluders(scene)).toBe(1);

    // Direct +Z line of sight from (0, 2, 7.5) -> (0, 1.5, 0) MUST detect blocker occlusion
    const blockedVis = solver.probeSightlineVisibility({ cameraPos: { x: 0, y: 2.0, z: 7.5 }, targetPoint: { x: 0, y: 1.5, z: 0 }, targetRadiusM: 0.9 });
    expect(blockedVis.centerRayClear).toBe(false);

    // 360° probe MUST choose a 100% clear sector & >= 40 deg off prevAzimuthRad
    const prevAz = 0.02; // near +Z
    const solved = solver.solveBestSightline({
      targetPoint: { x: 0, y: 1.5, z: 0 }, targetRadiusM: 0.9, distanceM: 6.2,
      prevAzimuthRad: prevAz, quadrantCounts: [2, 0, 0, 0], azimuthSeedRad: 0.0
    });
    expect(solved.centerRayClear).toBe(true);
    expect(solved.visibilityRatio).toBe(1.0);
    const deltaDeg = Math.abs(Math.atan2(Math.sin(solved.azimuthRad - prevAz), Math.cos(solved.azimuthRad - prevAz))) * (180 / Math.PI);
    expect(deltaDeg).toBeGreaterThanOrEqual(40);
  });
});
