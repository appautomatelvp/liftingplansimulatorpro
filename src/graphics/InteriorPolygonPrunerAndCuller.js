// @purpose: Prune concealed interior vehicle triangles without shifting outer Box3, restore FrontSide on closed solids, cull micro shadows & <35mm LOD
const DOUBLE_SIDE_EXCEPTION_RX = /tarpaulin|tarp|canvas|curtain|mudguard|fender|flap|mudflap|decal|placard|stencil|tag_|seal|plate|label|marker|webbing|strap|sling|belt|glass|window|dust|spark|smoke|IsoContainer/i;
const EXTERIOR_KEEP_RX = /wheel|tire|rim|hub|bolster|twistlock|kingpin|fifth_wheel|bumper|mudguard|fender|mirror|glass|window|cab|chassis|frame|deck|axle|bellow|leaf|suspension|beacon|headlight|taillight|grille|windshield|ramp|gooseneck|landing_gear|hopper|body|car|bus|spreader|headblock|flipper|padeye|ohf/i;
const INTERIOR_HIDDEN_RX = /interior|seat|steering|dash|console|cockpit|cabin_inner|engine_block|transmission|gearbox|inner_cavity|hidden_baffle/i;

function computeFastMeshWorldBox(obj, outBox, tmpBox) {
  const geo = obj?.geometry;
  if (!geo) return false;
  if (!geo.boundingBox) geo.computeBoundingBox?.();
  if (!geo.boundingBox) return false;
  tmpBox.copy(geo.boundingBox).applyMatrix4(obj.matrixWorld);
  outBox.union(tmpBox);
  return true;
}

function computeFastWorldBounds(THREE, root) {
  const outBox = new THREE.Box3();
  const tmpBox = new THREE.Box3();
  root.traverse((obj) => {
    if (!obj.isMesh || !obj.visible) return;
    computeFastMeshWorldBox(obj, outBox, tmpBox);
  });
  return outBox;
}

function computeSignedMeshVolume(geo) {
  const pos = geo?.attributes?.position;
  if (!pos || pos.count < 3) return 0;
  const idx = geo.index;
  const triCount = idx ? Math.floor(idx.count / 3) : Math.floor(pos.count / 3);
  if (triCount <= 0 || triCount > 12000) return 0;
  let vol6 = 0;
  const arr = !pos.isInterleavedBufferAttribute && pos.itemSize === 3 ? pos.array : null;
  if (arr) {
    for (let t = 0; t < triCount; t++) {
      const i0 = (idx ? idx.getX(t * 3) : t * 3) * 3;
      const i1 = (idx ? idx.getX(t * 3 + 1) : t * 3 + 1) * 3;
      const i2 = (idx ? idx.getX(t * 3 + 2) : t * 3 + 2) * 3;
      const ax = arr[i0], ay = arr[i0 + 1], az = arr[i0 + 2];
      const bx = arr[i1], by = arr[i1 + 1], bz = arr[i1 + 2];
      const cx = arr[i2], cy = arr[i2 + 1], cz = arr[i2 + 2];
      vol6 += ax * (by * cz - bz * cy) + ay * (bz * cx - bx * cz) + az * (bx * cy - by * cx);
    }
    return vol6 / 6;
  }
  for (let t = 0; t < triCount; t++) {
    const i0 = idx ? idx.getX(t * 3) : t * 3;
    const i1 = idx ? idx.getX(t * 3 + 1) : t * 3 + 1;
    const i2 = idx ? idx.getX(t * 3 + 2) : t * 3 + 2;
    const ax = pos.getX(i0), ay = pos.getY(i0), az = pos.getZ(i0);
    const bx = pos.getX(i1), by = pos.getY(i1), bz = pos.getZ(i1);
    const cx = pos.getX(i2), cy = pos.getY(i2), cz = pos.getZ(i2);
    vol6 += ax * (by * cz - bz * cy) + ay * (bz * cx - bx * cz) + az * (bx * cy - by * cx);
  }
  return vol6 / 6;
}

function isIsoContainerTree(root) {
  return Boolean(root?.name === 'IsoContainerGlbRoot' || root?.userData?.isoSpec);
}

function isDoubleSideProtected(mesh, mat) {
  if (!mesh || !mat) return true;
  if (mesh.userData?.keepDoubleSide || mat.transparent || (Number(mat.alphaTest) || 0) > 0) return true;
  return DOUBLE_SIDE_EXCEPTION_RX.test(`${mesh.name || ''} ${mat.name || ''}`);
}

function boxDeltaMax(a, b) {
  return Math.max(
    Math.abs(a.min.x - b.min.x), Math.abs(a.min.y - b.min.y), Math.abs(a.min.z - b.min.z),
    Math.abs(a.max.x - b.max.x), Math.abs(a.max.y - b.max.y), Math.abs(a.max.z - b.max.z)
  );
}

export function pruneEnclosedInteriorSubMeshes(THREE, root, { roleTag = '' } = {}) {
  if (!THREE || !root || isIsoContainerTree(root)) return { prunedMeshes: 0, prunedTriangles: 0, outerBoxDeltaM: 0 };
  if (roleTag !== 'tractor' && roleTag !== 'vehicle_cargo') {
    return { prunedMeshes: 0, prunedTriangles: 0, outerBoxDeltaM: 0 };
  }
  root.updateMatrixWorld(true);
  const beforeBox = computeFastWorldBounds(THREE, root);
  if (beforeBox.isEmpty()) return { prunedMeshes: 0, prunedTriangles: 0, outerBoxDeltaM: 0 };
  const outerSize = beforeBox.getSize(new THREE.Vector3());
  const outerVol = Math.max(1e-6, outerSize.x * outerSize.y * outerSize.z);
  const mBox = new THREE.Box3(), tmpBox = new THREE.Box3(), mSize = new THREE.Vector3();
  const pruned = [];
  let prunedTriangles = 0;

  root.traverse((obj) => {
    if (!obj.isMesh || !obj.visible || !obj.geometry?.attributes?.position) return;
    if (obj.userData?.isWheelAssemblyMesh || obj.userData?.wheelAssemblyId != null || obj.userData?.isSolidSealCore) return;
    const triCount = obj.geometry.index ? Math.floor(obj.geometry.index.count / 3) : Math.floor(obj.geometry.attributes.position.count / 3);
    if (triCount < 48) return;
    const explicitInterior = INTERIOR_HIDDEN_RX.test(String(obj.name || ''));
    if (!explicitInterior && EXTERIOR_KEEP_RX.test(String(obj.name || ''))) return;

    mBox.makeEmpty();
    if (!computeFastMeshWorldBox(obj, mBox, tmpBox) || mBox.isEmpty()) return;
    mBox.getSize(mSize);
    const vol = mSize.x * mSize.y * mSize.z;
    const maxDim = Math.max(mSize.x, mSize.y, mSize.z);
    const strictlyInside =
      mBox.min.x >= beforeBox.min.x + 0.14 && mBox.max.x <= beforeBox.max.x - 0.14 &&
      mBox.min.y >= beforeBox.min.y + 0.12 && mBox.max.y <= beforeBox.max.y - 0.12 &&
      mBox.min.z >= beforeBox.min.z + 0.14 && mBox.max.z <= beforeBox.max.z - 0.14;
    if (!strictlyInside) return;
    if (!explicitInterior && (maxDim >= 1.25 || vol / outerVol >= 0.08)) return;

    pruned.push({ obj, prevCastShadow: obj.castShadow });
    obj.visible = false;
    obj.castShadow = false;
    obj.userData.isPrunedInterior = true;
    prunedTriangles += triCount;
  });

  if (pruned.length === 0) return { prunedMeshes: 0, prunedTriangles: 0, outerBoxDeltaM: 0 };
  const afterBox = computeFastWorldBounds(THREE, root);
  const outerBoxDeltaM = boxDeltaMax(beforeBox, afterBox);
  if (outerBoxDeltaM > 0.0005) {
    pruned.forEach(({ obj, prevCastShadow }) => {
      obj.visible = true;
      obj.castShadow = prevCastShadow;
      delete obj.userData.isPrunedInterior;
    });
    return { prunedMeshes: 0, prunedTriangles: 0, outerBoxDeltaM: 0 };
  }
  return { prunedMeshes: pruned.length, prunedTriangles, outerBoxDeltaM };
}

export function applySelectiveBackfaceAndMicroShadow(THREE, root, { forceClosedPrimitives = false, roleTag = '' } = {}) {
  if (!THREE || !root) return { frontSideCount: 0, shadowCulledCount: 0, microLodCount: 0 };
  const isoTree = isIsoContainerTree(root);
  const protectedMats = new Set();
  const candidateMats = new Set();
  const microMeshes = [];
  const sz = new THREE.Vector3();
  let shadowCulledCount = 0;

  root.traverse((obj) => {
    if (!obj.isMesh || !obj.visible) return;
    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
    const geo = obj.geometry;
    if (geo && !geo.boundingBox) geo.computeBoundingBox?.();
    const bb = geo?.boundingBox;
    if (bb) {
      bb.getSize(sz);
      const sx = Math.abs(obj.scale?.x ?? 1), sy = Math.abs(obj.scale?.y ?? 1), szScale = Math.abs(obj.scale?.z ?? 1);
      const maxDim = Math.max(sz.x * sx, sz.y * sy, sz.z * szScale);
      if (maxDim < 0.075 && !obj.userData?.forceCastShadow) {
        if (obj.castShadow) shadowCulledCount += 1;
        obj.castShadow = false;
      }
      if (maxDim < 0.035 && !obj.userData?.isDynamicPart && !obj.userData?.isTwistlock && !isDoubleSideProtected(obj, mats[0])) {
        obj.userData.isMicroLodDetail = true;
        microMeshes.push(obj);
      }
    }

    if (isoTree) return;
    const isKnownClosed = forceClosedPrimitives || obj.userData?.isClosedSolidPrimitive === true || obj.userData?.isWheelAssemblyMesh === true || obj.userData?.isSolidSealCore === true;
    const sigMatObj = `${obj.name || ''} ${mats.map((m) => m?.name || '').join(' ')}`;
    const isOpenFenderOrTrim = /fender|mudguard|mudflap|wheel_arch|arch_trim|skirt|_low_|palettematerial002/i.test(sigMatObj);
    const isSolidClosed = isKnownClosed || (!isOpenFenderOrTrim && computeSignedMeshVolume(geo) > 1e-6);
    mats.forEach((m) => {
      if (!m) return;
      if (isDoubleSideProtected(obj, m) || !isSolidClosed) protectedMats.add(m);
      else candidateMats.add(m);
    });
  });

  let frontSideCount = 0;
  if (!isoTree) {
    candidateMats.forEach((m) => {
      if (protectedMats.has(m)) return;
      const hasRealTex = (m.map && !m.map.userData?.isSharedNeutralTex) || (m.normalMap && !m.normalMap.userData?.isSharedNeutralTex);
      if (!forceClosedPrimitives && hasRealTex) return;
      const dirty = m.side !== THREE.FrontSide || m.shadowSide !== THREE.FrontSide;
      m.side = THREE.FrontSide;
      m.shadowSide = THREE.FrontSide;
      if (dirty) m.needsUpdate = true;
      frontSideCount += 1;
    });
  }
  if (microMeshes.length > 0) root.userData.microLodMeshes = microMeshes;
  if (roleTag) root.userData.prunedRoleTag = roleTag;
  return { frontSideCount, shadowCulledCount, microLodCount: microMeshes.length };
}

export function optimizeAssetPolygonsAndCulling(THREE, root, opts = {}) {
  const prune = pruneEnclosedInteriorSubMeshes(THREE, root, opts);
  const cull = applySelectiveBackfaceAndMicroShadow(THREE, root, opts);
  return { ...prune, ...cull };
}

const _camPos = { x: 0, y: 0, z: 0 };
const _objPos = { x: 0, y: 0, z: 0 };

export function applyDistanceMicroLodCulling(scene, camera, maxDistanceM = 22) {
  if (!scene || !camera?.position) return 0;
  const maxD2 = maxDistanceM * maxDistanceM;
  _camPos.x = camera.position.x; _camPos.y = camera.position.y; _camPos.z = camera.position.z;
  let updated = 0;
  const visit = (obj) => {
    if (!obj || (!obj.visible && !obj.userData?.isMicroLodDetail)) return;
    if (obj.isMesh && obj.userData?.isMicroLodDetail) {
      const e = obj.matrixWorld?.elements;
      if (e) {
        _objPos.x = e[12]; _objPos.y = e[13]; _objPos.z = e[14];
        const dx = _objPos.x - _camPos.x, dy = _objPos.y - _camPos.y, dz = _objPos.z - _camPos.z;
        const shouldShow = (dx * dx + dy * dy + dz * dz) <= maxD2;
        if (obj.visible !== shouldShow) { obj.visible = shouldShow; updated += 1; }
      }
      return;
    }
    const ch = obj.children;
    if (ch) for (let i = 0; i < ch.length; i++) visit(ch[i]);
  };
  visit(scene);
  return updated;
}
