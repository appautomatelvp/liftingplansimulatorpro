// @purpose: Golden Test kiểm chứng lõi Visual 3D CAD Studio (10+ khối, khối đùn 2D Extrude, tính CoG theo thể tích với 1 tổng tải trọng chung 3B, Undo/Redo, Mirror, Snap-to-floor)
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import {
  autoGenerateFourCornerPadeyes,
  buildCadStarterPreset,
  computeCadSolidStats,
  createCadHistory,
  duplicateCadBlock,
  mirrorCadBlock,
  normalizeCadSolidDef,
  polygonArea2D,
  snapCadBlockToFloor
} from '../src/core/CadSolidSchema.js';
import { buildCadSolidGroup } from '../src/graphics/CadViewportBuilder.js';
import { buildCustomCargoGroup } from '../src/graphics/CustomCargoMeshBuilder.js';

describe('Visual 3D CAD Studio Core Schema (3B single total weight + Extrude 2D)', () => {
  it('computes volume-weighted CoG accurately under single totalWeightT (3B)', () => {
    const def = normalizeCadSolidDef({
      name: 'Asymmetric L-Module',
      totalWeightT: 30,
      blocks: [
        { id: 'big', shape: 'box', dims: { l: 2, w: 2, h: 2 }, pos: { x: 0, y: 1, z: 0 } },   // vol = 8 m³
        { id: 'small', shape: 'box', dims: { l: 1, w: 2, h: 1 }, pos: { x: 2, y: 0.5, z: 0 } } // vol = 2 m³
      ]
    });
    const stats = computeCadSolidStats(def);
    // Weighted center X = (0*8 + 2*2) / 10 = 0.4; BBox X in [-1, 2.5] -> geom center = 0.75 -> cogX = 0.4 - 0.75 = -0.35
    expect(stats.totalMassT).toBe(30);
    expect(stats.totalVolumeM3).toBeCloseTo(10, 2);
    expect(stats.cogWorld.x).toBeCloseTo(0.4, 3);
    expect(stats.cogX).toBeCloseTo(-0.35, 3);
  });

  it('supports 2D Sketch-to-Extrude polygons and computes polygon area + volume', () => {
    const lShape = [
      { x: 0, y: 0 }, { x: 2, y: 0 }, { x: 2, y: 1 },
      { x: 1, y: 1 }, { x: 1, y: 2 }, { x: 0, y: 2 }
    ];
    expect(polygonArea2D(lShape)).toBeCloseTo(3.0, 3); // 2x2 - 1x1 = 3 m²
    const def = normalizeCadSolidDef({
      name: 'Extruded Bracket',
      totalWeightT: 12,
      blocks: [{ id: 'ext1', shape: 'extrude_2d', dims: { l: 2, w: 2, h: 1.5 }, depth: 1.5, profile2d: lShape, pos: { x: 0, y: 0.75, z: 0 } }]
    });
    const stats = computeCadSolidStats(def);
    expect(stats.totalVolumeM3).toBeCloseTo(4.5, 2); // 3 m² * 1.5 m
  });

  it('handles Undo/Redo, Duplicate, Mirror, Snap-to-floor, and 4-corner padeyes cleanly', () => {
    let def = buildCadStarterPreset('pump_skid');
    const hist = createCadHistory(def);
    expect(hist.canUndo()).toBe(false);

    def = duplicateCadBlock(def, def.blocks[1].id);
    hist.push(def);
    expect(def.blocks.length).toBe(4);
    expect(hist.canUndo()).toBe(true);

    def = mirrorCadBlock(def, def.blocks[1].id, 'x');
    hist.push(def);
    expect(def.blocks.length).toBe(5);

    const undone = hist.undo();
    expect(undone.blocks.length).toBe(4);
    const redone = hist.redo();
    expect(redone.blocks.length).toBe(5);

    const floating = { ...def, blocks: def.blocks.map((b, i) => (i === 0 ? { ...b, pos: { ...b.pos, y: 5 } } : b)) };
    const snapped = snapCadBlockToFloor(floating, floating.blocks[0].id);
    expect(snapped.blocks[0].pos.y).toBeCloseTo(floating.blocks[0].dims.h * 0.5, 3);

    const withLugs = autoGenerateFourCornerPadeyes(def, 'top');
    expect(withLugs.padeyes).toHaveLength(4);
  });

  it('builds Three.js meshes for all 10 CAD shapes including extrude_2d and mounts via CustomCargoMeshBuilder', () => {
    const def = normalizeCadSolidDef({
      name: 'All Shapes Showcase',
      totalWeightT: 40,
      blocks: [
        { id: 'b1', shape: 'box', dims: { l: 2, w: 2, h: 1 }, pos: { x: 0, y: 0.5, z: 0 } },
        { id: 'b2', shape: 'cylinder', dims: { l: 2, w: 1, h: 1 }, pos: { x: 2, y: 0.5, z: 0 } },
        { id: 'b3', shape: 'sphere', dims: { l: 1, w: 1, h: 1 }, pos: { x: -2, y: 0.5, z: 0 } },
        { id: 'b4', shape: 'frustum', dims: { l: 1, w: 1, h: 1 }, pos: { x: 0, y: 1.5, z: 0 } },
        { id: 'b5', shape: 'torus', dims: { l: 1.2, w: 1.2, h: 0.4 }, pos: { x: 0, y: 2.2, z: 0 } },
        { id: 'b6', shape: 'ibeam', dims: { l: 3, w: 0.4, h: 0.5 }, pos: { x: 0, y: 0.25, z: 2 } },
        { id: 'b7', shape: 'skid', dims: { l: 4, w: 2, h: 0.3 }, pos: { x: 0, y: 0.15, z: 0 } },
        { id: 'b8', shape: 'pipe_hollow', dims: { l: 3, w: 1, h: 1 }, pos: { x: 0, y: 1.0, z: -2 } },
        { id: 'b9', shape: 'wedge', dims: { l: 2, w: 1, h: 1 }, pos: { x: 2, y: 1.0, z: 2 } },
        { id: 'b10', shape: 'extrude_2d', dims: { l: 2, w: 2, h: 1 }, depth: 1.2, profile2d: [{ x: 0, y: 0 }, { x: 2, y: 0 }, { x: 1, y: 1.5 }], pos: { x: -2, y: 1, z: -2 } }
      ],
      padeyes: [{ id: 'p1', label: 'LP1', pos: { x: 1, y: 2, z: 1 } }, { id: 'p2', label: 'LP2', pos: { x: -1, y: 2, z: -1 } }]
    });
    const studioBuilt = buildCadSolidGroup(THREE, def, { centered: false, selectedId: 'b1', showEdges: true });
    expect(studioBuilt.blockObjects.size).toBe(10);
    expect(studioBuilt.lugLocals).toHaveLength(2);

    const mounted = buildCustomCargoGroup(THREE, def);
    expect(mounted.stats.totalMassT).toBe(40);
    expect(mounted.lugLocals).toHaveLength(2);
  });
});
