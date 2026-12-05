// @purpose: Bảng ma sát cặp vật liệu Khô/Mưa ướt & công thức giảm bền uốn cáp qua cạnh sắc D/d thuần SI (0 DOM/Three.js, SafeLift3D v4.2 Pha 3)

export const RAIN_WET_THRESHOLD_MM_H = 5.0;

export const FRICTION_PAIR_TABLE = Object.freeze({
  'steel::steel': { dry: 0.15, wet: 0.08, restitution: 0.22 },
  'steel::concrete': { dry: 0.40, wet: 0.25, restitution: 0.15 },
  'steel::wood': { dry: 0.45, wet: 0.25, restitution: 0.08 },
  'steel::rubber': { dry: 0.70, wet: 0.45, restitution: 0.05 },
  'wood::concrete': { dry: 0.42, wet: 0.24, restitution: 0.06 },
  'wood::steel': { dry: 0.42, wet: 0.24, restitution: 0.06 },
  'cargo::soil': { dry: 0.55, wet: 0.30, restitution: 0.02 }
});

function normalizeSurfaceGroup(matClass) {
  const s = String(matClass || '').toLowerCase();
  if (s.includes('steel') || s.includes('iron') || s.includes('tanktop') || s.includes('beam')) return 'steel';
  if (s.includes('concrete') || s.includes('quay')) return 'concrete';
  if (s.includes('wood') || s.includes('timber') || s.includes('dunnage') || s.includes('crate')) return 'wood';
  if (s.includes('rubber') || s.includes('pad') || s.includes('mat')) return 'rubber';
  if (s.includes('soil') || s.includes('soft') || s.includes('earth') || s.includes('ground')) return 'soil';
  return 'cargo';
}

export function getContactFriction(matA, matB, options = {}) {
  const gA = normalizeSurfaceGroup(matA);
  const gB = normalizeSurfaceGroup(matB);
  const rainMmH = Math.max(0, Number(options.rainMmH) || 0);
  const isWet = Boolean(options.wet) || rainMmH > RAIN_WET_THRESHOLD_MM_H;

  let entry = FRICTION_PAIR_TABLE[`${gA}::${gB}`] || FRICTION_PAIR_TABLE[`${gB}::${gA}`];
  if (!entry) {
    if (gA === 'soil' || gB === 'soil') entry = FRICTION_PAIR_TABLE['cargo::soil'];
    else entry = FRICTION_PAIR_TABLE['steel::concrete'];
  }

  return {
    pair: `${gA}::${gB}`,
    isWet,
    mu: isWet ? entry.wet : entry.dry,
    muDry: entry.dry,
    muWet: entry.wet,
    restitution: entry.restitution
  };
}

/**
 * Computes sling bending efficiency factor (eta_D/d) around sharp edges.
 * Enforces SafeLift3D v4.0 physics invariant table:
 * - cornerProtector=true or D/d >= 6 -> 1.00
 * - D/d in [3, 6) -> 0.80
 * - D/d in [1, 3) -> 0.65
 * - D/d < 1 -> 0.50 (+ critical cut alert for synthetic webbing slings)
 */
export function computeSharpEdgeDerating({ bendRatioDd = 6, cornerProtector = false, slingType = 'wire' } = {}) {
  const ratio = Number(bendRatioDd);
  if (cornerProtector || !Number.isFinite(ratio) || ratio >= 6) {
    return { eta: 1.0, cutRiskAlert: false, severity: 'safe' };
  }
  if (ratio >= 3) {
    return { eta: 0.8, cutRiskAlert: false, severity: 'caution' };
  }
  if (ratio >= 1) {
    return { eta: 0.65, cutRiskAlert: false, severity: 'warning' };
  }
  const isWebbing = String(slingType || '').toLowerCase().includes('web') || String(slingType || '').toLowerCase().includes('synth');
  return {
    eta: 0.5,
    cutRiskAlert: isWebbing,
    severity: 'critical'
  };
}
