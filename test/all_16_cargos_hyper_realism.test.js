// @purpose: Bộ kiểm thử Golden Physics Gate cho toàn bộ 16 loại hàng (chiều cao thực trueTopY, đà kê dunnage đúng trục, collider ghép Rapier3D, dấu nền dốc -tan(slope), chống lăn lộn ngược & chống báo gãy giả khi đứng yên)
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import {
  computeCargoTrueBounds,
  getCargoDunnageXPositions,
  buildCargoCompoundSubParts
} from '../src/rigging/CargoPhysicsProfileRegistry.js';
import { buildCargoColliders } from '../src/core/physics-world/RiggingCompoundColliders.js';
import { getSlopedFloorY } from '../src/rigging/SolidCollisionGuard.js';
import { isCylindricalCargoType, sampleSlopedPadSurfaceY, stepCylindricalSlopeRolling } from '../src/rigging/CargoShapeColliderFactory.js';
import { detectStructuralPartContacts } from '../src/rigging/PartContactDetector.js';
import { wrapTautCableAroundCargoHull, shouldWrapCargoHull } from '../src/rigging/CableSurfaceWrapSolver.js';
import { resolveCargoColliderShapeType } from '../src/rigging/BrokenCableSegmentCCD.js';

const ALL_16_CARGOS = [
  'container', 'iso40', 'iso40hc', 'flatrack', 'opentop', 'isotank', 'reefer', 'crate',
  'transformer', 'vessel', 'wind_nacelle', 'excavator', 'boat', 'pipe', 'platform', 'car'
];

describe('Golden Physics Gate — All 16 Cargo Types Hyper-Realism & Zero-Penetration Verification', () => {
  it('1. Computes trueTopY (including protrusions & OOG) and multi-part colliders for ALL 16 cargo types at default & resized dims', () => {
    for (const cargoType of ALL_16_CARGOS) {
      const state = { cargoType, L: 14.0, W: 3.4, H: 3.2, oogHasCargo: true, oogCargoH: 2.0 };
      const bounds = computeCargoTrueBounds(cargoType, state);
      expect(bounds.topY).toBeGreaterThanOrEqual(state.H * 0.5);
      const subParts = buildCargoCompoundSubParts(cargoType, state);
      expect(subParts.length).toBeGreaterThanOrEqual(1);
      const rapierCols = buildCargoColliders({ cargoType, L: state.L, W: state.W, H: state.H });
      expect(rapierCols.length).toBeGreaterThanOrEqual(1);
    }

    // Specific protruding checks that previously caused P0 Spreader-in-Cargo penetration:
    expect(computeCargoTrueBounds('vessel', { L: 19.75, W: 2.68, H: 2.68 }).topY).toBeGreaterThan(2.68 * 0.5 + 0.25);
    expect(computeCargoTrueBounds('transformer', { L: 9.0, W: 3.8, H: 4.2 }).topY).toBeGreaterThan(4.2 * 0.5 + 0.05);
    expect(computeCargoTrueBounds('boat', { L: 16.0, W: 5.0, H: 4.8 }).topY).toBeGreaterThan(4.8 * 0.5 + 0.5);
    expect(computeCargoTrueBounds('wind_nacelle', { L: 14.0, W: 4.5, H: 4.5 }).topY).toBeGreaterThan(4.5 * 0.5 + 0.1);
    expect(computeCargoTrueBounds('platform', { L: 12.0, W: 3.0, H: 1.2, oogHasCargo: true, oogCargoH: 1.46 }).topY).toBeGreaterThan(2.0);

    // Pipe is separated from Vessel: NO phantom +0.36m nozzles!
    const pipeBounds = computeCargoTrueBounds('pipe', { L: 16.0, W: 2.2, H: 2.2 });
    expect(pipeBounds.topY).toBeLessThan(2.2 * 0.5 + 0.2);

    // Compound colliders exist in Rapier3D for non-box industrial cargos
    expect(buildCargoColliders({ cargoType: 'vessel', L: 19.75, W: 2.68, H: 2.68 }).length).toBeGreaterThanOrEqual(4);
    expect(buildCargoColliders({ cargoType: 'transformer', L: 9, W: 3.8, H: 4.2 }).length).toBeGreaterThanOrEqual(3);
    expect(buildCargoColliders({ cargoType: 'excavator', L: 11, W: 3.6, H: 3.8 }).length).toBeGreaterThanOrEqual(4);
    expect(buildCargoColliders({ cargoType: 'boat', L: 16, W: 5.0, H: 4.8 }).length).toBeGreaterThanOrEqual(2);
  });

  it('2. Places dunnage sleepers under REAL load-bearing footprints (tracks, axles, saddles) rather than suspended buckets', () => {
    const exDunnage = getCargoDunnageXPositions('excavator', 11.0, 2);
    // Front sleeper must stay under crawler tracks (<= +0.25 L), NEVER out at the suspended bucket (+0.38 L)
    expect(exDunnage[1]).toBeLessThanOrEqual(11.0 * 0.22);
    expect(exDunnage[0]).toBeGreaterThanOrEqual(-11.0 * 0.36);

    const busDunnage = getCargoDunnageXPositions('car', 12.0, 2);
    expect(busDunnage[0]).toBeCloseTo(-12.0 * 0.30, 3);
    expect(busDunnage[1]).toBeCloseTo(12.0 * 0.31, 3);
  });

  it('3. Sloped ground sign matches JobsiteSiteVisuals.js (-X uphill, +X downhill) & ISO Tank / cradled pipes NEVER cartwheel', () => {
    const st = { groundSlopeDeg: 3.0, cargoYawDeg: 0, L: 12.0 };
    const yUphill = getSlopedFloorY(-5.0, 0, st, 0);
    const yDownhill = getSlopedFloorY(5.0, 0, st, 0);
    expect(yUphill).toBeGreaterThan(yDownhill + 0.45); // -X strictly higher than +X for rotation.z = -slopeRad!

    const padUp = sampleSlopedPadSurfaceY(-5.0, 0, null, st);
    const padDown = sampleSlopedPadSurfaceY(5.0, 0, null, st);
    expect(padUp).toBeGreaterThan(padDown + 0.45);

    // ISO Tank is a rectangular steel frame -> NEVER classified as cylinder!
    expect(isCylindricalCargoType('isotank')).toBe(false);
    expect(resolveCargoColliderShapeType('isotank')).toBe('box');

    // Cradled Pressure Vessel & Pipe aligned along slope X NEVER cartwheel end-over-end
    const mockBridge = {
      ready: true,
      bodyIds: new Set(['cargo']),
      getTransform: () => ({ position: { x: 0, y: 1.2, z: 0 }, quaternion: { x: 0, y: 0, z: 0, w: 1 }, linvel: { x: 0, y: 0, z: 0 } }),
      backend: {}
    };
    const resPipe = stepCylindricalSlopeRolling({ bridge: mockBridge, state: { cargoType: 'pipe', groundSlopeDeg: 3.0, L: 16, W: 2.2, H: 2.2 } });
    expect(resPipe.rolling).toBe(false);
  });

  it('4. Eliminates stationary Spreader-Beam false-positive structural fracture while preserving high-speed drop damage', () => {
    const nozzleMesh = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.4, 0.4));
    nozzleMesh.position.set(0, 2.9, 0);
    nozzleMesh.userData.structuralPart = { id: 'vessel_nozzle', labelVi: 'Cổ bồn', labelEn: 'Nozzle', breakForceT: 0.4, mode: 'detach' };
    nozzleMesh.updateMatrixWorld(true);
    const beamMesh = new THREE.Mesh(new THREE.BoxGeometry(6, 0.4, 0.4));
    beamMesh.position.set(0, 2.95, 0);
    beamMesh.updateMatrixWorld(true);

    const parts = [nozzleMesh];

    // Stationary/resting beam (closingV = 0) MUST NOT trigger false fracture!
    const staticHits = detectStructuralPartContacts({
      parts, cables: [], beams: [{ group: beamMesh, v: { x: 0, y: 0, z: 0 }, massT: 0.8, isRestingOnCargo: true }],
      cargoVelY: 0, cargoMassT: 42, floorY: 0
    });
    expect(staticHits).toHaveLength(0);

    // Real fast beam slam (closingV = 2.0 m/s) STILL triggers authentic structural damage!
    const impactHits = detectStructuralPartContacts({
      parts, cables: [], beams: [{ group: beamMesh, v: { x: 0, y: -2.0, z: 0 }, massT: 0.8, isRestingOnCargo: false }],
      cargoVelY: 0, cargoMassT: 42, floorY: 0
    });
    expect(impactHits.length).toBeGreaterThan(0);
    expect(impactHits[0].sourceType).toBe('beam');
  });

  it('5. Wraps taut cables around irregular hulls & OOG crates (platform, flatrack, excavator, boat, vessel)', () => {
    expect(shouldWrapCargoHull('platform')).toBe(true);
    expect(shouldWrapCargoHull('excavator')).toBe(true);
    expect(shouldWrapCargoHull('boat')).toBe(true);

    const res = wrapTautCableAroundCargoHull({
      pA: new THREE.Vector3(0, 4.5, 0),
      pB: new THREE.Vector3(5.5, 0.5, 1.4),
      cargoPos: new THREE.Vector3(0, 0.6, 0),
      cargoQuat: new THREE.Quaternion(),
      dims: { L: 12.0, W: 3.0, H: 1.2, oogHasCargo: true, oogCargoH: 1.46, oogCargoW: 2.8, oogCargoL: 9.0 },
      cargoType: 'platform',
      tensionN: 80000,
      pad: 0.04
    });
    expect(res.wrapped).toBe(true);
    expect(res.points.length).toBeGreaterThan(2);
  });
});
