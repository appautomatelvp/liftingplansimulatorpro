// @purpose: Mutation Test Pha 5D.3 xác minh sửa Oracle AAA-U3 Loại B (<= 8 dòng) KHÔNG làm lọt lỗi UFO đứng im hay nổ Baumgarte vy > 6 m/s
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { createUniversalPhysicsOracle } from '../../src/debug/AaaUniversalPhysicsOracle.js';

function makeDummyScene() {
  const scene = new THREE.Scene(), root = new THREE.Group();
  root.name = 'Cargo_Payload_Root'; scene.add(root);
  return scene;
}

function runFrames(oracle, scene, frames) {
  const all = [];
  for (let i = 0; i < frames.length; i++) {
    const f = frames[i];
    const snap = {
      frameIndex: (i + 1) * 5, expectedJump: false, cargo: { minY: f.minY }, cargoPos: [0, f.minY + 1.2, 0],
      cargoVelY: f.vy, cables: f.cables || [], brokenCableCount: (f.cables || []).filter((c) => c.broken).length,
      rigs: [], stsDirectLocked: Boolean(f.stsLocked), measuredLiftLoadT: f.loadT ?? 0
    };
    const res = oracle.evaluate({
      scene, state: { poseLock: false, cargoType: 'iso20' },
      phy: { cargoVel: { x: 0, y: f.vy, z: 0 }, freeFall: f.freeFall ?? false, cables: [] },
      snap, ctx: { scenario: 'mutation_u3', actOrPhase: 'test' }, win: {}
    });
    all.push(...res.filter((v) => v.ruleId === 'AAA-U3'));
  }
  return all;
}

describe('L4 — Oracle AAA-U3 Type B Mutation Test (Pha 5D.3)', () => {
  it('Mutant 1 (0 live cables hovering minY=2.5m, vy=0): MUST report FAIL AAA-U3', () => {
    const oracle = createUniversalPhysicsOracle({ THREE }), scene = makeDummyScene();
    const cutCables = [0, 1, 2, 3].map((i) => ({ index: i, L0: 5, chord: 4.5, tensionT: 0, broken: true }));
    const v = runFrames(oracle, scene, [
      { minY: 2.5, vy: 0, cables: cutCables }, { minY: 2.5, vy: 0, cables: cutCables }, { minY: 2.5, vy: 0, cables: cutCables }
    ]);
    expect(v.length, 'Mutant 1 unsupported hover MUST be caught by AAA-U3').toBeGreaterThan(0);
    expect(v[0].measuredValue).toContain('hoverAirborne');
  });

  it('Mutant 2 (Baumgarte launch with 2 live cables, vy=+8.5 m/s): MUST report FAIL AAA-U3', () => {
    const oracle = createUniversalPhysicsOracle({ THREE }), scene = makeDummyScene();
    const twoLive = [0, 1, 2, 3].map((i) => ({ index: i, L0: 5, chord: 4.8, tensionT: 0, broken: i >= 2 }));
    const v = runFrames(oracle, scene, [{ minY: 2.8, vy: 8.5, cables: twoLive }, { minY: 3.1, vy: 8.5, cables: twoLive }]);
    expect(v.length, 'Mutant 2 abnormal upward Baumgarte velocity MUST be caught by AAA-U3').toBeGreaterThan(0);
  });

  it('Valid suspended / pendulum motion (4 cables vy=0 or 2 live cables vy=+1.8 m/s): MUST PASS', () => {
    const oracle = createUniversalPhysicsOracle({ THREE }), scene = makeDummyScene();
    const fourLive = [0, 1, 2, 3].map((i) => ({ index: i, L0: 5, chord: 4.94, tensionT: 0, broken: false }));
    expect(runFrames(oracle, scene, [
      { minY: 3.2, vy: 0, cables: fourLive, loadT: 22 }, { minY: 3.2, vy: 0, cables: fourLive, loadT: 22 }, { minY: 3.2, vy: 0, cables: fourLive, loadT: 22 }
    ])).toEqual([]);
    oracle.reset();
    const twoLive = [0, 1, 2, 3].map((i) => ({ index: i, L0: 5, chord: 4.7, tensionT: 0, broken: i >= 2 }));
    expect(runFrames(oracle, scene, [
      { minY: 2.0, vy: 1.8, cables: twoLive }, { minY: 2.1, vy: 1.4, cables: twoLive }, { minY: 2.15, vy: 0.9, cables: twoLive }
    ])).toEqual([]);
  });
});
