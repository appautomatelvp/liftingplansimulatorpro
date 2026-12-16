// @purpose: Kiểm chứng Chặng 2 v9.3 — Bảo toàn L0.1 rơi tự do -9.81 m/s², lực cản khí động học vật nhẹ/nặng, quán tính tời 2.25t vs 30.48t, xung phanh rùng & đứt cáp dây chuyền 32t
import { describe, it, expect } from 'vitest';
import {
  computeAerodynamicDragAndFlutter,
  computeLoadCoupledHoistKinematics,
  computePendantBrakeArrestShock
} from '../src/core/AerodynamicDragAndHoistInertiaSolver.js';
import { stepFracturedDebrisBody } from '../src/core/StructuralContactEngine.js';
import { evaluateAsymmetricSnapAndCascade } from '../src/rigging/CascadeSnapAndSwingDynamics.js';
import { DynamicRuptureHandler } from '../src/rigging/DynamicRuptureHandler.js';
import { TwoWayCableCoupler } from '../src/rigging/TwoWayCableCoupler.js';
import { createHeadlessBridge, buildStandard4LegRig, stepFrames } from './physics_truth/helpers/truth_harness.js';

describe('v9.3 Stage 2 — Gravity 9.81, Aero Drag, Load-Coupled Hoist & Cascade Cable Snap', () => {
  it('1. Preserves -9.81 m/s^2 gravity on 30.48t container (<0.5% drag) while light 6kg wood plank experiences strong aero drag & flutter', () => {
    const heavyAero = computeAerodynamicDragAndFlutter({
      massKg: 30480, L: 6.058, W: 2.438, H: 2.591,
      linvel: { x: 0, y: -9.81, z: 0 }, angvel: { x: 0, y: 0, z: 0 }
    });
    expect(heavyAero.dragAccelMps2).toBeLessThan(0.05); // < 0.5% of 9.81 m/s^2

    const lightPlankAero = computeAerodynamicDragAndFlutter({
      massKg: 6.0, L: 2.4, W: 0.3, H: 0.03,
      quat: { x: 0.12, y: 0, z: 0.08, w: 0.99 },
      linvel: { x: 0, y: -9.81, z: 0 }, angvel: { x: 0, y: 0, z: 0 }
    });
    expect(lightPlankAero.dragAccelMps2).toBeGreaterThan(2.5); // > 25% of g
    expect(Math.hypot(lightPlankAero.torque.x, lightPlankAero.torque.z)).toBeGreaterThan(0.1);

    let plank = {
      id: 'plank', massKg: 6.0, dimsM: { L: 2.4, W: 0.3, H: 0.03 }, halfExtentY: 0.02,
      pos: { x: 0, y: 15, z: 0 }, vel: { x: 0, y: 0, z: 0 }, rot: { x: 0, y: 0, z: 0 }, omega: { x: 0, y: 0, z: 0 }, resting: false
    };
    let heavyBox = {
      id: 'box30t', massKg: 30480, dimsM: { L: 6.058, W: 2.438, H: 2.591 }, halfExtentY: 1.295,
      pos: { x: 0, y: 15, z: 0 }, vel: { x: 0, y: 0, z: 0 }, rot: { x: 0, y: 0, z: 0 }, omega: { x: 0, y: 0, z: 0 }, resting: false
    };
    for (let i = 0; i < 60; i++) {
      plank = stepFracturedDebrisBody(plank, 1 / 60, 0);
      heavyBox = stepFracturedDebrisBody(heavyBox, 1 / 60, 0);
    }
    // Analytical 6kg plank ODE after 1s is ~7.77 m/s (>2.0 m/s slower than vacuum 9.81 m/s); 30.48t block retains >9.75 m/s
    expect(Math.abs(plank.vel.y)).toBeLessThan(8.0);
    expect(Math.abs(heavyBox.vel.y) - Math.abs(plank.vel.y)).toBeGreaterThan(2.0);
    expect(Math.abs(heavyBox.vel.y)).toBeGreaterThan(9.75);
  });

  it('2. Scales hoist startup ramp & emergency pendant brake arrest overshoot sharply between 2.25t empty vs 30.48t full', () => {
    const emptyKin = computeLoadCoupledHoistKinematics({ suspendedMassKg: 2250, ratedCapacityKg: 45000, targetSpeedMps: 0.85, currentSpeedMps: 0, dt: 1 / 60 });
    const heavyKin = computeLoadCoupledHoistKinematics({ suspendedMassKg: 30480, ratedCapacityKg: 45000, targetSpeedMps: 0.85, currentSpeedMps: 0, dt: 1 / 60 });

    expect(heavyKin.hoistAccelMps2).toBeLessThan(emptyKin.hoistAccelMps2 * 0.5);
    expect(heavyKin.maxSpeedMps).toBeLessThan(emptyKin.maxSpeedMps);
    expect(heavyKin.rampTimeToFullSec).toBeGreaterThanOrEqual(emptyKin.rampTimeToFullSec * 2.0);

    const emptyShock = computePendantBrakeArrestShock({ suspendedMassKg: 2250, downwardSpeedMps: 0.85, activeLegCount: 4, legMblT: 14 });
    const heavyShock = computePendantBrakeArrestShock({ suspendedMassKg: 30480, downwardSpeedMps: 0.85, activeLegCount: 4, legMblT: 14 });
    expect(heavyShock.dynamicFactor).toBeGreaterThan(1.3);
    expect(heavyShock.peakTotalForceT).toBeGreaterThan(emptyShock.peakTotalForceT * 10);
    expect(heavyShock.nearMblWarning).toBe(true);
    expect(heavyShock.overloadSnap).toBe(false);

    const marginalShock = computePendantBrakeArrestShock({ suspendedMassKg: 30480, downwardSpeedMps: 1.0, brakeStopTimeS: 0.21, activeLegCount: 4, legMblT: 11.5 });
    expect(marginalShock.overloadSnap).toBe(true);
  });

  it('3. Heavy 32t eccentric 4-leg rupture produces nose-dive torque around CoG, elastic whip energy & cascade snap on marginal MBL legs', async () => {
    const bridge = await createHeadlessBridge();
    try {
      const coupler = new TwoWayCableCoupler(bridge);
      const rupture = new DynamicRuptureHandler({ bridge, coupler });
      // Marginal MBL (18t per leg on 32t load): intact all 4 hold statically (~9.2t/leg), snapping 1 leg overloads surviving legs -> cascade snap!
      buildStandard4LegRig({
        bridge, coupler, hookPos: { x: 0, y: 12.0, z: 0 }, mblN: 12.5 * 9810,
        cargo: { L: 6.058, W: 2.438, H: 2.591, massKg: 32000, pos: { x: 0, y: 6.0, z: 0 }, cogOffset: { x: 0.85, y: 0, z: 0.35 } }
      });
      stepFrames(bridge, 45);
      expect(rupture.getSummary().ruptureCount).toBe(0);

      rupture.queueManualCut('leg_0');
      rupture.flushQueuedCuts();
      let peakMotion = 0;
      stepFrames(bridge, 60, 1 / 60, () => {
        rupture.stepFrame(1 / 60);
        const curTf = bridge.getTransform('cargo');
        const m = Math.hypot(curTf.angvel.x, curTf.angvel.z) + Math.hypot(curTf.linvel.x, curTf.linvel.y, curTf.linvel.z);
        if (m > peakMotion) peakMotion = m;
      });
      const summary = rupture.getSummary();
      expect(summary.ruptureCount).toBeGreaterThanOrEqual(2); // Real Rapier3D cascade snap fired!
      expect(summary.events[0].storedElasticEnergyJ).toBeGreaterThan(200);
      expect(peakMotion).toBeGreaterThan(1.5);

      const probeSnap = evaluateAsymmetricSnapAndCascade({
        bridge, coupler,
        snappedLink: { id: 'leg_probe', bodyA: 'hook_block', bodyB: 'cargo', worldA: { x: 2.8, y: 6.5, z: 1.1 }, worldB: { x: 2.8, y: 2.8, z: 1.1 }, restLengthM: 4.0, diameterMm: 24, material: 'wire' },
        massKg: 32000, cogLocalM: { x: 0.65, y: 0, z: 0.25 }, snapTensionN: 120000
      });
      expect(probeSnap.asymmetricTorqueNm).toBeGreaterThan(100000);
      expect(probeSnap.elasticEnergyJ).toBeGreaterThan(500);
    } finally {
      bridge.dispose();
    }
  });
});
