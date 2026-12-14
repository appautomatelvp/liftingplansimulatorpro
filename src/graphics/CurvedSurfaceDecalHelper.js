// @purpose: Bắn tia Raycast 5 điểm khóa tem sát mặt sóng tôn (maxDepth+2mm), uốn cong lưới 16×4 ôm bồn trụ ISO Tank & đo tọa độ tai khóa Door_Right_Pivot
const SHELL_NODE_RE = /(body_shell|door_left|door_right|base_frame|tank_vessel|tank_frame|endwall|corner_casting)/i;

export function collectContainerSurfaceMeshes(root) {
  const meshes = [];
  if (!root) return meshes;
  root.updateMatrixWorld(true);
  root.traverse((obj) => {
    if (!obj.isMesh || obj.visible === false) return;
    if (obj.userData?.isMaritimeTag || obj.userData?.isOogCargo || obj.userData?.noSurfaceRay) return;
    let cur = obj;
    let matched = false;
    while (cur && cur !== root.parent) {
      if (SHELL_NODE_RE.test(cur.name || '')) { matched = true; break; }
      cur = cur.parent;
    }
    if (matched) meshes.push(obj);
  });
  if (!meshes.length) {
    root.traverse((obj) => {
      if (obj.isMesh && obj.visible !== false && !obj.userData?.isMaritimeTag) meshes.push(obj);
    });
  }
  return meshes;
}

export function raycastSurfaceSnap5Point({
  THREE,
  hostGroup,
  surfaceMeshes,
  localPos,
  localNormal,
  widthM = 0.25,
  heightM = 0.25,
  clearanceM = 0.002,
  standoffM = 0.35
} = {}) {
  const nLocal = new THREE.Vector3(localNormal[0], localNormal[1], localNormal[2]).normalize();
  const baseLocal = new THREE.Vector3(localPos[0], localPos[1], localPos[2]);
  if (!hostGroup || !surfaceMeshes?.length) {
    return { snappedPos: baseLocal.clone().addScaledVector(nLocal, clearanceM), snappedNormal: nLocal, hitCount: 0, maxResidualM: 0 };
  }

  hostGroup.updateMatrixWorld(true);
  const invHost = new THREE.Matrix4().copy(hostGroup.matrixWorld).invert();
  const refUp = Math.abs(nLocal.y) > 0.95 ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(0, 1, 0);
  const uAxis = new THREE.Vector3().crossVectors(refUp, nLocal).normalize();
  const vAxis = new THREE.Vector3().crossVectors(nLocal, uAxis).normalize();
  const hw = Math.max(0.04, widthM * 0.42);
  const hh = Math.max(0.04, heightM * 0.42);

  const offsets = [
    [0, 0],
    [-hw, -hh],
    [hw, -hh],
    [-hw, hh],
    [hw, hh]
  ];

  const raycaster = new THREE.Raycaster();
  const dirWorld = nLocal.clone().negate().transformDirection(hostGroup.matrixWorld).normalize();
  let bestDepth = -Infinity;
  let hitCount = 0;

  for (const [du, dv] of offsets) {
    const startLocal = baseLocal.clone()
      .addScaledVector(uAxis, du)
      .addScaledVector(vAxis, dv)
      .addScaledVector(nLocal, standoffM);
    const startWorld = startLocal.applyMatrix4(hostGroup.matrixWorld);
    raycaster.set(startWorld, dirWorld);
    raycaster.near = 0.01;
    raycaster.far = standoffM + 0.65;
    const hits = raycaster.intersectObjects(surfaceMeshes, false);
    if (hits.length > 0) {
      const hitLocal = hits[0].point.clone().applyMatrix4(invHost);
      const depthAlongN = hitLocal.sub(baseLocal).dot(nLocal);
      if (depthAlongN > bestDepth) bestDepth = depthAlongN;
      hitCount++;
    }
  }

  if (hitCount > 0 && Number.isFinite(bestDepth)) {
    return {
      snappedPos: baseLocal.clone().addScaledVector(nLocal, bestDepth + clearanceM),
      snappedNormal: nLocal,
      hitCount,
      maxResidualM: clearanceM
    };
  }
  return {
    snappedPos: baseLocal.clone().addScaledVector(nLocal, clearanceM),
    snappedNormal: nLocal,
    hitCount: 0,
    maxResidualM: clearanceM
  };
}

/**
 * Conforms a flat decal quad mesh onto a horizontal cylindrical shell (ISO Tank Tank_Vessel)
 * of radius R + radialOffsetM using a 16x4 subdivided mesh so edges hug the barrel curvature <= 2.5 mm.
 */
export function conformDecalToCylinder(THREE, tagObj, { radiusM = 1.12, radialOffsetM = 0.0025, segsU = 16, segsV = 4 } = {}) {
  if (!THREE || !tagObj || !(radiusM > 0.2)) return false;
  const R = radiusM + radialOffsetM;
  let wrappedAny = false;

  tagObj.traverse((obj) => {
    if (!obj.isMesh || !obj.geometry) return;
    obj.geometry.computeBoundingBox();
    const bb = obj.geometry.boundingBox;
    if (!bb) return;
    const w = Math.max(0.05, bb.max.x - bb.min.x);
    const h = Math.max(0.05, bb.max.y - bb.min.y);
    const d = Math.abs(bb.max.z - bb.min.z);
    if (d > 0.03) return; // Skip thick 3D hardware

    const curved = new THREE.PlaneGeometry(w, h, segsU, segsV);
    const pos = curved.attributes.position;
    const nrm = curved.attributes.normal;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vy = pos.getY(i);
      // Cylinder axis runs along local X (container length); wrap vertical vy along circular barrel arc
      const theta = vy / R;
      const cy = R * Math.sin(theta);
      const cz = R * Math.cos(theta) - R;
      pos.setXYZ(i, vx, cy, cz);
      nrm.setXYZ(i, 0, Math.sin(theta), Math.cos(theta));
    }
    pos.needsUpdate = true;
    nrm.needsUpdate = true;
    curved.computeBoundingBox();
    curved.computeBoundingSphere();
    obj.geometry.dispose?.();
    obj.geometry = curved;
    wrappedAny = true;
  });
  return wrappedAny;
}

export function measureTankVesselCylinder(THREE, surfaceRoot) {
  if (!THREE || !surfaceRoot) return null;
  let tankMesh = null;
  surfaceRoot.traverse((o) => {
    if (!tankMesh && /tank_vessel/i.test(o.name || '')) tankMesh = o;
  });
  if (!tankMesh) return null;
  surfaceRoot.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(tankMesh);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);
  const radiusM = Math.max(0.55, Math.min(size.y, size.z) * 0.5);
  return { radiusM, centerWorld: center, mesh: tankMesh };
}

export function findDoorRightLatchAnchor(THREE, surfaceRoot) {
  if (!THREE || !surfaceRoot) return null;
  let doorRight = null;
  surfaceRoot.traverse((o) => {
    if (!doorRight && /door_right_pivot/i.test(o.name || '')) doorRight = o;
  });
  if (!doorRight) return null;
  doorRight.updateMatrixWorld(true);
  const invDoor = new THREE.Matrix4().copy(doorRight.matrixWorld).invert();
  const box = new THREE.Box3();
  let foundRod = false;

  doorRight.traverse((m) => {
    if (!m.isMesh || !m.material) return;
    const mats = Array.isArray(m.material) ? m.material : [m.material];
    const isRodMat = mats.some((mt) => /galv_steel|dark_steel/i.test(mt?.name || ''));
    if (!isRodMat) return;
    const mb = new THREE.Box3().setFromObject(m);
    if (!foundRod) { box.copy(mb); foundRod = true; }
    else box.union(mb);
  });

  if (!foundRod) box.setFromObject(doorRight);
  const maxWorld = new THREE.Vector3(box.max.x + 0.012, box.min.y + (box.max.y - box.min.y) * 0.34, (box.min.z + box.max.z) * 0.5);
  const localLatch = maxWorld.clone().applyMatrix4(invDoor);
  return { doorRightNode: doorRight, localLatch };
}
