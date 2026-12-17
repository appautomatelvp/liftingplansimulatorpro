// @purpose: Tối ưu chiều dài cáp số nguyên chuẩn cảng biển (2/4/6/8/10/12m & ghép nối) đạt góc 45°-60° ngắn nhất, kèm quy đổi kích thước thị trường từ SWL/WLL (thuần SI, 0 DOM/Three)

export const PORT_STOCK_SLING_LENGTHS_M = Object.freeze([2, 4, 6, 8, 10, 12]);
export const MARKET_SLING_RATINGS_T = Object.freeze([12, 15, 17, 20, 25, 30, 35, 40, 50, 65, 85, 100, 120, 150]);

const CHAIN_DIA_CATALOG_MM = [10, 13, 16, 20, 22, 24, 26, 28, 30, 32, 36, 40, 45, 50, 56];
const WIRE_DIA_CATALOG_MM = [12, 14, 16, 18, 20, 22, 24, 26, 28, 30, 32, 36, 40, 42, 44, 48, 52, 56, 60, 64];
const GROMMET_DIA_CATALOG_MM = [16, 18, 20, 22, 24, 26, 28, 32, 36, 40, 44, 48, 52];
const WEB_WIDTH_TABLE = [
  [1, 30], [2, 60], [3, 90], [4, 120], [5, 150], [6, 180], [8, 240], [Infinity, 300]
];
const ROUND_DIA_TABLE = [
  [2, 36], [4, 48], [6, 58], [8, 68], [10, 78], [12, 86],
  [16, 96], [20, 104], [25, 112], [35, 128], [50, 145], [Infinity, 160]
];
const MARKET_SHACKLE_CATALOG = Object.freeze([
  { swlT: 3.25, pinMm: 19, jawMm: 27, massKg: 0.6 },
  { swlT: 4.75, pinMm: 22, jawMm: 31, massKg: 1.0 },
  { swlT: 6.5, pinMm: 25, jawMm: 36, massKg: 1.5 },
  { swlT: 8.5, pinMm: 28, jawMm: 43, massKg: 2.4 },
  { swlT: 9.5, pinMm: 32, jawMm: 46, massKg: 3.4 },
  { swlT: 12, pinMm: 35, jawMm: 51, massKg: 4.5 },
  { swlT: 13.5, pinMm: 38, jawMm: 57, massKg: 6.1 },
  { swlT: 17, pinMm: 42, jawMm: 60, massKg: 8.0 },
  { swlT: 25, pinMm: 50, jawMm: 73, massKg: 14.2 },
  { swlT: 35, pinMm: 57, jawMm: 82, massKg: 22.8 },
  { swlT: 42.5, pinMm: 64, jawMm: 95, massKg: 30.5 },
  { swlT: 55, pinMm: 70, jawMm: 105, massKg: 41.0 },
  { swlT: 85, pinMm: 83, jawMm: 127, massKg: 66.0 },
  { swlT: 120, pinMm: 95, jawMm: 133, massKg: 110.0 },
  { swlT: 150, pinMm: 108, jawMm: 146, massKg: 155.0 }
]);

function buildStockCandidates(maxSpanM, preferCoupled = false) {
  const out = [];
  for (const s of PORT_STOCK_SLING_LENGTHS_M) {
    out.push({ lengthM: s, segments: [s], isCoupled: false });
  }
  for (let i = 0; i < PORT_STOCK_SLING_LENGTHS_M.length; i++) {
    for (let j = i; j < PORT_STOCK_SLING_LENGTHS_M.length; j++) {
      const a = PORT_STOCK_SLING_LENGTHS_M[i];
      const b = PORT_STOCK_SLING_LENGTHS_M[j];
      const sum = a + b;
      const singleExists = sum <= 12;
      if (!singleExists || preferCoupled) {
        out.push({ lengthM: sum, segments: [a, b], isCoupled: true });
      }
    }
  }
  if (maxSpanM > 14) {
    const need = Math.ceil((maxSpanM / Math.cos((48 * Math.PI) / 180)) / 2) * 2;
    if (need > 24) out.push({ lengthM: need, segments: [12, need - 12], isCoupled: true });
  }
  return out;
}

export function solveOptimalPortSlingLength({
  horizSpanM = 0,
  minVertDropM = 0.25,
  preferMinAngleDeg = 50,
  minSafeAngleDeg = 45,
  maxTargetAngleDeg = 60,
  isVerticalDrop = false,
  randomVariantIndex = 0
} = {}) {
  const span = Math.max(0, Number(horizSpanM) || 0);
  const minDrop = Math.max(0.15, Number(minVertDropM) || 0.25);
  const variantIdx = Math.max(0, Math.floor(Number(randomVariantIndex) || 0));

  if (isVerticalDrop || span < 0.35) {
    const need = Math.max(2, Math.ceil(Math.max(minDrop, span * 1.1) / 2) * 2);
    const L = PORT_STOCK_SLING_LENGTHS_M.find((s) => s >= need) || need;
    const segments = L <= 12 ? [L] : [12, L - 12];
    const vertDropM = +Math.sqrt(Math.max(0.04, L * L - span * span)).toFixed(3);
    const angleDeg = span < 0.05 ? 90.0 : +(Math.acos(Math.min(0.999, span / L)) * 180 / Math.PI).toFixed(1);
    return {
      lengthM: L, vertDropM, angleDeg,
      laf: +(1 / Math.max(0.2, Math.sin((angleDeg * Math.PI) / 180))).toFixed(3),
      segments, isCoupled: segments.length > 1
    };
  }

  const cands = buildStockCandidates(span, variantIdx > 0)
    .map((c) => {
      if (c.lengthM <= span + 0.12) return null;
      const vertDropM = Math.sqrt(c.lengthM * c.lengthM - span * span);
      if (vertDropM < minDrop) return null;
      const angleDeg = +(Math.acos(span / c.lengthM) * (180 / Math.PI)).toFixed(1);
      return { ...c, vertDropM: +vertDropM.toFixed(3), angleDeg };
    })
    .filter(Boolean)
    .sort((a, b) => (a.lengthM - b.lengthM) || (Number(a.isCoupled) - Number(b.isCoupled)));

  const optBand = cands.filter((c) => c.angleDeg >= preferMinAngleDeg && c.angleDeg <= maxTargetAngleDeg);
  const safeBand = cands.filter((c) => c.angleDeg >= minSafeAngleDeg && c.angleDeg <= 65);
  const floorBand = cands.filter((c) => c.angleDeg >= minSafeAngleDeg);

  let pool = optBand.length ? optBand : (safeBand.length ? safeBand : floorBand);
  let pick = pool[0];
  if (!pick) {
    const raw = Math.ceil((span / Math.cos((52 * Math.PI) / 180)) / 2) * 2;
    const L = Math.max(2, raw);
    const vertDropM = +Math.sqrt(Math.max(0.04, L * L - span * span)).toFixed(3);
    const angleDeg = +(Math.acos(span / L) * (180 / Math.PI)).toFixed(1);
    return {
      lengthM: L, vertDropM, angleDeg,
      laf: +(1 / Math.sin((angleDeg * Math.PI) / 180)).toFixed(3),
      segments: L <= 12 ? [L] : [12, L - 12], isCoupled: L > 12
    };
  }
  if (variantIdx > 0 && pool.length > 1) {
    const nearShortest = pool.filter((c) => c.lengthM <= pool[0].lengthM + 2);
    pick = nearShortest[variantIdx % nearShortest.length] || pool[0];
  }
  return {
    lengthM: pick.lengthM,
    vertDropM: pick.vertDropM,
    angleDeg: pick.angleDeg,
    laf: +(1 / Math.max(0.2, Math.sin((pick.angleDeg * Math.PI) / 180))).toFixed(3),
    segments: pick.segments,
    isCoupled: pick.isCoupled
  };
}

export function ensureSafeRatedSwlT({
  suspendedWeightT = 24,
  legCount = 4,
  angleDeg = 60,
  minFloorSwlT = 12,
  cogFactor = 1.12,
  daf = 1.08
} = {}) {
  const w = Math.max(0.5, Number(suspendedWeightT) || 24);
  const n = Math.max(1, Number(legCount) || 4);
  const sinA = Math.max(0.25, Math.sin((Math.max(15, Number(angleDeg) || 60) * Math.PI) / 180));
  const effLegs = n >= 4 ? 3.0 : (n === 2 ? 2.0 : n);
  const designTensionT = (w / (effLegs * sinA)) * cogFactor * daf;
  const needed = Math.max(Number(minFloorSwlT) || 12, designTensionT * 1.12);
  const matched = MARKET_SLING_RATINGS_T.find((r) => r >= needed);
  return matched || Math.ceil(needed / 10) * 10;
}

export function solveMarketRiggingDimensions({
  slingType = 'chain',
  swlT = 12,
  grade = '',
  parts = 1
} = {}) {
  const t = String(slingType || 'wire').trim().toLowerCase();
  const gr = String(grade || '').trim().toLowerCase();
  const p = Math.max(1, Math.min(4, Number(parts) || 1));
  const swl = Math.max(0.5, Number(swlT) || 12);
  const perPartSwl = swl / p;

  let diaMm = 20;
  let sf = 5;
  if (t === 'chain') {
    sf = 4;
    const k = gr.includes('120') ? 0.0473 : (gr.includes('100') ? 0.0394 : 0.0315);
    diaMm = CHAIN_DIA_CATALOG_MM.find((d) => k * d * d >= perPartSwl * 0.99)
      || (Math.ceil(Math.sqrt(perPartSwl / k) / 2) * 2);
  } else if (t === 'web') {
    sf = 7;
    diaMm = (WEB_WIDTH_TABLE.find(([maxW]) => perPartSwl <= maxW) || [Infinity, 300])[1];
  } else if (t === 'round_sling' || t === 'round') {
    sf = 7;
    diaMm = (ROUND_DIA_TABLE.find(([maxW]) => perPartSwl <= maxW) || [Infinity, 160])[1];
  } else if (t === 'grommet') {
    sf = 5;
    const k = 1.8 * 0.0142;
    diaMm = GROMMET_DIA_CATALOG_MM.find((d) => k * d * d >= perPartSwl * 0.985)
      || (Math.ceil(Math.sqrt(perPartSwl / k) / 2) * 2);
  } else {
    sf = 5;
    const k = gr.startsWith('fc') ? 0.0124 : (gr.includes('2160') ? 0.0156 : 0.0142);
    diaMm = WIRE_DIA_CATALOG_MM.find((d) => k * d * d >= perPartSwl * 0.985)
      || (Math.ceil(Math.sqrt(perPartSwl / k) / 2) * 2);
  }

  return {
    slingType: t === 'round' ? 'round_sling' : t,
    diaMm,
    sf,
    mblT: +(swl * sf).toFixed(1)
  };
}

export function solveMarketShackleSpec(requiredSwlT = 12) {
  const req = Math.max(3.25, Number(requiredSwlT) || 12);
  const hit = MARKET_SHACKLE_CATALOG.find((e) => e.swlT >= req)
    || MARKET_SHACKLE_CATALOG[MARKET_SHACKLE_CATALOG.length - 1];
  return { ...hit, sf: 6, mblT: +(hit.swlT * 6).toFixed(1) };
}
