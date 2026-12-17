// @purpose: Fleet-Pair Static Audit BẢN RÚT GỌN (chạy trong test:physics, < 60 s): 97 cặp đầu kéo × rơ-moóc tương thích chuẩn ISO-Datum × 1 hàng đại diện, đặt yên 10 s + giảm xóc 3-DOF, xuyên <= 12 mm, không NaN, không trôi
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { enumerateFleetPairs, representativeCargoCodes, runFleetPairScenario, FLEET_PEN_LIMIT_MM, FLEET_DRIFT_LIMIT_MM } from './helpers/fleet_pair_audit.js';

describe('L2 — Fleet-Pair Static Audit (rút gọn: 97 cặp hợp lệ chuẩn ISO-Datum × 1 hàng, 10 s)', () => {
  it(`mọi cặp thân rắn xuyên <= ${FLEET_PEN_LIMIT_MM} mm, trôi <= ${FLEET_DRIFT_LIMIT_MM} mm, 0 NaN`, async () => {
    const pairs = enumerateFleetPairs();
    expect(pairs.length).toBe(97);
    const results = [];
    for (const { trailer, tractor } of pairs) {
      results.push(await runFleetPairScenario({ trailer, tractor, cargoCode: representativeCargoCodes(trailer)[0], settleFrames: 600, suspensionSec: 3 }));
    }
    const failed = results.filter((r) => !r.ok);
    const out = path.resolve(process.cwd(), 'artifacts', 'fleet_pair_audit_quick.json');
    fs.mkdirSync(path.dirname(out), { recursive: true });
    fs.writeFileSync(out, JSON.stringify({ generatedAt: new Date().toISOString(), pairs: pairs.length, failedPairs: failed.length, results }, null, 2));
    expect(failed.map((r) => `${r.id}: ${r.defects.join(' | ')}`), `Fleet-pair FAIL ${failed.length}/${pairs.length} cặp`).toEqual([]);
  }, 120000);
});
