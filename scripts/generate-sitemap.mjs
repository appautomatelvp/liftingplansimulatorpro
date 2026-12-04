// @purpose: Tự sinh file public/sitemap.xml chuẩn Google/Bing kèm cặp đa ngôn ngữ hreflang (en/vi) cho toàn bộ trang SEO của safelift3d.com
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SITE = 'https://safelift3d.com';
const TODAY = new Date().toISOString().slice(0, 10);

export const SEO_ROUTE_PAIRS = [
  { en: '/', vi: '/vi/', priority: '1.0', changefreq: 'weekly' },
  { en: '/academy/', vi: '/vi/cam-nang/', priority: '0.95', changefreq: 'weekly' },
  { en: '/gallery/', vi: '/vi/thu-vien-mau/', priority: '0.9', changefreq: 'weekly' },
  { en: '/tools/sling-tension-calculator/', vi: '/vi/cong-cu/tinh-luc-cang-cap/', priority: '0.9', changefreq: 'monthly' },
  { en: '/tools/rigging-wll-lookup/', vi: '/vi/cong-cu/tra-tai-trong-cap-xich-ma-ni/', priority: '0.9', changefreq: 'monthly' },
  { en: '/tools/ground-bearing-pressure/', vi: '/vi/cong-cu/tinh-ap-luc-nen-chan-chong-cau/', priority: '0.9', changefreq: 'monthly' },
  { en: '/tools/cog-asymmetric-lift/', vi: '/vi/cong-cu/kiem-tra-lech-trong-tam-cog/', priority: '0.9', changefreq: 'monthly' }
];

export function buildSitemapXml(lastmod = TODAY) {
  const entries = [];
  for (const pair of SEO_ROUTE_PAIRS) {
    const enUrl = `${SITE}${pair.en}`;
    const viUrl = `${SITE}${pair.vi}`;
    const alternates = [
      `    <xhtml:link rel="alternate" hreflang="en" href="${enUrl}"/>`,
      `    <xhtml:link rel="alternate" hreflang="vi" href="${viUrl}"/>`,
      `    <xhtml:link rel="alternate" hreflang="x-default" href="${enUrl}"/>`
    ].join('\n');
    for (const loc of [enUrl, viUrl]) {
      entries.push([
        '  <url>',
        `    <loc>${loc}</loc>`,
        `    <lastmod>${lastmod}</lastmod>`,
        `    <changefreq>${pair.changefreq}</changefreq>`,
        `    <priority>${pair.priority}</priority>`,
        alternates,
        '  </url>'
      ].join('\n'));
    }
  }
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
    ...entries,
    '</urlset>',
    ''
  ].join('\n');
}

const isCli = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));
if (isCli) {
  const outPath = path.resolve('public/sitemap.xml');
  fs.writeFileSync(outPath, buildSitemapXml(), 'utf8');
  console.log(`Generated ${outPath} (${SEO_ROUTE_PAIRS.length * 2} URLs)`);
}
