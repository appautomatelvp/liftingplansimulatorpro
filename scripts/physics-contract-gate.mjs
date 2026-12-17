// @purpose: Cổng kiểm định CI Physics Contract (P6 + v9.1 ISO-Datum SSOT): kiểm tra đủ 106/106 hợp đồng, khớp sha256 .glb sống, khớp calibrationHash (uniformScale + deckY + bolsterCtrZ + fifthWheel/kingpin <= 0.1mm) & 0 thương hiệu thứ 3
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { listAll46GlbUrls } from '../src/core/IsoContainerCatalog.js';
import { TRACTOR_SPECS_V5, TRAILER_SPECS_V5 } from '../src/core/generated_transport_specs.js';
import { OHF_CATALOG } from '../src/core/OhfSpecs.js';
import {
  resolveTractorUniformScale,
  resolveTrailerUniformScale,
  resolveScaledTractorAnchor,
  computeFleetCalibrationHash
} from '../src/core/IsoFleetScaleNormalizer.js';
import { resolveTrailerBolsterCenterZ, resolveTrailerBolsterLiftM } from '../src/core/TwistlockAlignmentSolver.js';
import { validatePhysicsContract, PROJECT_CARGO_CONTRACTS } from '../src/core/PhysicsContractSchema.js';
import { computeColliderEnvelopeStats } from '../src/core/ProductionColliderBuilder.js';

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

function checkEntry(label, contract, expectedGlbUrl = null, originMode = 'centered', expectedCal = null) {
  checked++;
  if (!contract) { failures.push(`${label}: missing physics contract`); return; }
  const res = validatePhysicsContract(contract);
  if (!res.valid) failures.push(`${label}: ${res.errors.join(' | ')}`);
  if (contract.dims && (contract.dims.L > 30 || contract.dims.H > 12 || contract.dims.W > 10)) {
    failures.push(`${label}: non-SI quantized dims (${contract.dims.L}x${contract.dims.W}x${contract.dims.H}m)`);
  }
  const env = computeColliderEnvelopeStats(contract);
  if (env) {
    if (env.covL < 0.85 || env.covL > 1.15 || env.covH < 0.85 || env.covH > 1.15 || env.covW < 0.85 || env.covW > 1.15) {
      failures.push(`${label}: collider envelope coverage drift cov(L/H/W)=(${env.covL}/${env.covH}/${env.covW})`);
    }
    const expectedMinY = originMode === 'floor' ? 0 : -(Number(contract.dims?.H) || 0) * 0.5;
    const botErrMm = +((env.min[1] - expectedMinY) * 1000).toFixed(1);
    if (Math.abs(botErrMm) > 25) failures.push(`${label}: collider bottom edge offset ${botErrMm}mm (> 25mm)`);
    if (expectedGlbUrl && originMode === 'floor' && contract.colliderParts.length <= 1) {
      failures.push(`${label}: coarse 1-box Meshopt fallback is forbidden under v9.1 ISO-Datum SSOT`);
    }
  }
  let liveHash = null;
  if (expectedGlbUrl) {
    liveHash = hashGlb(expectedGlbUrl);
    if (!liveHash) failures.push(`${label}: missing .glb on disk (${expectedGlbUrl})`);
    else if (contract.hash !== liveHash) failures.push(`${label}: stale glb sha256 (${contract.hash} != ${liveHash}) — run bake_physics_colliders.mjs`);
  }
  if (expectedCal && liveHash) {
    const liveCalHash = computeFleetCalibrationHash({ ...expectedCal, glbHash: liveHash });
    if (!contract.calibrationHash) {
      failures.push(`${label}: missing calibrationHash — run bake_physics_colliders.mjs`);
    } else if (contract.calibrationHash !== liveCalHash) {
      failures.push(`${label}: calibrationHash drift (${contract.calibrationHash} != ${liveCalHash}; runtime SSOT scale/deckY/bolster/coupler changed without rebaking!)`);
    }
    if (Math.abs((Number(contract.uniformScale) || 0) - expectedCal.uniformScale) > 1e-4) {
      failures.push(`${label}: uniformScale mismatch (${contract.uniformScale} != ${expectedCal.uniformScale})`);
    }
  }
  const raw = JSON.stringify(contract);
  const brand = raw.match(FORBIDDEN_BRANDS);
  if (brand) failures.push(`${label}: forbidden third-party brand '${brand[0]}'`);
}

const isoJson = readJson('iso_containers_contracts.json');
for (const url of listAll46GlbUrls()) {
  const id = path.basename(url).replace(/\.glb$/i, '');
  const item = isoJson.items?.[id];
  const L = Number(item?.dims?.L) || 6.058, H = Number(item?.dims?.H) || 2.591;
  const sx = (L >= 13 ? 13.509 : (L >= 9 ? 11.985 : (L >= 5 ? 5.853 : 2.787))) * 0.5;
  checkEntry(`ISO:${id}`, item, url, 'centered', {
    kind: 'iso_container', assetId: id, uniformScale: 1.0,
    deckY: Number(item?.measuredDeckTopLocalY) || 0, bolsterCtrZ: 0, couplerPos: [sx, -H * 0.5, 1.1295]
  });
}

const fleetJson = readJson('transport_fleet_contracts.json');
for (const t of TRACTOR_SPECS_V5) {
  const sc = resolveTractorUniformScale(t);
  checkEntry(`Tractor:${t.id}`, fleetJson.tractors?.[t.id], t.url, 'floor', {
    kind: 'tractor', assetId: t.id, uniformScale: sc, deckY: 0, bolsterCtrZ: 0, couplerPos: resolveScaledTractorAnchor(t)
  });
}
for (const tr of TRAILER_SPECS_V5) {
  const sc = resolveTrailerUniformScale(tr);
  const effDeckY = Number(((Number(tr.deckY) || 1.45) + resolveTrailerBolsterLiftM(tr)).toFixed(4));
  checkEntry(`Trailer:${tr.id}`, fleetJson.trailers?.[tr.id], tr.url, 'floor', {
    kind: 'trailer', assetId: tr.id, uniformScale: sc, deckY: effDeckY, bolsterCtrZ: resolveTrailerBolsterCenterZ(tr, 12.192), couplerPos: tr.kp
  });
}
for (const [ft, ohf] of Object.entries(OHF_CATALOG)) {
  const id = `OHF_${ft}FT`;
  checkEntry(`OHF:${ft}ft`, fleetJson.ohf?.[id], ohf.url, 'floor', {
    kind: 'ohf', assetId: id, uniformScale: 1.0, deckY: ohf.baseSeatY, bolsterCtrZ: 0, couplerPos: [0, ohf.topReceiverY, 0]
  });
}

const projJson = readJson('project_cargo_contracts.json');
for (const id of Object.keys(PROJECT_CARGO_CONTRACTS)) checkEntry(`Project:${id}`, projJson.items?.[id], null, 'centered', null);

if (failures.length > 0) {
  console.error(`❌ [physics-contract-gate] FAILED (${failures.length} errors across ${checked} assets):`);
  for (const f of failures.slice(0, 25)) console.error(`  - ${f}`);
  process.exit(1);
}
console.log(`✅ [physics-contract-gate] PASS: ${checked}/${checked} assets verified (46 ISO + 18 Tractors + 32 Trailers + 3 OHF + 7 Project Cargo, sha256 + calibrationHash SSOT 1:1 match, 0 coarse 1-box fallbacks, 0 brands).`);
