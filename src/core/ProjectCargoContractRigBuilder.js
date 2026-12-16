// @purpose: Dựng Compound Colliders & điểm neo cáp chuẩn SI (PADEYE_LIFT_POINT LP1..LP4) cho toàn bộ 7 nhóm hàng dự án (pipe, transformer, wooden_crate, car, coil, machinery, boat) từ PhysicsContractSchema / project_cargo_contracts.json (0 DOM, 0 Three.js)
import { getProjectCargoContract } from './PhysicsContractSchema.js';

function scaleVec3(arr, sx, sy, sz) {
  return [
    +((Number(arr?.[0]) || 0) * sx).toFixed(4),
    +((Number(arr?.[1]) || 0) * sy).toFixed(4),
    +((Number(arr?.[2]) || 0) * sz).toFixed(4)
  ];
}

/**
 * Builds pure-SI RigidBody spec, multi-part compound box colliders, and 4 padeye lift anchors
 * from a Project Cargo physics contract (with optional proportional dimension scaling).
 */
export function buildProjectContractRigSpec(cargoIdOrContract, {
  L = null,
  W = null,
  H = null,
  isWet = false,
  collisionGroups = undefined,
  solverGroups = undefined
} = {}) {
  const contract = typeof cargoIdOrContract === 'object' && cargoIdOrContract?.colliderParts
    ? cargoIdOrContract
    : getProjectCargoContract(String(cargoIdOrContract || ''));
  if (!contract) return null;

  const baseL = Math.max(0.4, Number(contract.dims?.L) || 4.8);
  const baseW = Math.max(0.4, Number(contract.dims?.W) || 2.0);
  const baseH = Math.max(0.4, Number(contract.dims?.H) || 2.0);
  const targetL = Number(L) > 0.3 ? Number(L) : baseL;
  const targetW = Number(W) > 0.3 ? Number(W) : baseW;
  const targetH = Number(H) > 0.3 ? Number(H) : baseH;
  const sx = targetL / baseL;
  const sy = targetH / baseH;
  const sz = targetW / baseW;

  const friction = isWet
    ? (Number(contract.frictionWet) || 0.25)
    : (Number(contract.frictionDry) || 0.40);
  const restitution = Number.isFinite(contract.restitution) ? contract.restitution : 0.12;

  const colliders = (contract.colliderParts || []).map((p) => {
    const c = scaleVec3(p.center, sx, sy, sz);
    const h = scaleVec3(p.halfExtents, sx, sy, sz);
    return {
      name: p.partId,
      nodeName: p.nodeName,
      role: p.role,
      movable: Boolean(p.movable),
      type: 'box',
      hx: Math.max(0.02, h[0]),
      hy: Math.max(0.02, h[1]),
      hz: Math.max(0.02, h[2]),
      offset: { x: c[0], y: c[1], z: c[2] },
      friction,
      restitution,
      collisionGroups,
      solverGroups
    };
  });

  const padeyes = (contract.jointPorts || [])
    .filter((jp) => jp.type === 'PADEYE_LIFT_POINT' && Array.isArray(jp.localPos))
    .map((jp) => {
      const lp = scaleVec3(jp.localPos, sx, sy, sz);
      return { portId: jp.portId, x: lp[0], y: lp[1], z: lp[2] };
    });

  const fallbackHx = +(targetL * 0.38).toFixed(4);
  const fallbackHy = +(targetH * 0.5).toFixed(4);
  const fallbackHz = +(targetW * 0.42).toFixed(4);
  const liftAnchors = padeyes.length >= 4
    ? padeyes.slice(0, 4)
    : [
      { portId: 'LP1', x: +fallbackHx, y: fallbackHy, z: +fallbackHz },
      { portId: 'LP2', x: +fallbackHx, y: fallbackHy, z: -fallbackHz },
      { portId: 'LP3', x: -fallbackHx, y: fallbackHy, z: +fallbackHz },
      { portId: 'LP4', x: -fallbackHx, y: fallbackHy, z: -fallbackHz }
    ];

  const com = scaleVec3(contract.centerOfMass || [0, 0, 0], sx, sy, sz);
  return {
    assetId: contract.assetId,
    label: contract.label,
    L: +targetL.toFixed(4),
    W: +targetW.toFixed(4),
    H: +targetH.toFixed(4),
    massKg: Math.max(100, Number(contract.massKg) || 10000),
    centerOfMass: { x: com[0], y: com[1], z: com[2] },
    friction,
    restitution,
    breakThresholdN: Number(contract.breakThresholdN) || 100000,
    colliders,
    liftAnchors
  };
}

/**
 * Replaces the generic single-box cargo collider on an initialized Rapier bridge with the exact
 * multi-part compound colliders, mass, and CoG from `project_cargo_contracts.json`.
 */
export function applyProjectContractToBridgeCargo(bridge, cargoIdOrContract, opts = {}) {
  if (!bridge?.ready || !bridge.bodyIds?.has('cargo')) return null;
  const spec = buildProjectContractRigSpec(cargoIdOrContract, opts);
  if (!spec || !spec.colliders.length) return null;

  const backend = bridge.backend;
  const prevRaw = backend.colliders?.get?.('cargo') || [];
  if (backend.world?.removeCollider && prevRaw.length > 0) {
    for (const rawCol of [...prevRaw]) backend.world.removeCollider(rawCol, true);
    backend.colliders.set('cargo', []);
  }
  for (const col of spec.colliders) {
    backend.addCollider('cargo', col);
  }
  backend.setBodyMassAndCoG?.('cargo', spec.massKg, spec.centerOfMass, { l: spec.L, h: spec.H, w: spec.W });
  const meta = bridge.bodyMeta?.get('cargo');
  if (meta) {
    meta.massKg = spec.massKg;
    meta.comLocal = spec.centerOfMass;
    meta.dims = { l: spec.L, h: spec.H, w: spec.W };
    meta.colliders = spec.colliders.map((c) => ({ ...c }));
  }
  bridge.refreshMassProperties?.();
  return spec;
}
