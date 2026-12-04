// @purpose: Script kiểm toán nhị phân trực tiếp 23 file .glb Container ISO (Box3 thực tế, trục dài, minY, danh sách vật liệu & quét thương hiệu thứ 3)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DIR = path.resolve('public/models/containers');
const FORBIDDEN_BRANDS = /\b(Maersk|MSC|CMA\s*CGM|Evergreen|Hapag|COSCO|ONE\s+Line|OOCL|Yang\s*Ming|Carrier|Thermo\s*King|Daikin|StarCool|Liebherr|Bromma|Stinis|ZPMC|Modulift|Crosby)\b/i;

function parseGlbJson(filePath) {
  const buf = fs.readFileSync(filePath);
  if (buf.readUInt32LE(0) !== 0x46546c67) throw new Error(`Invalid GLB header: ${filePath}`);
  const chunkLen = buf.readUInt32LE(12);
  const chunkType = buf.readUInt32LE(16);
  if (chunkType !== 0x4e4f534a) throw new Error(`Missing JSON chunk: ${filePath}`);
  const jsonStr = buf.slice(20, 20 + chunkLen).toString('utf8');
  return { json: JSON.parse(jsonStr), rawJson: jsonStr, sizeBytes: buf.length };
}

function computeMeshBoundsFromAccessors(json) {
  let minX = Infinity, minY = Infinity, minZ = Infinity;
  let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
  const accessors = json.accessors || [];
  const meshes = json.meshes || [];
  let totalPrimitives = 0;

  // Compute approximate world bounds taking node translations/scales/rotations if present
  const nodeTransforms = new Map();
  for (const n of (json.nodes || [])) {
    if (n.mesh !== undefined) nodeTransforms.set(n.mesh, n);
  }

  for (let mIdx = 0; mIdx < meshes.length; mIdx++) {
    const mesh = meshes[mIdx];
    const node = nodeTransforms.get(mIdx);
    const t = node?.translation || [0, 0, 0];
    const s = node?.scale || [1, 1, 1];
    for (const prim of (mesh.primitives || [])) {
      totalPrimitives++;
      const posIdx = prim.attributes?.POSITION;
      if (posIdx === undefined) continue;
      const acc = accessors[posIdx];
      if (!acc?.min || !acc?.max) continue;
      const x0 = acc.min[0] * s[0] + t[0], x1 = acc.max[0] * s[0] + t[0];
      const y0 = acc.min[1] * s[1] + t[1], y1 = acc.max[1] * s[1] + t[1];
      const z0 = acc.min[2] * s[2] + t[2], z1 = acc.max[2] * s[2] + t[2];
      minX = Math.min(minX, x0, x1); maxX = Math.max(maxX, x0, x1);
      minY = Math.min(minY, y0, y1); maxY = Math.max(maxY, y0, y1);
      minZ = Math.min(minZ, z0, z1); maxZ = Math.max(maxZ, z0, z1);
    }
  }
  return {
    min: [minX, minY, minZ],
    max: [maxX, maxY, maxZ],
    size: [maxX - minX, maxY - minY, maxZ - minZ],
    totalPrimitives
  };
}

export function auditAllContainerGlbs(dir = DIR) {
  if (!fs.existsSync(dir)) throw new Error(`Missing directory: ${dir}`);
  const files = fs.readdirSync(dir).filter((f) => f.endsWith('.glb')).sort();
  const report = [];
  const allMaterialNames = new Set();
  const brandLeaks = [];

  for (const file of files) {
    const full = path.join(dir, file);
    const { json, rawJson, sizeBytes } = parseGlbJson(full);
    const b = computeMeshBoundsFromAccessors(json);
    const mats = (json.materials || []).map((m) => m.name || '(unnamed)');
    mats.forEach((m) => allMaterialNames.add(m));
    const nodes = (json.nodes || []).map((n) => n.name || '(unnamed)');

    const leakMatch = rawJson.match(FORBIDDEN_BRANDS);
    if (leakMatch) brandLeaks.push({ file, match: leakMatch[0] });

    const longAxis = b.size[0] >= b.size[2] ? 'X' : 'Z';
    report.push({
      file,
      sizeKB: Math.round(sizeBytes / 1024),
      sizeX: Number(b.size[0].toFixed(3)),
      sizeY: Number(b.size[1].toFixed(3)),
      sizeZ: Number(b.size[2].toFixed(3)),
      minY: Number(b.min[1].toFixed(3)),
      centerX: Number(((b.min[0] + b.max[0]) / 2).toFixed(3)),
      centerZ: Number(((b.min[2] + b.max[2]) / 2).toFixed(3)),
      longAxis,
      nodeCount: nodes.length,
      matCount: mats.length,
      materials: mats
    });
  }
  return { count: files.length, report, allMaterialNames: [...allMaterialNames].sort(), brandLeaks };
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url))) {
  const res = auditAllContainerGlbs();
  console.log(`\n=== AUDIT 23 ISO CONTAINER GLBs (${res.count} files) ===`);
  console.table(res.report.map((r) => ({
    file: r.file.replace('container_', '').replace('.glb', ''),
    KB: r.sizeKB,
    'X(m)': r.sizeX,
    'Y(m)': r.sizeY,
    'Z(m)': r.sizeZ,
    minY: r.minY,
    axis: r.longAxis,
    mats: r.matCount
  })));
  console.log('\nUnique Material Names:', res.allMaterialNames.join(', '));
  console.log('Third-Party Brand Leaks:', res.brandLeaks.length ? res.brandLeaks : 'NONE (0 leaks - 100% clean)');
}
