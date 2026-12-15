// @purpose: Schema & bộ kiểm định Hợp đồng Vật lý (Physics Contract) thuần SI (0 DOM, 0 Three.js) kèm hợp đồng chuẩn cho 7 loại Project Cargo (pipe, transformer, wooden_crate, car, coil, machinery, boat)
import { FRICTION_PAIR_TABLE } from './MaterialFrictionMatrix.js';

export const PHYSICS_CONTRACT_VERSION = '1.0.0';
export const ALLOWED_CONTRACT_MATERIALS = Object.freeze(['steel', 'concrete', 'wood', 'rubber', 'soil', 'cargo']);
export const MAX_COLLIDER_MESH_DEVIATION_RATIO = 0.05;

export function isFiniteVec3(v) {
  return Array.isArray(v) && v.length === 3 && v.every((n) => typeof n === 'number' && Number.isFinite(n));
}

export function validatePhysicsContract(contract) {
  const errors = [];
  if (!contract || typeof contract !== 'object') return { valid: false, errors: ['Contract must be an object'] };
  if (contract.version !== PHYSICS_CONTRACT_VERSION) errors.push(`Invalid version: ${contract.version}`);
  if (typeof contract.hash !== 'string' || contract.hash.length < 8) errors.push('Missing valid sha256/content hash');
  if (typeof contract.assetId !== 'string' || !contract.assetId.trim()) errors.push('Missing assetId');
  if (!(typeof contract.massKg === 'number' && Number.isFinite(contract.massKg) && contract.massKg > 0)) errors.push(`Invalid massKg: ${contract.massKg}`);

  const d = contract.dims;
  if (!d || !(d.L > 0 && d.W > 0 && d.H > 0) || !Number.isFinite(d.L + d.W + d.H)) {
    errors.push('Invalid dims {L, W, H}');
  }
  if (!ALLOWED_CONTRACT_MATERIALS.includes(contract.material)) errors.push(`Invalid material: ${contract.material}`);
  if (!isFiniteVec3(contract.centerOfMass)) {
    errors.push('centerOfMass must be finite [x,y,z]');
  } else if (d && d.L > 0) {
    const [cx, cy, cz] = contract.centerOfMass;
    const minY = contract.originMode === 'ground_zero' ? -0.05 : (-d.H * 0.55);
    const maxY = contract.originMode === 'ground_zero' ? (d.H * 1.05) : (d.H * 0.55);
    if (Math.abs(cx) > d.L * 0.55 || cy < minY || cy > maxY || Math.abs(cz) > d.W * 0.55) {
      errors.push(`centerOfMass [${cx},${cy},${cz}] outside dims L=${d.L}, W=${d.W}, H=${d.H}`);
    }
  }

  if (!Array.isArray(contract.colliderParts) || contract.colliderParts.length === 0) {
    errors.push('colliderParts must be a non-empty array');
  } else {
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity, minZ = Infinity, maxZ = -Infinity;
    for (let i = 0; i < contract.colliderParts.length; i++) {
      const p = contract.colliderParts[i];
      if (!p?.partId || !p?.nodeName || p.shape !== 'box') errors.push(`colliderParts[${i}] missing partId/nodeName/shape=box`);
      if (!isFiniteVec3(p?.center) || !isFiniteVec3(p?.halfExtents)) {
        errors.push(`colliderParts[${i}] invalid center/halfExtents`);
      } else {
        const [hx, hy, hz] = p.halfExtents;
        if (hx <= 0.002 || hy <= 0.002 || hz <= 0.002) errors.push(`colliderParts[${i}] degenerate halfExtents`);
        minX = Math.min(minX, p.center[0] - hx); maxX = Math.max(maxX, p.center[0] + hx);
        minY = Math.min(minY, p.center[1] - hy); maxY = Math.max(maxY, p.center[1] + hy);
        minZ = Math.min(minZ, p.center[2] - hz); maxZ = Math.max(maxZ, p.center[2] + hz);
      }
    }
    if (d && Number.isFinite(minX)) {
      const colDims = [maxX - minX, maxY - minY, maxZ - minZ];
      const meshDims = [d.L, d.H, d.W];
      const axisNames = ['L(X)', 'H(Y)', 'W(Z)'];
      for (let k = 0; k < 3; k++) {
        const err = Math.abs(colDims[k] - meshDims[k]) / Math.max(0.1, meshDims[k]);
        if (err > MAX_COLLIDER_MESH_DEVIATION_RATIO) {
          errors.push(`Collider envelope ${axisNames[k]}=${colDims[k].toFixed(3)}m deviates ${(err * 100).toFixed(1)}% (>5%) from mesh ${meshDims[k].toFixed(3)}m`);
        }
      }
    }
  }

  if (!Array.isArray(contract.jointPorts)) errors.push('jointPorts must be an array');
  if (!(typeof contract.breakThresholdN === 'number' && contract.breakThresholdN > 0)) errors.push('Invalid breakThresholdN');
  if (!contract.destructibleProfile || typeof contract.destructibleProfile.mode !== 'string') errors.push('Missing destructibleProfile');
  return { valid: errors.length === 0, errors };
}

function makeProjectContract({ assetId, label, massKg, L, W, H, material, breakThresholdN, destructibleMode, yieldMpa, debrisKind, parts }) {
  const pair = FRICTION_PAIR_TABLE[`${material}::concrete`] || FRICTION_PAIR_TABLE['steel::concrete'];
  return Object.freeze({
    version: PHYSICS_CONTRACT_VERSION,
    hash: `project-v1-${assetId}-${Math.round(L * 100)}x${Math.round(W * 100)}x${Math.round(H * 100)}`,
    assetId,
    category: 'project_cargo',
    label,
    originMode: 'center',
    massKg,
    dims: { L, W, H },
    centerOfMass: [0, 0, 0],
    material,
    frictionDry: pair.dry,
    frictionWet: pair.wet,
    restitution: pair.restitution,
    colliderParts: parts,
    jointPorts: [
      { portId: 'LP1', type: 'PADEYE_LIFT_POINT', localPos: [+L * 0.38, +H * 0.5, +W * 0.42], nodeName: 'cargo_root' },
      { portId: 'LP2', type: 'PADEYE_LIFT_POINT', localPos: [+L * 0.38, +H * 0.5, -W * 0.42], nodeName: 'cargo_root' },
      { portId: 'LP3', type: 'PADEYE_LIFT_POINT', localPos: [-L * 0.38, +H * 0.5, +W * 0.42], nodeName: 'cargo_root' },
      { portId: 'LP4', type: 'PADEYE_LIFT_POINT', localPos: [-L * 0.38, +H * 0.5, -W * 0.42], nodeName: 'cargo_root' }
    ],
    breakThresholdN,
    destructibleProfile: { mode: destructibleMode, yieldMpa, debrisKind }
  });
}

export const PROJECT_CARGO_CONTRACTS = Object.freeze({
  pipe: makeProjectContract({
    assetId: 'pipe', label: 'Offshore Steel Line Pipe', massKg: 18000, L: 11.8, W: 0.90, H: 0.90,
    material: 'steel', breakThresholdN: 450000, destructibleMode: 'dent_only', yieldMpa: 235, debrisKind: 'none',
    parts: [
      { partId: 'pipe_horiz', nodeName: 'pipe_body', role: 'hull', shape: 'box', center: [0, 0, 0], halfExtents: [5.9, 0.36, 0.45], movable: false },
      { partId: 'pipe_vert', nodeName: 'pipe_body', role: 'hull', shape: 'box', center: [0, 0, 0], halfExtents: [5.9, 0.45, 0.36], movable: false }
    ]
  }),
  transformer: makeProjectContract({
    assetId: 'transformer', label: '3-Phase OOG Transformer', massKg: 32000, L: 5.4, W: 2.35, H: 2.75,
    material: 'steel', breakThresholdN: 320000, destructibleMode: 'fragile_bushings', yieldMpa: 180, debrisKind: 'ceramic_bushing',
    parts: [
      { partId: 'tx_skid', nodeName: 'transformer_skid', role: 'base', shape: 'box', center: [0, -1.21, 0], halfExtents: [2.7, 0.165, 1.175], movable: false },
      { partId: 'tx_tank', nodeName: 'transformer_tank', role: 'hull', shape: 'box', center: [0, -0.15, 0], halfExtents: [2.2, 0.90, 1.05], movable: false },
      { partId: 'tx_bushings', nodeName: 'transformer_bushings', role: 'fragile', shape: 'box', center: [0, 1.06, 0], halfExtents: [1.6, 0.315, 0.72], movable: false }
    ]
  }),
  wooden_crate: makeProjectContract({
    assetId: 'wooden_crate', label: 'Timber-Crated Industrial Machinery', massKg: 19000, L: 5.8, W: 2.30, H: 2.40,
    material: 'wood', breakThresholdN: 35000, destructibleMode: 'wooden_crate_shatter', yieldMpa: 45, debrisKind: 'wood_planks',
    parts: [
      { partId: 'crate_skid', nodeName: 'bottom_skid_pallet', role: 'base', shape: 'box', center: [0, -1.08, 0], halfExtents: [2.9, 0.12, 1.15], movable: false },
      { partId: 'crate_hull', nodeName: 'crate_walls_assembly', role: 'breakable_shell', shape: 'box', center: [0, 0.12, 0], halfExtents: [2.9, 1.08, 1.15], movable: true }
    ]
  }),
  car: makeProjectContract({
    assetId: 'car', label: 'Project Utility Vehicle', massKg: 2600, L: 4.8, W: 1.95, H: 1.75,
    material: 'rubber', breakThresholdN: 65000, destructibleMode: 'dent_only', yieldMpa: 180, debrisKind: 'none',
    parts: [
      { partId: 'car_chassis', nodeName: 'vehicle_chassis', role: 'base', shape: 'box', center: [0, -0.35, 0], halfExtents: [2.4, 0.525, 0.975], movable: false },
      { partId: 'car_cabin', nodeName: 'vehicle_cabin', role: 'hull', shape: 'box', center: [-0.2, 0.50, 0], halfExtents: [1.35, 0.375, 0.85], movable: false }
    ]
  }),
  coil: makeProjectContract({
    assetId: 'coil', label: 'Hot-Rolled Steel Coil', massKg: 24000, L: 2.4, W: 2.10, H: 2.10,
    material: 'steel', breakThresholdN: 600000, destructibleMode: 'rigid', yieldMpa: 450, debrisKind: 'none',
    parts: [
      { partId: 'coil_core', nodeName: 'steel_coil_mesh', role: 'hull', shape: 'box', center: [0, 0, 0], halfExtents: [1.2, 1.05, 1.05], movable: false }
    ]
  }),
  machinery: makeProjectContract({
    assetId: 'machinery', label: 'Industrial Skid Machinery', massKg: 22000, L: 6.2, W: 2.25, H: 2.55,
    material: 'steel', breakThresholdN: 280000, destructibleMode: 'dent_only', yieldMpa: 235, debrisKind: 'none',
    parts: [
      { partId: 'mach_skid', nodeName: 'machinery_skid', role: 'base', shape: 'box', center: [0, -1.10, 0], halfExtents: [3.1, 0.175, 1.125], movable: false },
      { partId: 'mach_body', nodeName: 'machinery_enclosure', role: 'hull', shape: 'box', center: [0, 0.175, 0], halfExtents: [2.95, 1.10, 1.08], movable: false }
    ]
  }),
  boat: makeProjectContract({
    assetId: 'boat', label: 'Harbor Workboat Hull', massKg: 14500, L: 9.2, W: 2.85, H: 2.60,
    material: 'cargo', breakThresholdN: 140000, destructibleMode: 'dent_only', yieldMpa: 120, debrisKind: 'none',
    parts: [
      { partId: 'boat_hull', nodeName: 'boat_hull', role: 'base', shape: 'box', center: [0, -0.52, 0], halfExtents: [4.6, 0.78, 1.425], movable: false },
      { partId: 'boat_cabin', nodeName: 'boat_cabin', role: 'hull', shape: 'box', center: [-0.5, 0.65, 0], halfExtents: [2.2, 0.65, 1.05], movable: false }
    ]
  })
});

const PROJECT_ALIASES = Object.freeze({
  steel_pipe: 'pipe', crate: 'wooden_crate', machinery_crate: 'wooden_crate',
  steel_coil: 'coil', generator_skid: 'machinery', vehicle: 'car'
});

export function getProjectCargoContract(cargoType) {
  const key = String(cargoType || '').toLowerCase().trim();
  return PROJECT_CARGO_CONTRACTS[key] || PROJECT_CARGO_CONTRACTS[PROJECT_ALIASES[key]] || null;
}
