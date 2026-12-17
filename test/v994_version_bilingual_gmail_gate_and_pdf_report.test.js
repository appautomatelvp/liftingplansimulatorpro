// @purpose: Kiểm định tổng hợp V9.9 (phiên bản, font Tiếng Việt chuẩn, Hướng dẫn sử dụng song ngữ, Gmail Gate, bộ đếm Zero-PII & PDF đa góc nhìn)
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { BRAND } from '../src/saas/branding.js';
import { USER_GUIDE_V99 } from '../src/ui/UserGuideContentData.js';
import { isVerifiedGmailAccount } from '../src/saas/gmail_gate_and_visits.js';
import {
  buildSpecializedLiftSchedules,
  resolveSlingDesignSafetyFactor
} from '../src/core/LiftPlanSpecScheduleBuilder.js';
import { LiftPlanModel } from '../src/core/LiftPlanModel.js';
import { onRequestGet, onRequestPost } from '../functions/api/visits.js';

describe('SafeLift3D V9.9 — Version, Fonts, User Guide, Gmail Gate, Visits & Multi-View PDF', () => {
  it('updates visible system version to V9.9 / 9.9.0 while preserving LiftPlan schemaVersion 3.0.0-REFERENCE', () => {
    const pkg = JSON.parse(readFileSync(resolve(process.cwd(), 'package.json'), 'utf8'));
    const appHtml = readFileSync(resolve(process.cwd(), 'app/index.html'), 'utf8');
    const studioHtml = readFileSync(resolve(process.cwd(), 'studio/index.html'), 'utf8');
    const model = new LiftPlanModel();

    expect(pkg.version).toBe('9.9.0');
    expect(BRAND.versionLabel).toBe('V9.9');
    expect(BRAND.versionNumber).toBe('9.9.0');
    expect(appHtml).toContain('id="top-brand-version"');
    expect(appHtml).toContain('>V9.9<');
    expect(appHtml).toContain('SafeLift3D V9.9');
    expect(studioHtml).toContain('V9.9');
    expect(model.appVersion).toBe('V9.9');
    expect(model.schemaVersion).toBe('3.0.0-REFERENCE');
  });

  it('replaces Barlow Condensed & Consolas/Courier New with Be Vietnam Pro + JetBrains Mono for crisp Vietnamese text', () => {
    const filesToCheck = [
      'index.html', 'vi/index.html', 'app/index.html', 'academy/index.html', 'vi/cam-nang/index.html', 'studio/index.html',
      'src/seo/landing.css', 'src/styles/app.css', 'src/styles/industrial_theme.css', 'src/styles/compact_hud_dock.css',
      'src/styles/demo_cinematic.css', 'src/styles/iso_anatomy_inspector.css', 'src/styles/tactical_loading_overlay.css',
      'src/graphics/DynamicDataPlateRenderer.js', 'src/graphics/IsoDoorStencilRenderer.js'
    ];
    for (const rel of filesToCheck) {
      const content = readFileSync(resolve(process.cwd(), rel), 'utf8');
      expect(content, `${rel} must not use Barlow Condensed`).not.toMatch(/Barlow Condensed/i);
      expect(content, `${rel} must not use Consolas/Courier New`).not.toMatch(/Consolas|Courier New/i);
    }
    const appHtml = readFileSync(resolve(process.cwd(), 'app/index.html'), 'utf8');
    expect(appHtml).toContain('Be+Vietnam+Pro');
    expect(appHtml).toContain('JetBrains+Mono');
  });

  it('provides 6 complete bilingual VI/EN User Guide sections with accurate material SF values', () => {
    expect(USER_GUIDE_V99.vi.sections).toHaveLength(6);
    expect(USER_GUIDE_V99.en.sections).toHaveLength(6);
    for (let i = 0; i < 6; i++) {
      expect(USER_GUIDE_V99.vi.sections[i].id).toBe(USER_GUIDE_V99.en.sections[i].id);
      expect(USER_GUIDE_V99.vi.sections[i].bullets.length).toBeGreaterThanOrEqual(4);
      expect(USER_GUIDE_V99.en.sections[i].bullets.length).toBeGreaterThanOrEqual(4);
    }
    const mechVi = USER_GUIDE_V99.vi.sections[1].bullets.join(' ');
    const mechEn = USER_GUIDE_V99.en.sections[1].bullets.join(' ');
    for (const token of ['4:1', '5:1', '6:1', '7:1']) {
      expect(mechVi).toContain(token);
      expect(mechEn).toContain(token);
    }
  });

  it('enforces verified Gmail / Google account gate in production while preserving dev bypass & emulator test flow', () => {
    expect(isVerifiedGmailAccount(null)).toBe(false);
    expect(isVerifiedGmailAccount({ email: 'user@yahoo.com', emailVerified: true, providerData: [{ providerId: 'password' }] })).toBe(false);
    expect(isVerifiedGmailAccount({ email: 'user@gmail.com', emailVerified: false, providerData: [{ providerId: 'password' }] })).toBe(false);
    expect(isVerifiedGmailAccount({ email: 'engineer@gmail.com', emailVerified: true, providerData: [{ providerId: 'password' }] })).toBe(true);
    expect(isVerifiedGmailAccount({ email: 'engineer@custom-domain.com', emailVerified: true, providerData: [{ providerId: 'google.com' }] })).toBe(true);
    expect(isVerifiedGmailAccount({ email: 'alpha@safelift3d.test', emailVerified: true }, { isEmulator: true })).toBe(true);
    expect(isVerifiedGmailAccount(null, { isDevBypass: true })).toBe(true);
  });

  it('records strictly Zero-PII visit & studio entry counts via /api/visits without storing personal data', async () => {
    const kvMem = new Map();
    const env = {
      SAFELIFT_VISITS_KV: {
        get: async (k) => kvMem.get(k) || null,
        put: async (k, v) => { kvMem.set(k, JSON.parse(v)); }
      }
    };
    const r1 = await onRequestPost({ request: new Request('https://safelift3d.com/api/visits', { method: 'POST', body: JSON.stringify({ scope: 'site' }) }), env });
    const d1 = await r1.json();
    expect(d1.totalSiteVisits).toBe(1);
    expect(d1.totalStudioEntries).toBe(0);

    const r2 = await onRequestPost({ request: new Request('https://safelift3d.com/api/visits', { method: 'POST', body: JSON.stringify({ scope: 'studio' }) }), env });
    const d2 = await r2.json();
    expect(d2.totalSiteVisits).toBe(2);
    expect(d2.totalStudioEntries).toBe(1);

    const r3 = await onRequestGet({ env });
    const d3 = await r3.json();
    expect(d3.todayVisits).toBe(2);
    const storedJson = JSON.stringify(kvMem.get('safelift3d:visits:v1'));
    expect(storedJson).not.toMatch(/email|uid|ip|userAgent/i);
  });

  it('builds material-accurate SF and multi-view specialized schedules inside LiftPlan PDF HTML', () => {
    expect(resolveSlingDesignSafetyFactor('chain')).toBe(4.0);
    expect(resolveSlingDesignSafetyFactor('wire')).toBe(5.0);
    expect(resolveSlingDesignSafetyFactor('web')).toBe(7.0);
    expect(resolveSlingDesignSafetyFactor('round')).toBe(7.0);
    expect(resolveSlingDesignSafetyFactor('shackle')).toBe(6.0);

    const oogPlan = new LiftPlanModel({
      lang: 'vi',
      cargoId: '42P3',
      cargoDesc: '40ft Flat Rack OOG Generator Crate',
      grossWeightKg: 34500,
      liveContext: {
        isoCode: '42P3', isoFamily: 'flatrack', isoVariant: 'erected',
        tareWeightKg: 5200, payloadWeightKg: 29300,
        oogEnabled: true, oogL: 11.8, oogW: 3.1, oogH: 3.2, oogTarp: true,
        lashingCount: 10, lashingWllT: 5.0,
        transportMode: 'trailer_to_trailer', trailerId: 'FLATBED_40FT_3AXLE', trailerLocksCount: 4,
        stsPreset: 'sts_ohf_40', stsOhf: true
      },
      liveRiggingData: {
        hasSpreader: true,
        beamType: 'spreader',
        upperCables: [{ id: 'U1', role: 'upper', type: 'chain', diaMm: 22, lengthM: 4.5, angleDeg: 60, tensionT: 10.5, wllT: 15.0 }],
        lowerCables: [{ id: 'L1', role: 'leg', type: 'chain', diaMm: 22, lengthM: 3.2, angleDeg: 90, tensionT: 9.0, wllT: 15.0 }]
      }
    });

    const sched = buildSpecializedLiftSchedules(oogPlan);
    expect(sched.cargoProfile.mode).toBe('ISO_OOG');
    expect(sched.uppersCount).toBe(1);
    expect(sched.lowersCount).toBe(1);
    expect(sched.allLegs[0].designSF).toBe(4.0);

    const html = oogPlan.generatePrintableHTML({
      persp3dUrl: 'data:image/jpeg;base64,PERSP3D',
      side2dUrl: 'data:image/jpeg;base64,SIDE2D',
      end2dUrl: 'data:image/jpeg;base64,END2D',
      top2dUrl: 'data:image/jpeg;base64,TOP2D'
    }, { isTrialActive: true, isProUser: false, lang: 'vi' });

    expect(html).toContain('SafeLift3D V9.9');
    expect(html).toContain('data:image/jpeg;base64,PERSP3D');
    expect(html).toContain('data:image/jpeg;base64,SIDE2D');
    expect(html).toContain('data:image/jpeg;base64,END2D');
    expect(html).toContain('data:image/jpeg;base64,TOP2D');
    expect(html).toContain('42P3');
    expect(html).toContain('11.80 × 3.10 × 3.20 m');
    expect(html).toContain('SAFELIFT3D COMMUNITY REFERENCE');
  });

  it('enforces SSOT force equilibrium (Tier 1 & Tier 2), rejects 0.10T resting stubs, filters phantom legs & syncs SOP', () => {
    const phantomUppers = Array.from({ length: 8 }, (_, i) => ({
      id: `U-${i + 1}`, role: 'upper', type: 'chain', diaMm: 26, lengthM: 8.0, angleDeg: 60, tensionT: 0.10, wllT: 25.0
    }));
    const phantomLowers = Array.from({ length: 4 }, (_, i) => ({
      id: `L-${i + 1}`, role: 'leg', type: 'chain', diaMm: 20, lengthM: 2.0, angleDeg: 90, tensionT: 0.10, wllT: 12.0
    }));
    const plan = new LiftPlanModel({
      lang: 'vi',
      cargoId: '42P3',
      grossWeightKg: 24000,
      spreaderMassKg: 1400,
      cogOffsetM: { x: 0, y: 0, z: 0 },
      craneModel: 'Hook Reference 50T', maxRatedCapacityT: 50,
      environment: { maxWindLimitMps: 12.0 },
      liveContext: { isResting: true, state: { slingType: 'chain', beamType: 'spreader' } },
      liveRiggingData: { hasSpreader: true, beamType: 'spreader', beamWllT: 40, groundClearanceM: 0, upperCables: phantomUppers, lowerCables: phantomLowers }
    });

    const norm = plan.getNormalizedData();
    expect(norm.tensionMode).toBe('STATIC_REFERENCE');
    expect(norm.upperLegs).toHaveLength(2);
    expect(norm.lowerLegs).toHaveLength(4);
    expect(norm.allLegs.every((l) => l.tensionT > 1.0)).toBe(true);
    expect(Math.abs(norm.tier2VertSumT - 24.0)).toBeLessThan(0.1);
    expect(Math.abs(norm.tier1VertSumT - 25.4)).toBeLessThan(0.15);
    expect(norm.upperLegs[0].designSF).toBe(4.0);
    expect(norm.lowerLegs[0].wllT).toBe(12.0);
    expect(norm.upperLegs[0].wllT).toBe(25.0);

    const html = plan.generatePrintableHTML(null, { lang: 'vi' });
    expect(html).not.toContain('>0.10 T<');
    expect(html).toContain('Tầng 1: 2 · Tầng 2: 4');
    expect(html).toContain('Ráp dầm ngáng, cáp Tầng 1 & Tầng 2');
    expect(html).not.toContain('75T');
    expect(html).not.toContain('ISO 8686');

    const stsPlan = new LiftPlanModel({
      lang: 'vi',
      spreaderType: 'Telescopic Container Twistlock Spreader',
      liveRiggingData: { hasSpreader: true, beamType: 'container_spreader', upperCables: [], lowerCables: [] },
      liveContext: { state: { beamType: 'container_spreader', stsAttachMode: 'direct' } }
    });
    const stsNorm = stsPlan.getNormalizedData();
    expect(stsNorm.upperLegs).toHaveLength(0);
    expect(stsNorm.lowerLegs).toHaveLength(0);
    expect(stsNorm.sequenceSteps[1].name).toContain('Twistlock');
  });

  it('syncs PDF Sections 1, 6, 7, 8 & 9 strictly to normalizedLiftPlanData SSOT without stale 14m / 50T / SF5 / kPa mismatches', () => {
    const plan = new LiftPlanModel({
      lang: 'en',
      cargoId: '42G1',
      grossWeightKg: 24000,
      spreaderMassKg: 1400,
      workingRadiusM: 4.0,
      maxRatedCapacityT: 50,
      environment: { allowableBearingKpa: 350, maxWindLimitMps: 12.0, windSpeedMps: 3.5 },
      liveContext: { isResting: true, state: { slingType: 'chain', beamType: 'spreader' } },
      liveRiggingData: {
        hasSpreader: true,
        beamType: 'spreader',
        beamWllT: 30,
        beamCompT: 0.1,
        groundClearanceM: 0,
        upperCables: [
          { id: 'LP1', role: 'upper', type: 'chain', diaMm: 30, lengthM: 8.0, angleDeg: 50, tensionT: 16.56, wllT: 25.0 },
          { id: 'LP2', role: 'upper', type: 'chain', diaMm: 30, lengthM: 8.0, angleDeg: 50, tensionT: 16.56, wllT: 25.0 }
        ],
        lowerCables: Array.from({ length: 4 }, (_, i) => ({
          id: `LP1${i + 1}`, role: 'leg', type: 'chain', diaMm: 20, lengthM: 2.0, angleDeg: 88.5, tensionT: 6.0, wllT: 12.0
        }))
      }
    });
    const norm = plan.getNormalizedData();
    const audit = plan.evaluateCompliance();
    const html = plan.generatePrintableHTML(null, { lang: 'en' });

    expect(norm.beamCompT).toBeGreaterThan(10.0);
    expect(html).toContain(`COMPRESSION: ${norm.beamCompT.toFixed(1)} T`);
    expect(audit.checks.find((c) => c.code === 'SLING_ANGLE_BETA')?.value).toContain('50.0°');
    expect(audit.checks.filter((c) => c.code.startsWith('WLL_LEG_'))).toHaveLength(6);
    expect(audit.checks.find((c) => c.code === 'WLL_LEG_0')?.limit).toContain('WLL 25.0 T');
    expect(audit.checks.find((c) => c.code === 'WLL_LEG_0')?.standard).toContain('SF ≥ 4.0');
    expect(audit.checks.find((c) => c.code === 'SPREADER_CAPACITY')?.limit).toContain('WLL 30.0 T');
    expect(audit.checks.find((c) => c.code === 'CRANE_LOAD_CHART_LIMIT')?.value).toContain('R = 4.0m');
    expect(html).not.toContain('R = 14.0m');
    expect(html).toContain('within 350 kPa soil limit');
    expect(html).toContain('crane boom/trolley transit');
    expect(html).not.toContain('STS boom transit');
    expect(html).toContain('(2 nhánh T1)');
  });
});
