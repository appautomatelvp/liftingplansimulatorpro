// @purpose: Biến dạng móp lưới 3D cục bộ đúng hướng pháp tuyến va chạm, vết cày trầy sơn lộ thép, nghiền dẹp đà gỗ kê & khôi phục 100% <0.0001m khi Reset
import * as THREE from 'three';
import { computeElastoplasticRestitution } from '../core/PlasticImpactRestitutionModel.js';
import { createImpactParticleBurstFX } from '../rigging/ImpactDestructionFX.js';
import { spawnFloorImpactDecal, clearFloorImpactDecals, restoreAllDentedMeshes } from '../rigging/DynamicMeshDentingEngine.js';
import { resetBearingCrushAndStiction } from '../rigging/CableAndGearBearingCrushSync.js';
import { resetMechanicalBearingStates } from '../rigging/MechanicalBearingAndJitterGuard.js';

export const MIN_DIRECTIONAL_DENT_SPEED_MPS = 0.45;
const _invMat = new THREE.Matrix4();
const _box = new THREE.Box3();
const _wPt = new THREE.Vector3();
const _localPt = new THREE.Vector3();
const _localDir = new THREE.Vector3();
const _rawSteelColor = new THREE.Color('#64748b');

function getSceneFx(scene) {
  if (!scene) return null;
  if (!scene.userData) scene.userData = {};
  if (!scene.userData._v93ImpactFx) scene.userData._v93ImpactFx = createImpactParticleBurstFX(scene);
  return scene.userData._v93ImpactFx;
}

function applyDirectionalDentToMesh(mesh, localPt, localInwardDir, depthM, radiusM, scrapeIntensity = 0) {
  const geo = mesh?.geometry;
  const pos = geo?.attributes?.position;
  if (!pos || !localPt || depthM <= 0.001) return 0;
  if (!geo.userData._origPositions) geo.userData._origPositions = new Float32Array(pos.array);

  const r = Math.max(0.10, radiusM);
  const rOuter = r * 1.35;
  const cappedDepth = Math.min(0.16, depthM);
  const dxN = localInwardDir.x, dyN = localInwardDir.y, dzN = localInwardDir.z;
  let moved = 0;

  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i), vy = pos.getY(i), vz = pos.getZ(i);
    const d = Math.hypot(vx - localPt.x, vy - localPt.y, vz - localPt.z);
    if (d > rOuter) continue;
    const disp = d <= r
      ? cappedDepth * Math.pow(1 - d / r, 2)
      : -cappedDepth * 0.14 * Math.pow(1 - (d - r) / (rOuter - r), 2);
    pos.setXYZ(i, vx + dxN * disp, vy + dyN * disp, vz + dzN * disp);
    moved++;
  }
  if (moved > 0) {
    pos.needsUpdate = true;
    geo.computeVertexNormals();
    if (scrapeIntensity > 0.05) {
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      mats.forEach((m) => {
        if (!m || !m.color) return;
        if (m.userData._origMatColorHex === undefined) {
          m.userData._origMatColorHex = m.color.getHex();
          m.userData._origMatRoughness = m.roughness;
          m.userData._origMatMetalness = m.metalness;
        }
        m.color.lerp(_rawSteelColor, Math.min(0.45, scrapeIntensity * 0.35));
        if (typeof m.roughness === 'number') m.roughness = Math.min(0.95, m.roughness + 0.16);
        if (typeof m.metalness === 'number') m.metalness = Math.min(0.85, m.metalness + 0.18);
      });
    }
  }
  return moved;
}

export function applyTimberDunnageCrushVisual(dunnageGroup, contactWorldPt, massAKg = 20000, normalSpeedMps = 0) {
  if (!dunnageGroup?.visible || normalSpeedMps < MIN_DIRECTIONAL_DENT_SPEED_MPS) return 0;
  dunnageGroup.updateMatrixWorld?.(true);
  const wp = new THREE.Vector3(contactWorldPt?.x || 0, contactWorldPt?.y || 0, contactWorldPt?.z || 0);
  const crushSeverity = Math.min(1, ((massAKg / 30000) * (normalSpeedMps / 4.5)));
  if (crushSeverity < 0.12) return 0;

  let crushedCount = 0;
  const targets = [];
  dunnageGroup.traverse((obj) => {
    if (obj.userData?.noCADEdge || obj === dunnageGroup || obj.name === 'DunnageSiteAssembly') return;
    const isSleeperGroup = obj.type === 'Group' && obj.parent?.name === 'DunnageSiteAssembly';
    const isLooseBeamMesh = obj.isMesh && !obj.parent?.isGroup?.valueOf?.() && obj.name?.toLowerCase?.().includes('beam');
    if (isSleeperGroup || isLooseBeamMesh || (obj.isMesh && obj.parent === dunnageGroup && !obj.userData?.noCADEdge)) {
      targets.push(obj);
    }
  });
  for (const obj of targets) {
    _box.setFromObject(obj);
    if (_box.isEmpty()) continue;
    const distXZ = Math.hypot(Math.max(_box.min.x - wp.x, 0, wp.x - _box.max.x), Math.max(_box.min.z - wp.z, 0, wp.z - _box.max.z));
    if (distXZ > 2.2) continue;
    if (!obj.userData._origDunnagePose) {
      obj.userData._origDunnagePose = { pos: obj.position.clone(), scale: obj.scale.clone(), rot: obj.rotation.clone() };
    }
    const orig = obj.userData._origDunnagePose;
    const flatY = Math.max(0.52, 1 - 0.46 * crushSeverity);
    obj.scale.set(orig.scale.x * (1 + 0.14 * crushSeverity), orig.scale.y * flatY, orig.scale.z * (1 + 0.08 * crushSeverity));
    obj.position.y = orig.pos.y * flatY;
    obj.rotation.z = orig.rot.z + ((wp.x >= 0 ? -1 : 1) * 0.05 * crushSeverity);
    crushedCount++;
  }
  return crushedCount;
}

export function applyDirectionalPlasticImpact({
  scene = null,
  targetRoot = null,
  contactWorldPt = { x: 0, y: 0, z: 0 },
  impulseNormal = { x: 0, y: 1, z: 0 },
  tangentialVel = { x: 0, y: 0, z: 0 },
  massAKg = 20000,
  massBKg = Infinity,
  normalSpeedMps = 0,
  materialA = 'sheet_steel',
  materialB = 'concrete_quay',
  dunnageGroup = null
} = {}) {
  const spd = Math.abs(Number(normalSpeedMps) || 0);
  if (spd < MIN_DIRECTIONAL_DENT_SPEED_MPS) return { triggered: false, movedVertices: 0, crushedDunnageCount: 0 };

  const ep = computeElastoplasticRestitution({ massAKg, massBKg, normalSpeedMps: spd, materialA, materialB });
  const tanSpd = Math.hypot(tangentialVel?.x || 0, tangentialVel?.z || 0);
  const scrape = Math.min(1, tanSpd * 0.35 + (ep.plasticEnergyJ / 350000) * 0.5);
  const depthM = Math.min(0.16, Math.max(0.025, ep.dentDepthAM));
  const radiusM = Math.max(0.28, ep.dentRadiusM);

  const wInward = new THREE.Vector3(impulseNormal?.x || 0, impulseNormal?.y ?? 1, impulseNormal?.z || 0);
  if (wInward.lengthSq() < 1e-6) wInward.set(0, 1, 0);
  wInward.normalize();
  _wPt.set(contactWorldPt?.x || 0, contactWorldPt?.y || 0, contactWorldPt?.z || 0);

  let movedVertices = 0;
  let dentedMeshes = 0;
  if (targetRoot) {
    targetRoot.updateMatrixWorld?.(true);
    targetRoot.traverse((obj) => {
      if (!obj.isMesh || !obj.geometry?.attributes?.position) return;
      if (obj.userData?.isTwistlockHardware || obj.userData?.noDent) return;
      _box.setFromObject(obj);
      const nearDist = _box.distanceToPoint(_wPt);
      if (nearDist > radiusM * 1.45) return;
      _invMat.copy(obj.matrixWorld).invert();
      _box.clampPoint(_wPt, _localPt);
      if (_box.containsPoint(_wPt)) {
        const ax = Math.abs(wInward.x), ay = Math.abs(wInward.y), az = Math.abs(wInward.z);
        if (ay >= ax && ay >= az) _localPt.y = wInward.y >= 0 ? _box.min.y : _box.max.y;
        else if (ax >= az) _localPt.x = wInward.x >= 0 ? _box.min.x : _box.max.x;
        else _localPt.z = wInward.z >= 0 ? _box.min.z : _box.max.z;
      }
      _localPt.applyMatrix4(_invMat);
      _localDir.copy(wInward).transformDirection(_invMat).normalize();
      const moved = applyDirectionalDentToMesh(obj, _localPt, _localDir, depthM, radiusM, scrape);
      if (moved > 0) { movedVertices += moved; dentedMeshes++; }
    });
  }

  const dunnageGrp = dunnageGroup || scene?.getObjectByName?.('Timber_Dunnage') || scene?.getObjectByName?.('JobsiteDunnageAndSlopeGroup') || null;
  const crushedDunnageCount = dunnageGrp ? applyTimberDunnageCrushVisual(dunnageGrp, contactWorldPt, massAKg, spd) : 0;

  let decal = null;
  if (scene) {
    getSceneFx(scene)?.triggerImpactBurst({
      origin: { x: _wPt.x, y: Math.max(0.05, _wPt.y), z: _wPt.z },
      intensity: Math.min(2.4, 0.65 + (ep.plasticEnergyJ / 180000))
    });
    decal = spawnFloorImpactDecal(scene, { x: _wPt.x, y: 0.008, z: _wPt.z }, Math.min(2.0, 0.45 + radiusM * 0.6));
  }

  return { triggered: true, movedVertices, dentedMeshes, crushedDunnageCount, decal, elastoplastic: ep };
}

export function healDirectionalImpactAndDunnage({ scene = null, cargoRootGroup = null, dunnageGroup = null } = {}) {
  resetBearingCrushAndStiction();
  resetMechanicalBearingStates();
  let restored = 0;
  const healRoot = (root) => {
    if (!root) return;
    restored += restoreAllDentedMeshes(root);
    root.traverse?.((obj) => {
      if (obj.userData?._origDunnagePose) {
        const p = obj.userData._origDunnagePose;
        obj.position.copy(p.pos);
        obj.scale.copy(p.scale);
        obj.rotation.copy(p.rot);
        delete obj.userData._origDunnagePose;
        restored++;
      }
      if (!obj.isMesh) return;
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      mats.forEach((m) => {
        if (m?.userData?._origMatColorHex !== undefined) {
          m.color?.setHex(m.userData._origMatColorHex);
          if (m.userData._origMatRoughness !== undefined) m.roughness = m.userData._origMatRoughness;
          if (m.userData._origMatMetalness !== undefined) m.metalness = m.userData._origMatMetalness;
          delete m.userData._origMatColorHex;
          delete m.userData._origMatRoughness;
          delete m.userData._origMatMetalness;
        }
      });
    });
  };
  if (cargoRootGroup) healRoot(cargoRootGroup);
  if (dunnageGroup) healRoot(dunnageGroup);
  if (scene) {
    healRoot(scene);
    clearFloorImpactDecals(scene);
  }
  return restored;
}
