// @purpose: Nạp tĩnh Hợp đồng Vật lý đã nướng offline (src/content/physics_contracts/*.json) ở runtime & chuyển sang Compound Colliders Rapier3D kèm Collision Groups
import isoCatalog from '../content/physics_contracts/iso_containers_contracts.json' with { type: 'json' };
import fleetCatalog from '../content/physics_contracts/transport_fleet_contracts.json' with { type: 'json' };
import projectCatalog from '../content/physics_contracts/project_cargo_contracts.json' with { type: 'json' };
import { getProjectCargoContract } from '../core/PhysicsContractSchema.js';

const ISO_BY_CODE = new Map();
for (const c of Object.values(isoCatalog.items || {})) {
  if (c.isoCode && !ISO_BY_CODE.has(c.isoCode)) ISO_BY_CODE.set(c.isoCode, c);
}

export function getIsoContainerContract(assetOrIsoCode) {
  if (!assetOrIsoCode) return null;
  const clean = String(assetOrIsoCode).replace(/^.*\//, '').replace(/\.glb$/i, '');
  return isoCatalog.items?.[clean] || ISO_BY_CODE.get(String(assetOrIsoCode).toUpperCase()) || null;
}

export function getTransportContract(role, assetId) {
  if (!assetId) return null;
  const id = String(assetId);
  if (role === 'tractor') return fleetCatalog.tractors?.[id] || null;
  if (role === 'trailer') return fleetCatalog.trailers?.[id] || null;
  if (role === 'ohf') return fleetCatalog.ohf?.[id] || null;
  return null;
}

export function getProjectCargoContractLoaded(cargoType) {
  const key = String(cargoType || '').toLowerCase().trim();
  return projectCatalog.items?.[key] || getProjectCargoContract(key);
}

export function listBakedContractSummary() {
  return {
    iso: Object.keys(isoCatalog.items || {}).length,
    tractors: Object.keys(fleetCatalog.tractors || {}).length,
    trailers: Object.keys(fleetCatalog.trailers || {}).length,
    ohf: Object.keys(fleetCatalog.ohf || {}).length,
    project: Object.keys(projectCatalog.items || {}).length
  };
}

/** Converts baked per-node colliderParts into RapierBackend.addCollider descriptors (with optional body-origin shift & collisionGroups). */
export function toRapierCompoundBoxes(contract, {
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
