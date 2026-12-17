// @purpose: Golden Test kiểm chứng 4 công cụ tính nhanh SEO miễn phí khớp chuẩn lõi [LOCKED] và hàm tạo/đọc tham số mở Xưởng 3D
import { describe, it, expect } from 'vitest';
import {
  calcSlingTensionTool,
  lookupRiggingWllTool,
  calcGroundPressureTool,
  calcCogAsymmetricTool,
  buildLaunch3dUrl,
  parseLaunch3dParams
} from '../src/seo/mini_tools_engine.js';
import { lafOf } from '../src/core/standards/slingAngle.js';

describe('SEO Free Mini-Tools Engine (backed by Engineering Reference core)', () => {
  it('calculates sling tension matching exact geometric LAF and flags caution angles < 30 deg', () => {
    const safe = calcSlingTensionTool({ loadT: 20, legs: 2, angleDeg: 60, kDyn: 1.1, slingWllT: 18 });
    expect(safe.laf).toBeCloseTo(lafOf(60), 2);
    expect(safe.legTensionT).toBeCloseTo(10 * 1.1 * lafOf(60), 1);
    expect(safe.status).toBe('SAFE');

    const badAngle = calcSlingTensionTool({ loadT: 20, legs: 2, angleDeg: 25, kDyn: 1.1, slingWllT: 50 });
    expect(badAngle.status).toBe('FAIL');
  });

  it('looks up WLL for wire rope, G80 chain, blocked G30 chain, webbing sling, and side-loaded shackle', () => {
    const wire = lookupRiggingWllTool({ category: 'wire', sizeMm: 26, grade: '1960', parts: 1 });
    expect(wire.wllT).toBeGreaterThan(7);
    expect(wire.mblT).toBeCloseTo(wire.wllT * 5, 0);

    const g80 = lookupRiggingWllTool({ category: 'chain', sizeMm: 16, grade: 'g80' });
    expect(g80.isBlocked).toBe(false);
    expect(g80.wllT).toBeGreaterThan(7);

    const blocked = lookupRiggingWllTool({ category: 'chain', sizeMm: 16, grade: 'g30' });
    expect(blocked.isBlocked).toBe(true);
    expect(blocked.wllT).toBe(0);

    const web = lookupRiggingWllTool({ category: 'web', sizeMm: 90 });
    expect(web.wllT).toBeGreaterThan(2);

    const shackle = lookupRiggingWllTool({ category: 'shackle', sizeMm: 17, sideAngleDeg: 45 });
    expect(shackle.wllT).toBeLessThan(17);
  });

  it('evaluates outrigger ground bearing pressure against soil capacity', () => {
    const ok = calcGroundPressureTool({ outriggerLoadT: 20, matLengthM: 2, matWidthM: 2, soilKey: 'COMPACTED_GRAVEL' });
    expect(ok.pressureTPerM2).toBeCloseTo(5, 2);
    expect(ok.status).toBe('SAFE');

    const overload = calcGroundPressureTool({ outriggerLoadT: 120, matLengthM: 1, matWidthM: 1, soilKey: 'SOFT_CLAY' });
    expect(overload.status).toBe('FAIL');
  });

  it('computes 4-point asymmetric CoG load split and roundtrips /app/ launch URL params', () => {
    const centered = calcCogAsymmetricTool({ loadT: 24, lengthM: 12, widthM: 2.4, cogX: 0, cogZ: 0 });
    expect(centered.maxCornerT).toBeCloseTo(6, 2);
    expect(centered.status).toBe('SAFE');

    const shifted = calcCogAsymmetricTool({ loadT: 24, lengthM: 12, widthM: 2.4, cogX: 2.0, cogZ: 0.4 });
    expect(shifted.maxCornerT).toBeGreaterThan(8);
    expect(shifted.status).toBe('FAIL');

    const url = buildLaunch3dUrl({ fromTool: 'cog', load: 24, L: 12, W: 2.4, cogX: 1.2 });
    expect(url).toContain('/app/?');
    const parsed = parseLaunch3dParams(url.slice(url.indexOf('?')));
    expect(parsed.fromTool).toBe('cog');
    expect(parsed.loadT).toBe(24);
    expect(parsed.cogX).toBe(1.2);
  });
});
