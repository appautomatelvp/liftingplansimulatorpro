// @purpose: Bộ kiểm thử Golden Test cho SafeLift3D 3.3 (AutoBeamLengthPolicy, Khung OHF 20/40/45ft & audit 3 .glb 0% thương hiệu, Flat Rack giữ kích thước ISO phủ bì & OOG 5 chiều độc lập, Open Top OOG Cẩm nang)
import fs from 'node:fs';
import path from 'node:path';
import { describe, it, expect } from 'vitest';

import { getIsoContainerSpec } from '../src/core/IsoContainerCatalog.js';
import { resolveAutoSpreaderBeamLength } from '../src/core/AutoBeamLengthPolicy.js';
import {
  OHF_CATALOG,
  OHF_CLEAR_HEIGHT_M,
  OHF_STACK_HEIGHT_M,
  getOhfSpecForFt,
  isStsOhfActive,
  evaluateOhfClearance
} from '../src/core/OhfSpecs.js';
import { computeDeckOogBox, renderParamControlsHtml } from '../src/academy/academy_3d_param_ui.js';
import { renderSpecTableRows, buildAcademyTo3dUrl } from '../src/academy/academy_3d_viewer_ui.js';
import { parseLaunchQueryParams } from '../src/seo/url_launch_apply.js';
import { GEAR_ANATOMY_ITEMS } from '../src/academy/gear_anatomy_data.js';
import { filterAcademyItems, resolveCargoFamilyId } from '../src/academy/academy_renderer.js';
import { animateFlatRackWallBlockedBounce } from '../src/graphics/FlatRackWallAnimator.js';
import { setGroundSlopeVisualSmooth } from '../src/graphics/SmoothGroundSlope.js';
import { DEMO_CUES } from '../src/ui/demo/DemoTimelineScript.js';
import { createDemoCameraRig } from '../src/ui/demo/DemoCameraRig.js';
import * as THREE from 'three';

const ROOT = path.resolve(process.cwd());
const BANNED_BRANDS = /bromma|stinis|ram\s+spreader|kalmar|liebherr|zpmc|maersk|msc|cma\s*cgm|hapag/i;

describe('SafeLift3D 3.3 — Auto Beam Length, OHF Over-Height Frame & 5-Way OOG', () => {
  it('auto-computes exact ISO twistlock beam span (no 12m beam on 20ft) and clean modular spans for project cargo', () => {
    expect(resolveAutoSpreaderBeamLength({ cargoL: 2.991, isoSpec: getIsoContainerSpec('12G1') })).toBeCloseTo(2.787, 3);
    expect(resolveAutoSpreaderBeamLength({ cargoL: 6.058, isoSpec: getIsoContainerSpec('22U1') })).toBeCloseTo(5.853, 3);
    expect(resolveAutoSpreaderBeamLength({ cargoL: 12.192, isoSpec: getIsoContainerSpec('42P3') })).toBeCloseTo(11.985, 3);
    expect(resolveAutoSpreaderBeamLength({ cargoL: 13.716, isoSpec: getIsoContainerSpec('L5G1') })).toBeCloseTo(11.985, 3);
    // Project cargo modular rounding
    expect(resolveAutoSpreaderBeamLength({ cargoL: 2.3, spanX: 1.8 })).toBeCloseTo(2.0, 2);
    expect(resolveAutoSpreaderBeamLength({ cargoL: 10.5, spanX: 10.5 })).toBeCloseTo(10.5, 2);
  });

  it('audits all 3 OHF .glb assets on disk (0% 3rd-party brands) and validates OHF clearance & SWL math', () => {
    expect(OHF_CLEAR_HEIGHT_M).toBeCloseTo(2.000, 3);
    expect(OHF_STACK_HEIGHT_M).toBeCloseTo(2.438, 3);
    for (const ft of [20, 40, 45]) {
      const spec = getOhfSpecForFt(ft);
      expect(spec.ft).toBe(ft);
      expect(spec.swlT).toBe(50.0);
      const absPath = path.join(ROOT, 'public', spec.url.replace(/^\//, ''));
      expect(fs.existsSync(absPath)).toBe(true);
      const buf = fs.readFileSync(absPath);
      expect(buf.slice(0, 4).toString('utf8')).toBe('glTF');
      const jsonLen = buf.readUInt32LE(12);
      const jsonStr = buf.slice(20, 20 + jsonLen).toString('utf8');
      expect(BANNED_BRANDS.test(jsonStr)).toBe(false);
    }

    expect(isStsOhfActive({ beamType: 'container_spreader', stsAttachMode: 'ohf', stsTwinLift: false })).toBe(true);
    expect(isStsOhfActive({ beamType: 'container_spreader', stsAttachMode: 'ohf', stsTwinLift: true })).toBe(false);

    const safeEval = evaluateOhfClearance({ ft: 40, cargoWeightT: 32, oogTopAboveRoofM: 1.45 });
    expect(safeEval.statusLevel).toBe('safe');
    expect(safeEval.remainingClearM).toBeCloseTo(0.55, 2);

    const tooTall = evaluateOhfClearance({ ft: 40, cargoWeightT: 32, oogTopAboveRoofM: 2.15 });
    expect(tooTall.statusLevel).toBe('danger');
    expect(tooTall.clearanceOk).toBe(false);

    const tooHeavy = evaluateOhfClearance({ ft: 20, cargoWeightT: 54, oogTopAboveRoofM: 1.0 });
    expect(tooHeavy.statusLevel).toBe('danger');
    expect(tooHeavy.swlOk).toBe(false);

    expect(GEAR_ANATOMY_ITEMS.some((g) => g.id === 'ohf_frame')).toBe(true);
    expect(Object.keys(OHF_CATALOG)).toEqual(['20', '40', '45']);
  });

  it('keeps nominal ISO dimensions on collapsed Flat Rack and supports asymmetric 5-way OOG + Open Top OOG in Academy 3D', () => {
    const spec42P3 = getIsoContainerSpec('42P3');
    const htmlCollapsed = renderSpecTableRows(spec42P3, 'collapsed', false);
    // Nominal ISO 668 external H remains 2.591 m; folded height 0.648 m shown in dedicated reference row
    expect(htmlCollapsed).toContain('12.192×2.438×2.591 m');
    expect(htmlCollapsed).toContain('0.648 m');

    // Asymmetric 5-way OOG shifts crate center offsetX & offsetZ independently!
    const asym = computeDeckOogBox(spec42P3, { oogOh: 0.5, oogOwL: 0.80, oogOwR: 0.10, oogOlF: -0.40, oogOlR: -1.20 });
    expect(asym.cW).toBeCloseTo(2.438 + 0.90, 2);
    expect(asym.offsetZ).toBeCloseTo((0.10 - 0.80) * 0.5, 3);
    expect(asym.offsetX).toBeCloseTo((-0.40 - (-1.20)) * 0.5, 3);

    const urlFr = buildAcademyTo3dUrl({
      mode: 'iso', isoCode: '42P3', variant: 'erected', weight: 30,
      oogEnabled: true, oogOh: 0.5, oogOwL: 0.8, oogOwR: 0.1, oogOlF: -0.4, oogOlR: -1.2
    });
    const parsedFr = parseLaunchQueryParams(urlFr.split('?')[1]);
    expect(parsedFr.oogOwL).toBeCloseTo(0.8, 2);
    expect(parsedFr.oogOwR).toBeCloseTo(0.1, 2);
    expect(parsedFr.oogOlR).toBeCloseTo(-1.2, 2);

    // Open Top modal includes HasCargo toggle + Tarp + Roof Bows grouped right together!
    const spec22U1 = getIsoContainerSpec('22U1');
    const otHtml = renderParamControlsHtml({
      mode: 'iso', spec: spec22U1, variant: 'noTarp', showRoofBows: true,
      weight: 20, L: 6.058, W: 2.438, H: 2.591, oogEnabled: true, oogL: 4.5, oogW: 1.6, oogH: 3.1, isEn: false
    });
    expect(otHtml).toContain('data-ac3d-oog-toggle');
    expect(otHtml).toContain('data-ac3d-var="withTarp"');
    expect(otHtml).toContain('data-ac3d-bows="off"');
    expect(otHtml).toContain('data-ac3d-param="oogH"');
  });

  it('verifies SafeLift3D 3.4: 22P3 0.400m deck spec, wall bounce-back, instant 3D slope wedge, full-rig Demo framing & 10-family Academy filter', () => {
    expect(getIsoContainerSpec('22P3').collapsedH).toBeCloseTo(0.400, 3);
    expect(getIsoContainerSpec('42P3').collapsedH).toBeCloseTo(0.648, 3);

    // Blocked wall bounce-back settles upright at 0°
    const frGrp = new THREE.Group();
    const fp = new THREE.Group(); fp.name = 'EndWall_Front_Pivot';
    const rp = new THREE.Group(); rp.name = 'EndWall_Rear_Pivot';
    frGrp.add(fp, rp);
    let done = false;
    animateFlatRackWallBlockedBounce(frGrp, { durationMs: 0, onComplete: () => { done = true; } });
    expect(done).toBe(true);
    expect(fp.rotation.z).toBe(0);

    // Instant 3D DynamicSlopeWedge3D appears immediately on 3.0° tilt (zero rebuild!)
    const dg = new THREE.Group();
    const site = new THREE.Group(); site.name = 'DunnageSiteAssembly';
    dg.add(site);
    dg.userData = { lastSiteConfig: { slopeDeg: 0 }, siteProfile: { padHalfL: 6.5, padHalfW: 2.5 } };
    const slopeRes = setGroundSlopeVisualSmooth(3.0, { dunnageGroup: dg });
    expect(slopeRes.rebuiltGeometry).toBe(false);
    const wedge = dg.getObjectByName('DynamicSlopeWedge3D');
    expect(wedge?.visible).toBe(true);
    expect(wedge?.scale.y).toBeGreaterThan(0.5);

    // Demo framing: EVERY cue uses focusMode='rig' and distMult >= 1.04 + supports triggerImpactShake
    expect(DEMO_CUES.every((c) => c.focusMode === 'rig' && (c.distMult ?? 1.1) >= 1.04)).toBe(true);
    const rig = createDemoCameraRig();
    expect(typeof rig.triggerImpactShake).toBe('function');

    // Knowledge Hub Tab 2 family filter matches 3D Simulator 10 ISO families + Project Cargo
    expect(filterAcademyItems('cargo', '', 'vi', 'reefer').length).toBe(1);
    expect(filterAcademyItems('cargo', '', 'vi', 'flatrack').length).toBe(3);
    expect(filterAcademyItems('cargo', '', 'vi', 'project').length).toBe(8);
    expect(resolveCargoFamilyId({ isoCode: '22R1' })).toBe('reefer');
    expect(resolveCargoFamilyId({ id: 'transformer' })).toBe('project');
  });
});
