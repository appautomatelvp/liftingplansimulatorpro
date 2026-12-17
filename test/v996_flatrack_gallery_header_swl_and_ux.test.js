// @purpose: Kiểm định tổng hợp V9.9.6 (đà gỗ + lashing khít sàn Flat Rack 0mm, 8 hình Gallery, header cố định + đếm truy cập + Vào Không Gian Giả Lập & SWL mặc định 12t/25t tách MBL)
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { buildDeckOogDunnageAndLashingGroup } from '../src/academy/academy_flatrack_dunnage_lashing.js';
import { autoSizeGearForLoad, slingSafetyFactor } from '../src/sim/physics/cables/GearAutoSizingAndOverstretch.js';
import { resolveSling } from '../src/core/standards/RiggingRuleEngine.js';

const ROOT = process.cwd();
const ALL_14_PUBLIC_HTML = [
  'index.html', 'vi/index.html', 'academy/index.html', 'vi/cam-nang/index.html',
  'gallery/index.html', 'vi/thu-vien-mau/index.html',
  'tools/sling-tension-calculator/index.html', 'tools/rigging-wll-lookup/index.html',
  'tools/ground-bearing-pressure/index.html', 'tools/cog-asymmetric-lift/index.html',
  'vi/cong-cu/tinh-luc-cang-cap/index.html', 'vi/cong-cu/tra-tai-trong-cap-xich-ma-ni/index.html',
  'vi/cong-cu/tinh-ap-luc-nen-chan-chong-cau/index.html', 'vi/cong-cu/kiem-tra-lech-trong-tam-cog/index.html'
];

describe('SafeLift3D V9.9.6 — FlatRack Dunnage/Lashing, Gallery Art, Fixed Header, Visits & Default 12t/25t SWL', () => {
  it('1. Seats Flat Rack OOG timber dunnage flush at 0.0mm on deckTopY and secures crate with orange side-rail lashings', () => {
    const deckTopY = 0.648;
    const grp = buildDeckOogDunnageAndLashingGroup(THREE, {
      deckLenM: 12.192, deckWidthM: 2.438, deckTopY, oogL: 8.6, oogW: 2.24, oogH: 2.6, withCap: true
    });
    expect(grp.userData.oogBottomY).toBeCloseTo(deckTopY, 4);
    expect(grp.userData.crateBottomY).toBeCloseTo(deckTopY + 0.11, 4);

    let minSkidY = Infinity;
    let maxCrateBottom = Infinity;
    let hasOrangeStrap = false;
    let hasRailPocketBelowDeck = false;
    grp.traverse((o) => {
      if (!o.isMesh) return;
      const box = new THREE.Box3().setFromObject(o);
      const col = o.material?.color?.getHex?.();
      if (col === 0x6b4423) minSkidY = Math.min(minSkidY, box.min.y);
      if (col === 0xb47b44) maxCrateBottom = Math.min(maxCrateBottom, box.min.y);
      if (col === 0xf97316) hasOrangeStrap = true;
      if (col === 0x1e293b && box.min.y < deckTopY) hasRailPocketBelowDeck = true;
    });

    expect(Math.abs(minSkidY - deckTopY)).toBeLessThanOrEqual(0.002);
    expect(Math.abs(maxCrateBottom - (deckTopY + 0.11))).toBeLessThanOrEqual(0.002);
    expect(hasOrangeStrap).toBe(true);
    expect(hasRailPocketBelowDeck).toBe(true);
  });

  it('2. Provides all 8 crisp 3D sample SVG thumbnails in both EN and VI galleries with valid assets on disk', () => {
    const enHtml = fs.readFileSync(path.join(ROOT, 'gallery/index.html'), 'utf8');
    const viHtml = fs.readFileSync(path.join(ROOT, 'vi/thu-vien-mau/index.html'), 'utf8');
    const expectedFiles = [
      '01-flatrack-40ft-spreader.svg', '02-h-beam-4pt-container.svg', '03-transformer-65t-frame.svg',
      '04-steel-pipe-14m-basket.svg', '05-sts-40ft-telescopic.svg', '06-container-20ft-dunnage.svg',
      '07-pressure-vessel-42t.svg', '08-wooden-crate-12t-web.svg'
    ];
    for (const f of expectedFiles) {
      expect(fs.existsSync(path.join(ROOT, 'public/images/sample-thumbs', f)), `Missing ${f}`).toBe(true);
      expect(enHtml).toContain(`/images/sample-thumbs/${f}`);
      expect(viHtml).toContain(`/images/sample-thumbs/${f}`);
    }
  });

  it('3. Uses unified fixed-width segmented navigation, visible visit counter, and "Vào Không Gian Giả Lập" CTA on all 14 pages', () => {
    for (const rel of ALL_14_PUBLIC_HTML) {
      const html = fs.readFileSync(path.join(ROOT, rel), 'utf8');
      expect(html, `${rel} missing nav-segmented`).toContain('nav-links nav-segmented');
      expect(html, `${rel} missing data-visit-count`).toContain('data-visit-count');
      expect(html, `${rel} missing public_visit_badge.js`).toContain('public_visit_badge.js');
      if (rel.startsWith('vi/')) {
        expect(html, `${rel} still says Xưởng 3D`).not.toContain('Xưởng 3D');
        expect(html, `${rel} missing Vào Không Gian Giả Lập`).toContain('Vào Không Gian Giả Lập');
      } else {
        expect(html, `${rel} missing Enter Simulation Space`).toContain('Enter Simulation Space');
      }
    }
  });

  it('4. Sets default preset SWL to 12t (lower) / 25t (upper) strictly as SWL (MBL = SWL × SF, never premature rupture)', () => {
    expect(slingSafetyFactor('chain')).toBe(4);
    expect(slingSafetyFactor('wire')).toBe(5);
    expect(slingSafetyFactor('web')).toBe(7);

    const mockDoc = { getElementById: () => null };
    globalThis.document = mockDoc;
    const state = {
      weight: 24,
      beamType: 'spreader',
      slingType: 'chain',
      lugs: [{}, {}, {}, {}],
      gear: {
        legs: [{}, {}, {}, {}],
        uppers: [{}, {}, {}, {}],
        hangers: [{}, {}],
        shackles: [{}, {}, {}, {}],
        beam: {},
        hook: {}
      }
    };
    const res = autoSizeGearForLoad(24, { betaWorstDeg: 40, useDefaultPresetSwl: true }, {
      state,
      activeUpperIndexes: () => [0, 1]
    });
    expect(res.wllLeg).toBe(12);
    expect(res.wllUpper).toBe(25);
    expect(state.wllPerLeg).toBe(12);
    expect(state.gear.legs[0].swlT).toBe(12);
    expect(state.gear.legs[0].mblT).toBe(48); // SF 4:1, not 12t!
    expect(state.gear.uppers[0].swlT).toBe(25);
    expect(state.gear.uppers[0].mblT).toBe(100); // SF 4:1, not 25t!
    const lowSpec = resolveSling(state.gear.legs[0], { globalType: 'chain' });
    const upSpec = resolveSling(state.gear.uppers[0], { globalType: 'chain' });
    expect(lowSpec.sf).toBe(4);
    expect(upSpec.sf).toBe(4);
    expect(lowSpec.warnings).toHaveLength(0);
    expect(upSpec.warnings).toHaveLength(0);
  });
});
