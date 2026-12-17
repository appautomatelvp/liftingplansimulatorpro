// @purpose: Raycast 5 điểm khóa tem sóng tôn (+2mm), uốn trụ 24×8 & chiếu chỏm cầu 12×12 Tank_Vessel ISO Tank, đo tai khóa Door_Right_Pivot
const SHELL_NODE_RE = /(body_shell|door_left|door_right|base_frame|tank_vessel|tank_frame|endwall|corner_casting)/i;

export function collectContainerSurfaceMeshes(root) {
  const meshes = [];
  if (!root) return meshes;
  root.updateMatrixWorld(true);
  root.traverse((obj) => {
    if (!obj.isMesh || obj.visible === false || obj.userData?.isMaritimeTag || obj.userData?.isOogCargo || obj.userData?.noSurfaceRay) return;
    let cur = obj, matched = false;
    while (cur && cur !== root.parent) {
      if (SHELL_NODE_RE.test(cur.name || '')) { matched = true; break; }
      cur = cur.parent;
    }
    if (matched) meshes.push(obj);
  });
  if (!meshes.length) {
    root.traverse((obj) => { if (obj.isMesh && obj.visible !== false && !obj.userData?.isMaritimeTag) meshes.push(obj); });
  }
  return meshes;
}

export function raycastSurfaceSnap5Point({
  THREE, hostGroup, surfaceMeshes, localPos, localNormal,
  widthM = 0.25, heightM = 0.25, clearanceM = 0.002, standoffM = 0.35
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
  const hw = Math.max(0.04, widthM * 0.42), hh = Math.max(0.04, heightM * 0.42);
  const offsets = [[0, 0], [-hw, -hh], [hw, -hh], [-hw, hh], [hw, hh]];
  const raycaster = new THREE.Raycaster();
  const dirWorld = nLocal.clone().negate().transformDirection(hostGroup.matrixWorld).normalize();
  let bestDepth = -Infinity, hitCount = 0;

  for (const [du, dv] of offsets) {
    const startW = baseLocal.clone().addScaledVector(uAxis, du).addScaledVector(vAxis, dv).addScaledVector(nLocal, standoffM).applyMatrix4(hostGroup.matrixWorld);
    raycaster.set(startW, dirWorld);
    raycaster.near = 0.01; raycaster.far = standoffM + 0.65;
    const hits = raycaster.intersectObjects(surfaceMeshes, false);
    if (hits.length > 0) {
      const depthAlongN = hits[0].point.clone().applyMatrix4(invHost).sub(baseLocal).dot(nLocal);
      if (depthAlongN > bestDepth) bestDepth = depthAlongN;
      hitCount++;
    }
  }
  const shift = (hitCount > 0 && Number.isFinite(bestDepth)) ? (bestDepth + clearanceM) : clearanceM;
  return { snappedPos: baseLocal.clone().addScaledVector(nLocal, shift), snappedNormal: nLocal, hitCount, maxResidualM: clearanceM };
}

function enablePolygonOffset(obj) {
  (Array.isArray(obj.material) ? obj.material : [obj.material]).forEach((m) => {
    if (m) { m.polygonOffset = true; m.polygonOffsetFactor = -2; m.polygonOffsetUnits = -2; }
  });
}

function hasDiamondArtLayer(tagObj) {
  let found = false;
  tagObj?.traverse?.((obj) => {
    if (found || !obj.isMesh || !obj.geometry?.attributes?.position) return;
    const pos = obj.geometry.attributes.position;
    obj.geometry.computeBoundingBox?.();
    const bb = obj.geometry.boundingBox;
    if (bb && pos.count === 4 && Math.abs((bb.max.x - bb.min.x) - (bb.max.y - bb.min.y)) < 0.015) {
      let tips = 0;
      for (let i = 0; i < 4; i++) if (Math.abs(pos.getX(i)) < 0.01 || Math.abs(pos.getY(i)) < 0.01) tips++;
      if (tips === 4) found = true;
    }
  });
  return found;
}

function getMeshLayerOffsetM(obj, bb) {
  const mat = Array.isArray(obj.material) ? obj.material[0] : obj.material;
  return (/art_mat/i.test(mat?.name || '') || (bb && bb.min.z > 0.0004)) ? 0.0018 : 0;
}

function buildConformalBasePlane(THREE, obj, segsU, segsV, forceDiamond = false) {
  const srcPos = obj.geometry.attributes?.position;
  const bb = obj.geometry.boundingBox;
  const w = Math.max(0.05, bb.max.x - bb.min.x), h = Math.max(0.05, bb.max.y - bb.min.y);
  let isDiamond = forceDiamond;
  if (!isDiamond && srcPos && srcPos.count === 4 && Math.abs(w - h) < 0.015) {
    let tipHits = 0;
    for (let i = 0; i < 4; i++) {
      if (Math.abs(srcPos.getX(i)) < 0.01 || Math.abs(srcPos.getY(i)) < 0.01) tipHits++;
    }
    isDiamond = tipHits === 4;
  }
  const side = isDiamond ? w / Math.SQRT2 : w;
  const plane = new THREE.PlaneGeometry(side, isDiamond ? side : h, segsU, segsV);
  const pos = plane.attributes.position, uv = plane.attributes.uv;
  const mat = Array.isArray(obj.material) ? obj.material[0] : obj.material;
  const isGltfTex = Boolean(mat?.map && mat.map.flipY === false);
  const halfDiag = Math.max(0.05, w * 0.5);
  for (let i = 0; i < pos.count; i++) {
    if (isDiamond) {
      const px = pos.getX(i), py = pos.getY(i);
      const rx = (px - py) * Math.SQRT1_2, ry = (px + py) * Math.SQRT1_2;
      pos.setXY(i, rx, ry);
      if (uv) {
        const u = 0.5 + (rx / halfDiag) * 0.488;
        const v = isGltfTex ? (0.5 - (ry / halfDiag) * 0.488) : (0.5 + (ry / halfDiag) * 0.488);
        uv.setXY(i, u, v);
      }
    } else if (isGltfTex && uv) {
      uv.setY(i, 1 - uv.getY(i));
    }
  }
  if (uv) uv.needsUpdate = true;
  return plane;
}

/** Conforms a flat decal quad (or 45° IMDG diamond) onto a horizontal cylindrical shell (ISO Tank Tank_Vessel) using 24x8 segments at R + 4.2mm. */
export function conformDecalToCylinder(THREE, tagObj, { radiusM = 1.076, radialOffsetM = 0.0042, segsU = 24, segsV = 8, scale = 1 } = {}) {
  if (!THREE || !tagObj || !(radiusM > 0.2)) return false;
  const R = radiusM + radialOffsetM, s = Math.max(0.1, Number(scale) || 1), isDiamondTag = hasDiamondArtLayer(tagObj);
  let wrappedAny = false;

  tagObj.traverse((obj) => {
    if (!obj.isMesh || !obj.geometry) return;
    obj.geometry.computeBoundingBox();
    const bb = obj.geometry.boundingBox;
    if (!bb || Math.abs(bb.max.z - bb.min.z) > 0.03) return;
    const curved = buildConformalBasePlane(THREE, obj, segsU, segsV, isDiamondTag);
    const layerR = R + getMeshLayerOffsetM(obj, bb), pos = curved.attributes.position, nrm = curved.attributes.normal;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i), vy = pos.getY(i), theta = (vy * s) / layerR;
      pos.setXYZ(i, vx, (layerR * Math.sin(theta)) / s, (layerR * Math.cos(theta) - R) / s);
      nrm.setXYZ(i, 0, Math.sin(theta), Math.cos(theta));
    }
    pos.needsUpdate = true; nrm.needsUpdate = true;
    curved.computeBoundingBox(); curved.computeBoundingSphere();
    obj.geometry.dispose?.(); obj.geometry = curved;
    enablePolygonOffset(obj);
    obj.userData.isCylindricalConformal = true;
    wrappedAny = true;
  });
  return wrappedAny;
}

/** Projects a flat decal (12x12 grid, preserving 45° IMDG diamond) directly onto curved domed end head of ISO Tank Tank_Vessel (+4.2mm), shifting localPos in-place. */
export function projectDecalOntoDomedSurface(THREE, tagObj, {
  vesselMeshes = [], hostGroup = null, localPos = [0, 1.32, 0], localNormal = [1, 0, 0],
  tankGeo = null, domeRadiusM = 1.35, segsU = 12, segsV = 12, clearanceM = 0.0042, scale = 1
} = {}) {
  if (!THREE || !tagObj) return false;
  const nLocal = new THREE.Vector3(localNormal[0], localNormal[1], localNormal[2]).normalize();
  const baseLocal = new THREE.Vector3(localPos[0], localPos[1], localPos[2]);
  const s = Math.max(0.1, Number(scale) || 1), isDiamondTag = hasDiamondArtLayer(tagObj);
  const uAxis = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), nLocal).normalize();
  const vAxis = new THREE.Vector3().crossVectors(nLocal, uAxis).normalize();
  const canRay = Boolean(hostGroup && vesselMeshes?.length);
  if (canRay) { hostGroup.updateWorldMatrix?.(true, true); hostGroup.updateMatrixWorld(true); }
  const invHost = canRay ? new THREE.Matrix4().copy(hostGroup.matrixWorld).invert() : null;
  const dirWorld = canRay ? nLocal.clone().negate().transformDirection(hostGroup.matrixWorld).normalize() : null;
  const raycaster = canRay ? new THREE.Raycaster() : null;
  const signX = nLocal.x >= 0 ? 1 : -1, R = tankGeo?.radiusM || 1.076, vHalfL = tankGeo?.vesselHalfL || Math.max(2.4, Math.abs(baseLocal.x));
  const cHalfL = (tankGeo?.cylLengthM || Math.max(2.6, vHalfL * 2 - R * 0.9)) * 0.5, headD = Math.max(0.28, vHalfL - cHalfL);
  const midY = tankGeo?.vesselCenter?.y ?? 1.32, vZ = tankGeo?.vesselCenter?.z ?? 0;
  const evalDomeX = (y, z) => signX * (cHalfL + headD * Math.sqrt(Math.max(0.02, 1 - Math.min(0.98, ((y - midY) ** 2 + (z - vZ) ** 2) / (R * R)))));
  let projectedAny = false, appliedCenterShift = false;

  tagObj.traverse((obj) => {
    if (!obj.isMesh || !obj.geometry) return;
    obj.geometry.computeBoundingBox();
    const bb = obj.geometry.boundingBox;
    if (!bb || Math.abs(bb.max.z - bb.min.z) > 0.03) return;
    const grid = buildConformalBasePlane(THREE, obj, segsU, segsV, isDiamondTag), pos = grid.attributes.position;
    const layerClear = clearanceM + getMeshLayerOffsetM(obj, bb);
    let centerDepth = null;
    if (canRay) {
      raycaster.set(baseLocal.clone().addScaledVector(nLocal, 0.75).applyMatrix4(hostGroup.matrixWorld), dirWorld);
      raycaster.near = 0.01; raycaster.far = 2.5;
      const cHits = raycaster.intersectObjects(vesselMeshes, false);
      if (cHits.length) centerDepth = cHits[0].point.clone().applyMatrix4(invHost).sub(baseLocal).dot(nLocal);
    }
    const baseDomeX = evalDomeX(baseLocal.y, baseLocal.z);
    if (centerDepth === null && Math.abs(nLocal.x) > 0.7) centerDepth = (baseDomeX - baseLocal.x) * signX;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i), vy = pos.getY(i), pt = baseLocal.clone().addScaledVector(uAxis, vx * s).addScaledVector(vAxis, vy * s);
      let dzW = Math.abs(nLocal.x) > 0.7
        ? ((evalDomeX(pt.y, pt.z) - baseDomeX) * signX + layerClear)
        : (-(vx * vx + vy * vy) * s * s / (2 * Math.max(0.8, domeRadiusM)) + layerClear);
      if (canRay && centerDepth !== null) {
        raycaster.set(pt.clone().addScaledVector(nLocal, 0.75).applyMatrix4(hostGroup.matrixWorld), dirWorld);
        const hits = raycaster.intersectObjects(vesselMeshes, false);
        if (hits.length) dzW = (hits[0].point.clone().applyMatrix4(invHost).sub(baseLocal).dot(nLocal) - centerDepth) + layerClear;
      }
      pos.setXYZ(i, vx, vy, dzW / s);
    }
    if (!appliedCenterShift && centerDepth !== null && Array.isArray(localPos)) {
      const snapped = baseLocal.clone().addScaledVector(nLocal, centerDepth);
      localPos[0] = snapped.x; localPos[1] = snapped.y; localPos[2] = snapped.z;
      appliedCenterShift = true;
    }
    pos.needsUpdate = true; grid.computeVertexNormals(); grid.computeBoundingBox(); grid.computeBoundingSphere();
    obj.geometry.dispose?.(); obj.geometry = grid;
    enablePolygonOffset(obj);
    obj.userData.isDomedConformal = true;
    obj.userData.domeDepthOffsetM = centerDepth !== null ? +centerDepth.toFixed(4) : 0;
    projectedAny = true;
  });
  return projectedAny;
}

export function measureTankVesselCylinder(THREE, surfaceRoot) {
  if (!THREE || !surfaceRoot) return null;
  let tankMesh = null;
  surfaceRoot.traverse((o) => { if (!tankMesh && /tank_vessel/i.test(o.name || '')) tankMesh = o; });
  if (!tankMesh) return null;
  surfaceRoot.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(tankMesh), size = new THREE.Vector3(), center = new THREE.Vector3();
  box.getSize(size); box.getCenter(center);
  return { radiusM: Math.max(0.55, Math.min(size.y, size.z) * 0.5), centerWorld: center, mesh: tankMesh };
}

export function findDoorRightLatchAnchor(THREE, surfaceRoot) {
  if (!THREE || !surfaceRoot) return null;
  let doorRight = null;
  surfaceRoot.traverse((o) => { if (!doorRight && /door_right_pivot/i.test(o.name || '')) doorRight = o; });
  if (!doorRight) return null;
  doorRight.updateMatrixWorld(true);
  const invDoor = new THREE.Matrix4().copy(doorRight.matrixWorld).invert(), box = new THREE.Box3();
  let foundRod = false;
  doorRight.traverse((m) => {
    if (!m.isMesh || !m.material) return;
    const mats = Array.isArray(m.material) ? m.material : [m.material];
    if (!mats.some((mt) => /galv_steel|dark_steel/i.test(mt?.name || ''))) return;
    const mb = new THREE.Box3().setFromObject(m);
    if (!foundRod) { box.copy(mb); foundRod = true; } else box.union(mb);
  });
  if (!foundRod) box.setFromObject(doorRight);
  const maxWorld = new THREE.Vector3(box.max.x + 0.012, box.min.y + (box.max.y - box.min.y) * 0.34, (box.min.z + box.max.z) * 0.5);
  return { doorRightNode: doorRight, localLatch: maxWorld.clone().applyMatrix4(invDoor) };
}
