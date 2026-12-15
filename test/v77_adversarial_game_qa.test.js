// @purpose: Kiểm chứng 5 luật QA Game khắt khe v7.7 trong AaaWatchdogRules (cửa mở trên không, cửa xuyên sàn, sai vật liệu gỗ, mảnh vỡ/hàng rời lơ lửng, vách FrontSide) & ngân sách < 245 dòng
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { evaluateSixAaaRules } from '../src/debug/AaaWatchdogRules.js';

describe('SafeLift3D v7.7 — 5 Strict Game QA Watchdog Rules & Budgets', () => {
  it('1. Flags NO_AIRBORNE_DOOR_BURST, NO_DOOR_FLOOR_CLIP, STRICT_MATERIAL_DEBRIS, NO_FLOATING_DEBRIS_OR_SPILL & DOUBLE_SIDED_CONTAINER_SHELL', () => {
    const snap = {
      frameIndex: 10, timeSec: 1.0, cables: [],
      destructionQa: {
        cargoMinY: 1.45,
        maxDoorAngleDeg: 28.0,
        doorWorldMinY: -0.042,
        isWoodCrateCargo: false,
        woodDebrisCount: 6,
        maxSettledDebrisMinY: 0.48,
        interiorBulkPokeOutMm: 62.5,
        frontSideShellCount: 4,
        frontSideSampleName: 'SideWall_Mesh'
      }
    };
    const out = evaluateSixAaaRules(snap, null, { scenario: 'qa_rule_test' }, {});
    const ids = out.map((v) => v.ruleId);
    expect(ids).toContain('NO_AIRBORNE_DOOR_BURST');
    expect(ids).toContain('NO_DOOR_FLOOR_CLIP');
    expect(ids).toContain('STRICT_MATERIAL_DEBRIS');
    expect(ids).toContain('NO_FLOATING_DEBRIS_OR_SPILL');
    expect(ids).toContain('DOUBLE_SIDED_CONTAINER_SHELL');
    expect(out.filter((v) => v.ruleId === 'NO_FLOATING_DEBRIS_OR_SPILL').length).toBe(2);
  });

  it('2. Passes cleanly (0 violations) when all 5 Game QA invariants are respected', () => {
    const snap = {
      frameIndex: 20, timeSec: 2.0, cables: [],
      destructionQa: {
        cargoMinY: 0.0,
        maxDoorAngleDeg: 135.0,
        doorWorldMinY: 0.018,
        isWoodCrateCargo: true,
        woodDebrisCount: 10,
        maxSettledDebrisMinY: 0.004,
        interiorBulkPokeOutMm: 0,
        frontSideShellCount: 0,
        frontSideSampleName: ''
      }
    };
    const out = evaluateSixAaaRules(snap, null, { scenario: 'qa_clean_test' }, {});
    expect(out).toEqual([]);
  });

  it('3. Every v7.7 new/modified module stays strictly < 245 lines', () => {
    const files = [
      'src/debug/AaaDestructionQaProbe.js',
      'src/debug/AaaSceneRealityWatchdog.js',
      'src/debug/AaaWatchdogRules.js',
      'src/graphics/IsoContainerGlbLoader.js',
      'src/graphics/ContainerPaintAndContrast.js',
      'src/rigging/destruction/ContainerDoorBurstPhysics.js',
      'src/rigging/destruction/BulkOrganicFlowMesh.js',
      'src/rigging/destruction/ContainerInteriorCargoSpill.js',
      'src/rigging/destruction/CrateShatterGeometryHelper.js',
      'src/rigging/destruction/WoodenCrateShatterPhysics.js',
      'src/rigging/destruction/StructuredDestructionCoordinator.js',
      'src/rigging/UnifiedPhysicsRuntime.js'
    ];
    for (const rel of files) {
      const lines = fs.readFileSync(path.resolve(process.cwd(), rel), 'utf8').split(/\r?\n/).length;
      expect(lines, `${rel} must be < 245 lines (got ${lines})`).toBeLessThan(245);
    }
  });
});
