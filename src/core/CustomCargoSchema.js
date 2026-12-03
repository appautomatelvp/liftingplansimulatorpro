// @purpose: Định nghĩa chuẩn JSON cho kiện hàng 3D ghép khối tham số (box, cylinder, ibeam, skid, frustum), bộ gắn tai cẩu padeye và hàm thuần tính tổng khối lượng, kích thước bao & Trọng tâm CoG thực (Physics Quarantine — không import DOM/Three.js)

export const PRIMITIVE_KINDS = Object.freeze(['box', 'cylinder', 'ibeam', 'skid', 'frustum']);
export const CARGO_MATERIAL_PRESETS = Object.freeze(['painted_steel', 'stainless_steel', 'timber', 'concrete']);
export const MAX_CARGO_BLOCKS = 32;
export const MAX_CARGO_LUGS = 16;

const clamp = (v, lo, hi, fb) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : fb;
};

const cleanHex = (c, fb = '#0369a1') => (/^#[0-9a-fA-F]{6}$/.test(String(c || '').trim()) ? String(c).trim().toLowerCase() : fb);

export function createDefaultCustomCargoDef(name = 'Industrial Pump Skid 3D') {
  return {
    schemaVersion: 1,
    name: String(name || 'Custom 3D Cargo').slice(0, 80),
    blocks: [
      { id: 'b1', label: 'Base Skid Frame', kind: 'skid', x: 0, y: 0.15, z: 0, sx: 6.0, sy: 0.30, sz: 2.4, rotYDeg: 0, massT: 3.5, material: 'painted_steel', color: '#334155' },
      { id: 'b2', label: 'Main Tank Vessel', kind: 'cylinder', x: -0.6, y: 1.25, z: 0, sx: 3.8, sy: 1.9, sz: 1.9, rotYDeg: 0, massT: 11.0, material: 'stainless_steel', color: '#cbd5e1' },
      { id: 'b3', label: 'Drive Control Cabinet', kind: 'box', x: 2.0, y: 1.15, z: 0, sx: 1.5, sy: 1.7, sz: 1.6, rotYDeg: 0, massT: 4.5, material: 'painted_steel', color: '#0369a1' }
    ],
    lugs: [
      { id: 'LP1', x: -2.7, y: 0.30, z: -1.1 },
      { id: 'LP2', x: 2.7, y: 0.30, z: -1.1 },
      { id: 'LP3', x: 2.7, y: 0.30, z: 1.1 },
      { id: 'LP4', x: -2.7, y: 0.30, z: 1.1 }
    ]
  };
}

export function validateCustomCargoDef(raw) {
  const src = raw && typeof raw === 'object' ? raw : createDefaultCustomCargoDef();
  const rawBlocks = Array.isArray(src.blocks) && src.blocks.length ? src.blocks : createDefaultCustomCargoDef().blocks;
  const blocks = rawBlocks.slice(0, MAX_CARGO_BLOCKS).map((b, idx) => ({
    id: String(b?.id || `b${idx + 1}`).slice(0, 24),
    label: String(b?.label || `Block ${idx + 1}`).trim().slice(0, 48),
    kind: PRIMITIVE_KINDS.includes(b?.kind) ? b.kind : 'box',
    x: clamp(b?.x, -15, 15, 0),
    y: clamp(b?.y, 0.05, 15, 1.0),
    z: clamp(b?.z, -10, 10, 0),
    sx: clamp(b?.sx, 0.15, 28, 2.0),
    sy: clamp(b?.sy, 0.10, 14, 1.5),
    sz: clamp(b?.sz, 0.15, 14, 1.8),
    rotYDeg: clamp(b?.rotYDeg, -180, 180, 0),
    massT: clamp(b?.massT, 0.05, 250, 2.0),
    material: CARGO_MATERIAL_PRESETS.includes(b?.material) ? b.material : 'painted_steel',
    color: cleanHex(b?.color, '#0369a1')
  }));

  const rawLugs = Array.isArray(src.lugs) && src.lugs.length >= 2 ? src.lugs : createDefaultCustomCargoDef().lugs;
  const lugs = rawLugs.slice(0, MAX_CARGO_LUGS).map((l, idx) => ({
    id: String(l?.id || `LP${idx + 1}`).slice(0, 16),
    x: clamp(l?.x, -15, 15, idx % 2 === 0 ? -2 : 2),
    y: clamp(l?.y, 0.05, 16, 1.5),
    z: clamp(l?.z, -10, 10, idx < 2 ? -1 : 1)
  }));

  return {
    schemaVersion: 1,
    name: String(src.name || 'Custom 3D Cargo').trim().slice(0, 80) || 'Custom 3D Cargo',
    blocks,
    lugs
  };
}

/**
 * Pure physics computation: calculates exact bounding envelope (L, W, H), total mass,
 * and mass-weighted Center of Gravity (CoG) relative to geometric center.
 */
export function computeCustomCargoMassAndCoG(rawDef) {
  const def = validateCustomCargoDef(rawDef);
  let totalMassT = 0;
  let sumMX = 0, sumMY = 0, sumMZ = 0;
  let minX = Infinity, maxX = -Infinity;
  let minY = Infinity, maxY = -Infinity;
  let minZ = Infinity, maxZ = -Infinity;

  for (const b of def.blocks) {
    const rad = (b.rotYDeg * Math.PI) / 180;
    const c = Math.abs(Math.cos(rad));
    const s = Math.abs(Math.sin(rad));
    const hx = (b.sx * c + b.sz * s) * 0.5;
    const hy = b.sy * 0.5;
    const hz = (b.sx * s + b.sz * c) * 0.5;

    minX = Math.min(minX, b.x - hx);
    maxX = Math.max(maxX, b.x + hx);
    minY = Math.min(minY, b.y - hy);
    maxY = Math.max(maxY, b.y + hy);
    minZ = Math.min(minZ, b.z - hz);
    maxZ = Math.max(maxZ, b.z + hz);

    totalMassT += b.massT;
    sumMX += b.massT * b.x;
    sumMY += b.massT * b.y;
    sumMZ += b.massT * b.z;
  }

  const L = Math.max(0.6, maxX - minX);
  const H = Math.max(0.4, maxY - minY);
  const W = Math.max(0.6, maxZ - minZ);
  const centerX = (minX + maxX) * 0.5;
  const centerY = (minY + maxY) * 0.5;
  const centerZ = (minZ + maxZ) * 0.5;

  const absCogX = totalMassT > 0 ? sumMX / totalMassT : centerX;
  const absCogY = totalMassT > 0 ? sumMY / totalMassT : centerY;
  const absCogZ = totalMassT > 0 ? sumMZ / totalMassT : centerZ;

  return {
    totalMassT: Math.round(totalMassT * 100) / 100,
    L: Math.round(L * 1000) / 1000,
    W: Math.round(W * 1000) / 1000,
    H: Math.round(H * 1000) / 1000,
    centerX,
    centerY,
    centerZ,
    minY,
    maxY,
    cogX: Math.round((absCogX - centerX) * 1000) / 1000,
    cogY: Math.round((absCogY - centerY) * 1000) / 1000,
    cogZ: Math.round((absCogZ - centerZ) * 1000) / 1000
  };
}

export function generateStandardLugPreset(stats, pattern = 'top4') {
  const halfL = Math.max(0.4, (stats.L || 4) * 0.44);
  const halfW = Math.max(0.3, (stats.W || 2) * 0.44);
  const topY = Math.max(0.2, stats.maxY || stats.H || 2);
  const botY = Math.max(0.15, (stats.minY || 0) + 0.25);

  if (pattern === 'pair2') {
    return [
      { id: 'LP1', x: -halfL, y: topY, z: 0 },
      { id: 'LP2', x: halfL, y: topY, z: 0 }
    ];
  }
  const y = pattern === 'bottom4' ? botY : topY;
  return [
    { id: 'LP1', x: -halfL, y, z: -halfW },
    { id: 'LP2', x: halfL, y, z: -halfW },
    { id: 'LP3', x: halfL, y, z: halfW },
    { id: 'LP4', x: -halfL, y, z: halfW }
  ];
}
