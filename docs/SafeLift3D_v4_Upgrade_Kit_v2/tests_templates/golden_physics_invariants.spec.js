// @purpose: Golden Physics & Engineering Invariants Gate for SafeLift3D v4.0 (protects v3.4 OHF/46-GLB/FlatRack-20ft + locks Port Protocol, dry/wet friction, D/d derating, relative deformation & Free PDF Watermark)
import { describe, it, expect } from 'vitest';

/**
 * HƯỚNG DẪN CHO ANTIGRAVITY:
 * Di chuyển file này sang `test/golden_physics_invariants.test.js` và nối các import thật
 * khi hoàn thành từng Pha. CẤM tuyệt đối làm yếu hoặc skip bất kỳ assertion nào.
 */

describe('SafeLift3D v4.0 — Golden Physics, v3.4 Regression & Commercial Invariants', () => {
  it('v3.4 Guard — 35 ISO codes, Pallet-Wide 2.500m vs 2.438m, 22P3 collapsedH <= 0.42m & OHF specs intact', async () => {
    const { listAllIsoContainerSpecs, getIsoContainerSpec } = await import('../src/core/IsoContainerCatalog.js');
    const { getOhfSpec } = await import('../src/core/OhfSpecs.js');
    const all = listAllIsoContainerSpecs();
    expect(all.length).toBeGreaterThanOrEqual(35);

    const pw40 = getIsoContainerSpec('4EG1');
    expect(pw40.ext.W).toBeCloseTo(2.500, 3);
    expect(pw40.twistlockSpan.W).toBeCloseTo(2.438, 3);

    const fr20 = getIsoContainerSpec('22P3');
    expect(fr20.collapsedH || fr20.deckTopY).toBeLessThanOrEqual(0.42);

    const ohf40 = getOhfSpec(40);
    expect(ohf40).toBeTruthy();
    expect(ohf40.swlT).toBeGreaterThanOrEqual(40);
  });

  it('Phase 2 — Port Protocol rejects mismatched gender, pinDia >= holeDia and WLL overload', async () => {
    const { evaluatePortConnection } = await import('../src/core/PortCompatibilityEngine.js');

    const pin25t = { id: 'PORT_PIN', type: 'SHACKLE_PIN', gender: 'MALE', pinDiaMm: 51, bearingRadiusMm: 25.5, wllT: 25 };
    const padeyeOk = { id: 'PORT_LP1', type: 'PADEYE_HOLE', gender: 'FEMALE', holeDiaMm: 58, bearingRadiusMm: 28, wllT: 25 };
    const padeyeTight = { id: 'PORT_LP_SMALL', type: 'PADEYE_HOLE', gender: 'FEMALE', holeDiaMm: 50, bearingRadiusMm: 20, wllT: 25 };

    const ok = evaluatePortConnection(pin25t, padeyeOk, { expectedLoadT: 18 });
    expect(ok.compatible).toBe(true);
    expect(ok.contactOffsetM).toBeCloseTo((25.5 + 28) / 1000, 4);

    const failTight = evaluatePortConnection(pin25t, padeyeTight, { expectedLoadT: 18 });
    expect(failTight.compatible).toBe(false);

    const failWll = evaluatePortConnection(pin25t, padeyeOk, { expectedLoadT: 30 });
    expect(failWll.wllExceeded).toBe(true);
  });

  it('Phase 3 — Material friction drops in rain & steel-on-steel < steel-on-wood', async () => {
    const { getContactFriction } = await import('../src/core/MaterialFrictionMatrix.js');
    const drySS = getContactFriction('forged_steel', 'forged_steel', { rainMmH: 0 });
    const wetSS = getContactFriction('forged_steel', 'forged_steel', { rainMmH: 30 });
    const drySW = getContactFriction('forged_steel', 'wood', { rainMmH: 0 });

    expect(wetSS.mu).toBeLessThan(drySS.mu);
    expect(drySS.mu).toBeLessThan(drySW.mu);
    expect(drySS.mu).toBeCloseTo(0.15, 2);
    expect(wetSS.mu).toBeCloseTo(0.08, 2);
  });

  it('Phase 3 — Relative deformation shares more damage to softer body & ignores gentle set-down', async () => {
    const { computeImpactDeformationSplit } = await import('../src/rigging/DynamicMeshDentingEngine.js');
    const gentle = computeImpactDeformationSplit({ yieldA_MPa: 180, yieldB_MPa: 260, closingSpeedMps: 0.15, massKg: 25000 });
    expect(gentle.triggered).toBe(false);

    const heavyDrop = computeImpactDeformationSplit({ yieldA_MPa: 180, yieldB_MPa: 450, closingSpeedMps: 4.5, massKg: 25000 });
    expect(heavyDrop.triggered).toBe(true);
    expect(heavyDrop.shareA).toBeGreaterThan(heavyDrop.shareB);
    expect(heavyDrop.shareA + heavyDrop.shareB).toBeCloseTo(1.0, 5);
  });

  it('Commercial Rule 4A — Free tier allows PDF export WITH Community watermark and locks custom logo', async () => {
    const { evaluatePdfExportPolicy } = await import('../src/core/RiskAssessmentReport.js');
    const freePolicy = evaluatePdfExportPolicy({ tier: 'free' });
    const proPolicy = evaluatePdfExportPolicy({ tier: 'pro' });

    expect(freePolicy.allowExport).toBe(true);
    expect(freePolicy.showCommunityWatermark).toBe(true);
    expect(freePolicy.allowCustomLogo).toBe(false);

    expect(proPolicy.allowExport).toBe(true);
    expect(proPolicy.showCommunityWatermark).toBe(false);
    expect(proPolicy.allowCustomLogo).toBe(true);
  });
});
