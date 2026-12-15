// @purpose: Bộ kiểm thử Golden định lượng AAA SafeLift3D v5.3 (Trọng lượng thực 18+32, Khớp Kingpin <=25mm, 0mm chìm sàn, 2 xe A/B không xuyên & Bứt gãy Kingpin + Móp + Reset 100%)
import * as THREE from 'three';
import { describe, it, expect } from 'vitest';
import { TRACTOR_SPECS_V5, TRAILER_SPECS_V5 } from '../src/core/generated_transport_specs.js';
import {
  resolveTractorRealMassKg,
  resolveTrailerRealMassKg,
  buildTrailerPhysicsProfile,
  buildTractorPhysicsProfile
} from '../src/core/TransportPhysicsProfile.js';
import { computeTransferScenarioLayout } from '../src/core/TractorTrailerCoupler.js';
import { createTwistlockInterlockState, TWISTLOCK_HOUSING_SEAT_OFFSET_M } from '../src/core/TrailerTwistlockInterlock.js';
import { RiggingMultibodyBridge } from '../src/core/physics-world/RiggingMultibodyBridge.js';
import { createTransportMultibodyController } from '../src/rigging/TransportMultibodyPhysics.js';

function makeInterlock(layout, lockedCorners) {
  const il = createTwistlockInterlockState({ mode: layout.mode, isIsoContainer: true, layout });
  if (il.rigs.A) {
    for (const cid of ['FL', 'FR', 'RL', 'RR']) {
      const on = lockedCorners.includes(cid);
      il.rigs.A.locks[cid].status = on ? 'LOCKED' : 'UNLOCKED';
      il.rigs.A.locks[cid].progress = on ? 0 : 1;
    }
    il.rigs.A.status = lockedCorners.length === 4 ? 'LOCKED' : (lockedCorners.length === 0 ? 'UNLOCKED' : 'PARTIAL_LOCK');
  }
  return il;
}

describe('SafeLift3D v5.3 — AAA Single-World Transport Multibody Physics', () => {
  it('1. Real SI Masses & CoG: 18/18 Tractors [6200..14000kg] CoG ahead of Fifth-Wheel; 32/32 Trailers [3200..17000kg]', () => {
    expect(TRACTOR_SPECS_V5.length).toBe(18);
    expect(TRAILER_SPECS_V5.length).toBe(32);

    for (const tc of TRACTOR_SPECS_V5) {
      const m = resolveTractorRealMassKg(tc);
      expect(m, `Tractor ${tc.id} mass`).toBeGreaterThanOrEqual(6200);
      expect(m, `Tractor ${tc.id} mass`).toBeLessThanOrEqual(14000);
    }
    for (const tr of TRAILER_SPECS_V5) {
      const m = resolveTrailerRealMassKg(tr);
      expect(m, `Trailer ${tr.id} mass`).toBeGreaterThanOrEqual(3200);
      expect(m, `Trailer ${tr.id} mass`).toBeLessThanOrEqual(17000);
    }

    const layout = computeTransferScenarioLayout({ mode: 'trailer_to_ground', isIsoContainer: true, isoCode: '42G1', L: 12.192, W: 2.438, H: 2.591, seed: 101 });
    const trP = buildTrailerPhysicsProfile(layout.rigs[0]);
    const tcP = buildTractorPhysicsProfile(layout.rigs[0], trP);
    const fwd = tcP.dirX ?? 1;
    expect((tcP.bodyOrigin.x - tcP.kingpinWorld.x) * fwd).toBeGreaterThan(1.5);
    expect(tcP.compoundBoxes.length).toBe(5);
    expect(trP.compoundBoxes.length).toBe(4);
  });

  it('2. Rigid Kingpin 0mm Gap & Hard Floor Guard: +3.5m hang has sep <= 25mm, nose pitch 15..42° & minY >= -15mm every frame', async () => {
    const state = { transportMode: 'trailer_to_ground', cargoType: 'ISO Container 40ft', L: 12.192, W: 2.438, H: 2.591, weight: 25 };
    const layout = computeTransferScenarioLayout({ mode: 'trailer_to_ground', isIsoContainer: true, isoCode: '42G1', L: 12.192, W: 2.438, H: 2.591, seed: 101 });
    const deckY = layout.supportYAtOrigin + TWISTLOCK_HOUSING_SEAT_OFFSET_M;

    const bridge = new RiggingMultibodyBridge();
    await bridge.init();
    const cY = deckY + state.H * 0.5;
    bridge.buildRiggingChain({ cargo: { massKg: 25000, L: state.L, W: state.W, H: state.H, pos: { x: 0, y: cY, z: 0 } }, hookPos: { x: 0, y: cY + 4, z: 0 } });
    const ctrl = createTransportMultibodyController(null);
    ctrl.setKingpinBreakable(false);
    const il = makeInterlock(layout, ['FL', 'FR', 'RL', 'RR']);
    ctrl.mountIntoBridge(bridge, state, layout, il);

    let maxSep = 0;
    let minTcY = Infinity;
    let minTrY = Infinity;
    let lastTel = null;
    for (let i = 0; i < 240; i++) {
      const targetY = cY + Math.min(3.5, (i / 150) * 3.5);
      const cTf = bridge.getTransform('cargo');
      const fy = Math.max(0, Math.min(850000, 420000 + (targetY - cTf.position.y) * 550000 - (cTf.linvel?.y || 0) * 110000));
      bridge.backend.applyImpulseAtPoint('cargo', { x: 0, y: fy / 60, z: 0 }, cTf.position);
      bridge.stepFrame(1 / 60);
      lastTel = ctrl.stepAndSync({ bridge, state, interlockOverride: il });
      if (lastTel.kingpinSeparationM > maxSep) maxSep = lastTel.kingpinSeparationM;
      if (lastTel.tractorMinY < minTcY) minTcY = lastTel.tractorMinY;
      if (lastTel.trailerMinY < minTrY) minTrY = lastTel.trailerMinY;
    }

    expect(maxSep).toBeLessThanOrEqual(0.025);
    expect(Math.abs(lastTel.tractorPitchDeg)).toBeGreaterThanOrEqual(15);
    expect(Math.abs(lastTel.tractorPitchDeg)).toBeLessThanOrEqual(42);
    expect(minTcY).toBeGreaterThanOrEqual(-0.015);
    expect(minTrY).toBeGreaterThanOrEqual(-0.015);
    bridge.dispose();
  }, 25000);

  it('3. Solid Collision Guard: 1.2m container drop lands solidly on Trailer A (<=15mm pen) & Dual Rigs A/B have 0 overlap', async () => {
    const state = { transportMode: 'trailer_to_trailer', cargoType: 'ISO Container 40ft', L: 12.192, W: 2.438, H: 2.591, weight: 25 };
    const layout = computeTransferScenarioLayout({ mode: 'trailer_to_trailer', isIsoContainer: true, isoCode: '42G1', L: 12.192, W: 2.438, H: 2.591, seed: 101 });
    expect(layout.rigs.length).toBe(2);
    const laneDistZ = Math.abs(layout.rigs[1].transform.rigPos[2] - layout.rigs[0].transform.rigPos[2]);
    expect(laneDistZ).toBeGreaterThanOrEqual(4.8);

    const deckY = layout.supportYAtOrigin + TWISTLOCK_HOUSING_SEAT_OFFSET_M;
    const bridge = new RiggingMultibodyBridge();
    await bridge.init();
    const cY = deckY + 1.2 + state.H * 0.5;
    bridge.buildRiggingChain({ cargo: { massKg: 25000, L: state.L, W: state.W, H: state.H, pos: { x: 0, y: cY, z: 0 } }, hookPos: { x: 0, y: cY + 8, z: 0 } });
    const ctrl = createTransportMultibodyController(null);
    const il = makeInterlock(layout, []);
    const entries = ctrl.mountIntoBridge(bridge, state, layout, il);
    expect(entries.length).toBe(2);

    for (let i = 0; i < 180; i++) {
      bridge.stepFrame(1 / 60);
      ctrl.stepAndSync({ bridge, state, interlockOverride: il });
    }
    const cTf = bridge.getTransform('cargo');
    const cargoMinY = cTf.position.y - state.H * 0.5;
    expect(cargoMinY).toBeGreaterThanOrEqual(deckY - 0.015);

    const trATf = bridge.backend.getTransform('trailer_A');
    const trBTf = bridge.backend.getTransform('trailer_B');
    const lateralClearance = Math.abs(trBTf.position.z - trATf.position.z) - (entries[0].trProf.dims.w * 0.5 + entries[1].trProf.dims.w * 0.5);
    expect(lateralClearance).toBeGreaterThan(2.0);
    bridge.dispose();
  }, 25000);

  it('4. Breakable Kingpin Shear, Tractor Concrete Impact Denting & 100% Reset Heal (< 0.0001m)', async () => {
    const state = { transportMode: 'trailer_to_ground', cargoType: 'ISO Container 40ft', L: 12.192, W: 2.438, H: 2.591, weight: 25 };
    const layout = computeTransferScenarioLayout({ mode: 'trailer_to_ground', isIsoContainer: true, isoCode: '42G1', L: 12.192, W: 2.438, H: 2.591, seed: 101 });
    const deckY = layout.supportYAtOrigin + TWISTLOCK_HOUSING_SEAT_OFFSET_M;

    const scene = new THREE.Scene();
    const fleet = new THREE.Group(); fleet.name = 'SafeLiftTransportFleetGroup';
    const rigG = new THREE.Group(); rigG.name = 'TransportRig_A';
    rigG.position.set(...layout.rigs[0].transform.rigPos);
    rigG.rotation.y = layout.rigs[0].transform.rigYawRad;
    const tcG = new THREE.Group(); tcG.name = 'TransportTractorBody_A';
    const cabGeo = new THREE.BoxGeometry(2.4, 2.6, 5.5, 6, 6, 8);
    const origPos = new Float32Array(cabGeo.attributes.position.array);
    const cabMesh = new THREE.Mesh(cabGeo, new THREE.MeshStandardMaterial({ color: 0xe2e8f0 }));
    cabMesh.position.set(...layout.rigs[0].transform.tractorLocal);
    cabMesh.position.y += 1.4;
    tcG.add(cabMesh);
    const trG = new THREE.Group(); trG.name = 'TransportTrailerBody_A';
    rigG.add(trG, tcG); fleet.add(rigG); scene.add(fleet);

    const bridge = new RiggingMultibodyBridge();
    await bridge.init();
    const cY = deckY + state.H * 0.5;
    bridge.buildRiggingChain({ cargo: { massKg: 25000, L: state.L, W: state.W, H: state.H, pos: { x: 0, y: cY, z: 0 } }, hookPos: { x: 0, y: cY + 4, z: 0 } });
    const ctrl = createTransportMultibodyController(null);
    ctrl.setKingpinBreakable(true);
    const il = makeInterlock(layout, ['FL', 'FR', 'RL', 'RR']);
    ctrl.mountIntoBridge(bridge, state, layout, il);

    let lastTel = null;
    let minTcY = Infinity;
    for (let i = 0; i < 420; i++) {
      const targetY = cY + Math.min(3.5, (i / 110) * 3.5);
      const cTf = bridge.getTransform('cargo');
      const fy = Math.max(0, Math.min(900000, 420000 + (targetY - cTf.position.y) * 550000 - (cTf.linvel?.y || 0) * 110000));
      bridge.backend.applyImpulseAtPoint('cargo', { x: 0, y: fy / 60, z: 0 }, cTf.position);
      bridge.stepFrame(1 / 60);
      lastTel = ctrl.stepAndSync({ bridge, state, scene, interlockOverride: il });
      if (lastTel.tractorMinY < minTcY) minTcY = lastTel.tractorMinY;
    }

    expect(lastTel.kingpinSheared).toBe(true);
    expect(minTcY).toBeGreaterThanOrEqual(-0.015);
    expect(lastTel.tractorMinY).toBeLessThanOrEqual(0.02);
    expect(lastTel.impactDamagePct).toBeGreaterThan(10);
    expect(lastTel.dentedVertexCount).toBeGreaterThan(0);

    // Reset must heal 100% of vertices (< 0.0001m) and reset damage/shear state
    ctrl.reset(scene);
    let maxHealErr = 0;
    for (let k = 0; k < origPos.length; k++) {
      const e = Math.abs(cabGeo.attributes.position.array[k] - origPos[k]);
      if (e > maxHealErr) maxHealErr = e;
    }
    expect(maxHealErr).toBeLessThan(0.0001);
    expect(tcG.position.length()).toBeLessThan(0.005);
    bridge.dispose();
  }, 30000);
});
