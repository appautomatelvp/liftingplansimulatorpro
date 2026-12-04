// @purpose: Golden Test kiểm chứng Kiểu buộc Hitch (Direct/Choker/Basket), Pa-lăng xích chỉnh CoG, 6 Bài mẫu Chuyên gia và Kế hoạch Kiểm định Kho B2B
import { describe, it, expect } from 'vitest';
import {
  evaluateHitchMode,
  computeChainHoistCoGTrim,
  EXPERT_RIGGING_PLAYBOOKS
} from '../src/core/HitchAndPlaybookEngine.js';
import {
  analyzeGearFleetInspection,
  generateInspectionPlanCsv,
  generateInspectionPlanReportHtml
} from '../src/core/EnterpriseInspectionPlanner.js';
import { applyEquipmentItemTo3DScene } from '../src/saas/equipment_3d_bridge.js';

describe('Hitch Modes, Chain Hoist CoG Trim & Expert Rigging Playbooks', () => {
  it('evaluates Direct, Choker (with tight angle derating), and Basket hitch WLL & warnings', () => {
    const direct = evaluateHitchMode({ hitchMode: 'direct', verticalWllT: 10, slingAngleDeg: 60, slingType: 'wire' });
    expect(direct.effectiveFactor).toBeCloseTo(0.866, 2);
    expect(direct.effectiveWllT).toBeCloseTo(8.66, 2);

    const choker = evaluateHitchMode({ hitchMode: 'choker', verticalWllT: 10, slingAngleDeg: 90, chokeAngleDeg: 135 });
    expect(choker.effectiveFactor).toBeCloseTo(0.75, 2);
    expect(choker.warnings).toHaveLength(0);

    const tightChoker = evaluateHitchMode({ hitchMode: 'choker', verticalWllT: 10, slingAngleDeg: 90, chokeAngleDeg: 90 });
    expect(tightChoker.effectiveFactor).toBeLessThan(0.75);
    expect(tightChoker.warnings.some((w) => w.code === 'CHOKER_TIGHT_ANGLE')).toBe(true);

    const basket = evaluateHitchMode({ hitchMode: 'basket', verticalWllT: 10, slingAngleDeg: 90, slingType: 'web', hasCornerProtector: false });
    expect(basket.effectiveWllT).toBeCloseTo(20.0, 2);
    expect(basket.warnings.some((w) => w.code === 'SYNTHETIC_NO_EDGE_PROTECTION')).toBe(true);
  });

  it('computes symmetric Chain Hoist CoG trim deltas for eccentric cargo', () => {
    const centered = computeChainHoistCoGTrim({ cargoLengthM: 8, cargoWidthM: 3, cogX: 0, cogZ: 0 });
    expect(centered.recommendedTool).toBe('none');
    expect(centered.maxAbsTrimM).toBe(0);

    const eccentric = computeChainHoistCoGTrim({ cargoLengthM: 6.8, cargoWidthM: 3.2, cogX: 0.9, cogZ: 0 });
    expect(eccentric.deltasM[0]).toBeLessThan(0); // +X side shortened
    expect(eccentric.deltasM[1]).toBeGreaterThan(0); // -X side lengthened
    expect(eccentric.requiresChainHoist).toBe(true);
    expect(eccentric.recommendedTool).toBe('chain_hoist');
  });

  it('ships 6 complete neutral Expert Rigging Playbooks with zero third-party brands', () => {
    expect(EXPERT_RIGGING_PLAYBOOKS).toHaveLength(6);
    const json = JSON.stringify(EXPERT_RIGGING_PLAYBOOKS);
    expect(json).not.toMatch(/Liebherr|Bromma|Stinis|ZPMC|Modulift|Crosby/i);
    for (const pb of EXPERT_RIGGING_PLAYBOOKS) {
      expect(pb.config.cargoType).toBeTruthy();
      expect(pb.config.hookSwlT).toBeGreaterThan(0);
    }
  });
});

describe('B2B Enterprise Gear Inspection Planner & Expired Equipment Lockout', () => {
  const NOW = Date.parse('2026-12-04T00:00:00Z');
  const FLEET = [
    { id: 'g1', serialNo: 'SL-001', certNo: 'CERT-2026-01', name: 'Wire Rope 26mm', category: 'sling', wllT: 12, inspectionExpiry: '2027-06-01' },
    { id: 'g2', serialNo: 'SH-002', certNo: 'CERT-2026-02', name: 'Bow Shackle 17T', category: 'shackle', wllT: 17, inspectionExpiry: '2026-12-20' },
    { id: 'g3', serialNo: 'CH-003', certNo: 'CERT-2025-99', name: 'G80 Chain 16mm', category: 'chain', wllT: 8, inspectionExpiry: '2026-11-01' }
  ];

  it('classifies fleet compliance, locks out expired items, and generates CSV + A4 PDF HTML with Disclaimer', () => {
    const report = analyzeGearFleetInspection(FLEET, { nowMs: NOW });
    expect(report.totalCount).toBe(3);
    expect(report.validCount).toBe(1);
    expect(report.dueSoonCount).toBe(1);
    expect(report.expiredCount).toBe(1);
    expect(report.rows[2].isLockedOut).toBe(true);

    const csv = generateInspectionPlanCsv(report, 'vi');
    expect(csv).toContain('SL-001');
    expect(csv).toContain('EXPIRED');

    const html = generateInspectionPlanReportHtml(report, { companyName: 'Port Logistics Co.', lang: 'vi' });
    expect(html).toContain('Port Logistics Co.');
    expect(html).toContain('CH-003');
    expect(html).toContain('sl-engineering-disclaimer');
  });

  it('blocks mounting expired equipment onto the 3D scene automatically', () => {
    const fakeState = { slingType: 'wire', gear: { legs: [{}] } };
    const res = applyEquipmentItemTo3DScene(FLEET[2], { getState: () => fakeState, rebuildCargoAndRig: () => {} });
    expect(res.applied).toBe(false);
    expect(res.lockedOut).toBe(true);
  });
});
