// @purpose: Golden Test cho CustomCargoSchema (tính CoG gia quyền theo khối con, hộp bao, tai cẩu) và CustomCargoMeshBuilder (dựng lưới Three.js + padeye)
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import {
  createDefaultCustomCargoDef,
  validateCustomCargoDef,
  computeCustomCargoMassAndCoG,
  generateStandardLugPreset
} from '../src/core/CustomCargoSchema.js';
import { buildCustomCargoGroup } from '../src/graphics/CustomCargoMeshBuilder.js';
import { serializeCustomCargoRecord, parseCustomCargoRecord } from '../src/saas/custom_cargo_data.js';

describe('Custom 3D Cargo Composer Schema & Mesh Builder', () => {
  it('computes exact mass-weighted CoG offset and bounding envelope from multi-block assemblies', () => {
    const def = {
      name: 'Asymmetric Skid',
      blocks: [
        { id: 'b1', kind: 'box', x: -2, y: 1, z: 0, sx: 2, sy: 2, sz: 2, massT: 10 },
        { id: 'b2', kind: 'box', x: 2, y: 1, z: 0, sx: 2, sy: 2, sz: 2, massT: 30 }
      ],
      lugs: [
        { id: 'LP1', x: -2.5, y: 2, z: -0.8 },
        { id: 'LP2', x: 2.5, y: 2, z: -0.8 },
        { id: 'LP3', x: 2.5, y: 2, z: 0.8 },
        { id: 'LP4', x: -2.5, y: 2, z: 0.8 }
      ]
    };
    const stats = computeCustomCargoMassAndCoG(def);
    expect(stats.totalMassT).toBe(40);
    expect(stats.L).toBeCloseTo(6, 2);
    expect(stats.W).toBeCloseTo(2, 2);
    expect(stats.H).toBeCloseTo(2, 2);
    // Weighted center = (10*-2 + 30*2)/40 = +1.0 relative to geometric center 0
    expect(stats.cogX).toBeCloseTo(1.0, 2);
    expect(stats.cogZ).toBeCloseTo(0.0, 2);
  });

  it('builds a Three.js PBR group with shadows enabled and centered custom padeye lugs', () => {
    const def = createDefaultCustomCargoDef('Refinery Pump Unit');
    const built = buildCustomCargoGroup(THREE, def, null);
    expect(built.group).toBeInstanceOf(THREE.Group);
    expect(built.lugLocals.length).toBe(4);

    let meshCount = 0;
    built.group.traverse((o) => {
      if (o.isMesh) {
        meshCount += 1;
        expect(o.castShadow).toBe(true);
      }
    });
    expect(meshCount).toBeGreaterThanOrEqual(8);
  });

  it('serializes & parses Firestore custom cargo records safely and generates lug presets', () => {
    const def = validateCustomCargoDef(createDefaultCustomCargoDef('My Skid'));
    const rec = serializeCustomCargoRecord(def, 'uid_123');
    expect(rec.ownerUid).toBe('uid_123');
    expect(rec.totalMassT).toBe(19);
    const parsed = parseCustomCargoRecord(rec);
    expect(parsed.name).toBe('My Skid');
    expect(parsed.blocks.length).toBe(3);

    const lugs2 = generateStandardLugPreset({ L: 6, W: 2, H: 2, maxY: 2 }, 'pair2');
    expect(lugs2.length).toBe(2);
  });
});
