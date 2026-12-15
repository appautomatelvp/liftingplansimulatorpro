// @purpose: Generator khung chuẩn cho tính năng vật lý mới (npm run new:physics-feature <ten> [--dry-run]) tự sinh Physics Contract JSON + L1 Contact Test + L2 Replay Test < 120L/file
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PHYSICS_CONTRACT_VERSION, validatePhysicsContract } from '../src/core/PhysicsContractSchema.js';

const ROOT = process.cwd();
const FORBIDDEN_BRANDS = /\b(Maersk|MSC|CMA\s*CGM|Evergreen|Hapag|COSCO|Liebherr|Bromma|Stinis|ZPMC|Modulift|Crosby|Carrier|Thermo\s*King|Caterpillar|Kato)\b/i;

export function sanitizeFeatureSlug(raw) {
  const slug = String(raw || '').trim().toLowerCase().replace(/[^a-z0-9_-]+/g, '_').replace(/^_+|_+$/g, '');
  if (!slug || slug.length < 2) throw new Error('Feature name must contain at least 2 alphanumeric chars.');
  if (FORBIDDEN_BRANDS.test(slug)) throw new Error(`Forbidden third-party brand in feature name: ${slug}`);
  return slug;
}

export function buildFeatureTemplates(rawName) {
  const slug = sanitizeFeatureSlug(rawName);
  const contractObj = {
    version: PHYSICS_CONTRACT_VERSION,
    hash: `custom-v1-${slug}`,
    assetId: slug,
    category: 'project_cargo',
    label: `Custom Physics Asset (${slug})`,
    originMode: 'center',
    massKg: 12000,
    dims: { L: 4.0, W: 2.0, H: 1.8 },
    centerOfMass: [0, 0, 0],
    material: 'steel',
    colliderParts: [
      { partId: `${slug}_base`, nodeName: `${slug}_root`, role: 'base', shape: 'box', center: [0, -0.45, 0], halfExtents: [2.0, 0.45, 1.0], movable: false },
      { partId: `${slug}_upper`, nodeName: `${slug}_body`, role: 'hull', shape: 'box', center: [0, 0.45, 0], halfExtents: [1.95, 0.45, 0.96], movable: false }
    ],
    jointPorts: [
      { portId: 'LP1', type: 'PADEYE_LIFT_POINT', localPos: [1.6, 0.9, 0.85], nodeName: `${slug}_root` },
      { portId: 'LP2', type: 'PADEYE_LIFT_POINT', localPos: [1.6, 0.9, -0.85], nodeName: `${slug}_root` },
      { portId: 'LP3', type: 'PADEYE_LIFT_POINT', localPos: [-1.6, 0.9, 0.85], nodeName: `${slug}_root` },
      { portId: 'LP4', type: 'PADEYE_LIFT_POINT', localPos: [-1.6, 0.9, -0.85], nodeName: `${slug}_root` }
    ],
    breakThresholdN: 250000,
    destructibleProfile: { mode: 'dent_only', yieldMpa: 235, debrisKind: 'none' }
  };
  const check = validatePhysicsContract(contractObj);
  if (!check.valid) throw new Error(`Generated contract invalid: ${check.errors.join('; ')}`);

  const l1Code = `// @purpose: Kiểm định tiếp xúc thành phần L1 cho tính năng vật lý mới '${slug}' (không lún sàn, ổn định 10s, manifold thật)
import { describe, it, expect } from 'vitest';
import { createHeadlessBridge, stepFrames, computeCompoundWorldAabb } from './helpers/truth_harness.js';

describe('L1 — Component Contact Truth: ${slug}', () => {
  it('${slug} x Floor: settles within +-8mm and reports real floor contact manifold', async () => {
    const bridge = await createHeadlessBridge();
    try {
      const H = 1.8;
      bridge.buildRiggingChain({
        hookPos: { x: 0, y: 10, z: 0 },
        cargo: { L: 4.0, W: 2.0, H, massKg: 12000, pos: { x: 0, y: H * 0.5 + 0.25, z: 0 } },
        floorY: 0
      });
      stepFrames(bridge, 120);
      const aabb = computeCompoundWorldAabb(bridge.bodyMeta.get('cargo').colliders, bridge.getTransform('cargo'));
      expect(aabb.minY).toBeGreaterThanOrEqual(-0.008);
      expect(aabb.minY).toBeLessThanOrEqual(0.012);
      const pairs = bridge.collectBodyContactPairs('cargo');
      expect(pairs.some((p) => p.otherBodyId === 'floor')).toBe(true);
    } finally { bridge.dispose(); }
  });
});
`;

  const l2Code = `// @purpose: Kịch bản tái lập tất định L2 cho tính năng vật lý mới '${slug}' (tương thích npm run replay)
import { describe, it, expect } from 'vitest';
import { TwoWayCableCoupler } from '../../src/rigging/TwoWayCableCoupler.js';
import { DynamicRuptureHandler } from '../../src/rigging/DynamicRuptureHandler.js';
import { FIXED_DT, createHeadlessBridge, stepFrames, buildStandard4LegRig, computeCompoundWorldAabb } from './helpers/truth_harness.js';

describe('L2 — Deterministic Replay: ${slug}', () => {
  it('${slug} 4-leg lift + 1-leg cut stays finite with zero floor sink', async () => {
    const bridge = await createHeadlessBridge();
    try {
      const coupler = new TwoWayCableCoupler(bridge);
      const rupture = new DynamicRuptureHandler({ bridge, coupler });
      buildStandard4LegRig({ bridge, coupler, cargo: { L: 4.0, W: 2.0, H: 1.8, massKg: 12000, pos: { x: 0, y: 4.0, z: 0 } } });
      stepFrames(bridge, 20);
      rupture.queueManualCut('leg_0');
      rupture.flushQueuedCuts();
      let minY = Infinity;
      stepFrames(bridge, 60, FIXED_DT, () => {
        rupture.stepFrame(FIXED_DT);
        const aabb = computeCompoundWorldAabb(bridge.bodyMeta.get('cargo').colliders, bridge.getTransform('cargo'));
        if (aabb.minY < minY) minY = aabb.minY;
      });
      expect(minY).toBeGreaterThanOrEqual(-0.010);
    } finally { bridge.dispose(); }
  });
});
`;

  return {
    slug,
    files: [
      { relPath: `src/content/physics_contracts/custom_${slug}_contract.json`, content: JSON.stringify(contractObj, null, 2) + '\n' },
      { relPath: `test/physics_truth/l1_${slug}.test.js`, content: l1Code },
      { relPath: `test/physics_truth/l2_${slug}.test.js`, content: l2Code }
    ]
  };
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url))) {
  const args = process.argv.slice(2);
  const dryRun = args.includes('--dry-run');
  const rawName = args.find((a) => !a.startsWith('--'));
  if (!rawName) {
    console.error('Usage: npm run new:physics-feature <feature_name> [--dry-run]');
    process.exit(1);
  }
  const built = buildFeatureTemplates(rawName);
  for (const f of built.files) {
    const abs = path.join(ROOT, f.relPath);
    if (dryRun) {
      console.log(`[DRY-RUN] Would create ${f.relPath} (${f.content.split('\n').length} lines)`);
    } else {
      fs.mkdirSync(path.dirname(abs), { recursive: true });
      fs.writeFileSync(abs, f.content, 'utf8');
      console.log(`✅ Created ${f.relPath}`);
    }
  }
}
