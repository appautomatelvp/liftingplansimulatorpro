// @purpose: Đạo diễn Showreel 3D Zero-Rebuild 60 FPS (Time-Lapse 19s đầu, 4 chế độ camera mượt, Section-Scoped Mouse Override theo Hồi & Snapshot/Restore 100%)
import { createDemoAudioBeatEngine } from './DemoAudioBeatEngine.js';
import { createCc0IndustrialAudio, shouldUseEnterpriseCc0Audio } from './Cc0IndustrialAudio.js';
import { DEMO_CHAPTERS, DEMO_CUES, resolveDemoScriptForMode } from './DemoTimelineScript.js';
import { createDemoSceneActions } from './DemoSceneActions.js';
import { isTransportScenarioActive } from './DemoTransportActions.js';
import { createDemoCameraRig } from './DemoCameraRig.js';

export function createDemoDirector({
  runtime = null, audioEngine = null, actions = null, cameraRig = null,
  cues = DEMO_CUES, chapters = DEMO_CHAPTERS, onUpdate = null, onStateChange = null
} = {}) {
  const audio = audioEngine || createDemoAudioBeatEngine();
  const cc0Audio = createCc0IndustrialAudio();
  const sceneActions = actions || createDemoSceneActions(runtime);
  const camRig = cameraRig || createDemoCameraRig();

  let activeCues = cues, activeChapters = chapters, transportBranchActive = false, activeBranchId = 'open_yard', scriptDurationSec = 143.5;
  let active = false, paused = false, nextCueIdx = 0, currentCue = null, currentChapterIdx = 0;
  let audioMode = shouldUseEnterpriseCc0Audio() ? 'cc0' : 'music';
  let userOverrideChapter = -1, snapCaptured = false, beatPulseDecay = 0, timeLapseAccum = 0.05;
  let lastBeat = { timeSec: 0, bass: 0, energy: 0, isBeatHit: false, bars: new Float32Array(8) };
  let lastCtx = { camera: null, controls: null, envManager: null };
  let attachedControls = null, attachedCanvas = null, prevMutedSimAudio = null;

  const getState = () => runtime?.state || (typeof window !== 'undefined' ? window.__LIFTING_RUNTIME__?.state : null);
  const getPhy = () => runtime?.phy || (typeof window !== 'undefined' ? window.__LIFTING_RUNTIME__?.phy : null);

  const emitState = () => onStateChange?.({
    active, paused, muted: audioMode === 'muted', audioMode, chapterIndex: currentChapterIdx,
    userOverrideActive: userOverrideChapter === currentChapterIdx, chapters: activeChapters, cue: currentCue,
    transportBranchActive, branchId: activeBranchId
  });

  const applyAudioMode = (mode) => {
    const enterpriseOnly = shouldUseEnterpriseCc0Audio();
    audioMode = (enterpriseOnly && mode === 'music') ? 'cc0' : mode;
    audio.setMuted(audioMode !== 'music');
    if (audioMode === 'cc0' && active && !paused) { cc0Audio.setMuted(false); cc0Audio.start(); }
    else { cc0Audio.stop(); }
  };

  const configureDemoCameraHandsOff = (ctx = lastCtx) => {
    const cf = getState()?.cameraFollow;
    if (cf) { cf.behavior = 'lock'; cf.enabled = false; cf.smart = false; cf.userManual = false; }
    if (ctx?.controls) ctx.controls.enabled = true; // Keep OrbitControls 100% unlocked!
  };

  const markUserCameraOverride = () => {
    if (!active) return false;
    if (userOverrideChapter !== currentChapterIdx) { userOverrideChapter = currentChapterIdx; emitState(); }
    return true;
  };
  const onCanvasInteract = (ev) => { if (active && !ev?.target?.closest?.('#demo-cinema-hud')) markUserCameraOverride(); };

  const attachInteractionListeners = (ctx = lastCtx) => {
    const controls = ctx?.controls || null;
    if (controls && controls !== attachedControls) {
      attachedControls?.removeEventListener?.('start', markUserCameraOverride);
      controls.addEventListener?.('start', markUserCameraOverride);
      attachedControls = controls;
    }
    const canvas = typeof document !== 'undefined' ? document.querySelector('#canvas-container canvas') : null;
    if (canvas && canvas !== attachedCanvas) {
      canvas.addEventListener('pointerdown', onCanvasInteract, { passive: true });
      canvas.addEventListener('wheel', onCanvasInteract, { passive: true });
      attachedCanvas = canvas;
    }
  };

  const detachInteractionListeners = () => {
    attachedControls?.removeEventListener?.('start', markUserCameraOverride);
    if (attachedCanvas) { attachedCanvas.removeEventListener('pointerdown', onCanvasInteract); attachedCanvas.removeEventListener('wheel', onCanvasInteract); }
    attachedControls = null; attachedCanvas = null;
  };

  const reclaimCameraForNewChapter = (nextChapter) => {
    const wasOverridden = userOverrideChapter !== -1;
    userOverrideChapter = -1;
    currentChapterIdx = nextChapter;
    if (wasOverridden && lastCtx.camera && lastCtx.controls) camRig.syncFromCamera(lastCtx.camera, lastCtx.controls);
  };

  const fireCue = (cue) => {
    const nextChap = cue.chapter ?? currentChapterIdx;
    if (nextChap !== currentChapterIdx) reclaimCameraForNewChapter(nextChap);
    currentCue = cue;
    try { sceneActions.execute(cue.action, cue.params || {}); }
    catch (err) { console.error('❌ [DEMO - fireCue]: Lỗi thực thi hành động Showreel Demo', err); }
    if (cue.action === 'cutDynamicCable') {
      camRig.triggerImpactShake?.(cue.params?.shake || 0.24, 0.72);
    }
    configureDemoCameraHandsOff(lastCtx);
    emitState();
  };

  const start = async (startSec = 0) => {
    if (active) { stop({ restore: true }); return false; }
    const st0 = getState();
    const resolved = resolveDemoScriptForMode(st0);
    transportBranchActive = resolved.isTransport;
    activeBranchId = resolved.branchId;
    activeCues = transportBranchActive ? resolved.cues : cues;
    activeChapters = transportBranchActive ? resolved.chapters : chapters;
    scriptDurationSec = transportBranchActive ? resolved.scriptDurationSec : 143.5;
    active = true; paused = false; nextCueIdx = 0; currentCue = activeCues[0] || null;
    currentChapterIdx = 0; userOverrideChapter = -1; timeLapseAccum = 0.05;
    camRig.reset(currentCue);

    sceneActions.captureWorkspaceSnapshot?.(lastCtx);
    snapCaptured = Boolean(lastCtx.camera && lastCtx.controls);
    const st = getState();
    if (st) st.demoActive = true;
    if (typeof document !== 'undefined') document.body?.classList?.add('demo-cinema-active', 'demo-mode-active');

    const simAudio = typeof window !== 'undefined' ? window.simAudio : null;
    if (simAudio && typeof simAudio.setMuted === 'function') prevMutedSimAudio = Boolean(simAudio.muted);
    configureDemoCameraHandsOff(lastCtx); attachInteractionListeners(lastCtx);
    if (shouldUseEnterpriseCc0Audio() && audioMode === 'music') audioMode = 'cc0';
    await audio.play(startSec); applyAudioMode(audioMode);
    while (nextCueIdx < activeCues.length && activeCues[nextCueIdx].tSec <= startSec + 0.05) { fireCue(activeCues[nextCueIdx]); nextCueIdx++; }
    emitState(); return true;
  };

  const togglePause = async () => {
    if (!active) return false;
    if (paused) { paused = false; await audio.resume(); if (audioMode === 'cc0') cc0Audio.start(); }
    else { paused = true; audio.pause(); cc0Audio.pause(); }
    emitState();
    return paused;
  };

  const toggleMute = () => {
    const nextMode = audioMode === 'muted' ? (shouldUseEnterpriseCc0Audio() ? 'cc0' : 'music') : 'muted';
    applyAudioMode(nextMode);
    emitState();
    return audioMode === 'muted';
  };

  const cycleAudioMode = () => {
    const order = shouldUseEnterpriseCc0Audio() ? ['cc0', 'muted'] : ['music', 'cc0', 'muted'];
    const next = order[(order.indexOf(audioMode) + 1) % order.length];
    applyAudioMode(next);
    emitState();
    return audioMode;
  };

  const jumpToChapter = (chapterIndex) => {
    if (!active || !activeChapters[chapterIndex]) return false;
    const ch = activeChapters[chapterIndex];
    audio.seek(ch.tSec);
    let targetIdx = activeCues.findIndex((c) => c.tSec >= ch.tSec - 0.05);
    if (targetIdx < 0) targetIdx = 0;
    nextCueIdx = targetIdx;
    reclaimCameraForNewChapter(chapterIndex);
    if (!transportBranchActive && chapterIndex >= 3 && chapterIndex <= 5 && (getPhy()?.groundClearance || 0) < 0.35) {
      sceneActions.execute('trialLift', {});
    }
    fireCue(activeCues[nextCueIdx]);
    nextCueIdx++;
    emitState();
    return true;
  };

  const stop = ({ restore = true } = {}) => {
    if (!active) return false;
    active = false; paused = false; userOverrideChapter = -1;
    audio.stop(220); cc0Audio.stop(); detachInteractionListeners();
    const st = getState(); if (st) st.demoActive = false;
    if (typeof document !== 'undefined') document.body?.classList?.remove('demo-cinema-active', 'demo-mode-active');
    const simAudio = typeof window !== 'undefined' ? window.simAudio : null;
    if (simAudio && prevMutedSimAudio !== null && typeof simAudio.setMuted === 'function') { simAudio.setMuted(prevMutedSimAudio); prevMutedSimAudio = null; }
    if (restore) {
      try { (sceneActions.restoreWorkspaceSnapshot || sceneActions.restoreCleanWorkspace)?.(lastCtx); }
      catch (err) { console.error('❌ [DEMO - stop]: Lỗi khôi phục trạng thái gốc sau Demo', err); }
    }
    emitState(); return true;
  };

  audio.onEnded(() => { if (active) stop({ restore: true }); });

  const applyCameraFrame = (dt = 1 / 60, ctx = null) => {
    if (!active) return false;
    const camera = ctx?.camera || lastCtx.camera, controls = ctx?.controls || lastCtx.controls;
    if (camera) lastCtx.camera = camera;
    if (controls) { lastCtx.controls = controls; attachInteractionListeners(lastCtx); }
    if (userOverrideChapter === currentChapterIdx) return { overridden: true, chapterIndex: currentChapterIdx };
    return camRig.step({
      dt, paused, cue: currentCue || activeCues[0], beat: lastBeat,
      camera, controls, state: ctx?.state || getState(), phy: ctx?.phy || getPhy()
    });
  };

  const onFrame = (dt = 1 / 60, ctx = null) => {
    if (ctx?.camera) lastCtx.camera = ctx.camera;
    if (ctx?.controls) lastCtx.controls = ctx.controls;
    if (ctx?.envManager) lastCtx.envManager = ctx.envManager;
    if (!active) return false;
    if (!snapCaptured && (lastCtx.camera || lastCtx.controls)) {
      sceneActions.captureCameraPoseIfMissing?.(lastCtx);
      snapCaptured = Boolean(lastCtx.camera && lastCtx.controls);
      configureDemoCameraHandsOff(lastCtx);
      attachInteractionListeners(lastCtx);
    }

    const beat = audio.sampleBeatEnergy();
    lastBeat = beat;
    const t = beat.timeSec, duration = Math.min(audio.getDuration(), scriptDurationSec);

    if (!paused) {
      while (nextCueIdx < activeCues.length && t >= activeCues[nextCueIdx].tSec) { fireCue(activeCues[nextCueIdx]); nextCueIdx++; }
      sceneActions.stepTransitions?.(dt);
      if (currentChapterIdx === 0 && t < (transportBranchActive ? 4.8 : 19.0)) {
        timeLapseAccum += dt;
        if (timeLapseAccum >= 0.04) {
          timeLapseAccum = 0;
          const mappedT = transportBranchActive ? (4.0 + (t / 4.8) * 6.0) : t;
          sceneActions.applyTimeLapseAt?.(mappedT, lastCtx.envManager);
        }
      }
      beatPulseDecay = beat.isBeatHit ? 1.0 : Math.max(0, beatPulseDecay - dt * 4.5);
      if (!ctx?.deferCamera) applyCameraFrame(dt, ctx);
      if (t >= duration - 0.15 && duration > 10) { stop({ restore: true }); return true; }
    }

    onUpdate?.({
      timeSec: t, durationSec: duration, progress: duration > 0 ? Math.min(1, t / duration) : 0,
      bass: beat.bass, energy: beat.energy, isBeatHit: beat.isBeatHit, beatPulse: beatPulseDecay,
      bars: beat.bars, chapterIndex: currentChapterIdx, cue: currentCue
    });
    return true;
  };

  return {
    start, stop, toggle: () => (active ? stop({ restore: true }) : start(0)),
    togglePause, toggleMute, cycleAudioMode, getAudioMode: () => audioMode, jumpToChapter, onFrame, applyCameraFrame, markUserCameraOverride,
    isUserOverriding: () => active && userOverrideChapter === currentChapterIdx,
    isActive: () => active, isPaused: () => paused,
    getCurrentChapterIndex: () => currentChapterIdx, getChapters: () => activeChapters, getCues: () => activeCues,
    isTransportBranch: () => transportBranchActive,
    getBranchId: () => activeBranchId
  };
}
