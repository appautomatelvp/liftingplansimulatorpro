// @purpose: Golden Tests SafeLift3D v5.0 — Tem Hàng Hải chuẩn ISO, 13 STS Fleet CAD, 18 Tractor × 32 Trailer SI Coupling & Khóa An Toàn Gù Moóc
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { getIsoContainerSpec, ISO_CODE_LIST } from '../src/core/IsoContainerCatalog.js';
import { resolveMaritimeTagTarget, resolveSlotPosition } from '../src/core/SafeLiftTagCatalog.js';
import { generateCompliantContainerTags } from '../src/core/MaritimeTagRandomizer.js';
import { STS_FLEET_CATALOG, resolveStsFleetModelForState } from '../src/core/StsFleetCatalog.js';
import {
  TRANSPORT_TRACTORS,
  TRANSPORT_TRAILERS,
  listCompatibleTractorsForTrailer
} from '../src/core/TransportFleetCatalog.js';
import {
  selectCompatibleTrailerForCargo,
  selectRandomCompatibleTractor,
  computeCoupledRigTransform,
  computeTransferScenarioLayout
} from '../src/core/TractorTrailerCoupler.js';
import {
  createTwistlockInterlockState,
  canLiftCargoFromTrailer,
  beginTwistlockToggle,
  stepTwistlockInterlock,
  TWISTLOCK_UNLOCKED_ANGLE_RAD,
  TWISTLOCK_LOCKED_ANGLE_RAD
} from '../src/core/TrailerTwistlockInterlock.js';

const ROOT = process.cwd();
const CATALOG = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/models/maritime-tags/catalog.json'), 'utf8'));
const MATRIX = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/models/maritime-tags/placement_matrix.json'), 'utf8'));

describe('SafeLift3D v5.0 — Maritime Decals, STS Fleet CAD, Tractor-Trailer SI Coupling & Twistlock Safety', () => {
  it('1. Physics Quarantine: all v5.0 src/core/* modules have zero Three.js/DOM imports', () => {
    const coreFiles = [
      'src/core/SafeLiftTagCatalog.js',
      'src/core/MaritimeTagRandomizer.js',
      'src/core/StsFleetCatalog.js',
      'src/core/generated_transport_specs.js',
      'src/core/TransportFleetCatalog.js',
      'src/core/TractorTrailerCoupler.js',
      'src/core/TrailerTwistlockInterlock.js'
    ];
    for (const rel of coreFiles) {
      const code = fs.readFileSync(path.join(ROOT, rel), 'utf8');
      expect(code).not.toMatch(/from\s+['"]three['"]|\bwindow\.|\bdocument\./);
    }
  });

  it('2. Maritime Tags enforce ISO rules (mandatory, HC only >= 2.85m, Reefer 440V only, 4-side DG, Y-origin center vs bottom, Flat Rack collapsed)', () => {
    for (const code of ISO_CODE_LIST) {
      const spec = getIsoContainerSpec(code);
      const t = resolveMaritimeTagTarget(spec, MATRIX);
      expect(t, `Unmapped ISO code ${code}`).toBeTruthy();
    }

    const dryStd = generateCompliantContainerTags({ isoSpec: getIsoContainerSpec('22G1'), catalog: CATALOG, placementMatrix: MATRIX, seed: 77, isDangerousGoods: false });
    expect(dryStd.selectedTagIds).toContain('plate_csc_combined');
    expect(dryStd.selectedTagIds).toContain('seal_3d_iso17712_bolt');
    expect(dryStd.selectedTagIds).not.toContain('decal_high_cube_29m');
    expect(dryStd.selectedTagIds).not.toContain('decal_reefer_high_voltage');

    const dryHc = generateCompliantContainerTags({ isoSpec: getIsoContainerSpec('45G1'), catalog: CATALOG, placementMatrix: MATRIX, seed: 77, isDangerousGoods: true });
    expect(dryHc.selectedTagIds).toContain('decal_high_cube_29m');
    expect(dryHc.selectedTagIds).toContain('decal_high_cube_tape');
    const imdgSides = dryHc.placements.filter((p) => p.item.id.startsWith('imdg_')).map((p) => p.slot.face);
    expect(new Set(imdgSides)).toEqual(new Set(['+Z', '-Z', '-X', '+X']));

    const reefer = generateCompliantContainerTags({ isoSpec: getIsoContainerSpec('42R1'), catalog: CATALOG, placementMatrix: MATRIX, seed: 55 });
    expect(reefer.selectedTagIds).toContain('decal_reefer_high_voltage');

    const slotDemo = MATRIX.slots.rear_door_left_lower;
    expect(slotDemo).toBeTruthy();
    const posBottom = resolveSlotPosition(slotDemo, { L: 6.058, W: 2.438, H: 2.591, verticalOrigin: 'bottom' });
    const posCenter = resolveSlotPosition(slotDemo, { L: 6.058, W: 2.438, H: 2.591, verticalOrigin: 'center' });
    expect(posBottom[1] - posCenter[1]).toBeCloseTo(2.591 * 0.5, 4);

    const collapsedFr = generateCompliantContainerTags({ isoSpec: getIsoContainerSpec('22P3'), catalog: CATALOG, placementMatrix: MATRIX, seed: 101, collapsed: true });
    const endWallTags = collapsedFr.placements.filter((p) => p.slot.face === '+X' || p.slot.face === '-X');
    expect(endWallTags).toHaveLength(0);
  });

  it('3. All 13 STS Fleet CAD + 18 Tractor + 32 Trailer GLBs exist on disk (< 25 MiB) & 0 third-party trademarks', () => {
    expect(STS_FLEET_CATALOG).toHaveLength(13);
    expect(TRANSPORT_TRACTORS).toHaveLength(18);
    expect(TRANSPORT_TRAILERS).toHaveLength(32);

    const allUrls = [
      ...STS_FLEET_CATALOG.map((m) => m.url),
      ...TRANSPORT_TRACTORS.map((m) => m.url),
      ...TRANSPORT_TRAILERS.map((m) => m.url)
    ];
    for (const url of allUrls) {
      const diskPath = path.join(ROOT, 'public', url.replace(/^\/+/, ''));
      expect(fs.existsSync(diskPath), `Missing GLB: ${diskPath}`).toBe(true);
      const bytes = fs.statSync(diskPath).size;
      expect(bytes).toBeGreaterThan(1024);
      expect(bytes).toBeLessThan(25 * 1024 * 1024);
    }

    const brandRx = /\b(Liebherr|Bromma|Stinis|ZPMC|Modulift|Crosby|Thermo\s*King|Carrier\s*Transicold|JOST|Fontaine|Rockinger|Ringfeder|MAFI|Goldhofer)\b/i;
    for (const tr of TRANSPORT_TRACTORS) {
      expect(tr.id).not.toMatch(brandRx);
      expect(tr.labelEn).not.toMatch(brandRx);
    }
    for (const tl of TRANSPORT_TRAILERS) {
      expect(tl.id).not.toMatch(brandRx);
      expect(tl.en).not.toMatch(brandRx);
      expect(tl.vi).not.toMatch(brandRx);
    }

    expect(resolveStsFleetModelForState({ stsSizeFt: 20, stsTwinLift: true }).id).toBe('twin_20');
    expect(resolveStsFleetModelForState({ stsSizeFt: 40, stsTwinLift: false }).id).toBe('single_40');
    expect(resolveStsFleetModelForState({ stsFleetModelId: 'tandem_2x40' }).id).toBe('tandem_2x40');
  });

  it('4. Random Tractor-Trailer coupling aligns Fifth-Wheel <-> Kingpin within < 1 mm SI & builds all 3 transfer modes', () => {
    for (const ft of [20, 40, 45]) {
      const L = ft === 20 ? 6.058 : (ft === 45 ? 13.716 : 12.192);
      const trailer = selectCompatibleTrailerForCargo({ isIsoContainer: true, isoCode: ft === 20 ? '22G1' : (ft === 45 ? 'L5G1' : '42G1'), L, seed: ft * 13 });
      expect(trailer.ft).toContain(ft);
      const compat = listCompatibleTractorsForTrailer(trailer);
      expect(compat.length).toBeGreaterThan(0);

      for (let s = 1; s <= 5; s++) {
        const tractor = selectRandomCompatibleTractor(trailer, { seed: s * 31 });
        const tf = computeCoupledRigTransform({ trailer, tractor, worldCenterX: 0, worldCenterZ: 0 });
        expect(Math.abs(tf.kpInRig[0] - tf.anchorWorldInRig[0])).toBeLessThan(1e-5);
        expect(Math.abs(tf.kpInRig[2] - tf.anchorWorldInRig[2])).toBeLessThan(1e-5);
        expect(tf.tractorLocal[1]).toBe(0);
        expect(tf.deckY).toBeGreaterThan(0.5);
      }
    }

    const oogTrailer = selectCompatibleTrailerForCargo({ isIsoContainer: false, L: 8.5, W: 2.8, seed: 42 });
    expect(oogTrailer).toBeTruthy();

    const m1 = computeTransferScenarioLayout({ mode: 'trailer_to_ground', isIsoContainer: true, isoCode: '42G1', L: 12.192, W: 2.438, H: 2.591, seed: 101 });
    expect(m1.supportYAtOrigin).toBeGreaterThan(1.0);
    expect(m1.rigs).toHaveLength(1);

    const m2 = computeTransferScenarioLayout({ mode: 'ground_to_trailer', isIsoContainer: true, isoCode: '22G1', L: 6.058, W: 2.438, H: 2.591, seed: 202 });
    expect(m2.supportYAtOrigin).toBe(0);
    expect(m2.rigs[0].transform.rigPos[2]).toBeGreaterThan(4.5);

    const m3 = computeTransferScenarioLayout({ mode: 'trailer_to_trailer', isIsoContainer: true, isoCode: '45G1', L: 12.192, W: 2.438, H: 2.896, seed: 303 });
    expect(m3.rigs).toHaveLength(2);
    expect(m3.rigs[1].transform.rigPos[2]).toBeGreaterThan(4.5);
  });

  it('5. Mandatory Trailer Twistlock Safety Interlock blocks lift until 90 deg unlock completes cleanly', () => {
    const layout = computeTransferScenarioLayout({ mode: 'trailer_to_ground', isIsoContainer: true, isoCode: '42G1', L: 12.192, W: 2.438, H: 2.591, seed: 101 });
    const interlock = createTwistlockInterlockState({ mode: 'trailer_to_ground', isIsoContainer: true, layout });
    expect(interlock.applicable).toBe(true);
    expect(interlock.rigs.A.status).toBe('LOCKED');

    const cargoH = 2.591;
    const seatedPos = { x: 0, y: layout.supportYAtOrigin + cargoH * 0.5, z: 0 };
    const blocked = canLiftCargoFromTrailer(interlock, { cargoPos: seatedPos, cargoH });
    expect(blocked.allowed).toBe(false);
    expect(blocked.reasonCode).toBe('TWISTLOCKS_LOCKED');

    expect(interlock.rigs.A.angleRad).toBeCloseTo(TWISTLOCK_LOCKED_ANGLE_RAD, 5);
    expect(beginTwistlockToggle(interlock, 'A', false)).toBe(true);
    expect(interlock.rigs.A.status).toBe('UNLOCKING');
    expect(canLiftCargoFromTrailer(interlock, { cargoPos: seatedPos, cargoH }).allowed).toBe(false);

    for (let i = 0; i < 60; i++) stepTwistlockInterlock(interlock, 1 / 60);
    expect(interlock.rigs.A.status).toBe('UNLOCKED');
    expect(interlock.rigs.A.angleRad).toBeCloseTo(TWISTLOCK_UNLOCKED_ANGLE_RAD, 5);
    expect(canLiftCargoFromTrailer(interlock, { cargoPos: seatedPos, cargoH }).allowed).toBe(true);

    const nonContainer = createTwistlockInterlockState({ mode: 'trailer_to_ground', isIsoContainer: false, layout });
    expect(nonContainer.applicable).toBe(false);
    expect(canLiftCargoFromTrailer(nonContainer, { cargoPos: seatedPos, cargoH }).allowed).toBe(true);
  });
});
