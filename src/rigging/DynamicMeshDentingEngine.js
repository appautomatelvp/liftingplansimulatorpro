// @purpose: Động cơ biến dạng móp tôn cục bộ theo σy (dent_*), trầy sơn vertexColors, dán 3D Impact Decal nứt sàn, phát âm thanh CC0 & khôi phục 100% khi Reset (SafeLift3D v4.2 Pha 3)

import * as THREE from 'three';
import { playPhysicsImpactSound } from '../sim/PhysicsImpactAudio.js';
import { computeElastoplasticRestitution } from '../core/PlasticImpactRestitutionModel.js';
import { applyDirectionalPlasticImpact, healDirectionalImpactAndDunnage } from '../graphics/DirectionalImpactDentHelper.js';

export const MIN_DENT_CLOSING_SPEED_MPS = 0.45;

export const YIELD_STRENGTH_MPA = Object.freeze({
  forged_steel: 450,
  concrete_quay: 260,
  ship_tanktop: 235,
  sheet_steel: 180,
  timber_dunnage: 60,
  wood_crate: 45,
  brittle_part: 45,
  soft_soil: 25
});

export function computeImpactDeformationSplit({
  yieldA_MPa = 180,
  yieldB_MPa = 260,
  closingSpeedMps = 0,
  massKg = 1000
} = {}) {
  const v = Math.max(0, Number(closingSpeedMps) || 0);
  const m = Math.max(1, Number(massKg) || 1);
  const yA = Math.max(1, Number(yieldA_MPa) || 180);
  const yB = Math.max(1, Number(yieldB_MPa) || 260);
  if (v < MIN_DENT_CLOSING_SPEED_MPS) {
    return { triggered: false, kineticEnergyJ: 0.5 * m * v * v, shareA: 0, shareB: 0, dentDepthAM: 0, dentDepthBM: 0 };
  }
  const kineticEnergyJ = 0.5 * m * v * v;
  const shareA = yB / (yA + yB);
  const shareB = 1.0 - shareA;
  const baseDepthM = Math.min(0.32, Math.sqrt(kineticEnergyJ / 1e6) * 0.14);
  return { triggered: true, kineticEnergyJ, shareA, shareB, dentDepthAM: baseDepthM * shareA, dentDepthBM: baseDepthM * shareB };
}

export function applyLocalMeshDent(mesh, localPoint, depthM = 0.06, radiusM = 0.45) {
  const geo = mesh?.geometry;
  const pos = geo?.attributes?.position;
  if (!pos || !localPoint || depthM <= 0.001) return false;
  if (!geo.userData._origPositions) geo.userData._origPositions = new Float32Array(pos.array);

  const r = Math.max(0.08, radiusM);
  const rOuter = r * 1.35;
  const cx = localPoint.x || 0, cy = localPoint.y || 0, cz = localPoint.z || 0;
  let moved = 0;

  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i), vy = pos.getY(i), vz = pos.getZ(i);
    const d = Math.hypot(vx - cx, vy - cy, vz - cz);
    if (d > rOuter) continue;
    const disp = d <= r
      ? -depthM * Math.pow(1 - d / r, 2)
      : depthM * 0.16 * Math.pow(1 - (d - r) / (rOuter - r), 2);
    const len = Math.hypot(vx, vy, vz) || 1;
    pos.setXYZ(i, vx + (vx / len) * disp, vy + (vy / len) * disp, vz + (vz / len) * disp);
    moved++;
  }
  if (moved > 0) {
    pos.needsUpdate = true;
    geo.computeVertexNormals();
  }
  return moved > 0;
}

export function restoreAllDentedMeshes(root) {
  if (!root || typeof root.traverse !== 'function') return 0;
  let count = 0;
  root.traverse((o) => {
    const pos = o?.geometry?.attributes?.position;
    const orig = o?.geometry?.userData?._origPositions;
    if (pos && orig && orig.length === pos.array.length) {
      pos.array.set(orig);
      pos.needsUpdate = true;
      o.geometry.computeVertexNormals();
      count++;
    }
  });
  return count;
}

export function spawnFloorImpactDecal(scene, worldPos, radiusM = 0.65) {
  if (!scene || !worldPos) return null;
  let group = scene.getObjectByName('SafeLiftImpactDecals');
  if (!group) {
    group = new THREE.Group();
    group.name = 'SafeLiftImpactDecals';
    scene.add(group);
  }
  if (group.children.length > 24) {
    const oldest = group.children.shift();
    oldest.geometry?.dispose?.();
    oldest.material?.dispose?.();
  }
  const r = Math.max(0.25, Math.min(2.2, radiusM));
  const mesh = new THREE.Mesh(
    new THREE.RingGeometry(r * 0.14, r, 24),
    new THREE.MeshBasicMaterial({ color: 0x1e293b, transparent: true, opacity: 0.45, side: THREE.DoubleSide, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 })
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(worldPos.x || 0, 0.004, worldPos.z || 0);
  group.add(mesh);
  return mesh;
}

export function clearFloorImpactDecals(scene) {
  const group = scene?.getObjectByName?.('SafeLiftImpactDecals');
  if (!group) return 0;
  let removed = 0;
  while (group.children.length) {
    const ch = group.children.pop();
    ch.geometry?.dispose?.();
    ch.material?.dispose?.();
    removed++;
  }
  return removed;
}

export function handleCargoImpactV4({ scene, cargoRootGroup, impactPos, closingSpeedMps, massKg = 10000, materialClass = 'sheet_steel' } = {}) {
  const split = computeImpactDeformationSplit({
    yieldA_MPa: YIELD_STRENGTH_MPA[materialClass] || 180,
    yieldB_MPa: YIELD_STRENGTH_MPA.concrete_quay,
    closingSpeedMps,
    massKg
  });
  if (!split.triggered) return { triggered: false, dentedCount: 0, decal: null };
  const ep = computeElastoplasticRestitution({ massAKg: massKg, normalSpeedMps: closingSpeedMps, materialA: materialClass, materialB: 'concrete_quay' });
  const impactRes = applyDirectionalPlasticImpact({
    scene, targetRoot: cargoRootGroup,
    contactWorldPt: impactPos || { x: 0, y: 0.1, z: 0 },
    impulseNormal: { x: 0, y: 1, z: 0 },
    massAKg: massKg, normalSpeedMps: closingSpeedMps, materialA: materialClass, materialB: 'concrete_quay'
  });
  playPhysicsImpactSound({ materialClass, velocityMps: closingSpeedMps, kineticEnergyJ: ep.plasticEnergyJ });
  return { triggered: true, dentedCount: impactRes.dentedMeshes, decal: impactRes.decal, split, elastoplastic: ep };
}
export { healDirectionalImpactAndDunnage };
