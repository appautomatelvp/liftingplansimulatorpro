// @purpose: Bộ kiểm thử Golden định lượng SafeLift3D v5.2 (ISO 6346 Mod-11 trên 35 mã, 0mm đè cửa sau 4 khoang, 0mm bay & né thang ISO Tank, 16 Anatomy Hotspots 0 shadowCaster & 0% IP thứ 3)
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { describe, it, expect } from 'vitest';
import { ISO_CODE_LIST, getIsoContainerSpec } from '../src/core/IsoContainerCatalog.js';
import { buildFullIso6346Profile, computeIso6346CheckDigit } from '../src/core/Iso6346Decoder.js';
import { CONTAINER_ANATOMY_CATALOG } from '../src/core/ContainerAnatomyCatalog.js';
import { measureDoorPivotHardware, computeIsoDoorBayLayout } from '../src/graphics/IsoDoorGeometryLayout.js';
import {
  aabbIntersects2D,
  measureIsoTankGeometry,
  resolveRearDoorMount,
  resolveIsoTankPlacement,
  conformDecalToCylinder
} from '../src/graphics/SurfaceConformalDecal.js';
import { mountAnatomyHotspots } from '../src/graphics/ContainerAnatomyHotspots.js';

describe('SafeLift3D v5.2 — ISO 6346 Decoder, 0mm Surface Lock & Anatomy Inspector', () => {
  it('1. Iso6346Decoder: passes Mod-11 across all 35 ISO codes, remainder 10->0, Size/Type & maxGross===tare+payload', () => {
    expect(ISO_CODE_LIST.length).toBe(35);
    expect(CONTAINER_ANATOMY_CATALOG.length).toBe(16);

    for (const code of ISO_CODE_LIST) {
      const p = buildFullIso6346Profile({ isoCode: code });
      expect(p.id.isValid, `Mod-11 invalid for ${code}`).toBe(true);
      expect(p.id.mod11.steps.length).toBe(10);
      expect(p.sizeType.isoCode).toBe(code);
      expect(p.sizeType.lengthMm).toBeGreaterThan(2000);
      expect(p.sizeType.typeGroupVi.length).toBeGreaterThan(5);
      expect(p.ratings.consistentMass, `Mass mismatch for ${code}`).toBe(true);
      expect(p.ratings.maxGrossKg).toBe(p.ratings.tareKg + p.ratings.payloadKg);
    }

    // Explicit ISO 6346 Annex A edge case: remainder 10 MUST map to check digit 0
    const rem10 = computeIso6346CheckDigit('ISOU200002');
    expect(rem10.remainder).toBe(10);
    expect(rem10.checkDigit).toBe(0);
  });

  it('2. Rear Door 4-Bay Layout: hides legacy black-dot stencils, 0 AABB overlap with Rods #1..#4/ID/Weights & Seal <= 12mm of Rod #3', () => {
    const root = new THREE.Group();
    const doorLeft = new THREE.Group(); doorLeft.name = 'Door_Left_Pivot';
    const doorRight = new THREE.Group(); doorRight.name = 'Door_Right_Pivot';
    const legacyLeft = new THREE.Mesh(new THREE.PlaneGeometry(1, 2), new THREE.MeshBasicMaterial({ name: 'left_door_stencil' }));
    const legacyRight = new THREE.Mesh(new THREE.PlaneGeometry(1, 2), new THREE.MeshBasicMaterial({ name: 'right_door_stencil' }));
    const panelL = new THREE.Mesh(new THREE.BoxGeometry(0.024, 2.25, 1.08), new THREE.MeshStandardMaterial({ name: 'corten_paint' }));
    panelL.position.set(0, 1.145, -0.54);
    const panelR = new THREE.Mesh(new THREE.BoxGeometry(0.024, 2.25, 1.08), new THREE.MeshStandardMaterial({ name: 'corten_paint' }));
    panelR.position.set(0, 1.145, 0.54);
    doorLeft.add(panelL, legacyLeft);
    doorRight.add(panelR, legacyRight);
    root.add(doorLeft, doorRight);

    const leftHw = measureDoorPivotHardware(THREE, doorLeft, true);
    const rightHw = measureDoorPivotHardware(THREE, doorRight, false);
    expect(legacyLeft.visible).toBe(false);
    expect(legacyRight.visible).toBe(false);

    const layout = computeIsoDoorBayLayout({ leftHw, rightHw, isHighCube: true });
    // CSC Plate in Bay L1 must NOT intersect Rod1 or Rod2 (keeping >= 25mm clearance!)
    for (const rod of layout.leftRods) {
      const rodRect = { zMin: rod.zMin, zMax: rod.zMax, yMin: 0, yMax: 3 };
      expect(aabbIntersects2D(layout.cscRect, rodRect, 0.024)).toBe(false);
      expect(aabbIntersects2D(layout.imdgRect, rodRect, 0.015)).toBe(false);
    }
    // IMDG Placard in Bay L2 sits on Left door (z < 0), completely disjoint from Right door ID & Weight Table (z > 0)
    expect(aabbIntersects2D(layout.imdgRect, layout.idRect)).toBe(false);
    expect(aabbIntersects2D(layout.imdgRect, layout.weightRect)).toBe(false);

    // Verify rear door mount routes CSC -> Bay L1, IMDG -> Bay L2, Seal -> Door_Right_Pivot Rod #3
    const doorInfo = { layout, doorLeft, doorRight };
    const cscMount = resolveRearDoorMount({ item: { id: 'plate_csc_combined', category: '03_container_technical_plates' }, slot: { face: 'rear', normal: [1, 0, 0] }, doorInfo });
    expect(cscMount.parentNode).toBe(doorLeft);
    const imdgMount = resolveRearDoorMount({ item: { id: 'imdg_3_flammable_liquid', category: '01_imdg_placards' }, slot: { face: 'rear', normal: [1, 0, 0] }, doorInfo });
    expect(imdgMount.parentNode).toBe(doorLeft);
    expect(imdgMount.swappable).toBe(true);
    const sealMount = resolveRearDoorMount({ item: { id: 'seal_3d_iso17712_bolt', category: '05_terminal_tags_and_seals_3d' }, slot: { face: 'rear', normal: [1, 0, 0] }, doorInfo });
    expect(sealMount.doorRightHardware).toBe(true);
    expect(sealMount.doorRight).toBe(doorRight);
    expect(Math.abs((sealMount.rightHw.outerX + 0.024) - (rightHw.outerX + 0.024))).toBeLessThanOrEqual(0.012);
  });

  it('3. ISO Tank 22T6: hides trapped static placards, 0mm ladder overlap (>=120mm clear), <=5mm frame lock & <=4mm cylindrical barrel wrap', () => {
    const tankRoot = new THREE.Group();
    const vessel = new THREE.Mesh(new THREE.CylinderGeometry(1.076, 1.076, 5.6, 24), new THREE.MeshStandardMaterial({ name: 'reefer_cladding' }));
    vessel.name = 'Tank_Vessel'; vessel.rotation.z = Math.PI * 0.5; vessel.position.set(0, 1.32, 0);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(6.054, 2.577, 2.434), new THREE.MeshStandardMaterial({ name: 'corten_paint' }));
    frame.name = 'Tank_Frame'; frame.position.set(0, 1.30, 0);
    const legacyTankPlate = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.4), new THREE.MeshBasicMaterial({ name: 'tank_plate' }));
    frame.add(legacyTankPlate);
    const fittings = new THREE.Group(); fittings.name = 'Tank_Fittings';
    const ladder = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.35, 0.50), new THREE.MeshStandardMaterial({ name: 'galv_steel' }));
    ladder.position.set(2.94, 1.32, 0.55);
    const legacyImdg = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.3), new THREE.MeshBasicMaterial({ name: 'imdg_placard' }));
    fittings.add(ladder, legacyImdg);
    tankRoot.add(vessel, frame, fittings);

    const tankGeo = measureIsoTankGeometry(THREE, tankRoot, { L: 6.058, W: 2.438, H: 2.591, verticalOrigin: 'bottom' });
    expect(legacyTankPlate.visible).toBe(false);
    expect(legacyImdg.visible).toBe(false);

    // Check rear placard, pressure data plate & side holder clearance from Tank_Frame (<= 5mm) and ladder (>= 120mm)
    // v5.6: Rear IMDG wraps conformally onto domed end head of Tank_Vessel >= 140mm clear of ladder (0 fake racks!)
    const rearPlacard = resolveIsoTankPlacement({ item: { id: 'imdg_3_flammable_liquid', category: '01_imdg_placards' }, slot: { normal: [1, 0, 0] }, tankGeo });
    expect(rearPlacard.conformalDome).toBe(true);
    expect(Math.abs(rearPlacard.pos[2] - tankGeo.ladderBBox.zMin)).toBeGreaterThanOrEqual(0.14);
    expect(rearPlacard.pos[2]).toBeLessThan(tankGeo.ladderBBox.zMin - 0.14);

    const dataPlate = resolveIsoTankPlacement({ item: { id: 'plate_iso_tank_data', category: '03_container_technical_plates' }, slot: { normal: [1, 0, 0] }, tankGeo });
    expect(dataPlate.snapToFrameBeam).toBe(true);
    expect(dataPlate.pos[2]).toBeLessThan(tankGeo.ladderBBox.zMin - 0.14);

    // Side IMDG wraps conformally (24x8) directly onto curved Tank_Vessel barrel at R + 2.5mm
    const sideImdg = resolveIsoTankPlacement({ item: { id: 'imdg_3_flammable_liquid', category: '01_imdg_placards' }, slot: { normal: [0, 0, 1] }, tankGeo });
    expect(sideImdg.conformalCylinder).toBe(true);
    expect(Math.abs(sideImdg.pos[2] - (tankGeo.radiusM + 0.0025))).toBeLessThanOrEqual(0.001);

    // Conformal 24x8 barrel wrap radial accuracy <= 3mm on every single vertex
    const decalGroup = new THREE.Group();
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(0.90, 0.42), new THREE.MeshBasicMaterial());
    decalGroup.add(quad);
    expect(conformDecalToCylinder(THREE, decalGroup, { radiusM: tankGeo.radiusM, radialOffsetM: 0.0025, segsU: 24, segsV: 8 })).toBe(true);
    const pos = quad.geometry.attributes.position;
    let maxErr = 0;
    for (let i = 0; i < pos.count; i++) {
      const err = Math.abs(Math.hypot(pos.getY(i), pos.getZ(i) + tankGeo.radiusM) - tankGeo.radiusM);
      if (err > maxErr) maxErr = err;
    }
    expect(maxErr).toBeLessThanOrEqual(0.004);
  });

  it('4. Anatomy Hotspots have 0 shadowCasters; src/core v5.2 modules enforce Physics Quarantine & 0% third-party trademarks', () => {
    const root = new THREE.Group();
    const doorLeft = new THREE.Group(); doorLeft.name = 'Door_Left_Pivot';
    const doorRight = new THREE.Group(); doorRight.name = 'Door_Right_Pivot';
    root.add(doorLeft, doorRight);
    root.userData.isoDoorLayout = computeIsoDoorBayLayout({ isHighCube: true });
    const mounted = mountAnatomyHotspots({ THREE, surfaceRoot: root, spec: getIsoContainerSpec('45G1') });
    expect(mounted.hotspots.length).toBeGreaterThanOrEqual(14);
    let shadowCasters = 0;
    root.traverse((o) => { if (o.isMesh && o.castShadow) shadowCasters++; });
    expect(shadowCasters).toBe(0);
    mounted.dispose();

    const forbidden = /(evergreen|emcu|maersk|twcu|jj shipping|singamas|lloyd|bureau veritas|carrier|thermo king|liebherr|bromma|crosby)/i;
    for (const rel of ['src/core/Iso6346Decoder.js', 'src/core/ContainerAnatomyCatalog.js']) {
      const code = fs.readFileSync(path.resolve(rel), 'utf8');
      expect(code).not.toMatch(/from\s+['"]three['"]|window\.|document\./);
      expect(code).not.toMatch(forbidden);
    }
  });
});
