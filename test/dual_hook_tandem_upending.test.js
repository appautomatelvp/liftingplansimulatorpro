// @purpose: Golden Test kiểm chứng cân bằng tĩnh học 2 Móc Cẩu (Dual-Hook Tandem & Upending 0°→90°), quá tải độc lập từng móc & va chạm đuôi sàn
import { describe, it, expect } from 'vitest';
import { evaluateDualHookLift } from '../src/core/DualHookTandemEngine.js';

describe('DualHookTandemEngine (Dual-Hook Tandem & Upending 0° → 90°)', () => {
  it('conserves exact vertical equilibrium (mainStaticT + tailStaticT === totalStaticT) across all pitch angles', () => {
    for (const deg of [0, 30, 45, 60, 90]) {
      const res = evaluateDualHookLift({
        mode: 'upending',
        cargoWeightT: 40,
        riggingWeightT: 4,
        cargoLengthM: 12,
        cogOffsetM: 0.6,
        pitchDeg: deg,
        mainHookHeightM: 20,
        mainHookEnv: { hookSwlT: 80, maxHeadroomM: 25, daf: 1.1 },
        tailHookEnv: { hookSwlT: 40, maxHeadroomM: 18, daf: 1.1 }
      });
      expect(res.mainStaticT + res.tailStaticT).toBeCloseTo(44.0, 1);
    }

    const vertical = evaluateDualHookLift({
      mode: 'upending',
      cargoWeightT: 40,
      riggingWeightT: 4,
      pitchDeg: 90,
      mainHookHeightM: 20,
      mainHookEnv: { hookSwlT: 80, maxHeadroomM: 25, daf: 1.1 },
      tailHookEnv: { hookSwlT: 40, maxHeadroomM: 18, daf: 1.1 }
    });
    expect(vertical.tailStaticT).toBeCloseTo(0, 2);
    expect(vertical.mainStaticT).toBeCloseTo(44.0, 2);
    expect(vertical.mainSharePct).toBeCloseTo(100, 1);
  });

  it('detects independent Hook #1 and Hook #2 overloads and 75% tandem supervision caution', () => {
    const tailOverload = evaluateDualHookLift({
      mode: 'tandem',
      cargoWeightT: 50,
      riggingWeightT: 2,
      cogOffsetM: -2.0, // heavy toward tail
      mainHookEnv: { hookSwlT: 60, maxHeadroomM: 24, daf: 1.1 },
      tailHookEnv: { hookSwlT: 25, maxHeadroomM: 18, daf: 1.1 }
    });
    expect(tailOverload.status).toBe('OVERLOAD');
    expect(tailOverload.warnings.some((w) => w.code === 'TAIL_HOOK_OVERLOAD')).toBe(true);

    const caution = evaluateDualHookLift({
      mode: 'tandem',
      cargoWeightT: 44,
      riggingWeightT: 0,
      cogOffsetM: 0,
      mainHookEnv: { hookSwlT: 30, maxHeadroomM: 24, daf: 1.1 },
      tailHookEnv: { hookSwlT: 30, maxHeadroomM: 18, daf: 1.1 }
    });
    expect(caution.status).toBe('CAUTION');
    expect(caution.warnings.some((w) => w.code === 'MAIN_TANDEM_DERATE_CAUTION')).toBe(true);
  });

  it('flags TAIL_GROUND_STRIKE when main hook height is too low during upending', () => {
    const strike = evaluateDualHookLift({
      mode: 'upending',
      cargoWeightT: 30,
      riggingWeightT: 2,
      cargoLengthM: 14,
      pitchDeg: 75,
      mainHookHeightM: 10.0, // too low for 14m vessel at 75 deg!
      mainHookEnv: { hookSwlT: 60, maxHeadroomM: 24, daf: 1.1 },
      tailHookEnv: { hookSwlT: 35, maxHeadroomM: 18, daf: 1.1 }
    });
    expect(strike.status).toBe('OVERLOAD');
    expect(strike.tailGroundClearanceM).toBeLessThan(0.3);
    expect(strike.warnings.some((w) => w.code === 'TAIL_GROUND_STRIKE')).toBe(true);
  });
});
