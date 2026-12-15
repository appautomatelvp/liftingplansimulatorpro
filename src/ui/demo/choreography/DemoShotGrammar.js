// @purpose: Ngữ pháp quay phim điện ảnh 6 cỡ cảnh có mục đích cho Demo v7.2 (tự tính từ Box3 thật Container/STS/Moóc A&B, giới hạn xoay <=0.22 rad/s, Zero-Alloc & tôn trọng Mouse Override)

export const SHOT_MAX_YAW_RATE_RAD_S = 0.22;

export const DEMO_SHOT_PRESETS = Object.freeze({
  ESTABLISHING_HERO: Object.freeze({
    id: 'ESTABLISHING_HERO', camPreset: 'HERO_LOW_SWEEP', camMode: 'fly',
    orbitDir: 1, yawRate: 0.08, pitchTarget: 0.24, distMult: 1.28, focusMode: 'rig'
  }),
  FLIPPER_TWISTLOCK_MACRO: Object.freeze({
    id: 'FLIPPER_TWISTLOCK_MACRO', camPreset: 'TWISTLOCK_MACRO', camMode: 'angle',
    targetYaw: 0.68, yawRate: 0.06, pitchTarget: 0.25, distMult: 0.52, focusMode: 'cargo_top'
  }),
  BOGIE_WEIGHT_LOW: Object.freeze({
    id: 'BOGIE_WEIGHT_LOW', camPreset: 'TOUCHDOWN_PRECISION', camMode: 'angle',
    targetYaw: 0.84, yawRate: 0.05, pitchTarget: 0.21, distMult: 0.72, focusMode: 'bogie_low'
  }),
  PARABOLIC_CHASE: Object.freeze({
    id: 'PARABOLIC_CHASE', camPreset: 'TRANSFER_CHASE_TRACK', camMode: 'fly',
    orbitDir: 1, yawRate: 0.11, pitchTarget: 0.29, distMult: 1.06, focusMode: 'cargo'
  }),
  BOLSTER_SIGHTLINE_PRECISION: Object.freeze({
    id: 'BOLSTER_SIGHTLINE_PRECISION', camPreset: 'TOUCHDOWN_PRECISION', camMode: 'angle',
    targetYaw: 0.42, yawRate: 0.04, pitchTarget: 0.22, distMult: 0.68, focusMode: 'bolster_sightline'
  }),
  CHASSIS_BOLSTER_SIGHTLINE: Object.freeze({
    id: 'CHASSIS_BOLSTER_SIGHTLINE', camPreset: 'TOUCHDOWN_PRECISION', camMode: 'angle',
    targetYaw: 0.16, yawRate: 0.03, pitchTarget: 0.15, distMult: 0.64, focusMode: 'chassis_bolster_sightline'
  }),
  DEPARTURE_PULLBACK: Object.freeze({
    id: 'DEPARTURE_PULLBACK', camPreset: 'HERO_LOW_SWEEP', camMode: 'fly',
    orbitDir: -1, yawRate: 0.07, pitchTarget: 0.36, distMult: 1.52, focusMode: 'rig'
  })
});

// Zero-Alloc module-level output scratch object
const _shotOut = {
  shotId: 'ESTABLISHING_HERO',
  camPreset: 'HERO_LOW_SWEEP',
  camMode: 'fly',
  orbitDir: 1,
  yawRate: 0.08,
  targetYaw: null,
  pitchTarget: 0.24,
  distMult: 1.28,
  focusMode: 'rig',
  focusPoint: { x: 0, y: 2.0, z: 0 },
  recommendedDistM: 18.0
};

function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

/**
 * Resolves exact camera shot grammar parameters from live entity bounds (no hardcoded world coords).
 * Zero allocations in rAF loop when called with default scratch reuse.
 */
export function resolveDemoShotCue(shotId, { state = null, phy = null, layout = null, phaseParams = null, userOverriding = false } = {}) {
  const preset = DEMO_SHOT_PRESETS[shotId] || DEMO_SHOT_PRESETS.ESTABLISHING_HERO;
  const L = Math.max(2.4, Number(state?.L) || 12.192);
  const W = Math.max(1.2, Number(state?.W) || 2.438);
  const H = Math.max(1.2, Number(state?.H) || 2.591);
  const supportY = Number(state?.transportSupportY) || 0;
  const cX = Number(phy?.cargoPos?.x) || 0;
  const cY = Number(phy?.cargoPos?.y) || (supportY + H * 0.5);
  const cZ = Number(phy?.cargoPos?.z) || 0;
  const diag = Math.hypot(L, W, H);

  const rigs = Array.isArray(layout?.rigs) ? layout.rigs : [];
  const rigA = rigs.find((r) => r.rigId === 'A') || rigs[0] || null;
  const rigB = rigs.find((r) => r.rigId === 'B') || null;
  const targetSlot = phaseParams?.toSlot === 'B' && rigB ? rigB : rigA;

  let fx = cX;
  let fy = cY;
  let fz = cZ;
  let distM = Math.max(9.5, diag * 1.45);

  if (preset.id === 'FLIPPER_TWISTLOCK_MACRO') {
    fx = cX + L * 0.34;
    fy = cY + H * 0.52;
    fz = cZ + W * 0.35;
    distM = clamp(diag * 0.52, 4.8, 9.8);
  } else if (preset.id === 'BOGIE_WEIGHT_LOW') {
    const deckY = rigA?.transform?.deckY ?? supportY;
    fx = rigA?.transform?.rigPos?.[0] ?? cX;
    fy = Math.max(0.75, deckY * 0.68);
    fz = rigA?.transform?.rigPos?.[2] ?? cZ;
    distM = clamp(diag * 0.78, 7.2, 14.0);
  } else if (preset.id === 'PARABOLIC_CHASE') {
    fx = cX;
    fy = Math.max(1.8, cY + 0.45);
    fz = cZ;
    distM = clamp(diag * 1.38, 12.0, 24.0);
  } else if (preset.id === 'CHASSIS_BOLSTER_SIGHTLINE') {
    // Low sightline from tractor fifth-wheel rear looking straight down chassis bolster spine:
    // frames all 4 bolster locks + container bottom + STS Headblock/hoist cables simultaneously.
    const dt = layout?.dropTarget;
    const baseX = targetSlot?.transform?.rigPos?.[0] ?? dt?.x ?? cX;
    const baseY = targetSlot?.transform?.deckY ?? dt?.y ?? supportY;
    const baseZ = targetSlot?.transform?.rigPos?.[2] ?? dt?.z ?? cZ;
    fx = baseX - L * 0.10;
    fy = baseY + H * 0.36;
    fz = baseZ;
    distM = clamp(diag * 0.66, 6.0, 12.8);
  } else if (preset.id === 'BOLSTER_SIGHTLINE_PRECISION') {
    const dt = layout?.dropTarget;
    fx = targetSlot?.transform?.rigPos?.[0] ?? dt?.x ?? cX;
    fy = (targetSlot?.transform?.deckY ?? dt?.y ?? supportY) + 0.35;
    fz = targetSlot?.transform?.rigPos?.[2] ?? dt?.z ?? cZ;
    distM = clamp(diag * 0.72, 6.2, 13.5);
  } else if (preset.id === 'DEPARTURE_PULLBACK') {
    fx = cX + (rigB ? 1.2 : 0);
    fy = Math.max(2.0, cY + H * 0.35);
    fz = rigB ? (cZ * 0.5) : cZ;
    distM = clamp(diag * 1.85, 16.0, 32.0);
  } else {
    // ESTABLISHING_HERO
    fx = cX + (rigs.length ? 1.6 : 0);
    fy = Math.max(1.8, cY + H * 0.22);
    fz = rigB ? (rigB.transform.rigPos[2] * 0.42) : cZ;
    distM = clamp(diag * (rigs.length > 1 ? 1.82 : 1.55), 14.0, 30.0);
  }

  _shotOut.shotId = preset.id;
  _shotOut.camPreset = preset.camPreset;
  _shotOut.camMode = preset.camMode;
  _shotOut.orbitDir = preset.orbitDir ?? 1;
  _shotOut.yawRate = userOverriding ? 0 : clamp(preset.yawRate ?? 0.08, -SHOT_MAX_YAW_RATE_RAD_S, SHOT_MAX_YAW_RATE_RAD_S);
  _shotOut.targetYaw = preset.targetYaw ?? null;
  _shotOut.pitchTarget = preset.pitchTarget;
  _shotOut.distMult = preset.distMult;
  _shotOut.focusMode = preset.focusMode;
  _shotOut.focusPoint.x = fx;
  _shotOut.focusPoint.y = fy;
  _shotOut.focusPoint.z = fz;
  _shotOut.recommendedDistM = distM;
  return _shotOut;
}

export function listDemoShotGrammarIds() {
  return Object.keys(DEMO_SHOT_PRESETS);
}
