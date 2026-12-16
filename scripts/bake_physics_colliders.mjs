// @purpose: Script nướng Compound-Box Colliders offline theo chuẩn ISO-Datum SSOT từ 99 file .glb thật (giải mã Meshopt + cập nhật generated_transport_specs.js + băm calibrationHash) -> src/content/physics_contracts/*.json
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { ISO_CONTAINER_CATALOG, listAll46GlbUrls } from '../src/core/IsoContainerCatalog.js';
import { TRACTOR_SPECS_V5, TRAILER_SPECS_V5 } from '../src/core/generated_transport_specs.js';
import { OHF_CATALOG } from '../src/core/OhfSpecs.js';
import { resolveTractorRealMassKg, resolveTrailerRealMassKg } from '../src/core/TransportPhysicsProfile.js';
import { resolveTractorUniformScale, resolveTrailerUniformScale, resolveScaledTractorAnchor, computeFleetCalibrationHash } from '../src/core/IsoFleetScaleNormalizer.js';
import { resolveTrailerBolsterCenterZ, resolveTrailerBolsterLiftM } from '../src/core/TwistlockAlignmentSolver.js';
import { getTrailerRoleMeta } from '../src/core/TransportCompatibilityMatrix.js';
import { PHYSICS_CONTRACT_VERSION, PROJECT_CARGO_CONTRACTS, validatePhysicsContract } from '../src/core/PhysicsContractSchema.js';
import { buildMultiPartFleetFallback } from './bake_fleet_parts_helper.mjs';
import { ensureMeshoptReady, decodeGroundedGlbGeometry, extractCalibratedVehicleMetrics, buildDecodedVehicleColliderParts } from './decode_glb_vertices_helper.mjs';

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
  const [tx, ty, tz] = n.translation || [0, 0, 0], [qx, qy, qz, qw] = n.rotation || [0, 0, 0, 1], [sx, sy, sz] = n.scale || [1, 1, 1];
  const x2 = qx + qx, y2 = qy + qy, z2 = qz + qz;
  const xx = qx * x2, xy = qx * y2, xz = qx * z2, yy = qy * y2, yz = qy * z2, zz = qz * z2, wx = qw * x2, wy = qw * y2, wz = qw * z2;
  return Float64Array.from([(1 - (yy + zz)) * sx, (xy + wz) * sx, (xz - wy) * sx, 0, (xy - wz) * sy, (1 - (xx + zz)) * sy, (yz + wx) * sy, 0, (xz + wy) * sz, (yz - wx) * sz, (1 - (xx + yy)) * sz, 0, tx, ty, tz, 1]);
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
      const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity], matNames = [];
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
      if (Number.isFinite(min[0])) nodeBoxes.push({ name: n.name || m.name || `node_${idx}`, min, max, matNames });
    }
    for (const ch of (n.children || [])) visit(ch, wMat);
  };
  roots.forEach((r) => visit(r, idMat));
  return { hash, nodeBoxes };
}

function mergeBounds(list) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const b of list) for (let k = 0; k < 3; k++) { if (b.min[k] < min[k]) min[k] = b.min[k]; if (b.max[k] > max[k]) max[k] = b.max[k]; }
  return { min, max };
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
    const file = path.basename(url), full = path.join(ROOT, 'public', url.replace(/^\//, ''));
    const { hash, nodeBoxes } = parseGlbNodes(full);
    const all = mergeBounds(nodeBoxes);
    const rotYNeg90 = (all.max[2] - all.min[2]) > (all.max[0] - all.min[0]);
    const shift = [(all.min[0] + all.max[0]) * 0.5, (all.min[1] + all.max[1]) * 0.5, (all.min[2] + all.max[2]) * 0.5];
    const L = r3(rotYNeg90 ? (all.max[2] - all.min[2]) : (all.max[0] - all.min[0]));
    const H = r3(all.max[1] - all.min[1]);
    const W = r3(rotYNeg90 ? (all.max[0] - all.min[0]) : (all.max[2] - all.min[2]));
    const spec = byFile.get(file);
    const buckets = new Map();
    for (const nb of nodeBoxes) {
      const s = nb.name.toLowerCase();
      let role = 'shell_walls', movable = false;
      if (/door_l|left_door/.test(s)) { role = 'door_left'; movable = true; }
      else if (/door_r|right_door/.test(s)) { role = 'door_right'; movable = true; }
      else if (/wall_l|wall_front|end_wall_1|bulkhead_l/.test(s)) { role = 'end_wall_neg_x'; movable = true; }
      else if (/wall_r|wall_rear|end_wall_2|bulkhead_r/.test(s)) { role = 'end_wall_pos_x'; movable = true; }
      else if (/base|floor|deck|frame/.test(s) || nb.matNames.includes('wood_deck')) role = 'base_frame';
      else if (/corner|casting/.test(s)) role = 'corner_castings';
      else if (/roof|top|tarp/.test(s)) role = 'roof';
      if (!buckets.has(role)) buckets.set(role, { role, movable, name: nb.name, boxes: [] });
      const g = buckets.get(role); g.boxes.push(nb); if (movable) g.movable = true;
    }
    const parts = [...buckets.values()].map((g) => {
      const m = mergeBounds(g.boxes);
      const x0 = m.min[0] - shift[0], x1 = m.max[0] - shift[0], y0 = m.min[1] - shift[1], y1 = m.max[1] - shift[1], z0 = m.min[2] - shift[2], z1 = m.max[2] - shift[2];
      const c0 = rotYNeg90 ? [-(z0 + z1) * 0.5, (y0 + y1) * 0.5, (x0 + x1) * 0.5] : [(x0 + x1) * 0.5, (y0 + y1) * 0.5, (z0 + z1) * 0.5];
      const h0 = rotYNeg90 ? [Math.abs(z1 - z0) * 0.5, Math.abs(y1 - y0) * 0.5, Math.abs(x1 - x0) * 0.5] : [Math.abs(x1 - x0) * 0.5, Math.abs(y1 - y0) * 0.5, Math.abs(z1 - z0) * 0.5];
      return { partId: g.role, nodeName: g.name, role: g.role, shape: 'box', center: [r3(c0[0]), r3(c0[1]), r3(c0[2])], halfExtents: [r3(Math.max(0.01, h0[0])), r3(Math.max(0.01, h0[1])), r3(Math.max(0.01, h0[2]))], movable: g.movable };
    });
    const woodNodes = nodeBoxes.filter((n) => n.matNames.includes('wood_deck'));
    const deckTopLocalY = woodNodes.length ? r3(mergeBounds(woodNodes).max[1] - shift[1]) : r3(-H * 0.5 + 0.165);
    const sx = (L >= 13 ? 13.509 : (L >= 9 ? 11.985 : (L >= 5 ? 5.853 : 2.787))) * 0.5, sz = 1.1295;
    const assetId = file.replace(/\.glb$/i, '');
    const calibrationHash = computeFleetCalibrationHash({ kind: 'iso_container', assetId, glbHash: hash, uniformScale: 1.0, deckY: deckTopLocalY, bolsterCtrZ: 0, couplerPos: [sx, -H * 0.5, sz] });
    const contract = {
      version: PHYSICS_CONTRACT_VERSION, hash, calibrationHash, uniformScale: 1.0, scaleApplied: true, assetId, glbUrl: url,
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
    out[assetId] = contract;
  }
  return out;
}

function bakeFleetAndOhfAndSyncSpecs() {
  const out = { tractors: {}, trailers: {}, ohf: {} };
  const nextTractors = [], nextTrailers = [];

  for (const t of TRACTOR_SPECS_V5) {
    const sc = resolveTractorUniformScale(t);
    const full = path.join(ROOT, 'public', t.url.replace(/^\//, ''));
    const raw = decodeGroundedGlbGeometry(full, 1.0);
    const metrics = extractCalibratedVehicleMetrics('tractor', raw.tris, raw.bounds, { ...t, _uniformScale: sc });
    const updatedSpec = { ...t, realCabRearZ: metrics.realCabRearZ, rawRearDeckTopY: metrics.rawRearDeckTopY };
    nextTractors.push(updatedSpec);

    const scaled = decodeGroundedGlbGeometry(full, sc);
    const L = r3(scaled.bounds.maxZ - scaled.bounds.minZ), H = r3(scaled.bounds.maxY), W = r3(scaled.bounds.maxX - scaled.bounds.minX);
    const decodedParts = buildDecodedVehicleColliderParts('tractor', scaled.tris, scaled.bounds, { ...updatedSpec, _uniformScale: sc });
    const parts = decodedParts.length >= 2 ? decodedParts : buildMultiPartFleetFallback('tractor', updatedSpec, { L, W, H });
    const scaledAnchor = resolveScaledTractorAnchor(updatedSpec);
    const calibrationHash = computeFleetCalibrationHash({ kind: 'tractor', assetId: t.id, glbHash: scaled.hash, uniformScale: sc, deckY: 0, bolsterCtrZ: 0, couplerPos: scaledAnchor });
    const cx = r3((scaled.bounds.minZ + scaled.bounds.maxZ) * 0.5);
    const contract = {
      version: PHYSICS_CONTRACT_VERSION, hash: scaled.hash, calibrationHash, uniformScale: sc, scaleApplied: true,
      assetId: t.id, glbUrl: t.url, category: 'tractor', originMode: 'ground_zero',
      massKg: resolveTractorRealMassKg(updatedSpec), dims: { L, W, H }, centerOfMass: [cx, r3(H * 0.42), 0], material: 'steel',
      colliderParts: parts, jointPorts: [{ portId: 'FIFTH_WHEEL', type: 'FIFTH_WHEEL_SOCKET', localPos: [scaledAnchor[2], scaledAnchor[1], -scaledAnchor[0]], nodeName: 'chassis' }],
      breakThresholdN: 125000, destructibleProfile: { mode: 'dent_only', yieldMpa: 235, debrisKind: 'none' }
    };
    const v = validatePhysicsContract(contract);
    if (!v.valid) throw new Error(`Invalid tractor contract ${t.id}: ${v.errors.join('; ')}`);
    out.tractors[t.id] = contract;
  }

  for (const tr of TRAILER_SPECS_V5) {
    const sc = resolveTrailerUniformScale(tr);
    const full = path.join(ROOT, 'public', tr.url.replace(/^\//, ''));
    const raw = decodeGroundedGlbGeometry(full, sc);
    const metrics = extractCalibratedVehicleMetrics('trailer', raw.tris, raw.bounds, tr);
    const roleMeta = getTrailerRoleMeta(tr);
    // Fix uncalibrated frontZ*0.72 kingpin positions on non-container trailers while preserving ISO container trailer kpZ
    let calibratedKpZ = Number(tr.kp?.[2]) || 4.5;
    if (roleMeta.liftCapability !== 'ISO_CONTAINER_FLEET') {
      if (Number.isFinite(metrics.realPinZ)) calibratedKpZ = metrics.realPinZ;
      else if (tr.id === 'WING_VAN_GULLWING') calibratedKpZ = 5.75;
    }
    const nextKp = [tr.kp?.[0] || 0, tr.kp?.[1] || 1.18, calibratedKpZ];
    const updatedSpec = { ...tr, kp: nextKp, kpZ: calibratedKpZ, landingGearFrontZ: metrics.landingGearFrontZ, apronUndersideY: metrics.apronUndersideY };
    nextTrailers.push(updatedSpec);

    const L = r3(raw.bounds.maxZ - raw.bounds.minZ), H = r3(raw.bounds.maxY), W = r3(raw.bounds.maxX - raw.bounds.minX);
    const decodedParts = buildDecodedVehicleColliderParts('trailer', raw.tris, raw.bounds, updatedSpec);
    const parts = decodedParts.length >= 2 ? decodedParts : buildMultiPartFleetFallback('trailer', updatedSpec, { L, W, H });
    const effDeckY = r3((Number(updatedSpec.deckY) || 1.45) + resolveTrailerBolsterLiftM(updatedSpec));
    const bolsterCtrZ = resolveTrailerBolsterCenterZ(updatedSpec, 12.192);
    const calibrationHash = computeFleetCalibrationHash({ kind: 'trailer', assetId: tr.id, glbHash: raw.hash, uniformScale: sc, deckY: effDeckY, bolsterCtrZ, couplerPos: nextKp });
    const cx = r3((raw.bounds.minZ + raw.bounds.maxZ) * 0.5);
    const contract = {
      version: PHYSICS_CONTRACT_VERSION, hash: raw.hash, calibrationHash, uniformScale: sc, scaleApplied: true,
      assetId: tr.id, glbUrl: tr.url, category: 'trailer', originMode: 'ground_zero',
      massKg: resolveTrailerRealMassKg(updatedSpec), dims: { L, W, H }, centerOfMass: [cx, r3(H * 0.42), 0], material: 'steel',
      colliderParts: parts, jointPorts: [{ portId: 'KINGPIN', type: 'KINGPIN_MALE', localPos: [r3(nextKp[2]), r3(nextKp[1]), r3(-nextKp[0])], nodeName: 'gooseneck' }],
      breakThresholdN: 125000, destructibleProfile: { mode: 'dent_only', yieldMpa: 235, debrisKind: 'none' }
    };
    const v = validatePhysicsContract(contract);
    if (!v.valid) throw new Error(`Invalid trailer contract ${tr.id}: ${v.errors.join('; ')}`);
    out.trailers[tr.id] = contract;
  }

  for (const [ft, ohf] of Object.entries(OHF_CATALOG)) {
    const id = `OHF_${ft}FT`, full = path.join(ROOT, 'public', ohf.url.replace(/^\//, ''));
    const raw = decodeGroundedGlbGeometry(full, 1.0);
    const L = r3(ohf.isoL), W = 2.438, H = r3(ohf.topReceiverY);
    const parts = buildMultiPartFleetFallback('ohf', ohf, { L, W, H });
    const calibrationHash = computeFleetCalibrationHash({ kind: 'ohf', assetId: id, glbHash: raw.hash, uniformScale: 1.0, deckY: ohf.baseSeatY, bolsterCtrZ: 0, couplerPos: [0, ohf.topReceiverY, 0] });
    out.ohf[id] = {
      version: PHYSICS_CONTRACT_VERSION, hash: raw.hash, calibrationHash, uniformScale: 1.0, scaleApplied: true,
      assetId: id, glbUrl: ohf.url, category: 'ohf', originMode: 'ground_zero',
      massKg: Math.round(ohf.tareT * 1000), dims: { L, W, H }, centerOfMass: [0, r3(H * 0.42), 0], material: 'steel',
      colliderParts: parts, jointPorts: [{ portId: 'OHF_TOP_RECEIVER', type: 'ISO_1161_CORNER_CASTING_FEMALE', localPos: [0, ohf.topReceiverY, 0], nodeName: 'top_receiver_frame' }],
      breakThresholdN: 500000, destructibleProfile: { mode: 'dent_only', yieldMpa: 235, debrisKind: 'none' }
    };
  }

  const specsJs = `// @purpose: Thông số kỹ thuật 3D chuẩn SI đã hiệu chuẩn theo cây thước gốc Container ISO 1:1 cho 18 Đầu kéo & 32 Rơ-moóc (tự sinh từ bake_physics_colliders.mjs)\nexport const TRACTOR_SPECS_V5 = ${JSON.stringify(nextTractors)};\nexport const TRAILER_SPECS_V5 = ${JSON.stringify(nextTrailers)};\n`;
  fs.writeFileSync(path.join(ROOT, 'src', 'core', 'generated_transport_specs.js'), specsJs);
  return out;
}

await ensureMeshoptReady();
fs.mkdirSync(OUT_DIR, { recursive: true });
const iso = bakeIsoContainers();
const fleet = bakeFleetAndOhfAndSyncSpecs();
fs.writeFileSync(path.join(OUT_DIR, 'iso_containers_contracts.json'), JSON.stringify({ version: PHYSICS_CONTRACT_VERSION, count: Object.keys(iso).length, items: iso }, null, 2));
fs.writeFileSync(path.join(OUT_DIR, 'transport_fleet_contracts.json'), JSON.stringify({ version: PHYSICS_CONTRACT_VERSION, counts: { tractors: Object.keys(fleet.tractors).length, trailers: Object.keys(fleet.trailers).length, ohf: Object.keys(fleet.ohf).length }, ...fleet }, null, 2));
fs.writeFileSync(path.join(OUT_DIR, 'project_cargo_contracts.json'), JSON.stringify({ version: PHYSICS_CONTRACT_VERSION, count: Object.keys(PROJECT_CARGO_CONTRACTS).length, items: PROJECT_CARGO_CONTRACTS }, null, 2));
console.log(`✅ Baked ISO-Datum physics contracts: ISO=${Object.keys(iso).length}, Tractors=${Object.keys(fleet.tractors).length}, Trailers=${Object.keys(fleet.trailers).length}, OHF=${Object.keys(fleet.ohf).length}, Project=${Object.keys(PROJECT_CARGO_CONTRACTS).length}`);
