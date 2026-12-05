// @purpose: Dựng khối 3D thật cho Pa-lăng xích, Miếng lót góc, vòng quấn Choker/Basket & tính lực ghìm Tagline đơn phương thật + Waypoint HookTarget (SafeLift3D v4.2 Pha 3)

import * as THREE from 'three';

/**
 * Computes unilateral Tagline restoring force (pull-only, zero push) to damp cargo swing
 * and steer cargo yaw toward targetYawRad in Rapier3D.
 */
export function computeTaglineRestoringForceN({
  anchorWorld,
  operatorWorld,
  restLengthM = 8.0,
  stiffnessNPerM = 4500,
  maxPullN = 1200
} = {}) {
  if (!anchorWorld || !operatorWorld) return { fx: 0, fy: 0, fz: 0, tensionN: 0, taut: false };
  const dx = (operatorWorld.x || 0) - (anchorWorld.x || 0);
  const dy = (operatorWorld.y || 0) - (anchorWorld.y || 0);
  const dz = (operatorWorld.z || 0) - (anchorWorld.z || 0);
  const dist = Math.hypot(dx, dy, dz);
  if (dist <= restLengthM || dist < 1e-4) {
    return { fx: 0, fy: 0, fz: 0, tensionN: 0, taut: false };
  }
  const stretch = dist - restLengthM;
  const tensionN = Math.min(maxPullN, stretch * stiffnessNPerM);
  const inv = tensionN / dist;
  return { fx: dx * inv, fy: dy * inv, fz: dz * inv, tensionN, taut: true };
}

/**
 * Interpolates a real physical hook target along user-defined Waypoints [(x, y, z, yawDeg)]
 * using smooth S-curve easing for Rapier3D kinematic hook_block control.
 */
export function interpolateWaypointHookTarget(waypoints = [], progress01 = 0) {
  if (!Array.isArray(waypoints) || waypoints.length === 0) return { x: 0, y: 8, z: 0, yawDeg: 0 };
  if (waypoints.length === 1) return { ...waypoints[0] };
  const t = Math.max(0, Math.min(1, progress01));
  const s = t * t * (3 - 2 * t);
  const scaled = s * (waypoints.length - 1);
  const idx = Math.min(waypoints.length - 2, Math.floor(scaled));
  const localT = scaled - idx;
  const a = waypoints[idx];
  const b = waypoints[idx + 1];
  return {
    x: (a.x || 0) + ((b.x || 0) - (a.x || 0)) * localT,
    y: (a.y || 0) + ((b.y || 0) - (a.y || 0)) * localT,
    z: (a.z || 0) + ((b.z || 0) - (a.z || 0)) * localT,
    yawDeg: (a.yawDeg || 0) + ((b.yawDeg || 0) - (a.yawDeg || 0)) * localT
  };
}

export function buildChainHoistMesh3D() {
  const g = new THREE.Group();
  g.name = 'real_chain_hoist_3d';
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.45, roughness: 0.38 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.78, roughness: 0.30 });
  const housing = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.16, 16), bodyMat);
  housing.rotation.x = Math.PI / 2;
  const topHook = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.015, 10, 18), steelMat);
  topHook.position.y = 0.14;
  const botHook = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.015, 10, 18), steelMat);
  botHook.position.y = -0.14;
  g.add(housing, topHook, botHook);
  return g;
}

export function buildCornerProtectorMesh3D(lengthM = 0.32) {
  const g = new THREE.Group();
  g.name = 'real_corner_protector_3d';
  const padMat = new THREE.MeshStandardMaterial({ color: 0xeab308, metalness: 0.05, roughness: 0.72 });
  const wingA = new THREE.Mesh(new THREE.BoxGeometry(lengthM, 0.025, 0.14), padMat);
  wingA.position.set(0, 0.0125, -0.07);
  const wingB = new THREE.Mesh(new THREE.BoxGeometry(lengthM, 0.14, 0.025), padMat);
  wingB.position.set(0, -0.07, 0.0125);
  g.add(wingA, wingB);
  return g;
}
