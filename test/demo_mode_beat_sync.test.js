// @purpose: Kiểm chứng kịch bản 7 Hồi Demo (không cẩu 3D, có thời tiết), máy phân tích trống Bass Web Audio, đạo diễn Flycam theo nhạc và khôi phục sạch
import { describe, it, expect, vi } from 'vitest';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { analyzeFrequencyBins, createDemoAudioBeatEngine } from '../src/ui/demo/DemoAudioBeatEngine.js';
import { DEMO_CHAPTERS, DEMO_CUES } from '../src/ui/demo/DemoTimelineScript.js';
import { createDemoDirector } from '../src/ui/demo/DemoDirector.js';

describe('Cinematic 3D Demo Mode — Beat Sync & 7-Act Choreography', () => {
  it('1. Ships demo soundtrack in public/audio/ and maintains monotonic 7-act timeline with zero 3D cranes & bilingual labels', () => {
    expect(existsSync(resolve(process.cwd(), 'public/audio/safelift-demo-theme.mp3'))).toBe(true);
    expect(DEMO_CHAPTERS).toHaveLength(7);
    expect(DEMO_CUES.length).toBeGreaterThanOrEqual(18);

    let prevT = -1;
    let hasStormCue = false;
    let hasCutCue = false;
    for (const cue of DEMO_CUES) {
      expect(cue.tSec).toBeGreaterThanOrEqual(prevT);
      expect(cue.tSec).toBeLessThan(143.5);
      expect(cue.vi.length).toBeGreaterThan(5);
      expect(cue.en.length).toBeGreaterThan(5);
      expect(cue.params?.crane).toBeUndefined();
      if (cue.action === 'setWeatherStorm' || (cue.params?.rainMmH || 0) >= 80) hasStormCue = true;
      if (cue.action === 'cutCable' || cue.action === 'cutUpperBoth') hasCutCue = true;
      prevT = cue.tSec;
    }
    expect(hasStormCue).toBe(true);
    expect(hasCutCue).toBe(true);
  });

  it('2. analyzeFrequencyBins detects Bass kick hits and populates 8 normalized EQ bars', () => {
    const quiet = new Uint8Array(128).fill(18);
    const qRes = analyzeFrequencyBins(quiet, 0.15);
    expect(qRes.isBeatHit).toBe(false);
    expect(qRes.bass).toBeLessThan(0.15);
    expect(qRes.bars).toHaveLength(8);

    // Strong bass kick in lowest bins (20-150Hz)
    const kick = new Uint8Array(128).fill(40);
    kick[0] = 240; kick[1] = 235; kick[2] = 220; kick[3] = 210;
    const kRes = analyzeFrequencyBins(kick, qRes.nextBassAvg);
    expect(kRes.bass).toBeGreaterThan(0.8);
    expect(kRes.isBeatHit).toBe(true);
    expect(kRes.bars[0]).toBeGreaterThan(0.8);
  });

  it('3. DemoDirector locks cues to audio.currentTime, speeds up Flycam on high-energy Drops, supports chapter jump, and restores cleanly on stop', async () => {
    let mockTime = 0;
    let mockEnergy = 0.2;
    let mockBass = 0.1;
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
        timeSec: mockTime, bass: mockBass, mid: 0.3, high: 0.2,
        energy: mockEnergy, isBeatHit: mockBass > 0.6, bars: new Float32Array(8).fill(mockBass)
      })
    };

    const actions = { execute: vi.fn(), restoreCleanWorkspace: vi.fn() };
    const runtime = { state: { demoActive: false, cameraFollow: { behavior: 'flycam', flycamYawRate: 0.1, flycamPitch: 0.3, flycamPhase: 0, userManual: false } } };

    const director = createDemoDirector({ runtime, audioEngine: mockAudio, actions });
    await director.start(0);
    expect(director.isActive()).toBe(true);
    expect(runtime.state.demoActive).toBe(true);
    expect(actions.execute).toHaveBeenCalledWith('setupScene', expect.objectContaining({ cargo: 'flatrack' }));

    // Quiet Intro -> slow Flycam yaw rate
    mockTime = 4.0; mockEnergy = 0.15; mockBass = 0.08;
    director.onFrame(1 / 60);
    const introSpeed = Math.abs(runtime.state.cameraFollow.flycamYawRate);

    // Jump to Drop 2 (Act 5 · 6-DOF Cable Cut at 77.2s) with high bass energy
    director.jumpToChapter(4);
    expect(actions.execute).toHaveBeenCalledWith('cutCable', expect.objectContaining({ role: 'leg', index: 0 }));
    mockTime = 78.0; mockEnergy = 0.92; mockBass = 0.85;
    for (let i = 0; i < 40; i++) director.onFrame(1 / 60);
    const dropSpeed = Math.abs(runtime.state.cameraFollow.flycamYawRate);
    expect(dropSpeed).toBeGreaterThan(introSpeed * 2.5);

    // Pause & Stop cleanly restore workspace
    await director.togglePause();
    expect(director.isPaused()).toBe(true);
    director.stop({ restore: true });
    expect(director.isActive()).toBe(false);
    expect(runtime.state.demoActive).toBe(false);
    expect(actions.restoreCleanWorkspace).toHaveBeenCalledTimes(1);
  });

  it('4. DemoAudioBeatEngine fallback clock works cleanly in headless environments without Audio', async () => {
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
