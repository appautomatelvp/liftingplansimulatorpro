// @purpose: Kiểm thử Nguồn chân lý Ma trận Gói Dịch Vụ CMS (Free / Trial 24h / Pro / Enterprise), hết hạn Trial và Ngoại lệ riêng từng User
import { describe, it, expect } from 'vitest';
import {
  createDefaultTierMatrix,
  evaluateUserEntitlements,
  normalizeTierEntitlementsDoc
} from '../src/saas/tier_entitlements.js';
import {
  readTierMatrixFormPayload,
  readUserOverridePayload,
  renderTierMatrixSection,
  renderUserOverrideFieldsHtml
} from '../src/saas/admin_tier_matrix_panel.js';
import { saasT } from '../src/saas/i18n.js';

describe('CMS Enterprise Plan & Entitlement Matrix', () => {
  it('evaluates granular quotas and feature states across free, active 24h trial, pro, enterprise, and admin', () => {
    const now = Date.parse('2026-12-01T10:00:00Z');
    const doc = normalizeTierEntitlementsDoc({ tiers: createDefaultTierMatrix() });

    const freeEnt = evaluateUserEntitlements({ profile: { tier: 'free', role: 'user', status: 'active' }, tierMatrix: doc, nowMs: now });
    expect(freeEnt.effectiveTier).toBe('free');
    expect(freeEnt.quotas.maxCustomCargos).toBe(15);
    expect(freeEnt.features.windSimulation).toBe('active');
    expect(freeEnt.features.b2bWarehouseInspection).toBe('tier_locked');

    const trialEnt = evaluateUserEntitlements({
      profile: { tier: 'free', role: 'user', status: 'active', trialEndsAt: now + 3600_000 },
      tierMatrix: doc,
      nowMs: now
    });
    expect(trialEnt.effectiveTier).toBe('trial');
    expect(trialEnt.quotas.maxCustomCargos).toBe(15);
    expect(trialEnt.features.windSimulation).toBe('active');

    // Expired trial automatically drops back to free limits
    const expiredEnt = evaluateUserEntitlements({
      profile: { tier: 'free', role: 'user', status: 'active', trialEndsAt: now - 1000 },
      tierMatrix: doc,
      nowMs: now
    });
    expect(expiredEnt.effectiveTier).toBe('free');

    const proEnt = evaluateUserEntitlements({ profile: { tier: 'pro', role: 'user', status: 'active' }, tierMatrix: doc, nowMs: now });
    expect(proEnt.effectiveTier).toBe('pro');
    expect(proEnt.features.hideWatermark).toBe('active');

    const adminEnt = evaluateUserEntitlements({ profile: { tier: 'free', role: 'admin', status: 'active' }, tierMatrix: doc, nowMs: now });
    expect(adminEnt.effectiveTier).toBe('admin');
    expect(adminEnt.quotas.maxLiftPlans).toBe(500);
  });

  it('applies Admin custom tier matrix edits and per-user entitlementOverrides cleanly', () => {
    const customDoc = normalizeTierEntitlementsDoc({
      tiers: {
        free: { quotas: { maxCustomCargos: 12, maxLiftPlans: 25 }, features: { windSimulation: 'upgrading' } }
      }
    });
    const userWithOverride = {
      tier: 'free', role: 'user', status: 'active',
      entitlementOverrides: { quotas: { maxCustomCargos: 77 }, features: { hideWatermark: 'active' } }
    };
    const ent = evaluateUserEntitlements({ profile: userWithOverride, tierMatrix: customDoc });
    expect(ent.hasOverride).toBe(true);
    expect(ent.quotas.maxLiftPlans).toBe(25);
    expect(ent.quotas.maxCustomCargos).toBe(77);
    expect(ent.features.windSimulation).toBe('upgrading');
    expect(ent.features.hideWatermark).toBe('active');
  });

  it('renders 4-tier matrix UI and per-user override controls and parses payloads cleanly', () => {
    const tr = (key, vars) => saasT(key, vars, 'vi');
    const html = renderTierMatrixSection({
      tr, lang: 'vi', canEditUsers: true,
      tierEntitlements: normalizeTierEntitlementsDoc({}), previewTier: 'pro'
    });
    expect(html).toContain('data-tier-quota="free:maxLiftPlans"');
    expect(html).toContain('data-tier-quota="enterprise:maxCustomCargos"');
    expect(html).toContain('data-tier-feature="trial:windSimulation"');
    expect(html).toContain('data-action="save-tier-matrix"');

    const fakeRoot = {
      querySelectorAll(sel) {
        if (sel === '[data-tier-quota]') return [{ dataset: { tierQuota: 'free:maxLiftPlans' }, value: '42' }];
        if (sel === '[data-tier-feature]') return [{ dataset: { tierFeature: 'free:windSimulation' }, value: 'active' }];
        if (sel === '[data-user-ov-quota]') return [{ dataset: { userOvQuota: 'maxCustomCargos' }, value: '88' }];
        if (sel === '[data-user-ov-feature]') return [{ dataset: { userOvFeature: 'hideWatermark' }, value: 'active' }];
        return [];
      },
      querySelector(sel) {
        if (sel === '#admin-tier-reason') return { value: 'Beta quota boost' };
        if (sel === '#admin-user-override-reason') return { value: 'VIP partner' };
        return null;
      }
    };
    const parsedMatrix = readTierMatrixFormPayload(fakeRoot);
    expect(parsedMatrix.reason).toBe('Beta quota boost');
    expect(parsedMatrix.doc.tiers.free.quotas.maxLiftPlans).toBe(42);
    expect(parsedMatrix.doc.tiers.free.features.windSimulation).toBe('active');

    const ovHtml = renderUserOverrideFieldsHtml({ tr, lang: 'vi', user: { uid: 'u1', entitlementOverrides: { quotas: { maxLiftPlans: 99 } } }, canEditUsers: true });
    expect(ovHtml).toContain('data-user-ov-quota="maxLiftPlans"');
    expect(ovHtml).toContain('data-action="save-user-override"');

    const parsedOv = readUserOverridePayload(fakeRoot);
    expect(parsedOv.reason).toBe('VIP partner');
    expect(parsedOv.overrides.quotas.maxCustomCargos).toBe(88);
    expect(parsedOv.overrides.features.hideWatermark).toBe('active');
  });
});
