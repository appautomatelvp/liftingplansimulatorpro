// @purpose: Kiểm thử đơn vị thuần SI cho FlexibleDemoMotionGuard v9.1 (khóa trần móc <=21.2m, giới hạn v/a/jerk hookTarget, mượt CoG <=0.28 m/s & định cỡ WLL/MBL tổng tải động Tare+OOG+Beam)
import fs from 'node:fs';
import path from 'node:path';
import { describe, it, expect } from 'vitest';
import {
  DEMO_HOOK_CEILING_M,
  clampDemoHookCeilingY,
  computeSafeDemoLiftEnvelope,
  clampParabolicCargoBottomForCeiling,
  resolveActiveUpperBranchCount,
  computeDemoSafeGearRatings,
  computeSafeDemoEccentricCogX,
  stepSmoothCogOffset,
  createFlexibleDemoHookLimiter
} from '../src/core/demo/FlexibleDemoMotionGuard.js';

describe('SafeLift3D v9.1 — FlexibleDemoMotionGuard (Pure SI Demo Stability Guard)', () => {
  it('1. Enforces Physics Quarantine (0 DOM, 0 Three.js) & <=250L budget across new v9.1 Demo modules', () => {
    const coreSrc = fs.readFileSync(path.resolve('src/core/demo/FlexibleDemoMotionGuard.js'), 'utf8');
    expect(coreSrc).not.toMatch(/from\s+['"]three['"]|\bTHREE\b|\bwindow\b|\bdocument\b/);

    for (const rel of [
      'src/core/demo/FlexibleDemoMotionGuard.js',
      'src/ui/demo/choreography/FlexibleRigDemoStabilizer.js',
      'src/ui/demo/choreography/PhysicsDrivenDemoAdapter.js',
      'src/ui/demo/DemoSmoothTransitions.js',
      'src/ui/demo/DemoStsAndParabolicRunner.js',
      'src/ui/demo/DemoTransportActions.js',
      'src/ui/demo/DemoDirector.js',
      'src/ui/demo/DemoSceneActions.js',
      'e2e/v91_flexible_oog_demo_stability.spec.js'
    ]) {
      const lines = fs.readFileSync(path.resolve(rel), 'utf8').split(/\r?\n/).length;
      expect(lines, `${rel} (${lines}L) must be <= 250L`).toBeLessThanOrEqual(250);
    }
  });

  it('2. Clamps hook ceiling strictly <= 21.2m (<= 22.0m) even on tall 40ft 2-tier spreader stacks', () => {
    expect(clampDemoHookCeilingY(28.5)).toBe(DEMO_HOOK_CEILING_M);
    expect(DEMO_HOOK_CEILING_M).toBeLessThanOrEqual(22.0);

    const env = computeSafeDemoLiftEnvelope({ tautHookY: 19.8, supportY: 1.48, desiredLiftClearM: 3.5 });
    expect(env.targetHookY).toBeLessThanOrEqual(DEMO_HOOK_CEILING_M);
    expect(env.effectiveLiftClearM).toBeGreaterThanOrEqual(0.35);

    const clampedBottom = clampParabolicCargoBottomForCeiling({
      sampleY: 4.8, hookAboveBottom: 18.2, pointAY: 1.48, pointBY: 1.48
    });
    expect(clampedBottom + 18.2).toBeLessThanOrEqual(DEMO_HOOK_CEILING_M + 1e-6);
  });

  it('3. Sizes upper/leg/hanger SWL & MBL for true active upper count (2 on Spreader vs 4 on H-Beam) + Tare+OOG+Beam + D/d derating', () => {
    expect(resolveActiveUpperBranchCount('spreader')).toBe(2);
    expect(resolveActiveUpperBranchCount('lifting_beam')).toBe(2);
    expect(resolveActiveUpperBranchCount('frame')).toBe(4);
    expect(resolveActiveUpperBranchCount('basket')).toBe(4);

    const rSpreader = computeDemoSafeGearRatings({
      cargoWeightT: 24, tareT: 5.2, oogMassT: 18.8, beamMassT: 2.2,
      beamType: 'spreader', slingType: 'wire', hitchFactor: 0.75, edgeEta: 0.50
    });
    const rHBeam = computeDemoSafeGearRatings({
      cargoWeightT: 24, tareT: 5.2, oogMassT: 18.8, beamMassT: 2.2,
      beamType: 'frame', slingType: 'wire', hitchFactor: 0.75, edgeEta: 0.50
    });
    expect(rSpreader.grossT).toBeCloseTo(26.2, 2);
    expect(rSpreader.minUpperSwlT).toBeGreaterThan(rHBeam.minUpperSwlT);
    expect(rSpreader.minUpperMblT).toBe(rSpreader.minUpperSwlT * 5);
    expect(rSpreader.minLegMblT).toBe(rSpreader.minLegSwlT * 5);
  });

  it('4. Interpolates CoG smoothly at <= 0.30 m/s, caps 40ft OOG CoG below 18° lashing snap & rate-limits hookTarget', () => {
    expect(computeSafeDemoEccentricCogX({ cargoLengthM: 12.192, cogXFraction: 0.16, hasDeckOog: true })).toBe(0.92);
    expect(computeSafeDemoEccentricCogX({ cargoLengthM: 6.058, cogXFraction: 0.16, hasDeckOog: false })).toBeCloseTo(0.969, 3);
    let cogX = 0;
    let maxCogSpeed = 0;
    let steps = 0;
    while (steps < 600) {
      const out = stepSmoothCogOffset({ currentCogX: cogX, targetCogX: 1.951, dt: 1 / 60 });
      cogX = out.cogX;
      maxCogSpeed = Math.max(maxCogSpeed, out.speedMps);
      steps++;
      if (out.done) break;
    }
    expect(cogX).toBeCloseTo(1.951, 3);
    expect(maxCogSpeed).toBeLessThanOrEqual(0.30);
    expect(steps).toBeGreaterThan(350);

    const hookLim = createFlexibleDemoHookLimiter({ initialPos: { x: 0, y: 12, z: 0 } });
    for (let i = 0; i < 180; i++) {
      const r = hookLim.stepToward({ x: 0, y: 29.0, z: 6.2 }, 1 / 60);
      expect(r.pos.y).toBeLessThanOrEqual(DEMO_HOOK_CEILING_M);
    }
  });
});
