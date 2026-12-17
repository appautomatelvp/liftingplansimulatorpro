// @purpose: Unit tests V9.9.7 — per-item 3D pick/edit isolation, market SWL sizing, SL-CHB65/HB65 360 swivel & port stock integer slings
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import {
  PORT_STOCK_SLING_LENGTHS_M,
  solveOptimalPortSlingLength,
  ensureSafeRatedSwlT,
  solveMarketRiggingDimensions,
  solveMarketShackleSpec,
  computeSwivelledRamshornHornsLocal,
  assignCornersToSwivelledHorns,
  solveQcSpecialRigLayout,
  resolveDefaultQcSubRigMode
} from '../src/core/index.js';
import { computeStsTargets } from '../src/core/sts/StsSuiteSpecs.js';
import {
  freezeUnselectedSiblingSpecs,
  areAllActiveTierCablesSelected,
  pickBestGearAtScreenPoint,
  collectFullSpanGearInScreenRect
} from '../src/sim/gear/modules/GearFullSpanHitHelper.js';

describe('V9.9.7 Port Stock Integer Slings & Market SWL Sizing', () => {
  it('picks integer stock sling lengths (2,4,6,8,10,12m) within 45-60 deg band and supports 2-sling extensions', () => {
    const r40 = solveOptimalPortSlingLength({ horizSpanM: 4.3, minVertDropM: 2.0, preferMinAngleDeg: 50, minSafeAngleDeg: 45, maxTargetAngleDeg: 62 });
    expect(PORT_STOCK_SLING_LENGTHS_M).toContain(r40.lengthM);
    expect(r40.angleDeg).toBeGreaterThanOrEqual(45);
    expect(r40.angleDeg).toBeLessThanOrEqual(62);
    expect(r40.isCoupled).toBe(false);

    const wide = solveOptimalPortSlingLength({ horizSpanM: 9.2, minVertDropM: 4.0, preferMinAngleDeg: 50, minSafeAngleDeg: 45, maxTargetAngleDeg: 62 });
    expect(wide.isCoupled).toBe(true);
    expect(wide.lengthM).toBeGreaterThan(12);
    expect(wide.angleDeg).toBeGreaterThanOrEqual(45);
  });

  it('auto-upgrades SWL for heavy loads and enforces real market diameters >= thin baseline', () => {
    const safe12 = ensureSafeRatedSwlT({ suspendedWeightT: 24, legCount: 4, angleDeg: 85, minFloorSwlT: 12 });
    expect(safe12).toBe(12);
    const heavyUpper = ensureSafeRatedSwlT({ suspendedWeightT: 58, legCount: 2, angleDeg: 50, minFloorSwlT: 25 });
    expect(heavyUpper).toBeGreaterThan(25);

    const wire12 = solveMarketRiggingDimensions({ slingType: 'wire', swlT: 12 });
    const wire25 = solveMarketRiggingDimensions({ slingType: 'wire', swlT: 25 });
    const chain12 = solveMarketRiggingDimensions({ slingType: 'chain', swlT: 12, grade: 'g80' });
    const chain25 = solveMarketRiggingDimensions({ slingType: 'chain', swlT: 25, grade: 'g80' });
    const web12 = solveMarketRiggingDimensions({ slingType: 'web', swlT: 12 });
    expect(wire12.diaMm).toBe(30);
    expect(wire25.diaMm).toBe(42);
    expect(chain12.diaMm).toBe(20);
    expect(chain25.diaMm).toBe(30);
    expect(web12.diaMm).toBe(300);
    expect(wire25.diaMm).toBeGreaterThan(wire12.diaMm);

    const sh25 = solveMarketShackleSpec(25);
    expect(sh25.pinMm).toBeGreaterThanOrEqual(50);
    expect(sh25.jawMm).toBeGreaterThanOrEqual(72);
  });
});

describe('V9.9.7 SL-CHB65 & SL-HB65 Fixed Dimensions, 360 Swivel & Sub-Rigs', () => {
  it('locks fixed outer dimensions for hook_beam & headblock and chooses Ramshorn + Modular Spreader for 40ft cargo', () => {
    const tChb = computeStsTargets('hook_beam', '40ft');
    const tHb = computeStsTargets('headblock', '40ft');
    expect(tChb.extLenM).toBe(5.36);
    expect(tChb.extWidthM).toBe(2.04);
    expect(tHb.extLenM).toBe(5.20);
    expect(tHb.extWidthM).toBe(2.20);

    expect(resolveDefaultQcSubRigMode({ fleet: 'hook_beam', cargoLengthM: 12.192, cargoWeightT: 28, isContainer: true })).toBe('ramshorn_spreader');
    expect(resolveDefaultQcSubRigMode({ fleet: 'hook_beam', cargoLengthM: 6.058, cargoWeightT: 18, isContainer: true })).toBe('ramshorn_4leg');
  });

  it('rotates Ramshorn horns cleanly 0..360 deg without crossing legs and solves seated integer cables', () => {
    const horns90 = computeSwivelledRamshornHornsLocal(90, 0.38, 0.314);
    expect(Math.abs(horns90[0].x)).toBeLessThan(1e-3);
    expect(horns90[0].z).toBeCloseTo(0.314, 3);
    expect(horns90[1].z).toBeCloseTo(-0.314, 3);

    const corners = [
      { idx: 0, x: 3.0, z: 1.2 }, { idx: 1, x: -3.0, z: 1.2 },
      { idx: 2, x: -3.0, z: -1.2 }, { idx: 3, x: 3.0, z: -1.2 }
    ];
    const assign = assignCornersToSwivelledHorns(corners, horns90);
    expect(assign[0].hornIdx).toBe(0);
    expect(assign[1].hornIdx).toBe(0);
    expect(assign[2].hornIdx).toBe(1);
    expect(assign[3].hornIdx).toBe(1);

    const lay40 = solveQcSpecialRigLayout({
      fleet: 'hook_beam', subRigMode: 'ramshorn_spreader',
      cargoHalfX: 6.0, cargoHalfZ: 1.2, cargoTopY: 2.6, cargoWeightT: 28, isContainer: true
    });
    expect(PORT_STOCK_SLING_LENGTHS_M).toContain(lay40.tier1.lengthM);
    expect(PORT_STOCK_SLING_LENGTHS_M).toContain(lay40.tier2.lengthM);
    expect(lay40.assemblyY).toBeLessThan(20);
    expect(lay40.assemblyY - 0.34).toBeGreaterThan(lay40.beamCenterY + 0.3);
  });
});

describe('V9.9.7 Anywhere-On-Span Picking, Full-Span Marquee & Per-Item Edit Isolation', () => {
  it('picks a cable near its quarter-point end hardware and isolates edits away from unselected sibling legs', () => {
    const prevWin = globalThis.window;
    globalThis.window = { innerWidth: 1600, innerHeight: 900 };
    try {
      const cam = new THREE.PerspectiveCamera(45, 16 / 9, 0.1, 100);
      cam.position.set(0, 6, 14);
      cam.lookAt(0, 3, 0);
      cam.updateMatrixWorld(true);

      const makeSling = (role, index, a, b) => ({
        drawMeta: { role, index },
        pathPoints: [0, 0.25, 0.5, 0.75, 1].map((t) => new THREE.Vector3().lerpVectors(a, b, t)),
        group: { visible: true },
        endEyeA: null, endEyeB: null, chainTopA: null, chainBotB: null, webEyeA: null, webEyeB: null
      });
      const pool = [
        makeSling('leg', 0, new THREE.Vector3(-4, 6, 0), new THREE.Vector3(-5, 1, 0)),
        makeSling('leg', 1, new THREE.Vector3(4, 6, 0), new THREE.Vector3(5, 1, 0))
      ];
      const quarterPt3d = new THREE.Vector3(-4.25, 4.75, 0).project(cam);
      const sx = (quarterPt3d.x * 0.5 + 0.5) * 1600;
      const sy = (-quarterPt3d.y * 0.5 + 0.5) * 900;

      const hit = pickBestGearAtScreenPoint(sx, sy, 44, {
        THREE, getCamera: () => cam, sling3DPool: pool, hwMeshes: [], phy: null
      });
      expect(hit).toEqual({ kind: 'sling', role: 'leg', index: 0, memberId: null });

      const rectHit = collectFullSpanGearInScreenRect(sx - 15, sy - 15, sx + 15, sy + 15, {
        THREE, getCamera: () => cam, sling3DPool: pool, hwMeshes: []
      });
      expect(rectHit).toEqual([{ kind: 'sling', role: 'leg', index: 0, memberId: null }]);

      const state = {
        slingType: 'chain', wllPerLeg: 12,
        gear: {
          legs: [
            { lengthM: null, slingType: null, swlT: null, diaMm: null, userSet: false },
            { lengthM: null, slingType: null, swlT: null, diaMm: null, userSet: false }
          ]
        }
      };
      const phy = {
        cables: [
          { role: 'leg', index: 0, L0: 4.0, a: { kind: 'body', body: { x: new THREE.Vector3(-4, 6, 0), q: new THREE.Quaternion() }, local: new THREE.Vector3() }, b: { kind: 'cargo', index: 0 } },
          { role: 'leg', index: 1, L0: 4.0, a: { kind: 'body', body: { x: new THREE.Vector3(4, 6, 0), q: new THREE.Quaternion() }, local: new THREE.Vector3() }, b: { kind: 'cargo', index: 1 } }
        ]
      };
      freezeUnselectedSiblingSpecs([{ kind: 'sling', role: 'leg', index: 0 }], { state, phy });
      expect(state.gear.legs[0].lengthM).toBeNull();
      expect(state.gear.legs[1].lengthM).toBe(4.0);
      expect(state.gear.legs[1].slingType).toBe('chain');
      expect(state.gear.legs[1].swlT).toBe(12);
      expect(state.gear.legs[1].userSet).toBe(true);
      expect(areAllActiveTierCablesSelected('leg', [{ kind: 'sling', role: 'leg', index: 0 }], phy)).toBe(false);
      expect(areAllActiveTierCablesSelected('leg', [{ kind: 'sling', role: 'leg', index: 0 }, { kind: 'sling', role: 'leg', index: 1 }], phy)).toBe(true);
    } finally {
      if (prevWin === undefined) delete globalThis.window; else globalThis.window = prevWin;
    }
  });
});
