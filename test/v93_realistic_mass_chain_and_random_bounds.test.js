// @purpose: Kiểm chứng Chặng 1 v9.3 — Chuỗi khối lượng thực tế 35 mã ISO & hàng dự án theo thể tích×tỷ trọng, Ten-xơ rỗng/đặc và kiểm toán 100 seed Random (0 phi thực tế)
import { describe, it, expect } from 'vitest';
import { ISO_CODE_LIST, getIsoContainerSpec } from '../src/core/IsoContainerCatalog.js';
import {
  resolveRealisticIsoContainerMassAndCog,
  computeContainerInertiaTensorSI,
  resolveRealisticProjectCargoSpec,
  computeTrueSuspendedMassChain,
  selectMatchedRiggingAndTransport
} from '../src/core/RealisticMassAndLoadChainPolicy.js';
import { generateStochasticScenario } from '../src/core/StochasticScenarioEngine.js';
import { computeEccentricInertiaTensor } from '../src/rigging/RigidInertialDynamics.js';

describe('v9.3 Stage 1 — Realistic Mass Chain, Hollow/Filled Inertia & 100-Seed Random Audit', () => {
  it('1. Enforces real tareT/maxGrossT & internal-cavity CoG bounds across all 35 ISO container codes', () => {
    for (const code of ISO_CODE_LIST) {
      const spec = getIsoContainerSpec(code);
      const tareKg = Math.round(spec.tareT * 1000);
      const maxGrossKg = Math.round(spec.maxGrossT * 1000);

      const emptyRes = resolveRealisticIsoContainerMassAndCog({ isoCode: code, regime: 'empty', rng: () => 0.5 });
      expect(emptyRes.grossMassKg).toBe(tareKg);
      expect(emptyRes.payloadMassKg).toBe(0);
      expect(Math.abs(emptyRes.cogOffsetM.x)).toBeLessThanOrEqual(spec.int.L * 0.05);

      const heavyRes = resolveRealisticIsoContainerMassAndCog({ isoCode: code, regime: 'heavy', rng: () => 0.5 });
      expect(heavyRes.grossMassKg).toBeGreaterThanOrEqual(tareKg);
      expect(heavyRes.grossMassKg).toBeLessThanOrEqual(maxGrossKg);
      expect(Math.abs(heavyRes.cogOffsetM.x)).toBeLessThanOrEqual(spec.int.L * 0.5);
      expect(Math.abs(heavyRes.cogOffsetM.z)).toBeLessThanOrEqual(spec.int.W * 0.5);

      const blockedOver = resolveRealisticIsoContainerMassAndCog({ isoCode: code, regime: 'overload_test', allowOverload: false, rng: () => 0.9 });
      expect(blockedOver.grossMassKg).toBeLessThanOrEqual(maxGrossKg);
      const allowedOver = resolveRealisticIsoContainerMassAndCog({ isoCode: code, regime: 'overload_test', allowOverload: true, rng: () => 0.5 });
      expect(allowedOver.grossMassKg).toBeGreaterThan(maxGrossKg);
    }

    // Hollow-shell container (empty) has larger radius of gyration per kg than payload-concentrated full box
    const hollow = computeContainerInertiaTensorSI({ isoCode: '22G1', grossMassKg: 2250, cogOffsetM: { x: 0, y: 0, z: 0 } });
    const full = computeContainerInertiaTensorSI({ isoCode: '22G1', grossMassKg: 30480, cogOffsetM: { x: 0, y: 0, z: 0 } });
    expect(hollow.radiusGyrationXM).toBeGreaterThan(full.radiusGyrationXM);
    expect(hollow.radiusGyrationYM).toBeGreaterThan(full.radiusGyrationYM);
    const wrapped = computeEccentricInertiaTensor(2250, { L: 6.058, W: 2.438, H: 2.591 }, { x: 0, y: 0, z: 0 }, { isoCode: '22G1' });
    expect(wrapped.ixx).toBeCloseTo(hollow.ixx, 3);
  });

  it('2. Computes geometry-coupled Project Cargo mass & additive True Suspended Mass Chain', () => {
    const coil = resolveRealisticProjectCargoSpec({ cargoType: 'coil', L: 2.2, W: 1.9, H: 1.9, rng: () => 0.5 });
    expect(coil.grossMassKg).toBeGreaterThanOrEqual(8000);
    expect(coil.grossMassKg).toBeLessThanOrEqual(32000);

    const xfmr = resolveRealisticProjectCargoSpec({ cargoType: 'transformer', L: 5.4, W: 2.35, H: 2.75, rng: () => 0.5 });
    expect(xfmr.grossMassKg).toBeGreaterThanOrEqual(15000);
    expect(xfmr.grossMassKg).toBeLessThanOrEqual(55000);

    const car = resolveRealisticProjectCargoSpec({ cargoType: 'car', L: 4.8, W: 1.9, H: 1.6, rng: () => 0.5 });
    expect(car.grossMassKg).toBeGreaterThanOrEqual(1800);
    expect(car.grossMassKg).toBeLessThanOrEqual(12500);

    const thinPipe = resolveRealisticProjectCargoSpec({ cargoType: 'pipe', L: 11.8, W: 1.2, H: 1.2, wallThicknessM: 0.015 });
    const thickPipe = resolveRealisticProjectCargoSpec({ cargoType: 'pipe', L: 11.8, W: 1.2, H: 1.2, wallThicknessM: 0.032 });
    expect(thickPipe.grossMassKg).toBeGreaterThan(thinPipe.grossMassKg * 1.6);

    const chain = computeTrueSuspendedMassChain({
      cargoType: 'flatrack', isoCode: '42P3', weight: 28, L: 12.192, oogHasCargo: true, oogOh: 1.2,
      beamType: 'container_spreader', stsFleetFamily: 'ohf', stsSizeFt: 40, stsIncludeHeadblock: true,
      slingsMassKg: 260, shacklesMassKg: 90, gear: { hook: { massKg: 520 } }
    });
    expect(chain.belowHookMassKg).toBe(
      chain.cargoMassKg + chain.oogSkidLashingKg + chain.spreaderOrBeamKg + chain.ohfFrameKg + chain.slingsAndShacklesKg
    );
    expect(chain.craneTipMassKg).toBe(chain.belowHookMassKg + chain.hookBlockKg);
    expect(chain.oogSkidLashingKg).toBeGreaterThan(0);
    expect(chain.ohfFrameKg).toBe(3200);
  });

  it('3. Audits 100 Random Seeds (1..100) across Realistic Ops & Stress modes with zero impossible mass/equipment bounds', () => {
    const iso12G1 = getIsoContainerSpec('12G1');
    expect(iso12G1.maxGrossT).toBeLessThanOrEqual(15);

    for (let seed = 1; seed <= 100; seed++) {
      const sc = generateStochasticScenario(seed, { mode: 'realistic_ops' });
      expect(sc.randomMode).toBe('realistic_ops');
      expect(sc.massChain.belowHookMassT).toBeGreaterThanOrEqual(sc.cargo.massT);

      if (sc.cargo.isIsoContainer) {
        const spec = getIsoContainerSpec(sc.cargo.isoCode);
        expect(sc.cargo.massT).toBeGreaterThanOrEqual(spec.tareT - 0.02);
        expect(sc.cargo.massT).toBeLessThanOrEqual(spec.maxGrossT + 0.02);
        expect(Math.abs(sc.hazards.hiddenCogOffsetM.x)).toBeLessThanOrEqual(spec.int.L * 0.5);
        expect(Math.abs(sc.hazards.hiddenCogOffsetM.z)).toBeLessThanOrEqual(spec.int.W * 0.5);
      } else {
        const spec = resolveRealisticProjectCargoSpec({ cargoType: sc.cargo.cargoType, L: sc.cargo.L, W: sc.cargo.W, H: sc.cargo.H });
        expect(sc.cargo.massT).toBeGreaterThan(0);
        expect(sc.cargo.massT).toBeLessThanOrEqual(60);
        expect(spec.bulkDensityKgM3).toBeGreaterThan(50);
      }
      expect(sc.wllT).toBeGreaterThanOrEqual(4);
    }

    const stress = generateStochasticScenario(7, { mode: 'stress_test', forceIso: true });
    expect(stress.randomMode).toBe('stress_test');
    const pairedStress = selectMatchedRiggingAndTransport({ cargoType: 'iso40', isoCode: '42G1', isIsoContainer: true, L: 12.192, grossMassKg: 34000, mode: 'stress_test' });
    expect(pairedStress.wllT).toBeLessThan(10);
  });
});
