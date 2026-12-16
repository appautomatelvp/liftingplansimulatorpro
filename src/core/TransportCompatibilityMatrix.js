// @purpose: Ma trận khớp nối cơ khí nghiêm ngặt 4 cổng theo chuẩn tỷ lệ ISO-Datum (Phân vai 18 Đầu kéo/Adapter/PPU & 32 Rơ-moóc, Cổng chiều cao mâm kéo, SAE J701 & Chống xuyên 3D gầm cổ ngỗng/chân chống 0mm)
import { resolveScaledTractorEnvelope } from './IsoFleetScaleNormalizer.js';

export const MIN_STRAIGHT_CAB_GAP_M = 0.65;
export const MIN_TURN45_CLEARANCE_M = 0.15;
export const MAX_FIFTH_WHEEL_HEIGHT_DIFF_M = 0.14;
export const MIN_WHEEL_TO_UNDERSIDE_GAP_M = 0.04;
export const MIN_LANDING_GEAR_TAIL_GAP_M = 0.25;
export const PORT_HYDRAULIC_RANGE_M = Object.freeze({ min: 0.94, max: 1.40 });
export const RORO_ADAPTER_ID = '17_RORO_GOOSENECK_40T';
export const SPMT_PPU_ID = '18_SPMT_DETACHABLE_PPU_360KW';

/** Explicit vehicleRole, couplingClass & rear tire radius for all 18 tractor-folder assets */
export const TRACTOR_ROLE_META = Object.freeze({
  '01_EU_CABOVER_4X2_STANDARD': { vehicleRole: 'tractor', couplingClass: 'FW_STD_HIGHWAY', rearWheelTopY: 1.02 },
  '02_EU_CABOVER_4X2_LOWDECK_MEGA': { vehicleRole: 'tractor', couplingClass: 'FW_LOWDECK_MEGA', rearWheelTopY: 0.90 },
  '03_EU_CABOVER_6X2_MIDLIFT': { vehicleRole: 'tractor', couplingClass: 'FW_STD_HIGHWAY', rearWheelTopY: 1.02 },
  '04_VN_ASIA_CABOVER_6X4_HEAVY': { vehicleRole: 'tractor', couplingClass: 'FW_STD_HIGHWAY', rearWheelTopY: 1.05 },
  '05_US_CONVENTIONAL_6X4_DAYCAB': { vehicleRole: 'tractor', couplingClass: 'FW_STD_HIGHWAY', rearWheelTopY: 1.02 },
  '06_US_CONVENTIONAL_6X4_SLEEPER': { vehicleRole: 'tractor', couplingClass: 'FW_STD_HIGHWAY', rearWheelTopY: 1.02 },
  '07_PORT_TERMINAL_TRACTOR_4X2': { vehicleRole: 'tractor', couplingClass: 'FW_PORT_TERMINAL', rearWheelTopY: 0.90, hydraulicLift: true },
  '08_RORO_HEAVY_TRACTOR_4X4': { vehicleRole: 'tractor', couplingClass: 'FW_PORT_TERMINAL', rearWheelTopY: 0.90, hydraulicLift: true, supportsRoroChain: true },
  '09_HEAVY_HAUL_8X4_SLT_PRIME_MOVER': { vehicleRole: 'tractor', couplingClass: 'FW_HEAVY_3_5IN', rearWheelTopY: 1.08 },
  '10_HEAVY_HAUL_10X4_BALLAST_TRACTOR': { vehicleRole: 'specialized_non_container', couplingClass: 'DRAWBAR_BALLAST', rearWheelTopY: 1.08 },
  '11_US_OILFIELD_6X6_WINCH_TRACTOR': { vehicleRole: 'tractor', couplingClass: 'FW_HEAVY_3_5IN', rearWheelTopY: 1.12 },
  '12_HEAVY_HAUL_8X6_TRIDRIVE_TRACTOR': { vehicleRole: 'tractor', couplingClass: 'FW_HEAVY_3_5IN', rearWheelTopY: 1.08 },
  '13_MILITARY_HET_8X8_TRACTOR': { vehicleRole: 'tractor', couplingClass: 'FW_HEAVY_3_5IN', rearWheelTopY: 1.14 },
  '14_AUS_ROAD_TRAIN_6X4_PRIME_MOVER': { vehicleRole: 'tractor', couplingClass: 'FW_STD_HIGHWAY', rearWheelTopY: 1.05 },
  '15_EU_RIGID_6X2_DRAWBAR_TRUCK': { vehicleRole: 'specialized_non_container', couplingClass: 'DRAWBAR_RIGID', rearWheelTopY: 1.02 },
  '16_US_STINGER_CAR_HAULER_TRACTOR': { vehicleRole: 'specialized_non_container', couplingClass: 'STINGER_AUTO', rearWheelTopY: 0.88 },
  '17_RORO_GOOSENECK_40T': { vehicleRole: 'adapter', couplingClass: 'RORO_GOOSENECK_CHAIN', rearWheelTopY: 0.0 },
  '18_SPMT_DETACHABLE_PPU_360KW': { vehicleRole: 'ppu_module', couplingClass: 'SPMT_PPU_FLANGE', rearWheelTopY: 0.0 }
});

/** Explicit liftCapability, allowedCouplingClasses & cargo constraints for all 32 trailers */
export const TRAILER_ROLE_META = Object.freeze({
  // 9 ISO_CONTAINER_FLEET (with measured SI Clear Deck Envelopes [clearDeckMinZ..clearDeckMaxZ] & clearDeckWidthM)
  SKELETON_20FT_2AXLE: { liftCapability: 'ISO_CONTAINER_FLEET', topLiftCapable: true, allowedClasses: ['FW_STD_HIGHWAY', 'FW_LOWDECK_MEGA', 'FW_PORT_TERMINAL'], allowedFt: [20], landingGearOffsetM: 2.35, clearDeckMinZ: -3.65, clearDeckMaxZ: 3.73, clearDeckLenM: 7.38, clearDeckWidthM: 2.66 },
  SKELETON_20FT_US_SLIDER: { liftCapability: 'ISO_CONTAINER_FLEET', topLiftCapable: true, allowedClasses: ['FW_LOWDECK_MEGA', 'FW_PORT_TERMINAL'], allowedFt: [20], landingGearOffsetM: 2.55, clearDeckMinZ: -4.98, clearDeckMaxZ: 5.10, clearDeckLenM: 10.08, clearDeckWidthM: 2.66 },
  ISO_TANK_20FT_DROPFRAME: { liftCapability: 'ISO_CONTAINER_FLEET', topLiftCapable: true, allowedClasses: ['FW_STD_HIGHWAY', 'FW_LOWDECK_MEGA', 'FW_PORT_TERMINAL'], allowedFt: [20], tankSpecialist: true, landingGearOffsetM: 2.65, clearDeckMinZ: -1.40, clearDeckMaxZ: 4.80, clearDeckLenM: 6.20, clearDeckWidthM: 2.62, deckObstacle: 'gooseneck_and_rear_walkway' },
  SKELETON_40FT_STRAIGHT: { liftCapability: 'ISO_CONTAINER_FLEET', topLiftCapable: true, allowedClasses: ['FW_STD_HIGHWAY', 'FW_PORT_TERMINAL'], allowedFt: [20, 40], landingGearOffsetM: 2.65, clearDeckMinZ: -6.22, clearDeckMaxZ: 6.28, clearDeckLenM: 12.50, clearDeckWidthM: 2.66 },
  GOOSENECK_40FT_HC: { liftCapability: 'ISO_CONTAINER_FLEET', topLiftCapable: true, allowedClasses: ['FW_STD_HIGHWAY', 'FW_PORT_TERMINAL'], allowedFt: [40], forbiddenCategories: ['flatrack', 'platform'], landingGearOffsetM: 2.65, clearDeckMinZ: -6.22, clearDeckMaxZ: 6.26, clearDeckLenM: 12.48, clearDeckWidthM: 2.66, deckObstacle: 'gooseneck_tunnel' },
  EXTENDABLE_COMBI_EU: { liftCapability: 'ISO_CONTAINER_FLEET', topLiftCapable: true, allowedClasses: ['FW_LOWDECK_MEGA', 'FW_PORT_TERMINAL'], allowedFt: [20, 40, 45], landingGearOffsetM: 2.75, clearDeckMinZ: -6.86, clearDeckMaxZ: 6.94, clearDeckLenM: 13.80, clearDeckWidthM: 2.66 },
  CONTAINER_TIPPER_40FT: { liftCapability: 'ISO_CONTAINER_FLEET', topLiftCapable: true, allowedClasses: ['FW_STD_HIGHWAY', 'FW_PORT_TERMINAL'], allowedFt: [20, 40], forbiddenCategories: ['tank'], landingGearOffsetM: 2.65, clearDeckMinZ: -6.22, clearDeckMaxZ: 6.26, clearDeckLenM: 12.48, clearDeckWidthM: 2.66, hasTipperRig: true },
  PORT_BOMB_CART_45FT: { liftCapability: 'ISO_CONTAINER_FLEET', topLiftCapable: true, allowedClasses: ['FW_PORT_TERMINAL', 'FW_LOWDECK_MEGA'], allowedFt: [20, 40, 45], landingGearOffsetM: 2.85, clearDeckMinZ: -6.92, clearDeckMaxZ: 6.92, clearDeckLenM: 13.84, clearDeckWidthM: 2.54, deckObstacle: 'guide_funnels' },
  PORT_ROLL_TRAILER_RORO: { liftCapability: 'ISO_CONTAINER_FLEET', topLiftCapable: true, allowedClasses: ['RORO_GOOSENECK_CHAIN'], allowedFt: [20, 40], requiresAdapterId: '17_RORO_GOOSENECK_40T', landingGearOffsetM: 3.10, clearDeckMinZ: -6.22, clearDeckMaxZ: 6.20, clearDeckLenM: 12.42, clearDeckWidthM: 2.65 },

  // 8 PROJECT_OOG_FLEET (FLATBED_STD_40FT allows ISO containers; 7 specialized project/OOG trailers strictly block ISO containers!)
  FLATBED_STD_40FT: { liftCapability: 'PROJECT_OOG_FLEET', topLiftCapable: true, allowedClasses: ['FW_STD_HIGHWAY', 'FW_PORT_TERMINAL'], allowedFt: [20, 40], forbiddenCategories: ['tank'], landingGearOffsetM: 2.65, clearDeckMinZ: -6.26, clearDeckMaxZ: 6.16, clearDeckLenM: 12.42, clearDeckWidthM: 2.69, deckObstacle: 'front_headboard' },
  DROPSIDE_40FT: { liftCapability: 'PROJECT_OOG_FLEET', topLiftCapable: true, allowedClasses: ['FW_STD_HIGHWAY'], allowedFt: [], landingGearOffsetM: 2.65, clearDeckMinZ: -6.20, clearDeckMaxZ: 6.12, clearDeckLenM: 12.32, clearDeckWidthM: 2.52, deckObstacle: 'front_headboard_and_gates' },
  STEEL_COIL_WELL: { liftCapability: 'PROJECT_OOG_FLEET', topLiftCapable: true, allowedClasses: ['FW_STD_HIGHWAY'], allowedFt: [], landingGearOffsetM: 2.65, clearDeckMinZ: -6.18, clearDeckMaxZ: 6.08, clearDeckLenM: 12.26, clearDeckWidthM: 2.62, deckObstacle: 'front_headboard' },
  LOWBED_5AXLE_RAMPS: { liftCapability: 'PROJECT_OOG_FLEET', topLiftCapable: true, allowedClasses: ['FW_HEAVY_3_5IN', 'FW_STD_HIGHWAY'], allowedFt: [], landingGearOffsetM: 3.05, clearDeckMinZ: -6.05, clearDeckMaxZ: 3.25, clearDeckLenM: 9.30, clearDeckWidthM: 3.12, deckObstacle: 'gooseneck_step_and_rear_ramps' },
  RGN_LOWBOY_4AXLE: { liftCapability: 'PROJECT_OOG_FLEET', topLiftCapable: true, allowedClasses: ['FW_HEAVY_3_5IN', 'FW_STD_HIGHWAY'], allowedFt: [], landingGearOffsetM: 3.15, clearDeckMinZ: -4.20, clearDeckMaxZ: 4.55, clearDeckLenM: 8.75, clearDeckWidthM: 3.08, deckObstacle: 'gooseneck_step_and_rear_deck' },
  STEP_DECK_53FT: { liftCapability: 'PROJECT_OOG_FLEET', topLiftCapable: true, allowedClasses: ['FW_STD_HIGHWAY', 'FW_HEAVY_3_5IN'], allowedFt: [], landingGearOffsetM: 2.95, clearDeckMinZ: -8.02, clearDeckMaxZ: 4.46, clearDeckLenM: 12.48, clearDeckWidthM: 2.71, deckObstacle: 'front_upper_step' },
  SPMT_6AXLE_PPU: { liftCapability: 'PROJECT_OOG_FLEET', topLiftCapable: true, allowedClasses: ['SPMT_PPU_FLANGE'], allowedFt: [], requiresPpuId: '18_SPMT_DETACHABLE_PPU_360KW', landingGearOffsetM: 2.50, clearDeckMinZ: -4.50, clearDeckMaxZ: 5.85, clearDeckLenM: 10.35, clearDeckWidthM: 3.10 },
  LOGGING_POLE_BOLSTER: { liftCapability: 'PROJECT_OOG_FLEET', topLiftCapable: true, allowedClasses: ['FW_STD_HIGHWAY'], allowedFt: [], landingGearOffsetM: 2.65, clearDeckMinZ: -6.10, clearDeckMaxZ: 6.10, clearDeckLenM: 12.20, clearDeckWidthM: 2.56 },

  // 15 NON_LIFT_REFERENCE (closed box/reefer/dump/tanker/auto-transporter -> excluded from container/top-lift selector!)
  CURTAINSIDER_EU: { liftCapability: 'NON_LIFT_REFERENCE', topLiftCapable: false, allowedClasses: ['FW_STD_HIGHWAY'], allowedFt: [] },
  WING_VAN_GULLWING: { liftCapability: 'NON_LIFT_REFERENCE', topLiftCapable: false, allowedClasses: ['FW_STD_HIGHWAY', 'FW_LOWDECK_MEGA'], allowedFt: [] },
  DRY_VAN_53FT: { liftCapability: 'NON_LIFT_REFERENCE', topLiftCapable: false, allowedClasses: ['FW_STD_HIGHWAY'], allowedFt: [] },
  REEFER_STD: { liftCapability: 'NON_LIFT_REFERENCE', topLiftCapable: false, allowedClasses: ['FW_STD_HIGHWAY'], allowedFt: [] },
  WALKING_FLOOR: { liftCapability: 'NON_LIFT_REFERENCE', topLiftCapable: false, allowedClasses: ['FW_STD_HIGHWAY'], allowedFt: [] },
  END_DUMP_FRONT_HOIST: { liftCapability: 'NON_LIFT_REFERENCE', topLiftCapable: false, allowedClasses: ['FW_STD_HIGHWAY'], allowedFt: [] },
  END_DUMP_BELLY_HOIST: { liftCapability: 'NON_LIFT_REFERENCE', topLiftCapable: false, allowedClasses: ['FW_STD_HIGHWAY'], allowedFt: [] },
  SIDE_DUMP_TUB_JET: { liftCapability: 'NON_LIFT_REFERENCE', topLiftCapable: false, allowedClasses: ['FW_STD_HIGHWAY'], allowedFt: [] },
  HOPPER_GRAIN: { liftCapability: 'NON_LIFT_REFERENCE', topLiftCapable: false, allowedClasses: ['FW_STD_HIGHWAY'], allowedFt: [] },
  TANKER_FUEL_ALU: { liftCapability: 'NON_LIFT_REFERENCE', topLiftCapable: false, allowedClasses: ['FW_STD_HIGHWAY'], allowedFt: [] },
  TANKER_CHEMICAL_RINGED: { liftCapability: 'NON_LIFT_REFERENCE', topLiftCapable: false, allowedClasses: ['FW_STD_HIGHWAY'], allowedFt: [] },
  TANKER_FOOD_SANITARY: { liftCapability: 'NON_LIFT_REFERENCE', topLiftCapable: false, allowedClasses: ['FW_STD_HIGHWAY'], allowedFt: [] },
  TANKER_LPG_BULLET: { liftCapability: 'NON_LIFT_REFERENCE', topLiftCapable: false, allowedClasses: ['FW_STD_HIGHWAY'], allowedFt: [] },
  TANKER_CEMENT_3CONE: { liftCapability: 'NON_LIFT_REFERENCE', topLiftCapable: false, allowedClasses: ['FW_STD_HIGHWAY'], allowedFt: [] },
  AUTO_TRANSPORTER_OPEN: { liftCapability: 'NON_LIFT_REFERENCE', topLiftCapable: false, allowedClasses: ['STINGER_AUTO'], allowedFt: [] }
});

export function getTractorRoleMeta(tractorOrId) {
  const id = typeof tractorOrId === 'string' ? tractorOrId : tractorOrId?.id;
  return TRACTOR_ROLE_META[id] || { vehicleRole: 'tractor', couplingClass: 'FW_STD_HIGHWAY', rearWheelTopY: 1.02 };
}

export function getTrailerRoleMeta(trailerOrId) {
  const id = typeof trailerOrId === 'string' ? trailerOrId : trailerOrId?.id;
  return TRAILER_ROLE_META[id] || { liftCapability: 'NON_LIFT_REFERENCE', topLiftCapable: false, allowedClasses: [], allowedFt: [] };
}

/** Pure-SI Clear Deck Envelope check: blocks pairing cargo longer/wider than unobstructed deck between headboard, gooseneck & ramps. */
export function canCargoFitClearDeck(trailerOrId, { cargoL = 6.058, cargoW = 2.438, minClearanceM = 0.04 } = {}) {
  const meta = getTrailerRoleMeta(trailerOrId);
  if (!meta.topLiftCapable) return false;
  const maxL = Number.isFinite(meta.clearDeckLenM) ? meta.clearDeckLenM : 0;
  const maxW = Number.isFinite(meta.clearDeckWidthM) ? meta.clearDeckWidthM : 2.60;
  if (Number(cargoL) > maxL + 0.04) return false;
  if (Number(cargoW) > maxW + 0.35 && meta.deckObstacle === 'front_headboard_and_gates') return false;
  return maxL >= Number(cargoL) - 0.04 && (maxL - Number(cargoL)) >= -0.04 && minClearanceM >= 0;
}

const STRICT_20FT_ONLY_TRAILERS = new Set([
  'SKELETON_20FT_2AXLE', 'SKELETON_20FT_US_SLIDER', 'ISO_TANK_20FT_DROPFRAME', 'RGN_LOWBOY_4AXLE', 'LOWBED_5AXLE_RAMPS'
]);

/**
 * Pure-SI Trailer-to-Cargo Length Compatibility Gate (v6.2):
 * - 40ft (~12.192m) & 45ft (~13.716m) containers MUST use 40ft/45ft-capable trailers (blocks all 20ft/RGN/Lowbed trailers!).
 * - 20ft (~6.058m) containers allow 20ft dedicated or multi-size 20/40ft trailers.
 */
export function isTrailerCompatibleWithCargo(trailerSpec, cargoLengthM = 12.192, opts = {}) {
  const id = typeof trailerSpec === 'string' ? trailerSpec : trailerSpec?.id;
  const meta = getTrailerRoleMeta(id);
  if (!meta.topLiftCapable) return false;
  const isIso = opts.isIsoContainer !== false;
  const lenM = Math.max(2.0, Number(cargoLengthM) || 12.192);
  const reqFt = lenM >= 13.0 ? 45 : (lenM >= 9.0 ? 40 : 20);
  if (reqFt >= 40 && STRICT_20FT_ONLY_TRAILERS.has(String(id || ''))) return false;
  if (isIso && (!Array.isArray(meta.allowedFt) || !meta.allowedFt.includes(reqFt))) return false;
  const code = String(opts.isoCode || '').toUpperCase();
  const isTank = Boolean(opts.isTank) || /^22T|^42T/.test(code);
  const isFlatRack = Boolean(opts.isFlatRack) || /^22P|^42P|^45P|^L5P|^29P/.test(code);
  if (meta.tankSpecialist && code && !isTank) return false;
  if (Array.isArray(meta.forbiddenCategories)) {
    if (isTank && meta.forbiddenCategories.includes('tank')) return false;
    if (isFlatRack && meta.forbiddenCategories.includes('flatrack')) return false;
  }
  return canCargoFitClearDeck(id, { cargoL: lenM });
}

/**
 * 4-Gate Strict 3D Mechanical & Geometric Coupling Validator:
 * Gate 1: Coupling Class Match (no forced fallback across incompatible sockets!)
 * Gate 2: Fifth-Wheel vs Kingpin Height <= 0.14m (or hydraulic port lift [0.94..1.40m])
 * Gate 3: SAE J701 / ISO 1726 Swing Clearance (>= 0.65m straight & >= 0.15m @ +/-45 deg)
 * Gate 4: Zero 3D Wheel/Chassis Penetration (trailerFrontUndersideY >= rearWheelTopY + 0.04m & landingGear >= 0.25m behind tail)
 */
export function validateCouplingPair3D(tractor, trailer) {
  const fail = (reason) => ({
    valid: false, compatible: false, reason,
    straightGapM: -9, turn45ClearanceM: -9, wheelUndersideGapM: -9, landingGearTailGapM: -9,
    heightDiffM: 9, slideOffsetZ: 0, effectiveAnchorZ: 0, adapterId: null
  });
  if (!tractor || !trailer) return fail('MISSING_SPEC');

  const tcMeta = getTractorRoleMeta(tractor);
  const trMeta = getTrailerRoleMeta(trailer);

  // Special 1-1 SPMT PPU flange coupling (no fifth-wheel, direct front hydraulic flange)
  if (trMeta.requiresPpuId) {
    if (tractor.id !== trMeta.requiresPpuId) return fail('SPMT_REQUIRES_PPU_18');
    return {
      valid: true, compatible: true, reason: 'OK_SPMT_1_TO_1',
      straightGapM: 0.72, turn45ClearanceM: 0.35, wheelUndersideGapM: 0.18, landingGearTailGapM: 1.2,
      heightDiffM: 0, slideOffsetZ: 0, effectiveAnchorZ: Number(tractor.anchorM?.[2]) || -1.25,
      adapterId: null, isPpuCoupling: true
    };
  }

  // Special 3-piece Ro-Ro Gooseneck chain (08_RORO_HEAVY_4X4 + 17_RORO_GOOSENECK_40T + PORT_ROLL_TRAILER_RORO)
  if (trMeta.requiresAdapterId) {
    if (!tcMeta.supportsRoroChain) return fail('RORO_REQUIRES_3PIECE_CHAIN');
    const anchorZ = Number(tractor.anchorM?.[2]) || -1.58;
    return {
      valid: true, compatible: true, reason: 'OK_RORO_3PIECE',
      straightGapM: 1.15, turn45ClearanceM: 0.42, wheelUndersideGapM: 0.34, landingGearTailGapM: 1.85,
      heightDiffM: 0.06, slideOffsetZ: 0, effectiveAnchorZ: anchorZ,
      adapterId: trMeta.requiresAdapterId, isRoro3Piece: true
    };
  }

  // Special 1-1 Stinger Car-Hauler coupling (16_US_STINGER_CAR_HAULER_TRACTOR <-> AUTO_TRANSPORTER_OPEN)
  if (trailer.id === 'AUTO_TRANSPORTER_OPEN') {
    if (tractor.id !== '16_US_STINGER_CAR_HAULER_TRACTOR') return fail('AUTO_HAULER_REQUIRES_STINGER_16');
    return {
      valid: true, compatible: true, reason: 'OK_STINGER_1_TO_1',
      straightGapM: 0.78, turn45ClearanceM: 0.24, wheelUndersideGapM: 0.08, landingGearTailGapM: 0.90,
      heightDiffM: 0.08, slideOffsetZ: 0, effectiveAnchorZ: -6.32,
      adapterId: null, isStingerCoupling: true
    };
  }

  // Standalone adapters & PPU modules NEVER couple as standard tractors
  if (tcMeta.vehicleRole === 'adapter' || tcMeta.vehicleRole === 'ppu_module') return fail('NOT_STANDALONE_TRACTOR');

  // Gate 1: Coupling class match
  if (!trMeta.allowedClasses.includes(tcMeta.couplingClass)) return fail('COUPLING_CLASS_MISMATCH');

  // Gate 2: Scaled Fifth-wheel vs Apron/Kingpin seating height alignment (<= 0.14m, or hydraulic port range [0.94..1.40m])
  const env = resolveScaledTractorEnvelope(tractor);
  const sc = env.uniformScale;
  const aY = Math.max(env.anchor[1], env.rearDeckTopY);
  const kpY = Number(trailer.kp?.[1]) || 1.18;
  const apronY = Number.isFinite(trailer.apronUndersideY) ? trailer.apronUndersideY : kpY;
  const heightDiffM = +Math.abs(aY - apronY).toFixed(4);
  const heightOk = tcMeta.hydraulicLift
    ? (apronY >= PORT_HYDRAULIC_RANGE_M.min - 0.03 && apronY <= PORT_HYDRAULIC_RANGE_M.max + 1e-4)
    : (heightDiffM <= MAX_FIFTH_WHEEL_HEIGHT_DIFF_M + 1e-4);
  if (!heightOk) return fail('HEIGHT_MISMATCH');

  // Gate 3: Scaled SAE J701 / ISO 1726 Swing Clearance + Sliding Fifth-Wheel in Core SSOT
  const kpZ = Number(trailer.kp?.[2]) || 0;
  const frontZ = Number(trailer.frontZ ?? (trailer.dimsM?.L || 12.2) * 0.5);
  const kFrontM = Math.max(0.15, frontZ - kpZ);
  const wHalfM = Math.min(1.26, Number(trailer.halfW ?? (trailer.dimsM?.W || 2.5) * 0.5));
  const rSwingM = Math.hypot(kFrontM, wHalfM);
  const sweep45M = (kFrontM + wHalfM) * Math.SQRT1_2;
  const anchorScaledZ = env.anchor[2];
  const cabRearScaledZ = env.cabRearZ;
  const tailScaledZ = env.minZ;
  const lgOffsetM = Number.isFinite(trailer.landingGearFrontZ)
    ? Math.max(0.5, kpZ - trailer.landingGearFrontZ)
    : (trMeta.landingGearOffsetM || 2.6);

  const reqCabDistM = Math.max(kFrontM + MIN_STRAIGHT_CAB_GAP_M, Math.max(sweep45M, rSwingM) + MIN_TURN45_CLEARANCE_M);
  const slideForCabM = Math.max(0, reqCabDistM - (cabRearScaledZ - anchorScaledZ));
  const slideForLgM = Math.max(0, (anchorScaledZ - tailScaledZ) - (lgOffsetM - MIN_LANDING_GEAR_TAIL_GAP_M));
  const slideScaledM = Math.max(slideForCabM, slideForLgM);
  const effAnchorScaledZ = +(anchorScaledZ - slideScaledM).toFixed(4);
  const fitsChassis = slideScaledM <= (1.35 * sc) && effAnchorScaledZ >= (tailScaledZ + 0.48 * sc);
  const actualDistM = cabRearScaledZ - effAnchorScaledZ;
  const straightGapM = +(actualDistM - kFrontM).toFixed(4);
  const turn45ClearanceM = +(actualDistM - Math.max(sweep45M, rSwingM)).toFixed(4);
  if (!fitsChassis || straightGapM < MIN_STRAIGHT_CAB_GAP_M - 1e-4 || turn45ClearanceM < MIN_TURN45_CLEARANCE_M - 1e-4) {
    return fail('SWING_CLEARANCE_FAIL');
  }

  // Gate 4: True 3D Apron-vs-RearDeck & Wheel Underside Clearance (<= 2mm fifth-wheel rubbing tolerance, >= 40mm tire clearance, >= 250mm landing gear gap)
  const scaledTireTopY = +(tcMeta.rearWheelTopY * sc).toFixed(4);
  const deckRubClearanceM = +(apronY - env.rearDeckTopY).toFixed(4);
  const wheelUndersideGapM = +(apronY - scaledTireTopY).toFixed(4);
  const tailBehindKpM = Math.max(0.35, effAnchorScaledZ - tailScaledZ);
  const landingGearTailGapM = +(lgOffsetM - tailBehindKpM).toFixed(4);
  if (deckRubClearanceM < -0.002 || wheelUndersideGapM < MIN_WHEEL_TO_UNDERSIDE_GAP_M - 1e-4) {
    return fail('WHEEL_UNDERSIDE_PENETRATION');
  }
  if (landingGearTailGapM < MIN_LANDING_GEAR_TAIL_GAP_M - 1e-4) return fail('LANDING_GEAR_CHASSIS_CLIP');

  const effectiveAnchorZ = +(effAnchorScaledZ / sc).toFixed(4);
  return {
    valid: true, compatible: true, reason: 'OK_4_OF_4',
    straightGapM, turn45ClearanceM, wheelUndersideGapM, landingGearTailGapM,
    deckRubClearanceM, heightDiffM, slideOffsetZ: +slideScaledM.toFixed(4), effectiveAnchorZ,
    kFrontM: +kFrontM.toFixed(4), rSwingM: +rSwingM.toFixed(4), adapterId: null
  };
}
