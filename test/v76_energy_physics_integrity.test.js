// @purpose: Kiểm chứng công thức động năng Ek (v7.6), vách đặc 5 mặt 0mm xuyên, cấm cáp dây thun (<=1.012*L0 + CABLE_RUBBER_BAND Watchdog) & Physics Quarantine + giới hạn < 245 dòng
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { evaluateImpactEnergyTier } from '../src/core/ImpactEnergyDamageModel.js';
import { buildHollowContainerShell, enforceHollowShellContainment, measureHollowWallPenetrationMm } from '../src/rigging/destruction/HollowShellCollisionGuard.js';
import { enforceHookInextensibleCeiling, MAX_INEXTENSIBLE_CHORD_RATIO } from '../src/rigging/InextensibleCableGuard.js';
import { evaluateSixAaaRules } from '../src/debug/AaaWatchdogRules.js';

describe('SafeLift3D v7.6 — Kinetic Energy Damage, Solid Hollow Walls & Hard Inextensible Rope Law', () => {
  it('1. Kinetic Energy 3-tier model: 0.55m drop = light (0 burst/spill), 1.6m = moderate (single leaf), 4.0m 24t = severe (both leaves)', () => {
    const low = evaluateImpactEnergyTier({ massKg: 24000, dropHeightM: 0.55, impactSpeedMps: 3.2 });
    expect(low.tier).toBe('light');
    expect(low.doorBurst).toBe(false);
    expect(low.crateBreach).toBe(false);
    expect(low.cartonSpillCount).toBe(0);

    const mid = evaluateImpactEnergyTier({ massKg: 14000, dropHeightM: 1.4, impactSpeedMps: 5.2 });
    expect(mid.tier).toBe('moderate');
    expect(mid.doorBurst).toBe(true);
    expect(mid.doorMode).toBe('single_leaf');
    expect(mid.targetDoorMaxDeg).toBeGreaterThanOrEqual(20);
    expect(mid.targetDoorMaxDeg).toBeLessThanOrEqual(80);
    expect(mid.cartonSpillCount).toBeGreaterThanOrEqual(4);
    expect(mid.cartonSpillCount).toBeLessThanOrEqual(10);

    const high = evaluateImpactEnergyTier({ massKg: 24000, dropHeightM: 4.0, impactSpeedMps: 8.8 });
    expect(high.tier).toBe('severe');
    expect(high.energyKj).toBeGreaterThanOrEqual(280);
    expect(high.doorMode).toBe('both_leaves');
    expect(high.targetDoorMaxDeg).toBeGreaterThanOrEqual(110);
    expect(high.cartonSpillCount).toBeGreaterThanOrEqual(14);
  });

  it('2. Hollow 5-wall shell guard blocks Open Top tires from clipping steel walls (0mm penetration)', () => {
    const shell = buildHollowContainerShell({ x: 0, y: 1.295, z: 0 }, { x: 0, y: 0, z: 0, w: 1 }, { L: 12.192, W: 2.438, H: 2.591 }, 'opentop');
    expect(shell.slabs.length).toBe(5);
    const tire = { mesh: { position: new THREE.Vector3(0, 1.3, 1.18) }, hx: 0.4, hy: 0.8, hz: 0.4, insideBay: true, vel: new THREE.Vector3(0, 0, 4) };
    enforceHollowShellContainment(tire, shell, { floorY: 0, gapM: 0.015 });
    expect(measureHollowWallPenetrationMm([tire], shell)).toBe(0);
    expect(tire.mesh.position.z).toBeLessThan(shell.innerHalfZ);
  });

  it('3. Hard Inextensible Hook Ceiling prevents rubber-band cables (>1.012*L0) & Watchdog flags CABLE_RUBBER_BAND (>1.02)', () => {
    const phy = {
      hookPos: new THREE.Vector3(0, 9.5, 0),
      hookTarget: new THREE.Vector3(0, 10.5, 0),
      hookVel: new THREE.Vector3(0, 1.2, 0),
      cables: [{ role: 'leg', index: 0, L0: 5.0, swlT: 20, mblT: 120, broken: false, a: 'hook', b: 'cargo' }]
    };
    const attachWorld = (k) => (k === 'hook' ? phy.hookPos.clone() : new THREE.Vector3(0, 4.0, 0));
    const res = enforceHookInextensibleCeiling({ phy, state: { poseLock: false, slingType: 'chain' }, attachWorld });
    expect(res.clamped).toBe(true);
    const afterChord = attachWorld('hook').distanceTo(attachWorld('cargo'));
    expect(afterChord / 5.0).toBeLessThanOrEqual(MAX_INEXTENSIBLE_CHORD_RATIO + 0.001);

    const violations = evaluateSixAaaRules({
      frameIndex: 1, timeSec: 0.1,
      cables: [{ index: 0, broken: false, L0: 5.0, chord: 5.35, arcLen: 5.35, tensionT: 10 }]
    }, null, { scenario: 'rubberband_check' }, {});
    expect(violations.some((v) => v.ruleId === 'AAA_03_CABLE_LAW' && v.measuredValue.includes('CABLE_RUBBER_BAND'))).toBe(true);
  });

  it('4. Physics Quarantine (src/core/ImpactEnergyDamageModel.js = 0 Three/DOM) & all v7.6 files < 245 lines', () => {
    const coreSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/core/ImpactEnergyDamageModel.js'), 'utf8');
    expect(coreSrc).not.toMatch(/from\s+['"]three['"]|window\.|document\./);
    const files = [
      'src/core/ImpactEnergyDamageModel.js',
      'src/rigging/destruction/HollowShellCollisionGuard.js',
      'src/rigging/InextensibleCableGuard.js',
      'src/rigging/destruction/OpenTopRoofBreachPhysics.js',
      'src/rigging/destruction/CrateShatterGeometryHelper.js',
      'src/rigging/destruction/WoodenCrateShatterPhysics.js',
      'src/rigging/destruction/StructuredDestructionCoordinator.js',
      'src/rigging/destruction/ContainerDoorBurstPhysics.js',
      'src/rigging/destruction/ContainerInteriorCargoSpill.js',
      'src/rigging/destruction/BulkOrganicFlowMesh.js',
      'src/rigging/UnifiedPhysicsRuntime.js',
      'src/debug/AaaWatchdogRules.js'
    ];
    for (const rel of files) {
      const lines = fs.readFileSync(path.resolve(process.cwd(), rel), 'utf8').split(/\r?\n/).length;
      expect(lines, `${rel} must be < 245 lines (got ${lines})`).toBeLessThan(245);
    }
  });
});
