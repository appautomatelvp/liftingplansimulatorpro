// @purpose: Kiểm thử tự động Cẩm nang Học thuật 2D Công khai (30 mục VI/EN, 16 sơ đồ SVG sạch bản quyền, tìm kiếm & link mở Xưởng 3D)
import fs from 'node:fs';
import path from 'node:path';
import { describe, it, expect } from 'vitest';
import { GEAR_ANATOMY_ITEMS } from '../src/academy/gear_anatomy_data.js';
import { CARGO_STANDARDS_ITEMS } from '../src/academy/cargo_standards_data.js';
import { GLOSSARY_ITEMS } from '../src/academy/glossary_data.js';
import { renderAcademyDiagramSvg } from '../src/academy/academy_svg_diagrams.js';
import {
  renderGearCardHtml,
  renderCargoCardHtml,
  renderGlossaryCardHtml,
  filterAcademyItems
} from '../src/academy/academy_renderer.js';
import {
  STS_OVERVIEW_CARDS,
  renderStsOverviewSectionHtml
} from '../src/academy/academy_sts_overview_cards.js';

const FORBIDDEN_RE = /\b(Liebherr|Bromma|Stinis|ZPMC|Modulift|Crosby|Thermo King|Carrier Transicold|Kato KR-500|ASME\s+[PB]\d+|DNV-ST-N001|EN\s+1492-\d|EN\s+13155)\b/i;

describe('SafeLift3D 3.0 Public 2D Knowledge Hub (/academy/ & /vi/cam-nang/)', () => {
  it('provides 11 gear anatomy items (incl. OHF), 23 complete 3D cargo profiles (10 ISO families / 35 codes + 8 project cargos), and 12 visual glossary terms in VI & EN', () => {
    expect(GEAR_ANATOMY_ITEMS).toHaveLength(11);
    expect(CARGO_STANDARDS_ITEMS).toHaveLength(23);
    expect(GLOSSARY_ITEMS).toHaveLength(12);

    const allJson = JSON.stringify([GEAR_ANATOMY_ITEMS, CARGO_STANDARDS_ITEMS, GLOSSARY_ITEMS]);
    expect(allJson).not.toMatch(FORBIDDEN_RE);
  });

  it('renders 3/4 isometric thumbnails for all 17 cargo blocks, original vector SVG schematics, and 1-click /app/ 3D launch links', () => {
    for (const item of GEAR_ANATOMY_ITEMS) {
      const svg = renderAcademyDiagramSvg(item.diagramId);
      expect(svg).toContain('<svg');
      const htmlVi = renderGearCardHtml(item, 'vi');
      const htmlEn = renderGearCardHtml(item, 'en');
      expect(htmlVi).toContain('/app/?');
      expect(htmlEn).toContain('Practice in 3D Studio');
    }

    for (const item of CARGO_STANDARDS_ITEMS) {
      expect(item.thumb).toBeTruthy();
      const thumbPath = path.resolve('public/images/cargo-thumbs', item.thumb);
      expect(fs.existsSync(thumbPath), `Missing cargo thumbnail: ${item.thumb}`).toBe(true);
      const html = renderCargoCardHtml(item, 'vi');
      expect(html).toContain('academy-thumb-img');
      expect(html).toContain('/app/?');
    }

    for (const item of GLOSSARY_ITEMS) {
      const html = renderGlossaryCardHtml(item, 'en');
      expect(html).toContain('<svg');
      expect(html).toContain('/app/?');
    }
  });

  it('filters modules accurately across gear, cargo, and glossary tabs', () => {
    expect(filterAcademyItems('gear', 'shackle', 'en').length).toBeGreaterThanOrEqual(1);
    expect(filterAcademyItems('cargo', 'flat rack', 'en').length).toBeGreaterThanOrEqual(1);
    expect(filterAcademyItems('glossary', 'tagline', 'en').length).toBeGreaterThanOrEqual(1);
    expect(filterAcademyItems('glossary', 'nonexistent_xyz_999', 'en')).toHaveLength(0);
  });

  it('displays all 6 QC/STS spreader families visually upfront with crisp studio thumbnails', () => {
    expect(STS_OVERVIEW_CARDS).toHaveLength(6);
    for (const card of STS_OVERVIEW_CARDS) {
      const thumbPath = path.resolve('public', card.thumb.replace(/^\//, ''));
      expect(fs.existsSync(thumbPath), `Missing STS thumbnail: ${card.thumb}`).toBe(true);
    }
    const htmlVi = renderStsOverviewSectionHtml('vi');
    const htmlEn = renderStsOverviewSectionHtml('en');
    for (const id of ['twin_sts', 'single_sts', 'tandem_sts', 'ohf', 'hook_beam', 'headblock']) {
      expect(htmlVi).toContain(`data-open-sts-fleet="${id}"`);
      expect(htmlEn).toContain(`data-open-sts-fleet="${id}"`);
    }
  });
});
