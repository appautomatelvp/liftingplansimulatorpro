// @purpose: Kiểm thử Nguồn chân lý Ma trận Gói Dịch Vụ CMS (Free / Trial 24h / Pro / Enterprise), hết hạn Trial và Ngoại lệ riêng từng User
import { describe, it, expect } from 'vitest';
import {
  createDefaultTierMatrix,
  evaluateUserEntitlements,
  normalizeTierEntitlementsDoc
} from '../src/saas/tier_entitlements.js';

describe('CMS Enterprise Plan & Entitlement Matrix', () => {
  it('evaluates granular quotas and feature states across free, active 24h trial, pro, enterprise, and admin', () => {
    const now = Date.parse('2026-12-01T10:00:00Z');
    const doc = normalizeTierEntitlementsDoc({ tiers: createDefaultTierMatrix() });

    const freeEnt = evaluateUserEntitlements({ profile: { tier: 'free', role: 'user', status: 'active' }, tierMatrix: doc, nowMs: now });
    expect(freeEnt.effectiveTier).toBe('free');
    expect(freeEnt.quotas.maxCustomCargos).toBe(5);
    expect(freeEnt.features.windSimulation).toBe('tier_locked');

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
});
