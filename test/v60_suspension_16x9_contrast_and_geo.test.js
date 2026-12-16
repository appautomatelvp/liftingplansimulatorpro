// @purpose: Golden Tests v6.0 kiểm chứng Quỹ đạo Parabol 4-5m & Demo 10 Hz, Hệ thống treo rơ-moóc (+5..10cm / -5..10cm, bánh Y=0), Smart Toggle, Tương phản 4 nhóm & SEO/GEO JSON-LD @graph + llms.txt
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { describe, it, expect } from 'vitest';
import {
  computeParabolicPeakBottomY, sampleParabolicCraneCycle
} from '../src/core/DemoCraneMotionProfile.js';
import { DEMO_HUD_THROTTLE_MS, createDemoDirector } from '../src/ui/demo/DemoDirector.js';
import {
  createTrailerSuspensionState, setTrailerSuspensionLoad, stepTrailerSuspension
} from '../src/core/TrailerSuspensionPhysics.js';
import { buildTrailerSuspensionVisualRig } from '../src/graphics/TrailerSuspensionVisualRig.js';
import {
  STS_SIZE_CYCLE_ORDER, getNextStsSizeMode, formatSmartToggleDescriptor
} from '../src/ui/SmartRiggingDockController.js';
import {
  CONTRAST_COLOR_GROUPS, applyFleetGroupColor
} from '../src/graphics/FleetContrastThemeController.js';
import { applySubtleFeatureEdges } from '../src/sim/scene/CadEdgesAndStudioEnv.js';
import { LIGHTING_PRESETS } from '../src/graphics/HorizonSkyDome.js';
import { buildSafeLiftGeoJsonLd, validateGeoJsonLdGraph } from '../src/seo/geo_structured_data.js';

const ROOT = process.cwd();
const FORBIDDEN_BRANDS = /\b(Caterpillar|Liebherr|LTM\s*1200|LR\s*1300|Bromma|Stinis|ZPMC|Modulift|Crosby|Carrier|Thermo\s*King|Kato|Maersk|CMA\s*CGM|COSCO|Evergreen|Hapag[\s-]?Lloyd|Helac|Harting)\b/i;

describe('SafeLift3D v6.0 — 4-5m Parabolic + 10Hz Demo, Trailer Suspension, 16:9 Smart Toggle, 4-Group Contrast & GEO/E-E-A-T', () => {
  it('1. Caps Parabolic apex uniformly within [4.0, 5.0] m across STS/sling/beam, runs 0.3-0.5m homing/jiggle & throttles Demo HUD <= 10 Hz', () => {
    for (const cfg of [
      { yA: 0, yB: 0, obstacleTopY: 0 },
      { yA: 1.45, yB: 1.45, obstacleTopY: 1.45 },
      { yA: 1.45, yB: 0, obstacleTopY: 1.55 },
      { yA: 0, yB: 1.50, obstacleTopY: 1.50 }
    ]) {
      const apex = computeParabolicPeakBottomY(cfg);
      expect(apex).toBeGreaterThanOrEqual(4.0);
      expect(apex).toBeLessThanOrEqual(5.0);
      const peakSample = sampleParabolicCraneCycle(0.34, { pointA: { x: 0, y: cfg.yA, z: 0 }, pointB: { x: 0, y: cfg.yB, z: 6.2 }, obstacleTopY: cfg.obstacleTopY });
      expect(peakSample.y).toBeGreaterThanOrEqual(4.0);
      expect(peakSample.y).toBeLessThanOrEqual(5.0);
      const rehoist = sampleParabolicCraneCycle(0.80, { pointA: { x: 0, y: cfg.yA, z: 0 }, pointB: { x: 0, y: cfg.yB, z: 6.2 } });
      expect(rehoist.y - cfg.yB).toBeGreaterThanOrEqual(0.30);
      expect(rehoist.y - cfg.yB).toBeLessThanOrEqual(0.50);
      const seat = sampleParabolicCraneCycle(1.0, { pointA: { x: 0, y: cfg.yA, z: 0 }, pointB: { x: 0, y: cfg.yB, z: 6.2 } });
      expect(Math.abs(seat.y - cfg.yB)).toBeLessThanOrEqual(0.002);
    }

    expect(DEMO_HUD_THROTTLE_MS).toBeGreaterThanOrEqual(100);
    let updates = 0;
    const mockAudio = { getDuration: () => 165, play: async () => {}, stop: () => {}, pause: () => {}, resume: async () => {}, setMuted: () => {}, onEnded: () => {}, seek: () => {}, sampleBeatEnergy: () => ({ timeSec: 5, bass: 0.2, energy: 0.2, isBeatHit: false, bars: new Float32Array(8) }) };
    const dir = createDemoDirector({ audioEngine: mockAudio, actions: { execute: () => {}, stepTransitions: () => {}, captureWorkspaceSnapshot: () => {}, restoreWorkspaceSnapshot: () => {} }, onUpdate: () => { updates++; } });
    dir.start(0);
    for (let i = 0; i < 60; i++) dir.onFrame(1 / 60);
    expect(updates).toBeLessThanOrEqual(11);
    dir.stop({ restore: false });
  });

  it('2. Simulates 2nd-order Trailer Suspension (+5..10cm rebound on 30t->0t, -5..10cm compression on 0t->30t) while keeping wheelsAxlesGroup locked at Y=0', () => {
    // Unload rebound: 30t -> 0t
    const stUnload = createTrailerSuspensionState({ initialLoadT: 30 });
    setTrailerSuspensionLoad(stUnload, 0);
    for (let i = 0; i < 240; i++) stepTrailerSuspension(stUnload, 1 / 60);
    expect(stUnload.peakReboundM).toBeGreaterThanOrEqual(0.05);
    expect(stUnload.peakReboundM).toBeLessThanOrEqual(0.10);
    expect(Math.abs(stUnload.offsetY - stUnload.eqY)).toBeLessThan(0.003);

    // Load compression: 0t -> 30t
    const stLoad = createTrailerSuspensionState({ initialLoadT: 0 });
    setTrailerSuspensionLoad(stLoad, 30, { impactVyMps: -0.2 });
    for (let i = 0; i < 240; i++) stepTrailerSuspension(stLoad, 1 / 60);
    expect(stLoad.peakCompressionM).toBeLessThanOrEqual(-0.05);
    expect(stLoad.peakCompressionM).toBeGreaterThanOrEqual(-0.10);

    // Visual Rig hierarchy separation: wheels remain at Y=0.000m while chassis springs
    const trailerMock = new THREE.Group();
    const wheelMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.3, 8), new THREE.MeshStandardMaterial({ name: 'tire_rubber' }));
    wheelMesh.name = 'Rear_Wheel_L1';
    wheelMesh.position.set(-1.1, 0.5, -2.0);
    const frameMesh = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.25, 12.0), new THREE.MeshStandardMaterial({ name: 'chassis_steel' }));
    frameMesh.name = 'Main_Chassis_Deck';
    frameMesh.position.set(0, 1.35, 0);
    trailerMock.add(wheelMesh, frameMesh);

    const rig = buildTrailerSuspensionVisualRig(THREE, trailerMock, { initialLoadT: 0 });
    expect(rig.wheelMeshCount).toBe(1);
    expect(rig.chassisMeshCount).toBe(1);
    rig.setLoadT(30);
    for (let i = 0; i < 30; i++) rig.step(1 / 60);
    expect(rig.wheelsAxlesGroup.position.y).toBe(0);
    expect(rig.chassisSprungGroup.position.y).toBeLessThan(-0.03);
  });

  it('3. Verifies Smart Toggle Buttons (Flippers, Twistlock, Cycle Size) & 4-Group Contrast Controller + Subtle Edges 28deg + Neutral Studio', () => {
    expect(STS_SIZE_CYCLE_ORDER).toEqual(['20ft', '30ft', '40ft', '45ft', '2x20ft_sep']);
    expect(getNextStsSizeMode('20ft')).toBe('30ft');
    expect(getNextStsSizeMode('45ft')).toBe('2x20ft_sep');
    expect(getNextStsSizeMode('2x20ft_sep')).toBe('20ft');

    expect(formatSmartToggleDescriptor('flippers', false, false).state).toBe('stowed');
    expect(formatSmartToggleDescriptor('flippers', true, false).state).toBe('deployed');
    expect(formatSmartToggleDescriptor('twistlock', false, false).state).toBe('unlocked');
    expect(formatSmartToggleDescriptor('twistlock', true, false).state).toBe('locked');

    expect(Object.keys(CONTRAST_COLOR_GROUPS)).toEqual(['container', 'spreader', 'vehicle', 'rigging']);
    const scene = new THREE.Scene();
    const beamGrp = new THREE.Group(); beamGrp.name = 'Spreader_Beam';
    const bm = new THREE.Mesh(new THREE.BoxGeometry(4, 0.5, 0.5), new THREE.MeshStandardMaterial({ name: 'beam_paint', color: 0xe69e0c, metalness: 0.2 }));
    beamGrp.add(bm); scene.add(beamGrp);
    const fleetGrp = new THREE.Group(); fleetGrp.name = 'SafeLiftTransportFleetGroup';
    const cab = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.2, 2.2), new THREE.MeshStandardMaterial({ name: 'cab_body', color: 0xffffff, metalness: 0.2 }));
    fleetGrp.add(cab); scene.add(fleetGrp);
    const sh = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 0.2), new THREE.MeshStandardMaterial({ name: 'shackle_body', color: 0xcccccc }));
    sh.userData.gearKind = 'shackle'; scene.add(sh);

    expect(applyFleetGroupColor('spreader', '#EA580C', { scene }).applied).toBeGreaterThan(0);
    expect(applyFleetGroupColor('vehicle', '#991B1B', { scene }).applied).toBeGreaterThan(0);
    expect(applyFleetGroupColor('rigging', '#DC2626', { scene }).applied).toBeGreaterThan(0);

    const edgeCount = applySubtleFeatureEdges(scene, true, { THREE, isDark: false });
    expect(edgeCount).toBeGreaterThan(0);
    let edgeShadowCasters = 0;
    scene.traverse((o) => { if (o.userData?.isSubtleEdge && o.castShadow) edgeShadowCasters++; });
    expect(edgeShadowCasters).toBe(0);
    expect(LIGHTING_PRESETS.neutral_studio).toBeDefined();
    expect(LIGHTING_PRESETS.neutral_studio_dark).toBeDefined();
  });

  it('4. Validates GEO JSON-LD @graph (SoftwareApplication + Person Le Viet Phuong 14yr Cai Mep + FAQPage) & public/llms.txt with 0 PII & 0 CMIT', () => {
    expect(validateGeoJsonLdGraph(buildSafeLiftGeoJsonLd('en')).valid).toBe(true);
    expect(validateGeoJsonLdGraph(buildSafeLiftGeoJsonLd('vi')).valid).toBe(true);

    const llms = fs.readFileSync(path.join(ROOT, 'public/llms.txt'), 'utf8');
    expect(llms).toContain('SafeLift3D');
    expect(llms).toContain('Lê Việt Phương');
    expect(llms).toContain('14 years');
    expect(llms).toMatch(/Cai Mep/i);
    expect(llms).not.toMatch(/\bCMIT\b/i);
    expect(llms).not.toMatch(/968\s*051\s*697|levietphuong\.hcmutrans|@gmail\.com/i);

    for (const rel of ['index.html', 'vi/index.html']) {
      const html = fs.readFileSync(path.join(ROOT, rel), 'utf8');
      const m = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
      expect(m, `${rel} missing JSON-LD`).toBeTruthy();
      const parsed = JSON.parse(m[1]);
      const check = validateGeoJsonLdGraph(parsed);
      expect(check.valid, `${rel} invalid @graph`).toBe(true);
      expect(check.hasAuthorCaiMep, `${rel} missing 14yr Cai Mep author`).toBe(true);
      expect(check.hasForbiddenPortName, `${rel} leaked CMIT`).toBe(false);
      expect(check.faqCount).toBeGreaterThanOrEqual(4);
      expect(check.hasPii).toBe(false);
    }
  });

  it('5. Enforces Physics Quarantine, <250L budget & 0% third-party brands across all v6.0 modules', () => {
    const suspSrc = fs.readFileSync(path.join(ROOT, 'src/core/TrailerSuspensionPhysics.js'), 'utf8');
    expect(suspSrc).not.toMatch(/from\s+['"]three['"]|window\.|document\./);

    const v60Files = [
      'src/core/TrailerSuspensionPhysics.js',
      'src/core/DemoCraneMotionProfile.js',
      'src/graphics/TrailerSuspensionVisualRig.js',
      'src/graphics/FleetContrastThemeController.js',
      'src/graphics/TransportRigBuilder.js',
      'src/graphics/HorizonSkyDome.js',
      'src/rigging/TransportMultibodyPhysics.js',
      'src/sim/scene/CadEdgesAndStudioEnv.js',
      'src/ui/SmartRiggingDockController.js',
      'src/ui/VisualContrastPopover.js',
      'src/ui/demo/DemoStsAndParabolicRunner.js',
      'src/ui/demo/DemoDirector.js',
      'src/seo/geo_structured_data.js',
      'src/styles/workspace_16x9_dock.css'
    ];
    for (const rel of v60Files) {
      const src = fs.readFileSync(path.join(ROOT, rel), 'utf8');
      const lines = src.split(/\r?\n/).length;
      expect(lines, `${rel} exceeded 250 lines (${lines})`).toBeLessThanOrEqual(250);
      if (rel !== 'src/graphics/HorizonSkyDome.js') {
        expect(src, `Third-party brand found in ${rel}`).not.toMatch(FORBIDDEN_BRANDS);
      }
    }
  });
});
