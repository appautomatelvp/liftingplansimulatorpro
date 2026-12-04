// @purpose: Bộ kiểm thử tự động toàn diện SafeLift3D 3.2 (10 Họ · 35 mã ISO · 46 .glb v8.0, khóa cứng ISO 668, Pallet-Wide 2.5m/2.438m, bạt động 28U1, Hard-Top, bảo vệ thân bồn Tank 22T8/42T6, Knowledge Hub 3D)
import fs from 'node:fs';
import path from 'node:path';
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';

import {
  ISO_FAMILIES,
  ISO_CONTAINER_CATALOG,
  ISO_CODE_LIST,
  getIsoContainerSpec,
  getIsoTwistlockSpan,
  resolveIsoSpecFromState,
  resolveContainerGlbUrl,
  listAll46GlbUrls,
  buildIsoLibraryPresets
} from '../src/core/IsoContainerCatalog.js';
import { auditAllContainerGlbs } from '../scripts/audit-container-glbs.mjs';
import { computeDynamicTarpVertexY, buildOpenTopDynamicTarpGroup } from '../src/sim/cargo/meshes/OpenTopDynamicTarpMesh.js';
import {
  CONTAINER_PAINT_SWATCHES,
  computeRelativeLuminance,
  computeContrastRatio,
  resolveContrastInkHex,
  applyContainerPaintAndContrast
} from '../src/graphics/ContainerPaintAndContrast.js';
import { stripContainerWeathering, withGlbCacheBust } from '../src/graphics/IsoContainerGlbLoader.js';
import { setFlatRackEndWallsProgress, syncOpenTopRoofBows } from '../src/graphics/FlatRackWallAnimator.js';
import { sealSolidCargoShell } from '../src/graphics/SolidShellSealer.js';
import { getIsoFamilyProfile, getProjectCargoProfile } from '../src/academy/academy_cargo_profiles.js';
import { parseLaunchQueryParams } from '../src/seo/url_launch_apply.js';
import {
  getSmartPaletteForContainer,
  isColorAllowedForContext,
  resolveSmartColorForContext
} from '../src/graphics/SmartContainerColorPolicy.js';
import { buildAcademyTo3dUrl, renderVariantButtonsHtml } from '../src/academy/academy_3d_viewer_ui.js';
import { renderCargoCardHtml } from '../src/academy/academy_renderer.js';
import { CARGO_STANDARDS_ITEMS, ISO_CARGO_STANDARDS } from '../src/academy/cargo_standards_data.js';
import { makePlanSnapshot, parsePlanSnapshot } from '../src/saas/plan_snapshot.js';

const ROOT = path.resolve(process.cwd());

describe('SafeLift3D 3.2 — Global ISO 668/6346 35-Code / 46-GLB Library & Physics Sync', () => {
  it('audits all 46 .glb files on disk: exact geometry, minY=0, X long-axis, 46/46 catalog match & 0% third-party brands', () => {
    const urls = listAll46GlbUrls();
    expect(urls).toHaveLength(46);
    for (const url of urls) {
      const fullPath = path.join(ROOT, 'public', url.replace(/^\//, ''));
      expect(fs.existsSync(fullPath), `Missing GLB: ${url}`).toBe(true);
    }

    const res = auditAllContainerGlbs();
    expect(res.count).toBe(46);
    expect(res.isoCodeCount).toBe(35);
    expect(res.missingInDisk).toEqual([]);
    expect(res.unmappedOnDisk).toEqual([]);
    expect(res.brandLeaks).toEqual([]);
    for (const item of res.report) {
      expect(item.longAxis).toBe('X');
      expect(Math.abs(item.minY)).toBeLessThanOrEqual(0.01);
    }
  });

  it('provides Single Source of Truth for 10 families · 35 ISO codes, native 42R1, Pallet-Wide 2.5m/2.438m, 45ft dual twistlocks & Hard-Top/28U1 variants', () => {
    expect(ISO_FAMILIES).toHaveLength(10);
    expect(ISO_CODE_LIST).toHaveLength(35);
    expect(buildIsoLibraryPresets()).toHaveLength(35);

    // Native 42R1 & L5R1 Reefers
    expect(ISO_CONTAINER_CATALOG['42R1'].ext).toEqual({ L: 12.192, W: 2.438, H: 2.591 });
    expect(ISO_CONTAINER_CATALOG['42R1'].variants.default).toContain('container_42R1_40ft_Reefer_Standard.glb');
    expect(ISO_CONTAINER_CATALOG['L5R1'].ext).toEqual({ L: 13.716, W: 2.438, H: 2.896 });
    expect(ISO_CONTAINER_CATALOG['L5R1'].twistlockSpans).toEqual([11.985, 13.509]);

    // Offshore 12G1, Half-Height 28U1, Platforms 29P0/42P0, Flat Racks v8 deckTopY
    expect(ISO_CONTAINER_CATALOG['12G1'].ext).toEqual({ L: 2.991, W: 2.438, H: 2.591 });
    expect(ISO_CONTAINER_CATALOG['28U1'].ext).toEqual({ L: 6.058, W: 2.438, H: 1.295 });
    expect(ISO_CONTAINER_CATALOG['29P0'].ext).toEqual({ L: 6.058, W: 2.438, H: 0.370 });
    expect(ISO_CONTAINER_CATALOG['29P0'].deckTopY).toBeCloseTo(0.368, 3);
    expect(ISO_CONTAINER_CATALOG['42P0'].deckTopY).toBeCloseTo(0.646, 3);
    expect(ISO_CONTAINER_CATALOG['22P3'].deckTopY).toBeCloseTo(0.362, 3);
    expect(ISO_CONTAINER_CATALOG['42P3'].deckTopY).toBeCloseTo(0.620, 3);

    // Pallet-Wide 4EG1 & LEG1: outer W=2.500m vs standard ISO twistlock span W=2.438m
    for (const code of ['4EG1', 'LEG1']) {
      const sp = ISO_CONTAINER_CATALOG[code];
      expect(sp.ext.W).toBe(2.500);
      expect(getIsoTwistlockSpan(sp).W).toBe(2.438);
    }
    expect(ISO_CONTAINER_CATALOG['LEG1'].twistlockSpans).toEqual([11.985, 13.509]);

    // All 3 variant switch types + Fixed-End P1 (no collapse)
    expect(resolveContainerGlbUrl('28U1', { tarp: true })).toContain('container_28U1_20ft_HalfHeight_OpenTop_WithTarp.glb');
    expect(resolveContainerGlbUrl('28U1', { tarp: false })).toContain('container_28U1_20ft_HalfHeight_OpenTop_NoTarp.glb');
    expect(resolveContainerGlbUrl('42U6', { roofOpen: false })).toContain('container_42U6_40ft_HardTop_ClosedRoof.glb');
    expect(resolveContainerGlbUrl('42U6', { roofOpen: true })).toContain('container_42U6_40ft_HardTop_OpenRoof.glb');
    expect(resolveContainerGlbUrl('45P3', { collapsed: true })).toContain('container_45P3_40ft_FlatRack_HighCube_Collapsed.glb');
    expect(resolveContainerGlbUrl('22P1', { collapsed: true })).toContain('container_22P1_20ft_FlatRack_FixedEnd.glb');
    expect(resolveIsoSpecFromState({ cargoType: 'isotankgas' }).isoCode).toBe('22T8');
    expect(resolveIsoSpecFromState({ cargoType: 'openside40hc' }).isoCode).toBe('45G3');
  });

  it('computes dynamic Open Top & Half-Height 28U1 tarpaulin with 0mm penetration over OOG cargo', () => {
    for (const cfg of [
      { L: 6.058, W: 2.438, H: 2.591, cargoTopY: 1.95, cargoL: 3.6, cargoW: 1.8 },
      { L: 6.058, W: 2.438, H: 1.295, cargoTopY: 1.10, cargoL: 4.0, cargoW: 1.8 }
    ]) {
      for (let x = -1.8; x <= 1.8; x += 0.45) {
        for (let z = -0.9; z <= 0.9; z += 0.45) {
          expect(computeDynamicTarpVertexY(x, z, cfg)).toBeGreaterThanOrEqual(cfg.cargoTopY + 0.045 - 1e-6);
        }
      }
      const meshGroup = buildOpenTopDynamicTarpGroup(THREE, cfg);
      expect(meshGroup.name).toBe('openTopTarpaulin');
      expect(meshGroup.userData.dynamicTarpSpec.segX).toBe(40);
      expect(meshGroup.userData.dynamicTarpSpec.segZ).toBe(18);
    }
  });

  it('enforces WCAG 2.1 auto-contrast, paints ONLY Tank steel frame (protecting 22T8/42T6 white/stainless barrels) & enforces strict ISO 668 dimension lock', () => {
    expect(CONTAINER_PAINT_SWATCHES).toHaveLength(8);
    expect(resolveContrastInkHex('#F1F5F9')).toBe('#0F172A');
    expect(resolveContrastInkHex('#1B3B5F')).toBe('#F8FAFC');
    expect(computeContrastRatio('#F1F5F9', '#0F172A')).toBeGreaterThan(14);

    // Tank 22T8 / 42T6: reefer_cladding (white insulated tank shell), stainless & imdg_gas MUST NOT be painted!
    const tankRoot = new THREE.Group();
    const frameMat = new THREE.MeshStandardMaterial({ name: 'corten_paint', color: 0x334455 });
    const tankBarrelMat = new THREE.MeshStandardMaterial({ name: 'reefer_cladding', color: 0xffffff });
    const stainlessMat = new THREE.MeshStandardMaterial({ name: 'stainless', color: 0xd0d0d0 });
    const imdgMat = new THREE.MeshStandardMaterial({ name: 'imdg_gas', color: 0xee2222 });
    const stencilMat = new THREE.MeshStandardMaterial({ name: 'side_stencil', color: 0xffffff });
    [frameMat, tankBarrelMat, stainlessMat, imdgMat, stencilMat].forEach((m) => {
      tankRoot.add(new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), m));
    });

    const tankRes = applyContainerPaintAndContrast(tankRoot, '#EAB308', { category: 'tank', tankFrameOnly: true });
    expect(tankRes.inkHex).toBe('#0F172A');
    expect(frameMat.color.getHexString()).toBe('eab308');
    expect(tankBarrelMat.color.getHexString()).toBe('ffffff'); // Insulated tank shell preserved!
    expect(stainlessMat.color.getHexString()).toBe('d0d0d0');
    expect(imdgMat.color.getHexString()).toBe('ee2222');
    expect(stencilMat.color.getHexString()).toBe('0f172a');

    // Strict ISO Dimension Lock check in IsoDimensionLockHelper.js & DimensionsAndOogSteppersBinder.js
    const lockSrc = fs.readFileSync(path.join(ROOT, 'src/sim/session/presets/IsoDimensionLockHelper.js'), 'utf8');
    const binderSrc = fs.readFileSync(path.join(ROOT, 'src/sim/session/presets/DimensionsAndOogSteppersBinder.js'), 'utf8');
    expect(lockSrc).toContain('isIsoDimensionLocked');
    expect(lockSrc).toContain('iso-dim-lock-badge');
    expect(binderSrc).toContain('isIsoDimLocked');
    expect(binderSrc).toContain('syncIsoDimensionLockUi');
  });

  it('covers all 35 ISO codes in Knowledge Hub, supports 3 variant types & preserves Lazy-Load + dispose()', () => {
    const covered = new Set();
    ISO_CARGO_STANDARDS.forEach((it) => (it.isoCodes || [it.isoCode]).forEach((c) => covered.add(c)));
    for (const code of ISO_CODE_LIST) {
      expect(covered.has(code), `Knowledge Hub missing ISO code: ${code}`).toBe(true);
    }
    expect(CARGO_STANDARDS_ITEMS.length).toBeGreaterThanOrEqual(23);

    // Verify Hard-Top roof buttons & Fixed-End hidden buttons
    expect(renderVariantButtonsHtml(getIsoContainerSpec('22U6'), 'closedRoof', false)).toContain('data-ac3d-var="openRoof"');
    expect(renderVariantButtonsHtml(getIsoContainerSpec('28U1'), 'withTarp', false)).toContain('data-ac3d-var="noTarp"');
    expect(renderVariantButtonsHtml(getIsoContainerSpec('22P1'), 'default', false)).toBe('');

    const raw = makePlanSnapshot({
      cargoType: 'hardtop40', isoCode: '42U6', isoVariant: 'openRoof', containerColor: '#38BDF8',
      L: 12.192, W: 2.438, H: 2.591, weight: 24
    });
    const parsed = parsePlanSnapshot(raw);
    expect(parsed.inputs.isoCode).toBe('42U6');
    expect(parsed.inputs.isoVariant).toBe('openRoof');

    const launchUrl = buildAcademyTo3dUrl({
      mode: 'iso', isoCode: '42P3', variant: 'erected', color: '#EAB308',
      weight: 32, oogEnabled: true, oogL: 9.5, oogW: 3.1, oogH: 2.4
    });
    expect(launchUrl).toContain('iso=42P3');
    expect(launchUrl).toContain('load=32.0');
    expect(launchUrl).toContain('oogL=9.50');
    const parsedLaunch = parseLaunchQueryParams(launchUrl.split('?')[1]);
    expect(parsedLaunch.iso).toBe('42P3');
    expect(parsedLaunch.load).toBe(32);
    expect(parsedLaunch.oogL).toBe(9.5);

    const projUrl = buildAcademyTo3dUrl({ mode: 'project', projectId: 'transformer', L: 6.4, W: 3.2, H: 3.5, weight: 88 });
    expect(projUrl).toContain('cargo=transformer');
    expect(projUrl).toContain('L=6.40');
    expect(projUrl).toContain('load=88.0');

    expect(withGlbCacheBust('/models/containers/container_22R1_20ft_Reefer_Standard.glb')).toContain('?v=v8');
    expect(getIsoFamilyProfile('reefer').purpose.vi.length).toBeGreaterThan(20);
    expect(getProjectCargoProfile('transformer').specialFeatures.vi.length).toBeGreaterThan(20);

    const card = CARGO_STANDARDS_ITEMS.find((it) => it.isoCode === '4EG1');
    expect(renderCargoCardHtml(card, 'vi')).toContain('data-open-academy-3d="4EG1"');
    const projCard = CARGO_STANDARDS_ITEMS.find((it) => !it.isoCode);
    expect(renderCargoCardHtml(projCard, 'vi')).toContain('data-open-project-3d=');

    const viewerSrc = fs.readFileSync(path.join(ROOT, 'src/academy/academy_3d_viewer.js'), 'utf8');
    expect(viewerSrc).toContain("import('three')");
    expect(viewerSrc).toContain('let showCage = false;');
    expect(viewerSrc).toContain('renderer.dispose()');
    expect(viewerSrc).toContain('forceContextLoss');
  });

  it('preserves 3.1B weathering strip, Reefer thermal-white lock (incl. L5R1), active dark/light contrast & PMREM cache', () => {
    const grp = new THREE.Group();
    const dummyTex = new THREE.Texture();
    const corten = new THREE.MeshStandardMaterial({ name: 'corten_paint', color: 0x1b3b5f, map: dummyTex, roughness: 0.9 });
    grp.add(new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), corten));
    stripContainerWeathering(grp);
    expect(corten.map).toBeNull();
    expect(corten.roughness).toBeCloseTo(0.38, 2);

    const reeferPal = getSmartPaletteForContainer('reefer', 'light');
    expect(reeferPal.every((c) => c.tone === 'light' && c.allowed)).toBe(true);
    expect(isColorAllowedForContext('#8B2620', 'reefer', 'light')).toBe(false);
    expect(resolveSmartColorForContext({ category: 'reefer', currentColor: '#1B3B5F', bgMode: 'dark' })).toBe('#F1F5F9');

    const darkPal = getSmartPaletteForContainer('hardtop', 'dark');
    expect(darkPal.filter((c) => c.tone === 'dark').every((c) => !c.allowed)).toBe(true);
    expect(darkPal.filter((c) => c.tone === 'light').every((c) => c.allowed)).toBe(true);

    const envSrc = fs.readFileSync(path.join(ROOT, 'src/graphics/EnvironmentManager.js'), 'utf8');
    expect(envSrc).toContain('_proceduralEnvCache');

    // 3.2C: SolidShellSealer skips ISO GLB containers (fixes 22R1/45R1 black face), FlatRack pivot fold & Open Top Roof_Bows auto-hide
    const isoReeferGrp = new THREE.Group();
    isoReeferGrp.userData = { isoSpec: getIsoContainerSpec('22R1') };
    sealSolidCargoShell(THREE, isoReeferGrp, 'reefer20', { L: 6.058, W: 2.438, H: 2.591 });
    expect(isoReeferGrp.children.some((c) => c.userData?.isSolidSealCore)).toBe(false);
    const frGrp = new THREE.Group();
    const frontPivot = new THREE.Group(); frontPivot.name = 'EndWall_Front_Pivot';
    const rearPivot = new THREE.Group(); rearPivot.name = 'EndWall_Rear_Pivot';
    frGrp.add(frontPivot, rearPivot);
    expect(setFlatRackEndWallsProgress(frGrp, 1)).toBe(true);
    expect(frontPivot.rotation.z).toBeCloseTo(Math.PI / 2, 4);
    expect(rearPivot.rotation.z).toBeCloseTo(-Math.PI / 2, 4);
    const otGrp = new THREE.Group();
    const bows = new THREE.Mesh(new THREE.BoxGeometry(1, 0.1, 2)); bows.name = 'Roof_Bows';
    otGrp.add(bows);
    expect(syncOpenTopRoofBows(otGrp, { showRoofBows: true, overHeight: false }).visible).toBe(true);
    expect(syncOpenTopRoofBows(otGrp, { showRoofBows: true, overHeight: true }).visible).toBe(false);
    expect(bows.visible).toBe(false);
  });
});
