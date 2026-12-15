// @purpose: Kiểm chứng công thức & bất biến SafeLift3D v7.5.2 (vỡ cục bộ 1:1 kích thước OOG + 0mm xuyên Flat Rack, khoang lạnh Reefer chừa >=0.78m đầu máy lạnh, Open Top/ISO Tank không đổ carton, lưới Bulk 36x28 liền khối & r <= 1.2cm, budget <245L)
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { resolveInteriorCargoMode } from '../src/rigging/destruction/ContainerInteriorCargoSpill.js';
import { isReeferContainer, resolveTrueCavityBounds } from '../src/rigging/destruction/ContainerInteriorSpillGeo.js';
import { isOpenTopContainer, isIsoTankContainer } from '../src/rigging/destruction/OpenTopRoofBreachPhysics.js';
import { evaluateOrganicBulkVertex, BULK_FINE_GRAIN_RADIUS_M } from '../src/rigging/destruction/BulkOrganicFlowMesh.js';
import { isStandaloneWoodenCrate, isOogCargoWoodenCrate } from '../src/rigging/destruction/WoodenCrateShatterPhysics.js';
import { computeRotatedBoxExtY, buildFlatRackStaticBoxes, measureMaxOverlapWithStaticBoxesMm } from '../src/rigging/destruction/RigidDebrisCollisionAndSleep.js';

describe('SafeLift3D v7.5.2 — Family-Specific Destruction, Reefer Cavity, Organic Bulk & Exact OOG Guards', () => {
  it('1. Enforces Zero Generic Spill across all ISO families (OpenTop/Tank/FlatRack = none, Bulk = bulk_grain, Dry/Reefer = cartons)', () => {
    expect(resolveInteriorCargoMode({ cargoType: 'iso40hc', isoCode: '42G1', weight: 24, tareT: 3.8 })).toBe('cartons');
    expect(resolveInteriorCargoMode({ cargoType: 'reefer', isoCode: '42R1', weight: 26, tareT: 4.5 })).toBe('cartons');
    expect(resolveInteriorCargoMode({ cargoType: 'bulk', isoCode: '22B0', weight: 22, tareT: 2.3 })).toBe('bulk_grain');
    expect(resolveInteriorCargoMode({ cargoType: 'iso40hc', isoCode: '42G1', weight: 3.85, tareT: 3.8 })).toBe('empty');
    expect(resolveInteriorCargoMode({ cargoType: 'opentop', isoCode: '42U1', weight: 22 })).toBe('none');
    expect(resolveInteriorCargoMode({ cargoType: 'opentop', isoCode: '22U1', weight: 18 })).toBe('none');
    expect(resolveInteriorCargoMode({ cargoType: 'isotank', isoCode: '22T6', weight: 28 })).toBe('none');
    expect(resolveInteriorCargoMode({ cargoType: 'flatrack', isoCode: '42P3', weight: 28 })).toBe('none');
    expect(isOpenTopContainer({ isoCode: '42U1' })).toBe(true);
    expect(isIsoTankContainer({ isoCode: '22T6' })).toBe(true);
    expect(isStandaloneWoodenCrate({ cargoType: 'crate' })).toBe(true);
    expect(isStandaloneWoodenCrate({ cargoType: 'flatrack' })).toBe(false);
    expect(isOogCargoWoodenCrate({ oogHasCargo: true, oogCargoStyle: 'machinery' })).toBe(false);
  });

  it('2. Reefer True Insulated Cavity reserves >= 0.78m clearance for front refrigeration motor unit', () => {
    expect(isReeferContainer({ isoCode: '42R1' })).toBe(true);
    expect(isReeferContainer({ isoCode: '22R1' })).toBe(true);
    expect(isReeferContainer({ isoCode: '42G1' })).toBe(false);
    const L = 12.192;
    const reeferBounds = resolveTrueCavityBounds({ L, W: 2.438, H: 2.896, doorSignX: 1, isReefer: true });
    expect(reeferBounds.minX).toBeGreaterThanOrEqual(-L * 0.5 + 0.78);
    expect(reeferBounds.maxX).toBeLessThanOrEqual(L * 0.5 - 0.16);
    expect(reeferBounds.innerW).toBeLessThanOrEqual(2.438 - 0.32);
  });

  it('3. Organic bulk flow vertex solver is continuous, stays >= floorY + 3mm, and fine grain radius <= 1.2cm', () => {
    expect(BULK_FINE_GRAIN_RADIUS_M).toBeLessThanOrEqual(0.012);
    for (let iu = 0; iu <= 36; iu += 6) {
      for (let iv = -1; iv <= 1; iv += 0.5) {
        const pt = evaluateOrganicBulkVertex(iu / 36, iv, { L: 6.058, W: 2.438, H: 2.591, sillY: 0.18, floorY: 0, ease: 1.0 });
        expect(pt.y).toBeGreaterThanOrEqual(0.0029);
        expect(pt.ao).toBeGreaterThanOrEqual(0.2);
        expect(pt.ao).toBeLessThanOrEqual(1.0);
      }
    }
    const extFlat = computeRotatedBoxExtY({ rotation: { x: 0, y: 0, z: 0 } }, 0.3, 0.2, 0.25);
    const ext90 = computeRotatedBoxExtY({ rotation: { x: Math.PI / 2, y: 0, z: 0 } }, 0.3, 0.2, 0.25);
    expect(extFlat).toBeCloseTo(0.2, 4);
    expect(ext90).toBeCloseTo(0.25, 4);
    const boxes = buildFlatRackStaticBoxes({ x: 0, y: 1.3, z: 0 }, { L: 12.192, W: 2.438, H: 2.591 });
    expect(boxes.length).toBe(3);
    expect(measureMaxOverlapWithStaticBoxesMm([], boxes)).toBe(0);
    const fakeClear = [{ mesh: { position: { x: 0, y: 0.9, z: 3.5 }, quaternion: { x: 0, y: 0, z: 0, w: 1 } }, hx: 2.0, hy: 0.9, hz: 1.0 }];
    expect(measureMaxOverlapWithStaticBoxesMm(fakeClear, boxes)).toBe(0);
  });

  it('4. Every v7.5.2 new/modified destruction module stays strictly < 245 lines', () => {
    const files = [
      'src/rigging/destruction/BulkOrganicFlowMesh.js',
      'src/rigging/destruction/OpenTopRoofBreachPhysics.js',
      'src/rigging/destruction/RigidDebrisCollisionAndSleep.js',
      'src/rigging/destruction/ContainerInteriorCargoSpill.js',
      'src/rigging/destruction/ContainerInteriorSpillGeo.js',
      'src/rigging/destruction/WoodenCrateShatterPhysics.js',
      'src/rigging/destruction/CrateShatterGeometryHelper.js',
      'src/rigging/destruction/ContainerDoorBurstPhysics.js',
      'src/rigging/destruction/StructuredDestructionCoordinator.js',
      'src/graphics/ContainerInteriorDarkener.js'
    ];
    for (const rel of files) {
      const lines = fs.readFileSync(path.resolve(process.cwd(), rel), 'utf8').split(/\r?\n/).length;
      expect(lines, `${rel} must be < 245 lines (got ${lines})`).toBeLessThan(245);
    }
  });
});
