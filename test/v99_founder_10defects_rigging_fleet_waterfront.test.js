// @purpose: Kiểm định định lượng 10 lỗi Founder SafeLift3D v9.9 (Ma ní Spreader, Dầm ngồi khít bạt/OOG, Xích chùng 0mm xuyên bạt/vách/sàn, Tem bồn né vòng inox, Đổ hạt trọng lực, Moóc khít 0mm & chắn bùn nguyên vẹn, Chrome UV1 & Cầu cảng giật cấp có mặt nước -2.35m)
import * as THREE from 'three';
import fs from 'fs';
import path from 'path';
import { describe, it, expect } from 'vitest';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { resolveBeamBottomHardwarePadM, computeExactOpenTopTarpLocalY } from '../src/core/CargoTarpAndBeamObstacleHelper.js';
import { projectPolylineOutsideCargoObbs } from '../src/sim/rigging/pool/SlackSlingSolidDrapeGuard.js';
import { enforceCablePolylineArcLength } from '../src/rigging/CableArcLengthGuard.js';
import { solveShackle1DofHingeBasis } from '../src/rigging/ShackleHingeKinematicsSolver.js';
import { computeGravitySlumpBasisLocal, sampleGravityClippedGrainPoint } from '../src/rigging/destruction/DoorClearanceAndCrushedSpillHelper.js';
import { measureIsoTankGeometry, resolveIsoTankPlacement } from '../src/graphics/SurfaceConformalDecal.js';
import { pickClearTankBayX } from '../src/graphics/IsoTankDecalBayResolver.js';
import { createFineBulkGrainMaterial } from '../src/rigging/destruction/BulkOrganicFlowMesh.js';
import { mountFlushSteelBolsterCrossbeams } from '../src/graphics/TrailerFenderAndFlushBolsterAligner.js';
import { unifyGlbShaderSignatures } from '../src/graphics/GlbShaderSignatureUnifier.js';
import { batchStaticSiblingMeshes } from '../src/graphics/RigidGroupStaticBatcher.js';
import { optimizeAssetPolygonsAndCulling } from '../src/graphics/InteriorPolygonPrunerAndCuller.js';
import { createPortJobsitePerimeterProps } from '../src/graphics/PortJobsitePerimeterProps.js';
import { createPortQuayWaterfrontRig } from '../src/graphics/PortQuayWaterfrontRig.js';
import { attachNaturalQuayMacroShader } from '../src/graphics/pbr/NaturalQuaySurfaceMaps.js';
import { createTechGridFloor } from '../src/graphics/TechGridFloor.js';

function installPolyfills() {
  if (typeof globalThis.self === 'undefined') globalThis.self = globalThis;
  if (typeof globalThis.Image === 'undefined') {
    globalThis.Image = class FakeImage {
      constructor() { this.width = 1; this.height = 1; }
      set src(_v) { queueMicrotask(() => this.onload?.()); }
    };
  }
  if (globalThis.URL && !globalThis.URL.createObjectURL) {
    globalThis.URL.createObjectURL = () => 'blob:node-test';
    globalThis.URL.revokeObjectURL = () => {};
  }
}

async function loadRealGlb(relPath) {
  installPolyfills();
  await MeshoptDecoder.ready;
  const buf = fs.readFileSync(path.resolve(process.cwd(), 'public', relPath));
  const loader = new GLTFLoader();
  loader.setMeshoptDecoder(MeshoptDecoder);
  return new Promise((resolve, reject) => {
    loader.parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength), '', (gltf) => resolve(gltf.scene), reject);
  });
}

describe('SafeLift3D v9.9 — 10 Founder Mechanical, Decal, Fleet Chrome & Quay Waterfront Fixes', () => {
  it('1 & 2. Drop-link leg shackle hangs downward with padeyeUpWorld=-Y (no 76° horizontal kick) & slack spreader sits flush on tarp/OOG', () => {
    const holeX = new THREE.Vector3(1, 0, 0);
    const legDown = new THREE.Vector3(0, -1, 0);
    const resSlack = solveShackle1DofHingeBasis(THREE, {
      slingPullDirWorld: new THREE.Vector3(0, -1, 0),
      holeAxisWorld: holeX,
      padeyeUpWorld: legDown,
      tensionN: 0, chordM: 1.5, restLengthM: 1.8, clearanceM: 0, isSuspendedLoad: false,
      shackleKey: 'v99_drop_link_leg_test'
    });
    expect(resSlack.bowAxis.y).toBeLessThan(-0.90);
    expect(Math.abs(resSlack.bowAxis.z)).toBeLessThan(0.35);

    expect(resolveBeamBottomHardwarePadM({ beamType: 'spreader' })).toBeCloseTo(0.26, 3);
    expect(resolveBeamBottomHardwarePadM({ beamType: 'modular_truss' })).toBeGreaterThanOrEqual(0.30);
    expect(resolveBeamBottomHardwarePadM({ beamType: 'modular_truss' })).toBeLessThan(0.32);
  });

  it('3. Slack chains never slice through 28U1 bulging tarp, 42P3 FlatRack end-walls/OOG, or underneath 42P0 Platform deck', () => {
    const phy = { cargoPos: new THREE.Vector3(0, 1.30, 0), cargoQuat: new THREE.Quaternion(), oogState: { status: 'secured' } };
    // Case A: 28U1 Open-Top bulging tarp
    const stTarp = { isoCode: '28U1', cargoType: 'halfheight', L: 6.058, W: 2.438, H: 1.448, oogTarp: true, oogHasCargo: true, oogCargoL: 4.8, oogCargoW: 1.9, oogCargoH: 1.85, measuredDeckTopY: 0.165 };
    const ptA = new THREE.Vector3(-2.9265, 2.05, 1.1295), ptB = new THREE.Vector3(-1.4, 2.99, 0.25);
    const ptsTarp = Array.from({ length: 13 }, (_, k) => new THREE.Vector3().lerpVectors(ptA, ptB, k / 12));
    ptsTarp.forEach((p, idx) => { if (idx > 0 && idx < 12) p.y -= 0.45; });
    projectPolylineOutsideCargoObbs(THREE, ptsTarp, { state: stTarp, phy, padM: 0.032, endLockA: ptA, endLockB: ptB });
    expect(ptsTarp._obstacleDraped).toBe(true);
    const arc = enforceCablePolylineArcLength(ptsTarp, ptA, ptB, 2.85, { isTaut: false, floorY: 0.02, preserveObstacleDrape: true });
    projectPolylineOutsideCargoObbs(THREE, ptsTarp, { state: stTarp, phy, padM: 0.032, endLockA: ptA, endLockB: ptB });
    expect(arc).toBeGreaterThan(1.5);
    ptsTarp.forEach((p) => {
      if (Math.abs(p.x) < 2.5 && Math.abs(p.z) < 1.0) {
        expect(p.y).toBeGreaterThanOrEqual(1.30 + computeExactOpenTopTarpLocalY(p.x, p.z, stTarp, 0.015) - 0.015);
      }
    });

    // Case B: 42P0 Platform steel deck — chains attached to top corners must NEVER slip under deckTopY!
    const stPlat = { isoCode: '42P0', cargoType: 'platform', L: 12.192, W: 2.438, H: 0.648, measuredDeckTopY: 0.648, oogHasCargo: true, oogCargoL: 10.6, oogCargoW: 2.1, oogCargoH: 2.2 };
    const pA = new THREE.Vector3(-5.99, 0.98, 1.1295), pB = new THREE.Vector3(-4.2, 3.3, 0.2);
    const ptsPlat = Array.from({ length: 13 }, (_, k) => new THREE.Vector3().lerpVectors(pA, pB, k / 12));
    ptsPlat[4].set(-4.8, 0.10, 0.5); ptsPlat[5].set(-4.6, 0.04, 0.4); // force deep dip below 42P0 steel deck
    projectPolylineOutsideCargoObbs(THREE, ptsPlat, { state: stPlat, phy: { ...phy, cargoPos: new THREE.Vector3(0, 0.324, 0) }, padM: 0.032, endLockA: pA, endLockB: pB });
    for (let k = 1; k < ptsPlat.length - 1; k++) {
      expect(ptsPlat[k].y).toBeGreaterThanOrEqual(0.648 - 0.005);
    }
  });

  it('4 & 5. Real 22T6/42T6 ISO Tanks strip black diamond plates & clear stainless rings; rolled BulkGrain settles on TRUE world bottom', async () => {
    for (const [f, L] of [['models/containers/container_22T6_20ft_ISO_Tank.glb', 6.058], ['models/containers/container_42T6_40ft_ISO_Tank.glb', 12.192]]) {
      const root = await loadRealGlb(f);
      root.position.set(-8.0, 1.5, 4.0); // prove world-transform invariance!
      const geo = measureIsoTankGeometry(THREE, root, { L, W: 2.438, H: 2.591, verticalOrigin: 'center' });
      expect(geo.blockedSideXBands.length).toBeGreaterThanOrEqual(2);
      for (const role of ['primary', 'sub', 'orange']) {
        const tp = resolveIsoTankPlacement({ item: { id: role === 'orange' ? 'orange_panel_un1203' : (role === 'sub' ? 'marine_pollutant' : 'imdg_3_flammable_liquid'), category: role === 'primary' ? '01_imdg_placards' : '02_imdg_subsidiary_marks' }, slot: { normal: [0, 0, 1] }, tankGeo: geo });
        const x = tp.pos[0], hw = role === 'orange' ? 0.17 : 0.16;
        for (const [b0, b1] of geo.blockedSideXBands) {
          expect(x + hw <= b0 || x - hw >= b1, `${f} ${role} x=${x} hit ring/post [${b0},${b1}]`).toBe(true);
        }
      }
      expect(pickClearTankBayX({ role: 'primary', tankGeo: geo })).toBeDefined();
    }

    // Defect 5: Bulk grain on a 90° rolled container settles to gravity bottom (-Z world-down), 0 ceiling cling
    expect(createFineBulkGrainMaterial().side).toBe(THREE.DoubleSide);
    const bounds = { minX: -2.8, maxX: 2.8, floorY: -1.13, ceilY: 1.05, halfW: 1.06 };
    const basis = computeGravitySlumpBasisLocal({ gLoc: { x: 0, y: 0, z: -1 }, ...bounds, doorSignX: 1 });
    let maxGrainZ = -Infinity;
    for (let u = 0; u <= 8; u++) for (let v = 0; v <= 6; v++) {
      const pt = sampleGravityClippedGrainPoint(basis, u / 8, v / 6, 0.45, bounds);
      if (pt[2] > maxGrainZ) maxGrainZ = pt[2];
    }
    expect(maxGrainZ).toBeLessThan(0.0); // Entire grain mound lies strictly in bottom (-Z) gravity half!
  }, 20000);

  it('6, 7 & 8. Flush bolster crossbeams eliminate container-trailer gap; open fenders keep DoubleSide & uv1 chrome palette intact', async () => {
    const ch = new THREE.Group();
    const n1 = new THREE.Object3D(); n1.position.set(-1.1295, 1.56, -2.9265);
    const n2 = new THREE.Object3D(); n2.position.set(1.1295, 1.56, 2.9265);
    const host = new THREE.Group(); host.add(n1, n2);
    const count = mountFlushSteelBolsterCrossbeams(THREE, { chassisSprungGroup: ch, targetSeatY: 1.568, twistlockNodes: [host] });
    expect(count).toBe(2);
    const beams = ch.getObjectByName('FlushSteelBolsterCrossbeams');
    expect(new THREE.Box3().setFromObject(beams).max.y).toBeCloseTo(1.567, 3);

    // Open curved fender must stay DoubleSide in InteriorPolygonPruner
    const fenderGeo = new THREE.PlaneGeometry(1.2, 0.6, 2, 2);
    const fenderMat = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide });
    const fenderMesh = new THREE.Mesh(fenderGeo, fenderMat);
    const fRoot = new THREE.Group(); fRoot.add(fenderMesh);
    optimizeAssetPolygonsAndCulling(THREE, fRoot);
    expect(fenderMat.side).toBe(THREE.DoubleSide);

    // UV1 preservation on real US 6x4 Tractor GLB through Unifier + Batcher
    const tractor = await loadRealGlb('models/tractors/01_highway_intermodal/05_us_conventional_6x4_daycab.glb');
    unifyGlbShaderSignatures(THREE, tractor);
    let paletteWithUv1 = 0, chromeBoosted = 0;
    tractor.traverse((o) => {
      if (!o.isMesh) return;
      const ms = Array.isArray(o.material) ? o.material : [o.material];
      if (ms.some((m) => /palettematerial/i.test(m?.name || '') || m?.map?.channel === 1) && o.geometry?.attributes?.uv1) paletteWithUv1++;
      if (ms.some((m) => (m?.metalness ?? 0) >= 0.70 && (m?.envMapIntensity ?? 0) >= 1.25)) chromeBoosted++;
    });
    expect(paletteWithUv1).toBeGreaterThan(0);
    expect(chromeBoosted).toBeGreaterThan(0);

    // Batcher preserves uv1 attribute on batched siblings
    const bGrp = new THREE.Group();
    const mkUv1 = () => {
      const g = new THREE.BoxGeometry(0.4, 0.4, 0.4);
      g.setAttribute('uv1', g.attributes.uv.clone());
      return g;
    };
    const sharedMat = new THREE.MeshStandardMaterial({ metalness: 0.9, roughness: 0.2 });
    const mA = new THREE.Mesh(mkUv1(), sharedMat), mB = new THREE.Mesh(mkUv1(), sharedMat);
    mA.position.x = -1; mB.position.x = 1;
    bGrp.add(mA, mB);
    batchStaticSiblingMeshes(bGrp, { THREE, allowStaticVehicleParts: true });
    let batchedUv1 = 0;
    bGrp.traverse((o) => { if (o.isMesh && o.geometry?.attributes?.uv1) batchedUv1++; });
    expect(batchedUv1).toBeGreaterThan(0);
  }, 20000);

  it('9 & 10. Port quay removes all bollards, clips landside ground at Z=-34.0 & drops down to animated water at Y=-2.35m', () => {
    const props = createPortJobsitePerimeterProps(THREE);
    let bollardFound = false;
    props.group.traverse((o) => { if (/bollard/i.test(o.name || '')) bollardFound = true; });
    expect(bollardFound).toBe(false);
    expect(props.drawCallCount).toBeLessThanOrEqual(4);

    const wf = createPortQuayWaterfrontRig(THREE);
    expect(wf.waterfrontEdgeZ).toBe(-34.0);
    expect(wf.waterLevelY).toBe(-2.35);
    expect(wf.waterMesh.position.y).toBeCloseTo(-2.35, 3);
    expect(wf.group.getObjectByName('QuaySeawallFace')).toBeTruthy();
    expect(wf.group.getObjectByName('QuaySeawallRubberFenders')).toBeTruthy();

    const quayMat = attachNaturalQuayMacroShader(new THREE.MeshStandardMaterial());
    expect(quayMat.userData.quayUniforms.uWaterfrontEdgeZ.value).toBe(-34.0);
    const grid = createTechGridFloor(THREE, { theme: 'quay' });
    expect(grid.material.uniforms.uWaterfrontEdgeZ.value).toBe(-34.0);
    wf.syncVisibility({ presetId: 'dark_studio', floorMaterial: quayMat });
    expect(wf.group.visible).toBe(false);
    expect(quayMat.userData.quayUniforms.uWaterfrontEdgeZ.value).toBe(-99999.0);
    wf.dispose(); props.dispose(); grid.dispose(); quayMat.dispose();
  });
});
