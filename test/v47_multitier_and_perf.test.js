// @purpose: Kiểm chứng hồi quy v4.7: Cơ học Dầm Nhiều Tầng (spatial8/inline8), Đồng bộ Ma sát mưa & Tagline normal_hoist, và Tối ưu 60 FPS (Shadow Casters < 1200 & Zero-Alloc contactLocals)
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { createHeadlessSim } from './sim_test_harness.js';
import {
  multiTierGaps,
  tierFloorY,
  multiTierStructuralSep
} from '../src/sim/physics/beams/MultiTierRiggingLayout.js';
import {
  resolveNormalHoistFriction,
  applyNormalHoistTaglineImpulse
} from '../src/rigging/NormalHoistPhysicsSync.js';
import { contactLocals } from '../src/sim/physics/beams/CargoContactsAndBridleBalance.js';

describe('SafeLift3D v4.7 — Multi-Tier 3-Tier Beams, Rain/Tagline Sync & 60 FPS Perf', () => {
  it('1. spatial8 3-tier beam lifts 16t cargo >= 2.0m cleanly with 8 taut legs and intact tier separation', () => {
    const sim = createHeadlessSim();
    const state = sim.getState();
    const phy = sim.getPhy();

    state.cargoType = 'container';
    state.L = 8.0;
    state.W = 2.438;
    state.H = 2.591;
    state.weight = 16.0;
    state.cogX = 0;
    state.cogY = 0;
    state.cogZ = 0;
    sim.setRigging('spatial8', 'wire', 'bow_shackle');
    sim.testLift(2.8, 1200);
    sim.stepSim(120);

    expect(Number.isFinite(phy.cargoPos.y)).toBe(true);
    expect(Number.isFinite(phy.cargoQuat.w)).toBe(true);
    expect(phy.groundClearance).toBeGreaterThan(2.0);

    const legs = (phy.cables || []).filter((c) => c.role === 'leg');
    expect(legs.length).toBe(8);
    legs.forEach((c) => {
      expect(Number.isFinite(c.tensionT)).toBe(true);
      expect(c.tensionT).toBeGreaterThan(0.2);
    });
    const sumLegT = legs.reduce((s, c) => s + (c.tensionT || 0), 0);
    expect(sumLegT).toBeGreaterThan(16.0 * 0.9);
    expect(sumLegT).toBeLessThan(16.0 * 1.15);

    const top = phy.beams.find((b) => b.id === 's8top');
    const midP = phy.beams.find((b) => b.id === 's8midP');
    const botA = phy.beams.find((b) => b.id === 's8a');
    expect(top && midP && botA).toBeTruthy();
    expect(top.x.y).toBeGreaterThan(midP.x.y + 0.5);
    expect(midP.x.y).toBeGreaterThan(botA.x.y + 0.5);
  }, 90000);

  it('2. inline8 3-tier layout helpers & headless lift balance 8 legs cleanly', () => {
    const gaps = multiTierGaps(2.0, 0.4, 0.3);
    expect(gaps.gapLow).toBeGreaterThan(1.9);
    expect(gaps.yTop).toBeGreaterThan(gaps.yMid);
    expect(tierFloorY({ origin: { y: 1.8 } }, 3.0, 'inline8')).toBeCloseTo(4.8, 4);
    expect(multiTierStructuralSep('inline8', [{ origin: { y: 3.6 } }], 2.0)).toBeCloseTo(4.04, 4);

    const sim = createHeadlessSim();
    const state = sim.getState();
    const phy = sim.getPhy();
    state.cargoType = 'box';
    state.L = 10.0;
    state.W = 2.4;
    state.H = 2.2;
    state.weight = 20.0;
    state.cogX = 0;
    state.cogZ = 0;
    sim.setRigging('inline8', 'wire', 'bow_shackle');
    sim.testLift(2.4, 1200);
    sim.stepSim(120);

    const legs = (phy.cables || []).filter((c) => c.role === 'leg');
    expect(legs.length).toBe(8);
    legs.forEach((c) => expect(c.tensionT).toBeGreaterThan(0.2));
    const sumLegT = legs.reduce((s, c) => s + (c.tensionT || 0), 0);
    expect(sumLegT).toBeGreaterThan(20.0 * 0.9);
    expect(sumLegT).toBeLessThan(20.0 * 1.15);
  }, 90000);

  it('3. NormalHoistPhysicsSync adapts dry/wet friction and applies unilateral tagline pull only when taut', () => {
    const dryConcrete = resolveNormalHoistFriction({ cargoMaterialClass: 'forged_steel', siteSurface: 'concrete', weather: { rainMmH: 0 } }, {});
    const wetConcrete = resolveNormalHoistFriction({ cargoMaterialClass: 'forged_steel', siteSurface: 'concrete', weather: { rainMmH: 25 } }, {});
    expect(dryConcrete).toBeCloseTo(0.40, 2);
    expect(wetConcrete).toBeCloseTo(0.25, 2);
    expect(wetConcrete).toBeLessThan(dryConcrete);

    const drySteel = resolveNormalHoistFriction({ cargoMaterialClass: 'forged_steel', siteSurface: 'forged_steel', weather: { rainMmH: 0 } }, {});
    const wetSteel = resolveNormalHoistFriction({ cargoMaterialClass: 'forged_steel', siteSurface: 'forged_steel', weather: { rainMmH: 25 } }, {});
    expect(drySteel).toBeCloseTo(0.15, 2);
    expect(wetSteel).toBeCloseTo(0.08, 2);

    // Tagline slack near origin (1 tagline at +X operator=8m, anchor=+2.76m -> dist=5.24 < rest=7.4) -> 0 force
    const vSlack = new THREE.Vector3(0, 0, 0);
    const resSlack = applyNormalHoistTaglineImpulse({
      state: { L: 6, taglineCount: 1, taglineHandlerDistM: 8 },
      phy: { groundClearance: 2.0, cargoPos: new THREE.Vector3(0, 3.0, 0) },
      dt: 1 / 60,
      invMass: 1 / 10000,
      vCom: vSlack
    });
    expect(resSlack.applied).toBe(false);
    expect(resSlack.tensionN).toBe(0);

    // Cargo drifts -5m in X -> stretched past restLengthM -> pulls +X back toward operator
    const vTaut = new THREE.Vector3(0, 0, 0);
    const resTaut = applyNormalHoistTaglineImpulse({
      state: { L: 6, taglineCount: 1, taglineHandlerDistM: 8 },
      phy: { groundClearance: 2.0, cargoPos: new THREE.Vector3(-5.0, 3.0, 0) },
      dt: 1 / 60,
      invMass: 1 / 10000,
      vCom: vTaut
    });
    expect(resTaut.applied).toBe(true);
    expect(resTaut.tensionN).toBeGreaterThan(0);
    expect(vTaut.x).toBeGreaterThan(0);
  });

  it('4. 60 FPS perf optimization keeps sling shadowCasters < 1200 and Zero-Alloc contactLocals reuses vectors', () => {
    const sim = createHeadlessSim();
    const pool = sim.getSlingPool();
    expect(pool.length).toBe(36);
    let shadowCasters = 0;
    pool.forEach((s) => {
      s.group?.traverse?.((n) => {
        if (n.isMesh && n.castShadow) shadowCasters += 1;
      });
    });
    expect(shadowCasters).toBeLessThan(1200);
    expect(shadowCasters).toBeLessThanOrEqual(500);

    const phy = { cargoPos: new THREE.Vector3(), cargoQuat: new THREE.Quaternion(), supportLocals: [] };
    const state = { L: 6.0, W: 2.4, H: 2.5, beamType: 'spreader' };
    const deps = { THREE, state, phy, GFX: null, dunnageGroup: null };
    const first = contactLocals(deps).slice();
    const second = contactLocals(deps);
    expect(first.length).toBe(29);
    expect(second.length).toBe(29);
    expect(second[0]).toBe(first[0]);
    expect(second[28]).toBe(first[28]);

    state.L = 12.192;
    const resized = contactLocals(deps);
    expect(resized[0]).not.toBe(first[0]);
  });
});
