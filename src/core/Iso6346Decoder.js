// @purpose: Bộ giải mã thuần SI chuẩn ISO 6346 (11 ký tự + bảng Mod-11 từng bước, 4 ký tự Size/Type cho đủ 35 mã ISO & đối chiếu tải trọng kg/lb, 0 DOM/Three.js)
import { getIsoContainerSpec } from './IsoContainerCatalog.js';
import { resolveCanonicalIsoSpec, hasEnclosedCubicCapacity } from './IsoMarkingEligibilityPolicy.js';

const KG_TO_LB = 2.2046226218;
const M3_TO_FT3 = 35.3146667215;

// ISO 6346 Annex A letter-to-numeric table (skips multiples of 11: 11, 22, 33)
const ISO_LETTER_VALUES = Object.freeze({
  A: 10, B: 12, C: 13, D: 14, E: 15, F: 16, G: 17, H: 18, I: 19,
  J: 20, K: 21, L: 23, M: 24, N: 25, O: 26, P: 27, Q: 28, R: 29,
  S: 30, T: 31, U: 32, V: 34, W: 35, X: 36, Y: 37, Z: 38
});

const CATEGORY_MAP = Object.freeze({
  U: { vi: 'Container chở hàng tiêu chuẩn (Freight Container)', en: 'Freight Container (Standard Cargo Unit)' },
  J: { vi: 'Thiết bị tháo rời gắn container (Genset / Phụ kiện)', en: 'Detachable Freight Container-Related Equipment (e.g., Genset)' },
  Z: { vi: 'Rơ-moóc / Khung moóc chở container (Trailer / Chassis)', en: 'Trailer / Chassis for Freight Containers' }
});

const LENGTH_CODE_MAP = Object.freeze({
  '1': { ft: 10, mm: 2991, vi: '10ft (2,991 mm)', en: '10ft (2,991 mm)' },
  '2': { ft: 20, mm: 6058, vi: '20ft (6,058 mm)', en: '20ft (6,058 mm)' },
  '4': { ft: 40, mm: 12192, vi: '40ft (12,192 mm)', en: '40ft (12,192 mm)' },
  L: { ft: 45, mm: 13716, vi: '45ft (13,716 mm)', en: '45ft (13,716 mm)' }
});

const HEIGHT_WIDTH_MAP = Object.freeze({
  '0': { hMm: 2438, wMm: 2438, hc: false, vi: '8\'0" (2,438 mm) × 8\'0"', en: '8\'0" (2,438 mm) × 8\'0"' },
  '2': { hMm: 2591, wMm: 2438, hc: false, vi: '8\'6" (2,591 mm) × 8\'0" — Tiêu chuẩn', en: '8\'6" (2,591 mm) × 8\'0" — Standard' },
  '5': { hMm: 2896, wMm: 2438, hc: true, vi: '9\'6" (2,896 mm) × 8\'0" — Cao High Cube (HC)', en: '9\'6" (2,896 mm) × 8\'0" — High Cube (HC)' },
  '8': { hMm: 1295, wMm: 2438, hc: false, vi: '4\'3" (1,295 mm) — Nửa chiều cao (Half-Height)', en: '4\'3" (1,295 mm) — Half-Height' },
  '9': { hMm: 400, wMm: 2438, hc: false, vi: '≤ 4\'0" (Sàn Platform không vách)', en: '≤ 4\'0" (Flat Platform Base Only)' },
  E: { hMm: 2896, wMm: 2500, hc: true, vi: '9\'6" (2,896 mm) × 2,500 mm — Pallet-Wide HC', en: '9\'6" (2,896 mm) × 2,500 mm — Pallet-Wide High Cube' }
});

const TYPE_GROUP_MAP = Object.freeze({
  G0: { vi: 'Container khô bách hóa (mở 1 đầu)', en: 'General Purpose Dry (opening at one end)' },
  G1: { vi: 'Container khô bách hóa có lỗ thông gió trên', en: 'General Purpose Dry with passive vents at upper part' },
  G2: { vi: 'Container khô mở cửa 2 đầu (Double Door)', en: 'General Purpose Dry with full opening at both ends (Double Door)' },
  G3: { vi: 'Container khô mở cửa hông toàn phần (Open Side)', en: 'General Purpose Dry with full side-wall opening (Open Side)' },
  R1: { vi: 'Container lạnh có máy làm lạnh tích hợp (Reefer)', en: 'Thermal Refrigerated Container (Mechanically Cooled Reefer)' },
  U1: { vi: 'Container mở nóc bạt mềm (Open Top)', en: 'Open Top Container with removable tarpaulin & roof bows' },
  U6: { vi: 'Container nắp thép tháo rời (Hard-Top)', en: 'Hard-Top Container with removable steel roof lid' },
  P0: { vi: 'Sàn phẳng không vách (Platform Flatbed)', en: 'Platform Flatbed (floor structure only, no end walls)' },
  P1: { vi: 'Flat Rack vách đầu cố định cho hàng quá khổ OOG', en: 'Flat Rack with two complete fixed end walls for OOG cargo' },
  P3: { vi: 'Flat Rack vách đầu gập bản lề cho hàng quá khổ OOG', en: 'Flat Rack with folding/collapsible end walls for OOG cargo' },
  T6: { vi: 'Bồn lỏng ISO Tank áp suất thử >= 4 bar (hàng nguy hiểm)', en: 'ISO Liquid Tank Container (min. test pressure 4 bar / dangerous liquids)' },
  T8: { vi: 'Bồn khí hóa lỏng áp suất cao ISO Gas Tank', en: 'ISO Pressurized Gas Tank Container (liquefied gases)' },
  B0: { vi: 'Container hàng rời có nắp nạp trên nóc (Dry Bulk)', en: 'Dry Bulk Container (closed box with roof loading hatches)' },
  V0: { vi: 'Container thông gió tự nhiên (Ventilated)', en: 'Naturally Ventilated Container (coffee, cocoa, agricultural cargo)' }
});

export function charToIso6346Value(ch) {
  const c = String(ch || '').toUpperCase();
  if (/^[0-9]$/.test(c)) return Number(c);
  return ISO_LETTER_VALUES[c] ?? null;
}

/** Computes ISO 6346 Mod-11 Check Digit + full step-by-step arithmetic table for student instruction */
export function computeIso6346CheckDigit(prefix10) {
  const clean = String(prefix10 || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10);
  if (clean.length !== 10) {
    return { validInput: false, prefix10: clean, steps: [], sum: 0, remainder: 0, checkDigit: 0 };
  }
  const steps = [];
  let sum = 0;
  for (let i = 0; i < 10; i++) {
    const ch = clean[i];
    const value = charToIso6346Value(ch);
    const weight = 1 << i; // 2^i: 1, 2, 4, ..., 512
    const product = (value ?? 0) * weight;
    sum += product;
    steps.push({ index: i, char: ch, value: value ?? 0, weight, product });
  }
  const remainder = sum % 11;
  const checkDigit = remainder === 10 ? 0 : remainder;
  return { validInput: true, prefix10: clean, steps, sum, remainder, checkDigit };
}

/** Deterministic White-Label container identity (ISOU + 6-digit serial + true ISO 6346 Mod-11 check digit) */
export function buildDefaultContainerId(isoCode = '22G1', ownerCode = 'ISO', categoryId = 'U') {
  const code = String(isoCode || '22G1').toUpperCase();
  let hash = 200000;
  for (let i = 0; i < code.length; i++) hash += code.charCodeAt(i) * (i + 7);
  const serial = String(200000 + (hash % 999)).padStart(6, '0');
  const prefix10 = `${ownerCode.slice(0, 3).toUpperCase()}${categoryId.slice(0, 1).toUpperCase()}${serial}`;
  const mod = computeIso6346CheckDigit(prefix10);
  return `${prefix10}${mod.checkDigit}`;
}

export function decodeIso6346ContainerId(rawId) {
  const clean = String(rawId || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  const ownerCode = clean.slice(0, 3) || 'ISO';
  const categoryId = clean.slice(3, 4) || 'U';
  const serialNumber = clean.slice(4, 10).padEnd(6, '0');
  const providedDigit = clean.length >= 11 ? Number(clean[10]) : null;
  const mod11 = computeIso6346CheckDigit(`${ownerCode}${categoryId}${serialNumber}`);
  const checkDigit = mod11.checkDigit;
  const isValid = providedDigit === null ? true : providedDigit === checkDigit;
  const catInfo = CATEGORY_MAP[categoryId] || CATEGORY_MAP.U;

  return {
    ownerCode,
    categoryId,
    categoryVi: catInfo.vi,
    categoryEn: catInfo.en,
    serialNumber,
    checkDigit,
    providedDigit,
    isValid,
    formatted: `${ownerCode}${categoryId} ${serialNumber} [${checkDigit}]`,
    prefix4: `${ownerCode}${categoryId}`,
    mod11
  };
}

export function decodeIsoSizeTypeCode(isoCode) {
  const code = String(isoCode || '22G1').trim().toUpperCase();
  const c1 = code[0] || '2';
  const c2 = code[1] || '2';
  const c34 = code.slice(2, 4) || 'G1';
  const len = LENGTH_CODE_MAP[c1] || LENGTH_CODE_MAP['2'];
  const hw = HEIGHT_WIDTH_MAP[c2] || HEIGHT_WIDTH_MAP['2'];
  const grp = TYPE_GROUP_MAP[c34] || { vi: `Chủng loại chuyên dụng (${c34})`, en: `Specialized Container Group (${c34})` };
  return {
    isoCode: code,
    lengthChar: c1,
    lengthFt: len.ft,
    lengthMm: len.mm,
    lengthVi: len.vi,
    lengthEn: len.en,
    heightWidthChar: c2,
    heightMm: hw.hMm,
    widthMm: hw.wMm,
    isHighCube: hw.hc,
    heightWidthVi: hw.vi,
    heightWidthEn: hw.en,
    typeGroupCode: c34,
    typeGroupVi: grp.vi,
    typeGroupEn: grp.en
  };
}

export function computeOperationalRatings(specOrCode) {
  const spec = resolveCanonicalIsoSpec(specOrCode);
  const maxGrossKg = Math.round((Number(spec?.maxGrossT) || 30.48) * 1000);
  const tareKg = Math.round((Number(spec?.tareT) || 2.25) * 1000);
  const payloadKg = Math.max(0, maxGrossKg - tareKg);
  const enclosedCube = hasEnclosedCubicCapacity(spec);
  const intDims = spec?.int || { L: 5.898, W: 2.352, H: 2.393 };
  const rawCube = !enclosedCube
    ? 0
    : (spec?.category === 'tank'
      ? Math.PI * Math.pow((Number(spec?.tankDiameterM) || 2.15) * 0.45, 2) * (Number(intDims.L) || 5.5)
      : (Number(intDims.L) || 0) * (Number(intDims.W) || 0) * (Number(intDims.H) || 0));
  const cubeM3 = +Math.max(0, rawCube).toFixed(1);

  return {
    maxGrossKg,
    maxGrossLb: Math.round(maxGrossKg * KG_TO_LB),
    tareKg,
    tareLb: Math.round(tareKg * KG_TO_LB),
    payloadKg,
    payloadLb: Math.round(payloadKg * KG_TO_LB),
    cubeM3,
    cubeFt3: Math.round(cubeM3 * M3_TO_FT3),
    hasEnclosedCube: enclosedCube,
    consistentMass: maxGrossKg === tareKg + payloadKg
  };
}

export function buildFullIso6346Profile({ isoCode = '22G1', containerId = null, spec = null } = {}) {
  const resolvedSpec = resolveCanonicalIsoSpec(spec || isoCode);
  const code = resolvedSpec?.isoCode || String(isoCode || '22G1').toUpperCase();
  const idStr = containerId || buildDefaultContainerId(code);
  return {
    spec: resolvedSpec,
    id: decodeIso6346ContainerId(idStr),
    sizeType: decodeIsoSizeTypeCode(code),
    ratings: computeOperationalRatings(resolvedSpec || code)
  };
}
