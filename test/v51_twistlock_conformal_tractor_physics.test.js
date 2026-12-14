// @purpose: Bộ kiểm thử Golden định lượng 5 trụ cột SafeLift3D v5.1 (Twistlock ISO 1161, Tem bám mặt & uốn cong ISO Tank, 576 cặp SAE J701, Vật lý Rapier3D 6-DOF xe-moóc)
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { describe, it, expect } from 'vitest';
import {
  TWISTLOCK_UNLOCKED_ANGLE_RAD,
  TWISTLOCK_LOCKED_ANGLE_RAD,
  TWISTLOCK_HOUSING_SEAT_OFFSET_M,
  createTwistlockInterlockState,
  beginTwistlockToggle,
  stepTwistlockInterlock,
  getLockedCornerIds
} from '../src/core/TrailerTwistlockInterlock.js';
import { createTrailerTwistlockController } from '../src/graphics/TrailerTwistlockVisuals.js';
import {
  raycastSurfaceSnap5Point,
  conformDecalToCylinder,
  findDoorRightLatchAnchor
} from '../src/graphics/CurvedSurfaceDecalHelper.js';
import {
  TRANSPORT_TRACTORS,
  TRANSPORT_TRAILERS,
  evaluateSwingClearance,
  listCompatibleTractorsForTrailer
} from '../src/core/TransportFleetCatalog.js';
import { computeTransferScenarioLayout } from '../src/core/TractorTrailerCoupler.js';
import { HAZARD_CODE_LOCKED_LIFT } from '../src/core/TransportPhysicsProfile.js';
import { RiggingMultibodyBridge } from '../src/core/physics-world/RiggingMultibodyBridge.js';
import { createTransportMultibodyController } from '../src/rigging/TransportMultibodyPhysics.js';

function makeInterlock(layout, lockedCorners) {
  const il = createTwistlockInterlockState({ mode: 'trailer_to_ground', isIsoContainer: true, layout });
  for (const cid of ['FL', 'FR', 'RL', 'RR']) {
    const on = lockedCorners.includes(cid);
    il.rigs.A.locks[cid].status = on ? 'LOCKED' : 'UNLOCKED';
    il.rigs.A.locks[cid].progress = on ? 0 : 1;
    il.rigs.A.locks[cid].angleRad = on ? TWISTLOCK_LOCKED_ANGLE_RAD : TWISTLOCK_UNLOCKED_ANGLE_RAD;
  }
  il.rigs.A.status = lockedCorners.length === 4 ? 'LOCKED' : (lockedCorners.length === 0 ? 'UNLOCKED' : 'PARTIAL_LOCK');
  return il;
}

describe('SafeLift3D v5.1 — 5 Quantitative Pillars Golden Tests', () => {
  it('1. Forged ISO 1161 Twistlock: 90°±0.1° cone+lever sync, 0 floating spheres, partial 4-corner fault & mid-air unlock guard', () => {
    const layout = computeTransferScenarioLayout({ mode: 'trailer_to_ground', isIsoContainer: true, isoCode: '22G1', L: 6.058, W: 2.438, H: 2.591, seed: 101, preferredTrailerA: 'SKELETON_20FT_US_SLIDER', preferredTractorA: '02_EU_CABOVER_4X2_LOWDECK_MEGA' });
    let il = createTwistlockInterlockState({ mode: 'trailer_to_ground', isIsoContainer: true, layout });
    expect(getLockedCornerIds(il, 'A')).toEqual(['FL', 'FR', 'RL', 'RR']);
    expect(TWISTLOCK_HOUSING_SEAT_OFFSET_M).toBeGreaterThanOrEqual(0.03);

    // Mid-air unlock MUST be rejected when trailer is lifted off ground!
    const midAirStarted = beginTwistlockToggle(il, 'A', false, null, { trailerMinY: 0.45 });
    expect(midAirStarted).toBe(false);

    // Partial corner unlock (keep FL/RL/RR locked, unlock FR)
    expect(beginTwistlockToggle(il, 'A', false, 'FR', { trailerMinY: 0 })).toBe(true);
    stepTwistlockInterlock(il, 1.0);
    expect(getLockedCornerIds(il, 'A')).toEqual(['FL', 'RL', 'RR']);

    // Visual 3D geometry check: 0 giant spheres, exact 90° rotation difference LOCKED vs UNLOCKED
    const parent = new THREE.Group();
    const twCtrl = createTrailerTwistlockController(null);
    twCtrl.visuals.syncFromLayout({ THREE, parentGroup: parent, layout, state: { isoCode: '22G1', L: 6.058 } });
    const markers = parent.getObjectByName('TwistlockMarkers_A');
    expect(markers).toBeTruthy();
    let sphereCount = 0;
    markers.traverse((o) => { if (o.isMesh && o.geometry?.type === 'SphereGeometry') sphereCount++; });
    expect(sphereCount).toBe(0);

    const rotPivotFL = markers.getObjectByName('TwistlockRotPivot_FL');
    expect(rotPivotFL.getObjectByName('TwistlockCone_FL')).toBeTruthy();
    expect(rotPivotFL.getObjectByName('TwistlockLever_FL')).toBeTruthy();
    const lockedYawDeg = (rotPivotFL.rotation.y * 180) / Math.PI;
    expect(Math.abs(lockedYawDeg - 90)).toBeLessThanOrEqual(0.1);

    // Step controller state to UNLOCKED and verify exact 0° ± 0.1°
    const liveIl = twCtrl.getState();
    expect(beginTwistlockToggle(liveIl, 'A', false, null, { trailerMinY: 0 })).toBe(true);
    stepTwistlockInterlock(liveIl, 1.0);
    expect(Math.abs((liveIl.rigs.A.locks.FL.angleRad * 180) / Math.PI)).toBeLessThanOrEqual(0.1);
    expect(Math.abs((lockedYawDeg - (liveIl.rigs.A.locks.FL.angleRad * 180) / Math.PI) - 90)).toBeLessThanOrEqual(0.1);
  });

  it('2. Conformal Decals & Seals: 5-pt Raycast <= 4mm, ISO Tank 16x4 barrel <= 5mm, Seal direct child of Door_Right_Pivot <= 15mm', () => {
    // 2A. Corrugated side wall 5-point raycast snap
    const host = new THREE.Group();
    const wall = new THREE.Mesh(new THREE.BoxGeometry(6.058, 2.591, 2.438), new THREE.MeshStandardMaterial());
    wall.name = 'Body_Shell';
    wall.position.set(0, 1.2955, 0);
    host.add(wall);
    const snap = raycastSurfaceSnap5Point({
      THREE, hostGroup: host, surfaceMeshes: [wall],
      localPos: [0, 1.4, 1.25], localNormal: [0, 0, 1], widthM: 0.30, heightM: 0.30
    });
    expect(snap.hitCount).toBe(5);
    const perpDistToWall = Math.abs(snap.snappedPos.z - 1.219);
    expect(perpDistToWall).toBeLessThanOrEqual(0.004);

    // 2B. Cylindrical ISO Tank conformal wrap (every vertex sits at exact R + 2.5mm <= 5mm)
    const R = 1.12;
    const tagGroup = new THREE.Group();
    const flatDecal = new THREE.Mesh(new THREE.PlaneGeometry(0.90, 0.45), new THREE.MeshStandardMaterial());
    tagGroup.add(flatDecal);
    expect(conformDecalToCylinder(THREE, tagGroup, { radiusM: R, radialOffsetM: 0.0025 })).toBe(true);
    const posAttr = flatDecal.geometry.attributes.position;
    let maxRadialErr = 0;
    for (let i = 0; i < posAttr.count; i++) {
      const cy = posAttr.getY(i);
      const cz = posAttr.getZ(i) + R; // centered on barrel axis
      const err = Math.abs(Math.hypot(cy, cz) - R);
      if (err > maxRadialErr) maxRadialErr = err;
    }
    expect(maxRadialErr).toBeLessThanOrEqual(0.005);

    // 2C. Door_Right_Pivot latch anchor <= 15mm
    const doorRight = new THREE.Group();
    doorRight.name = 'Door_Right_Pivot';
    const rodMat = new THREE.MeshStandardMaterial({ name: 'galv_steel' });
    const lockRod = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 2.2, 8), rodMat);
    lockRod.position.set(3.01, 1.25, 0.35);
    doorRight.add(lockRod);
    host.add(doorRight);
    const anchor = findDoorRightLatchAnchor(THREE, host);
    expect(anchor?.doorRightNode).toBe(doorRight);
    expect(Math.abs(anchor.localLatch.x - 3.025)).toBeLessThanOrEqual(0.015);
  });

  it('3. Full 18×32 = 576 Tractor-Trailer Matrix: 100% compatible pairs meet SAE J701 >=0.65m straight & >=0.15m @±45°', () => {
    expect(TRANSPORT_TRACTORS.length).toBe(18);
    expect(TRANSPORT_TRAILERS.length).toBe(32);
    let totalChecked = 0;
    let compatibleCount = 0;
    for (const trailer of TRANSPORT_TRAILERS) {
      const pool = listCompatibleTractorsForTrailer(trailer);
      expect(pool.length, `Trailer ${trailer.id} must have >=1 compatible tractor`).toBeGreaterThan(0);
      for (const tractor of TRANSPORT_TRACTORS) {
        totalChecked++;
        const sw = evaluateSwingClearance(tractor, trailer);
        if (pool.some((p) => p.id === tractor.id)) {
          compatibleCount++;
          expect(sw.compatible).toBe(true);
          expect(sw.straightGapM).toBeGreaterThanOrEqual(0.65);
          expect(sw.turn45ClearanceM).toBeGreaterThanOrEqual(0.15);
        }
      }
    }
    expect(totalChecked).toBe(576);
    expect(compatibleCount).toBeGreaterThanOrEqual(120);
  });

  it('4. Real Rapier3D 6-DOF Transport Physics: 1m drop <=10mm pen, LOCKED lift bends Kingpin & raises tractor rear, UNLOCKED lifts cleanly', async () => {
    const state = { transportMode: 'trailer_to_ground', cargoType: 'ISO Container 20ft', L: 6.058, W: 2.438, H: 2.591, weight: 22 };
    const layout = computeTransferScenarioLayout({ mode: 'trailer_to_ground', isIsoContainer: true, isoCode: '22G1', L: 6.058, W: 2.438, H: 2.591, seed: 101, preferredTrailerA: 'SKELETON_20FT_US_SLIDER', preferredTractorA: '02_EU_CABOVER_4X2_LOWDECK_MEGA' });
    const deckY = layout.supportYAtOrigin + TWISTLOCK_HOUSING_SEAT_OFFSET_M;

    // 4A. 1.0 m drop onto solid trailer deck -> penetration <= 0.01 m
    {
      const bridge = new RiggingMultibodyBridge();
      await bridge.init();
      const cargoStartY = deckY + 1.0 + state.H * 0.5;
      bridge.buildRiggingChain({
        cargo: { massKg: 22000, L: state.L, W: state.W, H: state.H, pos: { x: 0, y: cargoStartY, z: 0 } },
        hookPos: { x: 0, y: cargoStartY + 8, z: 0 }
      });
      const ctrl = createTransportMultibodyController(null);
      const il = makeInterlock(layout, []);
      ctrl.mountIntoBridge(bridge, state, layout, il);
      for (let i = 0; i < 180; i++) {
        bridge.stepFrame(1 / 60);
        ctrl.stepAndSync({ bridge, state, interlockOverride: il });
      }
      const cTf = bridge.getTransform('cargo');
      const pen = deckY - (cTf.position.y - state.H * 0.5);
      expect(pen).toBeLessThanOrEqual(0.01);
      expect(cTf.position.y - state.H * 0.5).toBeGreaterThan(deckY - 0.05);
      bridge.dispose();
    }

    // 4B. LOCKED 4/4 lift +2.5 m -> lifts trailer >0.30m, |kingpinPitch| > 5°, rear axle up, hookLoad +>=4.5t, HAZARD flag
    {
      const bridge = new RiggingMultibodyBridge();
      await bridge.init();
      const cargoStartY = deckY + state.H * 0.5;
      bridge.buildRiggingChain({
        cargo: { massKg: 22000, L: state.L, W: state.W, H: state.H, pos: { x: 0, y: cargoStartY, z: 0 } },
        hookPos: { x: 0, y: cargoStartY + 4, z: 0 }
      });
      const ctrl = createTransportMultibodyController(null);
      ctrl.setKingpinBreakable(false);
      const il = makeInterlock(layout, ['FL', 'FR', 'RL', 'RR']);
      ctrl.mountIntoBridge(bridge, state, layout, il);
      let tel = null;
      for (let i = 0; i < 180; i++) {
        const targetY = cargoStartY + Math.min(2.5, (i / 140) * 2.5);
        const cTf = bridge.getTransform('cargo');
        const fy = Math.max(0, Math.min(600000, 350000 + (targetY - cTf.position.y) * 450000 - (cTf.linvel?.y || 0) * 90000));
        bridge.backend.applyImpulseAtPoint('cargo', { x: 0, y: fy / 60, z: 0 }, cTf.position);
        bridge.stepFrame(1 / 60);
        tel = ctrl.stepAndSync({ bridge, state, interlockOverride: il });
      }
      expect(tel.trailerMinY).toBeGreaterThan(0.30);
      expect(Math.abs(tel.kingpinPitchDeg)).toBeGreaterThan(5.0);
      expect(tel.tractorRearAxleY).toBeGreaterThan(0.10);
      expect(tel.addedHookLoadT).toBeGreaterThanOrEqual(4.5);
      expect(tel.hazardActive).toBe(true);
      expect(tel.hazardCode).toBe(HAZARD_CODE_LOCKED_LIFT);
      bridge.dispose();
    }

    // 4C. UNLOCKED 4/4 lift +2.5 m -> cargo separates cleanly, trailer & tractor stay on floor
    {
      const bridge = new RiggingMultibodyBridge();
      await bridge.init();
      const cargoStartY = deckY + state.H * 0.5;
      bridge.buildRiggingChain({
        cargo: { massKg: 22000, L: state.L, W: state.W, H: state.H, pos: { x: 0, y: cargoStartY, z: 0 } },
        hookPos: { x: 0, y: cargoStartY + 4, z: 0 }
      });
      const ctrl = createTransportMultibodyController(null);
      const il = makeInterlock(layout, []);
      ctrl.mountIntoBridge(bridge, state, layout, il);
      let tel = null;
      for (let i = 0; i < 160; i++) {
        const targetY = cargoStartY + Math.min(2.5, (i / 120) * 2.5);
        const cTf = bridge.getTransform('cargo');
        const fy = Math.max(0, Math.min(500000, 220000 + (targetY - cTf.position.y) * 380000 - (cTf.linvel?.y || 0) * 80000));
        bridge.backend.applyImpulseAtPoint('cargo', { x: 0, y: fy / 60, z: 0 }, cTf.position);
        bridge.stepFrame(1 / 60);
        tel = ctrl.stepAndSync({ bridge, state, interlockOverride: il });
      }
      const cTf = bridge.getTransform('cargo');
      expect(cTf.position.y - cargoStartY).toBeGreaterThan(2.0);
      expect(tel.trailerMinY).toBeLessThanOrEqual(0.02);
      expect(Math.abs(tel.kingpinPitchDeg)).toBeLessThan(1.0);
      expect(tel.hazardActive).toBe(false);
      bridge.dispose();
    }
  }, 30000);

  it('5. Physics Quarantine: src/core/TransportPhysicsProfile.js contains 0 DOM/Three.js imports', () => {
    const src = fs.readFileSync(path.resolve('src/core/TransportPhysicsProfile.js'), 'utf8');
    expect(src).not.toMatch(/from\s+['"]three['"]|window\.|document\./);
  });
});
