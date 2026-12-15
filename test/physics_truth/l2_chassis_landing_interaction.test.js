// @purpose: Kiểm chứng định lượng L2 cho SafeLift3D v8.3 (Hạ bãi đất 4 pha vs Rơ-moóc xương 7 pha, trễ 2-DOF Headblock↔Container >0.05s, Over-Travel Slack-Off >=35mm, Landing Pin, nhún 2 giai đoạn & rebound +6..20mm bánh Y=0)
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { describe, it, expect } from 'vitest';
import {
  GROUND_LANDING_PHASES,
  TRAILER_LANDING_PHASES,
  sampleChassisLandingProfile,
  computeSeededLandingMisalignment
} from '../../src/core/demo/ChassisLandingProfile.js';
import {
  createTrailerSuspensionState,
  setTrailerCombinedLoad,
  stepTrailerSuspension
} from '../../src/core/TrailerSuspensionPhysics.js';
import { buildTrailerSuspensionVisualRig } from '../../src/graphics/TrailerSuspensionVisualRig.js';
import {
  createStsLandingPinState,
  stepStsLandingPinAndSlack
} from '../../src/rigging/StsLandingPinAndSlackController.js';
import { resolveDemoShotCue, SHOT_MAX_YAW_RATE_RAD_S } from '../../src/ui/demo/choreography/DemoShotGrammar.js';
import { createDemoMechanicalAudioCues } from '../../src/ui/demo/choreography/DemoMechanicalAudioCues.js';
import { resolveLandingTargetType } from '../../src/ui/demo/choreography/ChassisLandingDemoBridge.js';

describe('L2 — Realistic Chassis Landing & Spreader Interaction (SafeLift3D v8.3)', () => {
  it('L2.1: Distinguishes Ground (4 fast/clean phases) vs Skeleton Trailer (7 alignment/interaction phases)', () => {
    expect(GROUND_LANDING_PHASES).toHaveLength(4);
    expect(TRAILER_LANDING_PHASES).toHaveLength(7);

    const groundVisited = new Set();
    const trailerVisited = new Set();
    for (let i = 0; i <= 100; i++) {
      const u = i / 100;
      const g = sampleChassisLandingProfile(u, { targetType: 'ground', cargoMassKg: 24000 });
      const t = sampleChassisLandingProfile(u, { targetType: 'trailer', cargoMassKg: 24000, seed: 202 });
      groundVisited.add(g.phase);
      trailerVisited.add(t.phase);
      expect(g.cargoOffsetX).toBe(0);
      expect(g.cargoOffsetZ).toBe(0);
      expect(g.grazeForceT).toBe(0);
    }
    expect([...groundVisited]).toEqual([...GROUND_LANDING_PHASES]);
    expect([...trailerVisited]).toEqual([...TRAILER_LANDING_PHASES]);
    expect(resolveLandingTargetType({ transportMode: 'trailer_to_trailer' }, 'B')).toBe('trailer');
    expect(resolveLandingTargetType({ transportMode: 'ground_to_trailer' }, 'A')).toBe('trailer');
    expect(resolveLandingTargetType({ transportMode: 'trailer_to_ground' }, null)).toBe('ground');
  });

  it('L2.2: LOW_HOVER_MICRO_JOG keeps clearance in [0.03..0.09] m and exhibits 2-DOF Headblock<->Container phase lag > 0.05 s', () => {
    const mis = computeSeededLandingMisalignment(303);
    expect(Math.abs(mis.misalignX)).toBeGreaterThanOrEqual(0.05);
    expect(Math.abs(mis.misalignZ)).toBeGreaterThanOrEqual(0.07);

    let maxLagSec = 0;
    let maxHorizLeadM = 0;
    for (let i = 25; i <= 55; i++) {
      const s = sampleChassisLandingProfile(i / 100, { targetType: 'trailer', cargoMassKg: 28000, seed: 303 });
      expect(s.phase).toBe('LOW_HOVER_MICRO_JOG');
      expect(s.cargoClearanceM).toBeGreaterThanOrEqual(0.03);
      expect(s.cargoClearanceM).toBeLessThanOrEqual(0.09);
      maxLagSec = Math.max(maxLagSec, s.headblockLagSec);
      const lead = Math.hypot(s.headblockOffsetX - s.cargoOffsetX, s.headblockOffsetZ - s.cargoOffsetZ);
      maxHorizLeadM = Math.max(maxHorizLeadM, lead);
    }
    expect(maxLagSec).toBeGreaterThan(0.05);
    expect(maxLagSec).toBeLessThanOrEqual(0.15);
    expect(maxHorizLeadM).toBeGreaterThan(0.002);

    const dropEnd = sampleChassisLandingProfile(0.67, { targetType: 'trailer', cargoMassKg: 28000, seed: 303 });
    expect(dropEnd.cargoClearanceM).toBe(0);
    expect(dropEnd.cargoSeatedOnTrailer).toBe(true);
  });

  it('L2.3: OVER_TRAVEL_SLACK_OFF produces cable slack >= 0.035 m, headblock tilt & Landing Pins pressed (manual + demo)', () => {
    const slackSample = sampleChassisLandingProfile(0.77, { targetType: 'trailer', cargoMassKg: 24000, stsSizeFt: 40 });
    expect(slackSample.phase).toBe('OVER_TRAVEL_SLACK_OFF');
    expect(slackSample.hoistCableSlackM).toBeGreaterThanOrEqual(0.035);
    expect(slackSample.headblockOverTravelM).toBeGreaterThanOrEqual(0.035);
    expect(slackSample.headblockTiltDeg).toBeGreaterThanOrEqual(0.9);
    expect(slackSample.headblockTiltDeg).toBeLessThanOrEqual(1.6);
    expect(slackSample.hoistTensionRatio).toBeLessThan(0.25);
    expect(slackSample.landingPinsPressed).toBe(true);
    expect(slackSample.spreaderSeatedMassKg).toBeGreaterThanOrEqual(9500);

    // Manual /app/ hoist/lower controller with over-travel + 25mm mechanical backlash takeup
    const ctrl = createStsLandingPinState();
    stepStsLandingPinAndSlack(ctrl, { gapM: 0.002, hookY: 5.955, nominalSeatedHookY: 6.000, spreaderMassKg: 11200, stsLocked: false }, 1 / 60);
    expect(ctrl.slackM).toBeCloseTo(0.045, 3);
    expect(ctrl.landingPinsPressed).toBe(true);
    expect(ctrl.canToggleTwistlock).toBe(true);
    expect(ctrl.ledState).toBe('AMBER');
    expect(ctrl.spreaderSeatedMassKg).toBe(11200);

    // Lift up slowly: consumes slack then +0.025m backlash before full load lift-off
    for (let i = 0; i < 18; i++) {
      stepStsLandingPinAndSlack(ctrl, { gapM: 0.002, hookY: 6.01, nominalSeatedHookY: 6.000, spreaderMassKg: 11200, stsLocked: false, hoistCmdVy: 0.35 }, 1 / 60);
    }
    expect(ctrl.backlashTakenM).toBeGreaterThanOrEqual(0.020);
    stepStsLandingPinAndSlack(ctrl, { gapM: 0.15, hookY: 6.20, nominalSeatedHookY: 6.000, spreaderMassKg: 11200, stsLocked: false, hoistCmdVy: 0.35 }, 1 / 60);
    expect(ctrl.landingPinsPressed).toBe(false);
    expect(ctrl.spreaderSeatedMassKg).toBe(0);
  });

  it('L2.4: Two-stage Trailer Suspension compresses on cargo + spreader and rebounds +0.006..0.020 m on separation with wheels locked at Y = 0', () => {
    const trailerMock = new THREE.Group();
    const wheelMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.3, 8), new THREE.MeshStandardMaterial({ name: 'tire_rubber' }));
    wheelMesh.name = 'Rear_Wheel_L1'; wheelMesh.position.set(-1.1, 0.5, -2.0);
    const frameMesh = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.25, 12.0), new THREE.MeshStandardMaterial({ name: 'chassis_steel' }));
    frameMesh.name = 'Main_Chassis_Deck'; frameMesh.position.set(0, 1.35, 0);
    trailerMock.add(wheelMesh, frameMesh);

    const rig = buildTrailerSuspensionVisualRig(THREE, trailerMock, { initialLoadT: 0 });

    // Stage 1: Container 24t drops onto trailer -> -5..8.5 cm dynamic dip
    rig.setCombinedLoad({ cargoMassKg: 24000, spreaderSeatedMassKg: 0, impactVyMps: -0.28 });
    let stage1MinY = 0;
    for (let i = 0; i < 180; i++) {
      rig.step(1 / 60);
      stage1MinY = Math.min(stage1MinY, rig.state.offsetY);
      expect(rig.wheelsAxlesGroup.position.y).toBe(0);
    }
    const stage1SettledY = rig.state.offsetY;
    expect(stage1MinY).toBeLessThanOrEqual(-0.055);
    expect(stage1MinY).toBeGreaterThanOrEqual(-0.090);

    // Stage 2: Spreader 11.2t rests on container during OVER_TRAVEL_SLACK_OFF -> extra -1.0..1.8 cm dip
    rig.setCombinedLoad({ cargoMassKg: 24000, spreaderSeatedMassKg: 11200, impactVyMps: -0.05 });
    for (let i = 0; i < 180; i++) {
      rig.step(1 / 60);
      expect(rig.wheelsAxlesGroup.position.y).toBe(0);
    }
    const stage2SettledY = rig.state.offsetY;
    const extraSpreaderDipM = stage2SettledY - stage1SettledY;
    expect(extraSpreaderDipM).toBeLessThanOrEqual(-0.010);
    expect(extraSpreaderDipM).toBeGreaterThanOrEqual(-0.019);

    // Stage 3: Spreader separates (11.2t -> 0t) while 24t cargo stays -> positive rebound +0.006..0.020 m
    rig.setCombinedLoad({ cargoMassKg: 24000, spreaderSeatedMassKg: 0, impactVyMps: 0.04 });
    let maxAfterSepY = stage2SettledY;
    for (let i = 0; i < 180; i++) {
      rig.step(1 / 60);
      maxAfterSepY = Math.max(maxAfterSepY, rig.state.offsetY);
      expect(rig.wheelsAxlesGroup.position.y).toBe(0);
    }
    const positiveReboundM = maxAfterSepY - stage2SettledY;
    expect(positiveReboundM).toBeGreaterThanOrEqual(0.006);
    expect(positiveReboundM).toBeLessThanOrEqual(0.020);
    expect(rig.state.lastEvent).toBe('spreader_separation_rebound');

    // Pure state sanity check
    const pure = createTrailerSuspensionState({ initialLoadT: 0 });
    setTrailerCombinedLoad(pure, { cargoMassKg: 24000, spreaderSeatedMassKg: 12200 });
    for (let i = 0; i < 120; i++) stepTrailerSuspension(pure, 1 / 60);
    expect(pure.offsetY).toBeLessThan(-0.05);
  });

  it('L2.5: CHASSIS_BOLSTER_SIGHTLINE camera, CC0 audio cues & src/core Physics Quarantine pass', () => {
    const shot = resolveDemoShotCue('CHASSIS_BOLSTER_SIGHTLINE', {
      state: { L: 12.192, W: 2.438, H: 2.591, transportSupportY: 1.45 },
      phy: { cargoPos: { x: 0, y: 2.75, z: 6.2 } },
      layout: { rigs: [{ rigId: 'B', transform: { rigPos: [0, 0, 6.2], deckY: 1.45 } }] },
      phaseParams: { toSlot: 'B' }
    });
    expect(shot.shotId).toBe('CHASSIS_BOLSTER_SIGHTLINE');
    expect(Math.abs(shot.yawRate)).toBeLessThanOrEqual(SHOT_MAX_YAW_RATE_RAD_S);
    expect(resolveDemoShotCue('CHASSIS_BOLSTER_SIGHTLINE', { userOverriding: true }).yawRate).toBe(0);

    const audio = createDemoMechanicalAudioCues({ isMuted: () => true });
    expect(audio.getSupportedCues()).toContain('steel_bolster_graze');
    expect(audio.getSupportedCues()).toContain('landing_pin_seat');
    expect(audio.play('steel_bolster_graze')).toBe(false);
    expect(audio.play('landing_pin_seat')).toBe(false);

    const profileSrc = fs.readFileSync(path.join(process.cwd(), 'src/core/demo/ChassisLandingProfile.js'), 'utf8');
    expect(profileSrc).not.toMatch(/from\s+['"]three['"]|window\.|document\./);
  });
});
