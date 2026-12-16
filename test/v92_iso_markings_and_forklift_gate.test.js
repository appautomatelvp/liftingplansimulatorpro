// @purpose: Kiểm toán định lượng Chặng 1 SafeLift3D v9.2 trên đủ 35 mã ISO & 46 file .glb (Forklift Pocket Gate hình học thật, High-Cube >=2.89m, Tank IMDG vs Foodstuffs, Reefer, FlatRack/Platform & CSC 1:1)
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { describe, it, expect } from 'vitest';
import { ISO_CODE_LIST, getIsoContainerSpec } from '../src/core/IsoContainerCatalog.js';
import { buildFullIso6346Profile } from '../src/core/Iso6346Decoder.js';
import { generateCompliantContainerTags, resolveUnNumberForImdg } from '../src/core/MaritimeTagRandomizer.js';
import {
  canDisplayForkliftEmptyMarking,
  isHighCubeEligibleIsoSpec,
  hasRearDoorsForStencils,
  hasEnclosedCubicCapacity,
  isTagEligibleForIsoContainer,
  IMDG_CLASS_VALID_UN_MAP
} from '../src/core/IsoMarkingEligibilityPolicy.js';
import { detectPhysicalForkliftPocketsInGlb, sanitizeBakedIsoContainerMarkings } from '../src/graphics/IsoBakedMarkingSanitizer.js';
import { inspectBakedContainerMarkings } from '../src/graphics/SurfaceConformalDecal.js';
import { applyIsoDoorStencils } from '../src/graphics/IsoDoorStencilRenderer.js';
import { buildDynamicCscPlateData } from '../src/graphics/DynamicDataPlateRenderer.js';

const ROOT = process.cwd();
const CATALOG = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/models/maritime-tags/catalog.json'), 'utf8'));
const MATRIX = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/models/maritime-tags/placement_matrix.json'), 'utf8'));
const GLB_DIR = path.join(ROOT, 'public/models/containers');

/** Builds lightweight Three.js Mesh tree directly from binary GLB chunks (POSITION + material names) in Node. */
function parseGlbBufferToThreeRoot(glbPath) {
  const buf = fs.readFileSync(glbPath);
  const jsonLen = buf.readUInt32LE(12);
  const gltf = JSON.parse(buf.subarray(20, 20 + jsonLen).toString('utf8'));
  const bin = buf.subarray(20 + jsonLen + 8);
  const matNames = (gltf.materials || []).map((m) => m.name || '');
  const root = new THREE.Group();
  root.name = path.basename(glbPath);

  for (const meshDef of (gltf.meshes || [])) {
    const meshGroup = new THREE.Group();
    meshGroup.name = meshDef.name || 'GlbMesh';
    (meshDef.primitives || []).forEach((prim, idx) => {
      const accIdx = prim.attributes?.POSITION;
      if (accIdx === undefined) return;
      const acc = gltf.accessors[accIdx];
      const bv = gltf.bufferViews[acc.bufferView];
      const stride = bv.byteStride || 12;
      const base = (bv.byteOffset || 0) + (acc.byteOffset || 0);
      const arr = new Float32Array(acc.count * 3);
      for (let i = 0; i < acc.count; i++) {
        const off = base + i * stride;
        arr[i * 3] = bin.readFloatLE(off);
        arr[i * 3 + 1] = bin.readFloatLE(off + 4);
        arr[i * 3 + 2] = bin.readFloatLE(off + 8);
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(arr, 3));
      const mName = matNames[prim.material] || '';
      const mat = new THREE.MeshStandardMaterial({ name: mName });
      const m = new THREE.Mesh(geo, mat);
      m.name = `${meshGroup.name}_${idx}`;
      meshGroup.add(m);
    });
    root.add(meshGroup);
  }
  return root;
}

describe('SafeLift3D v9.2 Stage 1 — Geometry-Driven ISO Markings & Forklift Pocket Gate (35 ISO / 46 GLB)', () => {
  it('1. Audits ALL 46 .glb files: strips baked empty_lift_rail on 40ft/45ft/Platform/no-pocket models & preserves 100% steel geometry', () => {
    const glbFiles = fs.readdirSync(GLB_DIR).filter((f) => f.endsWith('.glb')).sort();
    expect(glbFiles.length).toBe(46);

    for (const file of glbFiles) {
      const code = file.match(/container_([0-9A-Z]{4})_/i)?.[1]?.toUpperCase();
      expect(code, `Missing ISO code in filename ${file}`).toBeTruthy();
      const spec = getIsoContainerSpec(code);
      const root = parseGlbBufferToThreeRoot(path.join(GLB_DIR, file));
      const collapsed = /_Collapsed\.glb$/i.test(file);

      const hasPockets = detectPhysicalForkliftPocketsInGlb(root, spec);
      const audit = sanitizeBakedIsoContainerMarkings(root, spec, { collapsed });
      const bakedAfter = inspectBakedContainerMarkings(root);

      const is40or45 = /^[4L]/.test(code) || spec.ext.L > 6.15;
      const isTankOrPlatform = spec.category === 'tank' || spec.category === 'platform';
      if (is40or45 || isTankOrPlatform || !hasPockets) {
        expect(audit.allowForklift, `${file} must forbid forklift empty marking`).toBe(false);
        expect(bakedAfter.hasBakedEmptyLift, `${file} still has visible baked empty_lift_rail`).toBe(false);
      }
      if (code === '22R1') {
        expect(hasPockets, '22R1 Reefer bottom rail has 0 forklift pockets in GLB').toBe(false);
        expect(audit.allowForklift).toBe(false);
      }
      if (['12G1', '22G1', '25G1', '22U1', '28U1'].includes(code)) {
        expect(hasPockets, `${code} must detect real bottom-rail forklift pockets`).toBe(true);
        expect(audit.allowForklift).toBe(true);
      }

      // 100% structural steel & wood deck primitives must remain visible
      let steelVisible = 0;
      root.traverse((o) => {
        if (!o.isMesh) return;
        const mn = String(o.material?.name || '');
        if (/^(corten_paint|dark_steel|wood_deck|reefer_cladding)$/i.test(mn)) {
          expect(o.visible, `Structural mesh ${o.name} (${mn}) hidden in ${file}`).toBe(true);
          steelVisible++;
        }
      });
      expect(steelVisible, `No visible structural steel in ${file}`).toBeGreaterThan(0);
    }
  });

  it('2. Enforces Forklift Gate & High-Cube Gate (H >= 2.89m) across all 35 ISO codes across multiple seeds', () => {
    expect(ISO_CODE_LIST.length).toBe(35);
    for (const code of ISO_CODE_LIST) {
      const spec = getIsoContainerSpec(code);
      const expectHc = spec.ext.H >= 2.89;
      expect(isHighCubeEligibleIsoSpec(spec)).toBe(expectHc);

      for (const seed of [17, 101, 777]) {
        const plan = generateCompliantContainerTags({
          isoSpec: spec, catalog: CATALOG, placementMatrix: MATRIX, seed, isDangerousGoods: null
        });
        const hasForkliftTag = plan.selectedTagIds.includes('decal_forklift_empty_only');
        if (/^[4L]/.test(code) || spec.category === 'tank' || spec.category === 'platform' || code === '22R1') {
          expect(hasForkliftTag, `${code} illegally received decal_forklift_empty_only`).toBe(false);
          expect(canDisplayForkliftEmptyMarking(spec)).toBe(false);
        }
        const hasHcTags = plan.selectedTagIds.some((id) => id === 'decal_high_cube_29m' || id === 'decal_high_cube_tape');
        if (!expectHc) {
          expect(hasHcTags, `Non-HC ${code} (H=${spec.ext.H}m) received HC marking`).toBe(false);
        }
      }
    }
  });

  it('3. Enforces ISO Tank IMDG vs Foodstuffs mutual exclusion, 22T8 Gas Class-2-only, Reefer-only tags & UN Class consistency', () => {
    const spec22T8 = getIsoContainerSpec('22T8');
    expect(isTagEligibleForIsoContainer({ tagId: 'sign_tank_foodstuffs_only', spec: spec22T8 })).toBe(false);
    expect(isTagEligibleForIsoContainer({ tagId: 'imdg_3_flammable_liquid', spec: spec22T8 })).toBe(false);
    expect(isTagEligibleForIsoContainer({ tagId: 'imdg_2_1_flammable_gas', spec: spec22T8 })).toBe(true);

    for (let seed = 1; seed <= 30; seed++) {
      const gasPlan = generateCompliantContainerTags({
        isoSpec: spec22T8, catalog: CATALOG, placementMatrix: MATRIX, seed, isDangerousGoods: true
      });
      expect(gasPlan.selectedTagIds).not.toContain('sign_tank_foodstuffs_only');
      expect(gasPlan.primaryImdgId).toMatch(/^imdg_2_[123]_/);
      expect(IMDG_CLASS_VALID_UN_MAP[gasPlan.primaryImdgId]).toContain(gasPlan.resolvedUnNumber);

      for (const liqCode of ['22T6', '42T6']) {
        const dgPlan = generateCompliantContainerTags({
          isoSpec: getIsoContainerSpec(liqCode), catalog: CATALOG, placementMatrix: MATRIX, seed, isDangerousGoods: true
        });
        expect(dgPlan.selectedTagIds).not.toContain('sign_tank_foodstuffs_only');
        if (dgPlan.primaryImdgId) {
          const validUns = IMDG_CLASS_VALID_UN_MAP[dgPlan.primaryImdgId];
          expect(validUns).toContain(dgPlan.resolvedUnNumber);
          expect(validUns).toContain(resolveUnNumberForImdg(dgPlan.primaryImdgId, 'mark_orange_panel_un1993', seed));
        }
      }
    }

    // Reefer tags strictly confined to reefer category
    for (const code of ISO_CODE_LIST) {
      const spec = getIsoContainerSpec(code);
      for (const rfTag of ['decal_reefer_pti_passed', 'decal_reefer_high_voltage', 'decal_reefer_ca_warning']) {
        expect(isTagEligibleForIsoContainer({ tagId: rfTag, spec })).toBe(spec.category === 'reefer');
      }
    }
  });

  it('4. Flat Rack & Platform: 0 floating rear door stencils, CU. CAP. hidden/—, safe rail clearance & 1:1 Catalog CSC ratings', () => {
    for (const code of ['22P1', '22P3', '42P1', '42P3', '45P3', 'L5P3', '29P0', '42P0']) {
      const spec = getIsoContainerSpec(code);
      expect(hasRearDoorsForStencils(spec)).toBe(false);
      expect(hasEnclosedCubicCapacity(spec)).toBe(false);

      const dummyRoot = new THREE.Group();
      const fakeLeft = new THREE.Group(); fakeLeft.name = 'Door_Left_Pivot';
      const fakeRight = new THREE.Group(); fakeRight.name = 'Door_Right_Pivot';
      dummyRoot.add(fakeLeft, fakeRight);
      expect(applyIsoDoorStencils({ THREE, surfaceRoot: dummyRoot, spec })).toBeNull();

      const profile = buildFullIso6346Profile({ isoCode: code });
      expect(profile.ratings.hasEnclosedCube).toBe(false);
      expect(profile.ratings.cubeM3).toBe(0);

      const plan = generateCompliantContainerTags({
        isoSpec: spec, catalog: CATALOG, placementMatrix: MATRIX, seed: 101, collapsed: spec.variantType === 'wall'
      });
      const halfL = spec.ext.L * 0.5;
      for (const p of plan.placements) {
        if (p.slot.face === '+Z' || p.slot.face === '-Z') {
          expect(Math.abs(p.slot.pos[0]), `${code} tag overlaps corner casting / fold hinge`).toBeLessThanOrEqual(halfL - 0.43);
        }
      }
    }

    // 1:1 IsoContainerCatalog ratings even when caller passes partial { isoCode }
    for (const code of ISO_CODE_LIST) {
      const spec = getIsoContainerSpec(code);
      const csc = buildDynamicCscPlateData({ spec: { isoCode: code } });
      expect(csc.isoCode).toBe(code);
      expect(csc.maxGrossKg).toBe(Math.round(spec.maxGrossT * 1000));
      expect(csc.tareKg).toBe(Math.round(spec.tareT * 1000));
      expect(csc.payloadKg).toBe(csc.maxGrossKg - csc.tareKg);
    }

    // Physics Quarantine check on IsoMarkingEligibilityPolicy.js
    const policySrc = fs.readFileSync(path.join(ROOT, 'src/core/IsoMarkingEligibilityPolicy.js'), 'utf8');
    expect(policySrc).not.toMatch(/from\s+['"]three['"]|\bwindow\.|\bdocument\./);
  });
});
