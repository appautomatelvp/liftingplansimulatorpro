// @purpose: Bộ sinh Pairwise Covering-Array (2-wise IPO tham lam) tất định theo Mulberry32 và tập Holdout cố định cho tầng L3 Physics Truth
import { createMulberry32 } from '../../../src/core/StochasticScenarioEngine.js';

export const L3_DOMAINS = Object.freeze({
  cargo: Object.freeze([
    '22G1', '42G1', '42P3', '22T6',
    'pipe', 'wooden_crate', 'transformer', 'car', 'coil', 'machinery', 'boat'
  ]),
  beam: Object.freeze(['bridle_sling', 'modular_spreader', 'h_beam', 'sts_spreader', 'basket_spreader']),
  context: Object.freeze(['none', 'trailer_to_ground', 'ground_to_trailer']),
  chaosAction: Object.freeze(['cut_1_leg', 'cut_all_legs', 'cut_1_upper', 'locked_twistlock_lift']),
  env: Object.freeze(['calm_dry', 'high_wind_wet'])
});

export const L3_HOLDOUT_CASES = Object.freeze([
  { id: 'holdout_1', seed: 101, cargo: '22G1', beam: 'modular_spreader', context: 'trailer_to_ground', chaosAction: 'locked_twistlock_lift', env: 'high_wind_wet' },
  { id: 'holdout_2', seed: 102, cargo: '42P3', beam: 'h_beam', context: 'none', chaosAction: 'cut_1_leg', env: 'calm_dry' },
  { id: 'holdout_3', seed: 103, cargo: 'pipe', beam: 'basket_spreader', context: 'none', chaosAction: 'cut_all_legs', env: 'high_wind_wet' },
  { id: 'holdout_4', seed: 104, cargo: '22T6', beam: 'sts_spreader', context: 'trailer_to_ground', chaosAction: 'locked_twistlock_lift', env: 'calm_dry' },
  { id: 'holdout_5', seed: 105, cargo: 'wooden_crate', beam: 'bridle_sling', context: 'ground_to_trailer', chaosAction: 'cut_all_legs', env: 'calm_dry' },
  { id: 'holdout_6', seed: 106, cargo: '42G1', beam: 'modular_spreader', context: 'trailer_to_ground', chaosAction: 'cut_1_upper', env: 'high_wind_wet' }
]);

function pairKey(k1, v1, k2, v2) {
  return `${k1}=${v1}||${k2}=${v2}`;
}

export function enumerateAllPairs(domains = L3_DOMAINS) {
  const keys = Object.keys(domains);
  const all = new Set();
  for (let i = 0; i < keys.length; i++) {
    for (let j = i + 1; j < keys.length; j++) {
      const k1 = keys[i], k2 = keys[j];
      for (const v1 of domains[k1]) {
        for (const v2 of domains[k2]) all.add(pairKey(k1, v1, k2, v2));
      }
    }
  }
  return all;
}

export function verifyPairwiseCoverage(cases, domains = L3_DOMAINS) {
  const keys = Object.keys(domains);
  const expected = enumerateAllPairs(domains);
  const covered = new Set();
  for (const row of cases) {
    for (let i = 0; i < keys.length; i++) {
      for (let j = i + 1; j < keys.length; j++) {
        const k1 = keys[i], k2 = keys[j];
        const key = pairKey(k1, row[k1], k2, row[k2]);
        if (expected.has(key)) covered.add(key);
      }
    }
  }
  return {
    totalPairs: expected.size,
    coveredPairs: covered.size,
    coveragePct: expected.size > 0 ? +(covered.size / expected.size * 100).toFixed(2) : 100
  };
}

/** Deterministic greedy 2-wise covering array generator (100% pair coverage in ~30 rows). */
export function generatePairwiseCoveringArray(domains = L3_DOMAINS, seed = 8101) {
  const rng = createMulberry32(seed);
  const keys = Object.keys(domains);
  const uncovered = enumerateAllPairs(domains);
  const cases = [];

  const scoreCandidate = (cand) => {
    let gain = 0;
    for (let i = 0; i < keys.length; i++) {
      for (let j = i + 1; j < keys.length; j++) {
        if (uncovered.has(pairKey(keys[i], cand[keys[i]], keys[j], cand[keys[j]]))) gain++;
      }
    }
    return gain;
  };

  while (uncovered.size > 0 && cases.length < 120) {
    const firstPair = uncovered.values().next().value;
    const [p1, p2] = firstPair.split('||');
    const [k1, v1] = p1.split('=');
    const [k2, v2] = p2.split('=');

    let best = null, bestGain = -1;
    const base = { [k1]: v1, [k2]: v2 };
    const remKeys = keys.filter((k) => k !== k1 && k !== k2);

    for (let trial = 0; trial < 24; trial++) {
      const cand = { ...base };
      for (const rk of remKeys) {
        const vals = domains[rk];
        if (trial === 0) {
          let bestVal = vals[0], bestSub = -1;
          for (const val of vals) {
            cand[rk] = val;
            let sub = 0;
            for (const setK of Object.keys(cand)) {
              if (setK === rk) continue;
              const a = keys.indexOf(setK) < keys.indexOf(rk) ? pairKey(setK, cand[setK], rk, val) : pairKey(rk, val, setK, cand[setK]);
              if (uncovered.has(a)) sub++;
            }
            if (sub > bestSub) { bestSub = sub; bestVal = val; }
          }
          cand[rk] = bestVal;
        } else {
          cand[rk] = vals[Math.floor(rng() * vals.length) % vals.length];
        }
      }
      const g = scoreCandidate(cand);
      if (g > bestGain) { bestGain = g; best = cand; }
    }

    for (let i = 0; i < keys.length; i++) {
      for (let j = i + 1; j < keys.length; j++) {
        uncovered.delete(pairKey(keys[i], best[keys[i]], keys[j], best[keys[j]]));
      }
    }
    cases.push({ id: `ca_${cases.length + 1}`, seed: seed + cases.length, ...best });
  }
  return cases;
}
