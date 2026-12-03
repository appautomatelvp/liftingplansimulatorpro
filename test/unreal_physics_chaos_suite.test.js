// @purpose: Bộ kiểm thử Chaos chuẩn Unreal/BeamNG khóa chặt 10 bất biến vật lý mới (đứt quá tải đồng bộ, ShadowFreeze, chống xuyên sàn/dầm, CoG thật, HUD 0 số ma, lăn dốc 5°, hư hại động năng, cẩu lật & chặn xuyên cabin)
import { describe, it, expect, vi } from 'vitest';
import * as THREE from 'three';
import { syncLinksToSimCables } from '../src/rigging/UnifiedCableSync.js';
import { createShadowFreezeController } from '../src/graphics/ShadowFreezeAndGpuProfile.js';
import { enforceSolidFloorContainment, enforceBeamCargoNonPenetration } from '../src/rigging/SolidCollisionGuard.js';
import { computeLiveHookLoadT, evaluateSafetyRiskScore } from '../src/rigging/RuptureTelemetryCalculator.js';
import { wrapTautCableAroundCargoHull, applyTrueCogGravityTorque } from '../src/rigging/CableSurfaceWrapSolver.js';
import { stepCylindricalSlopeRolling, evaluateDunnageContactAndCrush } from '../src/rigging/CargoShapeColliderFactory.js';
import { computeKineticImpactDamagePct, syncOogBrokenStrapsVisual } from '../src/rigging/ImpactDestructionFX.js';
import { computeCraneTippingAngleDeg, enforceCraneCargoCollisionGuard, computeSlewPendulumKick } from '../src/rigging/CraneTippingAndCollision.js';
import { detectDynamicEvent } from '../src/rigging/UnifiedHandoverController.js';

describe('Unreal Physics Chaos Golden Suite', () => {
  it('1. Reverse-syncs Rapier3D MBL overload rupture back to simCable.broken & state.gear (zero 10m ghost cables)', () => {
    const coupler = {
      getAllLinks: () => [{
        id: 'leg_2', broken: true, slack: true, tensionT: 0, restLengthM: 2.0,
        dirAB: { x: 0, y: -1, z: 0 }, worldPts: []
      }]
    };
    const rupture = {
      getWhipPoints: () => ({
        upperPoints: [new THREE.Vector3(0, 8, 0), new THREE.Vector3(0, 7, 0)],
        lowerPoints: [new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 2, 0)]
      })
    };
    const state = { gear: { legs: [{ broken: false }, { broken: false }, { broken: false }], uppers: [] } };
    const phy = {
      legTensions: [5, 5, 5], legSlacks: [false, false, false],
      cables: [{ role: 'leg', index: 2, broken: false, tensionT: 5, slack: false }]
    };

    syncLinksToSimCables({ coupler, rupture, phy, state });
    expect(phy.cables[0].broken).toBe(true);
    expect(state.gear.legs[2].broken).toBe(true);
    expect(phy.cables[0].unifiedWhipUpperPts).toHaveLength(2);
  });

  it('2. ShadowFreeze never freezes when sunLight.shadow.map is null/disposed (kills gray frustum square)', () => {
    const renderer = { shadowMap: { enabled: true, autoUpdate: true, needsUpdate: false } };
    const envManager = { currentPresetId: 'liebherr_studio', sunLight: { castShadow: true, position: { x: 20, y: 35, z: -15 }, shadow: { map: {}, mapSize: { width: 2048 } } } };
    const ctrl = createShadowFreezeController({ renderer, envManager });
    const ctx = { state: { cargoType: 'iso40', poseLock: true }, phy: { cargoPos: { x: 0, y: 1, z: 0 }, hookPos: { x: 0, y: 10, z: 0 } } };

    for (let i = 0; i < 6; i++) ctrl.onBeforeRender(ctx);
    expect(ctrl.getState().frozen).toBe(true);

    // Simulate setQuality() disposing shadow.map
    envManager.sunLight.shadow.map = null;
    const rendered = ctrl.onBeforeRender(ctx);
    expect(rendered).toBe(true);
    expect(renderer.shadowMap.needsUpdate).toBe(true);
  });

  it('3. SolidCollisionGuard prevents tilted 40ft container floor tunneling & H-Beam cargo clipping', () => {
    const setTranslation = vi.fn();
    const setLinvel = vi.fn();
    const tiltedQuat = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, THREE.MathUtils.degToRad(60)));
    const bridge = {
      ready: true,
      bodyIds: new Set(['cargo', 'spreader_beam']),
      beamBodyIds: ['spreader_beam'],
      bodyMeta: new Map([
        ['cargo', { type: 'dynamic', dims: { l: 12.19, w: 2.44, h: 2.59 } }],
        ['spreader_beam', { type: 'dynamic', axis: 'x', dims: { l: 12.0, w: 2.4, h: 0.44 } }]
      ]),
      getTransform: (id) => id === 'cargo'
        ? { position: { x: 0, y: 2.0, z: 0 }, quaternion: tiltedQuat, linvel: { x: 0, y: -4.5, z: 0 } }
        : { position: { x: 0, y: 2.2, z: 0 }, quaternion: { x: 0, y: 0, z: 0, w: 1 }, linvel: { x: 0, y: -3.0, z: 0 } },
      backend: { setTranslation, setLinvel }
    };

    const floorRes = enforceSolidFloorContainment({ bridge, state: { groundSlopeDeg: 0 }, floorY: 0, restitution: 0.11 });
    expect(floorRes.corrected).toBe(true);
    expect(floorRes.impactSpeedMps).toBeCloseTo(4.5, 2);
    expect(setTranslation).toHaveBeenCalled();

    const pushed = enforceBeamCargoNonPenetration({ bridge, phy: { hookTarget: { y: 2 }, hookPos: { y: 4 }, hoistSpeed: -1 } });
    expect(pushed).toBe(true);
  });

  it('4. Honest HUD telemetry: 0.00 t when all upper slings severed, grounded STS Direct drops cargo weight, crane overload forces risk=100', () => {
    const mb = { belowHookRiggingT: 1.48, grossHookLoadT: 25.48 };
    const zeroLoad = computeLiveHookLoadT({
      phy: { groundClearance: 0, cables: [{ role: 'upper', broken: true }, { role: 'upper', broken: true }] },
      state: { beamType: 'spreader', gear: { uppers: [{ broken: true }, { broken: true }], legs: [] } },
      mb, anyBroken: true
    });
    expect(zeroLoad).toBe(0);

    const stsGrounded = computeLiveHookLoadT({
      phy: { groundClearance: 0, _unifiedCargoOnFloor: true, hoistSpeed: -0.5, _trialLiftActive: false, cables: [] },
      state: { beamType: 'container_spreader', stsAttachMode: 'direct', gear: { uppers: [], legs: [] } },
      mb: { belowHookRiggingT: 8.89, grossHookLoadT: 34.89 }
    });
    expect(stsGrounded).toBe(8.89);

    expect(evaluateSafetyRiskScore({ anyBroken: false, craneOverloadPct: 154 })).toBe(100);
  });

  it('5. CableSurfaceWrapSolver wraps 4-leg slings around Transformer hull & computes radial crush force', () => {
    const res = wrapTautCableAroundCargoHull({
      pA: new THREE.Vector3(0, 6.0, 0),
      pB: new THREE.Vector3(2.2, 0.2, 1.1),
      cargoPos: new THREE.Vector3(0, 1.6, 0),
      cargoQuat: new THREE.Quaternion(),
      dims: { L: 4.5, W: 2.4, H: 3.0 },
      cargoType: 'transformer',
      tensionN: 100000
    });
    expect(res.wrapped).toBe(true);
    expect(res.radialCrushN).toBeGreaterThan(1000);
  });

  it('6. Extreme asymmetric CoG triggers Rapier3D handover & applies eccentric gravitational torque', () => {
    const ev = detectDynamicEvent({
      state: { beamType: 'none', L: 6, W: 2.4, cogX: 2.5, cogZ: 1.2 },
      phy: { groundClearance: 0.8, cables: [] }
    });
    expect(ev.triggered).toBe(true);
    expect(ev.reason).toBe('asymmetric_cog');

    const applyImpulseAtPoint = vi.fn();
    const bridge = {
      ready: true, bodyIds: new Set(['cargo']),
      bodyMeta: new Map([['cargo', { massKg: 20000 }]]),
      getTransform: () => ({ position: { x: 0, y: 4, z: 0 }, quaternion: { x: 0, y: 0, z: 0, w: 1 } }),
      backend: { applyImpulseAtPoint }
    };
    expect(applyTrueCogGravityTorque({ bridge, state: { cogX: 2.0, cogZ: 1.0, weight: 20 }, phy: { _unifiedCargoOnFloor: false } })).toBe(true);
    expect(applyImpulseAtPoint).toHaveBeenCalled();
  });

  it('7. Cylindrical Steel Pipe rolls downhill on a 5.0 deg slope & heavy drop crushes pine dunnage', () => {
    const setLinvel = vi.fn();
    const setAngvel = vi.fn();
    const bridge = {
      ready: true, bodyIds: new Set(['cargo']),
      bodyMeta: new Map([['cargo', { massKg: 29000 }]]),
      getTransform: () => ({ position: { x: 0, y: 1.45, z: 0 }, linvel: { x: 0, y: 0, z: 0 } }),
      backend: { wakeUp: vi.fn(), setLinvel, setAngvel, setTranslation: vi.fn() }
    };
    const dunnageGroup = { visible: true, position: { x: 0, y: 0, z: 0 }, rotation: { y: 0 }, userData: { siteProfile: { slopeRad: THREE.MathUtils.degToRad(5), slopeLiftY: 0.65, baseTopY: 0.004, beams: [{ topY: 0.3, halfW: 0.15, halfL: 1.2 }] } } };
    const roll = stepCylindricalSlopeRolling({ bridge, coupler: { getActiveLinks: () => [] }, state: { cargoType: 'steel_pipe', groundSlopeDeg: 5, L: 8, W: 1.6, H: 1.6 }, phy: {}, dunnageGroup, dt: 1 / 60 });
    expect(roll.rolling).toBe(true);
    expect(roll.speedMps).toBeGreaterThan(0);
    expect(setLinvel).toHaveBeenCalled();
    expect(setAngvel).toHaveBeenCalled();

    const crush = evaluateDunnageContactAndCrush({ bridge, state: { L: 6, W: 2.4, H: 2.4, weight: 29, dunnageMat: 'wood' }, phy: { groundSafetyFactor: 0.8 }, dunnageGroup, impactMps: 4.5 });
    expect(crush.onDunnage).toBe(true);
    expect(crush.crushed).toBe(true);
    expect(crush.settlementMm).toBeGreaterThan(0);
  });

  it('8. Kinetic impact damage computes real Damage% (> 50% on 25t 5m drop) & hides snapped OOG straps', () => {
    const dmg = computeKineticImpactDamagePct({ massKg: 25000, impactSpeedMps: 9.8, brokenPartsCount: 2, strapsBroken: true });
    expect(dmg).toBeGreaterThanOrEqual(75);
    expect(computeKineticImpactDamagePct({ massKg: 25000, impactSpeedMps: 0.2 })).toBe(0);

    const strap = { name: 'oogLashingStrap_0', visible: true, userData: {} };
    const root = { traverse: (fn) => { fn(root); fn(strap); } };
    expect(syncOogBrokenStrapsVisual(root, true)).toBe(1);
    expect(strap.visible).toBe(false);
    expect(syncOogBrokenStrapsVisual(root, false)).toBe(1);
    expect(strap.visible).toBe(true);
  });

  it('9. Overloaded 3D crane tips realistically (> 100% chart), blocks 185t cab-slicing collision & generates slew pendulum kick', () => {
    expect(computeCraneTippingAngleDeg({ utilPct: 85, isAirborne: true })).toBe(0);
    expect(computeCraneTippingAngleDeg({ utilPct: 433, isAirborne: true })).toBeGreaterThan(15);

    const phy = { cargoPos: new THREE.Vector3(-7.5, 2.0, -8.5), damagePct: 0 };
    const craneDynamicParts = { type: 'slewing', basePos: { x: -7.5, y: 3.1, z: -8.5 } };
    const col = enforceCraneCargoCollisionGuard({ craneDynamicParts, state: { craneType: 'crawler', L: 12, W: 2.5, H: 2.6, cargoYawDeg: 0 }, phy });
    expect(col.collided).toBe(true);
    expect(phy.craneCollision).toBe(true);
    expect(phy.damagePct).toBeGreaterThan(0);

    const kick = computeSlewPendulumKick({ prevSlewDeg: 0, curSlewDeg: 15, radiusM: 12, dt: 0.25 });
    expect(Math.hypot(kick.vx, kick.vz)).toBeGreaterThan(0.5);
  });
});
