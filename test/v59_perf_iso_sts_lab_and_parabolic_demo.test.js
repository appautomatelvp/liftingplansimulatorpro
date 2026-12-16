// @purpose: Golden Tests v5.9 kiểm chứng 60 FPS STS (Singleton PBR <2ms, Lazy Build, shadowCasters<=85, Idle Sleep, xóa 3 file v5.7), ISO .glb thật Tab 3 & Demo Parabol 5 pha + STS Dock/Release
import fs from 'node:fs';
import path from 'node:path';
import { describe, it, expect } from 'vitest';
import { STS_PBR_TEXTURE_SPEC } from '../src/graphics/sts/StsPbrTextures.js';
import { createStsPbrMaterialSet, disposeStsPbrMaterialSet, getStsPbrMaterialCacheStats } from '../src/graphics/sts/StsPbrMaterials.js';
import { createStsFleetSuite } from '../src/graphics/sts/StsSuiteAssembler.js';
import {
  getCompatibleIsoOptionsForSts, resolveAutoSyncedIsoCode, resolveSlotPaintHex
} from '../src/core/sts/StsIsoCargoCatalogHelper.js';
import { buildStsLabToAppUrl } from '../src/academy/academy_sts_lab_ui.js';
import {
  sampleParabolicCraneCycle, sampleStsSpreaderDockSequence, sampleStsSpreaderReleaseSequence
} from '../src/core/DemoCraneMotionProfile.js';
import { createDemoSmoothTransitions } from '../src/ui/demo/DemoSmoothTransitions.js';
import { executeTransportDemoAction } from '../src/ui/demo/DemoTransportActions.js';
import { DEMO_CUES, DEMO_TRAILER_TO_TRAILER_CUES } from '../src/ui/demo/DemoTimelineScript.js';

const ROOT = process.cwd();
const FORBIDDEN_BRANDS = /\b(Liebherr|LTM\s*1200|LR\s*1300|Bromma|Stinis|ZPMC|Modulift|Crosby|Carrier|Thermo\s*King|Kato|Maersk|CMA\s*CGM|COSCO|Evergreen|Hapag[\s-]?Lloyd|Helac|Harting)\b/i;

describe('SafeLift3D v5.9 — 60 FPS STS Perf, Real ISO .glb Tab 3 & Realistic Parabolic + STS Demo', () => {
  it('1. Purges 3 redundant v5.7 files, enforces 256x256/3-oct PBR Singleton (<2ms 2nd call), Lazy Build & shadowCasters<=85', () => {
    for (const rel of [
      'src/graphics/StsSpreaderArticulation.js',
      'src/graphics/StsSpreaderMainFrameHelper.js',
      'src/graphics/StsSpreaderPartsHelper.js'
    ]) {
      expect(fs.existsSync(path.join(ROOT, rel)), `${rel} must be deleted`).toBe(false);
    }

    expect(STS_PBR_TEXTURE_SPEC.size).toBe(256);
    expect(STS_PBR_TEXTURE_SPEC.octaves).toBe(3);

    const suite = createStsFleetSuite({ fleet: 'twin_sts', mode: '40ft' });
    expect(suite.getBuiltFamilies()).toEqual(['twin_sts']);
    expect(suite.parts.singleSpreader).toBeNull();
    expect(suite.parts.tandemLeft).toBeNull();
    expect(suite.parts.cargoBeam).toBeNull();

    const t0 = performance.now();
    const cachedMats = createStsPbrMaterialSet();
    const elapsedMs = performance.now() - t0;
    expect(cachedMats).toBe(suite.mats);
    expect(elapsedMs).toBeLessThan(2.0);
    expect(getStsPbrMaterialCacheStats().warm).toBe(true);

    for (const f of ['twin_sts', 'single_sts', 'tandem_sts', 'ohf', 'hook_beam', 'headblock']) {
      suite.setState({ fleet: f }, true);
      const casters = suite.getActiveShadowCasterCount();
      expect(casters, `${f} shadowCasters=${casters} must be <= 85`).toBeLessThanOrEqual(85);
    }

    const labSrc = fs.readFileSync(path.join(ROOT, 'src/academy/academy_sts_lab.js'), 'utf8');
    expect(labSrc).toContain('IDLE_SLEEP_MS');
    expect(labSrc).toContain('idleSleeping');
    expect(labSrc).toContain('1.5');
    const uiSrc = fs.readFileSync(path.join(ROOT, 'src/academy/academy_sts_lab_ui.js'), 'utf8');
    expect(uiSrc).toContain('fcHash');

    disposeStsPbrMaterialSet(cachedMats);
    suite.dispose({ force: true });
  });

  it('2. Mounts real IsoContainerGlbLoader (.glb v8.0) in Tab 3 with 10+ ISO codes, family auto-sync, WCAG 2.1 paint & URL handoff', () => {
    const cargoSrc = fs.readFileSync(path.join(ROOT, 'src/academy/academy_sts_lab_cargo.js'), 'utf8');
    expect(cargoSrc).toContain('loadIsoContainerGlb');
    expect(cargoSrc).toContain('attachMaritimeTagsToContainer');
    expect(cargoSrc).toContain('applyContainerPaintAndContrast');
    expect(cargoSrc).toContain('requestToken');
    expect(cargoSrc).not.toContain('makeContainerBox');

    const opts20 = getCompatibleIsoOptionsForSts('twin_sts', '20ft').map((o) => o.isoCode);
    const opts40 = getCompatibleIsoOptionsForSts('twin_sts', '40ft').map((o) => o.isoCode);
    const opts45 = getCompatibleIsoOptionsForSts('twin_sts', '45ft').map((o) => o.isoCode);
    for (const c of ['22G1', '22R1', '22T6', '28U1']) expect(opts20).toContain(c);
    for (const c of ['42G1', '45G1', '45R1', '42U1', '42P3', '4EG1']) expect(opts40).toContain(c);
    for (const c of ['L5G1', 'L5R1', 'L5P3', 'LEG1']) expect(opts45).toContain(c);

    expect(resolveAutoSyncedIsoCode('45R1', 'twin_sts', '20ft')).toBe('22R1');
    expect(resolveAutoSyncedIsoCode('22T6', 'twin_sts', '40ft')).toBe('42T6');
    expect(resolveAutoSyncedIsoCode('42G1', 'ohf', '40ft')).toBe('42U1');
    expect(resolveSlotPaintHex({ slotIndex: 0, isoCategory: 'reefer', paintHex: '#8B2620', multiColor: true })).toBeNull();
    expect(resolveSlotPaintHex({ slotIndex: 1, isoCategory: 'dry', paintHex: '#1B3B5F', multiColor: true })).toBe('#1F4D36');

    const url = buildStsLabToAppUrl({ fleet: 'ohf', mode: '40ft', isoCode: '42U1', paintHex: '#8B2620', locked: true, flippers: { FL: 180, FR: 180, RL: 180, RR: 180 } }, 'vi');
    expect(url).toContain('iso=42U1');
    expect(url).toContain('color=%238B2620');
    expect(url).toContain('oog=1');
  });

  it('3. Verifies 100-sample Parabolic Crane Cycle (peak > max+2.5m, creep <=0.40m/s + misalign >=0.08m, rehoist >=+0.25m, seat <=2mm)', () => {
    const pointA = { x: 0, y: 1.45, z: 0 };
    const pointB = { x: 0, y: 1.45, z: 6.2 };
    const samples = [];
    for (let i = 0; i <= 100; i++) {
      samples.push(sampleParabolicCraneCycle(i / 100, { pointA, pointB, arcHeightM: 3.2, cycleDurationSec: 26.0 }));
    }

    const sPeak = samples[34]; // u = 0.34
    expect(sPeak.phase).toBe('parabolic_transfer');
    expect(sPeak.y).toBeGreaterThan(Math.max(pointA.y, pointB.y) + 2.5);
    expect(sPeak.z).toBeGreaterThan(pointA.z + 1.5);
    expect(sPeak.z).toBeLessThan(pointB.z - 1.5);
    expect(Math.abs(sPeak.swayRollDeg)).toBeLessThanOrEqual(2.2);

    const sCreep = samples[68]; // u = 0.68
    expect(Math.abs(sCreep.vyMps)).toBeLessThanOrEqual(0.40);
    expect(Math.hypot(sCreep.offsetX, sCreep.offsetZ)).toBeGreaterThanOrEqual(0.08);
    expect(sCreep.cameraHint).toBe('TWISTLOCK_MACRO');

    const sRehoist = samples[78]; // u = 0.78
    expect(sRehoist.y - sCreep.y).toBeGreaterThanOrEqual(0.25);
    expect(sRehoist.cameraHint).toBe('TWISTLOCK_MACRO');

    const sSeat = samples[100]; // u = 1.00
    expect(Math.abs(sSeat.offsetX)).toBeLessThanOrEqual(0.002);
    expect(Math.abs(sSeat.offsetZ)).toBeLessThanOrEqual(0.002);
    expect(Math.abs(sSeat.y - pointB.y)).toBeLessThanOrEqual(0.002);
    expect(sSeat.seated).toBe(true);
    expect(sSeat.lockTrigger).toBe(true);

    // Continuity check across all 100 samples (no abrupt teleport > 0.45m per 1% step)
    for (let i = 1; i < samples.length; i++) {
      const jump = Math.hypot(samples[i].x - samples[i - 1].x, samples[i].y - samples[i - 1].y, samples[i].z - samples[i - 1].z);
      expect(jump, `Jump at step ${i}`).toBeLessThan(0.45);
    }
  });

  it('4. Verifies STS Spreader Dock (flippers 0°->misalign->rehoist->seat->lock->flippers 180°) & Release (+1.2m clear) in Demo', () => {
    const d0 = sampleStsSpreaderDockSequence(0.20);
    const d1 = sampleStsSpreaderDockSequence(0.48);
    const d2 = sampleStsSpreaderDockSequence(0.75);
    const d3 = sampleStsSpreaderDockSequence(1.00);
    expect(d0.flippersDeg).toBe(0);
    expect(d0.locked).toBe(false);
    expect(Math.hypot(d0.offsetX, d0.offsetZ)).toBeGreaterThanOrEqual(0.08);
    expect(d1.heightAboveRoofM).toBeGreaterThan(0.30);
    expect(d2.offsetX).toBe(0);
    expect(d3.locked).toBe(true);
    expect(d3.flippersDeg).toBe(180);

    const r0 = sampleStsSpreaderReleaseSequence(0.15);
    const r1 = sampleStsSpreaderReleaseSequence(1.00);
    expect(r0.locked).toBe(false);
    expect(r1.heightAboveRoofM).toBeCloseTo(1.20, 2);

    const state = { beamType: 'container_spreader', H: 2.591, stsTwistlocksLocked: false, stsFlippersDown: true };
    const phy = { hookPos: { x: 0, y: 6.0, z: 0 }, hookTarget: { x: 0, y: 6.0, z: 0 }, cargoPos: { x: 0, y: 1.2955, z: 0 } };
    const transitions = createDemoSmoothTransitions({ getState: () => state, getPhy: () => phy, getWin: () => null });
    const dockRes = executeTransportDemoAction('demoStsDockContainer', { durSec: 2.0 }, { state, phy, transitions, win: null });
    expect(dockRes.stsDockStarted).toBe(true);
    for (let i = 0; i < 180; i++) transitions.step(1 / 60);
    expect(state.stsTwistlocksLocked).toBe(true);
    expect(state.stsFlippersDown).toBe(false);
    const dockedHookY = phy.hookTarget.y;
    expect(dockedHookY).toBeCloseTo(3.151, 1);

    const relRes = executeTransportDemoAction('demoStsReleaseSpreader', { durSec: 1.5 }, { state, phy, transitions, win: null });
    expect(relRes.stsReleaseStarted).toBe(true);
    for (let i = 0; i < 120; i++) transitions.step(1 / 60);
    expect(state.stsTwistlocksLocked).toBe(false);
    expect(phy.hookTarget.y).toBeGreaterThan(dockedHookY + 1.1);

    expect(DEMO_CUES.some((c) => c.action === 'demoParabolicLiftAndSeat')).toBe(true);
    expect(DEMO_TRAILER_TO_TRAILER_CUES.some((c) => c.action === 'transportParabolicTransferCycle')).toBe(true);
  });

  it('5. Enforces Physics Quarantine, <250L budget & 0% third-party brands across all v5.9 modules', () => {
    for (const coreRel of ['src/core/DemoCraneMotionProfile.js', 'src/core/sts/StsIsoCargoCatalogHelper.js']) {
      const src = fs.readFileSync(path.join(ROOT, coreRel), 'utf8');
      expect(src).not.toMatch(/from\s+['"]three['"]|window\.|document\./);
    }

    const v59Files = [
      'src/core/DemoCraneMotionProfile.js',
      'src/core/sts/StsIsoCargoCatalogHelper.js',
      'src/graphics/sts/StsPbrTextures.js',
      'src/graphics/sts/StsPbrMaterials.js',
      'src/graphics/sts/StsGeometryPrimitives.js',
      'src/graphics/sts/StsHeadblockBuilder.js',
      'src/graphics/sts/StsSpreaderArmsHelper.js',
      'src/graphics/sts/StsSuiteLazyFactory.js',
      'src/graphics/sts/StsSuiteAssembler.js',
      'src/sim/cargo/meshes/StsSpreaderMeshBuilder.js',
      'src/academy/academy_sts_lab.js',
      'src/academy/academy_sts_lab_cargo.js',
      'src/academy/academy_sts_lab_render.js',
      'src/academy/academy_sts_lab_ui.js',
      'src/ui/demo/DemoStsAndParabolicRunner.js',
      'src/ui/demo/DemoSmoothTransitions.js',
      'src/ui/demo/DemoTransportActions.js',
      'src/ui/demo/DemoTransportTimeline.js',
      'src/ui/demo/DemoTimelineScript.js',
      'src/ui/demo/DemoSceneActions.js',
      'src/ui/demo/DemoDirector.js'
    ];
    for (const rel of v59Files) {
      const src = fs.readFileSync(path.join(ROOT, rel), 'utf8');
      const lines = src.split(/\r?\n/).length;
      expect(lines, `${rel} exceeded 250 lines (${lines})`).toBeLessThanOrEqual(250);
      expect(src, `Third-party brand found in ${rel}`).not.toMatch(FORBIDDEN_BRANDS);
    }
  });
});
