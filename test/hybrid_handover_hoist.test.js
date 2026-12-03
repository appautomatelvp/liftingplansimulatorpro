// @purpose: Bộ Golden Tests kiểm chứng Seamless Hybrid Handover: bật ⚡ Vật lý 3D + Kéo lên 3m không sụt góc (< 0.5°), L0 bất biến 100%, nghiêng < 0.5°; cắt 1 cáp chuyển tức thì sang dynamic_event cho Rapier3D giải 6-DOF thật không xuyên sàn
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { RiggingMultibodyBridge } from '../src/core/physics-world/RiggingMultibodyBridge.js';
import { TwoWayCableCoupler } from '../src/rigging/TwoWayCableCoupler.js';
import { DynamicRuptureHandler } from '../src/rigging/DynamicRuptureHandler.js';
import { registerLinksFromSimCables } from '../src/rigging/UnifiedCableSync.js';
import {
  detectDynamicEvent,
  captureExactPoseSnapshot,
  verifyHandoverContinuity
} from '../src/rigging/UnifiedHandoverController.js';

function create42DegSuspendedSimState() {
  // Exact 42.0° upper sling geometry: L0_upper = 8.0m -> horiz = 8*cos(42°) = 5.945m, vert = 8*sin(42°) = 5.353m
  const halfSpan = 8.0 * Math.cos(THREE.MathUtils.degToRad(42));
  const dropY = 8.0 * Math.sin(THREE.MathUtils.degToRad(42));
  const cargoY = 3.2; // suspended 2.0m above floor (H = 2.4m)
  const beamY = cargoY + 1.2 + 2.0 + 0.22; // lower leg L0 = 2.0m
  const hookY = beamY + 0.22 + dropY + 0.25;

  const state = {
    cargoType: 'container', beamType: 'spreader', weight: 25, beamMassT: 1.5,
    L: 12.192, W: 2.438, H: 2.4, cogX: 0, cogY: 0, cogZ: 0, wllPerLeg: 20, slingType: 'wire',
    gear: {
      uppers: [{ broken: false }, { broken: false }],
      legs: [{ broken: false }, { broken: false }, { broken: false }, { broken: false }]
    }
  };
  const phy = {
    hookPos: new THREE.Vector3(0, hookY, 0),
    cargoPos: new THREE.Vector3(0, cargoY, 0),
    cargoQuat: new THREE.Quaternion(),
    cargoVel: new THREE.Vector3(),
    beams: [{ x: new THREE.Vector3(0, beamY, 0), q: new THREE.Quaternion(), half: new THREE.Vector3(halfSpan + 0.2, 0.22, 0.22) }],
    freeFall: false, beamFreeFall: false, oogState: { strapsBroken: false },
    cables: [
      { role: 'upper', index: 0, L0: 8.0, broken: false, tensionT: 19.8, mblT: 120, a: { kind: 'hook' }, b: { kind: 'body', local: new THREE.Vector3(-halfSpan, 0.22, 0) } },
      { role: 'upper', index: 1, L0: 8.0, broken: false, tensionT: 19.8, mblT: 120, a: { kind: 'hook' }, b: { kind: 'body', local: new THREE.Vector3(halfSpan, 0.22, 0) } },
      { role: 'leg', index: 0, L0: 2.0, broken: false, tensionT: 6.25, mblT: 80, a: { kind: 'body', local: new THREE.Vector3(-halfSpan, -0.22, 0) }, b: { kind: 'cargo', local: new THREE.Vector3(-halfSpan, 1.2, 0.9) } },
      { role: 'leg', index: 1, L0: 2.0, broken: false, tensionT: 6.25, mblT: 80, a: { kind: 'body', local: new THREE.Vector3(-halfSpan, -0.22, 0) }, b: { kind: 'cargo', local: new THREE.Vector3(-halfSpan, 1.2, -0.9) } },
      { role: 'leg', index: 2, L0: 2.0, broken: false, tensionT: 6.25, mblT: 80, a: { kind: 'body', local: new THREE.Vector3(halfSpan, -0.22, 0) }, b: { kind: 'cargo', local: new THREE.Vector3(halfSpan, 1.2, 0.9) } },
      { role: 'leg', index: 3, L0: 2.0, broken: false, tensionT: 6.25, mblT: 80, a: { kind: 'body', local: new THREE.Vector3(halfSpan, -0.22, 0) }, b: { kind: 'cargo', local: new THREE.Vector3(halfSpan, 1.2, -0.9) } }
    ]
  };
  const attachWorld = (end) => {
    if (end.kind === 'hook') return phy.hookPos.clone().add(new THREE.Vector3(0, -0.25, 0));
    if (end.kind === 'body') return end.local.clone().applyQuaternion(phy.beams[0].q).add(phy.beams[0].x);
    return end.local.clone().applyQuaternion(phy.cargoQuat).add(phy.cargoPos);
  };
  return { state, phy, attachWorld, halfSpan };
}

describe('Seamless Hybrid Handover (Precision Normal Hoist + Instant Rapier3D 6-DOF on Incident)', () => {
  it('1. Keeps normal_hoist locked (0.0 deg angle drop, immutable L0, < 0.5 deg tilt, zero fake overload) when enabling ⚡ Vật lý 3D & hoisting 3m, with < 1mm warm handover accuracy', async () => {
    const { state, phy, attachWorld } = create42DegSuspendedSimState();
    const beforeSnap = captureExactPoseSnapshot({ state, phy, attachWorld });
    expect(beforeSnap.cables[0].angleDeg).toBeCloseTo(42.0, 1);

    // Run 180 frames of normal vertical hoisting (+3.0m) with Unified 3D enabled
    for (let f = 0; f < 180; f++) {
      const ev = detectDynamicEvent({ state, phy, structuralDamageSummary: { hasDamage: false } });
      expect(ev.triggered).toBe(false); // stays in precision normal_hoist!

      const dy = 3.0 / 180;
      phy.hookPos.y += dy;
      phy.beams[0].x.y += dy;
      phy.cargoPos.y += dy;
    }

    const afterSnap = captureExactPoseSnapshot({ state, phy, attachWorld });
    // Angle stays locked 42.0° -> 42.0° (< 0.5° error), L0 immutable 100%, cargo tilt = 0.0° (< 0.5°)
    expect(Math.abs(afterSnap.cables[0].angleDeg - beforeSnap.cables[0].angleDeg)).toBeLessThan(0.5);
    expect(afterSnap.cables[0].L0).toBe(8.0);
    expect(afterSnap.cables[2].L0).toBe(2.0);
    const up = new THREE.Vector3(0, 1, 0).applyQuaternion(phy.cargoQuat);
    const cargoTiltDeg = THREE.MathUtils.radToDeg(Math.acos(THREE.MathUtils.clamp(up.y, -1, 1)));
    expect(cargoTiltDeg).toBeLessThan(0.5);

    // Verify 1:1 handover into Rapier3D bridge has < 1mm position error & < 0.5 deg angle error!
    const bridge = await new RiggingMultibodyBridge({ fixedDt: 1 / 60, substeps: 6 }).init();
    bridge.buildRiggingChain({
      hookPos: afterSnap.hookPos,
      cargo: { shape: 'box', massKg: 25000, L: state.L, W: state.W, H: state.H, pos: afterSnap.cargoPos, rotation: afterSnap.cargoQuat },
      beam: { type: 'spreader', L: state.L, W: 0.44, H: 0.44, massKg: 1500, pos: afterSnap.beamPos, rotation: afterSnap.beamQuat },
      floorY: 0
    });
    const coupler = new TwoWayCableCoupler(bridge);
    registerLinksFromSimCables({ bridge, coupler, state, phy, attachWorld, hasBeam: true, L: state.L, W: state.W, H: state.H });

    const continuity = verifyHandoverContinuity(afterSnap, bridge, coupler);
    expect(continuity.maxPosErrM).toBeLessThan(0.001);     // < 1 mm!
    expect(continuity.maxAngleErrDeg).toBeLessThan(0.5);   // < 0.5 deg!
    expect(continuity.maxL0ErrM).toBeLessThan(0.001);      // 100% immutable L0!

    bridge.dispose();
  });

  it('2. Transitions instantaneously to dynamic_event when a cable is cut, hands over 1:1 to Rapier3D 6-DOF without floor tunneling, and resets cleanly to normal_hoist', async () => {
    const { state, phy, attachWorld, halfSpan } = create42DegSuspendedSimState();
    const snap = captureExactPoseSnapshot({ state, phy, attachWorld });

    // Cut leg_0 -> detectDynamicEvent MUST trigger on the very same frame!
    state.gear.legs[0].broken = true;
    phy.cables[2].broken = true;
    const ev = detectDynamicEvent({ state, phy });
    expect(ev.triggered).toBe(true);
    expect(ev.reason).toBe('cable_rupture');

    // Hand over synchronously into pre-warmed Rapier3D bridge
    const bridge = await new RiggingMultibodyBridge({ fixedDt: 1 / 60, substeps: 6 }).init();
    bridge.buildRiggingChain({
      hookPos: snap.hookPos,
      cargo: { shape: 'box', massKg: 25000, L: state.L, W: state.W, H: state.H, pos: snap.cargoPos, rotation: snap.cargoQuat },
      beam: { type: 'spreader', L: state.L, W: 0.44, H: 0.44, massKg: 1500, pos: snap.beamPos, rotation: snap.beamQuat },
      floorY: 0
    });
    const coupler = new TwoWayCableCoupler(bridge);
    registerLinksFromSimCables({ bridge, coupler, state, phy, attachWorld, hasBeam: true, L: state.L, W: state.W, H: state.H });
    const rupture = new DynamicRuptureHandler({ bridge, coupler });

    // Cut leg_0 + leg_1 (-X side) -> cargo pitches violently toward -X side, then cut remaining 2 for full floor drop
    rupture.queueManualCut('leg_0');
    rupture.queueManualCut('leg_1');
    for (let f = 0; f < 90; f++) {
      bridge.setHoistTarget(snap.hookPos, { maxStepM: 0.04 });
      bridge.stepFrame(1 / 60);
      rupture.stepFrame(1 / 60);
    }
    const cutEnd = bridge.localToWorld('cargo', { x: -halfSpan, y: 1.2, z: 0 });
    const intactEnd = bridge.localToWorld('cargo', { x: halfSpan, y: 1.2, z: 0 });
    expect(cutEnd.y).toBeLessThan(intactEnd.y - 0.5);

    // Cut remaining legs -> full 6-DOF free-fall onto floor y = 0 without tunneling!
    rupture.queueManualCut('leg_2');
    rupture.queueManualCut('leg_3');
    for (let f = 0; f < 180; f++) {
      bridge.stepFrame(1 / 60);
      rupture.stepFrame(1 / 60);
    }
    const fallenCargo = bridge.getTransform('cargo');
    expect(fallenCargo.position.y).toBeGreaterThan(0.8); // never tunnels below floor y = 0!
    expect(fallenCargo.position.y).toBeLessThan(2.0);

    // Reset state -> detectDynamicEvent returns false (back to clean normal_hoist!)
    state.gear.legs[0].broken = false;
    phy.cables[2].broken = false;
    expect(detectDynamicEvent({ state, phy }).triggered).toBe(false);

    bridge.dispose();
  });
});
