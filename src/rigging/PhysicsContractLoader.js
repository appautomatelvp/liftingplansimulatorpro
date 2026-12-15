// @purpose: Nạp tĩnh Hợp đồng Vật lý đã nướng offline (src/content/physics_contracts/*.json) ở runtime & chuyển sang Compound Colliders Rapier3D kèm Collision Groups
import isoCatalog from '../content/physics_contracts/iso_containers_contracts.json' with { type: 'json' };
import fleetCatalog from '../content/physics_contracts/transport_fleet_contracts.json' with { type: 'json' };
import projectCatalog from '../content/physics_contracts/project_cargo_contracts.json' with { type: 'json' };
import { getProjectCargoContract } from '../core/PhysicsContractSchema.js';
import { buildContractCompoundBoxes } from '../core/ProductionColliderBuilder.js';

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

/** Converts baked per-node colliderParts into RapierBackend.addCollider descriptors via Single-Source ProductionColliderBuilder. */
export function toRapierCompoundBoxes(contract, opts = {}) {
  return buildContractCompoundBoxes(contract, opts);
}
