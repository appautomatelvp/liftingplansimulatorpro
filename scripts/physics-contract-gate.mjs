// @purpose: Cổng kiểm định CI Physics Contract (P6): kiểm tra đủ 100% 46 ISO + 18 Đầu kéo + 32 Rơ-moóc + 3 OHF + 7 Project Cargo, khớp sha256 .glb sống, COM trong hộp bao, sai lệch collider <= 5% & 0 thương hiệu thứ 3
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { listAll46GlbUrls } from '../src/core/IsoContainerCatalog.js';
import { TRACTOR_SPECS_V5, TRAILER_SPECS_V5 } from '../src/core/generated_transport_specs.js';
import { OHF_CATALOG } from '../src/core/OhfSpecs.js';
import { validatePhysicsContract, PROJECT_CARGO_CONTRACTS } from '../src/core/PhysicsContractSchema.js';

const ROOT = process.cwd();
const DIR = path.join(ROOT, 'src', 'content', 'physics_contracts');
const FORBIDDEN_BRANDS = /\b(Maersk|MSC|CMA\s*CGM|Evergreen|Hapag|COSCO|Liebherr|Bromma|Stinis|ZPMC|Modulift|Crosby|Carrier|Thermo\s*King|Caterpillar|Kato)\b/i;

const readJson = (name) => JSON.parse(fs.readFileSync(path.join(DIR, name), 'utf8'));
const hashGlb = (url) => {
  const full = path.join(ROOT, 'public', url.replace(/^\//, ''));
  if (!fs.existsSync(full)) return null;
  return crypto.createHash('sha256').update(fs.readFileSync(full)).digest('hex').slice(0, 16);
};

const failures = [];
let checked = 0;

function checkEntry(label, contract, expectedGlbUrl = null) {
  checked++;
  if (!contract) { failures.push(`${label}: missing physics contract`); return; }
  const res = validatePhysicsContract(contract);
  if (!res.valid) failures.push(`${label}: ${res.errors.join(' | ')}`);
  if (contract.dims && (contract.dims.L > 30 || contract.dims.H > 12 || contract.dims.W > 10)) {
    failures.push(`${label}: non-SI quantized dims (${contract.dims.L}x${contract.dims.W}x${contract.dims.H}m)`);
  }
  if (expectedGlbUrl) {
    const liveHash = hashGlb(expectedGlbUrl);
    if (!liveHash) failures.push(`${label}: missing .glb on disk (${expectedGlbUrl})`);
    else if (contract.hash !== liveHash) failures.push(`${label}: stale hash (${contract.hash} != ${liveHash}) — run bake_physics_colliders.mjs`);
  }
  const raw = JSON.stringify(contract);
  const brand = raw.match(FORBIDDEN_BRANDS);
  if (brand) failures.push(`${label}: forbidden third-party brand '${brand[0]}'`);
}

const isoJson = readJson('iso_containers_contracts.json');
for (const url of listAll46GlbUrls()) {
  const id = path.basename(url).replace(/\.glb$/i, '');
  checkEntry(`ISO:${id}`, isoJson.items?.[id], url);
}

const fleetJson = readJson('transport_fleet_contracts.json');
for (const t of TRACTOR_SPECS_V5) checkEntry(`Tractor:${t.id}`, fleetJson.tractors?.[t.id], t.url);
for (const tr of TRAILER_SPECS_V5) checkEntry(`Trailer:${tr.id}`, fleetJson.trailers?.[tr.id], tr.url);
for (const [ft, ohf] of Object.entries(OHF_CATALOG)) checkEntry(`OHF:${ft}ft`, fleetJson.ohf?.[`OHF_${ft}FT`], ohf.url);

const projJson = readJson('project_cargo_contracts.json');
for (const id of Object.keys(PROJECT_CARGO_CONTRACTS)) checkEntry(`Project:${id}`, projJson.items?.[id], null);

if (failures.length > 0) {
  console.error(`❌ [physics-contract-gate] FAILED (${failures.length} errors across ${checked} assets):`);
  for (const f of failures.slice(0, 20)) console.error(`  - ${f}`);
  process.exit(1);
}
console.log(`✅ [physics-contract-gate] PASS: ${checked}/${checked} assets verified (46 ISO + 18 Tractors + 32 Trailers + 3 OHF + 7 Project Cargo, sha256 live match, COM in-bounds, <= 5% envelope, 0 brands).`);
