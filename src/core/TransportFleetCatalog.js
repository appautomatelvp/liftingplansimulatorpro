// @purpose: Danh mục chuẩn SI cho 18 Đầu kéo (đã phân vai) & 32 Rơ-moóc sử dụng Ma trận Khớp nối Nghiêm ngặt 4 cổng (0 fallback ép ghép, 0 DOM/Three.js)
import { TRACTOR_SPECS_V5, TRAILER_SPECS_V5 } from './generated_transport_specs.js';
import {
  MIN_STRAIGHT_CAB_GAP_M,
  MIN_TURN45_CLEARANCE_M,
  getTractorRoleMeta,
  getTrailerRoleMeta,
  canCargoFitClearDeck,
  validateCouplingPair3D
} from './TransportCompatibilityMatrix.js';

export { MIN_STRAIGHT_CAB_GAP_M, MIN_TURN45_CLEARANCE_M, getTractorRoleMeta, getTrailerRoleMeta, canCargoFitClearDeck, validateCouplingPair3D };

export const TRANSPORT_TRACTORS = Object.freeze(
  TRACTOR_SPECS_V5.map((t) => Object.freeze({ ...t, ...getTractorRoleMeta(t) }))
);
export const TRANSPORT_TRAILERS = Object.freeze(
  TRAILER_SPECS_V5.map((t) => Object.freeze({ ...t, ...getTrailerRoleMeta(t) }))
);

const TRACTOR_BY_ID = new Map(TRANSPORT_TRACTORS.map((t) => [t.id, t]));
const TRAILER_BY_ID = new Map(TRANSPORT_TRAILERS.map((t) => [t.id, t]));

export function getTractorSpecById(id) { return TRACTOR_BY_ID.get(id) || null; }
export function getTrailerSpecById(id) { return TRAILER_BY_ID.get(id) || null; }

/** Standalone prime movers only (strictly excludes 17_RORO_GOOSENECK_40T adapter & 18_SPMT_PPU module!) */
export function listStandaloneTractors() {
  return TRANSPORT_TRACTORS.filter((t) => t.vehicleRole === 'tractor');
}

/** Backward-compatible alias delegating strictly to 4-gate validateCouplingPair3D */
export function evaluateSwingClearance(tractor, trailer) {
  return validateCouplingPair3D(tractor, trailer);
}

/** Lists ONLY top-lift-capable container trailers that actually carry the requested ISO size & category (0 NON_LIFT_REFERENCE!) */
export function listContainerTrailers(ft = 40, { isoCode = '', isTank = false, isFlatRack = false } = {}) {
  const normFt = ft <= 20 ? 20 : (ft >= 45 ? 45 : 40);
  const cargoL = normFt === 45 ? 13.716 : (normFt === 40 ? 12.192 : 6.058);
  const code = String(isoCode || '').toUpperCase();
  const tankMode = isTank || /^22T|^42T/i.test(code);
  const hc40 = /^4[25E]/.test(code);

  return TRANSPORT_TRAILERS.filter((t) => {
    if (!t.topLiftCapable) return false;
    if (t.liftCapability !== 'ISO_CONTAINER_FLEET' && t.id !== 'FLATBED_STD_40FT') return false;
    if (!Array.isArray(t.allowedFt) || !t.allowedFt.includes(normFt)) return false;
    if (!canCargoFitClearDeck(t, { cargoL, cargoW: 2.438 })) return false;
    if (t.id === 'GOOSENECK_40FT_HC' && (isFlatRack || (!hc40 && normFt !== 40))) return false;
    if (tankMode && (t.id === 'CONTAINER_TIPPER_40FT' || t.id === 'FLATBED_STD_40FT')) return false;
    if (listCompatibleTractorsForTrailer(t).length === 0) return false;
    return true;
  });
}

/** Lists ONLY top-lift-capable Project/OOG trailers whose real Clear Deck Envelope fits cargoL × cargoW (0mm headboard/gooseneck/ramp clip!). */
export function listGeneralCargoTrailers({ lengthM = 6.0, widthM = 2.4 } = {}) {
  const cL = Math.max(2.0, Number(lengthM) || 6.0);
  const cW = Math.max(1.0, Number(widthM) || 2.4);
  return TRANSPORT_TRAILERS.filter((t) => {
    if (!t.topLiftCapable || t.liftCapability === 'NON_LIFT_REFERENCE') return false;
    if (t.liftCapability !== 'PROJECT_OOG_FLEET' && t.id !== 'PORT_ROLL_TRAILER_RORO') return false;
    if (!canCargoFitClearDeck(t, { cargoL: cL, cargoW: cW })) return false;
    const okWid = t.dimsM.W >= Math.min(3.15, cW * 0.80);
    return okWid && listCompatibleTractorsForTrailer(t).length > 0;
  });
}

/** Lists ONLY tractors (or locked 1-1 PPU for SPMT) that pass ALL 4/4 gates of validateCouplingPair3D (ZERO forced fallback!) */
export function listCompatibleTractorsForTrailer(trailer) {
  if (!trailer) return [];
  const trMeta = getTrailerRoleMeta(trailer);
  if (trMeta.requiresPpuId) {
    const ppu = getTractorSpecById(trMeta.requiresPpuId);
    return ppu ? [ppu] : [];
  }
  return TRANSPORT_TRACTORS.filter((tc) => validateCouplingPair3D(tc, trailer).valid);
}
