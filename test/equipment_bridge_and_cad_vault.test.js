// @purpose: Kiểm thử cầu nối lắp dụng cụ 1 chạm vào 3D & cảnh báo hạn kiểm định
import { describe, it, expect, vi } from 'vitest';
import { applyEquipmentItemTo3DScene, evaluateInspectionStatus } from '../src/saas/equipment_3d_bridge.js';

describe('Equipment 3D Bridge', () => {
  it('classifies equipment inspection expiry accurately into valid, expiring_soon, and expired', () => {
    const now = Date.parse('2026-12-01T00:00:00Z');
    expect(evaluateInspectionStatus('2026-11-15', now).status).toBe('expired');
    expect(evaluateInspectionStatus('2026-12-20', now).status).toBe('expiring_soon');
    expect(evaluateInspectionStatus('2027-06-01', now).status).toBe('valid');
    expect(evaluateInspectionStatus('', now).status).toBe('unknown');
  });

  it('mounts sling, shackle, and spreader beam items from personal warehouse directly onto 3D state', () => {
    const state = {
      slingType: 'wire', slingLength: 8, upperSlingLength: 8, wllPerLeg: 12,
      hwType: 'bow_shackle', beamType: 'spreader',
      gear: { legs: [{ type: 'wire', wllT: 12 }], shackles: [{ wllT: 12 }], beam: { spanM: 6, wllT: 30, selfWeightT: 1.0 } }
    };
    const rebuild = vi.fn();
    const api = { getState: () => state, rebuildCargoAndRig: rebuild };

    const r1 = applyEquipmentItemTo3DScene({ name: 'G100 Alloy Chain 16mm', category: 'chain', wllT: 10, lengthM: 6.5 }, api);
    expect(r1.applied).toBe(true);
    expect(state.slingType).toBe('chain');
    expect(state.slingLength).toBe(6.5);
    expect(state.wllPerLeg).toBe(10);

    const r2 = applyEquipmentItemTo3DScene({ name: 'Crosby 25t Shackle', category: 'shackle', wllT: 25 }, api);
    expect(r2.applied).toBe(true);
    expect(state.gear.shackles[0].wllT).toBe(25);

    const r3 = applyEquipmentItemTo3DScene({ name: 'H-Beam 8m Custom', category: 'lifting_beam', wllT: 40, lengthM: 8.0, selfWeightT: 2.2 }, api);
    expect(r3.applied).toBe(true);
    expect(state.beamType).toBe('lifting_beam');
    expect(state.gear.beam.spanM).toBe(8.0);
    expect(rebuild).toHaveBeenCalledTimes(3);
  });
});
