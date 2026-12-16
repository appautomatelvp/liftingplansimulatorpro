// @purpose: Hệ quy chiếu tỷ lệ thuần SI lấy Container ISO quốc tế làm gốc cố định 1:1 & chuẩn hóa đồng đều đường kính bánh xe thương mại 1.05m (0 non-uniform scale, 0 DOM/Three.js)

export const ISO_MASTER_CONTAINER_DIMS_M = Object.freeze({
  20: Object.freeze({ extL: 6.058, extW: 2.438, extH: 2.591, hcH: 2.896, twistSpanL: 5.853, twistSpanW: 2.259 }),
  40: Object.freeze({ extL: 12.192, extW: 2.438, extH: 2.591, hcH: 2.896, twistSpanL: 11.985, twistSpanW: 2.259 }),
  45: Object.freeze({ extL: 13.716, extW: 2.438, extH: 2.896, hcH: 2.896, twistSpanL: 13.509, twistSpanW: 2.259 })
});

// Real-world standard 11R22.5 / 385/65R22.5 commercial tractor & ISO container chassis tire outer diameter
export const STANDARD_COMMERCIAL_TIRE_DIAMETER_M = 1.05;
export const STANDARD_TIRE_TOLERANCE_M = 0.06;

// Raw measured rear-axle tire diameters in GLB units (from 3D vertex audit)
const MEASURED_TRACTOR_TIRE_M = Object.freeze({
  '01_EU_CABOVER_4X2_STANDARD': 1.151,
  '02_EU_CABOVER_4X2_LOWDECK_MEGA': 1.022,
  '03_EU_CABOVER_6X2_MIDLIFT': 1.151,
  '04_VN_ASIA_CABOVER_6X4_HEAVY': 1.188,
  '05_US_CONVENTIONAL_6X4_DAYCAB': 1.150,
  '06_US_CONVENTIONAL_6X4_SLEEPER': 1.151,
  '07_PORT_TERMINAL_TRACTOR_4X2': 1.151,
  '08_RORO_HEAVY_TRACTOR_4X4': 1.188,
  '09_HEAVY_HAUL_8X4_SLT_PRIME_MOVER': 1.188,
  '10_HEAVY_HAUL_10X4_BALLAST_TRACTOR': 1.188,
  '11_US_OILFIELD_6X6_WINCH_TRACTOR': 1.188,
  '12_HEAVY_HAUL_8X6_TRIDRIVE_TRACTOR': 1.188,
  '13_MILITARY_HET_8X8_TRACTOR': 1.188,
  '14_AUS_ROAD_TRAIN_6X4_PRIME_MOVER': 1.151,
  '15_EU_RIGID_6X2_DRAWBAR_TRUCK': 1.151,
  '16_US_STINGER_CAR_HAULER_TRACTOR': 1.151
});

/**
 * Returns strictly UNIFORM scale (s, s, s) for a tractor so its wheels match 1.05 m commercial tires
 * and its cab width/height sit in exact 1:1 proportion with fixed ISO containers (2.438 m wide).
 */
export function resolveTractorUniformScale(tractorSpec) {
  if (!tractorSpec?.id) return 1.0;
  if (tractorSpec.vehicleRole === 'adapter' || tractorSpec.vehicleRole === 'ppu') return 1.0;
  if (tractorSpec.id === '17_RORO_GOOSENECK_40T' || tractorSpec.id === '18_SPMT_DETACHABLE_PPU_360KW') return 1.0;
  const rawTire = MEASURED_TRACTOR_TIRE_M[tractorSpec.id] || 1.151;
  const ratio = STANDARD_COMMERCIAL_TIRE_DIAMETER_M / rawTire;
  // Clamp to safe physical range [0.88 .. 1.03] so fifth-wheel height & cab proportions stay authentic
  return +Math.max(0.88, Math.min(1.03, ratio)).toFixed(4);
}

/**
 * Returns target circular tire diameter (m) for a semi-trailer while keeping the trailer's ISO bolster
 * frame 1:1 fixed (scale = 1.0) so twistlocks remain 0.00 mm aligned with ISO 1161 Corner Castings.
 */
export function resolveTrailerWheelTargetDiameterM(trailerSpec) {
  if (!trailerSpec?.id) return STANDARD_COMMERCIAL_TIRE_DIAMETER_M;
  if (trailerSpec.id === 'PORT_ROLL_TRAILER_RORO') return 0.62;
  if (trailerSpec.id === 'SPMT_6AXLE_PPU') return 0.78;
  const deckY = Number(trailerSpec.deckY) || 1.45;
  // Ensure at least 0.14 m clearance below deck beam so tires never clip frame underside
  const maxFitByDeck = Math.max(0.82, deckY - 0.14);
  return +Math.min(STANDARD_COMMERCIAL_TIRE_DIAMETER_M, maxFitByDeck).toFixed(3);
}

/**
 * Computes the safe horizontal cut elevation separating unsprung wheels/axles from the sprung chassis deck
 * so NO circular tire is ever sliced in half by sub-mesh decomposition.
 */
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
