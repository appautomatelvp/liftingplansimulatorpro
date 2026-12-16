// @purpose: Fleet-Pair Static Audit BẢN ĐẦY ĐỦ (npm run test:chaos): 97 cặp chuẩn ISO-Datum × MỌI hàng đại diện hợp lệ (20ft, 40ft, 45ft, tank, flat rack), đặt yên 10 s + giảm xóc 3-DOF, xuyên <= 12 mm, không NaN, không trôi
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { enumerateFleetPairs, representativeCargoCodes, runFleetPairScenario, FLEET_PEN_LIMIT_MM } from '../physics_truth/helpers/fleet_pair_audit.js';

describe('CHAOS — Fleet-Pair Static Audit đầy đủ (97 cặp hợp lệ chuẩn ISO-Datum × mọi hàng đại diện, 10 s)', () => {
  it(`mọi kịch bản xuyên <= ${FLEET_PEN_LIMIT_MM} mm, không trôi, 0 NaN`, async () => {
    const pairs = enumerateFleetPairs();
    expect(pairs.length).toBe(97);
    const results = [];
    for (const { trailer, tractor } of pairs) {
      for (const code of representativeCargoCodes(trailer)) {
        results.push({ pair: `${tractor.id}×${trailer.id}`, ...(await runFleetPairScenario({ trailer, tractor, cargoCode: code, settleFrames: 600, suspensionSec: 3 })) });
      }
    }
    const failed = results.filter((r) => !r.ok);
    const failedPairs = new Set(failed.map((r) => r.pair));
    const out = path.resolve(process.cwd(), 'artifacts', 'fleet_pair_audit_full.json');
    fs.mkdirSync(path.dirname(out), { recursive: true });
    fs.writeFileSync(out, JSON.stringify({ generatedAt: new Date().toISOString(), pairs: pairs.length, scenarios: results.length, failedScenarios: failed.length, failedPairs: failedPairs.size, results }, null, 2));
    expect(failed.map((r) => `${r.id}: ${r.defects.join(' | ')}`), `Fleet-pair FAIL ${failedPairs.size}/${pairs.length} cặp (${failed.length}/${results.length} kịch bản)`).toEqual([]);
  }, 600000);
});
