// @purpose: Hệ quy chiếu tỷ lệ thuần SI lấy Container ISO 668 / ISO 1161 làm gốc cố định 1:1, chuẩn hóa đồng đều 18 Đầu kéo & 32 Rơ-moóc và băm calibrationHash chống lệch Baker ↔ Runtime (0 DOM/Three.js)

export const ISO_MASTER_CONTAINER_DIMS_M = Object.freeze({
  10: Object.freeze({ extL: 2.991, extW: 2.438, extH: 2.591, hcH: 2.591, twistSpanL: 2.787, twistSpanW: 2.259 }),
  20: Object.freeze({ extL: 6.058, extW: 2.438, extH: 2.591, hcH: 2.896, twistSpanL: 5.853, twistSpanW: 2.259 }),
  30: Object.freeze({ extL: 9.125, extW: 2.438, extH: 2.591, hcH: 2.896, twistSpanL: 8.918, twistSpanW: 2.259 }),
  40: Object.freeze({ extL: 12.192, extW: 2.438, extH: 2.591, hcH: 2.896, twistSpanL: 11.985, twistSpanW: 2.259 }),
  45: Object.freeze({ extL: 13.716, extW: 2.438, extH: 2.896, hcH: 2.896, twistSpanL: 13.509, twistSpanW: 2.259 })
});

export const STANDARD_COMMERCIAL_TIRE_DIAMETER_M = 1.05;
export const STANDARD_TIRE_TOLERANCE_M = 0.06;

/**
 * Calibrated uniform scale (s, s, s) per Tractor against the fixed 1:1 ISO Container datum (W = 2.438 m):
 * - Preserves 100% circular wheels (0 non-uniform distortion)
 * - Keeps cab width (~2.40-2.48 m body, ~2.64-2.73 m with mirrors) proportional 1:1 to 2.438 m ISO Containers
 * - Aligns fifth-wheel height (01/03 EU highway 315/70R22.5 -> 1.062 m; 02 Mega 295/60R22.5 -> 0.876 m / 0.900 m tire)
 */
export const CALIBRATED_TRACTOR_UNIFORM_SCALE = Object.freeze({
  '01_EU_CABOVER_4X2_STANDARD': 0.9000,
  '02_EU_CABOVER_4X2_LOWDECK_MEGA': 0.8600,
  '03_EU_CABOVER_6X2_MIDLIFT': 0.9000,
  '04_VN_ASIA_CABOVER_6X4_HEAVY': 0.8838,
  '05_US_CONVENTIONAL_6X4_DAYCAB': 0.9130,
  '06_US_CONVENTIONAL_6X4_SLEEPER': 0.9123,
  '07_PORT_TERMINAL_TRACTOR_4X2': 0.9123,
  '08_RORO_HEAVY_TRACTOR_4X4': 0.8838,
  '09_HEAVY_HAUL_8X4_SLT_PRIME_MOVER': 0.8838,
  '10_HEAVY_HAUL_10X4_BALLAST_TRACTOR': 0.8838,
  '11_US_OILFIELD_6X6_WINCH_TRACTOR': 0.8838,
  '12_HEAVY_HAUL_8X6_TRIDRIVE_TRACTOR': 0.8838,
  '13_MILITARY_HET_8X8_TRACTOR': 0.8838,
  '14_AUS_ROAD_TRAIN_6X4_PRIME_MOVER': 0.9123,
  '15_EU_RIGID_6X2_DRAWBAR_TRUCK': 0.9123,
  '16_US_STINGER_CAR_HAULER_TRACTOR': 0.9123,
  '17_RORO_GOOSENECK_40T': 1.0000,
  '18_SPMT_DETACHABLE_PPU_360KW': 1.0000
});

export function resolveTractorUniformScale(tractorSpec) {
  const id = typeof tractorSpec === 'string' ? tractorSpec : tractorSpec?.id;
  if (!id) return 1.0;
  if (tractorSpec?.vehicleRole === 'adapter' || tractorSpec?.vehicleRole === 'ppu') return 1.0;
  if (Object.prototype.hasOwnProperty.call(CALIBRATED_TRACTOR_UNIFORM_SCALE, id)) {
    return CALIBRATED_TRACTOR_UNIFORM_SCALE[id];
  }
  return 0.9123;
}

/** Trailers remain at 1:1 ISO datum scale (1.0000) so ISO 1161 bolster twistlocks stay 0.00 mm aligned. */
export function resolveTrailerUniformScale() {
  return 1.0000;
}

export function resolveTrailerWheelTargetDiameterM(trailerSpec) {
  if (!trailerSpec?.id) return STANDARD_COMMERCIAL_TIRE_DIAMETER_M;
  if (trailerSpec.id === 'PORT_ROLL_TRAILER_RORO') return 0.62;
  if (trailerSpec.id === 'SPMT_6AXLE_PPU') return 0.78;
  const deckY = Number(trailerSpec.deckY) || 1.45;
  const maxFitByDeck = Math.max(0.82, deckY - 0.14);
  return +Math.min(STANDARD_COMMERCIAL_TIRE_DIAMETER_M, maxFitByDeck).toFixed(3);
}

export function resolveTrailerWheelCutY(deckY = 1.45, trailerSpec = null) {
  const safeDeck = Math.max(0.75, Number(deckY) || 1.45);
  if (trailerSpec?.id === 'PORT_ROLL_TRAILER_RORO') return Math.min(0.68, safeDeck - 0.08);
  return +Math.max(0.96, Math.min(1.26, safeDeck - 0.16)).toFixed(3);
}

/** Returns scaled tractor coupling anchor [x, y, z] under uniform tractor scaling. */
export function resolveScaledTractorAnchor(tractorSpec) {
  const raw = Array.isArray(tractorSpec?.anchorM) ? tractorSpec.anchorM : [0, 1.18, -1.63];
  const s = resolveTractorUniformScale(tractorSpec);
  return [+(raw[0] * s).toFixed(4), +(raw[1] * s).toFixed(4), +(raw[2] * s).toFixed(4)];
}

/** Returns complete SI-scaled geometric envelope of a tractor in grounded coordinates (minY = 0). */
export function resolveScaledTractorEnvelope(tractorSpec) {
  const s = resolveTractorUniformScale(tractorSpec);
  const rawL = Number(tractorSpec?.dimsM?.L) || 6.3;
  const rawW = Number(tractorSpec?.dimsM?.W) || 2.6;
  const rawH = Number(tractorSpec?.dimsM?.H) || 3.8;
  const rawMinZ = Number.isFinite(tractorSpec?.chassisMinZ) ? tractorSpec.chassisMinZ : -rawL * 0.5;
  const rawMaxZ = Number.isFinite(tractorSpec?.maxZ) ? tractorSpec.maxZ : rawL * 0.5;
  const rawCabZ = Number.isFinite(tractorSpec?.realCabRearZ)
    ? tractorSpec.realCabRearZ
    : (Number(tractorSpec?.cabRearZ) || 0);
  const anchor = resolveScaledTractorAnchor(tractorSpec);
  const rearDeckTopY = Number.isFinite(tractorSpec?.rawRearDeckTopY)
    ? +(tractorSpec.rawRearDeckTopY * s).toFixed(4)
    : anchor[1];
  return {
    uniformScale: s,
    L: +(rawL * s).toFixed(4),
    W: +(rawW * s).toFixed(4),
    H: +(rawH * s).toFixed(4),
    minZ: +(rawMinZ * s).toFixed(4),
    maxZ: +(rawMaxZ * s).toFixed(4),
    cabRearZ: +(rawCabZ * s).toFixed(4),
    rearDeckTopY,
    anchor
  };
}

/**
 * Pure-JS deterministic 64-bit dual-FNV-1a calibration hash binding Offline Baker ↔ Runtime Core SSOT.
 * Changing glbSha256, uniformScale, deckY, bolsterCtrZ, or fifthWheel/kingpin by >= 0.1 mm invalidates the hash.
 */
export function computeFleetCalibrationHash({
  kind = 'trailer',
  assetId = '',
  glbHash = '',
  uniformScale = 1.0,
  deckY = 0,
  bolsterCtrZ = 0,
  couplerPos = [0, 0, 0]
} = {}) {
  const fmt = (n) => (Number(n) || 0).toFixed(4);
  const cp = Array.isArray(couplerPos) ? couplerPos : [0, 0, 0];
  const payload = [
    String(kind),
    String(assetId),
    String(glbHash).slice(0, 16),
    fmt(uniformScale),
    fmt(deckY),
    fmt(bolsterCtrZ),
    `${fmt(cp[0])},${fmt(cp[1])},${fmt(cp[2])}`
  ].join('|');
  let h1 = 0x811c9dc5 >>> 0;
  let h2 = 0x01000193 >>> 0;
  for (let i = 0; i < payload.length; i++) {
    const c = payload.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 0x01000193) >>> 0;
    h2 = Math.imul(h2 ^ ((c << 3) | (c >>> 5)), 0x85ebca6b) >>> 0;
  }
  return `cal-v91-${h1.toString(16).padStart(8, '0')}${h2.toString(16).padStart(8, '0')}`;
}
