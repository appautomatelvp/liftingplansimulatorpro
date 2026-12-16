// @purpose: Đạo diễn Showreel 3D Zero-Rebuild 60 FPS (Time-Lapse 19s đầu, 4 chế độ camera mượt, Section-Scoped Mouse Override theo Hồi & Snapshot/Restore 100%)
import { createDemoAudioBeatEngine } from './DemoAudioBeatEngine.js';
import { createCc0IndustrialAudio, shouldUseEnterpriseCc0Audio } from './Cc0IndustrialAudio.js';
import { DEMO_CHAPTERS, DEMO_CUES, DEFAULT_DEMO_DURATION_SEC, resolveDemoScriptForMode } from './DemoTimelineScript.js';
import { createDemoSceneActions } from './DemoSceneActions.js';
import { createDemoCameraRig } from './DemoCameraRig.js';
import { createTraitDrivenDemoRunner } from './choreography/TraitDrivenDemoRunner.js';
import { prepareDemoSceneBeforeStart, restoreDemoSharpnessLocks, createThrottledAssemblyBoundsCache } from './choreography/DemoPrewarmAndAntiCull.js';
import { createDemoSmartOverlayScheduler } from './choreography/DemoSmartOverlayScheduler.js';
import { getCachedTransferLayout } from '../../graphics/TransportRigBuilder.js';
import { createDemoBeatCinemaDirector } from './choreography/DemoBeatCinemaDirector.js';

export const DEMO_HUD_THROTTLE_MS = 100;

export function createDemoDirector({
  runtime = null, audioEngine = null, actions = null, cameraRig = null,
  cues = DEMO_CUES, chapters = DEMO_CHAPTERS, onUpdate = null, onStateChange = null
} = {}) {
  const audio = audioEngine || createDemoAudioBeatEngine();
  const cc0Audio = createCc0IndustrialAudio();
  const sceneActions = actions || createDemoSceneActions(runtime);
  const camRig = cameraRig || createDemoCameraRig();
  const traitRunner = createTraitDrivenDemoRunner({ getState: () => getState(), getPhy: () => getPhy(), getWin: () => (typeof window !== 'undefined' ? window : null), sceneActions, isMuted: () => audioMode === 'muted' });
  const overlaySched = createDemoSmartOverlayScheduler({ sceneActions });
  const beatDirector = createDemoBeatCinemaDirector();
  const boundsCache = createThrottledAssemblyBoundsCache({ strideFrames: 10 });
  let prewarmSnap = null;

  let activeCues = cues, activeChapters = chapters, transportBranchActive = false, activeBranchId = 'open_yard', scriptDurationSec = DEFAULT_DEMO_DURATION_SEC;
  let active = false, paused = false, nextCueIdx = 0, currentCue = null, currentChapterIdx = 0;
  let audioMode = shouldUseEnterpriseCc0Audio() ? 'cc0' : 'music';
  let userOverrideChapter = -1, snapCaptured = false, beatPulseDecay = 0, timeLapseAccum = 0.05, hudUpdateAccum = 0.1;
  let lastBeat = { timeSec: 0, bass: 0, energy: 0, isBeatHit: false, bars: new Float32Array(8) };
  let lastCtx = { camera: null, controls: null, envManager: null, scene: null };
  let attachedControls = null, attachedCanvas = null, prevMutedSimAudio = null;

  const getWin = () => (typeof window !== 'undefined' ? window : null);
  const getState = () => runtime?.state || getWin()?.__LIFTING_RUNTIME__?.state || null;
  const getPhy = () => runtime?.phy || getWin()?.__LIFTING_RUNTIME__?.phy || null;

  const emitState = () => onStateChange?.({
    active, paused, muted: audioMode === 'muted', audioMode, chapterIndex: currentChapterIdx,
    userOverrideActive: userOverrideChapter === currentChapterIdx, chapters: activeChapters, cue: currentCue,
    transportBranchActive, branchId: activeBranchId, archetype: beatDirector.getActiveArchetype?.() || null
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
    if (controls && controls !== attachedControls) { attachedControls?.removeEventListener?.('start', markUserCameraOverride); controls.addEventListener?.('start', markUserCameraOverride); attachedControls = controls; }
    const canvas = (!attachedCanvas || attachedCanvas.isConnected === false) && typeof document !== 'undefined' ? document.querySelector('#canvas-container canvas') : attachedCanvas;
    if (canvas && canvas !== attachedCanvas) { canvas.addEventListener('pointerdown', onCanvasInteract, { passive: true }); canvas.addEventListener('wheel', onCanvasInteract, { passive: true }); attachedCanvas = canvas; }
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
    if (wasOverridden && lastCtx.camera && lastCtx.controls) {
      camRig.syncFromCamera(lastCtx.camera, lastCtx.controls);
      beatDirector.syncFromCamera?.(lastCtx.camera, lastCtx.controls);
    }
  };

  const fireCue = (cue) => {
    const nextChap = cue.chapter ?? currentChapterIdx;
    if (nextChap !== currentChapterIdx) reclaimCameraForNewChapter(nextChap);
    currentCue = cue;
    try { sceneActions.execute(cue.action, cue.params || {}); traitRunner.syncFromDirectorCue(cue); overlaySched.scheduleForAction(cue.action, cue.params, nextChap); }
    catch (err) { console.error('❌ [DEMO - fireCue]: Lỗi thực thi hành động Showreel Demo', err); }
    if (cue.action === 'cutDynamicCable') { camRig.triggerImpactShake?.(cue.params?.shake || 0.24, 0.72); beatDirector.triggerImpactShake?.(cue.params?.shake || 0.24, 0.65); }
    configureDemoCameraHandsOff(lastCtx); emitState();
  };

  const syncTimelineToTrackDuration = (durSec) => {
    const resolved = resolveDemoScriptForMode(getState() || {}, Math.max(60, Number(durSec) || DEFAULT_DEMO_DURATION_SEC));
    transportBranchActive = resolved.isTransport; activeBranchId = resolved.branchId;
    activeCues = resolved.cues; activeChapters = traitRunner.resolveHudChapters(resolved.chapters); scriptDurationSec = resolved.scriptDurationSec;
    return resolved;
  };

  const start = async (startSec = 0) => {
    if (active) { stop({ restore: true }); return false; }
    syncTimelineToTrackDuration(audio.getDuration());
    active = true; paused = false; nextCueIdx = 0; currentCue = activeCues[0] || null;
    sceneActions.cancelTransitions?.();
    currentChapterIdx = 0; userOverrideChapter = -1; timeLapseAccum = 0.05;
    camRig.reset(currentCue);
    const comp = traitRunner.prepareForStart(scriptDurationSec);
    const w = getWin();
    const sc = lastCtx.scene || w?.sceneRenderer?.scene || null;
    const cam0 = lastCtx.camera || w?.sceneRenderer?.camera || null;
    const origCamFov = cam0?.fov;
    sceneActions.captureWorkspaceSnapshot?.(lastCtx); snapCaptured = Boolean(lastCtx.camera && lastCtx.controls);
    prewarmSnap = (await prepareDemoSceneBeforeStart({ win: w, camera: cam0, maxWaitMs: 900 }))?.snap || null;
    if (prewarmSnap && Number.isFinite(origCamFov)) prewarmSnap.prevFov = origCamFov;
    beatDirector.reset({ ...(getState() || {}), ...(comp?.traits || {}), layout: getCachedTransferLayout(getState() || {}) }, { scene: sc, win: w, durationSec: scriptDurationSec });
    beatDirector.applyCameraFrame({ dt: 1 / 60, paused: true, camera: cam0, controls: lastCtx.controls || w?.sceneRenderer?.controls || null, state: getState(), phy: getPhy(), layout: getCachedTransferLayout(getState() || {}), beat: { timeSec: startSec, bass: 0 }, durationSec: scriptDurationSec, actIndex: 0, scene: sc, win: w });
    boundsCache.markDirty();
    overlaySched.onDemoEnter();
    const st = getState(); if (st) st.demoActive = true;
    if (typeof document !== 'undefined') document.body?.classList?.add('demo-cinema-active', 'demo-mode-active');

    const simAudio = typeof window !== 'undefined' ? window.simAudio : null;
    if (simAudio && typeof simAudio.setMuted === 'function') prevMutedSimAudio = Boolean(simAudio.muted);
    configureDemoCameraHandsOff(lastCtx); attachInteractionListeners(lastCtx);
    if (shouldUseEnterpriseCc0Audio() && audioMode === 'music') audioMode = 'cc0';
    await Promise.race([Promise.resolve(audio.play(startSec)).catch(() => {}), new Promise((r) => setTimeout(r, 120))]);
    applyAudioMode(audioMode);
    while (nextCueIdx < activeCues.length && activeCues[nextCueIdx].tSec <= startSec + 0.05) { fireCue(activeCues[nextCueIdx]); nextCueIdx++; }
    emitState(); return true;
  };

  const togglePause = async () => {
    if (!active) return false;
    paused = !paused;
    if (!paused) { await audio.resume(); if (audioMode === 'cc0') cc0Audio.start(); } else { audio.pause(); cc0Audio.pause(); }
    emitState(); return paused;
  };
  const toggleMute = () => { applyAudioMode(audioMode === 'muted' ? (shouldUseEnterpriseCc0Audio() ? 'cc0' : 'music') : 'muted'); emitState(); return audioMode === 'muted'; };
  const cycleAudioMode = () => { const order = shouldUseEnterpriseCc0Audio() ? ['cc0', 'muted'] : ['music', 'cc0', 'muted']; applyAudioMode(order[(order.indexOf(audioMode) + 1) % order.length]); emitState(); return audioMode; };
  const jumpToChapter = (chapterIndex) => {
    if (!active || !activeChapters[chapterIndex]) return false;
    const ch = activeChapters[chapterIndex]; sceneActions.cancelTransitions?.();
    audio.seek(ch.tSec); nextCueIdx = Math.max(0, activeCues.findIndex((c) => c.tSec >= ch.tSec - 0.05));
    reclaimCameraForNewChapter(chapterIndex); traitRunner.getPhysicsAdapter?.()?.prepareRigForChapterJump?.(chapterIndex);
    if (!transportBranchActive && chapterIndex >= 3 && chapterIndex <= 5 && (getPhy()?.groundClearance || 0) < 0.35) sceneActions.execute('trialLift', {});
    fireCue(activeCues[nextCueIdx]); nextCueIdx++; emitState(); return true;
  };

  const stop = ({ restore = true } = {}) => {
    if (!active) return false;
    active = false; paused = false; userOverrideChapter = -1;
    sceneActions.cancelTransitions?.();
    audio.stop(220); cc0Audio.stop(); detachInteractionListeners();
    const st = getState(); if (st) st.demoActive = false;
    restoreDemoSharpnessLocks(prewarmSnap, { win: typeof window !== 'undefined' ? window : null, camera: lastCtx.camera }); prewarmSnap = null;
    if (typeof document !== 'undefined') document.body?.classList?.remove('demo-cinema-active', 'demo-mode-active');
    const simAudio = typeof window !== 'undefined' ? window.simAudio : null;
    if (simAudio && prevMutedSimAudio !== null && typeof simAudio.setMuted === 'function') { simAudio.setMuted(prevMutedSimAudio); prevMutedSimAudio = null; }
    if (restore) {
      try { traitRunner.stopAndRestore(); (sceneActions.restoreWorkspaceSnapshot || sceneActions.restoreCleanWorkspace)?.(lastCtx); }
      catch (err) { console.error('❌ [DEMO - stop]: Lỗi khôi phục trạng thái gốc sau Demo', err); }
    }
    overlaySched.onDemoExit(); emitState(); return true;
  };

  audio.onEnded(() => { if (active) stop({ restore: true }); });

  const applyCameraFrame = (dt = 1 / 60, ctx = null) => {
    if (!active) return false;
    const camera = ctx?.camera || lastCtx.camera, controls = ctx?.controls || lastCtx.controls;
    if (camera) lastCtx.camera = camera;
    if (controls) { lastCtx.controls = controls; attachInteractionListeners(lastCtx); }
    if (userOverrideChapter === currentChapterIdx) return { overridden: true, chapterIndex: currentChapterIdx };
    const st = ctx?.state || getState(), phy = ctx?.phy || getPhy();
    const shotOv = traitRunner.getCurrentShotOverride({ userOverriding: false });
    if (cameraRig) return camRig.step({ dt, paused, cue: currentCue || activeCues[0] || {}, beat: lastBeat, shotOverride: shotOv, camera, controls, state: st, phy });
    const cueShotId = (currentCue?.action === 'transportUnlockTwistlocks' || currentCue?.action === 'demoStsDockContainer') ? currentCue.camPreset : null;
    const w = getWin();
    return beatDirector.applyCameraFrame({ dt, paused, camera, controls, state: st, phy, layout: getCachedTransferLayout(st), beat: lastBeat, durationSec: scriptDurationSec, desiredShotId: cueShotId || shotOv?.shotId || null, actIndex: currentChapterIdx, userOverriding: false, scene: ctx?.scene || lastCtx.scene || w?.sceneRenderer?.scene || null, win: w });
  };

  const onFrame = (dt = 1 / 60, ctx = null) => {
    if (ctx) { if (ctx.camera) lastCtx.camera = ctx.camera; if (ctx.controls) lastCtx.controls = ctx.controls; if (ctx.envManager) lastCtx.envManager = ctx.envManager; if (ctx.scene) lastCtx.scene = ctx.scene; }
    if (!active) return false;
    if (!snapCaptured && (lastCtx.camera || lastCtx.controls)) {
      sceneActions.captureCameraPoseIfMissing?.(lastCtx); snapCaptured = Boolean(lastCtx.camera && lastCtx.controls);
      configureDemoCameraHandsOff(lastCtx); attachInteractionListeners(lastCtx);
    }
    const beat = audio.sampleBeatEnergy(); lastBeat = beat;
    const liveDur = audio.getDuration();
    if (Math.abs(liveDur - scriptDurationSec) > 1.5 && liveDur >= 60) { syncTimelineToTrackDuration(liveDur); emitState(); }
    const t = beat.timeSec, duration = scriptDurationSec;

    if (!paused) {
      while (nextCueIdx < activeCues.length) {
        const nextC = activeCues[nextCueIdx];
        const due = nextC.beatSynced ? ((t >= nextC.tSec - 0.35 && beat.isBeatHit) || t >= nextC.tSec + 0.85) : (t >= nextC.tSec);
        if (!due) break;
        fireCue(nextC); nextCueIdx++;
      }
      sceneActions.stepTransitions?.(dt); traitRunner.step(dt, NaN); overlaySched.step(dt);
      const act1End = activeChapters[1]?.tSec || 16.5;
      if (currentChapterIdx === 0 && t < act1End) {
        timeLapseAccum += dt;
        if (timeLapseAccum >= 0.15) { timeLapseAccum = 0; sceneActions.applyTimeLapseAt?.((t / Math.max(1, act1End)) * 19.0, lastCtx.envManager); }
      }
      beatPulseDecay = beat.isBeatHit ? 1.0 : Math.max(0, beatPulseDecay - dt * 4.5);
      if (!ctx?.deferCamera) applyCameraFrame(dt, ctx);
      if (t >= duration - 0.15 && duration > 10) { stop({ restore: true }); return true; }
    }

    hudUpdateAccum += Math.max(0, Number(dt) || (1 / 60));
    if (hudUpdateAccum >= DEMO_HUD_THROTTLE_MS / 1000) {
      hudUpdateAccum = 0;
      onUpdate?.({
        timeSec: t, durationSec: duration, progress: duration > 0 ? Math.min(1, t / duration) : 0,
        bass: beat.bass, energy: beat.energy, isBeatHit: beat.isBeatHit, beatPulse: beatPulseDecay,
        bars: beat.bars, chapterIndex: currentChapterIdx, cue: currentCue,
        sopCaption: traitRunner.getThrottledCaption((getState()?.lang || 'vi') !== 'en')
      });
    }
    return true;
  };

  const cycleArchetype = () => { const w = getWin(); const res = beatDirector.cycleArchetype?.({ durationSec: scriptDurationSec, scene: lastCtx.scene || w?.sceneRenderer?.scene || null, win: w }); emitState(); return res?.archetype || null; };
  const setArchetype = (styleId) => { const w = getWin(); const res = beatDirector.setArchetype?.(styleId, { durationSec: scriptDurationSec, scene: lastCtx.scene || w?.sceneRenderer?.scene || null, win: w }); emitState(); return res?.archetype || null; };
  return {
    start, stop, toggle: () => (active ? stop({ restore: true }) : start(0)), togglePause, toggleMute, cycleAudioMode,
    getAudioMode: () => audioMode, jumpToChapter, onFrame, applyCameraFrame, markUserCameraOverride,
    cycleArchetype, setArchetype, getActiveArchetype: () => beatDirector.getActiveArchetype?.() || null, getSceneDna: () => beatDirector.getSceneDna?.() || null,
    isUserOverriding: () => active && userOverrideChapter === currentChapterIdx, isActive: () => active, isPaused: () => paused,
    getCurrentChapterIndex: () => currentChapterIdx, getChapters: () => activeChapters, getCues: () => activeCues,
    isTransportBranch: () => transportBranchActive, getBranchId: () => activeBranchId,
    getTraitRunner: () => traitRunner, getCinemaDirector: () => beatDirector, getOverlayScheduler: () => overlaySched
  };
}
