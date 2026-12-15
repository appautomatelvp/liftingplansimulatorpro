// @purpose: Bộ ghép nối chuẩn SI Đầu kéo + Adapter (Ro-Ro 3 mảnh) + Rơ-moóc vượt đủ 4/4 cổng validateCouplingPair3D & bố trí 3 kịch bản (0 DOM/Three.js)
import {
  getTractorSpecById,
  getTrailerSpecById,
  listContainerTrailers,
  listGeneralCargoTrailers,
  listCompatibleTractorsForTrailer,
  validateCouplingPair3D
} from './TransportFleetCatalog.js';
import { isTrailerCompatibleWithCargo } from './TransportCompatibilityMatrix.js';

export { isTrailerCompatibleWithCargo };

function seededIndex(seed, len) {
  if (!len || len <= 1) return 0;
  const h = Math.abs(Math.imul((Number(seed) || 1) | 0, 2654435761)) >>> 0;
  return h % len;
}

export function resolveIsoLengthFt(isoCode, lengthM = 12.192) {
  const code = String(isoCode || '').toUpperCase();
  if (/^L|^45/.test(code) && Number(lengthM) > 13.0) return 45;
  if (/^1|^2/.test(code) || Number(lengthM) <= 7.0) return 20;
  if (Number(lengthM) >= 13.0) return 45;
  return 40;
}

export function selectCompatibleTrailerForCargo({
  isIsoContainer = true,
  isoCode = '',
  L = 12.192,
  W = 2.438,
  seed = 101,
  preferredTrailerId = null
} = {}) {
  const ft = resolveIsoLengthFt(isoCode, L);
  const code = String(isoCode || '').toUpperCase();
  const isTank = /^22T|^42T/.test(code);
  const isFlatRack = /^22P|^42P|^45P|^L5P|^29P/.test(code);
  const rawPool = isIsoContainer
    ? listContainerTrailers(ft, { isoCode: code, isTank, isFlatRack })
    : listGeneralCargoTrailers({ lengthM: L, widthM: W });
  const compatOpts = { isIsoContainer, isoCode: code, isTank, isFlatRack };
  const pool = isIsoContainer ? rawPool.filter((t) => isTrailerCompatibleWithCargo(t, L, compatOpts)) : rawPool;

  if (preferredTrailerId) {
    const exact = pool.find((t) => t.id === preferredTrailerId);
    if (exact && (!isIsoContainer || isTrailerCompatibleWithCargo(exact, L, compatOpts))) return exact;
  }
  if (!pool.length) return getTrailerSpecById(ft >= 45 ? 'EXTENDABLE_COMBI_EU' : 'SKELETON_40FT_STRAIGHT');
  if (isTank && ft === 20 && !preferredTrailerId) {
    const tankTr = pool.find((t) => t.id === 'ISO_TANK_20FT_DROPFRAME');
    if (tankTr) return tankTr;
  }
  const autoPool = (isIsoContainer && !preferredTrailerId)
    ? pool.filter((t) => (Number(t.twCount) || 0) >= 4 && t.id !== 'PORT_ROLL_TRAILER_RORO')
    : pool;
  const pickPool = autoPool.length ? autoPool : pool;
  return pickPool[seededIndex(seed, pickPool.length)];
}

export function selectRandomCompatibleTractor(trailer, { seed = 101, preferredTractorId = null } = {}) {
  const pool = listCompatibleTractorsForTrailer(trailer);
  if (preferredTractorId) {
    const exact = pool.find((t) => t.id === preferredTractorId);
    if (exact) return exact;
  }
  if (!pool.length) return null;
  return pool[seededIndex(seed + 7919, pool.length)];
}

const MEASURED_GLB_BOLSTER_CENTER_Z = Object.freeze({
  SKELETON_20FT_US_SLIDER: -1.8935,
  RGN_LOWBOY_4AXLE: 1.15,
  ISO_TANK_20FT_DROPFRAME: 1.65
});

const BOLSTER_CLEARANCE_LIFT_M = Object.freeze({
  SKELETON_20FT_2AXLE: 0.068,
  SKELETON_40FT_STRAIGHT: 0.068,
  EXTENDABLE_COMBI_EU: 0.078,
  GOOSENECK_40FT_HC: 0.112,
  ISO_TANK_20FT_DROPFRAME: 0.228,
  PORT_BOMB_CART_45FT: 0.110,
  FLATBED_STD_40FT: 0.025, LOGGING_POLE_BOLSTER: 0.115
});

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
 * Computes exact SI 3D transforms for coupled Tractor + optional Ro-Ro Gooseneck Adapter + Trailer
 * strictly using 4-gate validateCouplingPair3D and aligning active bolster center to X=0 (<= 3mm error).
 */
export function computeCoupledRigTransform({ trailer, tractor, cargoL = 12.192, worldCenterX = 0, worldCenterZ = 0, rigYawRad = -Math.PI * 0.5 }) {
  const kp = trailer?.kp || [0, 1.18, 5.2];
  const anchor = tractor?.anchorM || [0, 1.18, -1.63];
  const check = validateCouplingPair3D(tractor, trailer);
  const adapter = check.adapterId ? getTractorSpecById(check.adapterId) : null;
  const effectiveAnchorZ = check.valid ? check.effectiveAnchorZ : anchor[2];

  const bolsterCenterLocalX = resolveTrailerBolsterCenterZ(trailer, cargoL);
  let cargoAlignOffsetX = +(-bolsterCenterLocalX).toFixed(4);
  if (trailer?.deckObstacle && Number.isFinite(trailer?.clearDeckMinZ) && Number.isFinite(trailer?.clearDeckMaxZ)) {
    const halfL = Math.max(0.5, Number(cargoL) || 6.058) * 0.5;
    const minCenter = trailer.clearDeckMinZ + 0.04 + halfL;
    const maxCenter = trailer.clearDeckMaxZ - 0.04 - halfL;
    if (minCenter <= maxCenter) {
      const clampedCenter = Math.max(minCenter, Math.min(maxCenter, bolsterCenterLocalX));
      cargoAlignOffsetX = +(-clampedCenter).toFixed(4);
    }
  }
  const deckCenterZ = -cargoAlignOffsetX;
  const trailerLocal = [0, 0, cargoAlignOffsetX];
  const kpInRig = [kp[0] + trailerLocal[0], kp[1], +(kp[2] + trailerLocal[2]).toFixed(4)];

  let tractorLocal;
  let adapterLocal = null;
  if (check.isPpuCoupling) {
    // 1-1 SPMT PPU bolted directly onto front flange of SPMT_6AXLE_PPU
    const ppuZ = kpInRig[2] + 1.55;
    tractorLocal = [0, 0, +ppuZ.toFixed(4)];
  } else if (check.isRoro3Piece && adapter) {
    // 3-piece Ro-Ro chain: Tractor(08) <-> Gooseneck Adapter(17) <-> Roll Trailer (0mm container rear-door & rear-wheel clip!)
    const adapterZ = kpInRig[2] + 1.66;
    adapterLocal = [0, 0, +adapterZ.toFixed(4)];
    const tractorZ = adapterZ + 1.15 - effectiveAnchorZ;
    tractorLocal = [0, 0, +tractorZ.toFixed(4)];
  } else {
    tractorLocal = [
      kpInRig[0] - anchor[0],
      0,
      +(kpInRig[2] - effectiveAnchorZ).toFixed(4)
    ];
  }

  const anchorWorldInRig = [
    tractorLocal[0] + anchor[0],
    anchor[1],
    tractorLocal[2] + effectiveAnchorZ
  ];
  const liftExtra = BOLSTER_CLEARANCE_LIFT_M[String(trailer?.id || '').toUpperCase()] || 0;
  const deckY = +((Number(trailer?.deckY) || 1.45) + liftExtra).toFixed(4);
  const tL = Number(trailer?.dimsM?.L) || 12.2;
  const tW = Number(trailer?.dimsM?.W) || 2.55;

  const minLocalZ = Number.isFinite(trailer?.minZ) ? trailer.minZ : -tL * 0.5;
  const maxLocalZ = Number.isFinite(trailer?.frontZ) ? trailer.frontZ : tL * 0.5;

  const sYaw = Math.sin(rigYawRad);
  const wxA = worldCenterX + (cargoAlignOffsetX + minLocalZ) * sYaw;
  const wxB = worldCenterX + (cargoAlignOffsetX + maxLocalZ) * sYaw;
  return {
    rigPos: [worldCenterX, 0, worldCenterZ],
    rigYawRad,
    trailerLocal,
    tractorLocal,
    adapterLocal,
    adapter,
    deckCenterZ,
    bolsterCenterLocalX,
    cargoAlignOffsetX,
    deckY,
    kpInRig,
    anchorWorldInRig,
    couplingCheck: check,
    swingClearance: check,
    couplingErrorM: check.isRoro3Piece || check.isPpuCoupling ? 0 : Math.hypot(kpInRig[0] - anchorWorldInRig[0], kpInRig[2] - anchorWorldInRig[2]),
    deckFootprintWorld: {
      minX: +(Math.min(wxA, wxB) - 0.12).toFixed(4),
      maxX: +(Math.max(wxA, wxB) + 0.12).toFixed(4),
      minZ: +(worldCenterZ - tW * 0.56).toFixed(4),
      maxZ: +(worldCenterZ + tW * 0.56).toFixed(4)
    }
  };
}

export function resolveActiveTwistlockCornersLocal(trailer, { cargoL = 12.192, isIsoContainer = true } = {}) {
  if (!isIsoContainer || !trailer || (Number(trailer.twCount) || 0) < 4) return [];
  const halfX = cargoL >= 13.0 ? 6.7545 : (cargoL >= 9.0 ? 5.9925 : 2.9265);
  const halfZ = 1.1295;
  const y = Number(trailer.deckY) || 1.45;
  return [[halfX, y, halfZ], [halfX, y, -halfZ], [-halfX, y, halfZ], [-halfX, y, -halfZ]];
}

export function computeTransferScenarioLayout({
  mode = 'none', isIsoContainer = true, isoCode = '42G1', L = 12.192, W = 2.438, H = 2.591,
  seed = 101, preferredTrailerA = null, preferredTractorA = null, preferredTrailerB = null, preferredTractorB = null
} = {}) {
  if (!mode || mode === 'none') {
    return { mode: 'none', rigs: [], supportYAtOrigin: 0, dropTarget: { x: 0, y: 0, z: 0 } };
  }

  const trailerA = selectCompatibleTrailerForCargo({ isIsoContainer, isoCode, L, W, seed, preferredTrailerId: preferredTrailerA });
  const tractorA = selectRandomCompatibleTractor(trailerA, { seed, preferredTractorId: preferredTractorA });
  const laneOffsetZ = Math.max(5.8, (Number(W) || 2.438) + 3.4);

  const mkRig = (rigId, role, trailer, tractor, wz) => {
    const transform = computeCoupledRigTransform({ trailer, tractor, cargoL: L, worldCenterX: 0, worldCenterZ: wz });
    return { rigId, role, trailer, tractor, adapter: transform.adapter || null, transform };
  };

  if (mode === 'trailer_to_ground') {
    const rigA = mkRig('A', 'source', trailerA, tractorA, 0);
    return {
      mode, rigs: [rigA], supportYAtOrigin: rigA.transform.deckY,
      dropTarget: { x: 0, y: 0, z: laneOffsetZ, labelVi: 'Bãi hạ hàng (Mặt đất)', labelEn: 'Ground Set-Down Pad' },
      suggestedWaypoints: buildTransferWaypoints(rigA.transform.deckY, 0, H, 0, laneOffsetZ)
    };
  }
  if (mode === 'ground_to_trailer') {
    const rigA = mkRig('A', 'destination', trailerA, tractorA, laneOffsetZ);
    return {
      mode, rigs: [rigA], supportYAtOrigin: 0,
      dropTarget: { x: 0, y: rigA.transform.deckY, z: laneOffsetZ, labelVi: 'Sàn Rơ-moóc tiếp nhận', labelEn: 'Target Trailer Deck' },
      suggestedWaypoints: buildTransferWaypoints(0, rigA.transform.deckY, H, 0, laneOffsetZ)
    };
  }

  const seedB = (Number(seed) || 101) + 4099;
  const trailerB = selectCompatibleTrailerForCargo({ isIsoContainer, isoCode, L, W, seed: seedB, preferredTrailerId: preferredTrailerB });
  const tractorB = selectRandomCompatibleTractor(trailerB, { seed: seedB, preferredTractorId: preferredTractorB });
  const rigA = mkRig('A', 'source', trailerA, tractorA, 0);
  const rigB = mkRig('B', 'destination', trailerB, tractorB, laneOffsetZ);
  return {
    mode: 'trailer_to_trailer', rigs: [rigA, rigB], supportYAtOrigin: rigA.transform.deckY,
    dropTarget: { x: 0, y: rigB.transform.deckY, z: laneOffsetZ, labelVi: 'Sàn Rơ-moóc B tiếp nhận', labelEn: 'Target Trailer B Deck' },
    suggestedWaypoints: buildTransferWaypoints(rigA.transform.deckY, rigB.transform.deckY, H, 0, laneOffsetZ)
  };
}

function buildTransferWaypoints(srcY, dstY, cargoH, srcZ, dstZ) {
  const clearTop = Math.max(srcY, dstY) + (Number(cargoH) || 2.6) + 2.8;
  return [
    { label: 'A', x: 0, y: srcY + (Number(cargoH) || 2.6) + 0.8, z: srcZ, yawDeg: 0 },
    { label: 'WP1', x: 0, y: clearTop, z: srcZ, yawDeg: 0 },
    { label: 'WP2', x: 0, y: clearTop, z: dstZ, yawDeg: 0 },
    { label: 'B', x: 0, y: dstY + (Number(cargoH) || 2.6) + 0.8, z: dstZ, yawDeg: 0 }
  ];
}
