// @purpose: Dựng khối 3D thật trong cảnh cho Pa-lăng xích, Miếng lót góc, vòng quấn Choker/Basket & tính lực ghìm Tagline đơn phương thật + Waypoint HookTarget (SafeLift3D v4.2 Pha 3)

import * as THREE from 'three';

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
  const wingA = new THREE.Mesh(new THREE.BoxGeometry(lengthM, 0.028, 0.15), padMat);
  wingA.position.set(0, 0.014, -0.075);
  const wingB = new THREE.Mesh(new THREE.BoxGeometry(lengthM, 0.15, 0.028), padMat);
  wingB.position.set(0, -0.075, 0.014);
  g.add(wingA, wingB);
  return g;
}

function disposeChildren(group) {
  while (group.children.length) {
    const ch = group.children.pop();
    ch.traverse?.((n) => {
      n.geometry?.dispose?.();
      if (Array.isArray(n.material)) n.material.forEach((m) => m?.dispose?.());
      else n.material?.dispose?.();
    });
  }
}

/**
 * Renders REAL 3D Corner Protectors, Chain Hoist blocks & Choker/Basket wrap bands
 * directly onto the live 3D scene synchronized with cargo position & dimensions.
 */
export function syncHitchGearVisuals3D({ scene, state, phy } = {}) {
  if (!scene || !state) return null;
  let root = scene.getObjectByName('SafeLiftRealHitchGear3D');
  if (!root) {
    root = new THREE.Group();
    root.name = 'SafeLiftRealHitchGear3D';
    scene.add(root);
  }
  disposeChildren(root);

  const L = Number(state.L) || 6.0;
  const W = Number(state.W) || 2.4;
  const H = Number(state.H) || 2.5;
  const cx = Number(phy?.cargoPos?.x) || 0;
  const cy = Number(phy?.cargoPos?.y) || H * 0.5;
  const cz = Number(phy?.cargoPos?.z) || 0;
  root.position.set(cx, cy, cz);
  if (phy?.cargoQuat) root.quaternion.copy(phy.cargoQuat);

  const hitchMode = state.hitchMode || 'direct';
  const halfL = L * 0.42;
  const halfW = W * 0.5;
  const halfH = H * 0.5;

  // 1. Real 3D Corner Protectors on cargo upper edges
  if (state.cornerProtectors) {
    const corners = [
      [-halfL, halfH, halfW, 0],
      [halfL, halfH, halfW, 0],
      [-halfL, halfH, -halfW, Math.PI],
      [halfL, halfH, -halfW, Math.PI]
    ];
    corners.forEach(([x, y, z, ry]) => {
      const pad = buildCornerProtectorMesh3D(0.36);
      pad.position.set(x, y, z);
      pad.rotation.y = ry;
      root.add(pad);
    });
  }

  // 2. Real 3D Choker / Basket wrap bands around the cargo girth
  if (hitchMode === 'choker' || hitchMode === 'basket') {
    const wrapMat = new THREE.MeshStandardMaterial({
      color: hitchMode === 'choker' ? 0xf97316 : 0x10b981,
      roughness: 0.75,
      metalness: 0.1
    });
    const bandOffsets = [-halfL * 0.72, halfL * 0.72];
    bandOffsets.forEach((bx) => {
      const top = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.03, W + 0.08), wrapMat);
      top.position.set(bx, halfH + 0.02, 0);
      const bot = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.03, W + 0.08), wrapMat);
      bot.position.set(bx, -halfH - 0.02, 0);
      const sL = new THREE.Mesh(new THREE.BoxGeometry(0.11, H + 0.06, 0.03), wrapMat);
      sL.position.set(bx, 0, halfW + 0.025);
      const sR = new THREE.Mesh(new THREE.BoxGeometry(0.11, H + 0.06, 0.03), wrapMat);
      sR.position.set(bx, 0, -halfW - 0.025);
      root.add(top, bot, sL, sR);
    });
  }

  // 3. Real 3D Chain Hoists inline on legs with non-zero CoG trim
  const deltas = Array.isArray(state.legDeltaL) ? state.legDeltaL : [];
  const lugOffsets = [[-halfL, halfH + 0.75, -halfW * 0.85], [halfL, halfH + 0.75, -halfW * 0.85], [halfL, halfH + 0.75, halfW * 0.85], [-halfL, halfH + 0.75, halfW * 0.85]];
  deltas.forEach((d, idx) => {
    if (Math.abs(Number(d) || 0) >= 0.01 && lugOffsets[idx]) {
      const hoist = buildChainHoistMesh3D();
      hoist.position.set(...lugOffsets[idx]);
      root.add(hoist);
    }
  });

  return root;
}
