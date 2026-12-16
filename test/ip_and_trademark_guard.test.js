// @purpose: Chốt chặn kiểm thử tự động bản quyền thương hiệu, tuyên bố miễn trừ kỹ thuật và ghi nguồn nhạc Demo cho SafeLift3D 3.0
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { createDefaultTierMatrix, evaluateUserEntitlements, normalizeTierEntitlementsDoc } from '../src/saas/tier_entitlements.js';

const USER_FACING_HTML_FILES = [
  'app/index.html',
  'index.html',
  'vi/index.html',
  'academy/index.html',
  'vi/cam-nang/index.html',
  'gallery/index.html',
  'vi/thu-vien-mau/index.html',
  'tools/sling-tension-calculator/index.html',
  'tools/rigging-wll-lookup/index.html',
  'tools/ground-bearing-pressure/index.html',
  'tools/cog-asymmetric-lift/index.html',
  'vi/cong-cu/tinh-luc-cang-cap/index.html',
  'vi/cong-cu/tra-tai-trong-cap-xich-ma-ni/index.html',
  'vi/cong-cu/tinh-ap-luc-nen-chan-chong-cau/index.html',
  'vi/cong-cu/kiem-tra-lech-trong-tam-cog/index.html'
];

const FORBIDDEN_TRADEMARK_REGEX = /\b(Liebherr|Bromma|Stinis|ZPMC|Modulift|Crosby|Thermo King|Carrier Transicold|Kato KR-500)\b/i;

describe('SafeLift3D 3.0 IP, Trademark, Legal Disclaimer & Community Free Guard', () => {
  it('contains zero third-party brand trademarks across all 13 user-facing HTML pages', () => {
    for (const rel of USER_FACING_HTML_FILES) {
      const content = fs.readFileSync(path.resolve(rel), 'utf8');
      expect(content, `${rel} leaked third-party brand trademark`).not.toMatch(FORBIDDEN_TRADEMARK_REGEX);
    }
  });

  it('contains zero ASME/DNV compliance claims across all 13 user-facing HTML pages', () => {
    for (const rel of USER_FACING_HTML_FILES) {
      const content = fs.readFileSync(path.resolve(rel), 'utf8');
      expect(content, `${rel} still contains ASME/DNV standard claim`).not.toMatch(/\b(ASME\s+[PB]\d+|DNV-ST-N001|EN\s+1492-\d|EN\s+13155|CIRIA\s+C703)\b/i);
    }
  });

  it('displays mandatory Demo Music credit ("Freaky" — Aylex / freetouse.com) and CC0 Enterprise fallback', () => {
    const hudSrc = fs.readFileSync(path.resolve('src/ui/demo/DemoHudOverlay.js'), 'utf8');
    const directorSrc = fs.readFileSync(path.resolve('src/ui/demo/DemoDirector.js'), 'utf8');
    const disclaimerSrc = fs.readFileSync(path.resolve('src/core/EngineeringDisclaimer.js'), 'utf8');

    expect(disclaimerSrc).toContain('Freaky');
    expect(disclaimerSrc).toContain('Aylex');
    expect(disclaimerSrc).toContain('freetouse.com');
    expect(hudSrc).toContain('demo-music-credit');
    expect(directorSrc).toContain('shouldUseEnterpriseCc0Audio');
  });

  it('embeds Engineering Disclaimer in printable PDF templates', () => {
    const liftPlanSrc = fs.readFileSync(path.resolve('src/core/LiftPlanModel.js'), 'utf8');
    const riskSrc = fs.readFileSync(path.resolve('src/core/RiskAssessmentReport.js'), 'utf8');
    expect(liftPlanSrc).toContain('renderDisclaimerHtml');
    expect(riskSrc).toContain('renderDisclaimerHtml');
  });

  it('contains zero copyrighted standard references across unlocked src, public SEO, and HTML entrypoints', () => {
    const COPYRIGHTED_STD_RE = /\b(ASME|BTH-?1|ISO\s*3874|DNV|EN\s*(13155|1492|12195|818)|OSHA|LEEA|FEM\s*1\.001|CMAA|BS\s*7121|WSTDA|IMCA|CIRIA)\b/i;
    const ALLOWED_PREFIXES = [
      'src/core/standards/',
      'src/core/CraneLoadChartEngine.js',
      'src/core/GroundPressureEngine.js',
      'src/core/physics-world/Units.js',
      'src/seo/mini_tools_engine.js',
      'src/core/NeutralStandardsLabels.js'
    ];
    const scanRoots = ['src', 'app', 'academy', 'vi', 'tools', 'gallery'];
    const exts = new Set(['.js', '.mjs', '.html', '.css', '.json']);
    const collected = ['index.html', 'public/llms.txt'];
    const walk = (dir) => {
      for (const entry of fs.readdirSync(path.resolve(dir), { withFileTypes: true })) {
        const rel = `${dir}/${entry.name}`;
        if (entry.isDirectory()) walk(rel);
        else if (exts.has(path.extname(entry.name))) collected.push(rel);
      }
    };
    scanRoots.forEach(walk);
    const hits = [];
    for (const rel of collected) {
      if (ALLOWED_PREFIXES.some((p) => rel.startsWith(p))) continue;
      const text = fs.readFileSync(path.resolve(rel), 'utf8');
      const m = text.match(COPYRIGHTED_STD_RE);
      if (m) hits.push(`${rel}: matched "${m[0]}"`);
    }
    expect(hits, `Copyrighted standard leak found:\n${hits.join('\n')}`).toEqual([]);
  });

  it('opens core 3D features free for community while reserving B2B Enterprise features', () => {
    const doc = normalizeTierEntitlementsDoc({ tiers: createDefaultTierMatrix() });
    const freeTier = evaluateUserEntitlements({ profile: { tier: 'free', role: 'user', status: 'active' }, tierMatrix: doc });
    const enterpriseTier = evaluateUserEntitlements({ profile: { tier: 'enterprise', role: 'user', status: 'active' }, tierMatrix: doc });

    expect(freeTier.features.windSimulation).toBe('active');
    expect(freeTier.features.hideWatermark).toBe('active');
    expect(freeTier.features.b2bWarehouseInspection).toBe('tier_locked');

    expect(enterpriseTier.features.b2bWarehouseInspection).toBe('active');
    expect(enterpriseTier.features.b2bCustom3dAssets).toBe('active');
    expect(enterpriseTier.features.b2bBrandedMethodStatementPdf).toBe('active');
  });
});
