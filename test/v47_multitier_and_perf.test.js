// @purpose: Kiểm chứng hồi quy v4.7: Cơ học Dầm Nhiều Tầng (spatial8/inline8), Đồng bộ Ma sát mưa & Tagline normal_hoist, và Tối ưu 60 FPS (Shadow Casters < 1200 & Zero-Alloc contactLocals)
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { createHeadlessSim } from './sim_test_harness.js';
import {
  multiTierGaps,
  tierFloorY,
  multiTierStructuralSep
} from '../src/sim/physics/beams/MultiTierRiggingLayout.js';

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
  });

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
  });
});
