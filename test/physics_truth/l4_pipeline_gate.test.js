// @purpose: Kiểm định tự động bộ công cụ Pha 4 (npm run new:physics-feature --dry-run & replay_physics_case.mjs) đảm bảo pipeline vật lý luôn sạch và không tạo file rác
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { buildFeatureTemplates } from '../../scripts/new_physics_feature.mjs';
import { replayPhysicsCase } from '../../scripts/replay_physics_case.mjs';
import { validatePhysicsContract } from '../../src/core/PhysicsContractSchema.js';

describe('L4 — Self-Verifying Physics Pipeline Tooling (Scaffold & Replay CLI)', () => {
  it('L4.5 new:physics-feature --dry-run generates 3 valid <120L templates without creating disk clutter', () => {
    const built = buildFeatureTemplates('test_spreader_hook');
    expect(built.files.length).toBe(3);
    const contract = JSON.parse(built.files[0].content);
    expect(validatePhysicsContract(contract).valid).toBe(true);
    for (const f of built.files) expect(f.content.split('\n').length).toBeLessThan(120);

    const out = execSync('node scripts/new_physics_feature.mjs dry_check_unit --dry-run', { encoding: 'utf8' });
    expect(out).toContain('[DRY-RUN] Would create src/content/physics_contracts/custom_dry_check_unit_contract.json');
    expect(fs.existsSync(path.resolve('src/content/physics_contracts/custom_dry_check_unit_contract.json'))).toBe(false);
  });

  it('L4.6 replay_physics_case deterministically replays seed-20 and writes artifacts/physics_replays/seed-20.json', async () => {
    const res = await replayPhysicsCase('seed-20', { quiet: true });
    expect(res.id).toBe('seed-20');
    expect(res.frames.length).toBeGreaterThanOrEqual(6);
    expect(res.peakPenMm).toBeLessThanOrEqual(12.0);
    expect(fs.existsSync(path.resolve('artifacts/physics_replays/seed-20.json'))).toBe(true);
  });
});
