// @purpose: Kiểm thử kỹ thuật toàn bộ 12 trang SEO tĩnh, robots.txt, sitemap.xml, hreflang, JSON-LD và đảm bảo 0 rò rỉ SĐT/email cá nhân
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { PUBLIC_LIFT_SAMPLES, getSampleLaunchUrl } from '../src/seo/sample_gallery_data.js';
import { SEO_ROUTE_PAIRS } from '../scripts/generate-sitemap.mjs';

const ALL_SEO_HTML_FILES = [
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

describe('SEO Technical Assets (robots.txt, sitemap.xml, 12 bilingual pages, gallery)', () => {
  it('verifies robots.txt allows public SEO pages, blocks /admin, and declares sitemap URL', () => {
    const robots = fs.readFileSync(path.resolve('public/robots.txt'), 'utf8');
    expect(robots).toContain('Allow: /');
    expect(robots).toContain('Disallow: /admin');
    expect(robots).toContain('Sitemap: https://safelift3d.com/sitemap.xml');
  });

  it('verifies sitemap.xml includes all 12 EN/VI routes with safelift3d.com canonical URLs and hreflang', () => {
    const xml = fs.readFileSync(path.resolve('public/sitemap.xml'), 'utf8');
    expect(xml).toContain('<urlset');
    expect(xml).toContain('xmlns:xhtml="http://www.w3.org/1999/xhtml"');
    for (const pair of SEO_ROUTE_PAIRS) {
      expect(xml).toContain(`<loc>https://safelift3d.com${pair.en}</loc>`);
      expect(xml).toContain(`<loc>https://safelift3d.com${pair.vi}</loc>`);
    }
  });

  it('verifies all 12 static SEO pages have title, description, canonical, hreflang, /app/ CTA and zero raw PII', () => {
    for (const rel of ALL_SEO_HTML_FILES) {
      const html = fs.readFileSync(path.resolve(rel), 'utf8');
      expect(html, `${rel} missing <title>`).toMatch(/<title>[^<]+<\/title>/);
      expect(html, `${rel} missing meta description`).toMatch(/name="description"\s+content="[^"]+"/);
      expect(html, `${rel} missing canonical`).toContain('rel="canonical" href="https://safelift3d.com/');
      expect(html, `${rel} missing hreflang`).toContain('hreflang=');
      expect(html, `${rel} missing /app/ CTA`).toContain('/app/');
      expect(html, `${rel} leaked phone`).not.toMatch(/968\s*051\s*697/);
      expect(html, `${rel} leaked email`).not.toMatch(/levietphuong\.hcmutrans/i);
    }
  });

  it('verifies all 8 public lift samples generate valid /app/ launch URLs', () => {
    expect(PUBLIC_LIFT_SAMPLES.length).toBe(8);
    for (const s of PUBLIC_LIFT_SAMPLES) {
      const url = getSampleLaunchUrl(s.id);
      expect(url).toContain(`/app/?sample=${s.id}`);
    }
  });

  it('verifies v6.0 GEO assets: public/llms.txt & Schema.org @graph (SoftwareApplication + Person 14yr CMIT + FAQPage, 0 PII)', () => {
    const llms = fs.readFileSync(path.resolve('public/llms.txt'), 'utf8');
    expect(llms).toContain('https://safelift3d.com/');
    expect(llms).toContain('Lê Việt Phương');
    expect(llms).toContain('CMIT');
    expect(llms).not.toMatch(/968\s*051\s*697|levietphuong\.hcmutrans|@gmail\.com/i);

    for (const rel of ['index.html', 'vi/index.html']) {
      const html = fs.readFileSync(path.resolve(rel), 'utf8');
      const match = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
      expect(match, `${rel} missing JSON-LD`).toBeTruthy();
      const parsed = JSON.parse(match[1]);
      expect(Array.isArray(parsed['@graph'])).toBe(true);
      const types = parsed['@graph'].map((n) => n['@type']);
      expect(types).toContain('SoftwareApplication');
      expect(types).toContain('Person');
      expect(types).toContain('FAQPage');
      expect(html).toContain('CMIT');
      expect(html).toContain('Lê Việt Phương');
    }
  });
});
