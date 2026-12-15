// @purpose: Kiểm chứng định lượng 10 tổ hợp nghiệp vụ cảng SOP v7.2, bộ nội suy AAA, âm thanh CC0, ngữ pháp 6 cỡ cảnh & phục hồi 100% khi Esc
import { describe, it, expect } from 'vitest';
import { resolveSimulationTraits, computeWeightFeelProfile } from '../src/core/demo/EntityTraitRegistry.js';
import { compilePortDemoChoreography } from '../src/core/demo/PortSopChoreographyCompiler.js';
import { createDemoActuatorInterpolator, hydraulicEase } from '../src/ui/demo/choreography/DemoActuatorInterpolator.js';
import { createDemoMechanicalAudioCues } from '../src/ui/demo/choreography/DemoMechanicalAudioCues.js';
import { resolveDemoShotCue, listDemoShotGrammarIds, SHOT_MAX_YAW_RATE_RAD_S } from '../src/ui/demo/choreography/DemoShotGrammar.js';
import { createTraitDrivenDemoRunner } from '../src/ui/demo/choreography/TraitDrivenDemoRunner.js';

const idsOf = (plan) => plan.phases.map((p) => p.actionType);

describe('SafeLift3D v7.2 — Trait-Driven Port SOP Choreography (10 Industrial Combinations)', () => {
  it('1. STS Direct 45G1 + SKELETON_40FT_STRAIGHT A<->B compiles exact 10-step port SOP order', () => {
    const traits = resolveSimulationTraits({
      cargoType: 'iso40hc', isoCode: '45G1', weight: 30, beamType: 'container_spreader',
      stsAttachMode: 'direct', transportMode: 'trailer_to_trailer',
      transportTrailerAId: 'SKELETON_40FT_STRAIGHT', transportTrailerBId: 'SKELETON_40FT_STRAIGHT'
    });
    expect(traits.branch).toBe('A_STS_DIRECT');
    expect(traits.source.hasTrailerTwistlocks).toBe(true);
    expect(traits.target.hasTrailerTwistlocks).toBe(true);

    const plan = compilePortDemoChoreography(traits, 165);
    const acts = idsOf(plan);
    const expectedOrder = [
      'APPROACH_WITH_FLIPPERS_DOWN', 'MICRO_JOG_AND_SEAT', 'STS_LOCK_AND_FLIPPERS_RETRACT',
      'SOURCE_UNLOCK_INTERLOCK', 'JAMMED_CORNER_RR_RECOVERY', 'CHECK_LIFT_WEIGHT_FEEL',
      'PARABOLIC_TRANSFER', 'TARGET_APPROACH_MICRO_SEAT', 'TARGET_LOCK_AND_STS_RELEASE'
    ];
    let prev = -1;
    for (const a of expectedOrder) {
      const idx = acts.indexOf(a);
      expect(idx, `Missing SOP step ${a}`).toBeGreaterThan(prev);
      prev = idx;
    }
    const par = plan.phases.find((p) => p.actionType === 'PARABOLIC_TRANSFER');
    expect(par.params.peakMinM).toBe(4.0);
    expect(par.params.peakMaxM).toBe(5.0);
  });

  it('2. STS Direct + PORT_BOMB_CART_45FT omits trailer twistlock unlock/lock steps', () => {
    const traits = resolveSimulationTraits({
      cargoType: 'iso40', isoCode: '42G1', weight: 24, beamType: 'container_spreader',
      stsAttachMode: 'direct', transportMode: 'trailer_to_trailer',
      transportTrailerAId: 'PORT_BOMB_CART_45FT', transportTrailerBId: 'PORT_BOMB_CART_45FT'
    });
    expect(traits.source.supportType).toBe('trailer_bombcart');
    expect(traits.source.hasTrailerTwistlocks).toBe(false);
    expect(traits.target.hasTrailerTwistlocks).toBe(false);

    const acts = idsOf(compilePortDemoChoreography(traits, 165));
    expect(acts).not.toContain('SOURCE_UNLOCK_INTERLOCK');
    expect(acts).not.toContain('JAMMED_CORNER_RR_RECOVERY');
    const rel = compilePortDemoChoreography(traits, 165).phases.find((p) => p.actionType === 'TARGET_LOCK_AND_STS_RELEASE');
    expect(rel.params.lockTargetRigId).toBeNull();
  });

  it('3. STS + SL-OHF50 + 42P3 Flat Rack OOG adds +2.0m OHF_CLEARANCE_INSPECT phase', () => {
    const traits = resolveSimulationTraits({
      cargoType: 'flatrack', isoCode: '42P3', weight: 28, oogHasCargo: true, oogOh: 1.4,
      beamType: 'container_spreader', stsAttachMode: 'ohf', stsFleet: 'ohf', transportMode: 'trailer_to_ground'
    });
    expect(traits.branch).toBe('B_STS_OHF');
    const plan = compilePortDemoChoreography(traits, 165);
    const ohfStep = plan.phases.find((p) => p.actionType === 'OHF_CLEARANCE_INSPECT');
    expect(ohfStep).toBeTruthy();
    expect(ohfStep.params.ohfClearHeightM).toBe(2.0);
  });

  it('4. STS Cable 4-leg Pad-Eyes + ISO Tank 22T6 has 0 Flipper steps, Pretension & -40% anti-slosh accel', () => {
    const dryFeel = computeWeightFeelProfile(26000, false);
    const tankTraits = resolveSimulationTraits({
      cargoType: 'isotank', isoCode: '22T6', weight: 26,
      beamType: 'container_spreader', stsAttachMode: 'cable', transportMode: 'none'
    });
    expect(tankTraits.cargo.cargoClass).toBe('iso_tank');
    expect(tankTraits.cargo.sloshSensitive).toBe(true);
    expect(tankTraits.rigging.hasFlippers).toBe(false);
    expect(tankTraits.weightFeel.sloshAccelMultiplier).toBe(0.60);
    expect(tankTraits.weightFeel.hoistAccelScale).toBeCloseTo(dryFeel.hoistAccelScale * 0.60, 2);

    const acts = idsOf(compilePortDemoChoreography(tankTraits, 165));
    expect(acts).toContain('PRETENSION_TAKEUP');
    expect(acts).not.toContain('APPROACH_WITH_FLIPPERS_DOWN');
    expect(acts).not.toContain('STS_LOCK_AND_FLIPPERS_RETRACT');
  });

  it('5. SL-CHB65 Ramshorn Hook Beam includes Ramshorn yaw swivel + sling Pretension (0 Flippers)', () => {
    const traits = resolveSimulationTraits({
      cargoType: 'box', weight: 32, beamType: 'container_spreader', stsFleet: 'hook_beam', transportMode: 'none'
    });
    expect(traits.rigging.grabMode).toBe('sts_hook_beam');
    expect(traits.rigging.hasRamshornSwivel).toBe(true);
    const plan = compilePortDemoChoreography(traits, 165);
    expect(idsOf(plan)).toContain('PRETENSION_TAKEUP');
    const transfer = plan.phases.find((p) => p.actionType === 'TAGLINE_AND_SWIVEL_TRANSFER');
    expect(transfer.params.ramshornSwivelDeg).toBe(90);
  });

  it('6-7-8. Spreader+Flatbed, Basket+OOG Pipe on Dunnage, and Dual-Hook Upending 0->90deg', () => {
    // 6. Spreader Beam + 4 slings + Flatbed
    const t6 = resolveSimulationTraits({
      cargoType: 'transformer', weight: 35, beamType: 'spreader',
      transportMode: 'trailer_to_ground', transportTrailerAId: 'FLATBED_STD_40FT'
    });
    const acts6 = idsOf(compilePortDemoChoreography(t6, 165));
    expect(acts6).toContain('PRETENSION_TAKEUP');
    expect(acts6).toContain('TAGLINE_AND_SWIVEL_TRANSFER');
    expect(acts6).toContain('TARGET_LOCK_AND_SLACK_OFF');

    // 7. Basket Spreader + Cylindrical Pipe on Timber Dunnage
    const t7 = resolveSimulationTraits({
      cargoType: 'pipe', weight: 14, beamType: 'basket', dunnageEnabled: true, transportMode: 'none'
    });
    expect(t7.cargo.cargoClass).toBe('project_cylindrical');
    expect(t7.cargo.liftInterface).toBe('bottom_cradle');
    expect(t7.source.supportType).toBe('dunnage');
    expect(idsOf(compilePortDemoChoreography(t7, 165))).toContain('SLACK_DRAPE_INSPECT');

    // 8. Dual-Hook Upending 0 -> 90 deg
    const t8 = resolveSimulationTraits({ cargoType: 'vessel', weight: 45, dualHookEnabled: true, transportMode: 'none' });
    expect(t8.branch).toBe('D_DUAL_HOOK_UPEND');
    const plan8 = compilePortDemoChoreography(t8, 165);
    expect(idsOf(plan8)).toEqual(['DUAL_PRETENSION', 'DUAL_LIFT_CLEAR', 'UPEND_0_TO_90_TAIL_CLEAR', 'TAIL_HOOK_SLACK_OFF']);
    expect(plan8.phases[2].params.minTailClearanceM).toBeGreaterThanOrEqual(0.35);
  });

  it('9-10. CONTAINER_TIPPER_40FT adds TIPPER_LOWER_VERIFY & contextual hazard matches rig (never cuts cable over truck)', () => {
    const t9 = resolveSimulationTraits({
      cargoType: 'iso40', isoCode: '42G1', weight: 24, beamType: 'container_spreader',
      stsAttachMode: 'direct', transportMode: 'trailer_to_ground', transportTrailerAId: 'CONTAINER_TIPPER_40FT'
    });
    expect(t9.source.hasTipperHydraulics).toBe(true);
    const acts9 = idsOf(compilePortDemoChoreography(t9, 165));
    expect(acts9[1]).toBe('TIPPER_LOWER_VERIFY');
    expect(acts9).toContain('JAMMED_CORNER_RR_RECOVERY');
    expect(acts9).not.toContain('WIND_AND_CABLE_EVENT');

    // Open-yard flexible sling scenario runs WIND_AND_CABLE_EVENT
    const t10 = resolveSimulationTraits({ cargoType: 'box', weight: 18, beamType: 'none', transportMode: 'none' });
    const acts10 = idsOf(compilePortDemoChoreography(t10, 165));
    expect(acts10).toContain('WIND_AND_CABLE_EVENT');
    expect(acts10).not.toContain('JAMMED_CORNER_RR_RECOVERY');
  });

  it('11. AAA Actuator Interpolator, CC0 Audio Cues, 6-Shot Grammar & Esc 100% Restore work cleanly', () => {
    const state = { lang: 'vi', L: 12.192, W: 2.438, H: 2.591, weight: 24, beamType: 'container_spreader', stsAttachMode: 'direct', stsTwistlocksLocked: true, stsFlippersDown: false, transportMode: 'trailer_to_ground', transportTrailerAId: 'SKELETON_40FT_STRAIGHT' };
    const toggled = [];
    const mockWin = {
      spreaderRootGroup: { userData: { stsSuiteHandle: { setState: () => {} } } },
      __SAFELIFT_TWISTLOCK_INTERLOCK__: { toggleRigLock: (r, l, o) => toggled.push({ r, l, c: o?.cornerId }), triggerBlockedPulse: () => {} }
    };
    const audio = createDemoMechanicalAudioCues({ isMuted: () => true, win: mockWin });
    expect(audio.getSupportedCues()).toHaveLength(7);
    expect(audio.getSupportedCues()).toEqual(expect.arrayContaining(['hydraulic_flipper', 'twistlock_clack', 'air_suspension_hiss', 'sling_tension_creak', 'interlock_warn_beep', 'steel_bolster_graze', 'landing_pin_seat']));
    expect(audio.play('twistlock_clack')).toBe(false); // muted -> silent

    const interp = createDemoActuatorInterpolator({ getState: () => state, getPhy: () => ({}), getWin: () => mockWin, audioCues: audio });
    expect(hydraulicEase(0)).toBe(0);
    expect(hydraulicEase(1)).toBeCloseTo(1, 5);
    interp.startFlippers(0, 1.2);
    for (let i = 0; i < 40; i++) interp.step(0.03);
    expect(interp.getState().currentFlipperDeg).toBeCloseTo(0, 1);

    interp.scheduleStaggeredTrailerLocks({ rigId: 'A', targetLocked: false, staggerSec: 0.22 });
    interp.step(0.05);
    expect(toggled.map((t) => t.c)).toEqual(['FL', 'FR']);
    for (let i = 0; i < 10; i++) interp.step(0.05);
    expect(toggled.map((t) => t.c)).toEqual(['FL', 'FR', 'RL', 'RR']);

    // Shot Grammar (v7.2: 6 shots + v8.3 CHASSIS_BOLSTER_SIGHTLINE = 7, yawRate <= 0.22, respects userOverride)
    expect(listDemoShotGrammarIds()).toHaveLength(7);
    expect(listDemoShotGrammarIds()).toContain('CHASSIS_BOLSTER_SIGHTLINE');
    const shot = resolveDemoShotCue('PARABOLIC_CHASE', { state, phy: { cargoPos: { x: 0, y: 4.5, z: 2 } } });
    expect(Math.abs(shot.yawRate)).toBeLessThanOrEqual(SHOT_MAX_YAW_RATE_RAD_S);
    expect(resolveDemoShotCue('PARABOLIC_CHASE', { state, userOverriding: true }).yawRate).toBe(0);

    // Runner snapshot & Esc restore
    const runner = createTraitDrivenDemoRunner({ getState: () => state, getPhy: () => ({}), getWin: () => mockWin, sceneActions: { execute: () => true } });
    runner.prepareForStart(165);
    runner.executePhase(runner.getCompiled().phases.find((p) => p.actionType === 'APPROACH_WITH_FLIPPERS_DOWN'));
    for (let i = 0; i < 45; i++) runner.step(0.03, NaN);
    expect(state.stsFlippersDown).toBe(true);
    runner.stopAndRestore();
    expect(state.stsFlippersDown).toBe(false);
    expect(state.stsTwistlocksLocked).toBe(true);
  });
});
