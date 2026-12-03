// @purpose: Kiểm chứng Demo 3D Zero-Rebuild 60 FPS: Time-Lapse 19s, 4 chế độ camera Frustum-Fit <=0.22 rad/s, Mouse Override theo Hồi, Show-Then-Hide, S-Curve & giữ nguyên kiện hàng gốc
import { describe, it, expect, vi } from 'vitest';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { analyzeFrequencyBins, createDemoAudioBeatEngine } from '../src/ui/demo/DemoAudioBeatEngine.js';
import { DEMO_CHAPTERS, DEMO_CUES } from '../src/ui/demo/DemoTimelineScript.js';
import { sampleTimeLapseAtmosphere, selectLiveCablesForCut, createDemoSceneActions } from '../src/ui/demo/DemoSceneActions.js';
import { computeAdaptiveTautHookY, createDemoSmoothTransitions } from '../src/ui/demo/DemoSmoothTransitions.js';
import { setGroundSlopeVisualSmooth } from '../src/graphics/SmoothGroundSlope.js';
import { createDemoCameraRig, computeRigFrustumFit } from '../src/ui/demo/DemoCameraRig.js';
import { createDemoDirector } from '../src/ui/demo/DemoDirector.js';

const FORBIDDEN_REBUILD = new Set(['swapRig', 'setupScene', 'resetAndLift', 'selectCargo', 'selectBeam', 'selectSling']);

function createMockDom() {
  const classSet = new Set();
  const mk = (id) => ({
    id, value: '', checked: false,
    classList: { _s: new Set(), add(c) { this._s.add(c); }, remove(c) { this._s.delete(c); }, contains(c) { return this._s.has(c); } },
    click() { this.classList._s.has('active') ? this.classList._s.delete('active') : this.classList._s.add('active'); },
    dispatchEvent() {}
  });
  const els = {
    'btn-toggle-cad-edges': mk('btn-toggle-cad-edges'), 'btn-xray': mk('btn-xray'),
    'btn-toggle-vectors': mk('btn-toggle-vectors'), 'chk-disp-cog': mk('chk-disp-cog'),
    'chk-disp-angle-gizmo': mk('chk-disp-angle-gizmo'), 'chk-disp-ruler': mk('chk-disp-ruler')
  };
  return {
    classSet, els,
    doc: {
      body: { classList: { add: (...c) => c.forEach((k) => classSet.add(k)), remove: (...c) => c.forEach((k) => classSet.delete(k)), contains: (c) => classSet.has(c) } },
      getElementById: (id) => els[id] || null, querySelector: () => null
    }
  };
}

describe('Zero-Rebuild 60 FPS Cinematic 3D Demo — Time-Lapse, Frustum-Fit, S-Curve & Zero Cargo Reset', () => {
  it('1. Enforces strict ZERO-REBUILD 7-act timeline, gentle yaw speeds (<=0.15 base) & all 4 camera modes', () => {
    expect(existsSync(resolve(process.cwd(), 'public/audio/safelift-demo-theme.mp3'))).toBe(true);
    expect(DEMO_CHAPTERS).toHaveLength(7);
    let prevT = -1;
    const modes = new Set();
    for (const cue of DEMO_CUES) {
      expect(cue.tSec).toBeGreaterThanOrEqual(prevT);
      expect(cue.tSec).toBeLessThan(143.5);
      expect(FORBIDDEN_REBUILD.has(cue.action)).toBe(false);
      expect(cue.params?.cargo).toBeUndefined();
      expect(cue.params?.beam).toBeUndefined();
      expect(cue.params?.sling).toBeUndefined();
      expect(Math.abs(cue.yawRate || 0)).toBeLessThanOrEqual(0.15);
      if (cue.camMode) modes.add(cue.camMode);
      prevT = cue.tSec;
    }
    expect(['fly', 'follow', 'lock', 'angle'].every((m) => modes.has(m))).toBe(true);
  });

  it('2. Act 1 Time-Lapse sweeps continuously from Dark Studio (0-4s) through Dawn -> Morning -> Sunset -> Dusk (19s)', () => {
    const sNight = sampleTimeLapseAtmosphere(1.5);
    const sDawn = sampleTimeLapseAtmosphere(4.2);
    const sMorning = sampleTimeLapseAtmosphere(9.5);
    const sDusk = sampleTimeLapseAtmosphere(18.8);
    expect(sNight.phase).toBe('studio_night');
    expect(sDawn.phase).toBe('dawn_to_morning');
    expect(sMorning.sunPos[1]).toBeGreaterThan(sDawn.sunPos[1]);
    expect(sDusk.phase).toBe('sunset_to_dusk');
    expect(sDusk.sunPos[1]).toBeLessThan(sMorning.sunPos[1]);
  });

  it('3. DemoCameraRig supports fly (+1/-1), follow, lock, angle with <=0.25 rad/s cap & zero snap-back', () => {
    const rig = createDemoCameraRig();
    const camera = { fov: 45, aspect: 16 / 9, position: { x: 18, y: 10, z: 18 }, lookAt: vi.fn(), updateMatrixWorld: vi.fn() };
    const controls = { target: { x: 0, y: 3, z: 0 } };
    const state = { L: 12, W: 2.4, H: 2.6, beamL: 12, cameraFollow: { flycamYawRate: 0 } };
    const phy = { cargoPos: { x: 0, y: 2, z: 0 }, hookPos: { x: 0, y: 9, z: 0 } };

    rig.reset({ camMode: 'fly', orbitDir: 1, yawRate: 0.14 });
    let out;
    for (let i = 0; i < 120; i++) out = rig.step({ dt: 1 / 60, cue: { camMode: 'fly', orbitDir: 1, yawRate: 0.14, distMult: 1.05 }, beat: { timeSec: i / 60, bass: 1.0 }, camera, controls, state, phy });
    expect(out.yawVel).toBeGreaterThan(0.14);
    expect(Math.abs(out.yawVel)).toBeLessThanOrEqual(0.25);

    const flip1 = rig.step({ dt: 1 / 60, cue: { camMode: 'fly', orbitDir: -1, yawRate: 0.12, distMult: 1.05 }, beat: { timeSec: 2.1, bass: 0.2 }, camera, controls, state, phy });
    expect(flip1.yawVel).toBeGreaterThan(0); // smooth deceleration through 0
    for (let i = 0; i < 150; i++) out = rig.step({ dt: 1 / 60, cue: { camMode: 'fly', orbitDir: -1, yawRate: 0.12, distMult: 1.05 }, beat: { timeSec: 2.2 + i / 60, bass: 0.8 }, camera, controls, state, phy });
    expect(out.yawVel).toBeLessThan(-0.10);
    expect(Math.abs(out.yawVel)).toBeLessThanOrEqual(0.25);

    const lockX = camera.position.x;
    phy.cargoPos.y = 6.0;
    for (let i = 0; i < 30; i++) out = rig.step({ dt: 1 / 60, cue: { camMode: 'lock', focusMode: 'cargo' }, beat: { timeSec: 6 + i / 60, bass: 0.5 }, camera, controls, state, phy });
    expect(Math.abs(camera.position.x - lockX)).toBeLessThan(0.05);

    for (let i = 0; i < 120; i++) out = rig.step({ dt: 1 / 60, cue: { camMode: 'angle', targetYaw: 0.0, pitchTarget: 0.30, distMult: 1.05 }, beat: { timeSec: 8 + i / 60, bass: 0 }, camera, controls, state, phy });
    expect(Math.abs(Math.sin(out.camYaw))).toBeLessThan(0.15);

    const prevY = controls.target.y;
    phy.cargoPos.y = 9.0;
    for (let i = 0; i < 45; i++) out = rig.step({ dt: 1 / 60, cue: { camMode: 'follow', focusMode: 'cargo', distMult: 1.05 }, beat: { timeSec: 11 + i / 60, bass: 0 }, camera, controls, state, phy });
    expect(controls.target.y).toBeGreaterThan(prevY + 1.5);
  });

  it('4. Section-Scoped Mouse Override yields camera for Act N and reclaims smoothly on Act N+1', async () => {
    let mockTime = 0;
    const listeners = {};
    const mockAudio = {
      play: vi.fn(async (s = 0) => { mockTime = s; }), pause: vi.fn(), resume: vi.fn(async () => {}),
      seek: vi.fn((s) => { mockTime = s; }), stop: vi.fn(), setMuted: vi.fn(), isMuted: () => false,
      getCurrentTime: () => mockTime, getDuration: () => 143.5, onEnded: vi.fn(),
      sampleBeatEnergy: () => ({ timeSec: mockTime, bass: 0.2, mid: 0.2, high: 0.1, energy: 0.2, isBeatHit: false, bars: new Float32Array(8) })
    };
    const origDoc = globalThis.document;
    const { doc, classSet } = createMockDom();
    globalThis.document = doc;
    try {
      const camera = { fov: 45, aspect: 16 / 9, position: { x: 14, y: 9, z: 14, set(x, y, z) { this.x = x; this.y = y; this.z = z; } }, lookAt: vi.fn(), updateMatrixWorld: vi.fn() };
      const controls = {
        target: { x: 0, y: 2, z: 0, set(x, y, z) { this.x = x; this.y = y; this.z = z; } }, enabled: true,
        addEventListener: (ev, fn) => { listeners[ev] = fn; }, removeEventListener: (ev) => { delete listeners[ev]; }
      };
      const runtime = {
        state: { L: 6, W: 2.4, H: 2.6, demoActive: false, displayOptions: {}, cameraFollow: { behavior: 'cinema', enabled: true, smart: false, userManual: false } },
        phy: { cargoPos: { x: 0, y: 1.3, z: 0 }, hookPos: { x: 0, y: 7, z: 0 }, hookTarget: { x: 0, y: 7, z: 0 }, cables: [{ role: 'leg', index: 0, broken: false }] }
      };
      const director = createDemoDirector({ runtime, audioEngine: mockAudio, actions: createDemoSceneActions(runtime) });

      await director.start(0);
      expect(classSet.has('demo-cinema-active')).toBe(true);
      director.onFrame(1 / 60, { camera, controls });
      expect(controls.enabled).toBe(true);

      listeners.start();
      expect(director.isUserOverriding()).toBe(true);
      camera.position.set(25, 16, -9);
      mockTime = 10.0;
      expect(director.applyCameraFrame(1 / 60, { camera, controls }).overridden).toBe(true);
      expect(camera.position.x).toBe(25);

      mockTime = 19.1;
      director.onFrame(1 / 60, { camera, controls });
      expect(director.getCurrentChapterIndex()).toBe(1);
      expect(director.isUserOverriding()).toBe(false);
      expect(Math.hypot(camera.position.x - 25, camera.position.y - 16, camera.position.z - (-9))).toBeLessThan(4.5);

      director.stop({ restore: true });
      expect(classSet.has('demo-cinema-active')).toBe(false);
      expect(camera.position.x).toBeCloseTo(14, 3);
    } finally { globalThis.document = origDoc; }
  });

  it('5. clearAllTechOverlays clears clutter & cutNextLiveCable handles direct bridle without uppers', () => {
    const origDoc = globalThis.document;
    const { doc, els } = createMockDom();
    globalThis.document = doc;
    try {
      const state = {
        xrayCargo: true,
        displayOptions: { showCADEdges: true, showCoG: true, showSlingAngleGizmo: 'always', showVectors: true, showForces: true, showRuler: true },
        gear: { legs: [{ broken: false }, { broken: false }], uppers: [] }
      };
      const phy = { cables: [{ role: 'leg', index: 0, broken: false }, { role: 'leg', index: 1, broken: false }], shakeAmp: 0 };
      els['btn-toggle-cad-edges'].classList.add('active');
      const actions = createDemoSceneActions({ state, phy });
      actions.clearAllTechOverlays();
      expect(state.displayOptions.showCADEdges).toBe(false);
      expect(state.displayOptions.showRuler).toBe(false);
      expect(state.xrayCargo).toBe(false);
      expect(actions.cutNextLiveCable('lower').cutList).toEqual([{ role: 'leg', index: 0 }]);
      expect(selectLiveCablesForCut({ phy, preferTier: 'upper', cutAllTier: true }).map((c) => c.index)).toEqual([1]);
    } finally { globalThis.document = origDoc; }
  });

  it('6. Adaptive S-Curve Hoist lifts oversized Pressure Vessel (19.75m, 42T) cleanly off floor in Act 3 & preserves cargo through stop()', async () => {
    const origDoc = globalThis.document;
    const { doc } = createMockDom();
    globalThis.document = doc;
    try {
      const state = {
        cargoType: 'vessel', beamType: 'spreader', slingType: 'chain', L: 19.75, W: 2.68, H: 2.68, weight: 42, beamL: 16.0, poseLock: true,
        demoActive: false, displayOptions: {}, cameraFollow: { behavior: 'cinema', enabled: true, smart: false, userManual: false },
        lugs: [{ x: -7.5, y: 1.34, z: 0 }, { x: 7.5, y: 1.34, z: 0 }],
        gear: { legs: [{ broken: false }, { broken: false }], uppers: [{ broken: false }, { broken: false }] }
      };
      const phy = {
        cargoPos: { x: 0, y: 1.54, z: 0 }, hookPos: { x: 0, y: 8.55, z: 0 }, hookTarget: { x: 0, y: 8.55, z: 0 },
        groundClearance: 0, hoistSpeed: 0, shakeAmp: 0,
        cables: [
          { role: 'leg', index: 0, L0: 2.2, broken: false }, { role: 'leg', index: 1, L0: 2.2, broken: false },
          { role: 'upper', index: 0, L0: 9.8, broken: false }, { role: 'upper', index: 1, L0: 9.8, broken: false }
        ]
      };
      const tautY = computeAdaptiveTautHookY({ state, phy });
      expect(tautY).toBeGreaterThan(11.0); // Long spreader chains require >11m hookY just to go taut!
      expect(computeRigFrustumFit(state, phy, { fov: 45, aspect: 16 / 9 }).fitDist).toBeGreaterThan(18);

      const actions = createDemoSceneActions({ state, phy });
      actions.captureWorkspaceSnapshot();
      // 3.0s pretension reaches ~tautHookY - 0.12m (snug without overstretching Tier-2 chains)
      actions.execute('pretensionSmooth', {});
      for (let i = 0; i < 180; i++) actions.stepTransitions(1 / 60);
      expect(phy.hookPos.y).toBeGreaterThanOrEqual(tautY - 0.15);

      // 5.5s trial lift lifts 19.75m 42T vessel >= 2.2m above tautHookY (well clear of floor before Act 4)
      actions.execute('trialLiftSmooth', {});
      expect(state.poseLock).toBe(false);
      for (let i = 0; i < 330; i++) actions.stepTransitions(1 / 60);
      expect(phy.hookPos.y - tautY).toBeGreaterThanOrEqual(2.2);

      actions.execute('cutDynamicCable', { preferTier: 'lower' });
      actions.execute('safeRecoveryLift', { skyTime: '09:00', windMs: 3.5, rainMmH: 0, slopeDeg: 0 });
      actions.restoreWorkspaceSnapshot();
      expect(state.cargoType).toBe('vessel');
      expect(state.beamType).toBe('spreader');
      expect(state.weight).toBe(42);
      expect(phy.cables.every((c) => !c.broken)).toBe(true);
    } finally { globalThis.document = origDoc; }

    const kick = new Uint8Array(128).fill(30); kick[0] = 240; kick[1] = 235; kick[2] = 225;
    expect(analyzeFrequencyBins(kick, 0.1).isBeatHit).toBe(true);
    const eng = createDemoAudioBeatEngine({ fallbackDurationSec: 143.5 });
    await eng.play(4.0); expect(eng.sampleBeatEnergy().timeSec).toBeGreaterThanOrEqual(4.0); eng.stop();
  });

  it('7. Zero-Rebuild Smooth Ground Slope ramps smoothly at 60 FPS (|Δdeg/frame| < 0.05°) without geometry rebuilds', () => {
    const siteContainer = { name: 'DunnageSiteAssembly', rotation: { z: 0 }, position: { y: 0 } };
    const dunnageGroup = { children: [siteContainer], userData: { siteProfile: { padHalfL: 8.0, padHalfW: 2.5, slopeRad: 0, slopeLiftY: 0 } } };
    const state = { groundSlopeDeg: 0, poseLock: true, L: 19.75 };
    const poseSpy = vi.fn();
    let maxStepDeg = 0;
    let prevDeg = 0;
    const transitions = createDemoSmoothTransitions({
      getState: () => state,
      getPhy: () => ({}),
      applySlopeFn: (deg, opts) => {
        const res = setGroundSlopeVisualSmooth(deg, { dunnageGroup, state, applyLockedPose: poseSpy, ...opts });
        expect(res.rebuiltGeometry).toBe(false);
        maxStepDeg = Math.max(maxStepDeg, Math.abs(res.angleDeg - prevDeg));
        prevDeg = res.angleDeg;
      }
    });
    transitions.startSlopeRamp(3.0, 2.2);
    for (let i = 0; i < 140; i++) transitions.step(1 / 60);
    expect(state.groundSlopeDeg).toBeCloseTo(3.0, 3);
    expect(siteContainer.rotation.z).toBeCloseTo(-3.0 * Math.PI / 180, 5);
    expect(siteContainer.position.y).toBeGreaterThan(0.4);
    expect(maxStepDeg).toBeLessThan(0.05);
    expect(poseSpy).toHaveBeenCalled();
  });
});
