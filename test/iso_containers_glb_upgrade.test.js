// @purpose: Bộ kiểm thử tự động toàn diện SafeLift3D 3.1 (23 file .glb ISO 668/6346, bạt động 0mm xuyên, đổi màu sơn + tương phản WCAG 2.1, đồng bộ vật lý OOG & Knowledge Hub 3D Lazy-Load)
import fs from 'node:fs';
import path from 'node:path';
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';

import {
  ISO_CONTAINER_CATALOG,
  ISO_CODE_LIST,
  getIsoContainerSpec,
  resolveIsoSpecFromState,
  resolveContainerGlbUrl,
  listAll23GlbUrls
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
import { stripContainerWeathering } from '../src/graphics/IsoContainerGlbLoader.js';
import {
  getSmartPaletteForContainer,
  isColorAllowedForContext,
  resolveSmartColorForContext
} from '../src/graphics/SmartContainerColorPolicy.js';
import { buildAcademyTo3dUrl } from '../src/academy/academy_3d_viewer_ui.js';
import { renderCargoCardHtml } from '../src/academy/academy_renderer.js';
import { CARGO_STANDARDS_ITEMS } from '../src/academy/cargo_standards_data.js';
import { makePlanSnapshot, parsePlanSnapshot } from '../src/saas/plan_snapshot.js';

const ROOT = path.resolve(process.cwd());

describe('SafeLift3D 3.1 — ISO 668/6346 23-GLB Container Library & Physics Sync', () => {
  it('audits all 23 .glb files on disk: exact geometry, minY=0, X long-axis, and 0% third-party brands', () => {
    const urls = listAll23GlbUrls();
    expect(urls).toHaveLength(23);
    for (const url of urls) {
      const fullPath = path.join(ROOT, 'public', url.replace(/^\//, ''));
      expect(fs.existsSync(fullPath), `Missing GLB: ${url}`).toBe(true);
    }

    const res = auditAllContainerGlbs();
    expect(res.count).toBe(23);
    expect(res.brandLeaks).toEqual([]);
    for (const item of res.report) {
      expect(item.longAxis).toBe('X');
      expect(Math.abs(item.minY)).toBeLessThanOrEqual(0.01);
    }
  });

  it('provides Single Source of Truth for all 17 ISO codes (incl. 42R1 & 45R1 40ft Reefers), 45ft dual twistlocks, and backward-compatible state resolution', () => {
    expect(ISO_CODE_LIST).toHaveLength(17);
    expect(ISO_CONTAINER_CATALOG['22G1'].ext).toEqual({ L: 6.058, W: 2.438, H: 2.591 });
    expect(ISO_CONTAINER_CATALOG['45G1'].ext).toEqual({ L: 12.192, W: 2.438, H: 2.896 });
    expect(ISO_CONTAINER_CATALOG['42R1'].ext).toEqual({ L: 12.192, W: 2.438, H: 2.591 });
    expect(ISO_CONTAINER_CATALOG['45R1'].ext).toEqual({ L: 12.192, W: 2.438, H: 2.896 });
    expect(ISO_CONTAINER_CATALOG['42R1'].variants.default).toContain('container_45R1_40ft_Reefer_HighCube.glb');
    expect(ISO_CONTAINER_CATALOG['L5G1'].twistlockSpans).toEqual([11.985, 13.509]);
    expect(ISO_CONTAINER_CATALOG['L5P3'].twistlockSpans).toEqual([11.985, 13.509]);
    expect(ISO_CONTAINER_CATALOG['42P0'].deckTopY).toBeCloseTo(0.631, 3);
    expect(ISO_CONTAINER_CATALOG['42P3'].deckTopY).toBeCloseTo(0.612, 3);

    expect(resolveIsoSpecFromState({ cargoType: 'flatrack', L: 12.192, H: 2.591 }).isoCode).toBe('42P3');
    expect(resolveIsoSpecFromState({ cargoType: 'flatrack20', L: 6.058, H: 2.591 }).isoCode).toBe('22P3');
    expect(resolveIsoSpecFromState({ cargoType: 'container', L: 6.058, H: 2.591 }).isoCode).toBe('22G1');
    expect(resolveIsoSpecFromState({ cargoType: 'iso40', L: 12.192, H: 2.896 }).isoCode).toBe('45G1');
    expect(resolveIsoSpecFromState({ cargoType: 'reefer', L: 12.192, H: 2.896 }).isoCode).toBe('45R1');
    expect(resolveIsoSpecFromState({ cargoType: 'reefer', L: 12.192, H: 2.591 }).isoCode).toBe('42R1');
    expect(resolveIsoSpecFromState({ cargoType: 'reefer40', L: 12.192, H: 2.591 }).isoCode).toBe('42R1');
    expect(resolveIsoSpecFromState({ cargoType: 'opentop', L: 6.058, H: 2.591 }).isoCode).toBe('22U1');
    expect(resolveIsoSpecFromState({ cargoType: 'isotank' }).isoCode).toBe('22T6');
    expect(resolveIsoSpecFromState({ cargoType: 'platform' }).isoCode).toBe('42P0');

    expect(resolveContainerGlbUrl('42U1', { tarp: true })).toContain('container_42U1_40ft_OpenTop_Standard_WithTarp.glb');
    expect(resolveContainerGlbUrl('42U1', { tarp: false })).toContain('container_42U1_40ft_OpenTop_Standard_NoTarp.glb');
    expect(resolveContainerGlbUrl('45P3', { collapsed: false })).toContain('container_45P3_40ft_FlatRack_HighCube_Erected.glb');
    expect(resolveContainerGlbUrl('45P3', { collapsed: true })).toContain('container_45P3_40ft_FlatRack_HighCube_Collapsed.glb');
  });

  it('computes dynamic Open Top tarpaulin vertices with 0mm penetration over over-height OOG cargo', () => {
    const spec = {
      L: 6.058, W: 2.438, H: 2.591,
      cargoTopY: 1.95, cargoL: 3.6, cargoW: 1.8, cargoOffsetX: 0, cargoOffsetZ: 0
    };
    // Inside cargo footprint: y_tarp MUST be >= cargoTopY + 0.045m (zero penetration!)
    for (let x = -1.8; x <= 1.8; x += 0.3) {
      for (let z = -0.9; z <= 0.9; z += 0.3) {
        const y = computeDynamicTarpVertexY(x, z, spec);
        expect(y).toBeGreaterThanOrEqual(spec.cargoTopY + 0.045 - 1e-6);
      }
    }
    // At roof edge far outside cargo: slopes smoothly down to roof rail crown
    const edgeY = computeDynamicTarpVertexY(spec.L / 2, spec.W / 2, spec);
    expect(edgeY).toBeLessThan(spec.cargoTopY);
    expect(edgeY).toBeGreaterThanOrEqual(spec.H / 2);

    const meshGroup = buildOpenTopDynamicTarpGroup(THREE, spec);
    expect(meshGroup.name).toBe('openTopTarpaulin');
    expect(meshGroup.userData.isDynamicTarp).toBe(true);
    expect(meshGroup.userData.dynamicTarpSpec.segX).toBe(40);
    expect(meshGroup.userData.dynamicTarpSpec.segZ).toBe(18);
    expect(meshGroup.children.length).toBeGreaterThanOrEqual(5);
  });

  it('applies WCAG 2.1 auto-contrast ink and paints ONLY corten_paint/reefer_cladding without tinting hardware', () => {
    expect(CONTAINER_PAINT_SWATCHES).toHaveLength(8);
    expect(computeRelativeLuminance('#F1F5F9')).toBeGreaterThan(0.36);
    expect(computeRelativeLuminance('#1B3B5F')).toBeLessThan(0.36);

    expect(resolveContrastInkHex('#F1F5F9')).toBe('#0F172A');
    expect(resolveContrastInkHex('#D99B16')).toBe('#0F172A');
    expect(resolveContrastInkHex('#1B3B5F')).toBe('#F8FAFC');
    expect(resolveContrastInkHex('#8B2620')).toBe('#F8FAFC');
    expect(computeContrastRatio('#F1F5F9', '#0F172A')).toBeGreaterThan(14);
    expect(computeContrastRatio('#1B3B5F', '#F8FAFC')).toBeGreaterThan(9);

    const root = new THREE.Group();
    const steelMat = new THREE.MeshStandardMaterial({ name: 'corten_paint', color: 0x334455 });
    const galvMat = new THREE.MeshStandardMaterial({ name: 'galv_steel', color: 0xaaaaaa });
    const woodMat = new THREE.MeshStandardMaterial({ name: 'wood_deck', color: 0x8b6b4a });
    const stainlessMat = new THREE.MeshStandardMaterial({ name: 'stainless', color: 0xd0d0d0 });
    const stencilMat = new THREE.MeshStandardMaterial({ name: 'side_stencil', color: 0xffffff });
    [steelMat, galvMat, woodMat, stainlessMat, stencilMat].forEach((m) => {
      root.add(new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), m));
    });

    const result = applyContainerPaintAndContrast(root, '#F1F5F9');
    expect(result.inkHex).toBe('#0F172A');
    expect(steelMat.color.getHexString()).toBe('f1f5f9');
    expect(galvMat.color.getHexString()).toBe('aaaaaa');
    expect(woodMat.color.getHexString()).toBe('8b6b4a');
    expect(stainlessMat.color.getHexString()).toBe('d0d0d0');
    expect(stencilMat.color.getHexString()).toBe('0f172a');

    // Reset to factory color
    applyContainerPaintAndContrast(root, null);
    expect(steelMat.color.getHexString()).toBe('334455');
  });

  it('persists isoCode/isoVariant/containerColor in plan snapshots & enforces Lazy-Load + dispose() in Knowledge Hub 3D Viewer', () => {
    const raw = makePlanSnapshot({
      cargoType: 'flatrack',
      isoCode: '45P3',
      isoVariant: 'collapsed',
      containerColor: '#D99B16',
      L: 12.192, W: 2.438, H: 0.648, weight: 28
    });
    const parsed = parsePlanSnapshot(raw);
    expect(parsed.inputs.isoCode).toBe('45P3');
    expect(parsed.inputs.isoVariant).toBe('collapsed');
    expect(parsed.inputs.containerColor).toBe('#D99B16');

    const launchUrl = buildAcademyTo3dUrl({ isoCode: '45P3', variant: 'collapsed', color: '#D99B16' });
    expect(launchUrl).toContain('iso=45P3');
    expect(launchUrl).toContain('variant=collapsed');
    expect(launchUrl).toContain('color=%23D99B16');

    const containerCard = CARGO_STANDARDS_ITEMS.find((it) => it.isoCode === '42P3');
    expect(containerCard).toBeTruthy();
    expect(renderCargoCardHtml(containerCard, 'vi')).toContain('data-open-academy-3d="42P3"');

    const rendererSrc = fs.readFileSync(path.join(ROOT, 'src/academy/academy_renderer.js'), 'utf8');
    expect(rendererSrc).not.toMatch(/from\s+['"]three['"]/);
    expect(rendererSrc).toContain("import('./academy_3d_viewer.js')");

    const viewerSrc = fs.readFileSync(path.join(ROOT, 'src/academy/academy_3d_viewer.js'), 'utf8');
    expect(viewerSrc).toContain("import('three')");
    expect(viewerSrc).toContain('renderer.dispose()');
    expect(viewerSrc).toContain('forceContextLoss');
  });

  it('strips rust/dust weathering maps cleanly and enforces realistic + active background-contrast color policy', () => {
    // 1. Weathering strip verification
    const grp = new THREE.Group();
    const dummyTex = new THREE.Texture();
    const corten = new THREE.MeshStandardMaterial({
      name: 'corten_paint', color: 0x1b3b5f, map: dummyTex, roughnessMap: dummyTex, normalMap: dummyTex, roughness: 0.9
    });
    const wear = new THREE.MeshStandardMaterial({ name: 'bare_wear', color: 0x999999, roughness: 0.8 });
    grp.add(new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), corten));
    grp.add(new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), wear));
    stripContainerWeathering(grp);
    expect(corten.map).toBeNull();
    expect(corten.roughnessMap).toBeNull();
    expect(corten.normalMap).toBeNull();
    expect(corten.roughness).toBeCloseTo(0.38, 2);
    expect(wear.color.getHexString()).toBe('1b3b5f');

    // 2. Reefer realistic thermal-white lock (never dark/red)
    const reeferPal = getSmartPaletteForContainer('reefer', 'light');
    expect(reeferPal.every((c) => c.tone === 'light' && c.allowed)).toBe(true);
    expect(isColorAllowedForContext('#8B2620', 'reefer', 'light')).toBe(false);
    expect(resolveSmartColorForContext({ category: 'reefer', currentColor: '#1B3B5F', bgMode: 'dark' })).toBe('#F1F5F9');

    // 3. Proactive dark-background guard: only bright colors enabled, dark auto-upgrades to bright
    const darkPal = getSmartPaletteForContainer('flatrack', 'dark');
    expect(darkPal.filter((c) => c.tone === 'dark').every((c) => !c.allowed)).toBe(true);
    expect(darkPal.filter((c) => c.tone === 'light').every((c) => c.allowed)).toBe(true);
    const autoBright = resolveSmartColorForContext({ category: 'flatrack', currentColor: '#1B3B5F', bgMode: 'dark' });
    expect(computeRelativeLuminance(autoBright)).toBeGreaterThan(0.36);

    // 4. Light-background guard: deep marine colors enabled, pale white locked for non-reefer
    const lightPal = getSmartPaletteForContainer('dry', 'light');
    expect(lightPal.filter((c) => c.tone === 'dark').every((c) => c.allowed)).toBe(true);
    expect(lightPal.filter((c) => c.tone === 'light').every((c) => !c.allowed)).toBe(true);
    const autoDark = resolveSmartColorForContext({ category: 'dry', currentColor: '#F1F5F9', bgMode: 'light' });
    expect(computeRelativeLuminance(autoDark)).toBeLessThanOrEqual(0.36);

    // 5. PMREM cache exists in EnvironmentManager to eliminate Demo cut stutter
    const envSrc = fs.readFileSync(path.join(ROOT, 'src/graphics/EnvironmentManager.js'), 'utf8');
    expect(envSrc).toContain('_proceduralEnvCache');
  });
});
