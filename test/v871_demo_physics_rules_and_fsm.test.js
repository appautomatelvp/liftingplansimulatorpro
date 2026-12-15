// @purpose: Kiểm định đơn vị & Mutation Test đỏ->xanh cho DEMO-P1..P6, LoadCentricDatumDriver và StsDemoStateMachine (v8.7.1 Pha B/C)
import { describe, it, expect } from 'vitest';
import {
  resolveLoadCentricDatumOffsetM,
  computeHookTargetFromLoadRef,
  createKinematicRateLimiter,
  sampleStsPortalTransferProfile
} from '../src/core/demo/LoadCentricDatumDriver.js';
import { createStsDemoStateMachine, evaluateStsTransitionGuard } from '../src/core/demo/StsDemoStateMachine.js';
import { createDemoPhysicsRuleEvaluator } from '../src/debug/AaaDemoPhysicsRules.js';
import { sampleStsSpreaderDockSequence } from '../src/core/DemoCraneMotionProfile.js';

function makeCleanStsFrames(n = 20) {
  const frames = [];
  for (let f = 0; f < n; f++) {
    const z = f * 0.01;
    const cargoY = 2.91;
    const sprY = cargoY + 2.591 * 0.5 + 0.34;
    const hookY = sprY + 0.22;
    frames.push({
      frame: f, tSec: f / 60, beamType: 'container_spreader', stsAttachMode: 'direct',
      stsLocked: true, cargoH: 2.591, ohfStackM: 0, expectedHeadblockGapM: 0.22,
      hookPos: { x: 0, y: hookY, z }, spreaderPos: { x: 0, y: sprY, z }, cargoPos: { x: 0, y: cargoY, z },
      cables: [{ id: 'leg_0', L0: 2.5, chord: 2.5, arc: 2.5, tensionT: 6.0, broken: false, virtualConstraint: false }],
      isIntentionalFaultFrame: false, trailerLockedUnderLoad: false, pinErrorM: 0, heightAboveRoofM: 0
    });
  }
  return frames;
}

describe('SafeLift3D v8.7.1 — LoadCentricDatumDriver, STS Guard FSM & DEMO-P1..P6 Mutation Suite', () => {
  it('1. LoadCentricDatumDriver computes exact datum offsets and enforces v/a/jerk rate limits with zero teleport', () => {
    expect(resolveLoadCentricDatumOffsetM({ mode: 'sts_direct', cargoH: 2.591 })).toBeCloseTo(3.151, 3);
    expect(resolveLoadCentricDatumOffsetM({ mode: 'sts_ohf', cargoH: 2.591 })).toBeCloseTo(3.151 + 2.438, 3);
    expect(resolveLoadCentricDatumOffsetM({ mode: 'hook', cargoH: 2.591, tautCableStackM: 7.42 })).toBeCloseTo(7.42, 3);

    const ht = computeHookTargetFromLoadRef({ loadRef: { x: 1, y: 1.58, z: 5.84 }, datumOffsetM: 3.151 });
    expect(ht).toEqual({ x: 1, y: 4.731, z: 5.84 });

    const lim = createKinematicRateLimiter({ pos: { x: 0, y: 4.73, z: 0 }, maxSpeedMps: 2.2, maxAccelMps2: 2.0, maxJerkMps3: 12.0 });
    let prev = lim.getPos(), prevV = { x: 0, y: 0, z: 0 }, maxStep = 0, maxV = 0, maxA = 0;
    for (let i = 0; i < 400; i++) {
      const r = lim.stepToward({ x: 0, y: 8.5, z: 5.84 }, 1 / 60);
      const stepD = Math.hypot(r.pos.x - prev.x, r.pos.y - prev.y, r.pos.z - prev.z);
      const v = stepD * 60;
      const a = Math.hypot((r.vel.x - prevV.x) * 60, (r.vel.y - prevV.y) * 60, (r.vel.z - prevV.z) * 60);
      maxStep = Math.max(maxStep, stepD); maxV = Math.max(maxV, v); maxA = Math.max(maxA, a);
      prev = r.pos; prevV = r.vel;
    }
    expect(maxStep).toBeLessThanOrEqual(0.04);
    expect(maxV).toBeLessThanOrEqual(2.25);
    expect(maxA).toBeLessThanOrEqual(2.5);
    expect(lim.getPos().z).toBeCloseTo(5.84, 2);
  });

  it('2. Dock starts smoothly from current height (0 jump at u=0) & STS L-profile uses vertical lift -> horizontal traverse -> vertical lower', () => {
    const s0 = sampleStsSpreaderDockSequence(0, { startHeightAboveRoofM: 0 });
    expect(s0.heightAboveRoofM).toBe(0);
    expect(s0.offsetX).toBe(0);
    expect(s0.offsetZ).toBe(0);

    const pLift = sampleStsPortalTransferProfile(0.28, { pointA: { x: 0, y: 1.5, z: 0 }, pointB: { x: 0, y: 1.5, z: 6.0 } });
    expect(pLift.phase).toBe('lift_vertical');
    expect(pLift.z).toBe(0);
    const pTrav = sampleStsPortalTransferProfile(0.50, { pointA: { x: 0, y: 1.5, z: 0 }, pointB: { x: 0, y: 1.5, z: 6.0 } });
    expect(pTrav.phase).toBe('traverse_horizontal');
    expect(pTrav.y).toBeCloseTo(5.1, 1);
    const pLow = sampleStsPortalTransferProfile(0.72, { pointA: { x: 0, y: 1.5, z: 0 }, pointB: { x: 0, y: 1.5, z: 6.0 } });
    expect(pLow.phase).toBe('lower_vertical');
    expect(Math.abs(pLow.z - 6.0)).toBeLessThan(0.15);
  });

  it('3. StsDemoStateMachine blocks unsafe lock/lift/raise transitions & advances only when guards pass', () => {
    const fsm = createStsDemoStateMachine({ initialState: 'LAND' });
    // Red: unseated (20mm gap) -> MUST hold!
    const badLock = fsm.requestTransition('LOCK', { pinErrorM: 0.02, heightAboveRoofM: 0.02 }, 1.0);
    expect(badLock.transitioned).toBe(false);
    expect(badLock.retryNextBeat).toBe(true);
    // Green: seated within 2mm -> locks!
    const okLock = fsm.requestTransition('LOCK', { pinErrorM: 0.002, heightAboveRoofM: 0.002 }, 1.5);
    expect(okLock.transitioned).toBe(true);
    // Red: source trailer still locked -> cannot CHECK_LIFT
    expect(evaluateStsTransitionGuard('UNLOCK_SOURCE', 'CHECK_LIFT', { stsLocked: true, sourceHasTwistlocks: true, sourceTrailerUnlocked: false }).allowed).toBe(false);
    // Red: spreader still locked -> cannot RAISE_EMPTY
    expect(evaluateStsTransitionGuard('UNLOCK_SPREADER', 'RAISE_EMPTY', { stsLocked: true, targetHasTwistlocks: true, targetTrailerLocked: true }).allowed).toBe(false);
    // Green: spreader unlocked & target locked -> can RAISE_EMPTY
    expect(evaluateStsTransitionGuard('UNLOCK_SPREADER', 'RAISE_EMPTY', { stsLocked: false, targetHasTwistlocks: true, targetTrailerLocked: true }).allowed).toBe(true);
  });

  it('4. Mutation Tests (RED -> GREEN) verify every single rule DEMO-P1 through DEMO-P6 fires on injected defects', () => {
    // Baseline clean sequence -> 0 violations across all 6 rules
    const cleanEval = createDemoPhysicsRuleEvaluator();
    makeCleanStsFrames(20).forEach((fr) => cleanEval.evaluateFrame(fr));
    expect(cleanEval.getSummary().total).toBe(0);

    // Mutation P1: hook drifts 0.80 m away from spreader -> RED DEMO-P1
    const e1 = createDemoPhysicsRuleEvaluator();
    const f1 = makeCleanStsFrames(5);
    f1[3].hookPos.z += 0.80;
    f1.forEach((fr) => e1.evaluateFrame(fr));
    expect(e1.getSummary().counts['DEMO-P1']).toBeGreaterThan(0);

    // Mutation P2: locked container drifts 15 mm below spreader -> RED DEMO-P2
    const e2 = createDemoPhysicsRuleEvaluator();
    const f2 = makeCleanStsFrames(5);
    f2[3].cargoPos.y -= 0.015;
    f2.forEach((fr) => e2.evaluateFrame(fr));
    expect(e2.getSummary().counts['DEMO-P2']).toBeGreaterThan(0);

    // Mutation P3: kinematic acceleration spike > 3 m/s^2 (step 0.08m -> v=4.8 m/s) -> RED DEMO-P3
    const e3 = createDemoPhysicsRuleEvaluator();
    const f3 = makeCleanStsFrames(5);
    f3[3].spreaderPos.y += 0.08; f3[3].hookPos.y += 0.08; f3[3].cargoPos.y += 0.08;
    f3.forEach((fr) => e3.evaluateFrame(fr));
    expect(e3.getSummary().counts['DEMO-P3']).toBeGreaterThan(0);

    // Mutation P4a: physical cable stretches > 1.012*L0 -> RED DEMO-P4
    const e4a = createDemoPhysicsRuleEvaluator();
    const f4a = makeCleanStsFrames(5);
    f4a[2].cables[0].chord = 2.5 * 1.03;
    f4a.forEach((fr) => e4a.evaluateFrame(fr));
    expect(e4a.getSummary().counts['DEMO-P4']).toBeGreaterThan(0);

    // Mutation P4b: slack cable carries tension > 0 -> RED DEMO-P4
    const e4b = createDemoPhysicsRuleEvaluator();
    const f4b = makeCleanStsFrames(5);
    f4b[2].cables[0].chord = 2.1; f4b[2].cables[0].arc = 2.1; f4b[2].cables[0].tensionT = 2.5;
    f4b.forEach((fr) => e4b.evaluateFrame(fr));
    expect(e4b.getSummary().counts['DEMO-P4']).toBeGreaterThan(0);

    // Mutation P5: lock while unseated (+0.20 m above roof) -> RED DEMO-P5
    const e5 = createDemoPhysicsRuleEvaluator();
    const f5 = makeCleanStsFrames(5);
    f5[1].stsLocked = false; f5[2].stsLocked = true; f5[2].heightAboveRoofM = 0.20;
    f5.forEach((fr) => e5.evaluateFrame(fr));
    expect(e5.getSummary().counts['DEMO-P5']).toBeGreaterThan(0);

    // Mutation P6: spreader teleports +0.25 m in 1 frame (> 0.15 m/frame) -> RED DEMO-P6
    const e6 = createDemoPhysicsRuleEvaluator();
    const f6 = makeCleanStsFrames(5);
    f6[3].spreaderPos.y += 0.25; f6[3].hookPos.y += 0.25; f6[3].cargoPos.y += 0.25;
    f6.forEach((fr) => e6.evaluateFrame(fr));
    expect(e6.getSummary().counts['DEMO-P6']).toBeGreaterThan(0);
  });
});
