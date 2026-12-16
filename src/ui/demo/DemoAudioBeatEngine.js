// @purpose: Bộ phát nhạc Demo & phân tích nhịp beat thời gian thực bằng Web Audio API (đồng hồ gốc audio.currentTime, đo trống Bass 20-150Hz, 8 cột EQ zero-GC & fallback headless)

const DEFAULT_TRACK_URL = '/audio/safelift-demo-theme.mp3';

/**
 * Pure beat-energy analyzer over a Web Audio byte frequency buffer (0..255).
 * Extracted so unit tests can verify bass kick detection & 8-bar EQ deterministically.
 */
export function analyzeFrequencyBins(freqBytes, prevBassAvg = 0, outBars = null) {
  const bars = outBars || new Float32Array(8);
  const len = freqBytes?.length || 0;
  if (!len) {
    bars.fill(0);
    return { bass: 0, mid: 0, high: 0, energy: 0, isBeatHit: false, nextBassAvg: prevBassAvg * 0.9, bars };
  }

  // FFT 256 at 44.1/48kHz -> ~180Hz/bin; bins 0..3 = sub/kick bass, 4..18 = mid, 19..48 = high
  const bassEnd = Math.min(len, 4);
  const midEnd = Math.min(len, 20);
  const highEnd = Math.min(len, 52);

  let bassSum = 0, midSum = 0, highSum = 0;
  for (let i = 0; i < bassEnd; i++) bassSum += freqBytes[i];
  for (let i = bassEnd; i < midEnd; i++) midSum += freqBytes[i];
  for (let i = midEnd; i < highEnd; i++) highSum += freqBytes[i];

  const bass = bassSum / (Math.max(1, bassEnd) * 255);
  const mid = midSum / (Math.max(1, midEnd - bassEnd) * 255);
  const high = highSum / (Math.max(1, highEnd - midEnd) * 255);
  const energy = Math.min(1, bass * 0.55 + mid * 0.30 + high * 0.15);

  const nextBassAvg = prevBassAvg * 0.88 + bass * 0.12;
  const isBeatHit = bass > 0.42 && bass > nextBassAvg * 1.22;

  // Fill 8 logarithmic-feeling EQ bars for the cinematic demo HUD
  const ranges = [
    [0, 1], [1, 3], [3, 6], [6, 10], [10, 16], [16, 24], [24, 36], [36, 54]
  ];
  for (let b = 0; b < 8; b++) {
    const s = Math.min(len - 1, ranges[b][0]);
    const e = Math.min(len, Math.max(s + 1, ranges[b][1]));
    let acc = 0;
    for (let k = s; k < e; k++) acc += freqBytes[k];
    bars[b] = Math.min(1, acc / ((e - s) * 255));
  }

  return { bass, mid, high, energy, isBeatHit, nextBassAvg, bars };
}

export function createDemoAudioBeatEngine({ trackUrl = DEFAULT_TRACK_URL, fallbackDurationSec = 144.005 } = {}) {
  let audioEl = null;
  let audioCtx = null;
  let analyser = null;
  let sourceNode = null;
  let gainNode = null;
  let freqData = null;

  const eqBars = new Float32Array(8);
  let playing = false;
  let paused = false;
  let muted = false;
  let prevBassAvg = 0.18;
  let lastBeatTimeSec = -10;
  let fallbackElapsedSec = 0;
  let lastTickPerfMs = 0;
  let usingFallbackClock = false;
  let endedCb = null;

  const ensureNodes = () => {
    if (audioEl || typeof window === 'undefined' || typeof Audio === 'undefined') return;
    audioEl = new Audio(trackUrl);
    audioEl.crossOrigin = 'anonymous';
    audioEl.preload = 'auto';
    audioEl.loop = false;
    audioEl.volume = 0.82;
    audioEl.addEventListener('ended', () => {
      playing = false;
      paused = false;
      endedCb?.();
    });

    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (Ctx) {
      try {
        audioCtx = new Ctx();
        sourceNode = audioCtx.createMediaElementSource(audioEl);
        analyser = audioCtx.createAnalyser();
        analyser.fftSize = 256;
        analyser.smoothingTimeConstant = 0.72;
        gainNode = audioCtx.createGain();
        gainNode.gain.value = muted ? 0 : 0.88;
        sourceNode.connect(analyser);
        analyser.connect(gainNode);
        gainNode.connect(audioCtx.destination);
        freqData = new Uint8Array(analyser.frequencyBinCount);
      } catch (err) {
        console.warn('[DemoAudioBeatEngine] Web Audio analyser unavailable, falling back to audio clock:', err?.message);
        analyser = null;
      }
    }
  };

  const getCurrentTime = () => {
    if (!playing && !paused) return 0;
    if (!usingFallbackClock && audioEl && Number.isFinite(audioEl.currentTime)) {
      return audioEl.currentTime;
    }
    if (playing && !paused) {
      const now = performance.now();
      fallbackElapsedSec += Math.max(0, (now - lastTickPerfMs) / 1000);
      lastTickPerfMs = now;
    }
    return Math.min(fallbackDurationSec, fallbackElapsedSec);
  };

  const getDuration = () => {
    if (audioEl && Number.isFinite(audioEl.duration) && audioEl.duration > 10) return audioEl.duration;
    return fallbackDurationSec;
  };

  const play = async (startSec = 0) => {
    ensureNodes();
    playing = true;
    paused = false;
    prevBassAvg = 0.18;
    lastBeatTimeSec = -10;
    fallbackElapsedSec = Math.max(0, Number(startSec) || 0);
    lastTickPerfMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    usingFallbackClock = true;

    if (audioEl) {
      try {
        if (audioCtx && audioCtx.state === 'suspended') await audioCtx.resume();
        audioEl.currentTime = Math.max(0, Number(startSec) || 0);
        if (gainNode && audioCtx) {
          gainNode.gain.cancelScheduledValues(audioCtx.currentTime);
          gainNode.gain.setValueAtTime(muted ? 0 : 0.88, audioCtx.currentTime);
        }
        await audioEl.play();
        if (audioEl.readyState >= 2 && !audioEl.paused) usingFallbackClock = false;
      } catch (err) {
        console.warn('[DemoAudioBeatEngine] Audio playback blocked/unavailable, running synchronized fallback clock:', err?.message);
        usingFallbackClock = true;
      }
    }
    return true;
  };

  const pause = () => {
    if (!playing || paused) return;
    getCurrentTime();
    paused = true;
    try { audioEl?.pause?.(); } catch (_) { /* ignore */ }
  };

  const resume = async () => {
    if (!playing || !paused) return;
    paused = false;
    lastTickPerfMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (!usingFallbackClock && audioEl) {
      try {
        if (audioCtx && audioCtx.state === 'suspended') await audioCtx.resume();
        await audioEl.play();
      } catch (_) {
        usingFallbackClock = true;
      }
    }
  };

  const seek = (sec) => {
    const t = Math.max(0, Math.min(getDuration() - 0.1, Number(sec) || 0));
    fallbackElapsedSec = t;
    lastTickPerfMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (audioEl) {
      try { audioEl.currentTime = t; } catch (_) { /* ignore */ }
    }
    lastBeatTimeSec = t - 0.5;
  };

  const setMuted = (flag) => {
    muted = Boolean(flag);
    if (audioEl) audioEl.muted = muted;
    if (gainNode && audioCtx) {
      gainNode.gain.setValueAtTime(muted ? 0 : 0.88, audioCtx.currentTime);
    }
  };

  const stop = (fadeMs = 200) => {
    playing = false;
    paused = false;
    eqBars.fill(0);
    if (audioEl) {
      if (gainNode && audioCtx && fadeMs > 0) {
        try {
          const now = audioCtx.currentTime;
          gainNode.gain.cancelScheduledValues(now);
          gainNode.gain.setTargetAtTime(0.0001, now, fadeMs / 4000);
        } catch (_) { /* ignore */ }
      }
      try { audioEl.pause(); audioEl.currentTime = 0; } catch (_) { /* ignore */ }
    }
  };

  const sampleBeatEnergy = () => {
    const t = getCurrentTime();
    if (!playing || paused) {
      eqBars.fill(0);
      return { timeSec: t, bass: 0, mid: 0, high: 0, energy: 0, isBeatHit: false, bars: eqBars };
    }
    if (analyser && freqData && !usingFallbackClock) {
      analyser.getByteFrequencyData(freqData);
      const res = analyzeFrequencyBins(freqData, prevBassAvg, eqBars);
      prevBassAvg = res.nextBassAvg;
      const canHit = (t - lastBeatTimeSec) >= 0.24;
      const hit = res.isBeatHit && canHit;
      if (hit) lastBeatTimeSec = t;
      return { timeSec: t, bass: res.bass, mid: res.mid, high: res.high, energy: res.energy, isBeatHit: hit, bars: eqBars };
    }
    // Synthetic 125 BPM beat envelope when AudioContext is absent (headless / muted fallback)
    const beatPhase = (t * (125 / 60)) % 1;
    const kick = Math.exp(-beatPhase * 6.5);
    const hit = beatPhase < 0.08 && (t - lastBeatTimeSec) >= 0.35;
    if (hit) lastBeatTimeSec = t;
    for (let i = 0; i < 8; i++) eqBars[i] = Math.max(0.08, kick * (1 - i * 0.09) + 0.12 * Math.abs(Math.sin(t * (3 + i))));
    return { timeSec: t, bass: kick * 0.8, mid: 0.45, high: 0.35, energy: kick * 0.65 + 0.2, isBeatHit: hit, bars: eqBars };
  };

  return {
    play,
    pause,
    resume,
    seek,
    stop,
    setMuted,
    isMuted: () => muted,
    isPlaying: () => playing && !paused,
    isPaused: () => playing && paused,
    getCurrentTime,
    getDuration,
    sampleBeatEnergy,
    onEnded(cb) { endedCb = cb; }
  };
}
