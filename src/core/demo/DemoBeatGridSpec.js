// @purpose: Nguồn chân lý Beat-Grid thuần SI đo trực tiếp từ public/audio/safelift-demo-theme.mp3 (100.0 BPM, offset 45ms, 60 khuôn 4/4, 8 Hồi & Pre-Roll đón đầu quán tính cơ học — 0 DOM/Three.js)

export const MEASURED_TRACK_SPEC = Object.freeze({
  trackId: 'safelift-demo-theme',
  durationSec: 144.005,
  sampleRateHz: 48000,
  bpm: 100.0,
  beatsPerBar: 4,
  beatSec: 0.600,
  barSec: 2.400,
  beatOffsetSec: 0.045,
  totalBars: 60
});

/** Mechanical lead times (seconds) so physical peaks & mechanical clicks land ON the target strong beat. */
export const MECHANICAL_PRE_ROLL_SEC = Object.freeze({
  twistlock: 0.85,
  flippers: 1.20,
  cableDropClimax: 0.20,
  jammedCornerClimax: 0.25,
  checkLiftBrake: 0.60,
  cameraInsertPrep: 0.0
});

/** 8 exact musical-emotional acts verified against the 5ms RMS/Bass onset envelope of safelift-demo-theme.mp3. */
export const DEMO_MUSICAL_ACTS = Object.freeze([
  Object.freeze({ actIndex: 0, actId: 'INTRO', barStart: 0, barEnd: 5, tStartSec: 0.0, tEndSec: 12.045, energyTier: 'low' }),
  Object.freeze({ actIndex: 1, actId: 'BUILD_1', barStart: 5, barEnd: 8, tStartSec: 12.045, tEndSec: 19.245, energyTier: 'rise' }),
  Object.freeze({ actIndex: 2, actId: 'DROP_1_GROOVE', barStart: 8, barEnd: 24, tStartSec: 19.245, tEndSec: 57.645, energyTier: 'high' }),
  Object.freeze({ actIndex: 3, actId: 'BREAKDOWN', barStart: 24, barEnd: 32, tStartSec: 57.645, tEndSec: 76.845, energyTier: 'calm' }),
  Object.freeze({ actIndex: 4, actId: 'BUILD_2', barStart: 32, barEnd: 40, tStartSec: 76.845, tEndSec: 96.045, energyTier: 'storm' }),
  Object.freeze({ actIndex: 5, actId: 'DROP_2_CLIMAX', barStart: 40, barEnd: 48, tStartSec: 96.045, tEndSec: 115.245, energyTier: 'climax', climaxDropBar: 41, climaxDropSec: 98.445 }),
  Object.freeze({ actIndex: 6, actId: 'PRECISION_RESOLVE', barStart: 48, barEnd: 56, tStartSec: 115.245, tEndSec: 134.445, energyTier: 'steady' }),
  Object.freeze({ actIndex: 7, actId: 'OUTRO', barStart: 56, barEnd: 60, tStartSec: 134.445, tEndSec: 144.005, energyTier: 'fade' })
]);

/** Major musical impact downbeats (bar 8 Drop 1, bar 24 Breakdown, bar 32 Build 2, bar 41 Drop 2 Climax, bar 48 Resolve, bar 56 Outro). */
export const DEMO_DROP_BEATS_SEC = Object.freeze([19.245, 57.645, 76.845, 98.445, 115.245, 134.445]);

function buildGridTimes(stepBeats) {
  const out = [];
  const stepSec = MEASURED_TRACK_SPEC.beatSec * stepBeats;
  for (let t = MEASURED_TRACK_SPEC.beatOffsetSec; t < MEASURED_TRACK_SPEC.durationSec - 0.05; t += stepSec) {
    out.push(+t.toFixed(4));
  }
  return Object.freeze(out);
}

/** Downbeats (Beat 1 of every 4/4 bar: 60 timestamps). */
export const DEMO_DOWNBEATS_SEC = buildGridTimes(4);

/** Strong beats (Beat 1 and Beat 3 of every 4/4 bar: 120 timestamps). */
export const DEMO_STRONG_BEATS_SEC = buildGridTimes(2);

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

function resolveScaleFactor(durationSec) {
  const dur = Number(durationSec);
  if (!Number.isFinite(dur) || dur <= 10) return 1.0;
  return dur / MEASURED_TRACK_SPEC.durationSec;
}

/**
 * Computes deterministic musical clock state at `currentTimeSec` (auto-scaled if using a different track or CC0 duration).
 * Pure SI — zero allocations beyond small frozen/plain result object.
 */
export function getMusicalClockState(currentTimeSec = 0, durationSec = MEASURED_TRACK_SPEC.durationSec, { windowSec = 0.060 } = {}) {
  const scale = resolveScaleFactor(durationSec);
  const effDur = MEASURED_TRACK_SPEC.durationSec * scale;
  const t = clamp(Number(currentTimeSec) || 0, 0, effDur);
  const tBase = t / scale;

  const beatSecScaled = MEASURED_TRACK_SPEC.beatSec * scale;
  const barSecScaled = MEASURED_TRACK_SPEC.barSec * scale;
  const strongStepScaled = beatSecScaled * 2;
  const offsetScaled = MEASURED_TRACK_SPEC.beatOffsetSec * scale;

  let act = DEMO_MUSICAL_ACTS[DEMO_MUSICAL_ACTS.length - 1];
  for (let i = 0; i < DEMO_MUSICAL_ACTS.length; i++) {
    const a = DEMO_MUSICAL_ACTS[i];
    if (tBase < a.tEndSec || i === DEMO_MUSICAL_ACTS.length - 1) {
      act = a;
      break;
    }
  }
  const actSpan = Math.max(0.1, act.tEndSec - act.tStartSec);
  const actProgress = clamp((tBase - act.tStartSec) / actSpan, 0, 1);

  const relSec = Math.max(0, t - offsetScaled);
  const totalBeatFloat = relSec / beatSecScaled;
  const barIndex = Math.max(0, Math.floor(totalBeatFloat / MEASURED_TRACK_SPEC.beatsPerBar));
  const beatInBar = (Math.floor(totalBeatFloat) % MEASURED_TRACK_SPEC.beatsPerBar) + 1;

  const strongIdxFloor = Math.max(0, Math.floor(relSec / strongStepScaled));
  const prevStrong = offsetScaled + strongIdxFloor * strongStepScaled;
  const nextStrong = prevStrong + strongStepScaled;
  const distPrevStrong = Math.abs(t - prevStrong);
  const distNextStrong = Math.abs(nextStrong - t);
  const nearestStrongBeatSec = distPrevStrong <= distNextStrong ? prevStrong : nextStrong;
  const distToNearestStrongSec = Math.min(distPrevStrong, distNextStrong);

  const downIdxFloor = Math.max(0, Math.floor(relSec / barSecScaled));
  const prevDown = offsetScaled + downIdxFloor * barSecScaled;
  const nextDown = prevDown + barSecScaled;
  const distToNearestDownSec = Math.min(Math.abs(t - prevDown), Math.abs(nextDown - t));

  const win = Math.max(0.015, Math.min(0.12, Number(windowSec) || 0.060));
  return {
    timeSec: +t.toFixed(4),
    durationSec: +effDur.toFixed(3),
    scaleFactor: +scale.toFixed(4),
    bpm: +(MEASURED_TRACK_SPEC.bpm / scale).toFixed(2),
    beatSec: +beatSecScaled.toFixed(4),
    barSec: +barSecScaled.toFixed(4),
    actIndex: act.actIndex,
    actId: act.actId,
    actProgress: +actProgress.toFixed(4),
    barIndex,
    beatInBar,
    isDownbeatWindow: distToNearestDownSec <= win,
    isStrongBeatWindow: distToNearestStrongSec <= win,
    nearestStrongBeatSec: +nearestStrongBeatSec.toFixed(4),
    strongBeatErrorSec: +distToNearestStrongSec.toFixed(4),
    nextStrongBeatSec: +(distPrevStrong <= 0.008 ? prevStrong : nextStrong).toFixed(4),
    timeToNextStrongBeatSec: +(distPrevStrong <= 0.008 ? 0 : Math.max(0, nextStrong - t)).toFixed(4),
    nextDownbeatSec: +(Math.abs(t - prevDown) <= 0.008 ? prevDown : nextDown).toFixed(4),
    timeToNextDownbeatSec: +(Math.abs(t - prevDown) <= 0.008 ? 0 : Math.max(0, nextDown - t)).toFixed(4)
  };
}

/**
 * Computes exact Pre-Roll trigger timestamp so mechanical latency completes RIGHT ON the target musical beat.
 * Example: targetBeatSec = 19.245, mechanicalLeadSec = 0.85 -> trigger at 18.395s.
 */
export function computePreRollTriggerSec(targetBeatSec, mechanicalLeadSec = 0) {
  const target = Math.max(0, Number(targetBeatSec) || 0);
  const lead = Math.max(0, Number(mechanicalLeadSec) || 0);
  return +Math.max(0, target - lead).toFixed(4);
}

/** Returns scaled Act boundaries for any track duration (defaults to exact 144.005s measured grid). */
export function getScaledMusicalActs(durationSec = MEASURED_TRACK_SPEC.durationSec) {
  const scale = resolveScaleFactor(durationSec);
  return DEMO_MUSICAL_ACTS.map((a) => Object.freeze({
    ...a,
    tStartSec: +(a.tStartSec * scale).toFixed(3),
    tEndSec: +(a.tEndSec * scale).toFixed(3),
    climaxDropSec: a.climaxDropSec != null ? +(a.climaxDropSec * scale).toFixed(3) : undefined
  }));
}

/** Snaps any timestamp to the nearest strong beat (Beat 1 or 3) on the scaled Beat-Grid. */
export function snapToNearestStrongBeat(timeSec, durationSec = MEASURED_TRACK_SPEC.durationSec) {
  const clk = getMusicalClockState(timeSec, durationSec);
  return clk.nearestStrongBeatSec;
}
