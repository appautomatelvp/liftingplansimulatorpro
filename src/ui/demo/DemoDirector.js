// @purpose: Đạo diễn Showreel 3D Zero-Rebuild 60 FPS (Pure Cinema Mode ẩn UI, khớp audio.currentTime, nối DemoCameraRig theo Bass & khôi phục 100% trạng thái gốc)
import { createDemoAudioBeatEngine } from './DemoAudioBeatEngine.js';
import { DEMO_CHAPTERS, DEMO_CUES } from './DemoTimelineScript.js';
import { createDemoSceneActions } from './DemoSceneActions.js';
import { createDemoCameraRig } from './DemoCameraRig.js';

export function createDemoDirector({
  runtime = null,
  audioEngine = null,
  actions = null,
  cameraRig = null,
  cues = DEMO_CUES,
  chapters = DEMO_CHAPTERS,
  onUpdate = null,
  onStateChange = null
} = {}) {
  const audio = audioEngine || createDemoAudioBeatEngine();
  const sceneActions = actions || createDemoSceneActions(runtime);
  const camRig = cameraRig || createDemoCameraRig();

  let active = false;
  let paused = false;
  let nextCueIdx = 0;
  let currentCue = null;
  let currentChapterIdx = 0;
  let snapCaptured = false;
  let beatPulseDecay = 0;
  let lastBeat = { timeSec: 0, bass: 0, energy: 0, isBeatHit: false, bars: new Float32Array(8) };
  let lastCtx = { camera: null, controls: null };
  let prevMutedSimAudio = null;

  const getState = () => runtime?.state || (typeof window !== 'undefined' ? window.__LIFTING_RUNTIME__?.state : null);
  const getPhy = () => runtime?.phy || (typeof window !== 'undefined' ? window.__LIFTING_RUNTIME__?.phy : null);

  const emitState = () => {
    onStateChange?.({
      active, paused, muted: audio.isMuted(),
      chapterIndex: currentChapterIdx, chapters, cue: currentCue
    });
  };

  const lockRegularCamera = (ctx = lastCtx) => {
    const st = getState();
    if (st?.cameraFollow) {
      st.cameraFollow.behavior = 'lock';
      st.cameraFollow.enabled = false;
      st.cameraFollow.smart = false;
      st.cameraFollow.userManual = false;
    }
    if (ctx?.controls) ctx.controls.enabled = false;
  };

  const fireCue = (cue) => {
    currentCue = cue;
    currentChapterIdx = cue.chapter ?? currentChapterIdx;
    try {
      sceneActions.execute(cue.action, cue.params || {});
    } catch (err) {
      console.error('❌ [DEMO - fireCue]: Lỗi thực thi hành động Showreel Demo', err);
    }
    if (cue.beatPunch) camRig.punchAngle(0.32);
    lockRegularCamera(lastCtx);
    emitState();
  };

  const start = async (startSec = 0) => {
    if (active) { stop({ restore: true }); return false; }
    active = true;
    paused = false;
    nextCueIdx = 0;
    currentCue = cues[0] || null;
    currentChapterIdx = 0;
    snapCaptured = false;
    camRig.reset(currentCue);

    sceneActions.captureWorkspaceSnapshot?.(lastCtx);
    snapCaptured = Boolean(lastCtx.camera && lastCtx.controls);
    const st = getState();
    if (st) st.demoActive = true;
    if (typeof document !== 'undefined') {
      document.body?.classList?.add('demo-cinema-active', 'demo-mode-active');
    }

    const simAudio = typeof window !== 'undefined' ? window.simAudio : null;
    if (simAudio && typeof simAudio.setMuted === 'function') {
      prevMutedSimAudio = Boolean(simAudio.muted);
    }

    lockRegularCamera(lastCtx);
    await audio.play(startSec);

    while (nextCueIdx < cues.length && cues[nextCueIdx].tSec <= startSec + 0.05) {
      fireCue(cues[nextCueIdx]);
      nextCueIdx++;
    }
    emitState();
    return true;
  };

  const togglePause = async () => {
    if (!active) return false;
    if (paused) { paused = false; await audio.resume(); }
    else { paused = true; audio.pause(); }
    emitState();
    return paused;
  };

  const toggleMute = () => {
    const next = !audio.isMuted();
    audio.setMuted(next);
    emitState();
    return next;
  };

  const jumpToChapter = (chapterIndex) => {
    if (!active) return false;
    const ch = chapters[chapterIndex];
    if (!ch) return false;
    audio.seek(ch.tSec);
    let targetIdx = cues.findIndex((c) => c.tSec >= ch.tSec - 0.05);
    if (targetIdx < 0) targetIdx = 0;
    nextCueIdx = targetIdx;
    currentChapterIdx = chapterIndex;
    const phy = getPhy();
    if (chapterIndex >= 3 && chapterIndex <= 5 && (phy?.groundClearance || 0) < 0.35) {
      sceneActions.execute('trialLift', {});
    }
    fireCue(cues[nextCueIdx]);
    nextCueIdx++;
    emitState();
    return true;
  };

  const stop = ({ restore = true } = {}) => {
    if (!active) return false;
    active = false;
    paused = false;
    audio.stop(220);

    const st = getState();
    if (st) st.demoActive = false;
    if (typeof document !== 'undefined') {
      document.body?.classList?.remove('demo-cinema-active', 'demo-mode-active');
    }

    const simAudio = typeof window !== 'undefined' ? window.simAudio : null;
    if (simAudio && prevMutedSimAudio !== null && typeof simAudio.setMuted === 'function') {
      simAudio.setMuted(prevMutedSimAudio);
      prevMutedSimAudio = null;
    }

    if (restore) {
      try {
        (sceneActions.restoreWorkspaceSnapshot || sceneActions.restoreCleanWorkspace)?.(lastCtx);
      } catch (err) {
        console.error('❌ [DEMO - stop]: Lỗi khôi phục trạng thái gốc sau Demo', err);
      }
    } else if (lastCtx.controls) {
      lastCtx.controls.enabled = true;
    }
    emitState();
    return true;
  };

  audio.onEnded(() => { if (active) stop({ restore: true }); });

  const applyCameraFrame = (dt = 1 / 60, ctx = null) => {
    if (!active) return false;
    const camera = ctx?.camera || lastCtx.camera;
    const controls = ctx?.controls || lastCtx.controls;
    if (camera) lastCtx.camera = camera;
    if (controls) lastCtx.controls = controls;
    return camRig.step({
      dt, paused, cue: currentCue || cues[0], beat: lastBeat,
      camera, controls, state: ctx?.state || getState(), phy: ctx?.phy || getPhy()
    });
  };

  const onFrame = (dt = 1 / 60, ctx = null) => {
    if (ctx?.camera) lastCtx.camera = ctx.camera;
    if (ctx?.controls) lastCtx.controls = ctx.controls;
    if (!active) return false;
    if (!snapCaptured && (lastCtx.camera || lastCtx.controls)) {
      sceneActions.captureCameraPoseIfMissing?.(lastCtx);
      snapCaptured = Boolean(lastCtx.camera && lastCtx.controls);
      lockRegularCamera(lastCtx);
    }

    const beat = audio.sampleBeatEnergy();
    lastBeat = beat;
    const t = beat.timeSec;
    const duration = audio.getDuration();

    if (!paused) {
      while (nextCueIdx < cues.length && t >= cues[nextCueIdx].tSec) {
        fireCue(cues[nextCueIdx]);
        nextCueIdx++;
      }
      beatPulseDecay = beat.isBeatHit ? 1.0 : Math.max(0, beatPulseDecay - dt * 4.5);
      if (!ctx?.deferCamera) applyCameraFrame(dt, ctx);

      if (t >= duration - 0.15 && duration > 10) {
        stop({ restore: true });
        return true;
      }
    }

    onUpdate?.({
      timeSec: t, durationSec: duration, progress: duration > 0 ? Math.min(1, t / duration) : 0,
      bass: beat.bass, energy: beat.energy, isBeatHit: beat.isBeatHit, beatPulse: beatPulseDecay,
      bars: beat.bars, chapterIndex: currentChapterIdx, cue: currentCue
    });
    return true;
  };

  return {
    start, stop,
    toggle: () => (active ? stop({ restore: true }) : start(0)),
    togglePause, toggleMute, jumpToChapter, onFrame, applyCameraFrame,
    isActive: () => active, isPaused: () => paused,
    getCurrentChapterIndex: () => currentChapterIdx,
    getChapters: () => chapters, getCues: () => cues
  };
}
