// @purpose: Chaos Monte-Carlo Golden Tests v7.0 (50 hạt giống ngẫu nhiên seed=1..50 trong Rapier3D WASM, UniversalSocketAndLockGraph ISO 1161 250kN, N-body Contact Pairs & Black-Box Scorer)
import fs from 'node:fs';
import path from 'node:path';
import { describe, it, expect } from 'vitest';
import { RiggingMultibodyBridge } from '../src/core/physics-world/RiggingMultibodyBridge.js';
import {
  createUniversalSocketAndLockGraph,
  buildIsoContainerCornerSockets,
  buildTwistlockBaySockets,
  ISO_1161_BREAK_FORCE_N
} from '../src/core/UniversalSocketAndLockGraph.js';
import { solveTrailerContactFromRapierPairs } from '../src/core/PerTrailerContactForceSolver.js';
import {
  generateStochasticScenario,
  evaluateSandboxTelemetryBlackBox
} from '../src/core/StochasticScenarioEngine.js';
import { detectDynamicEvent } from '../src/rigging/UnifiedHandoverController.js';

const ROOT = process.cwd();
const FORBIDDEN_BRANDS = /\b(Caterpillar|Liebherr|LTM\s*1200|LR\s*1300|Bromma|Stinis|ZPMC|Modulift|Crosby|Carrier|Thermo\s*King|Kato|Maersk|CMA\s*CGM|COSCO|Evergreen|Hapag[\s-]?Lloyd|Helac|Harting)\b/i;

function isFiniteVec(v) {
  return Boolean(v) && Number.isFinite(v.x) && Number.isFinite(v.y) && Number.isFinite(v.z);
}

describe('SafeLift3D v7.0 — Unreal AAA Autonomous Multibody Sandbox & 50-Seed Chaos Monte-Carlo', () => {
  it('1. Chaos Monte-Carlo across 50 random seeds (seed=1..50) in real Rapier3D WASM: 0 floor penetration, 0 NaN/Infinity & valid hazards', async () => {
    const distinctCargos = new Set();
    let jammedCount = 0;
    let cogHazardCount = 0;
    let worstFloorY = 10;

    // Determinism check: identical seed yields identical scenario
    const s1a = generateStochasticScenario(17);
    const s1b = generateStochasticScenario(17);
    expect(s1a.summaryEn).toBe(s1b.summaryEn);
    expect(s1a.hazards.hiddenCogOffsetM).toEqual(s1b.hazards.hiddenCogOffsetM);

    const bridge = await new RiggingMultibodyBridge({ fixedDt: 1 / 60, substeps: 6 }).init();
    try {
      for (let seed = 1; seed <= 50; seed++) {
        const sc = generateStochasticScenario(seed);
        distinctCargos.add(sc.cargo.isoCode || sc.cargo.cargoType);
        if (sc.hazards.jammedTwistlocks.active) jammedCount++;
        if (sc.hazards.significantCogHazard) cogHazardCount++;

        const { L, W, H, massT } = sc.cargo;
        const bodyId = `mc_cargo_${seed}`;
        // Spread 50 bodies cleanly on a non-overlapping floor grid inside 1 single Rapier3D world
        const gx = ((seed - 1) % 10 - 4.5) * 16.0;
        const gz = (Math.floor((seed - 1) / 10) - 2.0) * 5.0;
        if (seed === 1) {
          bridge._registerBody(
            { id: 'floor', type: 'fixed', position: { x: 0, y: -0.5, z: 0 } },
            { type: 'box', hx: 160, hy: 0.5, hz: 60, friction: 0.65, restitution: 0.04 }
          );
        }
        bridge.registerDynamicEntity(
          { id: bodyId, mass: massT * 1000, position: { x: gx, y: H * 0.5 + 0.02, z: gz }, linearDamping: 0.15, angularDamping: 0.8 },
          { type: 'box', hx: L * 0.5, hy: H * 0.5, hz: W * 0.5, friction: sc.hazards.weather.frictionMu, restitution: 0.05 },
          { x: sc.hazards.hiddenCogOffsetM.x, y: 0, z: sc.hazards.hiddenCogOffsetM.z },
          { l: L, h: H, w: W }
        );
      }

      // Step 30 physics frames (180 substeps) for all 50 simultaneous stochastic bodies in ONE Rapier3D World
      // Track per-frame displacement (Zero-Teleport), speed cap (|v| < 25 m/s), and energy boundedness
      const prevPos = new Map();
      let maxSpeedMps = 0;
      let maxStepJumpM = 0;
      for (let seed = 1; seed <= 50; seed++) {
        const tf0 = bridge.getTransform(`mc_cargo_${seed}`);
        prevPos.set(seed, { ...tf0.position });
      }
      for (let f = 0; f < 30; f++) {
        bridge.stepFrame(1 / 60);
        for (let seed = 1; seed <= 50; seed++) {
          const tf = bridge.getTransform(`mc_cargo_${seed}`);
          const spd = Math.hypot(tf.linvel.x, tf.linvel.y, tf.linvel.z);
          if (spd > maxSpeedMps) maxSpeedMps = spd;
          const p0 = prevPos.get(seed);
          const jump = Math.hypot(tf.position.x - p0.x, tf.position.y - p0.y, tf.position.z - p0.z);
          if (jump > maxStepJumpM) maxStepJumpM = jump;
          prevPos.set(seed, { ...tf.position });
        }
      }

      for (let seed = 1; seed <= 50; seed++) {
        const sc = generateStochasticScenario(seed);
        const tf = bridge.getTransform(`mc_cargo_${seed}`);
        expect(isFiniteVec(tf.position), `NaN position on seed ${seed}`).toBe(true);
        expect(isFiniteVec(tf.linvel), `NaN linvel on seed ${seed}`).toBe(true);
        const bottomY = tf.position.y - sc.cargo.H * 0.5;
        if (bottomY < worstFloorY) worstFloorY = bottomY;
        expect(bottomY, `Floor penetration on seed ${seed}: ${bottomY}`).toBeGreaterThanOrEqual(-0.008);
      }
      expect(maxSpeedMps, `Unphysical velocity explosion: ${maxSpeedMps} m/s`).toBeLessThan(25.0);
      expect(maxStepJumpM, `Teleport detected across 50 seeds: ${maxStepJumpM} m/frame`).toBeLessThan(0.45);
    } finally {
      bridge.dispose();
    }

    expect(distinctCargos.size).toBeGreaterThanOrEqual(15);
    expect(jammedCount).toBeGreaterThanOrEqual(8);
    expect(cogHazardCount).toBeGreaterThanOrEqual(12);
    expect(worstFloorY).toBeGreaterThanOrEqual(-0.008);
  }, 20000);

  it('2. Auto-engages ISO 1161 sockets within <=35mm & <=4deg, unlocks on 0deg & shears on >250kN overload', async () => {
    const bridge = await new RiggingMultibodyBridge({ fixedDt: 1 / 60, substeps: 6 }).init();
    try {
      const L = 12.192, W = 2.438, H = 2.591;
      bridge.buildRiggingChain({
        hookPos: { x: 0, y: 5.5, z: 0 },
        cargo: { massKg: 24000, L, W, H, pos: { x: 0, y: H * 0.5 + 0.01, z: 0 } },
        beam: { id: 'spreader_beam', type: 'container_spreader', L, W, H: 0.68, massKg: 12200, pos: { x: 0, y: H + 0.34 + 0.015, z: 0 } },
        skipHookCollider: true, floorY: 0
      });

      const graph = createUniversalSocketAndLockGraph();
      graph.registerBodySockets('cargo', buildIsoContainerCornerSockets('cargo', { L, W, H }));
      graph.registerBodySockets('spreader_beam', buildTwistlockBaySockets('spreader_beam', { spanX: L - 0.205, spanZ: 2.259, y: -0.34, locked: true, bayTag: 'sts' }));

      // 1. Engage all 4 corners automatically (gap = 5mm <= 35mm, angle = 0 <= 4 deg)
      const evEngage = graph.step({ bridge });
      expect(evEngage.filter((e) => e.type === 'socket_engaged').length).toBe(4);
      expect(graph.getActiveLocks().length).toBe(4);

      // 2. Shear 1 lock when external shear/tension exceeds 250 kN (ISO 1161 limit)
      const firstJointId = graph.getActiveLocks()[0].jointId;
      const evShear = graph.step({ bridge, externalLoadByJointN: { [firstJointId]: ISO_1161_BREAK_FORCE_N + 15000 } });
      expect(evShear.some((e) => e.type === 'socket_sheared' && e.jointId === firstJointId)).toBe(true);
      expect(graph.getActiveLocks().length).toBe(3);

      // 3. Unlock remaining 3 sockets to 0 deg -> frees all joints cleanly
      graph.setBodySocketsLockState('spreader_beam', false);
      const evUnlock = graph.step({ bridge });
      expect(evUnlock.filter((e) => e.type === 'socket_unlocked').length).toBe(3);
      expect(graph.getActiveLocks().length).toBe(0);
    } finally {
      bridge.dispose();
    }
  });

  it('3. Resolves N-Body Rapier Contact Pairs onto any trailer, activates 6-DOF Sandbox & scores Telemetry Black-Box', () => {
    // Any heavy body (e.g., 12.2t STS Spreader dropping off-center onto Trailer B) drives independent 3-DOF suspension
    const contact = solveTrailerContactFromRapierPairs({
      trailerBodyId: 'trailer_B',
      trailerSpec: { centerX: 0, centerZ: 6.2 },
      contactPairs: [
        { bodyA: 'trailer_B', bodyB: 'spreader_beam', normalForceN: 12200 * 9.81, worldPoint: { x: 2.4, y: 1.45, z: 6.8 }, closingSpeedMps: 0.65 },
        { bodyA: 'trailer_A', bodyB: 'cargo', normalForceN: 30000 * 9.81, worldPoint: { x: 0, y: 1.45, z: 0 }, closingSpeedMps: 0 }
      ]
    });
    expect(contact.contactCount).toBe(1);
    expect(contact.effectiveLoadT).toBeCloseTo(12.2, 1);
    expect(contact.leverX).toBeCloseTo(2.4, 2);
    expect(contact.leverZ).toBeCloseTo(0.6, 2);
    expect(contact.impactVyMps).toBeLessThan(-0.5);

    // Continuous 6-DOF Sandbox trigger from frame 1
    expect(detectDynamicEvent({ state: { autonomousSandboxMode: true }, phy: {} })).toEqual({
      triggered: true, reason: 'autonomous_6dof_sandbox'
    });

    // Black-Box Scorer: Safe Grade A vs Incident FAIL
    const sc = generateStochasticScenario(42);
    const safeRes = evaluateSandboxTelemetryBlackBox({ scenario: sc, telemetry: { seatErrorM: 0.008, maxTiltDeg: 1.4, maxWllUtilPct: 68, collisionCount: 0 } });
    expect(safeRes.grade).toBe('A');
    expect(safeRes.score).toBe(100);
    const failRes = evaluateSandboxTelemetryBlackBox({ scenario: sc, telemetry: { seatErrorM: 0.12, maxTiltDeg: 18, maxWllUtilPct: 140, collisionCount: 3, kingpinSheared: true } });
    expect(failRes.grade).toBe('FAIL');
    expect(failRes.criticalFailures).toContain('KINGPIN_SHEAR');
  });

  it('4. Enforces Physics Quarantine, <250L budget & 0% third-party brands across all v7.0 modules', () => {
    const v70Files = [
      'src/core/UniversalSocketAndLockGraph.js',
      'src/core/PerTrailerContactForceSolver.js',
      'src/core/StochasticScenarioEngine.js',
      'src/core/physics-world/RiggingMultibodyBridge.js',
      'src/rigging/UnifiedHandoverController.js',
      'src/rigging/UnifiedPhysicsRuntime.js',
      'src/sim/physics/beams/XpbdFrameOrchestrator.js',
      'src/ui/RandomScenarioSandboxPanel.js'
    ];
    for (const rel of v70Files) {
      const src = fs.readFileSync(path.join(ROOT, rel), 'utf8');
      const lines = src.split(/\r?\n/).length;
      expect(lines, `${rel} exceeded 250 lines (${lines})`).toBeLessThanOrEqual(250);
      expect(src, `Forbidden brand in ${rel}`).not.toMatch(FORBIDDEN_BRANDS);
      if (rel.startsWith('src/core/')) {
        expect(src).not.toMatch(/from\s+['"]three['"]|\bTHREE\b|\bwindow\b|\bdocument\b/);
      }
    }
  });
});
