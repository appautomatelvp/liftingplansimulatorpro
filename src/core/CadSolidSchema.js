// @purpose: Lõi dữ liệu tham số chuẩn SI cho Visual 3D CAD Studio (10+ hình khối, khối đùn 2D Extrude, tổng tải trọng chung 3B, tính CoG theo thể tích, Undo/Redo 50 bước, nhân bản/gương đối xứng — cách ly tuyệt đối khỏi DOM/Three.js)
export const CAD_SHAPES = Object.freeze([
  'box', 'cylinder', 'sphere', 'frustum', 'torus',
  'ibeam', 'skid', 'pipe_hollow', 'wedge', 'extrude_2d'
]);

export const CAD_MATERIALS = Object.freeze([
  'painted_steel', 'stainless', 'aluminum', 'wood', 'concrete', 'rubber'
]);

export const CAD_SHAPE_CATALOG = Object.freeze([
  { id: 'box', icon: '📦', labelVi: 'Khối Hộp', labelEn: 'Box', dims: { l: 2.4, w: 1.6, h: 1.4 }, color: '#3b82f6' },
  { id: 'cylinder', icon: '🛢️', labelVi: 'Hình Trụ / Bồn', labelEn: 'Cylinder', dims: { l: 3.0, w: 1.4, h: 1.4 }, color: '#64748b' },
  { id: 'sphere', icon: '⚪', labelVi: 'Hình Cầu', labelEn: 'Sphere', dims: { l: 1.6, w: 1.6, h: 1.6 }, color: '#94a3b8' },
  { id: 'frustum', icon: '🔺', labelVi: 'Nón / Phễu', labelEn: 'Cone / Frustum', dims: { l: 1.6, w: 1.6, h: 1.8 }, color: '#eab308' },
  { id: 'torus', icon: '⭕', labelVi: 'Vòng / Bích', labelEn: 'Torus Ring', dims: { l: 1.8, w: 1.8, h: 0.45 }, color: '#f97316' },
  { id: 'ibeam', icon: '🔩', labelVi: 'Dầm Chữ I', labelEn: 'I-Beam', dims: { l: 4.0, w: 0.4, h: 0.5 }, color: '#f59e0b' },
  { id: 'skid', icon: '🏗️', labelVi: 'Khung Đế Skid', labelEn: 'Steel Skid', dims: { l: 4.5, w: 2.2, h: 0.35 }, color: '#334155' },
  { id: 'pipe_hollow', icon: '🧪', labelVi: 'Ống Rỗng', labelEn: 'Hollow Pipe', dims: { l: 4.0, w: 1.2, h: 1.2 }, color: '#0ea5e9' },
  { id: 'wedge', icon: '📐', labelVi: 'Khối Vát Chêm', labelEn: 'Wedge', dims: { l: 2.4, w: 1.6, h: 1.2 }, color: '#10b981' }
]);

const clamp = (v, lo, hi, fb) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : fb;
};

export function sanitizeHexColor(raw, fb = '#3b82f6') {
  const s = String(raw || '').trim();
  return /^#[0-9a-fA-F]{6}$/.test(s) ? s.toLowerCase() : fb;
}

export function polygonArea2D(pts) {
  if (!Array.isArray(pts) || pts.length < 3) return 0;
  let sum = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    sum += (a.x * b.y - b.x * a.y);
  }
  return Math.abs(sum) * 0.5;
}

export function estimateBlockVolumeM3(block) {
  const { l, w, h } = block.dims;
  switch (block.shape) {
    case 'cylinder': return Math.PI * (w * 0.5) * (h * 0.5) * l;
    case 'pipe_hollow': return Math.PI * (w * 0.5) * (h * 0.5) * l * 0.45;
    case 'sphere': return (4 / 3) * Math.PI * (l * 0.5) * (w * 0.5) * (h * 0.5);
    case 'frustum': return (Math.PI / 3) * h * ((l * 0.5) ** 2 + (l * 0.5) * (l * 0.25) + (l * 0.25) ** 2);
    case 'torus': return Math.max(0.05, l * w * h * 0.35);
    case 'wedge': return l * w * h * 0.5;
    case 'ibeam': return l * w * h * 0.32;
    case 'skid': return l * w * h * 0.42;
    case 'extrude_2d': return Math.max(0.05, polygonArea2D(block.profile2d) * clamp(block.depth ?? h, 0.05, 20, h));
    default: return l * w * h;
  }
}

export function normalizeCadBlock(raw, idx = 0) {
  const shape = CAD_SHAPES.includes(raw?.shape) ? raw.shape : 'box';
  const l = clamp(raw?.dims?.l, 0.1, 30, 2.0);
  const w = clamp(raw?.dims?.w, 0.1, 15, 1.5);
  const h = clamp(raw?.dims?.h, 0.1, 15, 1.2);
  const profile2d = shape === 'extrude_2d' && Array.isArray(raw?.profile2d) && raw.profile2d.length >= 3
    ? raw.profile2d.slice(0, 32).map((p) => ({ x: +clamp(p?.x, -15, 15, 0).toFixed(3), y: +clamp(p?.y, -15, 15, 0).toFixed(3) }))
    : null;
  return {
    id: String(raw?.id || `part_${idx + 1}`).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 32) || `part_${idx + 1}`,
    name: String(raw?.name || `${shape}_${idx + 1}`).trim().slice(0, 48),
    shape,
    dims: { l: +l.toFixed(3), w: +w.toFixed(3), h: +h.toFixed(3) },
    pos: {
      x: +clamp(raw?.pos?.x, -20, 20, 0).toFixed(3),
      y: +clamp(raw?.pos?.y, -2, 20, h * 0.5).toFixed(3),
      z: +clamp(raw?.pos?.z, -20, 20, 0).toFixed(3)
    },
    rotDeg: {
      x: +clamp(raw?.rotDeg?.x, -180, 180, 0).toFixed(1),
      y: +clamp(raw?.rotDeg?.y, -180, 180, 0).toFixed(1),
      z: +clamp(raw?.rotDeg?.z, -180, 180, 0).toFixed(1)
    },
    material: CAD_MATERIALS.includes(raw?.material) ? raw.material : 'painted_steel',
    color: sanitizeHexColor(raw?.color, '#3b82f6'),
    structuralGrade: ['fragile', 'thin_shell', 'medium_frame', 'structural'].includes(raw?.structuralGrade) ? raw.structuralGrade : 'structural',
    breakForceT: Number.isFinite(Number(raw?.breakForceT)) && Number(raw?.breakForceT) > 0
      ? +clamp(raw.breakForceT, 0.02, 500, 60).toFixed(3)
      : (raw?.structuralGrade === 'fragile' ? 0.12 : (raw?.structuralGrade === 'thin_shell' ? 1.2 : (raw?.structuralGrade === 'medium_frame' ? 5.0 : 60))),
    visible: raw?.visible !== false,
    profile2d,
    depth: shape === 'extrude_2d' ? +clamp(raw?.depth ?? h, 0.08, 15, h).toFixed(3) : null,
    bevel: shape === 'extrude_2d' ? +clamp(raw?.bevel ?? 0.03, 0, 0.25, 0.03).toFixed(3) : null
  };
}

export function normalizeCadSolidDef(raw) {
  const blocksRaw = Array.isArray(raw?.blocks) && raw.blocks.length ? raw.blocks.slice(0, 40) : [
    { id: 'base_skid', name: 'Steel Skid', shape: 'skid', dims: { l: 4.4, w: 2.2, h: 0.35 }, pos: { x: 0, y: 0.175, z: 0 }, color: '#334155' },
    { id: 'main_body', name: 'Equipment Body', shape: 'box', dims: { l: 3.2, w: 1.8, h: 1.9 }, pos: { x: 0, y: 1.3, z: 0 }, color: '#2563eb' }
  ];
  const blocks = blocksRaw.map((b, i) => normalizeCadBlock(b, i));
  const legacyMassSum = blocksRaw.reduce((s, b) => s + (Number(b?.massT) > 0 ? Number(b.massT) : 0), 0);
  const totalWeightT = +clamp(raw?.totalWeightT ?? (legacyMassSum > 0 ? legacyMassSum : 20), 0.2, 500, 20).toFixed(2);
  const padeyesRaw = Array.isArray(raw?.padeyes) ? raw.padeyes.slice(0, 12) : [];
  const padeyes = padeyesRaw.map((p, i) => ({
    id: String(p?.id || `lp_${i + 1}`).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 24) || `lp_${i + 1}`,
    label: String(p?.label || `LP${i + 1}`).slice(0, 12),
    pos: {
      x: +clamp(p?.pos?.x, -20, 20, 0).toFixed(3),
      y: +clamp(p?.pos?.y, 0, 20, 1).toFixed(3),
      z: +clamp(p?.pos?.z, -20, 20, 0).toFixed(3)
    },
    normal: {
      x: +clamp(p?.normal?.x, -1, 1, 0).toFixed(3),
      y: +clamp(p?.normal?.y, -1, 1, 1).toFixed(3),
      z: +clamp(p?.normal?.z, -1, 1, 0).toFixed(3)
    }
  }));
  return {
    schemaVersion: 2,
    name: String(raw?.name || 'Custom 3D Cargo').trim().slice(0, 80) || 'Custom 3D Cargo',
    totalWeightT,
    blocks,
    padeyes
  };
}

export function computeCadSolidStats(rawDef) {
  const def = normalizeCadSolidDef(rawDef);
  const active = def.blocks.filter((b) => b.visible);
  const list = active.length ? active : def.blocks;
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity, minZ = Infinity, maxZ = -Infinity;
  let volSum = 0, vx = 0, vy = 0, vz = 0;

  for (const b of list) {
    const hx = b.dims.l * 0.5, hy = (b.shape === 'extrude_2d' ? (b.depth || b.dims.h) : b.dims.h) * 0.5, hz = b.dims.w * 0.5;
    minX = Math.min(minX, b.pos.x - hx); maxX = Math.max(maxX, b.pos.x + hx);
    minY = Math.min(minY, b.pos.y - hy); maxY = Math.max(maxY, b.pos.y + hy);
    minZ = Math.min(minZ, b.pos.z - hz); maxZ = Math.max(maxZ, b.pos.z + hz);
    const v = Math.max(0.01, estimateBlockVolumeM3(b));
    volSum += v;
    vx += b.pos.x * v; vy += b.pos.y * v; vz += b.pos.z * v;
  }
  const L = +Math.max(0.5, maxX - minX).toFixed(3);
  const W = +Math.max(0.4, maxZ - minZ).toFixed(3);
  const H = +Math.max(0.3, maxY - minY).toFixed(3);
  const cx = (minX + maxX) * 0.5, cy = (minY + maxY) * 0.5, cz = (minZ + maxZ) * 0.5;
  return {
    totalMassT: def.totalWeightT,
    totalVolumeM3: +volSum.toFixed(2),
    L, W, H,
    center: { x: +cx.toFixed(3), y: +cy.toFixed(3), z: +cz.toFixed(3) },
    cogWorld: { x: +(vx / volSum).toFixed(3), y: +(vy / volSum).toFixed(3), z: +(vz / volSum).toFixed(3) },
    cogX: +((vx / volSum) - cx).toFixed(3),
    cogY: +((vy / volSum) - cy).toFixed(3),
    cogZ: +((vz / volSum) - cz).toFixed(3),
    blockCount: list.length,
    lugCount: def.padeyes.length
  };
}

export function autoGenerateFourCornerPadeyes(rawDef, elevMode = 'top') {
  const def = normalizeCadSolidDef(rawDef);
  const s = computeCadSolidStats(def);
  const dx = +(s.L * 0.42).toFixed(3);
  const dz = +(s.W * 0.42).toFixed(3);
  const y = elevMode === 'bottom' ? +(s.center.y - s.H * 0.5 + 0.25).toFixed(3) : +(s.center.y + s.H * 0.5).toFixed(3);
  const padeyes = [
    { id: 'lp_1', label: 'LP1', pos: { x: +(s.center.x + dx).toFixed(3), y, z: +(s.center.z + dz).toFixed(3) }, normal: { x: 0, y: 1, z: 0 } },
    { id: 'lp_2', label: 'LP2', pos: { x: +(s.center.x + dx).toFixed(3), y, z: +(s.center.z - dz).toFixed(3) }, normal: { x: 0, y: 1, z: 0 } },
    { id: 'lp_3', label: 'LP3', pos: { x: +(s.center.x - dx).toFixed(3), y, z: +(s.center.z + dz).toFixed(3) }, normal: { x: 0, y: 1, z: 0 } },
    { id: 'lp_4', label: 'LP4', pos: { x: +(s.center.x - dx).toFixed(3), y, z: +(s.center.z - dz).toFixed(3) }, normal: { x: 0, y: 1, z: 0 } }
  ];
  return { ...def, padeyes };
}

export function duplicateCadBlock(def, blockId) {
  const src = def.blocks.find((b) => b.id === blockId);
  if (!src || def.blocks.length >= 40) return def;
  const copy = normalizeCadBlock({ ...src, id: `part_${Date.now().toString(36).slice(-4)}`, name: `${src.name} copy`, pos: { ...src.pos, x: src.pos.x + 0.6 } }, def.blocks.length);
  return { ...def, blocks: [...def.blocks, copy] };
}

export function mirrorCadBlock(def, blockId, axis = 'x') {
  const src = def.blocks.find((b) => b.id === blockId);
  if (!src || def.blocks.length >= 40) return def;
  const pos = { ...src.pos };
  if (axis === 'z') pos.z = -pos.z || 0.8;
  else pos.x = -pos.x || 0.8;
  const copy = normalizeCadBlock({ ...src, id: `mir_${Date.now().toString(36).slice(-4)}`, name: `${src.name} (${axis.toUpperCase()})`, pos }, def.blocks.length);
  return { ...def, blocks: [...def.blocks, copy] };
}

export function snapCadBlockToFloor(def, blockId) {
  return {
    ...def,
    blocks: def.blocks.map((b) => {
      if (b.id !== blockId) return b;
      const h = b.shape === 'extrude_2d' ? (b.depth || b.dims.h) : b.dims.h;
      return { ...b, pos: { ...b.pos, y: +(h * 0.5).toFixed(3) } };
    })
  };
}

export function createCadHistory(initialDef, maxSteps = 50) {
  let stack = [JSON.stringify(normalizeCadSolidDef(initialDef))];
  let idx = 0;
  return {
    push(nextDef) {
      const snap = JSON.stringify(normalizeCadSolidDef(nextDef));
      if (snap === stack[idx]) return;
      stack = stack.slice(0, idx + 1);
      stack.push(snap);
      if (stack.length > maxSteps) stack.shift();
      idx = stack.length - 1;
    },
    undo() { if (idx <= 0) return null; idx -= 1; return JSON.parse(stack[idx]); },
    redo() { if (idx >= stack.length - 1) return null; idx += 1; return JSON.parse(stack[idx]); },
    canUndo: () => idx > 0,
    canRedo: () => idx < stack.length - 1
  };
}

export function buildCadStarterPreset(presetId = 'pump_skid') {
  if (presetId === 'transformer') {
    return autoGenerateFourCornerPadeyes(normalizeCadSolidDef({
      name: 'Power Transformer 55t', totalWeightT: 55,
      blocks: [
        { id: 'skid', name: 'Base Skid', shape: 'skid', dims: { l: 5.2, w: 2.8, h: 0.35 }, pos: { x: 0, y: 0.175, z: 0 }, color: '#334155' },
        { id: 'tank', name: 'Main Tank', shape: 'box', dims: { l: 3.6, w: 2.0, h: 2.4 }, pos: { x: 0, y: 1.55, z: 0 }, color: '#475569' },
        { id: 'cons', name: 'Conservator', shape: 'cylinder', dims: { l: 2.6, w: 0.8, h: 0.8 }, pos: { x: 0.4, y: 3.15, z: 0 }, color: '#64748b' },
        { id: 'rad1', name: 'Radiator L', shape: 'box', dims: { l: 2.6, w: 0.45, h: 1.8 }, pos: { x: 0, y: 1.5, z: 1.25 }, color: '#1e293b' },
        { id: 'rad2', name: 'Radiator R', shape: 'box', dims: { l: 2.6, w: 0.45, h: 1.8 }, pos: { x: 0, y: 1.5, z: -1.25 }, color: '#1e293b' }
      ]
    }), 'bottom');
  }
  if (presetId === 'vessel') {
    return autoGenerateFourCornerPadeyes(normalizeCadSolidDef({
      name: 'Horizontal Vessel 32t', totalWeightT: 32,
      blocks: [
        { id: 's1', name: 'Saddle A', shape: 'wedge', dims: { l: 0.6, w: 2.0, h: 0.7 }, pos: { x: -2.6, y: 0.35, z: 0 }, color: '#334155' },
        { id: 's2', name: 'Saddle B', shape: 'wedge', dims: { l: 0.6, w: 2.0, h: 0.7 }, pos: { x: 2.6, y: 0.35, z: 0 }, color: '#334155' },
        { id: 'shell', name: 'Vessel Shell', shape: 'cylinder', dims: { l: 7.4, w: 2.1, h: 2.1 }, pos: { x: 0, y: 1.55, z: 0 }, material: 'stainless', color: '#cbd5e1' },
        { id: 'dom1', name: 'Head A', shape: 'sphere', dims: { l: 1.2, w: 2.05, h: 2.05 }, pos: { x: -3.7, y: 1.55, z: 0 }, material: 'stainless', color: '#cbd5e1' },
        { id: 'dom2', name: 'Head B', shape: 'sphere', dims: { l: 1.2, w: 2.05, h: 2.05 }, pos: { x: 3.7, y: 1.55, z: 0 }, material: 'stainless', color: '#cbd5e1' }
      ]
    }), 'top');
  }
  return autoGenerateFourCornerPadeyes(normalizeCadSolidDef({
    name: 'Pump Skid Module 18t', totalWeightT: 18,
    blocks: [
      { id: 'skid', name: 'Steel Skid', shape: 'skid', dims: { l: 4.8, w: 2.2, h: 0.35 }, pos: { x: 0, y: 0.175, z: 0 }, color: '#334155' },
      { id: 'motor', name: 'Drive Motor', shape: 'cylinder', dims: { l: 1.9, w: 1.25, h: 1.25 }, pos: { x: -1.0, y: 0.975, z: 0 }, color: '#2563eb' },
      { id: 'panel', name: 'Control Cabinet', shape: 'box', dims: { l: 1.2, w: 1.6, h: 1.85 }, pos: { x: 1.35, y: 1.275, z: 0 }, color: '#eab308' }
    ]
  }), 'bottom');
}
