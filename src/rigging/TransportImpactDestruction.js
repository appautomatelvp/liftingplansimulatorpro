// @purpose: Hệ thống móp vỏ biến dạng lưới thật, trầy sơn, tia lửa/bụi bê tông, decal nứt sàn, rung camera & phục hồi 100% khi Reset cho Đầu kéo & Rơ-moóc (SafeLift3D v5.3)
import * as THREE from 'three';
import {
  applyLocalMeshDent,
  restoreAllDentedMeshes,
  spawnFloorImpactDecal,
  clearFloorImpactDecals
} from './DynamicMeshDentingEngine.js';
import { computeKineticImpactDamagePct, createImpactParticleBurstFX } from './ImpactDestructionFX.js';
import { applyDirectionalPlasticImpact, healDirectionalImpactAndDunnage } from '../graphics/DirectionalImpactDentHelper.js';
import { playPhysicsImpactSound } from '../sim/PhysicsImpactAudio.js';

export const MIN_VEHICLE_IMPACT_SPEED_MPS = 1.8;

function applyDentAndScuff(vehicleNode, worldImpactPoint, depthM, radiusM) {
  if (!vehicleNode || !worldImpactPoint) return 0;
  vehicleNode.updateWorldMatrix?.(true, true);
  let dentedVertices = 0;

  vehicleNode.traverse((obj) => {
    if (!obj.isMesh || !obj.geometry?.attributes?.position) return;
    if (obj.userData?.isTwistlockHardware || obj.userData?.noDent) return;
    const inv = new THREE.Matrix4().copy(obj.matrixWorld).invert();
    const worldBox = new THREE.Box3().setFromObject(obj);
    const clampedWorld = worldBox.clampPoint(new THREE.Vector3(worldImpactPoint.x, worldImpactPoint.y, worldImpactPoint.z), new THREE.Vector3());
    const localPt = clampedWorld.applyMatrix4(inv);
    const pos = obj.geometry.attributes.position;
    const beforeArr = obj.geometry.userData._origPositions ? null : new Float32Array(pos.array);
    const didDent = applyLocalMeshDent(obj, localPt, depthM, radiusM);
    if (didDent) {
      if (beforeArr && !obj.geometry.userData._origPositions) obj.geometry.userData._origPositions = beforeArr;
      // Count moved vertices accurately for Golden Test & HUD telemetry
      const orig = obj.geometry.userData._origPositions;
      for (let i = 0; i < pos.count; i++) {
        const dx = pos.array[i * 3] - orig[i * 3];
        const dy = pos.array[i * 3 + 1] - orig[i * 3 + 1];
        const dz = pos.array[i * 3 + 2] - orig[i * 3 + 2];
        if ((dx * dx + dy * dy + dz * dz) > 1e-8) dentedVertices++;
      }
      // Subtle paint scuff darkening + increased roughness on impacted panel (reversible on Reset)
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      mats.forEach((m) => {
        if (!m || !m.color) return;
        if (!m.userData._origColorHex) {
          m.userData._origColorHex = m.color.getHex();
          m.userData._origRoughness = m.roughness;
        }
        m.color.multiplyScalar(0.86);
        if (typeof m.roughness === 'number') m.roughness = Math.min(0.95, m.roughness + 0.18);
      });
    }
  });
  return dentedVertices;
}

export function createTransportImpactDestructionController(win = typeof window !== 'undefined' ? window : null) {
  let fxBurst = null;
  let totalDamagePct = 0;
  let peakForceKn = 0;
  let dentedVertexCount = 0;
  const affectedRoots = new Set();

  const triggerKingpinShearFx = ({ scene, worldPoint }) => {
    if (scene && worldPoint) {
      if (!fxBurst) fxBurst = createImpactParticleBurstFX(scene);
      fxBurst.triggerImpactBurst({ origin: { x: worldPoint.x, y: worldPoint.y, z: worldPoint.z }, intensity: 1.65 });
    }
    try { playPhysicsImpactSound({ closingSpeedMps: 4.5, massKg: 8500, material: 'steel' }); } catch { /* headless */ }
  };

  const triggerCameraShake = (intensity = 0.08) => {
    const cam = win?.sceneRenderer?.camera;
    if (!cam) return;
    const origY = cam.position.y;
    let ticks = 0;
    const shakeTimer = setInterval(() => {
      ticks++;
      if (ticks > 8) {
        clearInterval(shakeTimer);
        cam.position.y = origY;
        return;
      }
      const amp = intensity * (1 - ticks / 9);
      cam.position.y = origY + (ticks % 2 === 0 ? amp : -amp);
    }, 28);
  };

  const evaluateVehicleImpact = ({
    vehicleNode = null,
    scene = null,
    worldImpactPoint = { x: 0, y: 0, z: 0 },
    impactSpeedMps = 0,
    massKg = 8500
  } = {}) => {
    const v = Math.abs(Number(impactSpeedMps) || 0);
    if (v < MIN_VEHICLE_IMPACT_SPEED_MPS) return { triggered: false, damagePct: totalDamagePct, dentedVertexCount, peakForceKn };

    const ekJ = 0.5 * massKg * v * v;
    const estPeakKn = Math.round((massKg * v) / (0.085 * 1000)); // ~85ms concrete crush pulse
    const dmg = Math.max(12, computeKineticImpactDamagePct({ massKg, impactSpeedMps: v }));
    totalDamagePct = Math.max(totalDamagePct, Math.min(100, dmg));
    peakForceKn = Math.max(peakForceKn, estPeakKn);

    const depthM = Math.min(0.34, Math.max(0.16, Math.sqrt(ekJ / 1e6) * 0.24));
    const radiusM = Math.min(1.65, Math.max(0.75, 0.65 + v * 0.12));

    if (vehicleNode) {
      affectedRoots.add(vehicleNode);
      const res = applyDirectionalPlasticImpact({
        scene, targetRoot: vehicleNode, contactWorldPt: worldImpactPoint,
        impulseNormal: { x: 0, y: 1, z: 0 }, massAKg: massKg, normalSpeedMps: v,
        materialA: 'sheet_steel', materialB: 'concrete_quay'
      });
      dentedVertexCount += res.movedVertices || applyDentAndScuff(vehicleNode, worldImpactPoint, depthM, radiusM);
    }

    if (scene) {
      if (!fxBurst) fxBurst = createImpactParticleBurstFX(scene);
      fxBurst.triggerImpactBurst({ origin: { x: worldImpactPoint.x, y: Math.max(0.08, worldImpactPoint.y), z: worldImpactPoint.z }, intensity: Math.min(2.4, 0.9 + v * 0.28) });
      spawnFloorImpactDecal(scene, { x: worldImpactPoint.x, y: 0.015, z: worldImpactPoint.z }, Math.min(1.8, 0.55 + v * 0.16));
      triggerCameraShake(Math.min(0.14, 0.04 + v * 0.014));
    }

    try { playPhysicsImpactSound({ closingSpeedMps: v, massKg, material: 'concrete' }); } catch { /* headless */ }
    return { triggered: true, damagePct: totalDamagePct, peakForceKn, dentedVertexCount, kineticEnergyJ: Math.round(ekJ), dentDepthM: +depthM.toFixed(3) };
  };

  const stepFx = (dt = 1 / 60) => { fxBurst?.step?.(dt, 0); };

  const healAll = (scene = null) => {
    let restoredMeshes = 0;
    const healNode = (root) => {
      if (!root) return;
      restoredMeshes += restoreAllDentedMeshes(root);
      root.traverse?.((o) => {
        if (!o.isMesh) return;
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        mats.forEach((m) => {
          if (m?.userData?._origColorHex !== undefined) {
            m.color?.setHex(m.userData._origColorHex);
            if (m.userData._origRoughness !== undefined) m.roughness = m.userData._origRoughness;
            delete m.userData._origColorHex;
            delete m.userData._origRoughness;
          }
        });
      });
    };
    for (const n of affectedRoots) healNode(n);
    const fleet = scene?.getObjectByName?.('SafeLiftTransportFleetGroup');
    if (fleet) healNode(fleet);
    healDirectionalImpactAndDunnage({ scene, cargoRootGroup: fleet });
    affectedRoots.clear();
    totalDamagePct = 0;
    peakForceKn = 0;
    dentedVertexCount = 0;
    return restoredMeshes;
  };

  return {
    triggerKingpinShearFx,
    evaluateVehicleImpact,
    stepFx,
    healAll,
    getSummary: () => ({ impactDamagePct: totalDamagePct, peakForceKn, dentedVertexCount })
  };
}
