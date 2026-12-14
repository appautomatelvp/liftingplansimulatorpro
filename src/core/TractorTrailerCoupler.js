// @purpose: Toán học SI (m, rad) ghép ngẫu nhiên Đầu kéo ↔ Rơ-moóc khớp Fifth-Wheel ↔ Kingpin kèm Sliding Fifth-Wheel Swing Clearance (>= 0.65m thẳng, >= 0.15m cua 45°) (0 DOM, 0 Three.js)
import {
  getTractorSpecById,
  getTrailerSpecById,
  listContainerTrailers,
  listGeneralCargoTrailers,
  listCompatibleTractorsForTrailer,
  evaluateSwingClearance
} from './TransportFleetCatalog.js';

export const TRANSFER_MODES = Object.freeze(['none', 'trailer_to_ground', 'ground_to_trailer', 'trailer_to_trailer']);

function createRng(seed) {
  let a = (Number(seed) >>> 0) || 0x45d9f3b;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pickFrom(list, rng) {
  if (!list || !list.length) return null;
  return list[Math.floor(rng() * list.length)] || list[0];
}

export function selectCompatibleTrailerForCargo({
  isIsoContainer = true,
  isoCode = '42G1',
  L = 12.192,
  W = 2.438,
  seed = 1,
  preferredTrailerId = null
} = {}) {
  if (preferredTrailerId) {
    const exact = getTrailerSpecById(preferredTrailerId);
    if (exact) return exact;
  }
  const rng = createRng(seed);
  if (isIsoContainer) {
    const code = String(isoCode || '').toUpperCase();
    const ft = L >= 13.0 ? 45 : (L >= 9.0 ? 40 : 20);
    if (code.includes('T')) {
      const tankTrailers = listContainerTrailers(ft).filter((t) => t.id.includes('TANK') || t.id.includes('SKELETON') || t.id.includes('COMBI'));
      if (tankTrailers.length) return pickFrom(tankTrailers, rng);
    }
    const isoPool = listContainerTrailers(ft).filter((t) => !t.id.includes('CONTAINER_TIPPER') && !t.id.includes('TANK'));
    if (isoPool.length) return pickFrom(isoPool, rng);
    const anyIso = listContainerTrailers(ft);
    if (anyIso.length) return pickFrom(anyIso, rng);
  }
  const genPool = listGeneralCargoTrailers({ lengthM: L, widthM: W });
  return pickFrom(genPool, rng);
}

export function selectRandomCompatibleTractor(trailer, { seed = 1, preferredTractorId = null } = {}) {
  if (preferredTractorId) {
    const exact = getTractorSpecById(preferredTractorId);
    if (exact) return exact;
  }
  const pool = listCompatibleTractorsForTrailer(trailer);
  return pickFrom(pool, createRng((Number(seed) || 1) + 7919));
}

export function computeTrailerDeckCenterZ(trailer) {
  const twZ = trailer?.twZ;
  if (Array.isArray(twZ) && twZ.length === 2) {
    return 0.5 * (Number(twZ[0]) + Number(twZ[1]));
  }
  return 0;
}

export function computeCoupledRigTransform({
  trailer,
  tractor,
  worldCenterX = 0,
  worldCenterZ = 0,
  rigYawRad = Math.PI * 0.5
} = {}) {
  const deckCenterZ = computeTrailerDeckCenterZ(trailer);
  const kp = trailer?.kp || [0, 1.18, 5.2];
  const anchor = tractor?.anchorM || [0, 1.18, -1.63];
  const swing = evaluateSwingClearance(tractor, trailer);
  // Apply SAE J701 sliding fifth-wheel offset so cab-to-trailer gap >= 0.65m straight & >= 0.15m at +/-45deg
  const effectiveAnchorZ = swing.effectiveAnchorZ;

  const trailerLocal = [0, 0, -deckCenterZ];
  const kpInRig = [kp[0], kp[1], +(kp[2] - deckCenterZ).toFixed(5)];
  const tractorLocal = [
    +(kpInRig[0] - anchor[0]).toFixed(5),
    0,
    +(kpInRig[2] - effectiveAnchorZ).toFixed(5)
  ];
  const anchorWorldInRig = [
    +(tractorLocal[0] + anchor[0]).toFixed(5),
    Number(anchor[1]),
    +(tractorLocal[2] + effectiveAnchorZ).toFixed(5)
  ];

  const halfL = Math.max(3.0, Number(trailer?.dimsM?.L || 12.2) * 0.5);
  const halfW = Math.max(1.25, Number(trailer?.dimsM?.W || 2.66) * 0.5);

  return {
    rigPos: [Number(worldCenterX) || 0, 0, Number(worldCenterZ) || 0],
    rigYawRad,
    deckY: Number(trailer?.deckY) || 1.45,
    deckCenterZ,
    trailerLocal,
    tractorLocal,
    kpInRig,
    anchorWorldInRig,
    swingClearance: swing,
    deckFootprintWorld: {
      minX: (Number(worldCenterX) || 0) - halfL,
      maxX: (Number(worldCenterX) || 0) + halfL,
      minZ: (Number(worldCenterZ) || 0) - halfW,
      maxZ: (Number(worldCenterZ) || 0) + halfW
    }
  };
}

export function resolveActiveTwistlockCornersLocal(trailer, { cargoL = 6.058, isIsoContainer = true } = {}) {
  if (!trailer || !isIsoContainer || (Number(trailer.twCount) || 0) < 4) return [];
  const halfX = cargoL >= 13.0 ? 6.7785 : (cargoL >= 9.0 ? 5.9925 : 2.9265);
  const halfZ = 1.1295;
  const y = Number(trailer.deckY) || 1.45;
  return [
    [halfX, y, halfZ],
    [-halfX, y, halfZ],
    [-halfX, y, -halfZ],
    [halfX, y, -halfZ]
  ];
}

export function computeTransferScenarioLayout({
  mode = 'none',
  isIsoContainer = true,
  isoCode = '42G1',
  L = 12.192,
  W = 2.438,
  H = 2.591,
  seed = 101,
  preferredTrailerA = null,
  preferredTractorA = null,
  preferredTrailerB = null,
  preferredTractorB = null
} = {}) {
  if (!mode || mode === 'none') {
    return { mode: 'none', rigs: [], supportYAtOrigin: 0, dropTarget: { x: 0, y: 0, z: 0 } };
  }

  const trailerA = selectCompatibleTrailerForCargo({ isIsoContainer, isoCode, L, W, seed, preferredTrailerId: preferredTrailerA });
  const tractorA = selectRandomCompatibleTractor(trailerA, { seed, preferredTractorId: preferredTractorA });
  const laneOffsetZ = Math.max(5.2, (Number(W) || 2.438) + 2.8);

  if (mode === 'trailer_to_ground') {
    const rigA = {
      rigId: 'A',
      role: 'source',
      trailer: trailerA,
      tractor: tractorA,
      transform: computeCoupledRigTransform({ trailer: trailerA, tractor: tractorA, worldCenterX: 0, worldCenterZ: 0 })
    };
    return {
      mode,
      rigs: [rigA],
      supportYAtOrigin: rigA.transform.deckY,
      dropTarget: { x: 0, y: 0, z: laneOffsetZ, labelVi: 'Bãi hạ hàng (Mặt đất)', labelEn: 'Ground Set-Down Pad' },
      suggestedWaypoints: buildTransferWaypoints(rigA.transform.deckY, 0, H, 0, laneOffsetZ)
    };
  }

  if (mode === 'ground_to_trailer') {
    const rigA = {
      rigId: 'A',
      role: 'destination',
      trailer: trailerA,
      tractor: tractorA,
      transform: computeCoupledRigTransform({ trailer: trailerA, tractor: tractorA, worldCenterX: 0, worldCenterZ: laneOffsetZ })
    };
    return {
      mode,
      rigs: [rigA],
      supportYAtOrigin: 0,
      dropTarget: { x: 0, y: rigA.transform.deckY, z: laneOffsetZ, labelVi: 'Sàn Rơ-moóc tiếp nhận', labelEn: 'Target Trailer Deck' },
      suggestedWaypoints: buildTransferWaypoints(0, rigA.transform.deckY, H, 0, laneOffsetZ)
    };
  }

  const seedB = (Number(seed) || 101) + 4099;
  const trailerB = selectCompatibleTrailerForCargo({ isIsoContainer, isoCode, L, W, seed: seedB, preferredTrailerId: preferredTrailerB });
  const tractorB = selectRandomCompatibleTractor(trailerB, { seed: seedB, preferredTractorId: preferredTractorB });
  const rigA = {
    rigId: 'A',
    role: 'source',
    trailer: trailerA,
    tractor: tractorA,
    transform: computeCoupledRigTransform({ trailer: trailerA, tractor: tractorA, worldCenterX: 0, worldCenterZ: 0 })
  };
  const rigB = {
    rigId: 'B',
    role: 'destination',
    trailer: trailerB,
    tractor: tractorB,
    transform: computeCoupledRigTransform({ trailer: trailerB, tractor: tractorB, worldCenterX: 0, worldCenterZ: laneOffsetZ })
  };
  return {
    mode: 'trailer_to_trailer',
    rigs: [rigA, rigB],
    supportYAtOrigin: rigA.transform.deckY,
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
