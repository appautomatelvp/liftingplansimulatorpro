// @purpose: Nguồn chân lý duy nhất (thuần SI, 0 Three.js / 0 DOM) dựng Compound Colliders dùng chung giữa Runtime Production (UniversalSolidColliderSync) và Headless Node Tests (test/physics_truth/) từ Physics Contracts đã nướng
import { buildCargoColliders } from './physics-world/RiggingCompoundColliders.js';
import { buildTrailerPhysicsProfile, buildTractorPhysicsProfile } from './TransportPhysicsProfile.js';
import { TWISTLOCK_HOUSING_SEAT_OFFSET_M } from './TrailerTwistlockInterlock.js';
import { buildProjectContractRigSpec, applyProjectContractToBridgeCargo } from './ProjectCargoContractRigBuilder.js';
import { buildOogBaseSkidCollider } from './PlatformOogSkidColliderHelper.js';

export { buildProjectContractRigSpec, applyProjectContractToBridgeCargo, buildOogBaseSkidCollider };

export function buildContractCompoundBoxes(contract, {
  originOffset = { x: 0, y: 0, z: 0 },
  collisionGroups = undefined,
  solverGroups = undefined,
  friction = 0.55,
  restitution = 0.08,
  excludeRoles = []
} = {}) {
  if (!contract?.colliderParts?.length) return [];
  const skip = new Set(excludeRoles);
  const out = [];
  for (const p of contract.colliderParts) {
    if (skip.has(p.role)) continue;
    out.push({
      name: p.partId,
      nodeName: p.nodeName,
      role: p.role,
      movable: Boolean(p.movable),
      type: 'box',
      hx: p.halfExtents[0],
      hy: p.halfExtents[1],
      hz: p.halfExtents[2],
      offset: {
        x: +(p.center[0] - (originOffset.x || 0)).toFixed(4),
        y: +(p.center[1] - (originOffset.y || 0)).toFixed(4),
        z: +(p.center[2] - (originOffset.z || 0)).toFixed(4)
      },
      friction,
      restitution,
      collisionGroups,
      solverGroups
    });
  }
  return out;
}

export function buildHBeamCrossColliders({ L = 6.0, W = 2.4, friction = 0.5, restitution = 0.08 } = {}) {
  const safeL = Math.max(2.0, Number(L) || 6.0);
  const safeW = Math.max(1.2, Number(W) || 2.4);
  return [
    { name: 'hbeam_cross_end_neg_x', type: 'box', hx: 0.12, hy: 0.12, hz: safeW * 0.5, offset: { x: -safeL * 0.48, y: 0, z: 0 }, friction, restitution },
    { name: 'hbeam_cross_end_pos_x', type: 'box', hx: 0.12, hy: 0.12, hz: safeW * 0.5, offset: { x: safeL * 0.48, y: 0, z: 0 }, friction, restitution }
  ];
}

export function buildPipeCargoExtraColliders({ L = 11.8, W = 2.2, H = 2.2, friction = 0.55, restitution = 0.08 } = {}) {
  const safeL = Math.max(1.0, Number(L) || 11.8);
  const safeW = Math.max(0.5, Number(W) || 2.2);
  const safeH = Math.max(0.5, Number(H) || 2.2);
  const rad = Math.max(0.28, Math.min(safeW, safeH) * 0.39);
  const collarR = rad * 1.07;
  const cH = Math.max(0.16, safeH - rad * 2);
  const cy = -safeH * 0.5 + cH + rad;
  return [
    { name: 'pipe_cradle_base', type: 'box', hx: safeL * 0.5, hy: cH * 0.5, hz: safeW * 0.48, offset: { x: 0, y: -safeH * 0.5 + cH * 0.5, z: 0 }, friction, restitution },
    { name: 'pipe_flange_shell', type: 'box', hx: safeL * 0.5, hy: collarR, hz: collarR, offset: { x: 0, y: cy, z: 0 }, friction, restitution }
  ];
}

export function buildTransformerExtraColliders({ L = 4.8, W = 2.6, H = 3.1, friction = 0.55, restitution = 0.08 } = {}) {
  const sL = Math.max(1.5, Number(L) || 4.8), sW = Math.max(1.2, Number(W) || 2.6), sH = Math.max(1.2, Number(H) || 3.1);
  const skidH = sH * 0.12, tankH = sH * 0.62, tankW = sW * 0.66, tankY = -sH * 0.5 + skidH + tankH * 0.5;
  return [
    { name: 'tx_cabinet', type: 'box', hx: +(sL * 0.11).toFixed(4), hy: +(tankH * 0.41).toFixed(4), hz: +(tankW * 0.39).toFixed(4), offset: { x: +(-sL * 0.34).toFixed(4), y: +(tankY - tankH * 0.08).toFixed(4), z: 0 }, friction, restitution },
    { name: 'tx_conservator', type: 'box', hx: +(sL * 0.24).toFixed(4), hy: 0.28, hz: 0.28, offset: { x: +(sL * 0.14).toFixed(4), y: +(sH * 0.36).toFixed(4), z: +(sW * 0.26).toFixed(4) }, friction, restitution }
  ];
}

export function buildIsoCargoExtraColliders({ contract, L = 6.058, W = 2.438, H = 2.591, friction = 0.55, restitution = 0.08 } = {}) {
  if (!contract?.colliderParts?.length) return [];
  const safeL = Number(L) || 6.058;
  const safeW = Number(W) || 2.438;
  const safeH = Number(H) || 2.591;
  let minBakedY = -safeH * 0.5;
  for (const p of contract.colliderParts) {
    if (p.role === 'base_frame' || p.role === 'corner_castings') {
      const bot = p.center[1] - p.halfExtents[1];
      if (bot < minBakedY) minBakedY = bot;
    }
  }
  if (minBakedY < -safeH * 0.5 - 0.001) {
    return [{
      name: 'iso_baked_base_pad', type: 'box',
      hx: safeL * 0.5, hy: 0.04, hz: safeW * 0.5,
      offset: { x: 0, y: +(minBakedY + 0.04).toFixed(4), z: 0 },
      friction, restitution
    }];
  }
  return [];
}

export function buildTrailerDeckGuardCollider({ deckFootprintWorld, trailerOrigin, deckTopY, friction = 0.72, restitution = 0.06 } = {}) {
  const fp = deckFootprintWorld;
  if (!fp || !trailerOrigin || !(deckTopY > 0.3 && deckTopY < 2.2)) return null;
  return {
    name: 'trailer_visual_deck_guard',
    type: 'box',
    hx: Math.max(2.0, (fp.maxX - fp.minX) * 0.5),
    hy: 0.08,
    hz: Math.max(1.1, (fp.maxZ - fp.minZ) * 0.48),
    offset: {
      x: +(0.5 * (fp.minX + fp.maxX) - trailerOrigin.x).toFixed(4),
      y: +(deckTopY - 0.08 - trailerOrigin.y).toFixed(4),
      z: +(0.5 * (fp.minZ + fp.maxZ) - trailerOrigin.z).toFixed(4)
    },
    friction,
    restitution
  };
}

export function buildProductionCargoColliders({
  cargoType = 'box',
  shape = undefined,
  isoCode = '',
  isoContract = null,
  projectContract = null,
  L = 6.058,
  W = 2.438,
  H = 2.591,
  deckThickness = 0.654,
  deckTopLocalY = undefined,
  wallThickness = 0.28,
  friction = 0.55,
  restitution = 0.08
} = {}) {
  if (!isoCode && projectContract?.colliderParts?.length) {
    const spec = buildProjectContractRigSpec(projectContract, { L, W, H });
    if (spec?.colliders?.length) return spec.colliders;
  }
  const base = buildCargoColliders({
    cargoType, shape, L, W, H, deckThickness, deckTopLocalY, wallThickness, friction, restitution
  });
  const ct = String(cargoType || '').toLowerCase();
  const extras = [];
  if (ct === 'pipe' || ct === 'steel_pipe') {
    extras.push(...buildPipeCargoExtraColliders({ L, W, H, friction, restitution }));
  } else if (ct === 'transformer') {
    extras.push(...buildTransformerExtraColliders({ L, W, H, friction, restitution }));
  }
  if (isoCode && isoContract) {
    extras.push(...buildIsoCargoExtraColliders({ contract: isoContract, L, W, H, friction, restitution }));
  }
  return [...base, ...extras];
}

export function buildProductionTrailerRigColliders({
  rig,
  deckTopY = null,
  includeVisualDeckGuard = true,
  includeTwistlockPads = true
} = {}) {
  const trProf = buildTrailerPhysicsProfile(rig);
  const tcProf = buildTractorPhysicsProfile(rig);
  const trCols = trProf.colliders.map((c) => ({ ...c }));
  if (includeTwistlockPads && (Number(rig?.trailer?.twCount) || 0) >= 4 && trProf.cornerWorldPositions?.length) {
    const padH = TWISTLOCK_HOUSING_SEAT_OFFSET_M;
    for (const cw of trProf.cornerWorldPositions) {
      trCols.push({
        name: `twistlock_housing_${cw.id}`,
        type: 'box',
        hx: 0.14, hy: +(padH * 0.5).toFixed(4), hz: 0.14,
        offset: {
          x: +(cw.x - trProf.bodyOrigin.x).toFixed(4),
          y: +(trProf.frameTopY + padH * 0.5 - trProf.bodyOrigin.y).toFixed(4),
          z: +(cw.z - trProf.bodyOrigin.z).toFixed(4)
        },
        friction: 0.72, restitution: 0.06
      });
    }
  }
  if (includeVisualDeckGuard && rig?.transform?.deckFootprintWorld) {
    const guard = buildTrailerDeckGuardCollider({
      deckFootprintWorld: rig.transform.deckFootprintWorld,
      trailerOrigin: trProf.bodyOrigin,
      deckTopY: Number.isFinite(deckTopY) ? deckTopY : trProf.deckTopY
    });
    if (guard) trCols.push(guard);
  }
  return {
    trailerProfile: trProf,
    tractorProfile: tcProf,
    trailerColliders: trCols,
    tractorColliders: tcProf.colliders.map((c) => ({ ...c }))
  };
}

/** Configures Rapier3D 0.21 soft-contact spring for industrial steel-on-steel/timber impacts (0 touches to [LOCK-01]). */
export function configureIndustrialRigidContactSolver(bridge) {
  const ip = bridge?.backend?.world?.integrationParameters;
  if (!ip) return false;
  ip.numSolverIterations = 10;
  ip.numInternalPgsIterations = 3;
  ip.contact_natural_frequency = 300;
  ip.normalizedAllowedLinearError = 0.0005;
  return true;
}

/** Measures union AABB of baked colliderParts vs declared SI dims to detect missing coverage or axis drift. */
export function computeColliderEnvelopeStats(contract) {
  if (!contract?.colliderParts?.length || !contract?.dims) return null;
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity, minZ = Infinity, maxZ = -Infinity;
  for (const p of contract.colliderParts) {
    const [cx, cy, cz] = p.center, [hx, hy, hz] = p.halfExtents;
    if (cx - hx < minX) minX = cx - hx;
    if (cx + hx > maxX) maxX = cx + hx;
    if (cy - hy < minY) minY = cy - hy;
    if (cy + hy > maxY) maxY = cy + hy;
    if (cz - hz < minZ) minZ = cz - hz;
    if (cz + hz > maxZ) maxZ = cz + hz;
  }
  const spanX = maxX - minX, spanY = maxY - minY, spanZ = maxZ - minZ;
  const dims = [Number(contract.dims.L) || 0, Number(contract.dims.H) || 0, Number(contract.dims.W) || 0];
  const covX = dims[0] > 0 ? spanX / dims[0] : 1;
  const covY = dims[1] > 0 ? spanY / dims[1] : 1;
  const covZ = dims[2] > 0 ? spanZ / dims[2] : 1;
  // Detect swapped L/W axes (e.g. fleet .glb oriented along Z while dims.L is along X)
  const swappedXZ = dims[0] > dims[2] * 1.3 && spanZ > spanX * 1.3;
  const alignedCovL = swappedXZ ? (dims[0] > 0 ? spanZ / dims[0] : 1) : covX;
  const alignedCovW = swappedXZ ? (dims[2] > 0 ? spanX / dims[2] : 1) : covZ;
  return {
    min: [minX, minY, minZ],
    max: [maxX, maxY, maxZ],
    span: [spanX, spanY, spanZ],
    swappedXZ,
    covL: +alignedCovL.toFixed(4),
    covH: +covY.toFixed(4),
    covW: +alignedCovW.toFixed(4),
    minEdgeOffsetMm: +((minY - (-dims[1] * 0.5)) * 1000).toFixed(2)
  };
}
