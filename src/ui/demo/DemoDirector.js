// @purpose: Đạo diễn trình diễn 3D Demo theo nhịp beat (khớp audio.currentTime, tự điều chỉnh tốc độ Flycam nhanh/chậm theo năng lượng trống Bass, chuyển chương & khôi phục sạch)
import { createDemoAudioBeatEngine } from './DemoAudioBeatEngine.js';
import { DEMO_CHAPTERS, DEMO_CUES } from './DemoTimelineScript.js';
import { createDemoSceneActions } from './DemoSceneActions.js';

export function createDemoDirector({
  runtime = null,
  audioEngine = null,
  actions = null,
  cues = DEMO_CUES,
  chapters = DEMO_CHAPTERS,
  onUpdate = null,
  onStateChange = null
} = {}) {
  const audio = audioEngine || createDemoAudioBeatEngine();
  const sceneActions = actions || createDemoSceneActions(runtime);

  let active = false;
  let paused = false;
  let nextCueIdx = 0;
  let currentCue = null;
  let currentChapterIdx = 0;
  let smoothYawRate = 0.10;
  let smoothPitchAmp = 0.06;
  let beatPulseDecay = 0;
  let prevMutedSimAudio = null;

  const getState = () => runtime?.state || (typeof window !== 'undefined' ? window.__LIFTING_RUNTIME__?.state : null);

  const emitState = () => {
    onStateChange?.({
      active,
      paused,
      muted: audio.isMuted(),
      chapterIndex: currentChapterIdx,
      chapters,
      cue: currentCue
    });
  };

  const enableFlycam = (yawRate = 0.12) => {
    const st = getState();
    if (st?.cameraFollow) {
      st.cameraFollow.flycamYawRate = yawRate;
      st.cameraFollow.userManual = false;
    }
    const flyBtn = typeof document !== 'undefined' ? document.getElementById('btn-cam-flycam') : null;
    if (flyBtn && typeof flyBtn.click === 'function') flyBtn.click();
  };

  const fireCue = (cue) => {
    currentCue = cue;
    currentChapterIdx = cue.chapter ?? currentChapterIdx;
    try {
      sceneActions.execute(cue.action, cue.params || {});
    } catch (err) {
      console.error('❌ [DEMO - fireCue]: Lỗi thực thi hành động kịch bản Demo', err);
    }

    const st = getState();
    if (st?.cameraFollow) {
      if (cue.action === 'setProjectionAndTheme' && cue.params?.mode2D) {
        st.cameraFollow.flycamYawRate = 0.04;
      } else {
        st.cameraFollow.behavior = 'flycam';
        st.cameraFollow.enabled = true;
        st.cameraFollow.smart = true;
        st.cameraFollow.userManual = false;
        if (cue.beatPunch && Number.isFinite(st.cameraFollow.flycamPhase)) {
          st.cameraFollow.flycamPhase += 0.42;
        }
      }
    }
    emitState();
  };

  const start = async (startSec = 0) => {
    if (active) { stop(); return false; }
    active = true;
    paused = false;
    nextCueIdx = 0;
    currentCue = cues[0] || null;
    currentChapterIdx = 0;
    smoothYawRate = currentCue?.yawRate ?? 0.10;
    smoothPitchAmp = currentCue?.pitchAmp ?? 0.06;

    const st = getState();
    if (st) st.demoActive = true;
    if (typeof document !== 'undefined') document.body?.classList?.add('demo-mode-active');

    // Temporarily soften ambient crane winch audio so the soundtrack shines cleanly
    const simAudio = typeof window !== 'undefined' ? window.simAudio : null;
    if (simAudio && typeof simAudio.setMuted === 'function') {
      prevMutedSimAudio = Boolean(simAudio.muted);
    }

    enableFlycam(smoothYawRate);
    await audio.play(startSec);

    // Fire initial cue immediately so Act 1 starts on frame 0
    while (nextCueIdx < cues.length && cues[nextCueIdx].tSec <= startSec + 0.05) {
      fireCue(cues[nextCueIdx]);
      nextCueIdx++;
    }
    emitState();
    return true;
  };

  const togglePause = async () => {
    if (!active) return false;
    if (paused) {
      paused = false;
      await audio.resume();
    } else {
      paused = true;
      audio.pause();
    }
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
    // Find exact cue matching chapter start
    let targetIdx = cues.findIndex((c) => c.tSec >= ch.tSec - 0.05);
    if (targetIdx < 0) targetIdx = 0;
    nextCueIdx = targetIdx;
    currentChapterIdx = chapterIndex;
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
    if (typeof document !== 'undefined') document.body?.classList?.remove('demo-mode-active');

    const simAudio = typeof window !== 'undefined' ? window.simAudio : null;
    if (simAudio && prevMutedSimAudio !== null && typeof simAudio.setMuted === 'function') {
      simAudio.setMuted(prevMutedSimAudio);
      prevMutedSimAudio = null;
    }

    if (restore) {
      try { sceneActions.restoreCleanWorkspace(); } catch (err) {
        console.error('❌ [DEMO - stop]: Lỗi khôi phục cảnh sau Demo', err);
      }
    }
    emitState();
    return true;
  };

  audio.onEnded(() => {
    if (active) stop({ restore: true });
  });

  /**
   * Called at 60Hz from MainAnimationLoop. Drives beat-locked cues and music-reactive Flycam motion.
   */
  const onFrame = (dt = 1 / 60) => {
    if (!active) return false;
    const beat = audio.sampleBeatEnergy();
    const t = beat.timeSec;
    const duration = audio.getDuration();

    if (!paused) {
      while (nextCueIdx < cues.length && t >= cues[nextCueIdx].tSec) {
        fireCue(cues[nextCueIdx]);
        nextCueIdx++;
      }

      // Music-reactive Flycam speed: slow & dreamy on Intro/Breakdown/Outro, fast & punchy on Drops!
      const targetYaw = currentCue?.yawRate ?? 0.14;
      const targetPitchAmp = currentCue?.pitchAmp ?? 0.08;
      const alpha = Math.min(1, Math.max(0.04, dt * 4.0));
      smoothYawRate += (targetYaw - smoothYawRate) * alpha;
      smoothPitchAmp += (targetPitchAmp - smoothPitchAmp) * alpha;
      beatPulseDecay = beat.isBeatHit ? 1.0 : Math.max(0, beatPulseDecay - dt * 4.5);

      const st = getState();
      const cf = st?.cameraFollow;
      if (cf && cf.behavior === 'flycam' && !cf.userManual) {
        const dirSign = smoothYawRate >= 0 ? 1 : -1;
        const speedMult = 0.65 + beat.energy * 1.15;
        const liveYaw = smoothYawRate * speedMult + dirSign * beat.bass * 0.16;
        cf.flycamYawRate = Math.max(-0.85, Math.min(0.85, liveYaw));
        cf.flycamPitch = 0.26 + Math.sin(t * 0.55) * smoothPitchAmp + beat.bass * 0.035;
      }

      if (t >= duration - 0.15 && duration > 10) {
        stop({ restore: true });
        return true;
      }
    }

    onUpdate?.({
      timeSec: t,
      durationSec: duration,
      progress: duration > 0 ? Math.min(1, t / duration) : 0,
      bass: beat.bass,
      energy: beat.energy,
      isBeatHit: beat.isBeatHit,
      beatPulse: beatPulseDecay,
      bars: beat.bars,
      chapterIndex: currentChapterIdx,
      cue: currentCue
    });
    return true;
  };

  return {
    start,
    stop,
    toggle: () => (active ? stop({ restore: true }) : start(0)),
    togglePause,
    toggleMute,
    jumpToChapter,
    onFrame,
    isActive: () => active,
    isPaused: () => paused,
    getCurrentChapterIndex: () => currentChapterIdx,
    getChapters: () => chapters,
    getCues: () => cues
  };
}
