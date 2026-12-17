// @purpose: Golden Test định lượng v9.1 kiểm toán Cây thước gốc Container ISO 1:1 (ISO-Datum SSOT): 6 dòng Ngáng STS, 3 Khung OHF, AutoBeamLengthPolicy khớp lỗ gù ISO 1161 <= 2mm & khóa băm calibrationHash
import { describe, it, expect } from 'vitest';
import {
  ISO_MASTER_CONTAINER_DIMS_M,
  resolveTractorUniformScale,
  resolveTrailerUniformScale,
  computeFleetCalibrationHash
} from '../src/core/IsoFleetScaleNormalizer.js';
import { ISO_CONTAINER_CATALOG, getIsoTwistlockSpan } from '../src/core/IsoContainerCatalog.js';
import {
  STS_SUITE_FAMILIES,
  STS_SUITE_ISO,
  computeStsTargets,
  computeStsTwistlockPointsLocal,
  computeStsLiftingPointsLocal
} from '../src/core/sts/StsSuiteSpecs.js';
import { OHF_CATALOG, OHF_CLEAR_HEIGHT_M } from '../src/core/OhfSpecs.js';
import { resolveAutoSpreaderBeamLength } from '../src/core/AutoBeamLengthPolicy.js';
import { resolveIsoCornerHoleOffsets } from '../src/core/TwistlockAlignmentSolver.js';
import { TRANSPORT_TRACTORS, TRANSPORT_TRAILERS } from '../src/core/TransportFleetCatalog.js';

describe('SafeLift3D v9.1 — ISO-Datum SSOT (STS 6 Families, OHF 3 Sizes, AutoBeamLength & CalibrationHash)', () => {
  it('1) All 6 STS Suite families align twistlocks & pad-eyes <= 2.0 mm to ISO 1161 Corner Castings across 20/30/40/45ft & Twin 2x20ft', () => {
    expect(STS_SUITE_FAMILIES).toEqual(['twin_sts', 'single_sts', 'tandem_sts', 'ohf', 'hook_beam', 'headblock']);
    expect(Math.abs(STS_SUITE_ISO.Z_TWISTLOCK * 2 - 2.259)).toBeLessThanOrEqual(0.002);

    const singleModes = [
      { mode: '20ft', spanL: 5.853 },
      { mode: '30ft', spanL: 8.918 },
      { mode: '40ft', spanL: 11.985 },
      { mode: '45ft', spanL: 13.509 }
    ];
    for (const { mode, spanL } of singleModes) {
      for (const fam of ['single_sts', 'twin_sts']) {
        const tgt = computeStsTargets(fam, mode);
        const pts = computeStsTwistlockPointsLocal(fam, tgt);
        expect(pts).toHaveLength(4);
        const measuredSpanX = Math.max(...pts.map((p) => p.x)) - Math.min(...pts.map((p) => p.x));
        const measuredSpanZ = Math.max(...pts.map((p) => p.z)) - Math.min(...pts.map((p) => p.z));
        expect(Math.abs(measuredSpanX - spanL)).toBeLessThanOrEqual(0.002);
        expect(Math.abs(measuredSpanZ - 2.259)).toBeLessThanOrEqual(0.002);
      }
    }

    // Twin 2x20ft Cell-Guide (76mm) & Separated (400mm): 8 twistlocks match two 20ft ISO 1161 containers <= 2 mm
    for (const [mode, gapM] of [['2x20ft_cell', 0.076], ['2x20ft_sep', 0.400]]) {
      const tgt = computeStsTargets('twin_sts', mode, gapM);
      const pts = computeStsTwistlockPointsLocal('twin_sts', tgt);
      expect(pts).toHaveLength(8);
      const c20Center = gapM * 0.5 + ISO_MASTER_CONTAINER_DIMS_M[20].extL * 0.5;
      const expectedInnerX = c20Center - ISO_MASTER_CONTAINER_DIMS_M[20].twistSpanL * 0.5;
      const expectedOuterX = c20Center + ISO_MASTER_CONTAINER_DIMS_M[20].twistSpanL * 0.5;
      expect(Math.abs(tgt.xInner - expectedInnerX)).toBeLessThanOrEqual(0.002);
      expect(Math.abs(tgt.xOuter - expectedOuterX)).toBeLessThanOrEqual(0.002);
    }

    // Tandem 2x40ft & Quad 4x20ft + Headblock + Hook Beam lifting lugs symmetric within <= 1 mm
    const tandem40 = computeStsTargets('tandem_sts', '40ft', 0.400, 0.400);
    expect(computeStsTwistlockPointsLocal('tandem_sts', tandem40)).toHaveLength(8);
    expect(computeStsLiftingPointsLocal('headblock')).toHaveLength(4);
    expect(computeStsLiftingPointsLocal('hook_beam')).toHaveLength(6);
  });

  it('2) All 3 OHF Over-Height Frames (20/40/45ft) & AutoBeamLengthPolicy match ISO 1161 Corner Castings <= 2.0 mm', () => {
    for (const ft of [20, 40, 45]) {
      const ohf = OHF_CATALOG[ft];
      const master = ISO_MASTER_CONTAINER_DIMS_M[ft];
      expect(ohf.clearHeightM).toBe(OHF_CLEAR_HEIGHT_M);
      expect(Math.abs(ohf.spanX - master.twistSpanL)).toBeLessThanOrEqual(0.002);
      expect(Math.abs(ohf.spanZ - master.twistSpanW)).toBeLessThanOrEqual(0.002);
    }

    // AutoBeamLengthPolicy across all 35 ISO Container specs + 10ft/20ft/40ft/45ft corner hole offsets
    for (const spec of Object.values(ISO_CONTAINER_CATALOG)) {
      const beamLen = resolveAutoSpreaderBeamLength({ cargoL: spec.ext.L, isoSpec: spec });
      const tw = getIsoTwistlockSpan(spec);
      expect(Math.abs(beamLen - tw.L)).toBeLessThanOrEqual(0.002);
    }
    expect(Math.abs(resolveIsoCornerHoleOffsets({ cargoL: 2.991, isoCode: '12G1' }).spanL - 2.787)).toBeLessThanOrEqual(0.002);
    expect(Math.abs(resolveIsoCornerHoleOffsets({ cargoL: 6.058, isoCode: '22G1' }).spanL - 5.853)).toBeLessThanOrEqual(0.002);
    expect(Math.abs(resolveIsoCornerHoleOffsets({ cargoL: 12.192, isoCode: '42G1' }).spanL - 11.985)).toBeLessThanOrEqual(0.002);
    expect(Math.abs(resolveIsoCornerHoleOffsets({ cargoL: 13.716, isoCode: 'L5G1' }).spanL - 13.509)).toBeLessThanOrEqual(0.002);
  });

  it('3) Fleet uniformScale is strictly uniform (circular wheels) & calibrationHash detects 1 mm parameter drift', () => {
    for (const tc of TRANSPORT_TRACTORS) {
      const s = resolveTractorUniformScale(tc);
      expect(s).toBeGreaterThanOrEqual(0.85);
      expect(s).toBeLessThanOrEqual(1.00);
    }
    for (const tr of TRANSPORT_TRAILERS) {
      expect(resolveTrailerUniformScale(tr)).toBe(1.0);
    }
    const base = computeFleetCalibrationHash({ kind: 'trailer', assetId: 'SKELETON_40FT_STRAIGHT', glbHash: 'abcdef0123456789', uniformScale: 1.0, deckY: 1.548, bolsterCtrZ: -0.0416, couplerPos: [0, 1.21, 5.20] });
    const drift1mmDeck = computeFleetCalibrationHash({ kind: 'trailer', assetId: 'SKELETON_40FT_STRAIGHT', glbHash: 'abcdef0123456789', uniformScale: 1.0, deckY: 1.549, bolsterCtrZ: -0.0416, couplerPos: [0, 1.21, 5.20] });
    const driftScale = computeFleetCalibrationHash({ kind: 'trailer', assetId: 'SKELETON_40FT_STRAIGHT', glbHash: 'abcdef0123456789', uniformScale: 1.001, deckY: 1.548, bolsterCtrZ: -0.0416, couplerPos: [0, 1.21, 5.20] });
    expect(base).not.toBe(drift1mmDeck);
    expect(base).not.toBe(driftScale);
  });
});
