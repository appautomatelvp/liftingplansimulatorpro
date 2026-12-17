// @purpose: Kiểm định v9.9.3 (0mm xuyên cáp tầng trên/dưới qua OOG Demo, chắn bùn cao su đen lì & thép khung lì trên GLB thật, vành đai côn 30m + điều phối viên + hải âu)
import * as THREE from 'three';
import fs from 'fs';
import path from 'path';
import { describe, it, expect } from 'vitest';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { collectActiveSolidObstaclesSI } from '../src/core/ConvexEdgeCableDeflectionSolver.js';
import { solveAndApplySlingEdgeDeflection } from '../src/rigging/CableAndGearBearingCrushSync.js';
import { projectPolylineOutsideCargoObbs } from '../src/sim/rigging/pool/SlackSlingSolidDrapeGuard.js';
import { enforceCablePolylineArcLength } from '../src/rigging/CableArcLengthGuard.js';
import { syncRiggingChainCoherence } from '../src/rigging/DemoRiggingCoherenceSync.js';
import { unifyGlbShaderSignatures } from '../src/graphics/GlbShaderSignatureUnifier.js';
import { normalizeTransportVehicleScene } from '../src/graphics/TransportRigLoader.js';
import { buildTrailerSuspensionVisualRig } from '../src/graphics/TrailerSuspensionVisualRig.js';
import { buildCoupledTractorSuspensionRig } from '../src/graphics/SuspensionBellowsAndLeafRig.js';
import { createPortJobsitePerimeterProps } from '../src/graphics/PortJobsitePerimeterProps.js';
import { createPortLivingEnvironmentRig } from '../src/graphics/PortLivingEnvironmentAndBanksmenRig.js';

function installNodeGlbPolyfills() {
  if (typeof globalThis.self === 'undefined') globalThis.self = globalThis;
  if (typeof globalThis.Image === 'undefined') {
    globalThis.Image = class FakeImage { constructor() { this.width = 1; this.height = 1; } set src(_v) { queueMicrotask(() => this.onload?.()); } };
  }
  if (globalThis.URL && !globalThis.URL.createObjectURL) {
    globalThis.URL.createObjectURL = () => 'blob:node-v993';
    globalThis.URL.revokeObjectURL = () => {};
  }
}

async function parseRealGlb(relPath, kind, deckY = 1.48) {
  installNodeGlbPolyfills();
  await MeshoptDecoder.ready;
  const buf = fs.readFileSync(path.resolve(process.cwd(), 'public', relPath));
  const loader = new GLTFLoader();
  loader.setMeshoptDecoder(MeshoptDecoder);
  const rawScene = await new Promise((resolve, reject) => {
    loader.parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength), '', (g) => resolve(g.scene), reject);
  });
  unifyGlbShaderSignatures(THREE, rawScene, { deduplicateMaterials: true });
  return normalizeTransportVehicleScene(rawScene, kind, deckY);
}

function pointInsideObbMargin(pt, obb, marginM = -0.004) {
  return Math.abs(pt.x - obb.center.x) < obb.halfExtents.x + marginM
    && Math.abs(pt.y - obb.center.y) < obb.halfExtents.y + marginM
    && Math.abs(pt.z - obb.center.z) < obb.halfExtents.z + marginM;
}

describe('SafeLift3D v9.9.3 — Zero Demo/Upper Cable Penetration, Matte Fenders & Steel, 30m Safety Zone', () => {
  it('1. Tier-1 upper slings in Demo NEVER slice inside 42P3 OOG crate (both taut deflection and slack drape/coherence)', () => {
    const state = {
      isoCode: '42P3', cargoType: 'flatrack40hc', beamType: 'spreader', slingType: 'web', demoActive: true,
      L: 12.192, W: 2.438, H: 2.591, measuredDeckTopY: 0.650,
      oogHasCargo: true, oogCargoL: 10.6, oogCargoW: 2.85, oogCargoH: 2.45, weight: 28
    };
    const beamPos = new THREE.Vector3(0, 3.02, -1.75);
    const beamObj = { id: 'spreader', x: beamPos, q: new THREE.Quaternion(), len: 10.8, radius: 0.16, isRestingOnCargo: false };
    const phy = {
      cargoPos: new THREE.Vector3(0, 1.30, 0), cargoQuat: new THREE.Quaternion(),
      hookPos: new THREE.Vector3(0, 4.10, 1.75), groundClearance: 0.0, beams: [beamObj],
      cables: [{ role: 'upper', index: 0, L0: 7.4, tensionT: 2.4, slack: false, broken: false, a: { kind: 'hook' }, b: { kind: 'body', id: 'spreader', body: beamObj } }]
    };
    const obs = collectActiveSolidObstaclesSI({ state, phy });
    const oogObb = obs.find((o) => o.id === 'cargo_oog');
    expect(oogObb).toBeTruthy();

    // Case A: Taut upper bridle angled across OOG crate top edge
    const pHook = new THREE.Vector3(0, 3.85, 1.75), pLug = new THREE.Vector3(-4.2, 3.02, -1.75);
    const tautPts = solveAndApplySlingEdgeDeflection({
      pointA: pHook, pointB: pLug, state, phy, cable: phy.cables[0], meta: { role: 'upper', index: 0 },
      simPad: 0.015, diaMm: 50, tensionN: 24000, segments: 14, allowA: ['hook'], allowB: ['beam:spreader'], obstacles: obs
    });
    expect(Array.isArray(tautPts)).toBe(true);
    for (let i = 1; i < tautPts.length - 1; i++) {
      expect(pointInsideObbMargin(tautPts[i], oogObb, -0.002)).toBe(false);
    }

    // Case B: Slack upper web sling dipping toward OOG roof stays draped strictly on/above OOG roof after ArcGuard & Coherence
    const slackPts = Array.from({ length: 13 }, (_, k) => new THREE.Vector3().lerpVectors(pHook, pLug, k / 12));
    for (let k = 2; k <= 10; k++) slackPts[k].y -= 1.15;
    projectPolylineOutsideCargoObbs(THREE, slackPts, { state, phy, padM: 0.032, endLockA: pHook, endLockB: pLug, skipBeamId: 'beam:spreader' });
    const oofRoofY = oogObb.center.y + oogObb.halfExtents.y;
    enforceCablePolylineArcLength(slackPts, pHook, pLug, 7.2, { isTaut: false, floorY: oofRoofY + 0.02, role: 'upper', preserveObstacleDrape: true });
    for (let k = 1; k < slackPts.length - 1; k++) {
      expect(pointInsideObbMargin(slackPts[k], oogObb, -0.002)).toBe(false);
    }

    // Case C: DemoRiggingCoherenceSync keeps upper taut chord wrapped over OOG roof (never straight-line slicing!)
    const slPool = [{
      group: new THREE.Group(), drawMeta: { role: 'upper', index: 0, slingType: 'web', diaMm: 50 },
      pathPoints: Array.from({ length: 13 }, () => new THREE.Vector3()),
      pinA: pHook.clone(), bowAxisA: new THREE.Vector3(0, -1, 0), parentNormalA: new THREE.Vector3(1, 0, 0),
      pinB: pLug.clone(), bowAxisB: new THREE.Vector3(0, 1, 0), parentNormalB: new THREE.Vector3(0, 0, 1),
      webRibbon: new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial())
    }];
    syncRiggingChainCoherence({ THREE, state, phy, sling3DPool: slPool });
    const midCoh = slPool[0].pathPoints[6];
    expect(midCoh.y).toBeGreaterThanOrEqual(oofRoofY - 0.02);
  });

  it('2. Real trailer & tractor GLBs get matte black rubber fenders and calibrated matte/satin steel with 0 barcode maps', async () => {
    const trailer = await parseRealGlb('models/trailers/01_intermodal_port/03_skeleton_40ft_3axle_straight.glb', 'trailer', 1.48);
    buildTrailerSuspensionVisualRig(THREE, trailer, { trailerSpec: { id: 'SKELETON_40FT_STRAIGHT', deckY: 1.48, dimsM: { L: 12.2, W: 2.44, H: 1.48 } }, deckY: 1.48 });
    let trFenderMat = null, trSteelCount = 0;
    const isWheelNode = (o) => {
      let cur = o;
      while (cur) { if (cur.userData?.isIntactWheelAssembly || /WheelsAxles_Unsprung/i.test(cur.name || '')) return true; cur = cur.parent; }
      return false;
    };
    trailer.traverse((o) => {
      if (!o.isMesh || !o.material) return;
      const ms = Array.isArray(o.material) ? o.material : [o.material];
      const inWheel = isWheelNode(o);
      for (const m of ms) {
        if (m.name === 'FleetMatteBlackFender') trFenderMat = m;
        if (!inWheel && /forged_darksteel|aluminum_brushed|leafspring_steel/i.test(m.name || '')) {
          trSteelCount++;
          expect(m.roughness).toBeGreaterThanOrEqual(0.64);
          expect(m.metalness).toBeLessThanOrEqual(0.45);
          expect(m.map?.image?.width).toBe(1);
        }
      }
    });
    expect(trFenderMat).toBeTruthy();
    expect(trFenderMat.roughness).toBeGreaterThanOrEqual(0.84);
    expect(trFenderMat.metalness).toBeLessThanOrEqual(0.06);
    expect(trFenderMat.color.r).toBeLessThan(0.16);
    expect(trSteelCount).toBeGreaterThan(0);

    const tractor = await parseRealGlb('models/tractors/01_highway_intermodal/02_eu_cabover_4x2_lowdeck_mega.glb', 'tractor', 1.48);
    buildCoupledTractorSuspensionRig(THREE, tractor, { tractorSpec: { id: '02_EU_CABOVER_4X2_LOWDECK_MEGA' }, uniformScale: 1.0 });
    let rearFendersFound = 0, tcChassisCount = 0;
    tractor.traverse((o) => {
      if (!o.isMesh || !o.material) return;
      const ms = Array.isArray(o.material) ? o.material : [o.material];
      const inWheel = isWheelNode(o);
      for (const m of ms) {
        if (m.name === 'FleetMatteBlackFender') {
          rearFendersFound++;
          expect(m.roughness).toBeGreaterThanOrEqual(0.84);
          expect(m.color.b).toBeLessThan(0.16);
        }
        if (!inWheel && /chassis_steel|cast_iron|alu_brushed|diamond_plate/i.test(m.name || '')) {
          tcChassisCount++;
          expect(m.roughness).toBeGreaterThanOrEqual(0.64);
          expect(m.map?.image?.width).toBe(1);
        }
      }
    });
    expect(rearFendersFound).toBeGreaterThan(0);
    expect(tcChassisCount).toBeGreaterThan(0);
  }, 30000);

  it('3. 30m safety cone cordon encloses >= 44 cones at R>=28m and 2 high-vis Banksmen + 16 seagulls stay safe & animated', () => {
    const props = createPortJobsitePerimeterProps(THREE);
    expect(props.drawCallCount).toBeLessThanOrEqual(4);
    expect(props.safetyConeCount).toBeGreaterThanOrEqual(44);
    const cones = props.group.getObjectByName('QuaySafetyConesAndMarkers');
    const m4 = new THREE.Matrix4(), v = new THREE.Vector3();
    for (let i = 0; i < cones.count; i++) {
      cones.getMatrixAt(i, m4); v.setFromMatrixPosition(m4);
      expect(Math.hypot(v.x, v.z)).toBeGreaterThanOrEqual(28.0);
    }

    const living = createPortLivingEnvironmentRig(THREE);
    expect(living.personnelCoords.length).toBe(2);
    for (const [px, pz] of living.personnelCoords) {
      expect(Math.hypot(px, pz)).toBeGreaterThanOrEqual(29.8);
    }
    expect(living.seagullMesh.count).toBe(16);
    living.update(4.2, { windMps: 7.5 });
    living.seagullMesh.getMatrixAt(0, m4); v.setFromMatrixPosition(m4);
    expect(Number.isFinite(v.x) && Number.isFinite(v.y) && v.y > 15).toBe(true);
    expect(living.syncVisibility({ presetId: 'dark_studio' })).toBe(false);
    expect(living.syncVisibility({ presetId: 'industrial_daylight', is2dCad: true })).toBe(false);
    expect(living.syncVisibility({ presetId: 'industrial_daylight', is2dCad: false })).toBe(true);
    props.dispose(); living.dispose();
  });
});
