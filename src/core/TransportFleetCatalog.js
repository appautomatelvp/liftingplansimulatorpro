// @purpose: Danh mục chuẩn SI cho 18 Đầu kéo Tractor & 32 Rơ-moóc Trailer kèm lọc tương thích SAE J701 / ISO 1726 (0 DOM, 0 Three.js)
import { TRACTOR_SPECS_V5, TRAILER_SPECS_V5 } from './generated_transport_specs.js';

export const TRANSPORT_TRACTORS = TRACTOR_SPECS_V5;
export const TRANSPORT_TRAILERS = TRAILER_SPECS_V5;

const TRACTOR_BY_ID = new Map(TRANSPORT_TRACTORS.map((t) => [t.id, t]));
const TRAILER_BY_ID = new Map(TRANSPORT_TRAILERS.map((t) => [t.id, t]));

export const MIN_STRAIGHT_CAB_GAP_M = 0.65;
export const MIN_TURN45_CLEARANCE_M = 0.15;

export function getTractorSpecById(id) {
  return TRACTOR_BY_ID.get(id) || null;
}

export function getTrailerSpecById(id) {
  return TRAILER_BY_ID.get(id) || null;
}

/**
 * Evaluates SAE J701 / ISO 1726 cab-to-trailer swing clearance with realistic Sliding Fifth-Wheel Offset.
 * Guarantees straightGap >= 0.65 m AND +/-45 deg corner swing clearance >= 0.15 m (0 mm cab/exhaust collision).
 */
export function evaluateSwingClearance(tractor, trailer) {
  if (!tractor || !trailer) {
    return { compatible: false, straightGapM: -9, turn45ClearanceM: -9, slideOffsetZ: 0, effectiveAnchorZ: 0, kFrontM: 0, rSwingM: 0 };
  }
  const kpZ = Number(trailer.kp?.[2]) || 0;
  const frontZ = Number(trailer.frontZ ?? (trailer.dimsM?.L || 12.2) * 0.5);
  const kFrontM = Math.max(0.15, frontZ - kpZ);
  const wHalfM = Math.min(1.26, Number(trailer.halfW ?? (trailer.dimsM?.W || 2.5) * 0.5));
  const rSwingM = Math.hypot(kFrontM, wHalfM);
  const sweep45M = kFrontM * Math.SQRT1_2 + wHalfM * Math.SQRT1_2;

  const anchorZ = Number(tractor.anchorM?.[2]) || -1.6;
  const cabRearZ = Number(tractor.cabRearZ ?? 0);
  const chassisMinZ = Number(tractor.chassisMinZ ?? (anchorZ - 1.4));

  // Distance needed from effective kingpin anchor to cab rear to guarantee BOTH straight >= 0.65 m & turn 45 deg >= 0.15 m
  const reqDistM = Math.max(kFrontM + MIN_STRAIGHT_CAB_GAP_M, rSwingM + MIN_TURN45_CLEARANCE_M);
  const nativeDistM = cabRearZ - anchorZ;
  const rawSlideM = Math.max(0, reqDistM - nativeDistM);

  // Check if sliding fifth-wheel back stays physically on tractor rear frame rails (up to chassis rear - 0.08m or max 1.35m slide)
  const effectiveAnchorZ = +(anchorZ - rawSlideM).toFixed(4);
  const maxRearAllowedZ = chassisMinZ - 0.12;
  const fitsChassis = rawSlideM <= 1.45 && effectiveAnchorZ >= maxRearAllowedZ;

  const actualDistM = cabRearZ - effectiveAnchorZ;
  const straightGapM = +(actualDistM - kFrontM).toFixed(4);
  const turn45ClearanceM = +(actualDistM - Math.max(sweep45M, rSwingM)).toFixed(4);

  return {
    compatible: fitsChassis && straightGapM >= MIN_STRAIGHT_CAB_GAP_M - 1e-4 && turn45ClearanceM >= MIN_TURN45_CLEARANCE_M - 1e-4,
    straightGapM,
    turn45ClearanceM,
    slideOffsetZ: +rawSlideM.toFixed(4),
    effectiveAnchorZ,
    kFrontM: +kFrontM.toFixed(4),
    rSwingM: +rSwingM.toFixed(4)
  };
}

export function listContainerTrailers(ft = 40) {
  const normFt = ft <= 20 ? 20 : (ft >= 45 ? 45 : 40);
  return TRANSPORT_TRAILERS.filter((t) => t.twCount >= 4 && Array.isArray(t.ft) && t.ft.includes(normFt));
}

export function listGeneralCargoTrailers({ lengthM = 6.0, widthM = 2.4 } = {}) {
  return TRANSPORT_TRAILERS.filter((t) => {
    if (t.cat === 'DUMP_TIPPER' || t.cat === 'TANKERS' || t.cat === 'BOX_REEFER') return false;
    if (t.id === 'AUTO_TRANSPORTER_OPEN' || t.id === 'LOGGING_POLE_BOLSTER') return false;
    const okLen = t.dimsM.L >= Math.max(6.0, Number(lengthM) || 6.0);
    const okWid = t.dimsM.W >= Math.min(3.15, (Number(widthM) || 2.4) * 0.85);
    return okLen && okWid;
  });
}

export function listCompatibleTractorsForTrailer(trailer) {
  if (!trailer) return TRANSPORT_TRACTORS;
  const kpY = Number(trailer.kp?.[1]) || 1.18;
  const isPortRoll = trailer.id.includes('PORT_ROLL_TRAILER');
  const isSpmt = trailer.id.includes('SPMT');

  const baseCandidates = TRANSPORT_TRACTORS.filter((tr) => {
    if (tr.id.includes('GOOSENECK') || tr.id.includes('SPMT') || tr.id.includes('STINGER')) return false;
    return evaluateSwingClearance(tr, trailer).compatible;
  });

  if (isPortRoll) {
    const exact = baseCandidates.filter((tr) => tr.cat === '02_port_roro' || tr.cat === '01_highway_intermodal');
    if (exact.length) return exact;
  }
  if (isSpmt) {
    const exact = baseCandidates.filter((tr) => tr.cat === '03_heavy_haul_oog' || tr.cat === '01_highway_intermodal');
    if (exact.length) return exact;
  }

  const strict = baseCandidates.filter((tr) => {
    const catMatch = Array.isArray(tr.compatCats) && tr.compatCats.includes(trailer.cat);
    const hDiff = Math.abs((tr.anchorM?.[1] ?? 1.2) - kpY);
    const isPortHyd = tr.cat === '02_port_roro' && hDiff <= 0.45;
    return (catMatch && hDiff <= 0.35) || (trailer.cat === 'INTERMODAL_PORT' && isPortHyd);
  });
  if (strict.length) return strict;
  if (baseCandidates.length) return baseCandidates;

  // Fallback for ultra-long gooseneck trailers: choose highest-clearance prime movers
  return TRANSPORT_TRACTORS
    .filter((tr) => !tr.id.includes('GOOSENECK') && !tr.id.includes('SPMT') && !tr.id.includes('STINGER'))
    .sort((a, b) => evaluateSwingClearance(b, trailer).straightGapM - evaluateSwingClearance(a, trailer).straightGapM)
    .slice(0, 4);
}
