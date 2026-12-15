// @purpose: Kiểm thử đơn vị cho v7.4 PhysicsDrivenDemoAdapter (Hook-Driven 6 dầm, tự khóa cặp Moóc×Hàng, chọn nhánh tải cao nhất & phục hồi 100%)
import { describe, it, expect } from 'vitest';
import {
  isDirectRigidStsMode, pickSafeTrailerForCargo,
  applyHookDrivenMotionStep, pickMaxLoadLiveLeg, createPhysicsDrivenDemoAdapter
} from '../src/ui/demo/choreography/PhysicsDrivenDemoAdapter.js';

describe('SafeLift3D v7.4 — PhysicsDrivenDemoAdapter', () => {
  it('routes all 6 soft-sling/chain beams to Hook-Driven mode and ONLY direct STS/OHF to rigid SOP', () => {
    expect(isDirectRigidStsMode({ beamType: 'spreader' })).toBe(false);
    expect(isDirectRigidStsMode({ beamType: 'lifting_beam' })).toBe(false);
    expect(isDirectRigidStsMode({ beamType: 'frame' })).toBe(false);
    expect(isDirectRigidStsMode({ beamType: 'none' })).toBe(false);
    expect(isDirectRigidStsMode({ beamType: 'basket' })).toBe(false);
    expect(isDirectRigidStsMode({ beamType: 'container_spreader', stsAttachMode: 'cable' })).toBe(false);
    expect(isDirectRigidStsMode({ beamType: 'container_spreader', stsAttachMode: 'direct' })).toBe(true);
    expect(isDirectRigidStsMode({ beamType: 'container_spreader', stsAttachMode: 'ohf' })).toBe(true);
  });

  it('never teleports cargoPos or cargoQuat in Hook-Driven mode (only commands hookTarget)', () => {
    const phy = {
      hookTarget: { x: 0, y: 8, z: 0 },
      hookPos: { x: 0, y: 8, z: 0 },
      cargoPos: { x: 0, y: 1.3, z: 0 },
      cargoQuat: { x: 0, y: 0, z: 0, w: 1, set(x, y, z, w) { this.x = x; this.y = y; this.z = z; this.w = w; } },
      cables: [{ role: 'leg', index: 0, broken: false }]
    };
    const res = applyHookDrivenMotionStep({
      state: { beamType: 'basket' }, phy,
      sample: { x: 1.5, y: 4.2, z: 3.1, offsetYawDeg: 2.0, swayRollDeg: 5.0 },
      hookAboveBottom: 4.5, cargoH: 2.591, pointBY: 0
    });
    expect(res.mode).toBe('hook_driven_physics');
    expect(phy.hookTarget).toEqual({ x: 1.5, y: 8.7, z: 3.1 });
    expect(phy.cargoPos).toEqual({ x: 0, y: 1.3, z: 0 });
    expect(phy.cargoQuat.x).toBe(0);
  });

  it('auto-sanitizes incompatible project trailer for ISO container before Demo and restores 100% on stop', () => {
    const st = {
      transportMode: 'trailer_to_ground', transportTrailerAId: 'LOWBED_5AXLE_RAMPS',
      isoCode: '42G1', cargoType: 'container', L: 12.192, beamType: 'spreader'
    };
    let syncCalls = 0;
    const win = {
      __LIFTING_RUNTIME__: { transportPanel: { syncAll: () => { syncCalls++; } } },
      SafeLiftDestructionFx: { reset: () => {} }
    };
    const adapter = createPhysicsDrivenDemoAdapter({ getState: () => st, getPhy: () => ({ cables: [] }), getWin: () => win });
    const pre = adapter.sanitizeDemoContextBeforeStart();
    expect(pre.sanitized).toBe(true);
    expect(st.transportTrailerAId).toBe('SKELETON_40FT_STRAIGHT');
    expect(syncCalls).toBe(1);
    adapter.restoreDemoContextAfterStop();
    expect(st.transportTrailerAId).toBe('LOWBED_5AXLE_RAMPS');
    expect(syncCalls).toBe(2);
  });

  it('picks safe trailers across 20ft/40ft/45ft/tank/project and selects max-load live leg', () => {
    expect(pickSafeTrailerForCargo({ isoCode: '22G1', L: 6.058 })).toBe('SKELETON_20FT_2AXLE');
    expect(pickSafeTrailerForCargo({ isoCode: '22T6', L: 6.058 })).toBe('ISO_TANK_20FT_DROPFRAME');
    expect(pickSafeTrailerForCargo({ isoCode: '45G1', L: 13.716 })).toBe('EXTENDABLE_COMBI_EU');
    expect(pickSafeTrailerForCargo({ cargoType: 'crate', L: 4.0 })).toBe('LOWBED_5AXLE_RAMPS');
    const maxLeg = pickMaxLoadLiveLeg({
      phy: { cables: [{ role: 'leg', index: 0, tensionT: 4.1 }, { role: 'leg', index: 2, tensionT: 8.7 }, { role: 'leg', index: 3, tensionT: 12, broken: true }] }
    });
    expect(maxLeg.index).toBe(2);
    expect(maxLeg.tensionT).toBe(8.7);
  });
});
