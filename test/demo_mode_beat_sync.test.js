// @purpose: Kiểm chứng kiến trúc Zero-Rebuild 60 FPS của Chế Độ 3D Cinematic Demo (không đổi hàng/dầm/cáp, cắt cáp động mọi cấu hình, Pure Cinema ẩn UI, Dolly Zoom-In & khôi phục 100%)
import { describe, it, expect, vi } from 'vitest';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { analyzeFrequencyBins, createDemoAudioBeatEngine } from '../src/ui/demo/DemoAudioBeatEngine.js';
import { DEMO_CHAPTERS, DEMO_CUES } from '../src/ui/demo/DemoTimelineScript.js';
import { selectLiveCablesForCut, createDemoSceneActions } from '../src/ui/demo/DemoSceneActions.js';
import { createDemoDirector } from '../src/ui/demo/DemoDirector.js';

const FORBIDDEN_REBUILD_ACTIONS = new Set(['swapRig', 'setupScene', 'resetAndLift', 'selectCargo', 'selectBeam', 'selectSling']);

describe('Zero-Rebuild 60 FPS Cinematic 3D Demo Mode', () => {
  it('1. Enforces strict ZERO-REBUILD 7-act timeline (no cargo/beam/sling swaps) with bilingual labels & full showreel coverage', () => {
    expect(existsSync(resolve(process.cwd(), 'public/audio/safelift-demo-theme.mp3'))).toBe(true);
    expect(DEMO_CHAPTERS).toHaveLength(7);
    expect(DEMO_CUES.length).toBeGreaterThanOrEqual(16);

    let prevT = -1;
    let hasCad = false, has2D = false, hasSite = false, hasStorm = false, hasCutLower = false, hasCutUpper = false, hasRecovery = false;
    for (const cue of DEMO_CUES) {
      expect(cue.tSec).toBeGreaterThanOrEqual(prevT);
      expect(cue.tSec).toBeLessThan(143.5);
      expect(cue.vi.length).toBeGreaterThan(5);
      expect(cue.en.length).toBeGreaterThan(5);
      // STRICT ZERO-REBUILD: never swap cargo, beam, sling, or crane!
      expect(FORBIDDEN_REBUILD_ACTIONS.has(cue.action)).toBe(false);
      expect(cue.params?.cargo).toBeUndefined();
      expect(cue.params?.beam).toBeUndefined();
      expect(cue.params?.sling).toBeUndefined();
      expect(cue.params?.crane).toBeUndefined();

      if (cue.params?.cad) hasCad = true;
      if (cue.params?.mode2D) has2D = true;
      if (cue.params?.slopeDeg >= 3 && cue.params?.dunnageQty) hasSite = true;
      if ((cue.params?.windMs || 0) >= 20 && (cue.params?.rainMmH || 0) >= 80) hasStorm = true;
      if (cue.action === 'cutDynamicCable' && cue.params?.preferTier === 'lower') hasCutLower = true;
      if (cue.action === 'cutDynamicCable' && cue.params?.preferTier === 'upper') hasCutUpper = true;
      if (cue.action === 'safeRecoveryLift') hasRecovery = true;
      prevT = cue.tSec;
    }
    expect(hasCad && has2D && hasSite && hasStorm && hasCutLower && hasCutUpper && hasRecovery).toBe(true);
  });

  it('2. Dynamic cable targeting (selectLiveCablesForCut / cutNextLiveCable) works on 2-leg, 4-leg direct bridle & H-Beam without hardcoded IDs', () => {
    // Case A: H-Beam (4 lowers + 2 uppers)
    const hBeamPhy = {
      cables: [
        { role: 'upper', index: 0, broken: false },
        { role: 'upper', index: 1, broken: false },
        { role: 'leg', index: 0, broken: false },
        { role: 'leg', index: 1, broken: false }
      ],
      shakeAmp: 0
    };
    const hBeamState = { gear: { uppers: [{ broken: false }, { broken: false }], legs: [{ broken: false }, { broken: false }] } };
    const actionsA = createDemoSceneActions({ state: hBeamState, phy: hBeamPhy });

    const cut1 = actionsA.cutNextLiveCable('lower', { shake: 0.35 });
    expect(cut1.cut).toBe(true);
    expect(cut1.cutList).toEqual([{ role: 'leg', index: 0 }]);
    expect(hBeamPhy.cables[2].broken).toBe(true);
    expect(hBeamPhy.shakeAmp).toBeGreaterThanOrEqual(0.35);

    const cut2 = actionsA.cutNextLiveCable('lower');
    expect(cut2.cutList).toEqual([{ role: 'leg', index: 1 }]);

    const cut3 = actionsA.cutNextLiveCable('upper', { cutAllTier: true, shake: 0.55 });
    expect(cut3.cutList).toEqual([{ role: 'upper', index: 0 }, { role: 'upper', index: 1 }]);

    // Case B: Direct 4-leg bridle (NO upper cables at all!) -> upper tier request gracefully falls back to remaining live legs
    const bridlePhy = {
      cables: [
        { role: 'leg', index: 0, broken: true },
        { role: 'leg', index: 1, broken: false },
        { role: 'leg', index: 2, broken: false }
      ]
    };
    const fallbackTargets = selectLiveCablesForCut({ phy: bridlePhy, preferTier: 'upper', cutAllTier: true });
    expect(fallbackTargets.map((c) => `${c.role}:${c.index}`)).toEqual(['leg:1', 'leg:2']);
  });

  it('3. analyzeFrequencyBins detects Bass kick hits and populates 8 normalized EQ bars', () => {
    const quiet = new Uint8Array(128).fill(18);
    const qRes = analyzeFrequencyBins(quiet, 0.15);
    expect(qRes.isBeatHit).toBe(false);
    expect(qRes.bars).toHaveLength(8);

    const kick = new Uint8Array(128).fill(40);
    kick[0] = 240; kick[1] = 235; kick[2] = 220; kick[3] = 210;
    const kRes = analyzeFrequencyBins(kick, qRes.nextBassAvg);
    expect(kRes.bass).toBeGreaterThan(0.8);
    expect(kRes.isBeatHit).toBe(true);
  });

  it('4. DemoDirector toggles Pure Cinema class, runs Act 1 Dolly Zoom-In, scales yaw with Bass, and restores snapshot cleanly on stop', async () => {
    let mockTime = 0;
    let mockBass = 0.05;
    const mockAudio = {
      play: vi.fn(async (s = 0) => { mockTime = s; }),
      pause: vi.fn(),
      resume: vi.fn(async () => {}),
      seek: vi.fn((s) => { mockTime = s; }),
      stop: vi.fn(),
      setMuted: vi.fn(),
      isMuted: () => false,
      getCurrentTime: () => mockTime,
      getDuration: () => 143.5,
      onEnded: vi.fn(),
      sampleBeatEnergy: () => ({
        timeSec: mockTime, bass: mockBass, mid: 0.25, high: 0.15,
        energy: mockBass, isBeatHit: mockBass > 0.6, bars: new Float32Array(8).fill(mockBass)
      })
    };

    const classSet = new Set();
    const origDoc = globalThis.document;
    globalThis.document = {
      body: {
        classList: {
          add: (...cls) => cls.forEach((c) => classSet.add(c)),
          remove: (...cls) => cls.forEach((c) => classSet.delete(c)),
          contains: (c) => classSet.has(c)
        }
      },
      getElementById: () => null,
      querySelector: () => null
    };

    try {
      const camera = { position: { x: 10, y: 8, z: 12, set(x, y, z) { this.x = x; this.y = y; this.z = z; } }, lookAt: vi.fn() };
      const controls = { target: { x: 0, y: 2, z: 0, set(x, y, z) { this.x = x; this.y = y; this.z = z; } }, enabled: true };
      const runtime = {
        state: { L: 6, W: 2.4, H: 2.6, demoActive: false, cameraFollow: { behavior: 'cinema', enabled: true, smart: false, userManual: false, flycamYawRate: 0 } },
        phy: { cargoPos: { x: 0, y: 1.3, z: 0 }, hookPos: { x: 0, y: 7.0, z: 0 }, groundClearance: 0, cables: [{ role: 'leg', index: 0, broken: false }] }
      };
      const actions = createDemoSceneActions(runtime);
      const director = createDemoDirector({ runtime, audioEngine: mockAudio, actions });

      await director.start(0);
      expect(classSet.has('demo-cinema-active')).toBe(true);
      expect(runtime.state.demoActive).toBe(true);

      // Frame 0 -> Dolly starts far (~2.4x bounding radius)
      mockTime = 0.1; mockBass = 0.05;
      director.onFrame(1 / 60, { camera, controls });
      const distStart = Math.hypot(camera.position.x - controls.target.x, camera.position.y - controls.target.y, camera.position.z - controls.target.z);

      // Late Act 1 (18.5s) -> Dolly smoothly zoomed in closer (~1.15x)
      mockTime = 18.5;
      for (let i = 0; i < 90; i++) director.onFrame(1 / 60, { camera, controls });
      const distEndAct1 = Math.hypot(camera.position.x - controls.target.x, camera.position.y - controls.target.y, camera.position.z - controls.target.z);
      expect(distEndAct1).toBeLessThan(distStart * 0.65);

      // Jump to Act 5 (6-DOF Rupture) with high Bass -> cuts lower cable & accelerates orbit
      director.jumpToChapter(4);
      expect(runtime.phy.cables[0].broken).toBe(true);
      mockTime = 78.0; mockBass = 0.90;
      for (let i = 0; i < 30; i++) director.onFrame(1 / 60, { camera, controls });
      expect(Math.abs(runtime.state.cameraFollow.flycamYawRate)).toBeGreaterThan(0.45);

      // Stop -> removes Pure Cinema class, heals broken cables, restores original camera & controls
      director.stop({ restore: true });
      expect(classSet.has('demo-cinema-active')).toBe(false);
      expect(runtime.state.demoActive).toBe(false);
      expect(runtime.phy.cables[0].broken).toBe(false);
      expect(controls.enabled).toBe(true);
      expect(camera.position.x).toBeCloseTo(10, 3);
      expect(camera.position.z).toBeCloseTo(12, 3);
      expect(runtime.state.cameraFollow.behavior).toBe('cinema');
    } finally {
      globalThis.document = origDoc;
    }
  });

  it('5. DemoAudioBeatEngine fallback clock works cleanly in headless environments', async () => {
    const eng = createDemoAudioBeatEngine({ fallbackDurationSec: 143.5 });
    await eng.play(19.0);
    expect(eng.isPlaying()).toBe(true);
    const sample = eng.sampleBeatEnergy();
    expect(sample.timeSec).toBeGreaterThanOrEqual(19.0);
    expect(sample.bars).toHaveLength(8);
    eng.stop();
    expect(eng.isPlaying()).toBe(false);
  });
});
