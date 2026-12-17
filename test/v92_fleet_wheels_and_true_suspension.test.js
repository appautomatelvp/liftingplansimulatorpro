// @purpose: Kiểm toán định lượng Chặng 2 SafeLift3D v9.2 (Bánh xe đơn/đôi ~1.05m & sàn thấp 0.76-0.85m cho 18 Đầu kéo + 32 Rơ-moóc, 0.0mm lún gù Twistlock, Bầu hơi nén/phồng, Nhíp lá 20ft & nhún cầu sau Đầu kéo)
import * as THREE from 'three';
import { describe, it, expect } from 'vitest';
import { TRANSPORT_TRACTORS, TRANSPORT_TRAILERS } from '../src/core/TransportFleetCatalog.js';
import { loadRealFleetGlbForTest, auditRealVehicleWheelIntegrity } from './helpers/glb_fleet_test_loader.js';
import { resolveTractorUniformScale } from '../src/core/IsoFleetScaleNormalizer.js';
import { computeTransferScenarioLayout } from '../src/core/TractorTrailerCoupler.js';
import { resolveTrailerCargoSeatY } from '../src/core/TwistlockAlignmentSolver.js';
import { TWISTLOCK_HOUSING_SEAT_OFFSET_M } from '../src/core/TrailerTwistlockInterlock.js';
import { COUPLED_FLEET_SUSPENSION_PROFILE } from '../src/core/CoupledFleetSuspensionCalibrator.js';
import { driveSingleTrailerSuspension } from '../src/rigging/TrailerLiveSupportSync.js';
import {
  STANDARD_FLEET_TIRE_DIA_M,
  resolveTargetFleetTireDiameterM,
  standardizeVehicleWheelsAndAxles
} from '../src/graphics/FleetWheelAndAxleStandardizer.js';
import { buildCoupledTractorSuspensionRig } from '../src/graphics/SuspensionBellowsAndLeafRig.js';
import { buildTrailerSuspensionVisualRig } from '../src/graphics/TrailerSuspensionVisualRig.js';
import { createTrailerTwistlockController } from '../src/graphics/TrailerTwistlockVisuals.js';

/** Builds a realistic multi-axle vehicle mesh where tire crown & chassis share a single merged Meshopt-like geometry. */
function buildSyntheticMergedVehicleMesh({ axleZs = [-4.2, -2.9, -1.6], rawTireDiaM = 0.94, deckY = 1.48, lengthM = 12.2, uniformScale = 1.0 }) {
  const root = new THREE.Group();
  const invS = 1 / uniformScale;
  const deck = new THREE.Mesh(
    new THREE.BoxGeometry(2.44 * invS, 0.24 * invS, lengthM * invS),
    new THREE.MeshStandardMaterial({ name: 'chassis_steel', color: 0x334155 })
  );
  deck.name = 'merged_chassis_deck';
  deck.position.set(0, (deckY - 0.12) * invS, 0);
  root.add(deck);

  const r = (rawTireDiaM * 0.5) * invS;
  axleZs.forEach((az, idx) => {
    for (const signX of [-1, 1]) {
      const tireGeo = new THREE.CylinderGeometry(r, r, 0.52 * invS, 24);
      tireGeo.rotateZ(Math.PI * 0.5);
      const tire = new THREE.Mesh(tireGeo, new THREE.MeshStandardMaterial({ name: 'rubber_dark', color: 0x1a1e24 }));
      tire.name = `merged_low_${idx}_${signX > 0 ? 'L' : 'R'}`;
      tire.position.set(signX * 0.98 * invS, r, az * invS);
      root.add(tire);
    }
  });
  root.scale.setScalar(uniformScale);
  root.updateMatrixWorld(true);
  return root;
}

describe('SafeLift3D v9.2 Stage 2 — Fleet Single/Dual Wheels, Rigid Twistlocks & True Air-Ride/Leaf Suspension', () => {
  it('1. Standardizes all 18 Tractors & 32 Trailers: tractor uniformScale compensated to match 1.050m trailer wheels (±15mm), single steer vs dual rear & uniform 0.76-0.85m lowbeds', () => {
    expect(TRANSPORT_TRACTORS.length).toBe(18);
    expect(TRANSPORT_TRAILERS.length).toBe(32);

    // Check target policy across all 32 trailers
    for (const tl of TRANSPORT_TRAILERS) {
      const targetDia = resolveTargetFleetTireDiameterM('trailer', tl);
      if (['LOWBED_5AXLE_RAMPS', 'RGN_LOWBOY_4AXLE', 'PORT_ROLL_TRAILER_RORO', 'SPMT_6AXLE_PPU'].includes(tl.id)) {
        expect(targetDia, `${tl.id} heavy-duty tire range`).toBeGreaterThanOrEqual(0.76);
        expect(targetDia, `${tl.id} heavy-duty tire range`).toBeLessThanOrEqual(0.85);
      } else if (!['AUTO_TRANSPORTER_OPEN', 'STEP_DECK_53FT', 'ISO_TANK_20FT_DROPFRAME'].includes(tl.id)) {
        expect(targetDia, `${tl.id} commercial 22.5" tire`).toBeCloseTo(STANDARD_FLEET_TIRE_DIA_M, 3);
      }
    }
    const trSpec = TRANSPORT_TRACTORS.find((t) => t.id === '04_VN_ASIA_CABOVER_6X4_HEAVY');
    const tlSpec = TRANSPORT_TRAILERS.find((t) => t.id === 'FLATBED_STD_40FT');
    const tScale = resolveTractorUniformScale(trSpec);
    expect(tScale).toBeCloseTo(0.8838, 4);
    const tractorObj = buildSyntheticMergedVehicleMesh({ axleZs: [-2.3, -1.0, 2.2], rawTireDiaM: 0.96, deckY: 1.18, lengthM: 6.8, uniformScale: tScale });
    const trailerObj = buildSyntheticMergedVehicleMesh({ axleZs: [-4.4, -3.1, -1.8], rawTireDiaM: 0.93, deckY: 1.48, lengthM: 12.4, uniformScale: 1.0 });
    const tractorRig = buildCoupledTractorSuspensionRig(THREE, tractorObj, { tractorSpec: trSpec, uniformScale: tScale });
    const trailerRig = buildTrailerSuspensionVisualRig(THREE, trailerObj, { trailerSpec: tlSpec, initialLoadT: 0, datum: 'unloaded', deckY: 1.48 });
    expect(tractorRig.wheelMeta.standardized).toBe(true);
    expect(trailerRig.wheelMeta.standardized).toBe(true);
    expect(tractorRig.wheelMeta.axles.length).toBe(3);
    expect(trailerRig.wheelMeta.axles.length).toBe(3);
    expect(tractorRig.wheelMeta.axles[2].wheelConfiguration).toBe('single_steer');
    expect(tractorRig.wheelMeta.axles[0].wheelConfiguration).toBe('dual_twin');
    expect(tractorRig.wheelMeta.axles[1].wheelConfiguration).toBe('dual_twin');
    trailerRig.wheelMeta.axles.forEach((ax) => expect(ax.wheelConfiguration).toBe('dual_twin'));
    tractorObj.updateMatrixWorld(true); trailerObj.updateMatrixWorld(true);
    const tcWheelBox = new THREE.Box3().setFromObject(tractorRig.wheelsGroup);
    const tlWheelBox = new THREE.Box3().setFromObject(trailerRig.wheelsAxlesGroup);
    expect(Math.abs(tcWheelBox.min.y)).toBeLessThanOrEqual(0.002);
    expect(Math.abs(tlWheelBox.min.y)).toBeLessThanOrEqual(0.002);
    expect(Math.abs(tcWheelBox.max.y - STANDARD_FLEET_TIRE_DIA_M)).toBeLessThanOrEqual(0.015);
    expect(Math.abs(tlWheelBox.max.y - STANDARD_FLEET_TIRE_DIA_M)).toBeLessThanOrEqual(0.015);
    expect(Math.abs(tcWheelBox.max.y - tlWheelBox.max.y)).toBeLessThanOrEqual(0.015);
    const lowbedSpec = TRANSPORT_TRAILERS.find((t) => t.id === 'LOWBED_5AXLE_RAMPS');
    const lowbedObj = buildSyntheticMergedVehicleMesh({ axleZs: [-6.2, -5.0, -3.8, -2.6, -1.4], rawTireDiaM: 0.74, deckY: 0.92, lengthM: 15.0 });
    const lowbedMeta = standardizeVehicleWheelsAndAxles(THREE, lowbedObj, { kind: 'trailer', spec: lowbedSpec });
    expect(lowbedMeta.axles.length).toBe(5);
    for (const ax of lowbedMeta.axles) expect(ax.worldDiameterM).toBeCloseTo(0.82, 3);
  });

  it('2. Rigidly parents TwistlockVisuals to chassisSprungGroup (0.000m relative drift across 0..45t & pitch/roll), -5.64cm 30t squat, Air-Ride bulge, Leaf springs & coupled Tractor rear squat', () => {
    const layout = computeTransferScenarioLayout({ mode: 'trailer_to_ground', isIsoContainer: true, isoCode: '42G1', L: 12.192, W: 2.438, H: 2.591, preferredTrailerA: 'FLATBED_STD_40FT', preferredTractorA: '04_VN_ASIA_CABOVER_6X4_HEAVY' });
    const rig = layout.rigs[0], tScale = resolveTractorUniformScale(rig.tractor);
    const fleetRoot = new THREE.Group(); fleetRoot.name = 'SafeLiftTransportFleetGroup';
    const rigGroup = new THREE.Group(); rigGroup.name = 'TransportRig_A';
    rigGroup.position.set(...rig.transform.rigPos); rigGroup.rotation.y = rig.transform.rigYawRad;
    const trailerBody = new THREE.Group(); trailerBody.name = 'TransportTrailerBody_A';
    const tractorBody = new THREE.Group(); tractorBody.name = 'TransportTractorBody_A';
    rigGroup.add(trailerBody, tractorBody); fleetRoot.add(rigGroup);
    const trailerObj = buildSyntheticMergedVehicleMesh({ axleZs: [-4.4, -3.1, -1.8], rawTireDiaM: 0.98, deckY: rig.transform.deckY, lengthM: 12.4 });
    trailerObj.position.set(...rig.transform.trailerLocal); trailerBody.add(trailerObj);
    const tractorObj = buildSyntheticMergedVehicleMesh({ axleZs: [-2.2, -0.9, 2.2], rawTireDiaM: 0.96, deckY: 1.18, lengthM: 6.8, uniformScale: tScale });
    tractorObj.position.set(...rig.transform.tractorLocal); tractorBody.add(tractorObj);
    const suspRig = buildTrailerSuspensionVisualRig(THREE, trailerObj, { slotId: 'A', initialLoadT: 0, datum: 'unloaded', trailerSpec: rig.trailer, deckY: rig.transform.deckY, trailerLengthM: 12.4, trailerWidthM: 2.438 });
    const tractorSusp = buildCoupledTractorSuspensionRig(THREE, tractorObj, { tractorSpec: rig.tractor, uniformScale: tScale });
    suspRig.bindCoupledTractorRig(tractorSusp);
    const twCtrl = createTrailerTwistlockController(null), state = { isoCode: '42G1', cargoType: 'iso40', L: 12.192, W: 2.438, H: 2.591 };
    twCtrl.visuals.syncFromLayout({ THREE, parentGroup: fleetRoot, layout, state });
    twCtrl.visuals.resnapToLoadedTrailer({ THREE, parentGroup: fleetRoot, layout, state, rigId: 'A', trailerObj });
    const markers = trailerObj.getObjectByName('TwistlockMarkers_A');
    expect(markers).toBeTruthy();
    expect(markers.parent, 'TwistlockMarkers_A must be a direct rigid child of Trailer_Chassis_Sprung').toBe(suspRig.chassisSprungGroup);
    fleetRoot.updateMatrixWorld(true);
    const invSprung = new THREE.Matrix4().copy(suspRig.chassisSprungGroup.matrixWorld).invert();
    const initialInSprung = markers.children.map((u) => u.getWorldPosition(new THREE.Vector3()).applyMatrix4(invSprung));
    const bag0 = suspRig.suspensionHardware.items[0].node, unloadedBagScaleY = bag0.scale.y, unloadedBagScaleX = bag0.scale.x;

    // Sweep loads: 15t eccentric -> 30t centered (full bogie squat & Poisson air-bag bulge) -> 45t eccentric pitch/roll
    for (const [loadT, lx, lz] of [[15, 2.1, 0.45], [30, 0, 0], [45, -2.2, -0.5]]) {
      suspRig.setLoadT(loadT, { leverX: lx, leverZ: lz });
      for (let step = 0; step < 180; step++) suspRig.step(1 / 60);
      fleetRoot.updateMatrixWorld(true);

      const curInvSprung = new THREE.Matrix4().copy(suspRig.chassisSprungGroup.matrixWorld).invert();
      markers.children.forEach((u, idx) => {
        const curLocal = u.getWorldPosition(new THREE.Vector3()).applyMatrix4(curInvSprung);
        const driftM = curLocal.distanceTo(initialInSprung[idx]);
        expect(driftM, `Twistlock ${u.name} drifted relative to bolster at ${loadT}t`).toBeLessThanOrEqual(1e-6);
      });

      if (loadT === 30) {
        // 30t squat: -4.5 .. -7.0 cm; wheels locked at Y = 0.000m; air-bag compressed & bulged laterally; tractor rear squatted -1.5..-3.0 cm
        expect(suspRig.chassisSprungGroup.position.y).toBeLessThanOrEqual(-0.045);
        expect(suspRig.chassisSprungGroup.position.y).toBeGreaterThanOrEqual(-0.070);
        expect(suspRig.wheelsAxlesGroup.position.y).toBe(0);
        expect(bag0.scale.y).toBeLessThan(unloadedBagScaleY * 0.88);
        expect(bag0.scale.x).toBeGreaterThan(unloadedBagScaleX * 1.05);
        const tcSquatM = tractorSusp.getRearSquatWorldM();
        expect(tcSquatM).toBeLessThanOrEqual(-0.015);
        expect(tcSquatM).toBeGreaterThanOrEqual(-0.030);
        expect(tractorSusp.wheelsGroup.position.y).toBe(0);
      }
    }

    // Verify SKELETON_20FT_2AXLE mounts Multi-Leaf Spring Packs instead of rubber bellows
    const sk20Spec = TRANSPORT_TRAILERS.find((t) => t.id === 'SKELETON_20FT_2AXLE');
    const sk20Obj = buildSyntheticMergedVehicleMesh({ axleZs: [-2.4, -1.1], rawTireDiaM: 1.02, deckY: 1.45, lengthM: 7.4 });
    const sk20Rig = buildTrailerSuspensionVisualRig(THREE, sk20Obj, { trailerSpec: sk20Spec, initialLoadT: 0, datum: 'unloaded', deckY: 1.45 });
    expect(sk20Rig.suspensionHardware.isLeafSpring).toBe(true);
    expect(sk20Rig.suspensionHardware.items[0].type).toBe('leaf');
  });

  it('3. Real GLB Fleet Assets: exact axle counts, 0 quantized/collapsed verts, concentric rim-to-tire (<=1.0mm) & 0 fake rim overlay', async () => {
    for (const [id, expectedAxles] of [['01_EU_CABOVER_4X2_STANDARD', 2], ['02_EU_CABOVER_4X2_LOWDECK_MEGA', 2], ['04_VN_ASIA_CABOVER_6X4_HEAVY', 3], ['13_MILITARY_HET_8X8_TRACTOR', 4]]) {
      const spec = TRANSPORT_TRACTORS.find((t) => t.id === id);
      const obj = await loadRealFleetGlbForTest(spec.url, 'tractor', 1.18);
      const tScale = resolveTractorUniformScale(spec); obj.scale.setScalar(tScale);
      buildCoupledTractorSuspensionRig(THREE, obj, { tractorSpec: spec, uniformScale: tScale });
      const audit = auditRealVehicleWheelIntegrity(obj, 'tractor');
      expect(audit, `${id}`).toMatchObject({ axleCount: expectedAxles, quantizedAttrCount: 0, nonFiniteVerts: 0, collapsedTris: 0, fakeDuplicateRims: 0, maxRimOutsideTireMm: 0 });
      expect(audit.maxConcentricityErrorMm, `${id} concentricity`).toBeLessThanOrEqual(1.0);
    }
    for (const [id, expectedAxles] of [['SKELETON_20FT_2AXLE', 2], ['SKELETON_40FT_STRAIGHT', 3], ['LOWBED_5AXLE_RAMPS', 5]]) {
      const spec = TRANSPORT_TRAILERS.find((t) => t.id === id);
      const obj = await loadRealFleetGlbForTest(spec.url, 'trailer', spec.deckY || 1.45);
      const rig = buildTrailerSuspensionVisualRig(THREE, obj, { trailerSpec: spec, initialLoadT: 30, datum: 'relative', deckY: spec.deckY || 1.45 });
      for (let s = 0; s < 120; s++) rig.step(1 / 60);
      const audit = auditRealVehicleWheelIntegrity(obj, 'trailer');
      expect(audit, `${id}`).toMatchObject({ axleCount: expectedAxles, quantizedAttrCount: 0, collapsedTris: 0, fakeDuplicateRims: 0, maxRimOutsideTireMm: 0 });
      expect(audit.maxConcentricityErrorMm, `${id} under 30t squat`).toBeLessThanOrEqual(1.0);
    }
  }, 30000);

  it('4. Frame-by-frame 28t Drop onto Real Trailer: |twistlockHousingWorldY - bolsterWorldY| <= 0.0005m, synced whole-assembly squat & dead-beat settle', async () => {
    const layout = computeTransferScenarioLayout({ mode: 'ground_to_trailer', isIsoContainer: true, isoCode: '42G1', L: 12.192, W: 2.438, H: 2.591, preferredTrailerA: 'SKELETON_40FT_STRAIGHT' });
    const rig = layout.rigs[0], state = { isoCode: '42G1', cargoType: 'iso40', L: 12.192, W: 2.438, H: 2.591, weight: 28, cogX: 0, cogZ: 0 };
    const fleetRoot = new THREE.Group(); fleetRoot.name = 'SafeLiftTransportFleetGroup';
    const rigGroup = new THREE.Group(); rigGroup.name = 'TransportRig_A'; rigGroup.position.set(...rig.transform.rigPos); rigGroup.rotation.y = rig.transform.rigYawRad;
    const trBody = new THREE.Group(); trBody.name = 'TransportTrailerBody_A'; rigGroup.add(trBody); fleetRoot.add(rigGroup);
    const trObj = await loadRealFleetGlbForTest(rig.trailer.url, 'trailer', rig.transform.deckY);
    trObj.position.set(...rig.transform.trailerLocal); trBody.add(trObj);
    const baseSeatY = resolveTrailerCargoSeatY(rig.trailer, rig.transform.deckY);
    const suspRig = buildTrailerSuspensionVisualRig(THREE, trObj, { slotId: 'A', initialLoadT: 0, referenceLoadT: 28, datum: 'relative', trailerSpec: rig.trailer, deckY: rig.transform.deckY, rigYawRad: rig.transform.rigYawRad, baseSupportY: baseSeatY, deckFootprintWorld: rig.transform.deckFootprintWorld, bolsterCenterWorld: [rig.transform.rigPos[0], rig.transform.rigPos[2]], trailerLengthM: 12.2, trailerWidthM: 2.438 });
    const twCtrl = createTrailerTwistlockController(null);
    twCtrl.visuals.syncFromLayout({ THREE, parentGroup: fleetRoot, layout, state });
    twCtrl.visuals.resnapToLoadedTrailer({ THREE, parentGroup: fleetRoot, layout, state, rigId: 'A', trailerObj: trObj });
    twCtrl.visuals.syncFromLayout({ THREE, parentGroup: fleetRoot, layout, state });
    const markers = trObj.getObjectByName('TwistlockMarkers_A');
    expect(markers?.parent).toBe(suspRig.chassisSprungGroup);
    fleetRoot.updateMatrixWorld(true);
    const anchors = markers.children.map((u) => {
      const a = new THREE.Object3D();
      a.position.copy(suspRig.chassisSprungGroup.worldToLocal(u.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, TWISTLOCK_HOUSING_SEAT_OFFSET_M, 0))));
      suspRig.chassisSprungGroup.add(a); return a;
    });
    const startY = suspRig.chassisSprungGroup.position.y;
    let freeY = suspRig.getSupportTopY() + 0.36, minY = startY, hitMin = false, signFlips = 0, prevV = 0, maxDrift = 0, maxSeatErr = 0;
    for (let f = 0; f < 240; f++) {
      freeY -= 0.32 / 60;
      const preSeat = suspRig.getSupportTopY(), seated = freeY <= preSeat, cBotPre = Math.max(freeY, preSeat);
      if (seated && twCtrl.getState().rigs.A.status !== 'LOCKED') twCtrl.setAllRigLocks('A', true);
      driveSingleTrailerSuspension(suspRig, state, { cargoPos: new THREE.Vector3(rig.transform.rigPos[0], cBotPre + 1.2955, rig.transform.rigPos[2]), cargoVel: new THREE.Vector3(0, seated ? 0 : -0.32, 0), hookLoadT: seated ? 0 : 28, hoistSpeed: seated ? 0 : -0.32, groundClearance: Math.max(0, cBotPre - preSeat) }, 1 / 60);
      twCtrl.step(1 / 60); fleetRoot.updateMatrixWorld(true);
      const liveSeat = suspRig.getSupportTopY(), cBot = seated ? liveSeat : Math.max(freeY, liveSeat), yNow = suspRig.chassisSprungGroup.position.y;
      if (yNow < minY) minY = yNow; else if (seated) hitMin = true;
      if (hitMin && Math.abs(suspRig.state.velY) > 1e-4) { if (prevV * suspRig.state.velY < 0) signFlips++; prevV = suspRig.state.velY; }
      expect(suspRig.wheelsAxlesGroup.position.y).toBe(0);
      markers.children.forEach((u, idx) => {
        const lTop = u.getWorldPosition(new THREE.Vector3()).y + TWISTLOCK_HOUSING_SEAT_OFFSET_M;
        const bTop = anchors[idx].getWorldPosition(new THREE.Vector3()).y;
        maxDrift = Math.max(maxDrift, Math.abs(lTop - bTop));
        if (seated) maxSeatErr = Math.max(maxSeatErr, Math.abs(cBot - lTop));
      });
    }
    expect(maxDrift).toBeLessThanOrEqual(0.0005);
    expect(maxSeatErr).toBeLessThanOrEqual(0.0005);
    expect(startY - minY).toBeGreaterThanOrEqual(0.045);
    expect(signFlips).toBeLessThanOrEqual(1);
    expect(Math.abs(suspRig.state.velY)).toBe(0);
    // Verify flush 0.0mm twistlock housing (zero raised +38mm black box, only +42mm cone protrudes) & coupled 22t squat (12-28mm trailer, 10-20mm tractor)
    expect(TWISTLOCK_HOUSING_SEAT_OFFSET_M).toBe(0);
    let leakedDeckInWheels = 0;
    suspRig.wheelsAxlesGroup.traverse((o) => { if (o.isMesh && /_deck_|bolster|chassis/i.test(o.name || '')) leakedDeckInWheels++; });
    expect(leakedDeckInWheels).toBe(0);
    const invU = new THREE.Matrix4(), bLoc = new THREE.Box3();
    for (const u of markers.children) {
      expect(u.userData.isFlushBolsterTwistlock).toBe(true);
      expect(u.userData.housingSeatOffsetM).toBe(0);
      u.updateMatrixWorld(true); invU.copy(u.matrixWorld).invert();
      u.traverse((m) => {
        if (!m.isMesh || !m.geometry) return;
        if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
        bLoc.copy(m.geometry.boundingBox).applyMatrix4(new THREE.Matrix4().multiplyMatrices(invU, m.matrixWorld));
        if (/^TwistlockCone_/i.test(m.name || '')) { expect(bLoc.max.y).toBeGreaterThanOrEqual(0.038); expect(bLoc.max.y).toBeLessThanOrEqual(0.045); }
        else expect(bLoc.max.y, `${m.name} must sit flush <= 0.001m`).toBeLessThanOrEqual(0.001);
      });
    }
    const tr22 = await loadRealFleetGlbForTest(rig.trailer.url, 'trailer', rig.transform.deckY);
    const tc22 = await loadRealFleetGlbForTest(rig.tractor.url, 'tractor', 1.18);
    const tSc = resolveTractorUniformScale(rig.tractor); tc22.scale.setScalar(tSc);
    const s22 = buildTrailerSuspensionVisualRig(THREE, tr22, { ...COUPLED_FLEET_SUSPENSION_PROFILE, trailerSpec: rig.trailer, initialLoadT: 0, datum: 'unloaded', deckY: rig.transform.deckY });
    const tcS22 = buildCoupledTractorSuspensionRig(THREE, tc22, { tractorSpec: rig.tractor, uniformScale: tSc });
    s22.bindCoupledTractorRig(tcS22);
    s22.setLoadT(20); for (let i = 0; i < 180; i++) s22.step(1 / 60);
    expect(s22.chassisSprungGroup.position.y).toBeLessThanOrEqual(-0.012);
    expect(s22.chassisSprungGroup.position.y).toBeGreaterThanOrEqual(-0.028);
    expect(tcS22.getRearSquatWorldM()).toBeLessThanOrEqual(-0.010);
    expect(tcS22.getRearSquatWorldM()).toBeGreaterThanOrEqual(-0.020);
    expect(s22.wheelsAxlesGroup.position.y).toBe(0);
    expect(tcS22.wheelsGroup.position.y).toBe(0);
  }, 30000);
});
