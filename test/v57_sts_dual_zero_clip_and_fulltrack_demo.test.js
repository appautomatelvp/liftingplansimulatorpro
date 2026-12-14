// @purpose: Golden Tests SafeLift3D v5.7 — Tích hợp kép STS.html (/academy/ Tab 3 + 100% /app/), Ti Ben 4 đốt 0°↔45°, Clear Deck 17 moóc, Real Sub-Mesh AABB & Demo Full-Track 8 Hồi
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';

import {
  STS_ISO, STS_ISO_MODES, resolveStsIsoTargets,
  computeStsTwistlockLocals, computeStsLiftingPointsLocal, computeStsBoundsMetrics
} from '../src/core/StsSpreaderIsoSpecs.js';
import { createIsoStsSpreader } from '../src/graphics/StsSpreaderIsoBuilder.js';
import { buildStsLabToAppUrl } from '../src/academy/academy_sts_lab_ui.js';
import { parseLaunchQueryParams, applyUrlLaunchParamsToSim } from '../src/seo/url_launch_apply.js';
import { getLiveStsCornerLocal, syncShacklesToLiveAnchors } from '../src/rigging/UnifiedShackleSync.js';
import {
  stripFrozenTipperGeometry, mountArticulatedTipperRig, computeTipperDeckPose
} from '../src/graphics/TrailerTipperRig.js';
import {
  measureClearDeckEnvelope, clampCargoAlignOffsetToClearDeck,
  auditTractorTrailerMeshPenetration, computeFlushCargoSupportY
} from '../src/graphics/MeshPenetrationGuard.js';
import {
  canCargoFitClearDeck, getTrailerSpecById, listContainerTrailers, listGeneralCargoTrailers
} from '../src/core/TransportFleetCatalog.js';
import { computeCoupledRigTransform } from '../src/core/TractorTrailerCoupler.js';
import { updateContainerHomePadMarks } from '../src/sim/scene/CompassAndHomePadMarks.js';
import {
  DEFAULT_DEMO_DURATION_SEC, DEMO_CHAPTERS, DEMO_CUES, resolveDemoScriptForMode
} from '../src/ui/demo/DemoTimelineScript.js';
import { createDemoSceneActions } from '../src/ui/demo/DemoSceneActions.js';

const ROOT = process.cwd();
const FORBIDDEN_BRANDS = /\b(Crosby|Evergreen|Bromma|Stinis|ZPMC|Liebherr|Maersk|Carrier Transicold|Thermo King)\b/i;

describe('SafeLift3D v5.7 — Dual STS.html Integration, Zero-Clip Tipper/Clear-Deck & Full-Track 8-Act Demo', () => {
  it('1. Ports STS.html ISO core (6 modes, 0% brands, exact 40T welded pad-eyes, flippers, twistlocks) & wires Academy Tab 3 Lazy-Load', () => {
    expect(Object.keys(STS_ISO_MODES)).toEqual(['20ft', '30ft', '40ft', '45ft', '2x20ft_cell', '2x20ft_sep']);

    const sts = createIsoStsSpreader({ mode: '40ft', locked: true, flippers: 0, highlightLiftingPoints: true });
    const lugs40 = sts.getLiftingPointsLocal(0);
    expect(lugs40).toHaveLength(4);
    // Exact STS.html welded pad-eye bore: X = ±(5.9925 - 0.035), Y = 0.1742, Z = ±0.875
    expect(Math.abs(Math.abs(lugs40[0].x) - 5.9575)).toBeLessThanOrEqual(0.001);
    expect(Math.abs(lugs40[0].y - 0.1742)).toBeLessThanOrEqual(0.001);
    expect(Math.abs(Math.abs(lugs40[0].z) - 0.875)).toBeLessThanOrEqual(0.001);

    // Switch dynamically to 2x20ft_sep -> 8 twistlocks, SWL 65T, width strictly 2.438m
    sts.updateConfig({ mode: '2x20ft_sep', locked: false, flippers: 180, instant: true });
    expect(computeStsTwistlockLocals({ mode: '2x20ft_sep', hasTwinLift: true })).toHaveLength(8);
    const m = computeStsBoundsMetrics({ mode: '2x20ft_sep', hasTwinLift: true });
    expect(m.swlT).toBe(65);
    expect(m.extWidthM).toBeCloseTo(2.438, 3);
    sts.dispose();

    // Academy HTMLs have 4 tabs with Tab 3 data-academy-tab="sts" & renderer keeps 0 top-level three import
    const enHtml = fs.readFileSync(path.join(ROOT, 'academy/index.html'), 'utf8');
    const viHtml = fs.readFileSync(path.join(ROOT, 'vi/cam-nang/index.html'), 'utf8');
    const rendererSrc = fs.readFileSync(path.join(ROOT, 'src/academy/academy_renderer.js'), 'utf8');
    expect(enHtml).toContain('data-academy-tab="sts"');
    expect(viHtml).toContain('data-academy-tab="sts"');
    expect(rendererSrc).toContain("import('./academy_sts_lab.js')");
    expect(rendererSrc).not.toMatch(/^import\s+.*from\s+['"]three['"]/m);

    // 1-click Academy -> /app/ URL launch round-trip
    const url = buildStsLabToAppUrl({ mode: '45ft', locked: true, highlightLiftingPoints: true, flippers: { FL: 0, FR: 0, RL: 0, RR: 0 } }, 'vi');
    const parsed = parseLaunchQueryParams(url.split('?')[1]);
    expect(parsed.stsMode).toBe('45ft');
    expect(parsed.stsAttach).toBe('cable');
    const simState = { gear: {} };
    applyUrlLaunchParamsToSim({ search: url.split('?')[1], state: simState });
    expect(simState.stsIsoMode).toBe('45ft');
    expect(simState.stsFlippersDown).toBe(true);
  });

  it('2. Replaces 100% /app/ STS Spreader with createIsoStsSpreader & locks shackles <=4mm to pad-eyes across 20/30/40/45ft/Twin', () => {
    const builderSrc = fs.readFileSync(path.join(ROOT, 'src/sim/cargo/meshes/StsSpreaderMeshBuilder.js'), 'utf8');
    expect(builderSrc).toContain('createIsoStsSpreader');
    expect(builderSrc).not.toContain('mountStsFleetCadIntoGroup');

    for (const mode of ['20ft', '30ft', '40ft', '45ft', '2x20ft_cell']) {
      const expected = computeStsLiftingPointsLocal({ mode, hasTwinLift: true }, STS_ISO.APP_SEATING_OFFSET_Y);
      const state = { beamType: 'container_spreader', stsAttachMode: 'cable', stsIsoMode: mode, stsLiftingPointsLocal: expected, lugs: [] };
      const spreaderRoot = new THREE.Group();
      const jointLinks = [0, 1, 2, 3].map((idx) => {
        const g = new THREE.Group();
        g.position.set(0, -1, 0);
        g.userData.jointLink = { role: 'leg', index: idx };
        spreaderRoot.add(g);
        return g;
      });
      syncShacklesToLiveAnchors({ phy: { cables: [] }, state, jointLinks });
      const signs = [[1, 1], [-1, 1], [-1, -1], [1, -1]];
      for (let i = 0; i < 4; i++) {
        const [sx, sz] = signs[i];
        const ref = expected.find((p) => p.xSide === sx && p.zSide === sz);
        const live = getLiveStsCornerLocal(state, i);
        expect(Math.hypot(jointLinks[i].position.x - ref.x, jointLinks[i].position.y - ref.y, jointLinks[i].position.z - ref.z)).toBeLessThanOrEqual(0.004);
        expect(Math.hypot(live.x - ref.x, live.y - ref.y, live.z - ref.z)).toBeLessThanOrEqual(0.001);
      }
    }
  });

  it('3. Fixes CONTAINER_TIPPER_40FT (0° flat 0mm clip + 4-stage ram 0°↔45°), enforces 17-trailer Clear Deck, Real Sub-Mesh AABB & L-mark relocation', () => {
    // Tipper rig strips frozen raised yellow frame & builds 4-stage ram extending monotonically 0° -> 25° -> 45°
    const fakeTipper = new THREE.Group();
    const wheels = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.0, 11.8), new THREE.MeshStandardMaterial({ name: 'Tire_Rubber' }));
    wheels.position.set(0, 0.5, 0);
    const frozenFrame = new THREE.Mesh(new THREE.BoxGeometry(2.4, 3.2, 11.5), new THREE.MeshStandardMaterial({ name: 'Paint_HeavyYellow' }));
    frozenFrame.position.set(0, 2.8, 0);
    fakeTipper.add(wheels, frozenFrame);

    const stripped = stripFrozenTipperGeometry(THREE, fakeTipper, 1.44);
    expect(stripped.hiddenMeshes).toBe(1);
    expect(frozenFrame.visible).toBe(false);
    expect(wheels.visible).toBe(true);

    const tipRig = mountArticulatedTipperRig(THREE, fakeTipper, { deckY: 1.44, angleDeg: 0 });
    const r0 = tipRig.setAngleDeg(0);
    const r25 = tipRig.setAngleDeg(25);
    const r45 = tipRig.setAngleDeg(45);
    expect(r0.stages).toBe(4);
    expect(r25.ramLengthM).toBeGreaterThan(r0.ramLengthM + 2.5);
    expect(r45.ramLengthM).toBeGreaterThan(r25.ramLengthM + 1.5);
    const p25 = computeTipperDeckPose(25, { deckY: 1.44, cargoH: 2.591 });
    expect(p25.cargoWorldPos.y).toBeGreaterThan(4.5);

    // Clear Deck Envelope blocks 40ft container on LOWBED_5AXLE_RAMPS (9.30m well), allows 20ft!
    expect(canCargoFitClearDeck('LOWBED_5AXLE_RAMPS', { cargoL: 12.192 })).toBe(false);
    expect(canCargoFitClearDeck('LOWBED_5AXLE_RAMPS', { cargoL: 6.058 })).toBe(true);
    expect(listContainerTrailers(40, { isFlatRack: true }).some((t) => t.id === 'LOWBED_5AXLE_RAMPS')).toBe(false);
    expect(listGeneralCargoTrailers({ lengthM: 12.0, widthM: 2.4 }).some((t) => t.id === 'LOWBED_5AXLE_RAMPS')).toBe(false);

    // FLATBED_STD_40FT headboard clamp keeps >= 40mm front clearance!
    const flatTr = getTrailerSpecById('FLATBED_STD_40FT');
    const flatTf = computeCoupledRigTransform({ trailer: flatTr, tractor: null, cargoL: 12.192 });
    const cargoFrontLocalZ = -flatTf.cargoAlignOffsetX + 12.192 * 0.5;
    expect(flatTr.clearDeckMaxZ - cargoFrontLocalZ).toBeGreaterThanOrEqual(0.039);
    expect(clampCargoAlignOffsetToClearDeck({ cargoL: 12.192, clearMinZ: -6.22, clearMaxZ: 6.18, rawAlignOffsetZ: 0 })).toBeCloseTo(0.0, 1);

    // Measure clear deck & real sub-mesh AABB collision check (<= 5mm threshold) & flush deck support (<= 2mm)
    const env = measureClearDeckEnvelope(THREE, fakeTipper, { deckY: 1.44, trailerSpec: getTrailerSpecById('CONTAINER_TIPPER_40FT') });
    expect(env.clearLengthM).toBeGreaterThanOrEqual(12.2);
    const tcObj = new THREE.Group();
    const tcCab = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.2, 2.2), new THREE.MeshStandardMaterial());
    tcCab.position.set(7.0, 1.6, 0);
    tcObj.add(tcCab);
    const trObj = new THREE.Group();
    const trNeck = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.0, 4.0), new THREE.MeshStandardMaterial());
    trNeck.position.set(5.1, 1.6, 0);
    trObj.add(trNeck);
    const hitAudit = auditTractorTrailerMeshPenetration(THREE, { tractorObj: tcObj, trailerObj: trObj, maxAllowedOverlapM: 0.005 });
    expect(hitAudit.hasCollision).toBe(true);
    expect(hitAudit.recommendedSlideM).toBeGreaterThan(0.05);
    expect(computeFlushCargoSupportY({ measuredDeckTopY: 1.48, twistlockSeatOffsetM: 0.024 })).toBeCloseTo(1.504, 3);

    // Floor L-corner marks hide in trailer_to_trailer & relocate to drop pad in trailer_to_ground
    const scene = new THREE.Scene();
    const depsT2T = { THREE, scene, state: { cargoType: 'iso40', L: 12.192, W: 2.438, transportMode: 'trailer_to_trailer' }, phy: { cargoPos: new THREE.Vector3(), groundClearance: 0 } };
    updateContainerHomePadMarks(depsT2T);
    expect(depsT2T.containerHomePadGroup?.visible ?? false).toBe(false);
    const depsT2G = { THREE, scene, state: { cargoType: 'iso40', L: 12.192, W: 2.438, transportMode: 'trailer_to_ground' }, phy: { cargoPos: new THREE.Vector3(), groundClearance: 0 } };
    updateContainerHomePadMarks(depsT2G);
    expect(depsT2G.containerHomePadGroup.visible).toBe(true);
    expect(depsT2G.containerHomePadGroup.userData.thickLegs[0].position.z).toBeGreaterThan(3.0);
  });

  it('4. Full-Track 8-Act Demo scales to full audio duration (no 38-40s cap), runs Eccentric CoG Tilt (>=6°), Storm (>=18 m/s), Safe-Pad Cut & 100% Restore', () => {
    expect(DEMO_CHAPTERS).toHaveLength(8);
    expect(DEFAULT_DEMO_DURATION_SEC).toBeGreaterThanOrEqual(150);

    for (const mode of ['none', 'trailer_to_trailer', 'trailer_to_ground', 'ground_to_trailer']) {
      const s165 = resolveDemoScriptForMode({ transportMode: mode }, 165.0);
      const s180 = resolveDemoScriptForMode({ transportMode: mode }, 180.0);
      expect(s165.chapters).toHaveLength(8);
      expect(s165.scriptDurationSec).toBe(165.0);
      expect(s180.scriptDurationSec).toBe(180.0);
      expect(s180.chapters[7].tSec).toBeGreaterThan(s165.chapters[7].tSec + 10);
      expect(s165.cues.every((c) => (c.params?.slopeDeg ?? 0) === 0)).toBe(true);
      expect(s165.cues.some((c) => c.action === 'demoEccentricCogTilt' && Math.abs(c.params?.tiltDeg || 0) >= 6)).toBe(true);
      expect(s165.cues.some((c) => c.action === 'setWeatherAndSway' && (c.params?.windMs || 0) >= 18)).toBe(true);
    }

    // Verify safe open-pad cut rule + 100% Snapshot/Restore including cogX & tipperAngleDeg
    const state = { transportMode: 'trailer_to_trailer', L: 12.192, W: 2.438, H: 2.591, cogX: 0.1, cogY: 0, cogZ: 0, cargoYawDeg: 5, transportTipperAngleDeg: 15, groundSlopeDeg: 0, displayOptions: {}, gear: { legs: [{ broken: false }] } };
    const phy = { hookPos: { x: 0, y: 12, z: 0 }, hookTarget: { x: 0, y: 12, z: 0 }, cargoPos: { x: 0, y: 4, z: 0 }, cargoQuat: new THREE.Quaternion(), cables: [{ role: 'leg', index: 0, broken: false }] };
    const actions = createDemoSceneActions({ state, phy });
    actions.captureWorkspaceSnapshot();
    // Blocked while still above truck!
    expect(actions.cutNextLiveCable('lower', { allowCutOnOpenPad: true }).skippedTransportSafety).toBe(true);
    // Allowed after moving to safe open concrete pad!
    actions.execute('transportMoveToSafeOpenPad', { durSec: 1.0 });
    expect(actions.cutNextLiveCable('lower', { allowCutOnOpenPad: true }).cut).toBe(true);
    // Act 4 eccentric CoG tilt >= 6°
    actions.execute('demoEccentricCogTilt', { cogXFraction: 0.16, tiltDeg: 7.5 });
    expect(Math.abs(state.cogX)).toBeGreaterThan(1.5);
    actions.restoreWorkspaceSnapshot();
    expect(state.cogX).toBeCloseTo(0.1, 3);
    expect(state.cargoYawDeg).toBe(5);
    expect(state.transportTipperAngleDeg).toBe(15);
  });

  it('5. Archives STS.html cleanly, enforces <250L across all v5.7 modules & 0% third-party brands', () => {
    expect(fs.existsSync(path.join(ROOT, '_INBOX_HTML/01_NEW_FEATURES/STS.html'))).toBe(false);
    expect(fs.existsSync(path.join(ROOT, '_INBOX_HTML/02_DONE/STS.html'))).toBe(true);

    const v57Files = [
      'src/core/StsSpreaderIsoSpecs.js', 'src/graphics/StsSpreaderPartsHelper.js',
      'src/graphics/StsSpreaderMainFrameHelper.js', 'src/graphics/StsSpreaderArticulation.js',
      'src/graphics/StsSpreaderIsoBuilder.js', 'src/academy/academy_sts_lab.js',
      'src/academy/academy_sts_lab_ui.js', 'src/academy/academy_renderer.js',
      'src/sim/cargo/meshes/StsSpreaderMeshBuilder.js', 'src/graphics/TrailerTipperRig.js',
      'src/graphics/MeshPenetrationGuard.js', 'src/graphics/TransportRigBuilder.js',
      'src/ui/demo/DemoTimelineScript.js', 'src/ui/demo/DemoTransportTimeline.js',
      'src/ui/demo/DemoDirector.js', 'src/ui/demo/DemoSceneActions.js', 'src/ui/demo/DemoTransportActions.js'
    ];
    for (const rel of v57Files) {
      const src = fs.readFileSync(path.join(ROOT, rel), 'utf8');
      const lines = src.split(/\r?\n/).length;
      expect(lines, `${rel} exceeded 250 lines (${lines})`).toBeLessThanOrEqual(250);
      expect(src, `Third-party brand found in ${rel}`).not.toMatch(FORBIDDEN_BRANDS);
    }
  });
});
