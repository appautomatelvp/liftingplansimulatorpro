// @purpose: Golden Test kiểm chứng lõi Biên Móc Tham Khảo (HookEnvelopeEngine), alias thương hiệu trung tính và bộ lọc âm thanh CC0 Enterprise
import { describe, it, expect } from 'vitest';
import {
  DEFAULT_HOOK_ENVELOPE,
  normalizeHookEnvelope,
  evaluateHookEnvelope
} from '../src/core/HookEnvelopeEngine.js';
import {
  normalizeLightingPresetId,
  sanitizeThirdPartyBrandText,
  normalizeLegacySnapshot
} from '../src/core/NeutralBrandAliases.js';
import {
  DEMO_AUDIO_CREDIT_VI,
  DEMO_AUDIO_CREDIT_EN,
  renderDisclaimerHtml
} from '../src/core/EngineeringDisclaimer.js';
import { shouldUseEnterpriseCc0Audio } from '../src/ui/demo/Cc0IndustrialAudio.js';

describe('HookEnvelopeEngine (Below-the-Hook Reference Envelope)', () => {
  it('normalizes out-of-range user inputs safely without NaN', () => {
    const clean = normalizeHookEnvelope({
      hookSwlT: -10,
      maxHeadroomM: 999,
      daf: 0.5,
      hookTareT: -3
    });
    expect(clean.hookSwlT).toBeGreaterThanOrEqual(1.0);
    expect(clean.maxHeadroomM).toBeLessThanOrEqual(120);
    expect(clean.daf).toBeGreaterThanOrEqual(1.0);
    expect(clean.hookTareT).toBe(0);
  });

  it('evaluates SAFE lift under SWL and Headroom limits', () => {
    const res = evaluateHookEnvelope({
      cargoWeightT: 20,
      riggingWeightT: 2.0,
      actualHookHeightM: 12.0,
      envelope: { ...DEFAULT_HOOK_ENVELOPE, hookSwlT: 50, maxHeadroomM: 18, daf: 1.05, hookTareT: 0.5 }
    });
    expect(res.staticUnderHookT).toBeCloseTo(22.0, 3);
    expect(res.factoredUnderHookT).toBeCloseTo(23.1, 3);
    expect(res.grossWithHookT).toBeCloseTo(23.6, 3);
    expect(res.utilizationPct).toBeCloseTo(46.2, 2);
    expect(res.headroomMarginM).toBeCloseTo(6.0, 3);
    expect(res.status).toBe('OK');
    expect(res.loadOk).toBe(true);
    expect(res.headroomOk).toBe(true);
    expect(res.warnings).toHaveLength(0);
  });

  it('flags CAUTION when utilization is between 85% and 100%', () => {
    const res = evaluateHookEnvelope({
      cargoWeightT: 40,
      riggingWeightT: 2.0,
      actualHookHeightM: 14.0,
      envelope: { hookSwlT: 50, maxHeadroomM: 18, daf: 1.05, hookTareT: 0.5 }
    });
    expect(res.utilizationPct).toBeGreaterThan(85);
    expect(res.utilizationPct).toBeLessThanOrEqual(100);
    expect(res.status).toBe('CAUTION');
    expect(res.loadOk).toBe(true);
    expect(res.warnings.some((w) => w.code === 'HOOK_HIGH_UTILIZATION')).toBe(true);
  });

  it('flags OVERLOAD when factored below-the-hook load exceeds Hook SWL', () => {
    const res = evaluateHookEnvelope({
      cargoWeightT: 48,
      riggingWeightT: 3.0,
      actualHookHeightM: 14.0,
      envelope: { hookSwlT: 50, maxHeadroomM: 18, daf: 1.1, hookTareT: 0.5 }
    });
    expect(res.status).toBe('OVERLOAD');
    expect(res.loadOk).toBe(false);
    expect(res.warnings.some((w) => w.code === 'HOOK_SWL_EXCEEDED')).toBe(true);
  });

  it('flags OVERLOAD + HEADROOM_EXCEEDED when hook height exceeds Max Headroom', () => {
    const res = evaluateHookEnvelope({
      cargoWeightT: 20,
      riggingWeightT: 1.5,
      actualHookHeightM: 19.2,
      envelope: { hookSwlT: 50, maxHeadroomM: 18.0, daf: 1.05, hookTareT: 0.5 }
    });
    expect(res.status).toBe('OVERLOAD');
    expect(res.headroomOk).toBe(false);
    expect(res.headroomMarginM).toBeCloseTo(-1.2, 2);
    expect(res.warnings.some((w) => w.code === 'HEADROOM_EXCEEDED')).toBe(true);
  });
});

describe('NeutralBrandAliases & CC0 Audio Enterprise Policy', () => {
  it('maps legacy brand preset IDs and strips third-party trademarks', () => {
    expect(normalizeLightingPresetId('liebherr_studio')).toBe('industrial_daylight');
    expect(normalizeLightingPresetId('industrial_daylight')).toBe('industrial_daylight');

    const cleaned = sanitizeThirdPartyBrandText('Liebherr LTM 1200 + Modulift + Crosby + Bromma');
    expect(cleaned).not.toMatch(/Liebherr|Modulift|Crosby|Bromma/i);

    const migrated = normalizeLegacySnapshot({ lightingPreset: 'liebherr_studio', craneModelId: 'liebherr_ltm1200' });
    expect(migrated.lightingPreset).toBe('industrial_daylight');
    expect(migrated.craneModelId).toBe('hook_reference_envelope');
  });

  it('enforces Freaky credit string, engineering disclaimer HTML, and Enterprise CC0 audio mode', () => {
    expect(DEMO_AUDIO_CREDIT_VI).toContain('"Freaky" — Aylex (freetouse.com)');
    expect(DEMO_AUDIO_CREDIT_EN).toContain('"Freaky" — Aylex (freetouse.com)');
    expect(renderDisclaimerHtml('vi')).toContain('Tham chiếu nguyên lý cơ học kỹ thuật');
    expect(renderDisclaimerHtml('en')).toContain('Reference Calculation');

    expect(shouldUseEnterpriseCc0Audio({ SafeLift: { saas: { profile: { tier: 'free' } } } })).toBe(false);
    expect(shouldUseEnterpriseCc0Audio({ SafeLift: { saas: { profile: { tier: 'enterprise' } } } })).toBe(true);
    expect(shouldUseEnterpriseCc0Audio({ SafeLift: { saas: { entitlements: { effectiveTier: 'enterprise' } } } })).toBe(true);
  });
});
