// @purpose: Script nướng Compound-Box Colliders offline theo từng node động từ 99 file .glb thật (46 Container ISO, 18 Đầu kéo, 32 Rơ-moóc, 3 OHF) -> src/content/physics_contracts/*.json
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { ISO_CONTAINER_CATALOG, listAll46GlbUrls } from '../src/core/IsoContainerCatalog.js';
import { TRACTOR_SPECS_V5, TRAILER_SPECS_V5 } from '../src/core/generated_transport_specs.js';
import { OHF_CATALOG } from '../src/core/OhfSpecs.js';
import { resolveTractorRealMassKg, resolveTrailerRealMassKg } from '../src/core/TransportPhysicsProfile.js';
import { PHYSICS_CONTRACT_VERSION, PROJECT_CARGO_CONTRACTS, validatePhysicsContract } from '../src/core/PhysicsContractSchema.js';
import { buildMultiPartFleetFallback } from './bake_fleet_parts_helper.mjs';

const ROOT = process.cwd();
const OUT_DIR = path.join(ROOT, 'src', 'content', 'physics_contracts');
const r3 = (v) => Number(v.toFixed(4));

function mul4(a, b) {
  const o = new Float64Array(16);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) {
    o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
  }
  return o;
}

function nodeLocalMat(n) {
  if (Array.isArray(n.matrix) && n.matrix.length === 16) return Float64Array.from(n.matrix);
  const [tx, ty, tz] = n.translation || [0, 0, 0];
  const [qx, qy, qz, qw] = n.rotation || [0, 0, 0, 1];
  const [sx, sy, sz] = n.scale || [1, 1, 1];
  const x2 = qx + qx, y2 = qy + qy, z2 = qz + qz;
  const xx = qx * x2, xy = qx * y2, xz = qx * z2, yy = qy * y2, yz = qy * z2, zz = qz * z2;
  const wx = qw * x2, wy = qw * y2, wz = qw * z2;
  return Float64Array.from([
    (1 - (yy + zz)) * sx, (xy + wz) * sx, (xz - wy) * sx, 0,
    (xy - wz) * sy, (1 - (xx + zz)) * sy, (yz + wx) * sy, 0,
    (xz + wy) * sz, (yz - wx) * sz, (1 - (xx + yy)) * sz, 0,
    tx, ty, tz, 1
  ]);
}

function parseGlbNodes(filePath) {
  const buf = fs.readFileSync(filePath);
  const hash = crypto.createHash('sha256').update(buf).digest('hex').slice(0, 16);
  const chunkLen = buf.readUInt32LE(12);
  const json = JSON.parse(buf.subarray(20, 20 + chunkLen).toString('utf8'));
  const nodes = json.nodes || [], meshes = json.meshes || [], accessors = json.accessors || [], mats = json.materials || [];
  const parentOf = new Map();
  nodes.forEach((n, idx) => (n.children || []).forEach((ch) => parentOf.set(ch, idx)));
  const roots = nodes.map((_, i) => i).filter((i) => !parentOf.has(i));
  const idMat = Float64Array.from([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
  const nodeBoxes = [];

  const visit = (idx, pMat) => {
    const n = nodes[idx];
    if (!n) return;
    const wMat = mul4(pMat, nodeLocalMat(n));
    if (n.mesh !== undefined && meshes[n.mesh]) {
      const m = meshes[n.mesh];
      let min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
      let matNames = [];
      for (const prim of (m.primitives || [])) {
        const acc = accessors[prim.attributes?.POSITION];
        if (!acc?.min || !acc?.max) continue;
        if (prim.material !== undefined && mats[prim.material]?.name) matNames.push(mats[prim.material].name);
        for (const bx of [acc.min[0], acc.max[0]]) for (const by of [acc.min[1], acc.max[1]]) for (const bz of [acc.min[2], acc.max[2]]) {
          const wx = wMat[0] * bx + wMat[4] * by + wMat[8] * bz + wMat[12];
          const wy = wMat[1] * bx + wMat[5] * by + wMat[9] * bz + wMat[13];
          const wz = wMat[2] * bx + wMat[6] * by + wMat[10] * bz + wMat[14];
          if (wx < min[0]) min[0] = wx; if (wx > max[0]) max[0] = wx;
          if (wy < min[1]) min[1] = wy; if (wy > max[1]) max[1] = wy;
          if (wz < min[2]) min[2] = wz; if (wz > max[2]) max[2] = wz;
        }
      }
      if (Number.isFinite(min[0])) {
        nodeBoxes.push({ name: n.name || m.name || `node_${idx}`, min, max, matNames });
      }
    }
    for (const ch of (n.children || [])) visit(ch, wMat);
  };
  roots.forEach((r) => visit(r, idMat));
  return { hash, nodeBoxes };
}

function mergeBounds(list) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const b of list) {
    for (let k = 0; k < 3; k++) { if (b.min[k] < min[k]) min[k] = b.min[k]; if (b.max[k] > max[k]) max[k] = b.max[k]; }
  }
  return { min, max };
}

function toLocalBoxPart({ partId, nodeName, role, min, max, shift, rotYNeg90 = false, movable = false }) {
  const x0 = min[0] - shift[0], x1 = max[0] - shift[0];
  const y0 = min[1] - shift[1], y1 = max[1] - shift[1];
  const z0 = min[2] - shift[2], z1 = max[2] - shift[2];
  const c0 = rotYNeg90 ? [-(z0 + z1) * 0.5, (y0 + y1) * 0.5, (x0 + x1) * 0.5] : [(x0 + x1) * 0.5, (y0 + y1) * 0.5, (z0 + z1) * 0.5];
  const h0 = rotYNeg90 ? [Math.abs(z1 - z0) * 0.5, Math.abs(y1 - y0) * 0.5, Math.abs(x1 - x0) * 0.5] : [Math.abs(x1 - x0) * 0.5, Math.abs(y1 - y0) * 0.5, Math.abs(z1 - z0) * 0.5];
  return {
    partId, nodeName, role, shape: 'box',
    center: [r3(c0[0]), r3(c0[1]), r3(c0[2])],
    halfExtents: [r3(Math.max(0.01, h0[0])), r3(Math.max(0.01, h0[1])), r3(Math.max(0.01, h0[2]))],
    movable
  };
}

function classifyVehicleRole(name, kind) {
  const s = String(name || '').toLowerCase();
  if (/wheel|tire|tyre|axle|rim|hub|bogie/.test(s)) return { role: 'wheels', movable: true };
  if (/tipper|ram|piston|hydraul|dump_body/.test(s)) return { role: 'tipper_frame', movable: true };
  if (/gooseneck|neck|kingpin/.test(s)) return { role: 'gooseneck', movable: false };
  if (/cab|cabin|hood|bumper|grille|mirror/.test(s)) return { role: 'cab', movable: false };
  if (/ramp|tailgate|gate/.test(s)) return { role: 'ramps', movable: true };
  if (/headboard|bulkhead|front_wall/.test(s)) return { role: 'headboard', movable: false };
  if (/landing|leg|support/.test(s)) return { role: 'landing_gear', movable: false };
  if (/bolster|twistlock|deck|bed|platform|floor/.test(s)) return { role: 'deck_bolsters', movable: false };
  return { role: kind === 'tractor' ? 'chassis' : 'deck_bolsters', movable: false };
}

function bakeGroupedParts(nodeBoxes, shift, { kind, rotYNeg90 }) {
  const buckets = new Map();
  for (const nb of nodeBoxes) {
    let role = 'hull', movable = false;
    if (kind === 'container') {
      const s = nb.name.toLowerCase();
      if (/door_l|left_door/.test(s)) { role = 'door_left'; movable = true; }
      else if (/door_r|right_door/.test(s)) { role = 'door_right'; movable = true; }
      else if (/wall_l|wall_front|end_wall_1|bulkhead_l/.test(s)) { role = 'end_wall_neg_x'; movable = true; }
      else if (/wall_r|wall_rear|end_wall_2|bulkhead_r/.test(s)) { role = 'end_wall_pos_x'; movable = true; }
      else if (/base|floor|deck|frame/.test(s) || nb.matNames.includes('wood_deck')) { role = 'base_frame'; }
      else if (/corner|casting/.test(s)) { role = 'corner_castings'; }
      else if (/roof|top|tarp/.test(s)) { role = 'roof'; }
      else { role = 'shell_walls'; }
    } else if (kind === 'ohf') {
      const s = nb.name.toLowerCase();
      role = /leg|pillar|column|post/.test(s) ? 'corner_columns' : (/top|head|receiver/.test(s) ? 'top_receiver_frame' : 'base_seat_legs');
    } else {
      ({ role, movable } = classifyVehicleRole(nb.name, kind));
    }
    if (!buckets.has(role)) buckets.set(role, { role, movable, names: [], boxes: [] });
    const g = buckets.get(role);
    g.names.push(nb.name); g.boxes.push(nb);
    if (movable) g.movable = true;
  }
  const parts = [];
  for (const g of buckets.values()) {
    const merged = mergeBounds(g.boxes);
    parts.push(toLocalBoxPart({ partId: g.role, nodeName: g.names[0], role: g.role, min: merged.min, max: merged.max, shift, rotYNeg90, movable: g.movable }));
  }
  return parts;
}

function bakeIsoContainers() {
  const byFile = new Map();
  for (const spec of Object.values(ISO_CONTAINER_CATALOG)) {
    for (const url of Object.values(spec.variants || {}).filter(Boolean)) {
      const f = path.basename(url);
      if (!byFile.has(f)) byFile.set(f, spec);
    }
  }
  const out = {};
  for (const url of listAll46GlbUrls()) {
    const file = path.basename(url);
    const full = path.join(ROOT, 'public', url.replace(/^\//, ''));
    const { hash, nodeBoxes } = parseGlbNodes(full);
    const all = mergeBounds(nodeBoxes);
    const rotYNeg90 = (all.max[2] - all.min[2]) > (all.max[0] - all.min[0]);
    const shift = [(all.min[0] + all.max[0]) * 0.5, (all.min[1] + all.max[1]) * 0.5, (all.min[2] + all.max[2]) * 0.5];
    const L = r3(rotYNeg90 ? (all.max[2] - all.min[2]) : (all.max[0] - all.min[0]));
    const H = r3(all.max[1] - all.min[1]);
    const W = r3(rotYNeg90 ? (all.max[0] - all.min[0]) : (all.max[2] - all.min[2]));
    const spec = byFile.get(file);
    const parts = bakeGroupedParts(nodeBoxes, shift, { kind: 'container', rotYNeg90 });
    const woodNodes = nodeBoxes.filter((n) => n.matNames.includes('wood_deck'));
    const deckTopLocalY = woodNodes.length ? r3(mergeBounds(woodNodes).max[1] - shift[1]) : r3(-H * 0.5 + 0.165);
    const sx = (L >= 13 ? 13.509 : (L >= 9 ? 11.985 : (L >= 5 ? 5.853 : 2.787))) * 0.5, sz = 1.1295;
    const contract = {
      version: PHYSICS_CONTRACT_VERSION, hash, assetId: file.replace(/\.glb$/i, ''), glbUrl: url,
      isoCode: spec?.isoCode || null, category: spec?.category || 'dry', originMode: 'center',
      massKg: Math.max(1200, Number(spec?.tareKg) || 2300), dims: { L, W, H }, centerOfMass: [0, 0, 0],
      material: 'steel', measuredDeckTopLocalY: deckTopLocalY, colliderParts: parts,
      jointPorts: [
        { portId: 'FL_BOT', type: 'ISO_1161_CORNER_CASTING_FEMALE', localPos: [r3(sx), r3(-H * 0.5), r3(sz)], nodeName: 'Corner_Castings' },
        { portId: 'FR_BOT', type: 'ISO_1161_CORNER_CASTING_FEMALE', localPos: [r3(sx), r3(-H * 0.5), r3(-sz)], nodeName: 'Corner_Castings' },
        { portId: 'RL_BOT', type: 'ISO_1161_CORNER_CASTING_FEMALE', localPos: [r3(-sx), r3(-H * 0.5), r3(sz)], nodeName: 'Corner_Castings' },
        { portId: 'RR_BOT', type: 'ISO_1161_CORNER_CASTING_FEMALE', localPos: [r3(-sx), r3(-H * 0.5), r3(-sz)], nodeName: 'Corner_Castings' }
      ],
      breakThresholdN: 250000, destructibleProfile: { mode: 'door_burst_and_dent', yieldMpa: 180, debrisKind: 'interior_cargo' }
    };
    const v = validatePhysicsContract(contract);
    if (!v.valid) throw new Error(`Invalid ISO contract ${file}: ${v.errors.join('; ')}`);
    out[contract.assetId] = contract;
  }
  return out;
}

function bakeFleetAndOhf() {
  const out = { tractors: {}, trailers: {}, ohf: {} };
  const bakeOne = (kind, id, glbUrl, massKg, targetDims = null, extraPorts = [], rawSpec = null) => {
    const full = path.join(ROOT, 'public', glbUrl.replace(/^\//, ''));
    const { hash, nodeBoxes } = parseGlbNodes(full);
    const rawAll = mergeBounds(nodeBoxes);
    const rawSpan = [rawAll.max[0] - rawAll.min[0], rawAll.max[1] - rawAll.min[1], rawAll.max[2] - rawAll.min[2]];
    const isQuantized = Math.max(...rawSpan) > 35;
    let normBoxes = nodeBoxes;
    if (isQuantized && targetDims) {
      const rotZ = rawSpan[2] >= rawSpan[0];
      const tgt = rotZ ? [targetDims.W || 2.55, targetDims.H || 1.6, targetDims.L || 12.2] : [targetDims.L || 12.2, targetDims.H || 1.6, targetDims.W || 2.55];
      const sc = [tgt[0] / Math.max(1e-6, rawSpan[0]), tgt[1] / Math.max(1e-6, rawSpan[1]), tgt[2] / Math.max(1e-6, rawSpan[2])];
      normBoxes = nodeBoxes.map((b) => ({
        ...b,
        min: [(b.min[0] - rawAll.min[0]) * sc[0], (b.min[1] - rawAll.min[1]) * sc[1], (b.min[2] - rawAll.min[2]) * sc[2]],
        max: [(b.max[0] - rawAll.min[0]) * sc[0], (b.max[1] - rawAll.min[1]) * sc[1], (b.max[2] - rawAll.min[2]) * sc[2]]
      }));
    }
    const all = mergeBounds(normBoxes);
    const rotYNeg90 = kind !== 'ohf' && (all.max[2] - all.min[2]) >= (all.max[0] - all.min[0]);
    const shift = [(all.min[0] + all.max[0]) * 0.5, all.min[1], (all.min[2] + all.max[2]) * 0.5];
    const L = r3(rotYNeg90 ? (all.max[2] - all.min[2]) : (all.max[0] - all.min[0]));
    const H = r3(all.max[1] - all.min[1]);
    const W = r3(rotYNeg90 ? (all.max[0] - all.min[0]) : (all.max[2] - all.min[2]));
    const rawParts = bakeGroupedParts(normBoxes, shift, { kind, rotYNeg90 });
    const parts = rawParts.length <= 1 ? buildMultiPartFleetFallback(kind, rawSpec, { L, W, H }) : rawParts;
    const contract = {
      version: PHYSICS_CONTRACT_VERSION, hash, assetId: id, glbUrl, category: kind, originMode: 'ground_zero',
      massKg, dims: { L, W, H }, centerOfMass: [0, r3(H * 0.42), 0], material: 'steel',
      colliderParts: parts, jointPorts: extraPorts, breakThresholdN: kind === 'ohf' ? 500000 : 125000,
      destructibleProfile: { mode: 'dent_only', yieldMpa: 235, debrisKind: 'none' }
    };
    const v = validatePhysicsContract(contract);
    if (!v.valid) throw new Error(`Invalid ${kind} contract ${id}: ${v.errors.join('; ')}`);
    return contract;
  };
  for (const t of TRACTOR_SPECS_V5) out.tractors[t.id] = bakeOne('tractor', t.id, t.url, resolveTractorRealMassKg(t), t.dimsM, [{ portId: 'FIFTH_WHEEL', type: 'FIFTH_WHEEL_SOCKET', localPos: [0, r3(t.fwY || 1.15), 0], nodeName: 'chassis' }], t);
  for (const tr of TRAILER_SPECS_V5) out.trailers[tr.id] = bakeOne('trailer', tr.id, tr.url, resolveTrailerRealMassKg(tr), tr.dimsM, [{ portId: 'KINGPIN', type: 'KINGPIN_MALE', localPos: [r3((tr.kpZ || 4.5)), r3(tr.kpY || 1.15), 0], nodeName: 'gooseneck' }], tr);
  for (const [ft, ohf] of Object.entries(OHF_CATALOG)) out.ohf[`OHF_${ft}FT`] = bakeOne('ohf', `OHF_${ft}FT`, ohf.url, Math.round(ohf.tareT * 1000), { L: ohf.isoL, W: 2.438, H: ohf.topReceiverY }, [{ portId: 'OHF_TOP_RECEIVER', type: 'ISO_1161_CORNER_CASTING_FEMALE', localPos: [0, ohf.topReceiverY, 0], nodeName: 'top_receiver_frame' }], ohf);
  return out;
}

fs.mkdirSync(OUT_DIR, { recursive: true });
const iso = bakeIsoContainers();
const fleet = bakeFleetAndOhf();
fs.writeFileSync(path.join(OUT_DIR, 'iso_containers_contracts.json'), JSON.stringify({ version: PHYSICS_CONTRACT_VERSION, count: Object.keys(iso).length, items: iso }, null, 2));
fs.writeFileSync(path.join(OUT_DIR, 'transport_fleet_contracts.json'), JSON.stringify({ version: PHYSICS_CONTRACT_VERSION, counts: { tractors: Object.keys(fleet.tractors).length, trailers: Object.keys(fleet.trailers).length, ohf: Object.keys(fleet.ohf).length }, ...fleet }, null, 2));
fs.writeFileSync(path.join(OUT_DIR, 'project_cargo_contracts.json'), JSON.stringify({ version: PHYSICS_CONTRACT_VERSION, count: Object.keys(PROJECT_CARGO_CONTRACTS).length, items: PROJECT_CARGO_CONTRACTS }, null, 2));
console.log(`✅ Baked physics contracts: ISO=${Object.keys(iso).length}, Tractors=${Object.keys(fleet.tractors).length}, Trailers=${Object.keys(fleet.trailers).length}, OHF=${Object.keys(fleet.ohf).length}, Project=${Object.keys(PROJECT_CARGO_CONTRACTS).length}`);
