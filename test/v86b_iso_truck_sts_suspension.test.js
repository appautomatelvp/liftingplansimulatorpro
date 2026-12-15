// @purpose: Kiểm định khóa cứng 4 sửa lỗi v8.6B: bảo vệ khung/lốp sau đầu kéo, tâm hốc gù 10 moóc ISO & 8 gù Twin-Lift 2x20ft, và nhún giảm xóc 3-DOF
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { enforceTractorRearUnderClearance } from '../src/graphics/ConcaveGlbSubMeshSplitter.js';
import { getTrailerSpecById, getTractorSpecById } from '../src/core/TransportFleetCatalog.js';
import { computeCoupledRigTransform } from '../src/core/TractorTrailerCoupler.js';
import { resolveActiveTwistlockPlacements, MEASURED_GLB_BOLSTER_CENTER_Z } from '../src/core/TwistlockAlignmentSolver.js';
import { computeStsTargets } from '../src/core/sts/StsSuiteSpecs.js';
import { createTrailerSuspensionState, setTrailerCombinedLoad, stepTrailerSuspension } from '../src/core/TrailerSuspensionPhysics.js';

describe('SafeLift3D v8.6B — Tractor Solid Rear, ISO 1161 Twin-Lift & Trailer Pockets, 3-DOF Suspension', () => {
  it('1) NEVER flattens tractor rear tires/chassis (low_r) even when trailer has low landing gear legs at Y=0.20m', () => {
    const tractor = new THREE.Group();
    const rearTires = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.0, 2.2), new THREE.MeshBasicMaterial());
    rearTires.name = 'truck_low_r';
    rearTires.position.set(0, 0.50, -1.6); // Y = [0.00..1.00m]
    const fifthWheel = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.30, 1.1), new THREE.MeshBasicMaterial());
    fifthWheel.name = 'truck_fw_mid';
    fifthWheel.position.set(0, 1.05, -1.6); // Y = [0.90..1.20m]
    tractor.add(rearTires, fifthWheel);

    const trailer = new THREE.Group();
    const landingGear = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.90, 1.2), new THREE.MeshBasicMaterial());
    landingGear.name = 'trailer_landing_gear';
    landingGear.position.set(0, 0.65, -1.6); // min.y = 0.20m (used to crush truck down to 0.085m!)
    const gooseneckDeck = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.25, 3.0), new THREE.MeshBasicMaterial());
    gooseneckDeck.name = 'trailer_gooseneck';
    gooseneckDeck.position.set(0, 1.32, -1.6); // min.y = 1.195m
    trailer.add(landingGear, gooseneckDeck);

    enforceTractorRearUnderClearance(THREE, tractor, trailer, 0.018);

    rearTires.geometry.computeBoundingBox();
    const tireBox = rearTires.geometry.boundingBox.clone().applyMatrix4(rearTires.matrixWorld);
    expect(tireBox.max.y).toBeCloseTo(1.00, 3); // 100% untouched!

    fifthWheel.geometry.computeBoundingBox();
    const fwBox = fifthWheel.geometry.boundingBox.clone().applyMatrix4(fifthWheel.matrixWorld);
    expect(fwBox.max.y).toBeGreaterThanOrEqual(1.16); // At most gentle <= 4cm lip trim, NEVER crushed!
  });

  it('2) FLATBED_STD_40FT aligns 0.00mm to its measured 12-lock built-in pockets with 0mm rear deck overhang', () => {
    const flatbed = getTrailerSpecById('FLATBED_STD_40FT');
    const tractor = getTractorSpecById('04_VN_ASIA_CABOVER_6X4_HEAVY');
    const tf = computeCoupledRigTransform({ trailer: flatbed, tractor, cargoL: 12.192 });

    // Measured GLB pocket midpoint is -0.0513m -> trailerLocal.z MUST be +0.0513m (NOT clamped +0.296m!)
    expect(tf.trailerLocal[2]).toBeCloseTo(-MEASURED_GLB_BOLSTER_CENTER_Z.FLATBED_STD_40FT, 3);

    // 40ft outer pockets are at ±5.9925m; flatbed clear deck extends to -6.26 + 0.0513 = -6.2087m -> > 210mm deck behind rear locks!
    const rearDeckWorldX = -6.265 + tf.trailerLocal[2];
    const placements40 = resolveActiveTwistlockPlacements({ trailer: flatbed, rigTransform: tf, cargoL: 12.192, isoCode: '42G1' });
    expect(placements40).toHaveLength(4);
    for (const p of placements40) {
      expect(p.localX).toBeGreaterThan(rearDeckWorldX + 0.10);
      expect(Math.abs(p.localX)).toBeCloseTo(5.9925, 4);
      expect(Math.abs(p.localZ)).toBeCloseTo(1.1295, 4);
    }
  });

  it('3) Twin-Lift 2x20ft on 12-lock/16-lock trailers mounts all 8 ISO 1161 twistlocks aligned 0.00mm to STS Spreader', () => {
    const flatbed = getTrailerSpecById('FLATBED_STD_40FT');
    const tractor = getTractorSpecById('04_VN_ASIA_CABOVER_6X4_HEAVY');
    const tf = computeCoupledRigTransform({ trailer: flatbed, tractor, cargoL: 12.192 });
    const placementsTwin = resolveActiveTwistlockPlacements({
      trailer: flatbed, rigTransform: tf, cargoL: 12.192, isoCode: '22G1', stsTwinLift: true, twinGapM: 0.076
    });
    expect(placementsTwin).toHaveLength(8);

    const stsTargets = computeStsTargets('twin_sts', '2x20ft_cell', 0.076, 0.400);
    const outerXs = placementsTwin.filter((p) => !p.cornerId.startsWith('C_')).map((p) => Math.abs(p.localX));
    const innerXs = placementsTwin.filter((p) => p.cornerId.startsWith('C_')).map((p) => Math.abs(p.localX));
    for (const x of outerXs) expect(Math.abs(x - stsTargets.xOuter)).toBeLessThanOrEqual(0.0015);
    for (const x of innerXs) expect(Math.abs(x - stsTargets.xInner)).toBeLessThanOrEqual(0.0015);
  });

  it('4) 3-DOF Trailer suspension compresses visibly under 24t cargo + 10.5t STS spreader and rebounds when unloaded', () => {
    const st = createTrailerSuspensionState({ initialLoadT: 0, datum: 'unloaded', trailerLengthM: 12.63, trailerWidthM: 2.55 });
    expect(st.offsetY).toBe(0);

    // Stage 1: Cargo 24t lands with gentle impact + slight eccentric lever
    setTrailerCombinedLoad(st, { cargoMassKg: 24000, spreaderSeatedMassKg: 10500, leverX: 0.85, leverZ: 0.35, impactVyMps: -0.32 });
    for (let i = 0; i < 180; i++) stepTrailerSuspension(st, 1 / 60);
    expect(st.offsetY).toBeLessThan(-0.050); // >= 5cm visible compression!
    expect(Math.abs(st.pitchRad)).toBeGreaterThan(0.002);
    expect(Math.abs(st.rollRad)).toBeGreaterThan(0.002);

    // Stage 2: Hoist lifts cargo & spreader off trailer -> rebounds smoothly back to 0m
    setTrailerCombinedLoad(st, { cargoMassKg: 0, spreaderSeatedMassKg: 0, leverX: 0, leverZ: 0 });
    for (let i = 0; i < 240; i++) stepTrailerSuspension(st, 1 / 60);
    expect(Math.abs(st.offsetY)).toBeLessThan(0.002);
  });
});
