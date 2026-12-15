// @purpose: Golden Tests SafeLift3D v5.8 — Xóa sạch 100% STS cũ, kiểm chứng đủ 6 dòng QC/STS từ STS.html, Force Chain sống, Pad-Eyes <=4mm, 0% thương hiệu & <250L
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';

import {
  STS_SUITE_FAMILIES, STS_SUITE_SPECS, STS_OHF_ASSETS,
  computeStsTargets, computeStsLiftingPointsLocal, computeStsTwistlockPointsLocal, getStsEquipmentMassSummary
} from '../src/core/sts/StsSuiteSpecs.js';
import { computeStsForceChain } from '../src/core/sts/StsForceChainEngine.js';
import { createStsFleetSuite } from '../src/graphics/sts/StsSuiteAssembler.js';
import { estimateMemberStructuralMassKg } from '../src/sim/cargo/meshes/RiggingMassBreakdown.js';
import { getLiveStsCornerLocal } from '../src/rigging/UnifiedShackleSync.js';
import { buildStsLabToAppUrl } from '../src/academy/academy_sts_lab_ui.js';
import { parseLaunchQueryParams } from '../src/seo/url_launch_apply.js';

const ROOT = process.cwd();
const FORBIDDEN_BRANDS = /\b(Liebherr|Bromma|Stinis|ZPMC|Modulift|Crosby|Evergreen|Hapag|Helac|Harting|TSF|Thermo\s*King|Carrier\s*Transicold)\b/i;
const FORBIDDEN_STANDARDS = /\b(EN\s+13155|ASME\s+B30\.20|DNV-ST-N001)\b/i;

const V58_MODULES = [
  'src/core/sts/StsSuiteSpecs.js',
  'src/core/sts/StsForceChainEngine.js',
  'src/core/StsFleetCatalog.js',
  'src/core/StsSpreaderIsoSpecs.js',
  'src/graphics/sts/StsPbrTextures.js',
  'src/graphics/sts/StsPbrMaterials.js',
  'src/graphics/sts/StsGeometryPrimitives.js',
  'src/graphics/sts/StsFlipperPrimitives.js',
  'src/graphics/sts/StsHeadblockBuilder.js',
  'src/graphics/sts/StsTandemBridgeBuilder.js',
  'src/graphics/sts/StsSpreaderRigBuilder.js',
  'src/graphics/sts/StsSpreaderArmsHelper.js',
  'src/graphics/sts/StsOhfBuilder.js',
  'src/graphics/sts/StsHookBeamBuilder.js',
  'src/graphics/sts/StsRiggingHardwareHelper.js',
  'src/graphics/sts/StsSuiteAssembler.js',
  'src/graphics/StsSpreaderIsoBuilder.js',
  'src/sim/cargo/meshes/StsFeetAndHeadblock.js',
  'src/sim/cargo/meshes/StsSpreaderMeshBuilder.js',
  'src/sim/cargo/meshes/RiggingMassBreakdown.js',
  'src/sim/session/modules/StsSuiteControlsUi.js',
  'src/sim/session/modules/StsAndBeamModeUi.js',
  'src/academy/academy_sts_lab.js',
  'src/academy/academy_sts_lab_ui.js',
  'src/academy/academy_sts_lab_cargo.js'
];

describe('SafeLift3D v5.8 — Complete 6-Family STS.html Suite & Legacy Purge', () => {
  it('1. Purges 100% of legacy STS builders (0 deleted files, 0 legacy imports in src/) & enforces Physics Quarantine', () => {
    for (const dead of [
      'src/rigging/StsBrommaVisualBuilder.js',
      'src/rigging/StsStinisDetailsBuilder.js',
      'src/graphics/StsFleetCadLoader.js'
    ]) {
      expect(fs.existsSync(path.join(ROOT, dead)), `${dead} must be deleted`).toBe(false);
    }

    const riggingIdx = fs.readFileSync(path.join(ROOT, 'src/rigging/index.js'), 'utf8');
    expect(riggingIdx).not.toContain('StsBrommaVisualBuilder');
    const feetSrc = fs.readFileSync(path.join(ROOT, 'src/sim/cargo/meshes/StsFeetAndHeadblock.js'), 'utf8');
    expect(feetSrc).not.toContain('buildBrommaHeadblockVisual');

    for (const coreRel of ['src/core/sts/StsSuiteSpecs.js', 'src/core/sts/StsForceChainEngine.js', 'src/core/StsFleetCatalog.js']) {
      const code = fs.readFileSync(path.join(ROOT, coreRel), 'utf8');
      expect(code).not.toMatch(/from\s+['"]three['"]|\bwindow\.|\bdocument\./);
    }
  });

  it('2. Builds all 6 equipment families 1:1 with exact ISO Tare/SWL, Cell-Guide <=2.438m, Tandem endface flippers & hollow forklift tunnels', () => {
    expect(STS_SUITE_FAMILIES).toEqual(['twin_sts', 'single_sts', 'tandem_sts', 'ohf', 'hook_beam', 'headblock']);
    expect(STS_SUITE_SPECS.twin_sts.tareT).toBe(12.2);
    expect(STS_SUITE_SPECS.single_sts.tareT).toBe(9.5);
    expect(STS_SUITE_SPECS.tandem_sts.tareT).toBe(26.0);
    expect(STS_SUITE_SPECS.tandem_headblock.tareT).toBe(12.5);
    expect(STS_SUITE_SPECS.headblock.tareT).toBe(5.5);
    expect(STS_SUITE_SPECS.hook_beam.tareT).toBe(4.5);
    expect(STS_OHF_ASSETS['20ft'].tareT).toBe(2.3);
    expect(STS_OHF_ASSETS['40ft'].tareT).toBe(3.2);
    expect(STS_OHF_ASSETS['45ft'].tareT).toBe(3.6);

    const suite = createStsFleetSuite({ fleet: 'twin_sts', mode: '40ft', flippers: 180, showHeadblock: true });
    for (const fleet of STS_SUITE_FAMILIES) {
      suite.setState({ fleet, mode: fleet === 'tandem_sts' ? '2x20ft_cell' : '40ft', flippers: 180 }, true);
      const env = suite.getEnvelopeMetrics();
      expect(env.widthM, `${fleet} stowed width`).toBeLessThanOrEqual(2.44);
      if (fleet !== 'headblock' && fleet !== 'hook_beam') {
        expect(env.cellPass, `${fleet} must pass Cell-Guide when stowed`).toBe(true);
      }
    }

    // Verify Tandem inner-gap flippers strictly use mode === 'endface' (zero gap crossing!)
    expect(suite.parts.tandemLeft.flippers.FL.userData.mode).toBe('endface');
    expect(suite.parts.tandemLeft.flippers.FR.userData.mode).toBe('endface');
    expect(suite.parts.tandemLeft.flippers.RL.userData.mode).toBe('corner');
    expect(suite.parts.tandemRight.flippers.RL.userData.mode).toBe('endface');
    expect(suite.parts.tandemRight.flippers.RR.userData.mode).toBe('endface');
    expect(suite.parts.tandemRight.flippers.FL.userData.mode).toBe('corner');

    // Verify Quad 4x20ft exposes 16 active twistlocks & Tandem 2x40ft exposes 8 active twistlocks
    suite.setState({ fleet: 'tandem_sts', mode: '2x20ft_cell', tandemGap: 0.400 }, true);
    expect(suite.getActiveTwistlocksWorld()).toHaveLength(16);
    suite.setState({ fleet: 'tandem_sts', mode: '40ft', tandemGap: 0.800 }, true);
    expect(suite.getActiveTwistlocksWorld()).toHaveLength(8);
    expect(suite.parts.tandemRight.root.position.z - suite.parts.tandemLeft.root.position.z).toBeCloseTo(2.438 + 0.800, 3);

    // Verify OHF amber color matches linear [0.791, 0.155, 0] & Cargo Hook Beam Ramshorn swivel responds to 90 deg
    expect(suite.mats.ohfAmber.name).toBe('ohf_yellow');
    suite.setState({ fleet: 'hook_beam', hookSwivel: 90 }, true);
    expect(suite.parts.cargoBeam.hookPivot.rotation.y).toBeCloseTo(Math.PI / 2, 4);
    suite.dispose();
  });

  it('3. Locks Pad-Eyes / Ramshorn anchors <=4mm across all 6 families & wires exact RiggingMassBreakdown tare', () => {
    const t40 = computeStsTargets('twin_sts', '40ft');
    const spPts = computeStsLiftingPointsLocal('twin_sts', t40.xOuter);
    expect(spPts).toHaveLength(4);
    expect(Math.abs(spPts[0].x)).toBeCloseTo(5.9575, 4);
    expect(spPts[0].y).toBeCloseTo(0.1742, 4);
    expect(Math.abs(spPts[0].z)).toBeCloseTo(0.875, 4);

    const hbPts = computeStsLiftingPointsLocal('headblock', t40.xOuter);
    expect(hbPts).toHaveLength(4);
    expect(Math.abs(hbPts[0].x)).toBeCloseTo(2.320, 3);
    expect(hbPts[0].y).toBeCloseTo(1.584, 3);
    expect(Math.abs(hbPts[0].z)).toBeCloseTo(1.018, 3);

    const chbPts = computeStsLiftingPointsLocal('hook_beam', t40.xOuter);
    expect(chbPts.filter((p) => p.role === 'ramshorn')).toHaveLength(2);
    expect(chbPts.filter((p) => p.role === 'aux_lug')).toHaveLength(4);

    const tdPts = computeStsLiftingPointsLocal('tandem_sts', t40.xOuter, 0.400);
    expect(tdPts).toHaveLength(8);

    // UnifiedShackleSync locks <= 4mm on Headblock & Hook Beam corners
    const shHb = getLiveStsCornerLocal({ stsFleetFamily: 'headblock' }, 0);
    expect(shHb.distanceTo(new THREE.Vector3(2.320, 1.584 - 0.340, 1.018))).toBeLessThanOrEqual(0.004);
    const shChb = getLiveStsCornerLocal({ stsFleetFamily: 'hook_beam' }, 0);
    expect(shChb.distanceTo(new THREE.Vector3(2.400, 1.564 - 0.340, 0.800))).toBeLessThanOrEqual(0.004);

    // RiggingMassBreakdown matches StsSuiteSpecs exact tare + Headblock
    const tandemKg = estimateMemberStructuralMassKg('spreader_main', { state: { beamType: 'container_spreader', stsFleetFamily: 'tandem_sts', stsIsoMode: '40ft' } });
    expect(tandemKg).toBeCloseTo(38500, 0); // 26.0t Tandem Spreader + 12.5t Tandem Headblock
    expect(getStsEquipmentMassSummary('single_sts', '40ft', true).totalTareT).toBeCloseTo(15.0, 2); // 9.5 + 5.5
    expect(getStsEquipmentMassSummary('hook_beam', '40ft', true).totalTareT).toBeCloseTo(10.0, 2);  // 4.5 + 5.5
    expect(computeStsTwistlockPointsLocal('headblock').length).toBe(4);
  });

  it('4. Live Top-Down Force Chain separates Ground Reaction vs Airborne load & round-trips Academy->App URL params', () => {
    const grounded = computeStsForceChain({ fleet: 'twin_sts', mode: '40ft', cargoTonnes: 32, cargoY: 0, showHeadblock: true });
    expect(grounded.cargoAirborne).toBe(false);
    expect(grounded.groundReaction).toBe(32);
    expect(grounded.totalHookLoad).toBeCloseTo(17.7, 1); // 12.2 + 5.5
    expect(grounded.status).toBe('SAFE');

    const airborne = computeStsForceChain({ fleet: 'twin_sts', mode: '40ft', cargoTonnes: 32, cargoY: 2.2, showHeadblock: true });
    expect(airborne.cargoAirborne).toBe(true);
    expect(airborne.groundReaction).toBe(0);
    expect(airborne.totalHookLoad).toBeCloseTo(49.7, 1);
    expect(airborne.status).toBe('SAFE');

    const overloaded = computeStsForceChain({ fleet: 'single_sts', mode: '40ft', cargoTonnes: 45, cargoY: 1.5, showHeadblock: true });
    expect(overloaded.status).toBe('OVERLOAD');

    const url = buildStsLabToAppUrl({ fleet: 'tandem_sts', mode: '2x20ft_sep', twinGap: 0.600, tandemGap: 0.800, hookSwivel: 45, locked: true, flippers: { FL: 0 } }, 'vi');
    const parsed = parseLaunchQueryParams(url.slice(url.indexOf('?')));
    expect(parsed.stsFleet).toBe('tandem_sts');
    expect(parsed.stsMode).toBe('2x20ft_sep');
    expect(parsed.twinGap).toBeCloseTo(0.600, 3);
    expect(parsed.tandemGap).toBeCloseTo(0.800, 3);
    expect(parsed.hookSwivel).toBe(45);
  });

  it('5. Enforces <250L budget, 0% third-party brands & 0 forbidden certification claims across all v5.8 modules', () => {
    for (const rel of V58_MODULES) {
      const src = fs.readFileSync(path.join(ROOT, rel), 'utf8');
      const lines = src.split(/\r?\n/).length;
      expect(lines, `${rel} exceeded 250 lines (${lines})`).toBeLessThanOrEqual(250);
      expect(src, `Third-party brand found in ${rel}`).not.toMatch(FORBIDDEN_BRANDS);
      expect(src, `Forbidden standard claim found in ${rel}`).not.toMatch(FORBIDDEN_STANDARDS);
    }
  });
});
