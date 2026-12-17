// @purpose: Unit tests v9.6 kiểm chứng Prewarm/Anti-Cull/DPR>=1.0, Smart Overlay TTL & Đạo diễn Studio 80-85% Bao Quát Toàn Cảnh đảo hướng mượt + Trung Cận >=4.0m
import { describe, it, expect, vi } from 'vitest';
import * as THREE from 'three';
import {
  applyAntiCullAndBounds,
  applyDemoSharpnessLocks,
  restoreDemoSharpnessLocks,
  prepareDemoSceneBeforeStart
} from '../src/ui/demo/choreography/DemoPrewarmAndAntiCull.js';
import {
  resolveOverlayRuleForAction,
  createDemoSmartOverlayScheduler
} from '../src/ui/demo/choreography/DemoSmartOverlayScheduler.js';
import {
  computeFullAssemblyFrustumDistance,
  resolveAdaptiveCinemaProfile,
  createDemoBeatCinemaDirector
} from '../src/ui/demo/choreography/DemoBeatCinemaDirector.js';

describe('SafeLift3D v9.3 — Prewarm, Anti-Cull, Smart Overlay TTL & Studio Beat Cinema Director', () => {
  it('1. DemoPrewarmAndAntiCull disables frustumCulled on STS/Trucks, locks DPR >= 1.0 & compiles shaders once', async () => {
    const scene = new THREE.Scene();
    const stsGroup = new THREE.Group(); stsGroup.name = 'spreaderRootGroup';
    const stsMesh = new THREE.Mesh(new THREE.BoxGeometry(12, 1.2, 2.4), new THREE.MeshBasicMaterial());
    stsMesh.frustumCulled = true;
    const sphereSpy = vi.spyOn(stsMesh.geometry, 'computeBoundingSphere');
    stsGroup.add(stsMesh);

    const truckGroup = new THREE.Group(); truckGroup.name = 'transportRigsRoot';
    const truckMesh = new THREE.Mesh(new THREE.BoxGeometry(14, 1.5, 2.5), new THREE.MeshBasicMaterial());
    truckMesh.frustumCulled = true;
    truckGroup.add(truckMesh);
    scene.add(stsGroup, truckGroup);

    const camera = new THREE.PerspectiveCamera(45, 16 / 9, 0.05, 300);
    let curDpr = 0.65;
    const renderer = { getPixelRatio: () => curDpr, setPixelRatio: vi.fn((v) => { curDpr = v; }), compile: vi.fn() };
    const dprBounds = vi.fn();
    const bloomPass = { threshold: 0.6 };
    const sceneRenderer = { scene, camera, renderer, bloomPass, dprController: { getCeilingDpr: () => 1.5, setBounds: dprBounds } };
    const mockWin = { devicePixelRatio: 1.5, sceneRenderer, spreaderRootGroup: stsGroup };

    const res = await prepareDemoSceneBeforeStart({ scene, camera, renderer, sceneRenderer, win: mockWin, maxWaitMs: 0 });
    expect(res.compiled).toBe(true);
    expect(renderer.compile).toHaveBeenCalledTimes(1);
    expect(stsMesh.frustumCulled).toBe(false);
    expect(truckMesh.frustumCulled).toBe(false);
    expect(sphereSpy).toHaveBeenCalled();
    expect(curDpr).toBeGreaterThanOrEqual(1.0);
    expect(curDpr).toBeLessThanOrEqual(1.25);
    expect(dprBounds).toHaveBeenCalledWith(expect.objectContaining({ minDpr: 1.0, maxDpr: 1.25 }));
    expect(bloomPass.threshold).toBeGreaterThanOrEqual(0.92);
    expect(camera.near).toBeGreaterThanOrEqual(0.2);
    expect(camera.far).toBeGreaterThanOrEqual(650);
    expect(mockWin.__SAFELIFT_DEMO_ACTIVE_NO_REBUILD__).toBe(true);

    restoreDemoSharpnessLocks(res.snap, { renderer, sceneRenderer, camera, win: mockWin });
    expect(curDpr).toBeCloseTo(0.65, 2);
    expect(bloomPass.threshold).toBeCloseTo(0.6, 2);
    expect(mockWin.__SAFELIFT_DEMO_ACTIVE_NO_REBUILD__).toBe(false);
  });

  it('2. DemoSmartOverlayScheduler closes v8.5 popovers, auto-hides single-layer overlays after TTL <= 4.0s & restores v8.5 on Esc', () => {
    const clearSpy = vi.fn(), execSpy = vi.fn(), syncConsolidator = vi.fn(), syncSmartDock = vi.fn();
    const popClass = new Set(['is-open', 'open']);
    const fakeEl = {
      classList: { contains: (c) => popClass.has(c), remove: (...cs) => cs.forEach((c) => popClass.delete(c)), add: (c) => popClass.add(c) },
      setAttribute: vi.fn()
    };
    const fakeDoc = { body: { classList: { toggle: vi.fn() } }, getElementById: (id) => (id === 'sl-lab-popover' ? fakeEl : null), querySelectorAll: () => [fakeEl] };
    const fakeWin = { __SAFELIFT_UI_CONSOLIDATOR__: { sync: syncConsolidator }, __SAFELIFT_SMART_DOCK__: { sync: syncSmartDock } };

    const sched = createDemoSmartOverlayScheduler({ doc: fakeDoc, win: fakeWin, sceneActions: { clearAllTechOverlays: clearSpy, execute: execSpy } });
    const enter = sched.onDemoEnter();
    expect(enter.closedCount).toBeGreaterThanOrEqual(1);
    expect(popClass.has('is-open')).toBe(false);

    const s1 = sched.scheduleForAction('CHECK_LIFT_WEIGHT_FEEL');
    expect(s1.layer).toBe('forces');
    expect(s1.ttlSec).toBeLessThanOrEqual(4.0);
    expect(execSpy).toHaveBeenLastCalledWith('setVisualOverlays', expect.objectContaining({ vectors: true, cog: false, ruler: false }));
    clearSpy.mockClear();
    for (let i = 0; i < 65; i++) sched.step(0.05);
    expect(sched.getState().activeLayer).toBe('none');
    expect(clearSpy).toHaveBeenCalled();

    expect(resolveOverlayRuleForAction('TARGET_APPROACH_MICRO_SEAT').ttlSec).toBe(0);
    sched.scheduleForAction('WIND_GUST_STABILITY');
    expect(sched.getState().activeLayer).toBe('cog');
    sched.scheduleForAction('TARGET_APPROACH_MICRO_SEAT');
    expect(sched.getState().activeLayer).toBe('none');

    sched.onDemoExit();
    expect(syncSmartDock).toHaveBeenCalledTimes(1);
    expect(syncConsolidator).toHaveBeenCalledTimes(1);
  });

  it('3. DemoBeatCinemaDirector adapts to 5 combos, fits full BoundingSphere & quantizes step cuts to Beat', () => {
    const p1 = resolveAdaptiveCinemaProfile({ isoCode: '42G1', beamType: 'container_spreader', transportMode: 'trailer_to_trailer', transportTrailerAId: 'SKELETON_40FT_STRAIGHT' });
    const p2 = resolveAdaptiveCinemaProfile({ isoCode: '22T6', cargoType: 'isotank20', beamType: 'container_spreader', transportMode: 'none' });
    const p3 = resolveAdaptiveCinemaProfile({ isoCode: '42P3', cargoType: 'flatrack40', oogHasCargo: true, oogCargoH: 3.2, beamType: 'container_spreader', stsAttachMode: 'ohf', transportMode: 'none' });
    const p4 = resolveAdaptiveCinemaProfile({ cargoType: 'pipe', beamType: 'h_frame', transportMode: 'none' });
    const p5 = resolveAdaptiveCinemaProfile({ isoCode: '42G1', beamType: 'spreader', transportMode: 'trailer_to_ground', transportTrailerAId: 'CONTAINER_TIPPER_40FT' });

    expect(p1.climaxType).toBe('JAMMED_CORNER_RR_AND_7PHASE_LANDING');
    expect(p2.highlights).toContain('TANK_ANTI_SLOSH_SMOOTH_GLIDE');
    expect(p2.sloshSmoothFactor).toBe(0.6);
    expect(p3.highlights).toContain('OHF_2M_HEADROOM_SHOWCASE');
    expect(p4.climaxType).toBe('BEAT_DROP_XPBD_CABLE_SNAP');
    expect(p4.allowBeatDropCableCut).toBe(true);
    expect(p5.highlights).toContain('TIPPER_ZERO_DEG_VERIFY');

    const r = 11.5;
    const dist = computeFullAssemblyFrustumDistance({ sphereRadius: r, fovDeg: 45, aspect: 16 / 9, margin: 1.24 });
    expect(dist * Math.sin((45 * Math.PI / 180) * 0.5)).toBeGreaterThanOrEqual(r * 1.23);

    const dir = createDemoBeatCinemaDirector({ minHoldSec: 2.4 });
    dir.reset({ cargoType: 'pipe', beamType: 'h_frame', transportMode: 'none' });
    for (let i = 0; i < 30; i++) {
      const out = dir.step({ dt: 0.05, desiredShotId: 'COG_TILT_PIVOT', beat: { bass: 0.9, isBeatHit: true }, sphereRadius: 10 });
      expect(out.didCut).toBe(false);
    }
    for (let i = 0; i < 20; i++) dir.step({ dt: 0.05, desiredShotId: 'COG_TILT_PIVOT', beat: { bass: 0.1, isBeatHit: false }, sphereRadius: 10 });
    const cutStep = dir.step({ dt: 0.05, desiredShotId: 'COG_TILT_PIVOT', beat: { bass: 0.85, isBeatHit: true }, sphereRadius: 10 });
    expect(cutStep.didCut).toBe(true);
    expect(cutStep.shotId).toBe('COG_TILT_PIVOT');
    expect(applyAntiCullAndBounds(null)).toBe(0);
    expect(applyDemoSharpnessLocks().lockedDpr).toBeGreaterThanOrEqual(1.0);
  });

  it('4. Studio Cinema Director holds 80-85% Dynamic Wide Overview, >=3.8m minCloseUpDistanceM, <=25ms beat cuts & dynamic orbit sweep', () => {
    const dir = createDemoBeatCinemaDirector();
    const state = { L: 12.192, W: 2.438, H: 2.591, beamType: 'container_spreader', transportMode: 'trailer_to_trailer', transportSupportY: 1.48 };
    const phy = { cargoPos: { x: 0, y: 2.78, z: 0 }, hookPos: { x: 0, y: 8.2, z: 0 } };
    const camera = { fov: 44, aspect: 16 / 9, position: { x: 20, y: 10, z: 20 }, lookAt: vi.fn(), updateProjectionMatrix: vi.fn(), updateMatrixWorld: vi.fn() };
    const controls = { target: { x: 0, y: 3, z: 0 } };
    dir.reset(state, { forcedStyleId: 'MACRO_ENGINEERING_REVIEW' });

    let movedSum = 0;
    let prevX = camera.position.x, prevZ = camera.position.z;
    for (let i = 0; i < 900; i++) {
      const tSec = 0.045 + i * 0.05; // 45s across Intro + Build + Drop 1
      const out = dir.applyCameraFrame({ dt: 0.05, camera, controls, state, phy, beat: { timeSec: tSec, bass: 0.6 }, durationSec: 144.005, actIndex: i < 200 ? 0 : 2 });
      expect(out.fovDeg).toBeGreaterThanOrEqual(32);
      expect(out.fovDeg).toBeLessThanOrEqual(48);
      if (!out.didCut) movedSum += Math.hypot(camera.position.x - prevX, camera.position.z - prevZ);
      prevX = camera.position.x; prevZ = camera.position.z;
    }
    const st = dir.getState();
    const cuts = dir.getCutLog();
    expect(cuts.length).toBeGreaterThanOrEqual(4);
    expect(Math.max(...cuts.map((c) => c.errorMs))).toBeLessThanOrEqual(25);
    expect(st.wideRatio).toBeGreaterThanOrEqual(0.80);
    expect(st.wideRatio).toBeLessThanOrEqual(0.86);
    expect(st.closeUpShotCount).toBeLessThanOrEqual(2);
    expect(st.minCloseUpDistanceM).toBeGreaterThanOrEqual(3.8);
    expect(st.quadrantsCovered).toBeGreaterThanOrEqual(3);
    expect(movedSum).toBeGreaterThan(2.0);
    expect(resolveOverlayRuleForAction('WIND_GUST_STABILITY', 6).layer).toBe('none');
    expect(resolveOverlayRuleForAction('CHECK_LIFT_WEIGHT_FEEL', 7).layer).toBe('none');
  });
});
