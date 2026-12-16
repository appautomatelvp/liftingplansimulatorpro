// @purpose: 6 Kịch bản Đạo diễn Studio (Macro, Monumental, Tactical Cut, Continuous Drone 360°, Force-Chain & Storm Challenge) thuần SI khớp Beat-Grid <=25ms & phủ 4 góc phần tư
import { MEASURED_TRACK_SPEC, getScaledMusicalActs } from './DemoBeatGridSpec.js';

export const STUDIO_DIRECTOR_ARCHETYPES = Object.freeze({
  MACRO_ENGINEERING_REVIEW: Object.freeze({
    id: 'MACRO_ENGINEERING_REVIEW',
    labelVi: 'Review Cơ Khí Cận Cảnh',
    labelEn: 'Macro Engineering Review',
    cutMode: 'HARD_CUT',
    preferredMovements: Object.freeze(['LOW_SLIDER_PARALLAX', 'MECHANICAL_PUSH_IN', 'BOLSTER_GUTTER_TRACK']),
    azimuthStepDeg: 78, wideBarsIntro: 2, wideBarsOutro: 3, barsPerShot: 2
  }),
  MONUMENTAL_HEAVY_CINEMA: Object.freeze({
    id: 'MONUMENTAL_HEAVY_CINEMA',
    labelVi: 'Đại Cảnh Góc Thấp Hùng Vĩ',
    labelEn: 'Monumental Heavy Cinema',
    cutMode: 'HARD_CUT',
    preferredMovements: Object.freeze(['PEDESTAL_CRANE_UP', 'ORBITAL_ARC_SWEEP', 'LOW_SLIDER_PARALLAX']),
    azimuthStepDeg: 95, wideBarsIntro: 3, wideBarsOutro: 4, barsPerShot: 3
  }),
  TACTICAL_OPERATIONS_CUT: Object.freeze({
    id: 'TACTICAL_OPERATIONS_CUT',
    labelVi: 'Điều Độ Hiện Trường Theo Beat',
    labelEn: 'Tactical Beat-Cut Ops',
    cutMode: 'HARD_CUT',
    preferredMovements: Object.freeze(['OVERHEAD_TROLLEY_POV', 'BOLSTER_GUTTER_TRACK', 'MECHANICAL_PUSH_IN']),
    azimuthStepDeg: 85, wideBarsIntro: 2, wideBarsOutro: 3, barsPerShot: 2
  }),
  CONTINUOUS_DRONE_ONESHOT: Object.freeze({
    id: 'CONTINUOUS_DRONE_ONESHOT',
    labelVi: 'FPV Steadicam Liền Mạch 360°',
    labelEn: '360° Continuous Drone One-Shot',
    cutMode: 'CONTINUOUS',
    preferredMovements: Object.freeze(['ORBITAL_ARC_SWEEP', 'PEDESTAL_CRANE_UP', 'LOW_SLIDER_PARALLAX']),
    azimuthStepDeg: 105, wideBarsIntro: 3, wideBarsOutro: 4, barsPerShot: 4
  }),
  FORCE_CHAIN_ANATOMY: Object.freeze({
    id: 'FORCE_CHAIN_ANATOMY',
    labelVi: 'Giải Phẫu Đường Truyền Lực',
    labelEn: 'Force-Chain Anatomy',
    cutMode: 'HARD_CUT',
    preferredMovements: Object.freeze(['PEDESTAL_CRANE_UP', 'MECHANICAL_PUSH_IN', 'BOLSTER_GUTTER_TRACK']),
    azimuthStepDeg: 72, wideBarsIntro: 2, wideBarsOutro: 3, barsPerShot: 2
  }),
  DRAMATIC_WEATHER_CHALLENGE: Object.freeze({
    id: 'DRAMATIC_WEATHER_CHALLENGE',
    labelVi: 'Thử Thách Tải Nặng & Gió Mưa',
    labelEn: 'Heavy Load & Storm Challenge',
    cutMode: 'HARD_CUT',
    preferredMovements: Object.freeze(['LOW_SLIDER_PARALLAX', 'ORBITAL_ARC_SWEEP', 'MECHANICAL_PUSH_IN']),
    azimuthStepDeg: 112, wideBarsIntro: 3, wideBarsOutro: 4, barsPerShot: 2
  })
});

export const STUDIO_ARCHETYPE_IDS = Object.freeze(Object.keys(STUDIO_DIRECTOR_ARCHETYPES));
const wrapAngle = (a) => Math.atan2(Math.sin(a), Math.cos(a));

/** Selects a weighted random Studio Archetype conditioned on SceneDNA, never repeating recent history. */
export function selectRandomStudioArchetype({ dna = {}, historyIds = [], rng = Math.random, forcedStyleId = null } = {}) {
  if (forcedStyleId && STUDIO_DIRECTOR_ARCHETYPES[forcedStyleId]) return STUDIO_DIRECTOR_ARCHETYPES[forcedStyleId];
  const lastId = historyIds.length ? historyIds[historyIds.length - 1] : null;
  const { riggingDna = {}, physicsDramaDna = {} } = dna;

  const weights = STUDIO_ARCHETYPE_IDS.map((id) => {
    if (id === lastId) return 0;
    let w = 1.0;
    if (id === 'MACRO_ENGINEERING_REVIEW' && (riggingDna.hasForgedHookAndShackles || riggingDna.hasFlippers)) w += 0.9;
    if (id === 'FORCE_CHAIN_ANATOMY' && (riggingDna.hasBeamStructure || riggingDna.hasOhfFrame)) w += 0.9;
    if (id === 'MONUMENTAL_HEAVY_CINEMA' && physicsDramaDna.weightTier === 'heavy_extreme') w += 0.85;
    if (id === 'DRAMATIC_WEATHER_CHALLENGE' && (physicsDramaDna.isWetQuay || physicsDramaDna.windMs >= 10 || physicsDramaDna.hasEccentricCog)) w += 1.0;
    if (historyIds.includes(id)) w *= 0.45;
    return { id, w };
  });

  const valid = weights.filter((x) => x.w > 0);
  const sum = valid.reduce((a, b) => a + b.w, 0) || 1;
  let roll = Math.max(0, Math.min(0.999999, Number(rng()) || 0)) * sum;
  for (let i = 0; i < valid.length; i++) {
    roll -= valid[i].w;
    if (roll <= 0) return STUDIO_DIRECTOR_ARCHETYPES[valid[i].id];
  }
  return STUDIO_DIRECTOR_ARCHETYPES[valid[0]?.id || 'MACRO_ENGINEERING_REVIEW'];
}

function pickAnchorForAct(opps, actIdx, archetypeId, prevAnchorId, shotOrdinal) {
  const actOpps = opps.filter((o) => o.anchorId !== 'FULL_RIG_HERO_CONTEXT' && actIdx >= o.activePhaseWindow[0] && actIdx <= o.activePhaseWindow[1]);
  const pool = actOpps.length ? actOpps : opps.filter((o) => o.anchorId !== 'FULL_RIG_HERO_CONTEXT');
  if (!pool.length) return opps[0];

  if (archetypeId === 'FORCE_CHAIN_ANATOMY') {
    const order = ['HOOK_BLOCK_LATCH_SHEAVE', 'MODULAR_FLANGE_DROPLINK', 'HBEAM_SPREADER_LUGS', 'OHF_CLEARANCE_FRAME', 'FLIPPER_VSCOOP_GUIDE', 'STS_TWISTLOCK_HEAD', 'SHACKLE_THIMBLE_PADEYE', 'BOAT_BELLY_VCRADLE', 'OOG_LASHING_AND_HEADROOM', 'COG_TILT_PIVOT', 'TRAILER_TWISTLOCK_NEAREST', 'AIR_BELLOWS_AND_FIFTH_WHEEL', 'CHASSIS_BOLSTER_TRACK', 'DUNNAGE_CLEARANCE_GAP', 'YARD_CORNER_LANDING_PAD'];
    const ordered = pool.slice().sort((a, b) => (order.indexOf(a.anchorId) - order.indexOf(b.anchorId)));
    return ordered[shotOrdinal % ordered.length];
  }

  const nonRepeat = pool.filter((o) => o.anchorId !== prevAnchorId);
  const cand = nonRepeat.length ? nonRepeat : pool;
  const sorted = cand.slice().sort((a, b) => (b.priority - a.priority) || a.anchorId.localeCompare(b.anchorId));
  return sorted[shotOrdinal % sorted.length];
}

function pickMovementForShot(anchorId, archetype, actIdx, shotOrdinal) {
  if (anchorId === 'FULL_RIG_HERO_CONTEXT') return 'HERO_WIDE_ESTABLISHING';
  if (anchorId === 'TRAILER_TWISTLOCK_NEAREST' || anchorId === 'CHASSIS_BOLSTER_TRACK' || anchorId === 'DUNNAGE_CLEARANCE_GAP') {
    return shotOrdinal % 2 === 0 ? 'BOLSTER_GUTTER_TRACK' : 'MECHANICAL_PUSH_IN';
  }
  if (anchorId === 'AIR_BELLOWS_AND_FIFTH_WHEEL' || anchorId === 'ISO_DOOR_CSC_SEAL') {
    return shotOrdinal % 2 === 0 ? 'LOW_SLIDER_PARALLAX' : 'MECHANICAL_PUSH_IN';
  }
  if (anchorId === 'YARD_CORNER_LANDING_PAD' && actIdx >= 5 && archetype.id === 'TACTICAL_OPERATIONS_CUT') {
    return 'OVERHEAD_TROLLEY_POV';
  }
  if (anchorId === 'COG_TILT_PIVOT' || actIdx === 2 || actIdx === 5) {
    return shotOrdinal % 3 === 0 ? 'ORBITAL_ARC_SWEEP' : 'PEDESTAL_CRANE_UP';
  }
  return archetype.preferredMovements[shotOrdinal % archetype.preferredMovements.length];
}

/** Compiles deterministic beat-locked shot plan (all cuts on bar downbeats, 15-25% HERO_WIDE, >=4 quadrants). */
export function compileStudioShotPlan({ archetypeId = 'MACRO_ENGINEERING_REVIEW', dna = {}, durationSec = MEASURED_TRACK_SPEC.durationSec } = {}) {
  const arch = STUDIO_DIRECTOR_ARCHETYPES[archetypeId] || STUDIO_DIRECTOR_ARCHETYPES.MACRO_ENGINEERING_REVIEW;
  const dur = Math.max(45, Number(durationSec) || MEASURED_TRACK_SPEC.durationSec);
  const scale = dur / MEASURED_TRACK_SPEC.durationSec;
  const barSec = MEASURED_TRACK_SPEC.barSec * scale;
  const offset = MEASURED_TRACK_SPEC.beatOffsetSec * scale;
  const totalBars = MEASURED_TRACK_SPEC.totalBars;
  const scaledActs = getScaledMusicalActs(dur);
  const opps = Array.isArray(dna?.opportunities) && dna.opportunities.length ? dna.opportunities : [];

  const wideEndBar = arch.wideBarsIntro;
  const outroStartBar = Math.max(wideEndBar + 4, totalBars - arch.wideBarsOutro - 4);
  const stepDeg = Math.max(65, arch.azimuthStepDeg);
  const shots = [];
  let bar = 0, ord = 0, prevAnchor = null, azDeg = 32;

  const findActIndexAtBar = (b) => {
    const tBase = (b * MEASURED_TRACK_SPEC.barSec + MEASURED_TRACK_SPEC.beatOffsetSec);
    for (let i = 0; i < scaledActs.length; i++) {
      if (tBase < scaledActs[i].tEndSec / scale || i === scaledActs.length - 1) return scaledActs[i].actIndex;
    }
    return 0;
  };

  while (bar < totalBars) {
    const isIntroWide = bar === 0;
    const isOutroWide = bar >= outroStartBar;
    const actIdx = findActIndexAtBar(bar);
    let spanBars = isIntroWide ? arch.wideBarsIntro : (isOutroWide ? totalBars - bar : arch.barsPerShot);
    if (!isIntroWide && !isOutroWide && bar + spanBars > outroStartBar) spanBars = outroStartBar - bar;
    spanBars = Math.max(1, spanBars);

    const opp = (isIntroWide || isOutroWide)
      ? (opps.find((o) => o.anchorId === 'FULL_RIG_HERO_CONTEXT') || opps[0])
      : pickAnchorForAct(opps, actIdx, arch.id, prevAnchor, ord);
    const anchorId = opp?.anchorId || 'FULL_RIG_HERO_CONTEXT';
    const movement = (isIntroWide || isOutroWide) ? 'HERO_WIDE_ESTABLISHING' : pickMovementForShot(anchorId, arch, actIdx, ord);

    const tStartSec = bar === 0 ? 0.045 * scale : +(offset + bar * barSec).toFixed(4);
    const tEndSec = bar + spanBars >= totalBars ? +dur.toFixed(3) : +(offset + (bar + spanBars) * barSec).toFixed(4);
    const azRad = wrapAngle((azDeg * Math.PI) / 180);
    const [minFov, maxFov] = opp?.fovRangeDeg || [36, 44];
    const fovDeg = movement === 'HERO_WIDE_ESTABLISHING' ? 46 : Math.round((minFov + maxFov) * 0.5);

    shots.push(Object.freeze({
      shotIndex: shots.length,
      actIndex: actIdx,
      anchorId,
      reasonWhy: opp?.reasonWhy || 'Studio motivated shot',
      movement,
      barStart: bar,
      barEnd: bar + spanBars,
      tStartSec,
      tEndSec,
      targetRadiusM: opp?.targetRadiusM ?? 1.5,
      preferredElevRad: +((Math.max(7, opp?.preferredElevationDeg || 14) * Math.PI) / 180).toFixed(4),
      fovDeg,
      azimuthSeedRad: +azRad.toFixed(4),
      orbitDir: ord % 2 === 0 ? 1 : -1,
      isWideHero: movement === 'HERO_WIDE_ESTABLISHING'
    }));

    prevAnchor = anchorId;
    azDeg += (ord % 2 === 0 ? 1 : 0.85) * stepDeg;
    bar += spanBars;
    ord += 1;
  }

  const wideSec = shots.filter((s) => s.isWideHero).reduce((a, b) => a + (b.tEndSec - b.tStartSec), 0);
  const quadrantsCovered = new Set(shots.map((s) => (s.azimuthSeedRad >= 0 ? (s.azimuthSeedRad < Math.PI * 0.5 ? 0 : 1) : (s.azimuthSeedRad > -Math.PI * 0.5 ? 3 : 2))));
  return Object.freeze({
    archetypeId: arch.id,
    archetype: arch,
    durationSec: +dur.toFixed(3),
    wideRatio: +(wideSec / Math.max(1, dur)).toFixed(3),
    quadrantsCovered: quadrantsCovered.size,
    shots: Object.freeze(shots)
  });
}
