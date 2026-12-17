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
});
