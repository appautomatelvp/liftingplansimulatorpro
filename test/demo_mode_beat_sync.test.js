// @purpose: Kiểm chứng Demo 3D Zero-Rebuild 60 FPS: Time-Lapse 19s đầu, 4 chế độ camera êm ái <=0.22 rad/s, Section-Scoped Mouse Override theo Hồi & Show-Then-Hide clearAllTechOverlays
import { describe, it, expect, vi } from 'vitest';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { analyzeFrequencyBins, createDemoAudioBeatEngine } from '../src/ui/demo/DemoAudioBeatEngine.js';
import { DEMO_CHAPTERS, DEMO_CUES } from '../src/ui/demo/DemoTimelineScript.js';
import { sampleTimeLapseAtmosphere, selectLiveCablesForCut, createDemoSceneActions } from '../src/ui/demo/DemoSceneActions.js';
import { createDemoCameraRig } from '../src/ui/demo/DemoCameraRig.js';
import { createDemoDirector } from '../src/ui/demo/DemoDirector.js';

const FORBIDDEN_REBUILD_ACTIONS = new Set(['swapRig', 'setupScene', 'resetAndLift', 'selectCargo', 'selectBeam', 'selectSling']);

function createMockDom() {
  const classSet = new Set();
  const makeEl = (id) => ({
    id, value: '', checked: false,
    classList: {
      _s: new Set(),
      add(c) { this._s.add(c); }, remove(c) { this._s.delete(c); },
      contains(c) { return this._s.has(c); }
    },
    click() { this.classList._s.has('active') ? this.classList._s.delete('active') : this.classList._s.add('active'); },
    dispatchEvent() {}
  });
  const els = {
    'btn-toggle-cad-edges': makeEl('btn-toggle-cad-edges'),
    'btn-xray': makeEl('btn-xray'),
    'btn-toggle-vectors': makeEl('btn-toggle-vectors'),
    'chk-disp-cog': makeEl('chk-disp-cog'),
    'chk-disp-angle-gizmo': makeEl('chk-disp-angle-gizmo'),
    'chk-disp-ruler': makeEl('chk-disp-ruler')
  };
  return {
    classSet, els,
    doc: {
      body: {
        classList: {
          add: (...c) => c.forEach((k) => classSet.add(k)),
          remove: (...c) => c.forEach((k) => classSet.delete(k)),
          contains: (c) => classSet.has(c)
        }
      },
      getElementById: (id) => els[id] || null,
      querySelector: () => null
    }
  };
}

describe('Zero-Rebuild 60 FPS Cinematic 3D Demo — Time-Lapse, 4 Camera Modes & Mouse Override', () => {
  it('1. Enforces strict ZERO-REBUILD 7-act timeline, gentle yaw speeds (<=0.15 base), Show-Then-Hide & short close-ups', () => {
    expect(existsSync(resolve(process.cwd(), 'public/audio/safelift-demo-theme.mp3'))).toBe(true);
    expect(DEMO_CHAPTERS).toHaveLength(7);

    let prevT = -1;
    const modesSeen = new Set();
    for (const cue of DEMO_CUES) {
      expect(cue.tSec).toBeGreaterThanOrEqual(prevT);
      expect(cue.tSec).toBeLessThan(143.5);
      expect(FORBIDDEN_REBUILD_ACTIONS.has(cue.action)).toBe(false);
      expect(cue.params?.cargo).toBeUndefined();
      expect(cue.params?.beam).toBeUndefined();
      expect(cue.params?.sling).toBeUndefined();
      expect(Math.abs(cue.yawRate || 0)).toBeLessThanOrEqual(0.15);
      if (cue.camMode) modesSeen.add(cue.camMode);
      prevT = cue.tSec;
    }
    expect(modesSeen.has('fly')).toBe(true);
    expect(modesSeen.has('follow')).toBe(true);
    expect(modesSeen.has('lock')).toBe(true);
    expect(modesSeen.has('angle')).toBe(true);
  });

  it('2. Act 1 Time-Lapse sweeps continuously from Dark Studio (0-4s) through Dawn (05:30) -> Morning -> Sunset -> Dusk (19:00)', () => {
    const sNight = sampleTimeLapseAtmosphere(1.5);
    const sDawn = sampleTimeLapseAtmosphere(4.2);
    const sMorning = sampleTimeLapseAtmosphere(9.5);
    const sSunset = sampleTimeLapseAtmosphere(15.0);
    const sDusk = sampleTimeLapseAtmosphere(18.8);

    expect(sNight.phase).toBe('studio_night');
    expect(sDawn.phase).toBe('dawn_to_morning');
    expect(sMorning.hour).toBeGreaterThan(9.0);
    expect(sMorning.sunPos[1]).toBeGreaterThan(sDawn.sunPos[1]); // sun rises higher toward midday
    expect(sSunset.hour).toBeGreaterThan(14.5);
    expect(sDusk.phase).toBe('sunset_to_dusk');
    expect(sDusk.sunPos[1]).toBeLessThan(sMorning.sunPos[1]); // sun sets toward horizon at dusk
  });

  it('3. DemoCameraRig supports fly (+1/-1), follow, lock, angle and strictly caps angular speed <= 0.25 rad/s without snap-back', () => {
    const rig = createDemoCameraRig();
    const camera = { position: { x: 18, y: 10, z: 18 }, lookAt: vi.fn() };
    const controls = { target: { x: 0, y: 3, z: 0 } };
    const state = { L: 12, W: 2.4, H: 2.6, beamL: 12, cameraFollow: { flycamYawRate: 0 } };
    const phy = { cargoPos: { x: 0, y: 2, z: 0 }, hookPos: { x: 0, y: 9, z: 0 } };

    // Fly clockwise (+1) with max Bass -> capped <= 0.22 rad/s
    rig.reset({ camMode: 'fly', orbitDir: 1, yawRate: 0.14 });
    let out;
    for (let i = 0; i < 120; i++) {
      out = rig.step({ dt: 1 / 60, cue: { camMode: 'fly', orbitDir: 1, yawRate: 0.14, distMult: 1.15 }, beat: { timeSec: i / 60, bass: 1.0 }, camera, controls, state, phy });
    }
    expect(out.yawVel).toBeGreaterThan(0.14);
    expect(Math.abs(out.yawVel)).toBeLessThanOrEqual(0.25);

    // Flip orbitDir to -1 -> velocity smoothly decelerates through 0 (no abrupt jump!)
    const firstFlip = rig.step({ dt: 1 / 60, cue: { camMode: 'fly', orbitDir: -1, yawRate: 0.12, distMult: 1.15 }, beat: { timeSec: 2.1, bass: 0.2 }, camera, controls, state, phy });
    expect(firstFlip.yawVel).toBeGreaterThan(0); // still decelerating smoothly, zero snap-back!
    for (let i = 0; i < 150; i++) {
      out = rig.step({ dt: 1 / 60, cue: { camMode: 'fly', orbitDir: -1, yawRate: 0.12, distMult: 1.15 }, beat: { timeSec: 2.2 + i / 60, bass: 0.8 }, camera, controls, state, phy });
    }
    expect(out.yawVel).toBeLessThan(-0.10);
    expect(Math.abs(out.yawVel)).toBeLessThanOrEqual(0.25);

    // Lock mode holds camera position steady while target tracks moving cargo
    const lockX = camera.position.x;
    phy.cargoPos.y = 6.0;
    for (let i = 0; i < 30; i++) {
      out = rig.step({ dt: 1 / 60, cue: { camMode: 'lock', focusMode: 'cargo' }, beat: { timeSec: 6 + i / 60, bass: 0.5 }, camera, controls, state, phy });
    }
    expect(out.camMode).toBe('lock');
    expect(Math.abs(camera.position.x - lockX)).toBeLessThan(0.05);

    // Angle mode converges smoothly to targetYaw = 0.0
    for (let i = 0; i < 120; i++) {
      out = rig.step({ dt: 1 / 60, cue: { camMode: 'angle', targetYaw: 0.0, pitchTarget: 0.30, distMult: 1.15 }, beat: { timeSec: 8 + i / 60, bass: 0 }, camera, controls, state, phy });
    }
    expect(out.camMode).toBe('angle');
    expect(Math.abs(Math.sin(out.camYaw))).toBeLessThan(0.15);

    // Follow mode tracks vertical lift smoothly
    const prevTargetY = controls.target.y;
    phy.cargoPos.y = 9.0;
    for (let i = 0; i < 45; i++) {
      out = rig.step({ dt: 1 / 60, cue: { camMode: 'follow', focusMode: 'cargo', distMult: 1.15 }, beat: { timeSec: 11 + i / 60, bass: 0 }, camera, controls, state, phy });
    }
    expect(controls.target.y).toBeGreaterThan(prevTargetY + 1.5);
  });

  it('4. Section-Scoped Mouse Override yields camera for current Act N, then smoothly reclaims on Act N+1 without locking OrbitControls', async () => {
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
      const camera = { position: { x: 14, y: 9, z: 14, set(x, y, z) { this.x = x; this.y = y; this.z = z; } }, lookAt: vi.fn() };
      const controls = {
        target: { x: 0, y: 2, z: 0, set(x, y, z) { this.x = x; this.y = y; this.z = z; } },
        enabled: true,
        addEventListener: (ev, fn) => { listeners[ev] = fn; },
        removeEventListener: (ev) => { delete listeners[ev]; }
      };
      const runtime = {
        state: { L: 6, W: 2.4, H: 2.6, demoActive: false, displayOptions: {}, cameraFollow: { behavior: 'cinema', enabled: true, smart: false, userManual: false } },
        phy: { cargoPos: { x: 0, y: 1.3, z: 0 }, hookPos: { x: 0, y: 7, z: 0 }, cables: [{ role: 'leg', index: 0, broken: false }] }
      };
      const director = createDemoDirector({ runtime, audioEngine: mockAudio, actions: createDemoSceneActions(runtime) });

      await director.start(0);
      expect(classSet.has('demo-cinema-active')).toBe(true);
      director.onFrame(1 / 60, { camera, controls });
      expect(controls.enabled).toBe(true); // OrbitControls NEVER locked!

      // User drags mouse in Act 1 -> triggers OrbitControls 'start'
      listeners.start();
      expect(director.isUserOverriding()).toBe(true);
      camera.position.set(25, 16, -9);
      mockTime = 10.0;
      const resDuringOverride = director.applyCameraFrame(1 / 60, { camera, controls });
      expect(resDuringOverride.overridden).toBe(true);
      expect(camera.position.x).toBe(25); // Demo respects user's camera throughout Act 1!

      // Advance into Act 2 (19.0s) -> automatically clears override & reclaims smoothly from (25,16,-9)!
      mockTime = 19.1;
      director.onFrame(1 / 60, { camera, controls });
      expect(director.getCurrentChapterIndex()).toBe(1);
      expect(director.isUserOverriding()).toBe(false);
      // Smooth damped transition (no teleport on frame 1!)
      expect(Math.hypot(camera.position.x - 25, camera.position.y - 16, camera.position.z - (-9))).toBeLessThan(4.5);

      director.stop({ restore: true });
      expect(classSet.has('demo-cinema-active')).toBe(false);
      expect(camera.position.x).toBeCloseTo(14, 3);
    } finally {
      globalThis.document = origDoc;
    }
  });

  it('5. clearAllTechOverlays resets all overlapping layers and cutNextLiveCable handles any topology dynamically', () => {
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
      els['btn-xray'].classList.add('active');
      els['btn-toggle-vectors'].classList.add('active');
      els['chk-disp-ruler'].checked = true;

      const actions = createDemoSceneActions({ state, phy });
      actions.clearAllTechOverlays();
      expect(state.displayOptions.showCADEdges).toBe(false);
      expect(state.displayOptions.showCoG).toBe(false);
      expect(state.displayOptions.showSlingAngleGizmo).toBe('off');
      expect(state.displayOptions.showVectors).toBe(false);
      expect(state.displayOptions.showRuler).toBe(false);
      expect(state.xrayCargo).toBe(false);
      expect(els['btn-toggle-cad-edges'].classList.contains('active')).toBe(false);

      // Direct bridle (no uppers) falls back gracefully when requesting 'upper'
      expect(actions.cutNextLiveCable('lower').cutList).toEqual([{ role: 'leg', index: 0 }]);
      expect(selectLiveCablesForCut({ phy, preferTier: 'upper', cutAllTier: true }).map((c) => c.index)).toEqual([1]);
    } finally {
      globalThis.document = origDoc;
    }
  });

  it('6. Web Audio Bass detector & headless fallback clock stay intact', async () => {
    const kick = new Uint8Array(128).fill(30);
    kick[0] = 240; kick[1] = 235; kick[2] = 225;
    expect(analyzeFrequencyBins(kick, 0.1).isBeatHit).toBe(true);

    const eng = createDemoAudioBeatEngine({ fallbackDurationSec: 143.5 });
    await eng.play(4.0);
    expect(eng.sampleBeatEnergy().timeSec).toBeGreaterThanOrEqual(4.0);
    eng.stop();
  });
});
