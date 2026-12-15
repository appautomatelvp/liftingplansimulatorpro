// @purpose: Giải nén, nén chuẩn Meshopt+WebP (bảo toàn 100% hình học SI) 63 file GLB (STS/Trailer/Tractor) & sinh catalog SI sạch thương hiệu
import fs from 'node:fs';
import path from 'node:path';
import { execFile, execFileSync } from 'node:child_process';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);
const ROOT = process.cwd();
const SRC_DIR = path.join(ROOT, '3Dmodels');
const TMP_DIR = path.join(ROOT, '.tmp_v50_assets');
const OUT_STS = path.join(ROOT, 'public/models/sts-fleet');
const OUT_TRAILERS = path.join(ROOT, 'public/models/trailers');
const OUT_TRACTORS = path.join(ROOT, 'public/models/tractors');
const OUT_SPECS_FILE = path.join(ROOT, 'src/core/generated_transport_specs.js');

const BRAND_REPLACEMENTS = [
  [/Thermo\s*King/gi, 'Refrigerated'],
  [/Carrier\s*Transicold/gi, 'Reefer Unit'],
  [/Refrigerated Reefer Semi-Trailer \(Refrigerated\)/gi, 'Refrigerated Semi-Trailer Unit'],
  [/Moóc thùng lạnh nguyên khối Refrigerated/gi, 'Moóc thùng lạnh cách nhiệt nguyên khối'],
  [/17_MAFI_DETACHABLE_GOOSENECK_40T/g, '17_RORO_GOOSENECK_40T'],
  [/PORT_ROLL_TRAILER_MAFI/g, 'PORT_ROLL_TRAILER_RORO'],
  [/CAR_CARRIER_OPEN/g, 'AUTO_TRANSPORTER_OPEN'],
  [/Steel Coil Carrier/gi, 'Steel Coil Transporter'],
  [/Open 2-Deck Car Carrier/gi, 'Open 2-Deck Auto Transporter'],
  [/\bMAFI\b/gi, 'Ro-Ro'],
  [/\bJOST\b/gi, 'Heavy-Duty'],
  [/\bFontaine\b/gi, 'Standard'],
  [/\bRockinger\b/gi, 'Heavy Push-Pull'],
  [/\bRingfeder\b/gi, 'Automatic'],
  [/\bGoldhofer\b/gi, 'Hydraulic Modular'],
  [/\bJET-Style\b/gi, 'External-Cylinder'],
  [/\bkiểu\s*JET\b/gi, 'xi-lanh ngoài']
];

function sanitizeText(str) {
  let out = String(str ?? '');
  for (const [rx, rep] of BRAND_REPLACEMENTS) out = out.replace(rx, rep);
  return out.replace(/\s{2,}/g, ' ').trim();
}

function readGlbBounds(filePath) {
  const buf = fs.readFileSync(filePath);
  const jsonLen = buf.readUInt32LE(12);
  const gltf = JSON.parse(buf.slice(20, 20 + jsonLen).toString('utf8'));
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  for (const acc of gltf.accessors || []) {
    if (acc.type === 'VEC3' && Array.isArray(acc.min) && Array.isArray(acc.max)) {
      for (let i = 0; i < 3; i++) {
        if (acc.min[i] < min[i]) min[i] = acc.min[i];
        if (acc.max[i] > max[i]) max[i] = acc.max[i];
      }
    }
  }
  return { min, max };
}

function extractZipViaPowerShell(zipPath, destDir) {
  fs.mkdirSync(destDir, { recursive: true });
  const psScript = `Add-Type -AssemblyName System.IO.Compression.FileSystem; [System.IO.Compression.ZipFile]::ExtractToDirectory('${zipPath.replace(/'/g, "''")}', '${destDir.replace(/'/g, "''")}')`;
  execFileSync('powershell', ['-NoProfile', '-Command', psScript], { stdio: 'inherit' });
}

function walkGlbs(dir, base = dir) {
  const out = [];
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) out.push(...walkGlbs(full, base));
    else if (ent.name.toLowerCase().endsWith('.glb')) {
      out.push({ full, rel: path.relative(base, full).replace(/\\/g, '/') });
    }
  }
  return out;
}

async function compressGlb(inPath, outPath, { join = true } = {}) {
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  const cli = process.platform === 'win32' ? 'npx.cmd' : 'npx';
  const args = [
    '--yes', '@gltf-transform/cli', 'optimize', `"${inPath}"`, `"${outPath}"`,
    '--compress', 'meshopt', '--texture-compress', 'webp', '--simplify', 'false'
  ];
  if (!join) args.push('--join', 'false');
  await execFileAsync(cli, args, { shell: true, maxBuffer: 10 * 1024 * 1024 });
}

async function runPool(items, workerCount, fn) {
  let idx = 0;
  const workers = Array.from({ length: workerCount }, async () => {
    while (idx < items.length) {
      const i = idx++;
      await fn(items[i], i, items.length);
    }
  });
  await Promise.all(workers);
}

// Known exact SI trailer coupling & twistlock metadata cross-checked from builders_cat_01..07.py
const TRAILER_SI_MAP = {
  SKELETON_20FT_2AXLE:     { deckY: 1.45, kp: [0, 1.18, 2.85],  twZ: [-3.48, 2.373],         ft: [20] },
  SKELETON_20FT_US_SLIDER: { deckY: 1.22, kp: [0, 0.96, 4.25],  twZ: [-4.95, 0.903],         ft: [20] },
  SKELETON_40FT_STRAIGHT:  { deckY: 1.48, kp: [0, 1.21, 5.20],  twZ: [-5.9925, 5.9925],      ft: [20, 40] },
  GOOSENECK_40FT_HC:       { deckY: 1.28, kp: [0, 1.19, 5.20],  twZ: [-5.9925, 5.9925],      ft: [40] },
  EXTENDABLE_COMBI_EU:     { deckY: 1.15, kp: [0, 1.06, 5.55],  twZ: [-6.78, 6.78],          ft: [20, 40, 45] },
  ISO_TANK_20FT_DROPFRAME: { deckY: 1.08, kp: [0, 1.12, 5.45],  twZ: [-1.7765, 4.0765],      ft: [20] },
  CONTAINER_TIPPER_40FT:   { deckY: 1.44, kp: [0, 1.16, 5.20],  twZ: [-5.9925, 5.9925],      ft: [20, 40] },
  PORT_BOMB_CART_45FT:     { deckY: 1.38, kp: [0, 0.94, 5.95],  twZ: [-6.78, 6.78],          ft: [20, 40, 45] },
  PORT_ROLL_TRAILER_MAFI:  { deckY: 0.78, kp: [0, 0.72, 5.45],  twZ: [-5.9925, 5.9925],      ft: [20, 40] },
  FLATBED_STD_40FT:        { deckY: 1.48, kp: [0, 1.16, 5.15],  twZ: [-5.9925, 5.9925],      ft: [20, 40] },
  DROPSIDE_40FT:           { deckY: 1.48, kp: [0, 1.16, 5.15],  twZ: [],                     ft: [] },
  STEEL_COIL_WELL:         { deckY: 1.48, kp: [0, 1.16, 5.15],  twZ: [],                     ft: [] },
  CURTAINSIDER_EU:         { deckY: 1.44, kp: [0, 1.14, 5.50],  twZ: [],                     ft: [] },
  WING_VAN_GULLWING:       { deckY: 1.48, kp: [0, 1.16, 5.50],  twZ: [],                     ft: [] },
  DRY_VAN_53FT:            { deckY: 1.46, kp: [0, 1.18, 7.05],  twZ: [],                     ft: [] },
  REEFER_STD:              { deckY: 1.46, kp: [0, 1.18, 6.50],  twZ: [],                     ft: [] },
  WALKING_FLOOR:           { deckY: 1.46, kp: [0, 1.16, 5.95],  twZ: [],                     ft: [] },
  LOWBED_5AXLE_RAMPS:      { deckY: 0.92, kp: [0, 1.24, 6.75],  twZ: [-4.3265, 1.5265],      ft: [20, 40] },
  RGN_LOWBOY_4AXLE:        { deckY: 0.62, kp: [0, 1.20, 7.05],  twZ: [-2.10, 3.75],          ft: [20] },
  STEP_DECK_53FT:          { deckY: 1.04, kp: [0, 1.27, 7.05],  twZ: [-7.6925, 4.2925],      ft: [20, 40] },
  SPMT_6AXLE_PPU:          { deckY: 1.18, kp: [0, 0.93, 4.50],  twZ: [],                     ft: [] },
  CAR_CARRIER_OPEN:        { deckY: 0.95, kp: [0, 0.91, 5.90],  twZ: [],                     ft: [] },
  LOGGING_POLE_BOLSTER:    { deckY: 1.42, kp: [0, 1.16, 5.15],  twZ: [],                     ft: [] }
};

function sanitizeCompatCats(cats) {
  return (cats || []).map((c) => {
    if (c === '02_flatbed_open_deck') return 'FLATBED_CURTAINSIDER';
    if (c === '01_intermodal_port') return 'INTERMODAL_PORT';
    if (c === '03_enclosed_reefer') return 'BOX_REEFER';
    if (c === '04_bulk_dump_hopper') return 'DUMP_TIPPER';
    if (c === '05_tankers') return 'TANKERS';
    if (c === '06_heavy_haul_oog') return 'HEAVY_HAUL_SPECIALIZED';
    if (c === '07_specialized_niche') return 'HEAVY_HAUL_SPECIALIZED';
    return 'INTERMODAL_PORT';
  }).filter((v, i, a) => a.indexOf(v) === i);
}

async function main() {
  if (fs.existsSync(TMP_DIR)) fs.rmSync(TMP_DIR, { recursive: true, force: true });
  console.log('Extracting 3 archives into temp workspace...');
  extractZipViaPowerShell(path.join(SRC_DIR, 'SafeLift3D_STS_Fleet_CAD.zip'), path.join(TMP_DIR, 'sts'));
  extractZipViaPowerShell(path.join(SRC_DIR, 'global_trailers_pro_v11_final.zip'), path.join(TMP_DIR, 'trailers'));
  extractZipViaPowerShell(path.join(SRC_DIR, 'global_tractors_aaa_v7.zip'), path.join(TMP_DIR, 'tractors'));

  const jobs = [];
  for (const g of walkGlbs(path.join(TMP_DIR, 'sts'))) {
    jobs.push({ inPath: g.full, outPath: path.join(OUT_STS, g.rel), join: false, kind: 'sts' });
  }
  for (const g of walkGlbs(path.join(TMP_DIR, 'trailers'))) {
    jobs.push({ inPath: g.full, outPath: path.join(OUT_TRAILERS, g.rel), join: true, kind: 'trailer' });
  }
  for (const g of walkGlbs(path.join(TMP_DIR, 'tractors'))) {
    jobs.push({ inPath: g.full, outPath: path.join(OUT_TRACTORS, g.rel), join: true, kind: 'tractor' });
  }

  console.log(`Compressing ${jobs.length} GLBs (Meshopt + WebP, lossless SI geometry)...`);
  let rawBytes = 0;
  let optBytes = 0;
  await runPool(jobs, 4, async (job, i, total) => {
    rawBytes += fs.statSync(job.inPath).size;
    await compressGlb(job.inPath, job.outPath, { join: job.join });
    const sz = fs.statSync(job.outPath).size;
    optBytes += sz;
    if (sz >= 25 * 1024 * 1024) throw new Error(`Output exceeds 25 MiB limit: ${job.outPath}`);
    if ((i + 1) % 10 === 0 || i + 1 === total) {
      console.log(`  [${i + 1}/${total}] ${path.basename(job.outPath)} -> ${(sz / 1024).toFixed(0)} KB`);
    }
  });

  // Build sanitized SI catalog module
  const tractorManifest = JSON.parse(fs.readFileSync(path.join(TMP_DIR, 'tractors/tractor_aaa_v7_manifest.json'), 'utf8'));
  const trailerManifest = JSON.parse(fs.readFileSync(path.join(TMP_DIR, 'trailers/master_manifest.json'), 'utf8'));

  const tractors = tractorManifest.models.map((m) => ({
    id: sanitizeText(m.id),
    url: `/models/tractors/${m.file_path}`,
    cat: m.folder,
    labelEn: sanitizeText(m.id.replace(/^\d+_/, '').replace(/_/g, ' ')),
    dimsM: { L: +(m.dimensions_mm.length / 1000).toFixed(3), W: +(m.dimensions_mm.width_mirrors / 1000).toFixed(3), H: +(m.dimensions_mm.height / 1000).toFixed(3) },
    anchorM: m.coupling.anchor_xyz_m.map((v) => +Number(v).toFixed(4)),
    curbKg: m.weights_and_physics.curb_weight_kg,
    gcwMaxT: m.weights_and_physics.gcw_max_tons,
    compatCats: sanitizeCompatCats(m.compatible_trailer_categories)
  }));

  const trailers = trailerManifest.models.map((m) => {
    const si = TRAILER_SI_MAP[m.id];
    const bounds = readGlbBounds(path.join(TMP_DIR, 'trailers', m.file_path));
    const fallbackKpZ = +((bounds.max[2] * 0.72)).toFixed(3);
    const deckY = si ? si.deckY : +Math.min(1.48, bounds.max[1] * 0.45).toFixed(3);
    const kp = si ? si.kp : [0, 1.16, fallbackKpZ];
    const twZ = si ? si.twZ : [];
    const ft = si ? si.ft : [];
    return {
      id: sanitizeText(m.id),
      url: `/models/trailers/${m.file_path}`,
      cat: m.category,
      en: sanitizeText(m.en_name),
      vi: sanitizeText(m.vi_name),
      dimsM: m.dimensions_m,
      deckY,
      kp,
      twCount: Number(m.iso_twistlocks_verified) || 0,
      twZ,
      ft
    };
  });

  const code = `// @purpose: Danh mục SI thuần (tự sinh & làm sạch thương hiệu thứ 3) cho 18 Đầu kéo và 32 Rơ-moóc (0 DOM, 0 Three.js)
export const TRACTOR_SPECS_V5 = Object.freeze(${JSON.stringify(tractors)});
export const TRAILER_SPECS_V5 = Object.freeze(${JSON.stringify(trailers)});
`;
  fs.writeFileSync(OUT_SPECS_FILE, code, 'utf8');
  fs.rmSync(TMP_DIR, { recursive: true, force: true });

  console.log(`DONE! Compressed ${jobs.length} GLBs: ${(rawBytes / 1048576).toFixed(1)} MB -> ${(optBytes / 1048576).toFixed(1)} MB`);
  console.log(`Generated ${OUT_SPECS_FILE} (${tractors.length} tractors, ${trailers.length} trailers)`);
}

main().catch((err) => {
  console.error('❌ [SYNC_V50_ASSETS]:', err);
  process.exit(1);
});
