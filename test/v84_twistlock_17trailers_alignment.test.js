// @purpose: Kiểm toán tự động 17 rơ-moóc cẩu hàng × cỡ Container ISO (20/40/45ft): sai số gù<=3mm X/Z/Y, 0 gù tụt cản đèn hậu, đúng 4 gù (0 gù trên BombCart/SPMT), ẩn 100% gù tĩnh & đồng bộ collider
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { describe, it, expect } from 'vitest';
import { TRANSPORT_TRAILERS, listCompatibleTractorsForTrailer } from '../src/core/TransportFleetCatalog.js';
import { computeCoupledRigTransform } from '../src/core/TractorTrailerCoupler.js';
import {
  resolveIsoCornerHoleOffsets,
  resolveTrailerCargoSeatY,
  resolveActiveTwistlockPlacements,
  BOLSTER_RAYCAST_MAX_DROP_M
} from '../src/core/TwistlockAlignmentSolver.js';
import { TWISTLOCK_HOUSING_SEAT_OFFSET_M } from '../src/core/TrailerTwistlockInterlock.js';
import {
  hideStaticTrailerTwistlockMeshes,
  snapTwistlockToTrailerBolster
} from '../src/graphics/TrailerTwistlockPlacementHelper.js';
import { buildTrailerPhysicsProfile } from '../src/core/TransportPhysicsProfile.js';
import { resolveExactTwistlockJointSpec } from '../src/rigging/TwistlockJointConstraintBuilder.js';

const CONTAINER_SIZES = Object.freeze([
  { ft: 20, isoCode: '22G1', L: 6.058 },
  { ft: 40, isoCode: '42G1', L: 12.192 },
  { ft: 45, isoCode: 'L5G1', L: 13.716 }
]);

describe('SafeLift3D v8.4 — Zero-Offset Twistlock Alignment across all 17 Top-Lift Trailers', () => {
  const topLiftTrailers = TRANSPORT_TRAILERS.filter((t) => t.topLiftCapable);

  it('1. Audits all 17 crane-liftable trailers × compatible 20/40/45ft sizes (<=3mm X/Z/Y, flush 0mm seat, exact 4 vs 0 locks)', () => {
    expect(topLiftTrailers).toHaveLength(17);
    expect(TWISTLOCK_HOUSING_SEAT_OFFSET_M).toBe(0);
    let checkedPairs = 0;

    for (const trailer of topLiftTrailers) {
      const tractor = listCompatibleTractorsForTrailer(trailer)[0] || null;
      const ftList = Array.isArray(trailer.allowedFt) && trailer.allowedFt.length ? trailer.allowedFt : [20, 40];
      const sizes = CONTAINER_SIZES.filter((s) => ftList.includes(s.ft));
      const testSizes = sizes.length ? sizes : [CONTAINER_SIZES[1]];

      for (const sz of testSizes) {
        const tf = computeCoupledRigTransform({ trailer, tractor, cargoL: sz.L, worldCenterX: 0, worldCenterZ: 6.2 });
        const placements = resolveActiveTwistlockPlacements({
          trailer, rigTransform: tf, cargoL: sz.L, isoCode: sz.isoCode, isIsoContainer: true
        });
        checkedPairs++;

        if (trailer.id === 'PORT_BOMB_CART_45FT' || trailer.id === 'SPMT_6AXLE_PPU' || (trailer.twCount || 0) < 4) {
          expect(placements, `${trailer.id} should have 0 active twistlocks`).toHaveLength(0);
          continue;
        }

        expect(placements, `${trailer.id} (${sz.isoCode}) must have exactly 4 active twistlocks`).toHaveLength(4);
        const holes = resolveIsoCornerHoleOffsets({ cargoL: sz.L, trailer, isoCode: sz.isoCode });
        const cargoBottomY = resolveTrailerCargoSeatY(trailer, tf.deckY);

        for (const p of placements) {
          const [hx, hz] = holes.corners[p.cornerId];
          expect(Math.abs(p.worldX - (tf.rigPos[0] + hx))).toBeLessThanOrEqual(0.003);
          expect(Math.abs(p.worldZ - (tf.rigPos[2] + hz))).toBeLessThanOrEqual(0.003);
          expect(Math.abs(p.localY - p.cargoBottomY)).toBeLessThanOrEqual(0.0005);
          expect(Math.abs(p.housingTopY - cargoBottomY)).toBeLessThanOrEqual(0.003);
          expect(p.housingTopY).toBeGreaterThan(trailer.deckY - BOLSTER_RAYCAST_MAX_DROP_M);
          const coneAboveSeat = p.coneTipY - p.housingTopY;
          expect(coneAboveSeat).toBeCloseTo(0.042, 3);
        }
      }
    }
    expect(checkedPairs).toBeGreaterThanOrEqual(24);
  });

  it('2. Raycast excludes rear taillight bar (LONG VEHICLE) & bumper below deckY - 0.12m', () => {
    const trailerSpec = topLiftTrailers.find((t) => t.id === 'SKELETON_40FT_STRAIGHT');
    const tf = computeCoupledRigTransform({ trailer: trailerSpec, tractor: listCompatibleTractorsForTrailer(trailerSpec)[0], cargoL: 12.192 });
    const placement = resolveActiveTwistlockPlacements({ trailer: trailerSpec, rigTransform: tf, cargoL: 12.192, isoCode: '42G1' })[0];

    const mockTrailer = new THREE.Group();
    const taillightBar = new THREE.Mesh(
      new THREE.BoxGeometry(2.5, 0.18, 0.25),
      new THREE.MeshStandardMaterial({ name: 'PaletteMaterial005' })
    );
    taillightBar.name = 'Sign_LongVehicle';
    taillightBar.position.set(0, trailerSpec.deckY - 0.28, -5.9925);
    mockTrailer.add(taillightBar);

    const snapped = snapTwistlockToTrailerBolster(THREE, {
      placement, trailerObj: mockTrailer, deckY: tf.deckY, rawDeckY: trailerSpec.deckY, rigYawRad: tf.rigYawRad
    });
    expect(snapped.raycasted).toBe(false);
    expect(snapped.housingTopY).toBeCloseTo(placement.cargoBottomY, 4);
    expect(snapped.measuredBolsterY).toBeGreaterThanOrEqual(trailerSpec.deckY - BOLSTER_RAYCAST_MAX_DROP_M);
  });

  it('3. Hides 100% of static baked twistlock bands while preserving logging stakes & coil cradles', () => {
    const makeMesh = (matName, w, h, d, cy, cz = 0) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ name: matName }));
      m.position.set(0, cy, cz);
      return m;
    };

    const skelSpec = topLiftTrailers.find((t) => t.id === 'SKELETON_40FT_STRAIGHT');
    const skelGroup = new THREE.Group();
    const band3 = makeMesh('PaletteMaterial003', 2.39, 0.24, 12.04, 1.434);
    const band4 = makeMesh('PaletteMaterial004', 2.66, 0.20, 12.04, 1.464);
    const rearLight = makeMesh('PaletteMaterial005', 2.54, 0.17, 0.06, 1.125, -6.20);
    skelGroup.add(band3, band4, rearLight);
    expect(hideStaticTrailerTwistlockMeshes(THREE, skelGroup, skelSpec.deckY, skelSpec)).toBe(2);
    expect(band3.visible).toBe(false);
    expect(band4.visible).toBe(false);
    expect(rearLight.visible).toBe(true);

    const logSpec = topLiftTrailers.find((t) => t.id === 'LOGGING_POLE_BOLSTER');
    const logGroup = new THREE.Group();
    const stakes = makeMesh('ISO_TwistLock_Yel', 2.47, 2.15, 10.1, 2.646);
    logGroup.add(stakes);
    expect(hideStaticTrailerTwistlockMeshes(THREE, logGroup, logSpec.deckY, logSpec)).toBe(0);
    expect(stakes.visible).toBe(true);
  });

  it('4. Syncs physical twistlock joint/collider coordinates <= 2mm with 3D placements & enforces Physics Quarantine', () => {
    const tankTr = topLiftTrailers.find((t) => t.id === 'ISO_TANK_20FT_DROPFRAME');
    const tractor = listCompatibleTractorsForTrailer(tankTr)[0];
    const tf = computeCoupledRigTransform({ trailer: tankTr, tractor, cargoL: 6.058 });
    expect(tf.bolsterCenterLocalX).toBeCloseTo(1.150, 3); // Verified GLB bolster center

    const rig = { rigId: 'A', role: 'source', trailer: tankTr, tractor, transform: tf };
    const trProf = buildTrailerPhysicsProfile(rig);
    const joint = resolveExactTwistlockJointSpec({
      lockedCorners: ['FL', 'FR', 'RL', 'RR'],
      cargoL: 6.058, cargoH: 2.591, trailer: tankTr, isoCode: '22T6',
      cargoTf: { position: { x: 0, y: trProf.deckTopY + 2.591 * 0.5, z: 0 }, quaternion: { x: 0, y: 0, z: 0, w: 1 } },
      trailerProfile: trProf,
      trailerTf: { position: trProf.bodyOrigin, quaternion: { x: 0, y: 0, z: 0, w: 1 } }
    });
    expect(joint.blockedByGap).toBe(false);
    expect(joint.gapM).toBeLessThanOrEqual(0.002);

    const solverSrc = fs.readFileSync(path.join(process.cwd(), 'src/core/TwistlockAlignmentSolver.js'), 'utf8');
    expect(solverSrc).not.toMatch(/from\s+['"]three['"]|window\.|document\./);
  });
});
