// @purpose: Pure SI kinematics, 360-deg Ramshorn horn math & port-stock sub-rig layout solver for SL-HB65 & SL-CHB65
import {
  solveOptimalPortSlingLength,
  ensureSafeRatedSwlT
} from '../PortSlingLengthOptimizer.js';

export const STS_SUB_RIG_MODES = Object.freeze({
  ramshorn_4leg: 'ramshorn_4leg',
  ramshorn_spreader: 'ramshorn_spreader',
  ramshorn_basket: 'ramshorn_basket',
  aux_4lug: 'aux_4lug'
});

const SUB_RIG_SET = new Set(Object.values(STS_SUB_RIG_MODES));

export function isFixedFrameQcEquipment(fleetRaw) {
  const f = String(fleetRaw || '').toLowerCase();
  return f === 'hook_beam' || f === 'headblock';
}

export function normalizeQcSubRigMode(modeRaw, fleetRaw = 'hook_beam') {
  const f = String(fleetRaw || '').toLowerCase();
  const m = String(modeRaw || '').toLowerCase();
  if (f === 'headblock') {
    if (m === 'ramshorn_spreader' || m === 'ramshorn_basket' || m === 'aux_4lug') return m;
    return STS_SUB_RIG_MODES.aux_4lug;
  }
  return SUB_RIG_SET.has(m) ? m : STS_SUB_RIG_MODES.ramshorn_4leg;
}

export function resolveDefaultQcSubRigMode(opts = {}) {
  const fleet = String(opts.fleet || '').toLowerCase();
  if (!isFixedFrameQcEquipment(fleet)) return null;
  if (opts.explicitSubRigMode && SUB_RIG_SET.has(opts.explicitSubRigMode)) {
    return normalizeQcSubRigMode(opts.explicitSubRigMode, fleet);
  }
  const cargoL = Math.max(0, Number(opts.cargoLengthM) || 0);
  const cargoW = Math.max(0, Number(opts.cargoWeightT) || 0);
  const isCont = opts.isContainer !== false;
  if (fleet === 'hook_beam' && isCont && cargoL >= 11.5 && cargoW > 6.0) {
    return STS_SUB_RIG_MODES.ramshorn_spreader;
  }
  return fleet === 'headblock' ? STS_SUB_RIG_MODES.aux_4lug : STS_SUB_RIG_MODES.ramshorn_4leg;
}

/** Computes local XZ positions of the 2 Ramshorn forged master-link saddles after live Y-axis swivel. */
export function computeSwivelledRamshornHornsLocal(swivelDeg = 0, hornYLocal = 0.380, halfSpanM = 0.314) {
  const rad = ((Number(swivelDeg) || 0) * Math.PI) / 180;
  const c = Math.cos(rad), s = Math.sin(rad);
  const y = +Number(hornYLocal).toFixed(4), r = Math.max(0.15, Number(halfSpanM) || 0.314);
  return [
    { id: 'RAMSHORN_L', side: -1, x: +(-r * c).toFixed(4), y, z: +(r * s).toFixed(4) },
    { id: 'RAMSHORN_R', side: 1, x: +(r * c).toFixed(4), y, z: +(-r * s).toFixed(4) }
  ];
}

/**
 * Assign 4 target lugs evenly (2 per Ramshorn horn) sorted along the swivelled horn vector
 * so legs never cross each other regardless of 0..360 deg hook swivel angle.
 */
export function assignCornersToSwivelledHorns(cornersXZ = [], horns = null) {
  const h = Array.isArray(horns) && horns.length >= 2 ? horns : computeSwivelledRamshornHornsLocal(0);
  const hx = h[1].x;
  const hz = h[1].z;
  const hLen = Math.hypot(hx, hz) || 1;
  const ux = hx / hLen;
  const uz = hz / hLen;
  const scored = cornersXZ.map((pt, idx) => {
    const x = Number(pt.x) || 0, z = Number(pt.z) || 0;
    return { idx, pt, proj: x * ux + z * uz, ortho: -x * uz + z * ux };
  });
  scored.sort((a, b) => (b.proj - a.proj) || (b.ortho - a.ortho));
  const half = Math.ceil(scored.length / 2);
  const map = new Array(cornersXZ.length);
  scored.forEach((entry, rank) => {
    const hornIdx = rank < half ? 1 : 0;
    map[entry.idx] = { hornIdx, horn: h[hornIdx], pt: entry.pt };
  });
  return map;
}

function buildCargoCorners(cargoHalfX, cargoHalfZ, cargoCornersLocal) {
  if (Array.isArray(cargoCornersLocal) && cargoCornersLocal.length >= 4) {
    return cargoCornersLocal.slice(0, 4).map((p, idx) => ({ idx, x: Number(p.x ?? p[0]) || 0, y: Number(p.y ?? p[1]) || 0, z: Number(p.z ?? p[2]) || 0 }));
  }
  const hx = Math.max(0.4, Number(cargoHalfX) || 3.0), hz = Math.max(0.3, Number(cargoHalfZ) || 1.15);
  return [{ idx: 0, x: -hx, y: 0, z: -hz }, { idx: 1, x: hx, y: 0, z: -hz }, { idx: 2, x: -hx, y: 0, z: hz }, { idx: 3, x: hx, y: 0, z: hz }];
}

function maxPairHorizM(pairs) {
  let maxH = 0;
  for (const p of pairs) {
    const h = Math.hypot((p.ax || 0) - (p.bx || 0), (p.az || 0) - (p.bz || 0));
    if (h > maxH) maxH = h;
  }
  return maxH;
}

export function solveQcSpecialRigLayout(opts = {}) {
  const fleet = String(opts.fleet || 'hook_beam').toLowerCase() === 'headblock' ? 'headblock' : 'hook_beam';
  const mode = normalizeQcSubRigMode(
    opts.subRigMode || resolveDefaultQcSubRigMode(opts),
    fleet
  );
  const weightT = Math.max(1.0, Number(opts.cargoWeightT) || 20);
  const cargoHalfX = Math.max(0.5, Number(opts.cargoHalfX) || 3.0);
  const cargoHalfZ = Math.max(0.4, Number(opts.cargoHalfZ) || 1.15);
  const cargoTopY = Number.isFinite(Number(opts.cargoTopY)) ? Number(opts.cargoTopY) : 2.6;
  const swivelDeg = Number(opts.hookSwivelDeg) || 0;
  const cargoCorners = buildCargoCorners(cargoHalfX, cargoHalfZ, opts.cargoCornersLocal);
  const defaultAnchorY = fleet === 'headblock' ? 1.244 : (mode === STS_SUB_RIG_MODES.aux_4lug ? 1.224 : 0.380);
  const anchorY = Number.isFinite(Number(opts.anchorY)) ? Number(opts.anchorY) : defaultAnchorY;
  const feetBottomY = fleet === 'headblock' ? 1.140 : -0.340;
  const minClearBelowFeet = Math.max(0.55, (anchorY - feetBottomY) + 0.50);

  if (mode === STS_SUB_RIG_MODES.ramshorn_spreader) {
    const beamHalfX = +Math.max(1.5, cargoHalfX - 0.05).toFixed(3);
    const beamUpperX = +Math.max(1.1, Math.min(beamHalfX * 0.78, beamHalfX - 0.55)).toFixed(3);
    const beamHalfH = 0.240;
    const dropZ = +Math.min(1.13, cargoHalfZ).toFixed(3);
    const upperTargetPts = [
      { idx: 0, x: -beamUpperX, z: 0 },
      { idx: 1, x: beamUpperX, z: 0 }
    ];
    const horns = fleet === 'headblock'
      ? [
          { id: 'HB_L', side: -1, x: -2.320, y: anchorY, z: 0 },
          { id: 'HB_R', side: 1, x: 2.320, y: anchorY, z: 0 }
        ]
      : computeSwivelledRamshornHornsLocal(swivelDeg, anchorY, 0.314);
    const assign = assignCornersToSwivelledHorns(upperTargetPts, horns);
    const upperHoriz = maxPairHorizM(assign.map((a) => ({ ax: a.horn.x, az: a.horn.z, bx: a.pt.x, bz: a.pt.z })));
    const tier1 = solveOptimalPortSlingLength({
      horizSpanM: upperHoriz,
      minVertDropM: minClearBelowFeet,
      preferMinAngleDeg: 50,
      minSafeAngleDeg: 45,
      maxTargetAngleDeg: 61
    });
    const lowerHoriz = Math.hypot(Math.abs(cargoHalfX - beamHalfX), Math.abs(cargoHalfZ - dropZ));
    const tier2 = solveOptimalPortSlingLength({
      horizSpanM: lowerHoriz,
      minVertDropM: 1.85,
      isVerticalDrop: lowerHoriz < 0.35
    });
    const beamCenterY = +(cargoTopY + tier2.vertDropM + beamHalfH).toFixed(4);
    const assemblyY = +(beamCenterY + beamHalfH + tier1.vertDropM - anchorY).toFixed(4);
    return {
      fleet, subRigMode: mode, hookSwivelDeg: swivelDeg, anchorY, assemblyY,
      tier1, tier2, beamHalfX, beamUpperX, beamHalfH, dropZ, beamCenterY,
      horns, upperSwlT: ensureSafeRatedSwlT({ suspendedWeightT: weightT * 1.05, legCount: 2, angleDeg: tier1.angleDeg, minFloorSwlT: 25 }),
      lowerSwlT: ensureSafeRatedSwlT({ suspendedWeightT: weightT, legCount: 4, angleDeg: tier2.angleDeg, minFloorSwlT: 12 })
    };
  }

  if (mode === STS_SUB_RIG_MODES.ramshorn_basket) {
    const barHalfX = +Math.max(1.2, cargoHalfX - 0.12).toFixed(3);
    const barHalfZ = +Math.max(0.85, Math.min(1.55, cargoHalfZ + 0.14)).toFixed(3);
    const barHalfH = 0.110;
    const barAnchors = [
      { idx: 0, x: -barHalfX, z: -barHalfZ },
      { idx: 1, x: barHalfX, z: -barHalfZ },
      { idx: 2, x: -barHalfX, z: barHalfZ },
      { idx: 3, x: barHalfX, z: barHalfZ }
    ];
    const horns = fleet === 'headblock'
      ? [
          { id: 'HB_FL', x: -2.320, y: anchorY, z: -1.018 },
          { id: 'HB_FR', x: 2.320, y: anchorY, z: -1.018 },
          { id: 'HB_RL', x: -2.320, y: anchorY, z: 1.018 },
          { id: 'HB_RR', x: 2.320, y: anchorY, z: 1.018 }
        ]
      : computeSwivelledRamshornHornsLocal(swivelDeg, anchorY, 0.314);
    const pairs = fleet === 'headblock'
      ? barAnchors.map((pt, i) => ({ horn: horns[i], pt }))
      : assignCornersToSwivelledHorns(barAnchors, horns);
    const upperHoriz = maxPairHorizM(pairs.map((p) => ({ ax: p.horn.x, az: p.horn.z, bx: p.pt.x, bz: p.pt.z })));
    const tier1 = solveOptimalPortSlingLength({
      horizSpanM: upperHoriz,
      minVertDropM: minClearBelowFeet,
      preferMinAngleDeg: 50,
      minSafeAngleDeg: 45,
      maxTargetAngleDeg: 61
    });
    const lowerHoriz = Math.hypot(Math.abs(cargoHalfX - barHalfX), Math.abs(cargoHalfZ - barHalfZ));
    const tier2 = solveOptimalPortSlingLength({
      horizSpanM: lowerHoriz,
      minVertDropM: 1.80,
      isVerticalDrop: lowerHoriz < 0.35
    });
    const barCenterY = +(cargoTopY + tier2.vertDropM + barHalfH).toFixed(4);
    const assemblyY = +(barCenterY + barHalfH + tier1.vertDropM - anchorY).toFixed(4);
    return {
      fleet, subRigMode: mode, hookSwivelDeg: swivelDeg, anchorY, assemblyY,
      tier1, tier2, barHalfX, barHalfZ, barHalfH, barCenterY,
      horns, pairs, upperSwlT: ensureSafeRatedSwlT({ suspendedWeightT: weightT * 1.05, legCount: 4, angleDeg: tier1.angleDeg, minFloorSwlT: 20 }),
      lowerSwlT: ensureSafeRatedSwlT({ suspendedWeightT: weightT, legCount: 4, angleDeg: tier2.angleDeg, minFloorSwlT: 12 })
    };
  }

  // Direct 4-leg from Ramshorn or 4 aux pad-eyes / headblock lugs to cargo
  const isAux = mode === STS_SUB_RIG_MODES.aux_4lug || fleet === 'headblock';
  const lugX = fleet === 'headblock' ? 2.320 : 2.400;
  const lugZ = fleet === 'headblock' ? 1.018 : 0.800;
  const horns = isAux
    ? [
        { id: 'LUG_RL', x: -lugX, y: anchorY, z: -lugZ },
        { id: 'LUG_RR', x: lugX, y: anchorY, z: -lugZ },
        { id: 'LUG_FL', x: -lugX, y: anchorY, z: lugZ },
        { id: 'LUG_FR', x: lugX, y: anchorY, z: lugZ }
      ]
    : computeSwivelledRamshornHornsLocal(swivelDeg, anchorY, 0.314);
  const pairs = isAux
    ? cargoCorners.map((pt) => {
        const idx = (pt.z >= 0 ? 2 : 0) + (pt.x >= 0 ? 1 : 0);
        return { horn: horns[idx], pt };
      })
    : assignCornersToSwivelledHorns(cargoCorners, horns);
  const horiz = maxPairHorizM(pairs.map((p) => ({ ax: p.horn.x, az: p.horn.z, bx: p.pt.x, bz: p.pt.z })));
  const tier1 = solveOptimalPortSlingLength({
    horizSpanM: horiz,
    minVertDropM: minClearBelowFeet,
    preferMinAngleDeg: 50,
    minSafeAngleDeg: 45,
    maxTargetAngleDeg: 62
  });
  const assemblyY = +(cargoTopY + tier1.vertDropM - anchorY).toFixed(4);
  return {
    fleet, subRigMode: mode, hookSwivelDeg: swivelDeg, anchorY, assemblyY,
    tier1, tier2: null, horns, pairs,
    upperSwlT: ensureSafeRatedSwlT({ suspendedWeightT: weightT, legCount: 4, angleDeg: tier1.angleDeg, minFloorSwlT: 12 }),
    lowerSwlT: ensureSafeRatedSwlT({ suspendedWeightT: weightT, legCount: 4, angleDeg: tier1.angleDeg, minFloorSwlT: 12 })
  };
}
