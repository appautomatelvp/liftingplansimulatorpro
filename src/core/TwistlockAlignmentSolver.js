// @purpose: Nguồn Chân Lý Duy Nhất (SSOT thuần SI — 0 DOM/Three.js) căn chỉnh 0mm 4 lỗ gù đáy Container ISO 1161 ↔ 4 cụm Twistlock rơ-moóc ↔ Bolster & Collider vật lý
import { TWISTLOCK_CORNER_IDS, TWISTLOCK_HOUSING_SEAT_OFFSET_M } from './TrailerTwistlockInterlock.js';

export const ISO_1161_HALF_WIDTH_M = 1.1295; // ISO 1161 transverse hole center span = 2.259 m
export const TWISTLOCK_CONE_PROTRUSION_M = 0.042; // Cone tip rises +42mm above cargoBottomY into Corner Casting cavity
export const BOLSTER_RAYCAST_MAX_DROP_M = 0.12; // Strictly rejects taillight bars, rear bumpers, fenders below deckY - 0.12m

/** Exact GLB-measured bolster/pocket centers along trailer local +Z (front/kingpin = +Z, rear/taillight = -Z). */
export const MEASURED_GLB_BOLSTER_CENTER_Z = Object.freeze({
  SKELETON_20FT_2AXLE: -0.5944,      // Verified in 01_skeleton_20ft_2axle.glb PaletteMaterial003 pockets
  SKELETON_20FT_US_SLIDER: -1.8935,
  SKELETON_40FT_STRAIGHT: -0.0416,   // Verified in 03_skeleton_40ft_3axle_straight.glb 12-lock pockets
  GOOSENECK_40FT_HC: -0.0416,        // Verified in 04_gooseneck_40ft_hc_3axle.glb bolster pockets
  EXTENDABLE_COMBI_EU: -0.0516,      // Verified in 06_extendable_combi_eu_3axle.glb 16-lock pockets
  FLATBED_STD_40FT: -0.0513,         // Verified in 14_flatbed_standard_40ft_3axle.glb 12-lock deck pockets
  RGN_LOWBOY_4AXLE: 1.150,
  ISO_TANK_20FT_DROPFRAME: 1.150     // Verified in 06_iso_tank_20ft_dropframe.glb (Z: [-1.805, +4.105] -> cZ = +1.150m)
});

/** Exact bolster clearance lifts above raw GLB deckY preventing mudguard/gooseneck interpenetration. */
export const BOLSTER_CLEARANCE_LIFT_M = Object.freeze({
  SKELETON_20FT_2AXLE: 0.068,
  SKELETON_40FT_STRAIGHT: 0.068,
  EXTENDABLE_COMBI_EU: 0.078,
  GOOSENECK_40FT_HC: 0.112,
  ISO_TANK_20FT_DROPFRAME: 0.228,
  PORT_BOMB_CART_45FT: 0.110,
  FLATBED_STD_40FT: 0.025,
  LOGGING_POLE_BOLSTER: 0.115
});

export function resolveTrailerBolsterLiftM(trailer) {
  const id = String(trailer?.id || '').toUpperCase();
  return BOLSTER_CLEARANCE_LIFT_M[id] || 0;
}

/** Resolves exact local +Z midpoint of the trailer's active container bolster pair. */
export function resolveTrailerBolsterCenterZ(trailer, cargoL = 12.192) {
  if (!trailer) return 0;
  const id = String(trailer.id || '').toUpperCase();
  if (Object.prototype.hasOwnProperty.call(MEASURED_GLB_BOLSTER_CENTER_Z, id)) {
    return MEASURED_GLB_BOLSTER_CENTER_Z[id];
  }
  const twZ = Array.isArray(trailer.twZ) ? trailer.twZ : [];
  if (twZ.length >= 2 && Number.isFinite(twZ[0]) && Number.isFinite(twZ[1])) {
    return +((twZ[0] + twZ[1]) * 0.5).toFixed(4);
  }
  const minZ = Number.isFinite(trailer.minZ) ? trailer.minZ : -(Number(trailer.dimsM?.L) || cargoL) * 0.5;
  const maxZ = Number.isFinite(trailer.frontZ) ? trailer.frontZ : (Number(trailer.dimsM?.L) || cargoL) * 0.5;
  return +((minZ + maxZ) * 0.5).toFixed(4);
}

/**
 * Resolves exact ISO 1161 bottom Corner Casting hole centers (±halfX, ±1.1295 m) in Container frame.
 * For 45ft containers (13.716 m, dual ISO pockets 11.985m & 13.509m), automatically selects 45ft outer pockets
 * when trailer span >= 13.2m (e.g. EXTENDABLE_COMBI_EU) or 40ft inner pockets on 40ft trailers.
 */
export function resolveIsoCornerHoleOffsets({ cargoL = 12.192, trailer = null, isoCode = '' } = {}) {
  const lenM = Number(cargoL) || 12.192;
  const code = String(isoCode || '').toUpperCase();
  let halfX;
  if (lenM <= 3.5 || /^1/.test(code)) {
    halfX = 1.3935; // 10ft (spanL = 2.787 m)
  } else if (lenM <= 7.0 || /^2/.test(code)) {
    halfX = 2.9265; // 20ft (spanL = 5.853 m)
  } else if (lenM >= 13.0 || /^L/.test(code)) {
    const twZ = Array.isArray(trailer?.twZ) ? trailer.twZ : [];
    const twSpan = twZ.length >= 2 ? Math.abs(twZ[1] - twZ[0]) : 13.56;
    halfX = twSpan >= 13.2 ? 6.7545 : 5.9925; // 45ft outer (13.509m) vs 40ft inner pocket (11.985m)
  } else {
    halfX = 5.9925; // 40ft / 40ft HC (spanL = 11.985 m)
  }
  const halfZ = ISO_1161_HALF_WIDTH_M;
  return Object.freeze({
    halfX,
    halfZ,
    spanL: +(halfX * 2).toFixed(4),
    spanW: +(halfZ * 2).toFixed(4),
    corners: Object.freeze({
      FL: [halfX, halfZ],
      FR: [halfX, -halfZ],
      RL: [-halfX, halfZ],
      RR: [-halfX, -halfZ]
    })
  });
}

/**
 * Single Source of Truth for container seating elevation (cargoBottomY === housingTopY === flush bolster top).
 * Matches TransportRigBuilder.getTransportDeckSupportY to 0.000 m so container rests directly on the flat steel bolster.
 */
export function resolveTrailerCargoSeatY(trailer, deckY = null) {
  const liftedDeckY = Number.isFinite(deckY)
    ? Number(deckY)
    : +((Number(trailer?.deckY) || 1.45) + resolveTrailerBolsterLiftM(trailer)).toFixed(4);
  const id = String(trailer?.id || '').toUpperCase();
  const flushBolsterSkinM = id === 'CONTAINER_TIPPER_40FT' ? 0.048
    : (id === 'EXTENDABLE_COMBI_EU' ? 0.034
      : (id === 'SKELETON_20FT_US_SLIDER' ? 0.024
        : (id === 'ISO_TANK_20FT_DROPFRAME' ? 0.014 : 0.020)));
  const seatOff = (Number(trailer?.twCount) || 0) >= 4
    ? (TWISTLOCK_HOUSING_SEAT_OFFSET_M + flushBolsterSkinM)
    : 0.020;
  return +(liftedDeckY + seatOff).toFixed(4);
}

/**
 * Computes exact 4 active twistlock placements in both markers-local and world coordinates.
 * Guarantees:
 * - |twistlock.x - cornerHole.x| === 0.000 m (<= 2mm)
 * - |twistlock.z - cornerHole.z| === 0.000 m (<= 2mm)
 * - |housingTopY - cargoBottomY| === 0.000 m (<= 2mm)
 * - coneTipY === cargoBottomY + 0.042 m (cleanly engaging bottom Corner Casting oval cavity)
 * - Returns [] for trailers with twCount < 4 (e.g. PORT_BOMB_CART_45FT, SPMT_6AXLE_PPU).
 */
export function resolveActiveTwistlockPlacements({
  trailer,
  rigTransform = null,
  cargoL = 12.192,
  isoCode = '',
  isIsoContainer = true,
  stsTwinLift = false,
  twinGapM = 0.076
} = {}) {
  if (!isIsoContainer || !trailer || (Number(trailer.twCount) || 0) < 4) return [];
  const rawDeckY = Number(trailer.deckY) || 1.45;
  const liftedDeckY = Number.isFinite(rigTransform?.deckY)
    ? Number(rigTransform.deckY)
    : +(rawDeckY + resolveTrailerBolsterLiftM(trailer)).toFixed(4);
  const cargoBottomY = resolveTrailerCargoSeatY(trailer, liftedDeckY);
  const housingTopY = cargoBottomY;
  const nodeBaseY = +(housingTopY - TWISTLOCK_HOUSING_SEAT_OFFSET_M).toFixed(4);
  const rigPos = Array.isArray(rigTransform?.rigPos) ? rigTransform.rigPos : [0, 0, 0];
  const holes = resolveIsoCornerHoleOffsets({ cargoL: stsTwinLift ? 12.192 : cargoL, trailer, isoCode: stsTwinLift ? '42G1' : isoCode });
  const minValidBolsterY = +(rawDeckY - BOLSTER_RAYCAST_MAX_DROP_M).toFixed(4);
  const pedestalH = +Math.max(0.098, housingTopY - rawDeckY + 0.045).toFixed(4);

  const makeEntry = (cornerId, hx, hz, lockKey = cornerId) => Object.freeze({
    cornerId,
    lockKey,
    localX: +hx.toFixed(4),
    localY: nodeBaseY,
    localZ: +hz.toFixed(4),
    worldX: +(rigPos[0] + hx).toFixed(4),
    worldY: nodeBaseY,
    worldZ: +(rigPos[2] + hz).toFixed(4),
    housingTopY,
    cargoBottomY,
    coneTipY: +(housingTopY + TWISTLOCK_CONE_PROTRUSION_M).toFixed(4),
    rawDeckY,
    liftedDeckY,
    minValidBolsterY,
    pedestalHeightM: pedestalH,
    sideSignZ: hz >= 0 ? 1 : -1
  });

  const out = TWISTLOCK_CORNER_IDS.map((cornerId) => {
    const [hx, hz] = holes.corners[cornerId];
    return makeEntry(cornerId, hx, hz, cornerId);
  });

  // ISO 1161 Twin-Lift 2x20ft on 12-lock/16-lock 40ft+ trailers: engage all 4 inner center pockets (±0.1405m)
  if (stsTwinLift && (Number(trailer.twCount) || 0) >= 8) {
    const innerX = +(Math.max(0.076, Number(twinGapM) || 0.076) * 0.5 + 0.1025).toFixed(4);
    const hz = ISO_1161_HALF_WIDTH_M;
    out.push(
      makeEntry('C_FL', innerX, hz, 'FL'),
      makeEntry('C_FR', innerX, -hz, 'FR'),
      makeEntry('C_RL', -innerX, hz, 'RL'),
      makeEntry('C_RR', -innerX, -hz, 'RR')
    );
  }
  return out;
}

/** Legacy-compatible 4-corner tuple list [[x, y, z], ...] backed strictly by SSOT resolveActiveTwistlockPlacements. */
export function resolveActiveTwistlockCornersLocal(trailer, { cargoL = 12.192, isoCode = '', isIsoContainer = true, rigTransform = null } = {}) {
  return resolveActiveTwistlockPlacements({ trailer, rigTransform, cargoL, isoCode, isIsoContainer })
    .map((p) => [p.localX, p.localY, p.localZ]);
}
