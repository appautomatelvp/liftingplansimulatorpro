// @purpose: Golden Tests định lượng SafeLift3D v5.4 — Kiểm toán 100% Ma trận Khớp Nối 4/4 Cổng (0mm xuyên lốp/gầm, Ro-Ro 3 mảnh, SPMT 1-1), Đủ 35/35 Mã ISO, Biển CSC/Tank động & Bolt Seal Rod #3
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { describe, it, expect } from 'vitest';
import { ISO_CODE_LIST, getIsoContainerSpec } from '../src/core/IsoContainerCatalog.js';
import {
  TRANSPORT_TRACTORS, TRANSPORT_TRAILERS,
  listStandaloneTractors, listContainerTrailers, listGeneralCargoTrailers, listCompatibleTractorsForTrailer
} from '../src/core/TransportFleetCatalog.js';
import {
  getTractorRoleMeta, getTrailerRoleMeta, validateCouplingPair3D,
  RORO_ADAPTER_ID, SPMT_PPU_ID
} from '../src/core/TransportCompatibilityMatrix.js';
import { computeCoupledRigTransform, computeTransferScenarioLayout } from '../src/core/TractorTrailerCoupler.js';
import { resolveTargetKeyFromIsoCode } from '../src/core/SafeLiftTagCatalog.js';
import { generateCompliantContainerTags } from '../src/core/MaritimeTagRandomizer.js';
import { buildDynamicCscPlateData, buildDynamicIsoTankPlateData } from '../src/graphics/DynamicDataPlateRenderer.js';
import { measureDoorPivotHardware } from '../src/graphics/IsoDoorGeometryLayout.js';
import { mountDoorRightSealOrTag } from '../src/graphics/ContainerMaritimeTagsHook.js';

const ROOT = process.cwd();
const CATALOG = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/models/maritime-tags/catalog.json'), 'utf8'));
const MATRIX = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/models/maritime-tags/placement_matrix.json'), 'utf8'));

describe('SafeLift3D v5.4 — Strict 4-Gate Coupling Matrix, 35/35 ISO Profiles, Dynamic CSC & Rod #3 Seal', () => {
  it('1. Role Separation & 4/4 Geometric Gate Audit: 0 adapter/PPU in standalone tractors, Ro-Ro 3-piece only, SPMT 1-1, 0 NON_LIFT in container fleet & 0mm wheel/chassis penetration', () => {
    const standaloneIds = listStandaloneTractors().map((t) => t.id);
    expect(standaloneIds).not.toContain(RORO_ADAPTER_ID);
    expect(standaloneIds).not.toContain(SPMT_PPU_ID);
    expect(getTractorRoleMeta(RORO_ADAPTER_ID).vehicleRole).toBe('adapter');
    expect(getTractorRoleMeta(SPMT_PPU_ID).vehicleRole).toBe('ppu_module');

    // Ro-Ro Roll Trailer: ONLY 08_RORO_HEAVY_4X4 via 3-piece chain with 17_RORO_GOOSENECK_40T
    const roroTrailer = TRANSPORT_TRAILERS.find((t) => t.id === 'PORT_ROLL_TRAILER_RORO');
    const roroCompat = listCompatibleTractorsForTrailer(roroTrailer).map((t) => t.id);
    expect(roroCompat).toEqual(['08_RORO_HEAVY_TRACTOR_4X4']);
    for (const tr of TRANSPORT_TRACTORS) {
      if (tr.id !== '08_RORO_HEAVY_TRACTOR_4X4') {
        expect(validateCouplingPair3D(tr, roroTrailer).valid).toBe(false);
      }
    }
    const roroLayout = computeTransferScenarioLayout({
      mode: 'trailer_to_ground', isIsoContainer: true, isoCode: '42G1', L: 12.192, W: 2.438, H: 2.591,
      preferredTrailerA: 'PORT_ROLL_TRAILER_RORO'
    });
    expect(roroLayout.rigs[0].tractor.id).toBe('08_RORO_HEAVY_TRACTOR_4X4');
    expect(roroLayout.rigs[0].adapter?.id).toBe(RORO_ADAPTER_ID);
    expect(roroLayout.rigs[0].transform.adapterLocal).toBeTruthy();

    // SPMT 6-Axle: strictly 1-1 with 18_SPMT_DETACHABLE_PPU_360KW
    const spmtTrailer = TRANSPORT_TRAILERS.find((t) => t.id === 'SPMT_6AXLE_PPU');
    expect(listCompatibleTractorsForTrailer(spmtTrailer).map((t) => t.id)).toEqual([SPMT_PPU_ID]);

    // 15 NON_LIFT_REFERENCE trailers have topLiftCapable === false & ZERO appearance in container/general lift selectors
    const nonLift = TRANSPORT_TRAILERS.filter((t) => !getTrailerRoleMeta(t.id).topLiftCapable);
    expect(nonLift.length).toBe(15);
    const nonLiftSet = new Set(nonLift.map((t) => t.id));
    for (const ft of [20, 40, 45]) {
      for (const t of listContainerTrailers(ft)) expect(nonLiftSet.has(t.id)).toBe(false);
    }
    for (const t of listGeneralCargoTrailers(8.0, 2.6)) expect(nonLiftSet.has(t.id)).toBe(false);

    // Every single VALID pair across full 18 x 32 = 576 matrix passes ALL 4 gates (height, SAE J701 swing, 0mm wheel/chassis penetration)
    let validCount = 0;
    for (const tl of TRANSPORT_TRAILERS) {
      let trailerValid = 0;
      for (const tr of TRANSPORT_TRACTORS) {
        const res = validateCouplingPair3D(tr, tl);
        if (!res.valid) continue;
        validCount++;
        trailerValid++;
        if (!res.isPpuCoupling && !res.isRoro3Piece) {
          expect(res.heightDiffM, `${tr.id}+${tl.id} heightDiffM`).toBeLessThanOrEqual(0.46);
          expect(res.straightGapM, `${tr.id}+${tl.id} straightGapM`).toBeGreaterThanOrEqual(0.65);
          expect(res.turn45ClearanceM, `${tr.id}+${tl.id} turn45ClearanceM`).toBeGreaterThanOrEqual(0.15);
          expect(res.wheelUndersideGapM, `${tr.id}+${tl.id} wheelUndersideGapM`).toBeGreaterThanOrEqual(0.04);
          expect(res.landingGearTailGapM, `${tr.id}+${tl.id} landingGearTailGapM`).toBeGreaterThanOrEqual(0.25);
        }
        const tf = computeCoupledRigTransform({ trailer: tl, tractor: tr });
        expect(tf.couplingCheck.valid).toBe(true);
      }
      expect(trailerValid, `${tl.id} must have >= 1 geometrically valid tractor`).toBeGreaterThanOrEqual(1);
    }
    expect(validCount).toBe(97);
  });

  it('2. 35/35 ISO Codes mapped explicitly (0 null, 0 silent fallback to 22G1) & Dynamic CSC/Tank Data Plates match exact isoCode + maxGrossKg', () => {
    expect(ISO_CODE_LIST.length).toBe(35);
    for (const code of ISO_CODE_LIST) {
      const targetKey = resolveTargetKeyFromIsoCode(code, MATRIX);
      expect(targetKey, `Missing explicit target for ISO ${code}`).toBeTruthy();
      expect(MATRIX.targets[targetKey]?.iso_codes, `ISO ${code} not in target ${targetKey}.iso_codes`).toContain(code);
    }

    // Rear IMDG slot synced to Bay L2 (left door) in placement_matrix & catalog
    expect(MATRIX.slots.imdg_rear_door_right).toBeUndefined();
    expect(MATRIX.slots.imdg_rear_door_left_bay2).toBeTruthy();

    // Dynamic CSC plates MUST match each exact ISO code & maxGrossKg (0 hardcoded 22G1!)
    for (const code of ['45G1', '22U6', '42P3', '28U1', '22T8', 'LEG1']) {
      const spec = getIsoContainerSpec(code);
      const data = buildDynamicCscPlateData({ spec });
      expect(data.isoCode).toBe(code);
      expect(data.tirType).toBe(code);
      expect(data.isoCode).not.toBe('22G1');
      expect(data.maxGrossKg).toBe(Math.round(spec.maxGrossT * 1000));
      expect(data.tareKg).toBe(Math.round(spec.tareT * 1000));
      expect(data.payloadKg).toBe(data.maxGrossKg - data.tareKg);
    }

    // Dynamic ISO Tank data plates match exact 22T6 / 22T8 / 42T6 capacities & pressures
    const t22t6 = buildDynamicIsoTankPlateData({ spec: getIsoContainerSpec('22T6') });
    expect(t22t6.unCode).toBe('T11');
    expect(t22t6.capacityL).toBe(24000);
    expect(t22t6.mawpBar).toBe(4.0);

    const t22t8 = buildDynamicIsoTankPlateData({ spec: getIsoContainerSpec('22T8') });
    expect(t22t8.unCode).toBe('T50');
    expect(t22t8.capacityL).toBe(24500);
    expect(t22t8.mawpBar).toBe(22.0);

    const t42t6 = buildDynamicIsoTankPlateData({ spec: getIsoContainerSpec('42T6') });
    expect(t42t6.unCode).toBe('T11');
    expect(t42t6.capacityL).toBe(44000);
    expect(t42t6.mawpBar).toBe(4.0);
  });

  it('3. Half-Height 28U1 (H=1.295m) has 0 tags above roof (topY <= 1.24m), Open Side skips +Z door wall, Flat Rack & Platform have 0 Bolt Seal / 0 Door Tag', () => {
    const spec28 = getIsoContainerSpec('28U1');
    const plan28 = generateCompliantContainerTags({
      isoSpec: spec28, catalog: CATALOG, placementMatrix: MATRIX, seed: 101, isDangerousGoods: true, verticalOrigin: 'bottom'
    });
    expect(plan28.targetKey).toBe('HalfHeight_OpenTop');
    expect(plan28.placements.length).toBeGreaterThan(0);
    for (const p of plan28.placements) {
      const tagH = (Number(p.item.dimensions_m?.height) || 0.25) * (p.slot.scale || 1);
      const topY = p.slot.pos[1] + tagH * 0.5;
      expect(topY, `Tag ${p.item.id} at ${p.slot.slotId} exceeds 28U1 roof`).toBeLessThanOrEqual(1.24);
    }

    // Open Side (22G3 / 45G3) skips +Z folding-door wall for flat decals
    for (const osCode of ['22G3', '45G3']) {
      const osPlan = generateCompliantContainerTags({
        isoSpec: getIsoContainerSpec(osCode), catalog: CATALOG, placementMatrix: MATRIX, seed: 42, isDangerousGoods: true
      });
      const badSide = osPlan.placements.filter((p) => p.slot.face === '+Z' && !p.slot.slotId.includes('rail'));
      expect(badSide).toHaveLength(0);
    }

    // Flat Rack & Platform MUST have 0 Bolt Seal & 0 Door Hanging Tags
    for (const code of ['22P3', '42P3', '45P3', 'L5P3', '29P0', '42P0']) {
      const pl = generateCompliantContainerTags({ isoSpec: getIsoContainerSpec(code), catalog: CATALOG, placementMatrix: MATRIX, seed: 99 });
      expect(pl.selectedTagIds.filter((id) => id.startsWith('seal_3d_') || id.startsWith('tag_3d_'))).toHaveLength(0);
    }
  });

  it('4. Bolt Seal & Hanging Tag mount directly on Door_Right_Pivot Rod #3 horizontal handle retainer hasp (<= 6mm accuracy, 0mm door penetration)', () => {
    for (const code of ['22G1', '45G1', '22U6', '45R1']) {
      const spec = getIsoContainerSpec(code);
      const doorRight = new THREE.Group();
      doorRight.name = 'Door_Right_Pivot';
      const panel = new THREE.Mesh(new THREE.BoxGeometry(0.024, Math.max(2.2, spec.ext.H - 0.32), 1.08), new THREE.MeshStandardMaterial({ name: 'corten_paint' }));
      panel.position.set(0, 1.145, 0.54);
      // Real Rod #3 horizontal handle bar (galv_steel) & retainer hasp latch (dark_steel) measured from GLB
      const handleBar = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.048, 0.32), new THREE.MeshStandardMaterial({ name: 'galv_steel' }));
      handleBar.position.set(0.041, 0.600, 0.736);
      const retainerHasp = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.024, 0.020), new THREE.MeshStandardMaterial({ name: 'dark_steel' }));
      retainerHasp.position.set(0.041, 0.640, 0.748);
      const camKeeper = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.030, 0.040), new THREE.MeshStandardMaterial({ name: 'galv_steel' }));
      camKeeper.position.set(0.038, 0.040, 0.923);
      doorRight.add(panel, handleBar, retainerHasp, camKeeper);

      const rightHw = measureDoorPivotHardware(THREE, doorRight, false);
      const sealObj = new THREE.Group();
      sealObj.name = `BoltSeal_${code}`;
      const mountedSeals = mountDoorRightSealOrTag(sealObj, {
        item: { id: 'seal_3d_iso17712_bolt' }, rightHw, doorRight, sealMode: 'handle_hasp'
      });
      expect(mountedSeals).toHaveLength(1);
      expect(sealObj.parent).toBe(doorRight);
      const distToHasp = sealObj.position.distanceTo(new THREE.Vector3(0.041, 0.640, 0.748));
      expect(distToHasp, `Bolt seal offset on ${code}`).toBeLessThanOrEqual(0.006);
      expect(sealObj.position.x, `Door panel penetration on ${code}`).toBeGreaterThan(rightHw.outerX + 0.015);

      const tagObj = new THREE.Group();
      mountDoorRightSealOrTag(tagObj, {
        item: { id: 'tag_3d_customs_hold' }, rightHw, doorRight, sealMode: 'handle_hasp'
      });
      expect(tagObj.parent).toBe(doorRight);
      expect(Math.abs(tagObj.position.y - rightHw.handleBarY)).toBeLessThanOrEqual(0.006);
      expect(Math.abs(tagObj.position.z - (rightHw.haspZ - 0.070))).toBeLessThanOrEqual(0.006);
    }
  });

  it('5. Physics Quarantine & IP Guard: TransportCompatibilityMatrix.js has 0 Three.js/DOM imports & 0 third-party brands', () => {
    const code = fs.readFileSync(path.join(ROOT, 'src/core/TransportCompatibilityMatrix.js'), 'utf8');
    expect(code).not.toMatch(/from\s+['"]three['"]|\bwindow\.|\bdocument\./);
    expect(code).not.toMatch(/(Liebherr|Bromma|Stinis|ZPMC|Modulift|Crosby|Maersk|Evergreen|Thermo\s*King|Carrier\s*Transicold|MAFI|Goldhofer|JOST)/i);
  });
});
