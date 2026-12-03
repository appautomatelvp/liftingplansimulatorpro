// @purpose: Bộ Golden Tests khóa chặt 8 hạng mục Hợp nhất 1 Bộ máy Vật lý & Chuẩn hóa 3D (xóa mâu thuẫn ON/OFF, khóa DANGER khi đứt cáp, Basket không xuyên góc, nền dốc 5° nổi trên sàn, OOG Coulomb lashing, 0 decal bay lơ lửng, thước STS & góc bất lợi H-Beam)
import { describe, it, expect, vi } from 'vitest';
import * as THREE from 'three';
import {
  computeRotatedBoxClearance,
  computeTiltDegFromQuat,
  computeLiveHookLoadT,
  evaluateSafetyRiskScore
} from '../src/rigging/RuptureTelemetryCalculator.js';
import {
  extractDunnageCollidersForRapier,
  applyWindForceToRapierCargo
} from '../src/rigging/UnifiedEnvironmentSync.js';
import { evaluateOogLashingCoulombBreak } from '../src/rigging/UnifiedOogAndBeamSync.js';
import { memberSpec } from '../src/sim/cargo/meshes/BeamCatalogAndMass.js';
import { rebuildDunnageVisual3D, evaluateDunnageSupportSurface } from '../src/graphics/JobsiteSiteVisuals.js';
import { stampCraneBrandDecals, stampSpreaderBrandDecals } from '../src/graphics/BrandDecalHelper.js';
import { computeElevationMarkers } from '../src/graphics/ElevationRulerTool.js';
import { publishXpbdLoads } from '../src/sim/physics/cables/XpbdLoadPublisher.js';

describe('Unified Single Physics Engine & 3D Realism Audit Guards', () => {
  it('1. Rotated-corner clearance hits 0.00 m when tilted 40ft container corner touches floor, hook load drops, and broken cable ALWAYS forces DANGER (100)', () => {
    const qTilt = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, THREE.MathUtils.degToRad(15)));
    // Half-diagonal drop of 12.2m container at 15 deg is ~6.1*sin(15)+1.2*cos(15) = 2.74 m
    const clr = computeRotatedBoxClearance({
      pos: { x: 0, y: 2.70, z: 0 }, quat: qTilt, L: 12.2, W: 2.4, H: 2.4, floorY: 0
    });
    expect(clr).toBe(0);
    expect(computeTiltDegFromQuat(qTilt)).toBeCloseTo(15, 0);

    const hookLoad = computeLiveHookLoadT({
      phy: {
        groundClearance: 0,
        _unifiedCargoOnFloor: true,
        cables: [
          { role: 'leg', broken: true, slack: true, tensionT: 0, angleDeg: 60 },
          { role: 'leg', broken: true, slack: true, tensionT: 0, angleDeg: 60 },
          { role: 'leg', broken: false, slack: false, tensionT: 7.0, angleDeg: 60 },
          { role: 'leg', broken: false, slack: false, tensionT: 7.0, angleDeg: 60 }
        ]
      },
      state: { gear: { legs: [{ broken: true }, { broken: true }, {}, {}] } },
      mb: { belowHookRiggingT: 1.48, grossHookLoadT: 25.48 },
      anyBroken: true
    });
    expect(hookLoad).toBeGreaterThan(1.5);
    expect(hookLoad).toBeLessThan(20.0);

    // Hard safety invariant: ANY broken cable MUST return risk = 100 (DANGER), never SAFE
    expect(evaluateSafetyRiskScore({ anyBroken: true, maxT: 1.0, wllPerLeg: 20 })).toBe(100);
  });

  it('2. Elevated 5.0-deg sloped ramp + dunnage fits full 40ft container above y = 0 and syncs into Rapier3D + wind force', () => {
    const dunnageGroup = new THREE.Group();
    const state = { L: 12.192, W: 2.438, H: 2.591, groundSlopeDeg: 5.0, dunnageQty: '2', dunnageSection: '200x200', dunnageLengthM: 3.0, groundId: 'flat', cargoYawDeg: 0 };
    rebuildDunnageVisual3D({ THREE, dunnageGroup, state, MATS: {} });

    const profile = dunnageGroup.userData.siteProfile;
    expect(profile.padHalfL * 2).toBeGreaterThanOrEqual(15.0); // fully covers 12.192 m container!
    expect(profile.slopeLiftY).toBeGreaterThan(0.5);

    // Every point across the 40ft container span stays strictly >= 0 (zero underground floor penetration)
    const leftEnd = evaluateDunnageSupportSurface(-6.0, 0, dunnageGroup, 0);
    const center = evaluateDunnageSupportSurface(0, 0, dunnageGroup, 0);
    const rightEnd = evaluateDunnageSupportSurface(6.0, 0, dunnageGroup, 0);
    expect(leftEnd.y).toBeGreaterThan(center.y);
    expect(center.y).toBeGreaterThan(rightEnd.y);
    expect(rightEnd.y).toBeGreaterThanOrEqual(0);

    // Rapier3D collider extraction produces sloped pad + timber sleepers >= 0
    const rapierDunnage = extractDunnageCollidersForRapier(dunnageGroup, state);
    expect(rapierDunnage.length).toBeGreaterThanOrEqual(3);
    rapierDunnage.forEach((d) => expect(d.pos.y).toBeGreaterThanOrEqual(0));

    // Wind force applies non-zero lateral impulse into Rapier3D cargo body
    const applyImpulse = vi.fn();
    const fakeBridge = {
      ready: true,
      bodyIds: new Set(['cargo']),
      getTransform: () => ({ position: { x: 0, y: 4, z: 0 } }),
      backend: { applyImpulseAtPoint: applyImpulse }
    };
    expect(applyWindForceToRapierCargo({
      bridge: fakeBridge,
      phy: { liveWindMs: 15.0, windForceN: 25000 },
      state: { L: 12.2, H: 2.6, wind: { speedMs: 15, dirDeg: 0 } },
      frameDt: 1 / 60
    })).toBe(true);
    expect(applyImpulse).toHaveBeenCalledTimes(1);
  });

  it('3. Basket Spreader bars widen cleanly beyond cargo width W so lower slings never clip cargo corners', () => {
    const state = { beamType: 'basket', L: 6.0, W: 2.438, oogHasCargo: true, oogCargoW: 2.5, gear: { members: {} } };
    const spec = memberSpec('barPos', { THREE, state, spanBase: () => ({ spanX: 5.2, spanZ: 2.1 }) });
    expect(spec.length).toBeGreaterThanOrEqual(2.85); // >= W + 0.42 m clearance!
  });

  it('4. Flat Rack OOG lashing stays intact at gentle 5 deg tilt and breaks under IMO Coulomb shear / impact shock', () => {
    const breakJoint = vi.fn();
    const wakeUp = vi.fn();
    const jointMeta = new Map([['joint_oog_lashing', { broken: false, breakForceN: 15000 * 9.81 * 0.22 }]]);
    const bridge = {
      ready: true,
      bodyIds: new Set(['cargo', 'oog_payload']),
      bodyMeta: new Map([['oog_payload', { massKg: 15000 }]]),
      jointMeta,
      breakJoint: (id) => { jointMeta.get(id).broken = true; breakJoint(id); },
      backend: { wakeUp }
    };
    const phy = { oogState: { strapsBroken: false, status: 'secured' } };

    expect(evaluateOogLashingCoulombBreak({ bridge, phy, state: {}, cargoTiltDeg: 5, floorImpactMps: 0 })).toBe(false);
    expect(breakJoint).not.toHaveBeenCalled();

    expect(evaluateOogLashingCoulombBreak({ bridge, phy, state: {}, cargoTiltDeg: 28, floorImpactMps: 1.8 })).toBe(true);
    expect(breakJoint).toHaveBeenCalledWith('joint_oog_lashing');
    expect(wakeUp).toHaveBeenCalledWith('oog_payload');
    expect(phy.oogState.strapsBroken).toBe(true);
  });

  it('5. BrandDecalHelper spawns ZERO floating decals for hook_only / basket / frame and mounts gantry decals flush on bridgeGroup', () => {
    const craneGroup = new THREE.Group();
    expect(stampCraneBrandDecals(THREE, craneGroup, {}, 'hook_only')).toEqual([]);

    const bridgeGroup = new THREE.Group();
    const gantryDecals = stampCraneBrandDecals(THREE, craneGroup, { bridgeGroup }, 'gantry');
    expect(gantryDecals.length).toBe(2);
    expect(gantryDecals[0].parent).toBe(bridgeGroup);
    expect(gantryDecals[0].position.y).toBe(0); // flush on girder, never floating at y = 21.8!
    expect(gantryDecals[0].userData.noCADEdge).toBe(true);

    const spGroup = new THREE.Group();
    expect(stampSpreaderBrandDecals(THREE, spGroup, 'basket', 6)).toEqual([]);
    const barDecals = stampSpreaderBrandDecals(THREE, spGroup, 'spreader', 12);
    expect(barDecals.length).toBe(2);
    expect(barDecals[0].scale.y).toBeLessThanOrEqual(0.18);
  });

  it('6. Elevation Ruler keeps STS Hook above Spreader, and H-Beam worst-case angle includes angled upper slings', () => {
    const marks = computeElevationMarkers({
      THREE,
      state: { beamType: 'container_spreader', L: 12.2, W: 2.4, H: 2.6 },
      phy: { hookPos: { y: 5.23 }, beams: [{ x: { y: 6.54 } }], cargoPos: { x: 0, y: 4.5, z: 0 } }
    });
    expect(marks.hookY).toBeGreaterThan(marks.spreaderY);

    const phy = {
      legTensions: [6, 6, 6, 6, 0, 0, 0, 0],
      legSlacks: [false, false, false, false, true, true, true, true],
      legAngleDeg: [89, 89, 89, 89, 0, 0, 0, 0],
      legFactor: [1, 1, 1, 1, 1, 1, 1, 1],
      legForceN: [0, 0, 0, 0, 0, 0, 0, 0],
      upperTensions: [0, 0, 0, 0, 0, 0, 0, 0],
      upperAngleDeg: [0, 0, 0, 0, 0, 0, 0, 0],
      breakHold: [0, 0, 0, 0], upperBreakHold: [0, 0, 0, 0],
      groundClearance: 3.0,
      cables: [
        { role: 'leg', index: 0, tensionT: 6, n: new THREE.Vector3(0, 1, 0) },
        { role: 'upper', index: 0, tensionT: 14, n: new THREE.Vector3(0.57, 0.82, 0) } // ~55 deg horizontal
      ]
    };
    const state = {
      beamType: 'lifting_beam', weight: 24, lugs: [{ x: 1, y: 1, z: 1 }],
      gear: { legs: [{ swlT: 15, sf: 5 }], uppers: [{ swlT: 25, sf: 5 }] }
    };
    publishXpbdLoads({ THREE, phy, state, cableIsBroken: () => false });
    // Worst-case angle must reflect ~55 deg upper sling (maxAngleVert ~35 deg), NOT 89 deg vertical lower leg!
    expect(phy.maxAngleVert).toBeGreaterThan(25);
  });
});
