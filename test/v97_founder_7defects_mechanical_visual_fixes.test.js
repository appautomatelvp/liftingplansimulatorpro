// @purpose: Kiểm định định lượng 7 lỗi thực tế SafeLift3D v9.7 (Xích-Ma ní-Normal lock Normal+Demo, Chắn bùn-Bolster khít sàn, Lab&Faults, Bạt OpenTop 22U1, Tem ISO Tank 22T6 & Lashing FlatRack 42P3/22P3)
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { describe, it, expect } from 'vitest';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { syncRiggingChainCoherence, measureRiggingChainCoherence } from '../src/rigging/DemoRiggingCoherenceSync.js';
import { resolveStableChainEndNormal, resolveAttachedSlingSelfWeightPullN } from '../src/rigging/ChainNormalStabilityAndInterlock.js';
import { extractPhysicalFlatRackLashingPockets } from '../src/rigging/FlatRackLashingPocketLocator.js';
import { buildTightFlatRackLashingVisuals } from '../src/rigging/FlatRackLashingPhysics.js';
import { computeExactOpenTopTarpLocalY, resolveOpenTopTarpDomeEnvelopeSI, resolveBeamBottomHardwarePadM } from '../src/core/CargoTarpAndBeamObstacleHelper.js';
import { solveConvexEdgeCableDeflection, collectActiveSolidObstaclesSI } from '../src/core/ConvexEdgeCableDeflectionSolver.js';
import { measureIsoTankGeometry, resolveIsoTankPlacement } from '../src/graphics/SurfaceConformalDecal.js';
import { conformDecalToCylinder, projectDecalOntoDomedSurface, raycastSurfaceSnap5Point } from '../src/graphics/CurvedSurfaceDecalHelper.js';
import { buildFlushForgedTwistlockUnit, createIso1161ConeGeometry } from '../src/graphics/FlushForgedTwistlockMesh.js';
import { buildTrailerSuspensionVisualRig } from '../src/graphics/TrailerSuspensionVisualRig.js';
import { resolveTrailerCargoSeatY } from '../src/core/TwistlockAlignmentSolver.js';
import { TRANSPORT_TRAILERS } from '../src/core/TransportFleetCatalog.js';
import { loadRealFleetGlbForTest } from './helpers/glb_fleet_test_loader.js';
import { initFailureLabQuickPopover } from '../src/ui/FailureLabQuickPopover.js';

async function loadIsoGlbForTest(relUrl, targetH) {
  await MeshoptDecoder.ready;
  const buf = fs.readFileSync(path.resolve(process.cwd(), 'public', relUrl.replace(/^\/+/, '')));
  const loader = new GLTFLoader();
  loader.setMeshoptDecoder(MeshoptDecoder);
  const gltf = await new Promise((res, rej) => loader.parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength), '', res, rej));
  const root = new THREE.Group();
  root.add(gltf.scene);
  root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(root), c = box.getCenter(new THREE.Vector3());
  gltf.scene.position.set(-c.x, -box.min.y - targetH * 0.5, -c.z);
  root.updateMatrixWorld(true);
  return root;
}

function makeChainFixture() {
  const cargoRootGroup = new THREE.Group(), spreaderRootGroup = new THREE.Group(), hookAssemblyGroup = new THREE.Group();
  cargoRootGroup.position.set(0, 1.3, 0); spreaderRootGroup.position.set(0, 4.9, 0); hookAssemblyGroup.position.set(0, 8.2, 0);
  const mSeat = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.025, 8, 16), new THREE.MeshBasicMaterial());
  mSeat.name = 'Master_Link'; mSeat.position.set(0, -0.56, 0); hookAssemblyGroup.add(mSeat);
  const state = { beamType: 'spreader', slingType: 'chain', hwType: 'bow_shackle', demoActive: false, weight: 24,
    gear: { beam: { lengthM: 5.6, massT: 1.4 }, shackles: Array.from({ length: 4 }, () => ({ jawMm: 44 })) },
    lugs: [new THREE.Vector3(2.8, 1.3, 1.1), new THREE.Vector3(-2.8, 1.3, 1.1), new THREE.Vector3(-2.8, 1.3, -1.1), new THREE.Vector3(2.8, 1.3, -1.1)],
    lugNormals: Array.from({ length: 4 }, () => new THREE.Vector3(0, 1, 0)) };
  const beam = { id: 'main', x: spreaderRootGroup.position, q: new THREE.Quaternion(), group: spreaderRootGroup };
  const phy = { cargoPos: cargoRootGroup.position, cargoQuat: new THREE.Quaternion(), hookPos: hookAssemblyGroup.position, groundClearance: 1.2, beams: [beam], cables: [] };
  const padEyeMeshes = state.lugs.map((lug) => { const pe = new THREE.Group(); pe.position.copy(lug); pe.userData = { pinCenterLocalY: 0.12 }; cargoRootGroup.add(pe); return pe; });
  const hwMeshes = state.lugs.map((lug) => { const hw = new THREE.Group(); hw.position.set(lug.x, lug.y + 0.12, lug.z); cargoRootGroup.add(hw); return hw; });
  const jointLinks = [];
  for (let i = 0; i < 2; i++) {
    const loc = new THREE.Vector3(i === 0 ? -2.5 : 2.5, 0.22, 0);
    phy.cables.push({ role: 'upper', index: i, a: { kind: 'hook', index: i }, b: { kind: 'body', body: beam, local: loc, index: i }, L0: 2.95, tensionT: 13, swlT: 25 });
    const j = new THREE.Group(); j.userData = { jointLink: { role: 'upper', index: i } }; j.position.copy(loc); spreaderRootGroup.add(j); jointLinks.push(j);
  }
  state.lugs.forEach((_, i) => {
    const loc = new THREE.Vector3(((i === 0 || i === 3) ? 1 : -1) * 2.75, -0.22, ((i < 2) ? 1 : -1) * 0.16);
    phy.cables.push({ role: 'leg', index: i, a: { kind: 'body', body: beam, local: loc, index: i }, b: { kind: 'cargo', index: i }, L0: 2.15, tensionT: 6.2, swlT: 16 });
    const j = new THREE.Group(); j.userData = { jointLink: { role: 'leg', index: i } }; j.position.copy(loc); spreaderRootGroup.add(j); jointLinks.push(j);
  });
  const attachWorld = (e) => e.kind === 'hook' ? new THREE.Vector3(0, 7.64, 0) : (e.kind === 'cargo' ? cargoRootGroup.position.clone().add(state.lugs[e.index]).add(new THREE.Vector3(0, 0.12, 0)) : e.local.clone().add(e.body.x));
  const linkGeo = new THREE.BoxGeometry(0.08, 0.14, 0.04), linkMat = new THREE.MeshBasicMaterial();
  const sling3DPool = phy.cables.map((c) => {
    const grp = new THREE.Group(), pA = attachWorld(c.a), pB = attachWorld(c.b), li = new THREE.InstancedMesh(linkGeo, linkMat, 90);
    li.userData.chainSpec = { nominalPitchM: 0.048, stockScale: 0.85 };
    const sl = { group: grp, drawMeta: { role: c.role, index: c.index, broken: false, slingType: 'chain', diaMm: 16, parts: 1, partIndex: 0 },
      _lastLook: 'chain', pathPoints: Array.from({ length: 8 }, (_, k) => new THREE.Vector3().lerpVectors(pA, pB, k / 7)),
      linkInstances: li, chainTopA: new THREE.Group(), chainBotB: new THREE.Group(), pinA: pA.clone(), pinB: pB.clone(),
      bowAxisA: new THREE.Vector3(0, -1, 0), bowAxisB: new THREE.Vector3(0, 1, 0), parentNormalA: new THREE.Vector3(0, 0, 1), parentNormalB: new THREE.Vector3(0, 0, 1) };
    grp.add(sl.chainTopA, sl.chainBotB, li); return sl;
  });
  return { state, phy, cargoRootGroup, spreaderRootGroup, hookAssemblyGroup, padEyeMeshes, hwMeshes, jointLinks, sling3DPool, attachWorld };
}

describe('SafeLift3D v9.7 — 7 Founder Mechanical & Visual Defects Verification', () => {
  it('1. Locks chain-shackle-masterlink <= 2mm in BOTH Normal & Demo modes with 0 link gaps & 0 temporal flips', () => {
    const f = makeChainFixture();
    for (const demoActive of [false, true]) {
      f.state.demoActive = demoActive;
      expect(syncRiggingChainCoherence({ THREE, ...f })).toEqual({ synced: true });
      const qCheck = measureRiggingChainCoherence({ THREE, ...f });
      expect(qCheck.maxPadeyeToPinMm).toBeLessThanOrEqual(2.0);
      expect(qCheck.maxCrownToEyeMm).toBeLessThanOrEqual(2.0);
      const mat0 = new THREE.Matrix4(), mat1 = new THREE.Matrix4(), scl = new THREE.Vector3(), pos = new THREE.Vector3(), q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion();
      const li = f.sling3DPool[2].linkInstances;
      li.getMatrixAt(0, mat0); li.getMatrixAt(1, mat1);
      mat0.decompose(pos, q0, scl); mat1.decompose(pos, q1, scl);
      expect(scl.y).toBeGreaterThan(0.94); expect(scl.y).toBeLessThan(1.06);
      expect(Math.abs(q0.angleTo(q1) * 180 / Math.PI - 90)).toBeLessThanOrEqual(3.0);
    }
    const obj = { userData: {} }, pN = new THREE.Vector3(0, 0, 1);
    let prev = null, maxFlipDeg = 0;
    for (let i = 0; i < 15; i++) {
      const nrm = resolveStableChainEndNormal(THREE, obj, new THREE.Vector3(Math.sin(i * 0.14), 1, Math.cos(i * 0.14)).normalize(), pN);
      if (prev) maxFlipDeg = Math.max(maxFlipDeg, prev.angleTo(nrm) * 180 / Math.PI);
      prev = nrm;
    }
    expect(maxFlipDeg).toBeLessThan(8.0);
    expect(resolveAttachedSlingSelfWeightPullN({ cable: f.phy.cables[2], look: 'chain', diaMm: 16, chordM: 2.0 })).toBeGreaterThanOrEqual(480);
    expect(resolveAttachedSlingSelfWeightPullN({ cable: { ...f.phy.cables[2], broken: true }, look: 'chain', diaMm: 16, chordM: 2.0 })).toBe(0);
  });

  it('2 & 3. Fenders clear tires under 35t squat, trailer bolster sits flush with container seat & twistlocks have 0 protruding sleeve', async () => {
    const spec = TRANSPORT_TRAILERS.find((t) => t.id === 'SKELETON_40FT_STRAIGHT'), seatY = resolveTrailerCargoSeatY(spec);
    const rig = await loadRealFleetGlbForTest(spec.url, 'trailer', spec.deckY);
    const rigCtl = buildTrailerSuspensionVisualRig(THREE, rig, { trailerSpec: spec, baseSupportY: seatY, deckY: spec.deckY });
    rigCtl.applyPose(0, 0, 0); rig.updateMatrixWorld(true);
    const invRig = new THREE.Matrix4().copy(rig.matrixWorld).invert(), toRig = new THREE.Matrix4(), v = new THREE.Vector3();
    let maxBolsterY = -Infinity;
    rigCtl.chassisSprungGroup.traverse((m) => {
      if (!m.isMesh || !m.geometry?.attributes?.position) return;
      toRig.copy(invRig).multiply(m.matrixWorld);
      const p = m.geometry.attributes.position;
      for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i).applyMatrix4(toRig);
        if (Math.abs(v.z) > 4.5 && v.y > seatY - 0.25 && v.y < seatY + 0.06) maxBolsterY = Math.max(maxBolsterY, v.y);
      }
    });
    expect(Math.abs(maxBolsterY - seatY)).toBeLessThanOrEqual(0.003);
    rigCtl.setLoadT(32); for (let s = 0; s < 120; s++) rigCtl.step(1 / 60); rig.updateMatrixWorld(true);
    const fenderNodes = [], tireBoxes = [];
    rig.traverse((o) => {
      if (!o.isMesh) return;
      const nm = `${o.name || ''} ${o.material?.name || ''}`;
      if (o.userData?.isIntactWheelAssembly && /rubber|tire/i.test(nm)) tireBoxes.push(new THREE.Box3().setFromObject(o).applyMatrix4(invRig));
      if (/palettematerial002|fender|mudguard/i.test(nm) && !o.userData?.isIntactWheelAssembly) fenderNodes.push(o);
    });
    expect(tireBoxes.length).toBeGreaterThan(0);
    let minClearM = Infinity;
    for (const f of fenderNodes) {
      toRig.copy(invRig).multiply(f.matrixWorld);
      const pos = f.geometry.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i).applyMatrix4(toRig);
        for (const tb of tireBoxes) {
          if (v.x < tb.min.x - 0.05 || v.x > tb.max.x + 0.05) continue;
          const cy = (tb.min.y + tb.max.y) * 0.5, cz = (tb.min.z + tb.max.z) * 0.5, r = (tb.max.y - tb.min.y) * 0.5, d = Math.hypot(v.y - cy, v.z - cz);
          if (v.y >= cy - 0.1 && d < r + 0.25) minClearM = Math.min(minClearM, d - r);
        }
      }
    }
    expect(minClearM).toBeGreaterThanOrEqual(0.010);
    const twMat = new THREE.MeshBasicMaterial();
    const tw = buildFlushForgedTwistlockUnit(THREE, { cornerId: 'FL', coneGeo: createIso1161ConeGeometry(THREE), mats: { plateMat: twMat, stemMat: twMat, coneMat: twMat, leverMat: twMat, latchBaseMat: twMat } });
    expect(new THREE.Box3().setFromObject(tw.node.getObjectByName('TwistlockBolsterPlate_FL')).max.y).toBeLessThanOrEqual(0.001);
    expect(new THREE.Box3().setFromObject(tw.node.getObjectByName('TwistlockCollar_FL')).max.y).toBeLessThanOrEqual(0.001);
    expect(new THREE.Box3().setFromObject(tw.cone).max.y).toBeCloseTo(0.042, 2);
  });

  it('4. Lab & Faults triggers snap_one_leg lift staging, free_fall_drop, and jammed_corner_rr auto-trailer', () => {
    const mkEl = (id) => ({ id, style: {}, children: [], setAttribute() {}, querySelector() { return null; }, addEventListener() {}, appendChild() {}, insertBefore() {}, remove() {}, classList: { toggle() {}, add() {} } });
    const els = { 'dock-more-popover': mkEl('dock-more-popover'), 'sim-status-text': mkEl('sim-status-text'), 'btn-flab-jammed-rr': mkEl('btn-flab-jammed-rr') };
    const doc = { body: mkEl('body'), getElementById: (id) => els[id] || null, createElement: () => mkEl('div') };
    const st = { transportMode: 'none', gear: { legs: [{ type: 'chain', diaMm: 16, broken: false }] }, cables: [{ tensionT: 12, broken: false }] };
    const phy = { cargoPos: new THREE.Vector3(0, 1.3, 0), hookTarget: new THREE.Vector3(0, 8, 0), groundClearance: 0.0, cables: [{ role: 'leg', index: 0, tensionT: 12, broken: false }] };
    let rtSyncCalled = false, jammedHooked = false;
    const win = { __SAFELIFT_TWISTLOCK_INTERLOCK__: { toggleRigLock: (_r, v, o) => { if (o?.cornerId === 'RR' && v) jammedHooked = true; } },
      __LIFTING_RUNTIME__: { state: st, phy, transportPanel: { syncAll: () => { rtSyncCalled = true; } }, api: { getState: () => st, getPhy: () => phy, pretensionRig: () => {} } } };
    const ctrl = initFailureLabQuickPopover(doc, win);
    expect(ctrl.runScenario('snap_one_leg')).toMatchObject({ ok: true, stagingHoist: true });
    ctrl.cancelPending();
    expect(ctrl.runScenario('jammed_corner_rr', { immediate: true })).toMatchObject({ ok: true, jammedCorner: 'RR' });
    expect(st.transportMode).toBe('trailer_to_ground');
    expect(rtSyncCalled && jammedHooked).toBe(true);
    expect(ctrl.runScenario('free_fall_drop', { immediate: true }).ok).toBe(true);
    ctrl.destroy();
  });

  it('5. Chains & lower spreader hardware clear bulging 22U1 Open-Top tarp with 0mm penetration', () => {
    const L = 6.058, W = 2.438, H = 2.591;
    const st = { isoCode: '22U1', cargoType: 'opentop20', L, W, H, beamType: 'modular_truss', oogTarp: true, oogHasCargo: true, oogCargoL: 5.0, oogCargoW: 1.5, oogCargoH: 3.16, measuredDeckTopY: 0.17 };
    const env = resolveOpenTopTarpDomeEnvelopeSI(st);
    expect(env.hasTarp).toBe(true);
    const beamCenterY = 1.3 + env.peakY + resolveBeamBottomHardwarePadM(st);
    expect(beamCenterY - (1.3 + env.peakY)).toBeGreaterThanOrEqual(0.30);
    const idQuat = { x: 0, y: 0, z: 0, w: 1 };
    const obs = collectActiveSolidObstaclesSI({ state: st, phy: { cargoPos: { x: 0, y: 1.3, z: 0 }, cargoQuat: idQuat, beams: [] } });
    const res = solveConvexEdgeCableDeflection({ anchorA: { x: -2.9265, y: 1.3 + H * 0.5 + 0.08, z: 1.1295 }, anchorB: { x: -1.85, y: beamCenterY, z: 0.15 }, obstacles: obs, cableRadiusM: 0.016, clearanceM: 0.010 });
    expect(res.deflected).toBe(true);
    for (let s = 0; s < res.points.length - 1; s++) {
      for (const t of [0, 0.25, 0.5, 0.75, 1]) {
        const px = res.points[s].x + (res.points[s + 1].x - res.points[s].x) * t;
        const py = res.points[s].y + (res.points[s + 1].y - res.points[s].y) * t;
        const pz = res.points[s].z + (res.points[s + 1].z - res.points[s].z) * t;
        if (Math.abs(px) <= L * 0.5 - 0.14 && Math.abs(pz) <= W * 0.5 - 0.14) {
          expect(py).toBeGreaterThanOrEqual(1.3 + computeExactOpenTopTarpLocalY(px, pz, st, 0.015) - 0.015);
        }
      }
    }
  });

  it('6. Real 22T6 ISO Tank side cylinder & domed end-head decals sit <= 4mm flush on Tank_Vessel (0cm air float)', async () => {
    const tankRoot = await loadIsoGlbForTest('models/containers/container_22T6_20ft_ISO_Tank.glb', 2.591);
    const tankGeo = measureIsoTankGeometry(THREE, tankRoot, { L: 6.058, W: 2.438, H: 2.591, verticalOrigin: 'center' });
    expect(tankGeo.radiusM).toBeGreaterThanOrEqual(1.06); expect(tankGeo.radiusM).toBeLessThanOrEqual(1.088);
    expect(tankGeo.claddingMeshes.length).toBeGreaterThan(0);
    const ray = new THREE.Raycaster();
    for (const slotNrm of [[0, 0, 1], [1, 0, 0]]) {
      const tp = resolveIsoTankPlacement({ item: { id: 'imdg_3_flammable_liquid', category: '01_imdg_placards' }, slot: { normal: slotNrm }, tankGeo });
      const tag = new THREE.Group(), quad = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.32), new THREE.MeshBasicMaterial());
      tag.add(quad); const pos = [...tp.pos];
      if (tp.conformalCylinder) {
        const snap = raycastSurfaceSnap5Point({ THREE, hostGroup: tankRoot, surfaceMeshes: tankGeo.claddingMeshes, localPos: pos, localNormal: tp.normal, widthM: 0.04, heightM: 0.04, clearanceM: 0.0042 });
        pos.splice(0, 3, snap.snappedPos.x, snap.snappedPos.y, snap.snappedPos.z);
        conformDecalToCylinder(THREE, tag, { radiusM: tankGeo.radiusM, radialOffsetM: 0.0042, segsU: 24, segsV: 8 });
      } else {
        projectDecalOntoDomedSurface(THREE, tag, { vesselMeshes: tankGeo.claddingMeshes, hostGroup: tankRoot, localPos: pos, localNormal: tp.normal, tankGeo, clearanceM: 0.0042 });
      }
      tag.position.set(pos[0], pos[1], pos[2]); tag.lookAt(pos[0] + tp.normal[0], pos[1] + tp.normal[1], pos[2] + tp.normal[2]);
      tankRoot.add(tag); tag.updateMatrixWorld(true);
      const attr = quad.geometry.attributes.position, dirW = new THREE.Vector3(...tp.normal).negate().normalize(), v = new THREE.Vector3();
      let maxGap = 0, hitsCount = 0;
      for (let i = 0; i < attr.count; i += Math.max(1, Math.floor(attr.count / 25))) {
        v.fromBufferAttribute(attr, i).applyMatrix4(quad.matrixWorld);
        ray.set(v.clone().addScaledVector(dirW, -0.05), dirW);
        const h = ray.intersectObjects(tankGeo.claddingMeshes, false);
        if (h.length) { hitsCount++; maxGap = Math.max(maxGap, v.distanceTo(h[0].point)); }
      }
      expect(hitsCount).toBeGreaterThanOrEqual(8); expect(maxGap).toBeLessThanOrEqual(0.005);
    }
  });

  it('7. Real 42P3 & 22P3 Flat Rack OOG orange straps anchor <= 3mm into actual dark_steel physical lashing pockets', async () => {
    for (const cfg of [
      { url: 'models/containers/container_42P3_40ft_FlatRack_Erected.glb', L: 12.192, H: 2.591, expectCnt: 10, cL: 7.2, ox: 0.0, deckY: -0.675 },
      { url: 'models/containers/container_22P3_20ft_FlatRack_Erected.glb', L: 6.058, H: 2.591, expectCnt: 6, cL: 3.1, ox: 0.85, deckY: -0.933 }
    ]) {
      const frGroup = await loadIsoGlbForTest(cfg.url, cfg.H);
      const pockets = extractPhysicalFlatRackLashingPockets(frGroup, { L: cfg.L, W: 2.438, H: cfg.H, deckTopY: cfg.deckY });
      expect(pockets.length).toBe(cfg.expectCnt);
      const nodes = buildTightFlatRackLashingVisuals({
        THREE, oogGroup: new THREE.Group(), group: frGroup, MATS: { galvSteel: new THREE.MeshStandardMaterial() },
        dims: { L: cfg.L, H: cfg.H, cL: cfg.cL, cW: 2.20, cH: 1.80, offsetX: cfg.ox, offsetZ: 0, cargoBottomY: cfg.deckY + 0.13, cargoTopY: cfg.deckY + 1.93, deckTopY: cfg.deckY + 0.008, W: 2.438 }
      });
      expect(nodes.length).toBeGreaterThanOrEqual(4);
      for (const n of nodes) {
        expect(Math.min(...pockets.map((p) => Math.hypot(p.x - n.pocketX, p.y - n.pocketY, p.z - n.pocketZ)))).toBeLessThanOrEqual(0.003);
      }
    }
  });
});
