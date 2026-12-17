// @purpose: 6 Kịch bản Đạo diễn Studio (80-85% Bao Quát Toàn Cảnh đảo hướng 45-120° FOV 40-48°, tối đa 15-20% Trung Cận thoáng >=4.2m) thuần SI khớp Beat <=25ms
import { MEASURED_TRACK_SPEC, getScaledMusicalActs } from './DemoBeatGridSpec.js';

export const WIDE_OVERVIEW_MOVEMENTS = Object.freeze(['HERO_WIDE_ESTABLISHING', 'WIDE_DIAGONAL_DOLLY', 'WIDE_HIGH_OVERVIEW']);
export const isWideOverviewMovement = (m) => WIDE_OVERVIEW_MOVEMENTS.includes(m);

export const STUDIO_DIRECTOR_ARCHETYPES = Object.freeze({
  MACRO_ENGINEERING_REVIEW: Object.freeze({
    id: 'MACRO_ENGINEERING_REVIEW',
    labelVi: 'Toàn Cảnh Điểm Cơ Khí',
    labelEn: 'Wide + Mechanical Accent',
    cutMode: 'HARD_CUT',
    preferredMovements: Object.freeze(['MECHANICAL_PUSH_IN', 'LOW_SLIDER_PARALLAX']),
    wideMovements: Object.freeze(['HERO_WIDE_ESTABLISHING', 'WIDE_DIAGONAL_DOLLY', 'HERO_WIDE_ESTABLISHING', 'WIDE_HIGH_OVERVIEW']),
    barSpans: Object.freeze([3, 3, 5, 4, 4, 6, 6, 5, 5, 7, 6, 6]),
    closeShotIndices: Object.freeze([2, 8]),
    azimuthStepDeg: 68
  }),
  MONUMENTAL_HEAVY_CINEMA: Object.freeze({
    id: 'MONUMENTAL_HEAVY_CINEMA',
    labelVi: 'Đại Cảnh Góc Thấp Hùng Vĩ',
    labelEn: 'Monumental Wide Cinema',
    cutMode: 'HARD_CUT',
    preferredMovements: Object.freeze(['PEDESTAL_CRANE_UP', 'LOW_SLIDER_PARALLAX']),
    wideMovements: Object.freeze(['HERO_WIDE_ESTABLISHING', 'WIDE_DIAGONAL_DOLLY', 'WIDE_HIGH_OVERVIEW']),
    barSpans: Object.freeze([3, 4, 4, 4, 5, 5, 5, 5, 5, 5, 5, 5, 5]),
    closeShotIndices: Object.freeze([3, 9]),
    azimuthStepDeg: 88
  }),
  TACTICAL_OPERATIONS_CUT: Object.freeze({
    id: 'TACTICAL_OPERATIONS_CUT',
    labelVi: 'Điều Độ Toàn Cảnh Theo Beat',
    labelEn: 'Tactical Wide Beat-Cut',
    cutMode: 'HARD_CUT',
    preferredMovements: Object.freeze(['BOLSTER_GUTTER_TRACK', 'OVERHEAD_TROLLEY_POV']),
    wideMovements: Object.freeze(['HERO_WIDE_ESTABLISHING', 'WIDE_HIGH_OVERVIEW', 'WIDE_DIAGONAL_DOLLY']),
    barSpans: Object.freeze([3, 4, 5, 4, 4, 6, 6, 5, 5, 6, 6, 6]),
    closeShotIndices: Object.freeze([2, 8]),
    azimuthStepDeg: 78
  }),
  CONTINUOUS_DRONE_ONESHOT: Object.freeze({
    id: 'CONTINUOUS_DRONE_ONESHOT',
    labelVi: 'FPV Toàn Cảnh Liền Mạch 360°',
    labelEn: '360° Wide Drone One-Shot',
    cutMode: 'CONTINUOUS',
    preferredMovements: Object.freeze(['ORBITAL_ARC_SWEEP', 'PEDESTAL_CRANE_UP']),
    wideMovements: Object.freeze(['HERO_WIDE_ESTABLISHING', 'WIDE_HIGH_OVERVIEW', 'WIDE_DIAGONAL_DOLLY']),
    barSpans: Object.freeze([4, 4, 4, 4, 5, 5, 5, 5, 5, 5, 5, 5, 4]),
    closeShotIndices: Object.freeze([3, 9]),
    azimuthStepDeg: 96
  }),
  FORCE_CHAIN_ANATOMY: Object.freeze({
    id: 'FORCE_CHAIN_ANATOMY',
    labelVi: 'Toàn Cảnh & Chuỗi Lực',
    labelEn: 'Overview & Force Chain',
    cutMode: 'HARD_CUT',
    preferredMovements: Object.freeze(['PEDESTAL_CRANE_UP', 'MECHANICAL_PUSH_IN']),
    wideMovements: Object.freeze(['HERO_WIDE_ESTABLISHING', 'WIDE_DIAGONAL_DOLLY', 'WIDE_HIGH_OVERVIEW']),
    barSpans: Object.freeze([3, 3, 5, 4, 4, 6, 6, 5, 6, 6, 6, 6]),
    closeShotIndices: Object.freeze([2, 8]),
    azimuthStepDeg: 64
  }),
  DRAMATIC_WEATHER_CHALLENGE: Object.freeze({
    id: 'DRAMATIC_WEATHER_CHALLENGE',
    labelVi: 'Thử Thách Tải Nặng Toàn Cảnh',
    labelEn: 'Wide Heavy & Storm Ops',
    cutMode: 'HARD_CUT',
    preferredMovements: Object.freeze(['LOW_SLIDER_PARALLAX', 'ORBITAL_ARC_SWEEP']),
    wideMovements: Object.freeze(['HERO_WIDE_ESTABLISHING', 'WIDE_DIAGONAL_DOLLY', 'WIDE_HIGH_OVERVIEW']),
    barSpans: Object.freeze([3, 4, 5, 4, 5, 6, 6, 5, 5, 6, 6, 5]),
    closeShotIndices: Object.freeze([2, 8]),
    azimuthStepDeg: 104
  })
});

export const STUDIO_ARCHETYPE_IDS = Object.freeze(Object.keys(STUDIO_DIRECTOR_ARCHETYPES));
const wrapAngle = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const INSERT_UNLOCK_ORDER = Object.freeze(['BOAT_BELLY_VCRADLE', 'TRAILER_TWISTLOCK_NEAREST', 'FLIPPER_VSCOOP_GUIDE', 'SHACKLE_THIMBLE_PADEYE', 'MODULAR_FLANGE_DROPLINK', 'HBEAM_SPREADER_LUGS', 'DUNNAGE_CLEARANCE_GAP']);
const INSERT_CLIMAX_ORDER = Object.freeze(['OHF_CLEARANCE_FRAME', 'MODULAR_FLANGE_DROPLINK', 'OOG_LASHING_AND_HEADROOM', 'HBEAM_SPREADER_LUGS', 'STS_TWISTLOCK_HEAD', 'AIR_BELLOWS_AND_FIFTH_WHEEL', 'CHASSIS_BOLSTER_TRACK', 'HOOK_BLOCK_LATCH_SHEAVE', 'DUNNAGE_CLEARANCE_GAP', 'SHACKLE_THIMBLE_PADEYE']);

/** Selects a weighted random Studio Archetype conditioned on SceneDNA, never repeating recent history. */
export function selectRandomStudioArchetype({ dna = {}, historyIds = [], rng = Math.random, forcedStyleId = null } = {}) {
  if (forcedStyleId && STUDIO_DIRECTOR_ARCHETYPES[forcedStyleId]) return STUDIO_DIRECTOR_ARCHETYPES[forcedStyleId];
  const lastId = historyIds.length ? historyIds[historyIds.length - 1] : null;
  const { riggingDna = {}, physicsDramaDna = {} } = dna;

  const weights = STUDIO_ARCHETYPE_IDS.map((id) => {
    if (id === lastId) return { id, w: 0 };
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
  let roll = clamp(Number(rng()) || 0, 0, 0.999999) * sum;
  for (let i = 0; i < valid.length; i++) {
    roll -= valid[i].w;
    if (roll <= 0) return STUDIO_DIRECTOR_ARCHETYPES[valid[i].id];
  }
  return STUDIO_DIRECTOR_ARCHETYPES[valid[0]?.id || 'MACRO_ENGINEERING_REVIEW'];
}

function pickSignatureInsertAnchor(opps, prevInsertAnchorId, insertOrdinal) {
  const pool = opps.filter((o) => o && o.anchorId !== 'FULL_RIG_HERO_CONTEXT');
  if (!pool.length) return opps[0] || null;
  const order = insertOrdinal === 0 ? INSERT_UNLOCK_ORDER : INSERT_CLIMAX_ORDER;
  for (let i = 0; i < order.length; i++) {
    const found = pool.find((o) => o.anchorId === order[i] && (insertOrdinal === 0 || o.anchorId !== prevInsertAnchorId));
    if (found) return found;
  }
  const nonRepeat = pool.find((o) => o.anchorId !== prevInsertAnchorId);
  return nonRepeat || pool[0];
}

function pickMovementForShot(isWide, anchorId, arch, ord, wideIdx) {
  if (isWide) {
    if (ord === 0) return 'HERO_WIDE_ESTABLISHING';
    const list = arch.wideMovements || WIDE_OVERVIEW_MOVEMENTS;
    return list[wideIdx % list.length];
  }
  if (anchorId === 'TRAILER_TWISTLOCK_NEAREST' || anchorId === 'CHASSIS_BOLSTER_TRACK' || anchorId === 'DUNNAGE_CLEARANCE_GAP') return 'BOLSTER_GUTTER_TRACK';
  if (anchorId === 'AIR_BELLOWS_AND_FIFTH_WHEEL' || anchorId === 'BOAT_BELLY_VCRADLE') return 'LOW_SLIDER_PARALLAX';
  return arch.preferredMovements[ord % arch.preferredMovements.length];
}

/** Compiles deterministic beat-locked shot plan: 80-85% Dynamic Wide Overview (40-48 deg), 15-20% Medium-Close (1-2 shots, >=4 wide gap), azimuth step 45-120 deg. */
export function compileStudioShotPlan({ archetypeId = 'MACRO_ENGINEERING_REVIEW', dna = {}, durationSec = MEASURED_TRACK_SPEC.durationSec } = {}) {
  const arch = STUDIO_DIRECTOR_ARCHETYPES[archetypeId] || STUDIO_DIRECTOR_ARCHETYPES.MACRO_ENGINEERING_REVIEW;
  const dur = Math.max(45, Number(durationSec) || MEASURED_TRACK_SPEC.durationSec);
  const scale = dur / MEASURED_TRACK_SPEC.durationSec;
  const barSec = MEASURED_TRACK_SPEC.barSec * scale;
  const offset = MEASURED_TRACK_SPEC.beatOffsetSec * scale;
  const totalBars = MEASURED_TRACK_SPEC.totalBars;
  const scaledActs = getScaledMusicalActs(dur);
  const opps = Array.isArray(dna?.opportunities) && dna.opportunities.length ? dna.opportunities : [];
  const heroOpp = opps.find((o) => o.anchorId === 'FULL_RIG_HERO_CONTEXT') || opps[0];

  const findActIndexAtBar = (b) => {
    const tBase = b * MEASURED_TRACK_SPEC.barSec + MEASURED_TRACK_SPEC.beatOffsetSec;
    for (let i = 0; i < scaledActs.length; i++) if (tBase < scaledActs[i].tEndSec / scale || i === scaledActs.length - 1) return scaledActs[i].actIndex;
    return 0;
  };

  const shots = [], closeIndices = [];
  let bar = 0, wideOrd = 0, insertOrd = 0, prevInsert = null, azDeg = 32;
  for (let ord = 0; ord < arch.barSpans.length && bar < totalBars; ord++) {
    const spanBars = ord === arch.barSpans.length - 1 ? Math.max(1, totalBars - bar) : Math.min(arch.barSpans[ord], totalBars - bar);
    const actIdx = findActIndexAtBar(bar);
    const isClose = arch.closeShotIndices.includes(ord);
    const isWide = !isClose;
    const opp = isWide ? heroOpp : pickSignatureInsertAnchor(opps, prevInsert, insertOrd);
    const anchorId = isWide ? 'FULL_RIG_HERO_CONTEXT' : (opp?.anchorId || 'COG_TILT_PIVOT');
    const movement = pickMovementForShot(isWide, anchorId, arch, ord, wideOrd);
    if (isWide) wideOrd += 1; else { insertOrd += 1; prevInsert = anchorId; closeIndices.push(ord); }

    const tStartSec = bar === 0 ? 0.045 * scale : +(offset + bar * barSec).toFixed(4);
    const tEndSec = bar + spanBars >= totalBars ? +dur.toFixed(3) : +(offset + (bar + spanBars) * barSec).toFixed(4);
    const azRad = wrapAngle((azDeg * Math.PI) / 180);
    const [minFov, maxFov] = opp?.fovRangeDeg || [34, 40];
    const wideFov = movement === 'WIDE_DIAGONAL_DOLLY' ? 42 : (movement === 'WIDE_HIGH_OVERVIEW' ? 46 : 44);
    const fovDeg = isWide ? wideFov : clamp(Math.round((minFov + maxFov) * 0.5) + 4, 35, 42);
    const wideElevDeg = movement === 'WIDE_HIGH_OVERVIEW' ? 22 : (movement === 'WIDE_DIAGONAL_DOLLY' ? 13 : 16);

    shots.push(Object.freeze({
      shotIndex: shots.length, actIndex: actIdx, anchorId,
      reasonWhy: opp?.reasonWhy || 'Studio motivated wide overview',
      movement, barStart: bar, barEnd: bar + spanBars, tStartSec, tEndSec,
      targetRadiusM: opp?.targetRadiusM ?? 4.5,
      preferredElevRad: +(((isWide ? wideElevDeg : Math.max(9, opp?.preferredElevationDeg || 13)) * Math.PI) / 180).toFixed(4),
      fovDeg, azimuthSeedRad: +azRad.toFixed(4), orbitDir: ord % 2 === 0 ? 1 : -1, isWideHero: isWide
    }));

    azDeg += clamp(Math.round(arch.azimuthStepDeg * (ord % 2 === 0 ? 1.0 : 0.86)), 50, 114);
    bar += spanBars;
  }

  const wideShots = shots.filter((s) => s.isWideHero);
  const wideSec = wideShots.reduce((a, b) => a + (b.tEndSec - b.tStartSec), 0);
  const quadrantsCovered = new Set(shots.map((s) => (s.azimuthSeedRad >= 0 ? (s.azimuthSeedRad < Math.PI * 0.5 ? 0 : 1) : (s.azimuthSeedRad > -Math.PI * 0.5 ? 3 : 2))));
  let minWideGapBetweenCloseUps = wideShots.length;
  for (let i = 1; i < closeIndices.length; i++) minWideGapBetweenCloseUps = Math.min(minWideGapBetweenCloseUps, closeIndices[i] - closeIndices[i - 1] - 1);

  return Object.freeze({
    archetypeId: arch.id, archetype: arch, durationSec: +dur.toFixed(3),
    wideRatio: +(wideSec / Math.max(1, dur)).toFixed(3),
    wideShotCountRatio: +(wideShots.length / Math.max(1, shots.length)).toFixed(3),
    closeUpShotCount: closeIndices.length, minWideGapBetweenCloseUps,
    quadrantsCovered: quadrantsCovered.size, shots: Object.freeze(shots)
  });
}
