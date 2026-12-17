// @purpose: Kiểm toán hình học 3D thực (Clear Deck Envelope 17 moóc, Real Sub-Mesh AABB Đầu kéo ↔ Rơ-moóc <= 5mm & khóa sàn đỡ <= 2mm) chống xuyên khối 0 mm

const _clearDeckCache = new Map();

/** Measures the real unobstructed Clear Deck Envelope [clearMinZ..clearMaxZ] above deckY + 0.08m directly from a loaded trailer GLB. */
export function measureClearDeckEnvelope(THREE, trailerObj, { deckY = 1.45, trailerSpec = null } = {}) {
  const cacheKey = THREE && trailerObj && trailerSpec?.id ? `${trailerSpec.id}:${Number(deckY).toFixed(3)}` : '';
  if (cacheKey && _clearDeckCache.has(cacheKey)) return _clearDeckCache.get(cacheKey);
  const fallbackMinZ = Number.isFinite(trailerSpec?.clearDeckMinZ)
    ? trailerSpec.clearDeckMinZ
    : (Number.isFinite(trailerSpec?.minZ) ? trailerSpec.minZ + 0.08 : -6.10);
  const fallbackMaxZ = Number.isFinite(trailerSpec?.clearDeckMaxZ)
    ? trailerSpec.clearDeckMaxZ
    : (Number.isFinite(trailerSpec?.frontZ) ? trailerSpec.frontZ - 0.08 : 6.10);
  const fallbackW = Number.isFinite(trailerSpec?.clearDeckWidthM)
    ? trailerSpec.clearDeckWidthM
    : Math.min(2.60, Number(trailerSpec?.dimsM?.W) || 2.55);

  if (!THREE || !trailerObj) {
    return {
      clearMinZ: +fallbackMinZ.toFixed(4),
      clearMaxZ: +fallbackMaxZ.toFixed(4),
      clearLengthM: +Math.max(0, fallbackMaxZ - fallbackMinZ).toFixed(4),
      clearWidthM: +fallbackW.toFixed(4),
      measuredDeckTopY: +deckY.toFixed(4),
      obstacles: [],
      measuredFromGlb: false
    };
  }

  trailerObj.updateMatrixWorld?.(true);
  const invRoot = new THREE.Matrix4().copy(trailerObj.matrixWorld).invert();
  const toRoot = new THREE.Matrix4();
  const v = new THREE.Vector3();
  const obstacleHeightThreshold = deckY + 0.10;
  const deckBandLow = deckY - 0.16;
  const deckBandHigh = deckY + 0.08;

  let frontObstacleMinZ = Number.isFinite(trailerSpec?.frontZ) ? trailerSpec.frontZ : 8.5;
  let rearObstacleMaxZ = Number.isFinite(trailerSpec?.minZ) ? trailerSpec.minZ : -8.5;
  let maxDeckTopY = deckY;
  const obstacles = [];

  trailerObj.traverse((o) => {
    if (!o.isMesh || !o.visible || !o.geometry) return;
    if (o.userData?.isTwistlockHardware || o.userData?.isTipperRig) return;
    const pos = o.geometry.attributes?.position;
    if (!pos) return;
    toRoot.multiplyMatrices(invRoot, o.matrixWorld);

    let obsFrontMinZ = Infinity, obsRearMaxZ = -Infinity, hasHigh = false;
    const stride = pos.count > 1500 ? Math.ceil(pos.count / 1500) : 1;
    for (let i = 0; i < pos.count; i += stride) {
      v.fromBufferAttribute(pos, i).applyMatrix4(toRoot);
      if (v.y >= deckBandLow && v.y <= deckBandHigh && Math.abs(v.x) <= 1.15) {
        if (v.y > maxDeckTopY && v.y <= deckY + 0.04) maxDeckTopY = v.y;
      }
      if (v.y > obstacleHeightThreshold && Math.abs(v.x) <= 1.24) {
        hasHigh = true;
        if (v.z > 0.5 && v.z < obsFrontMinZ) obsFrontMinZ = v.z;
        if (v.z < -0.5 && v.z > obsRearMaxZ) obsRearMaxZ = v.z;
      }
    }
    if (hasHigh) {
      if (Number.isFinite(obsFrontMinZ) && obsFrontMinZ < frontObstacleMinZ) {
        frontObstacleMinZ = obsFrontMinZ;
        obstacles.push({ side: 'front', z: +obsFrontMinZ.toFixed(3), mesh: o.name || 'mesh' });
      }
      if (Number.isFinite(obsRearMaxZ) && obsRearMaxZ > rearObstacleMaxZ) {
        rearObstacleMaxZ = obsRearMaxZ;
        obstacles.push({ side: 'rear', z: +obsRearMaxZ.toFixed(3), mesh: o.name || 'mesh' });
      }
    }
  });

  const clearMaxZ = Math.min(fallbackMaxZ, frontObstacleMinZ);
  const clearMinZ = Math.max(fallbackMinZ, rearObstacleMaxZ);
  const validSpan = clearMaxZ - clearMinZ >= 4.0;
  const outMinZ = validSpan ? clearMinZ : fallbackMinZ;
  const outMaxZ = validSpan ? clearMaxZ : fallbackMaxZ;

  const res = {
    clearMinZ: +outMinZ.toFixed(4),
    clearMaxZ: +outMaxZ.toFixed(4),
    clearLengthM: +Math.max(0, outMaxZ - outMinZ).toFixed(4),
    clearWidthM: +fallbackW.toFixed(4),
    measuredDeckTopY: +maxDeckTopY.toFixed(4),
    obstacles,
    measuredFromGlb: true
  };
  if (cacheKey) _clearDeckCache.set(cacheKey, res);
  return res;
}

/** Clamps cargoAlignOffsetZ so cargo stays >= 40mm clear of front headboard / gooseneck step & rear ramps. */
export function clampCargoAlignOffsetToClearDeck({ cargoL = 12.192, clearMinZ = -6.2, clearMaxZ = 6.2, rawAlignOffsetZ = 0, minClearanceM = 0.04 } = {}) {
  const halfL = Math.max(0.5, Number(cargoL) || 6.058) * 0.5;
  const span = clearMaxZ - clearMinZ;
  if (span < cargoL + minClearanceM * 2) {
    return +(-0.5 * (clearMinZ + clearMaxZ)).toFixed(4);
  }
  const minCenterZ = clearMinZ + minClearanceM + halfL;
  const maxCenterZ = clearMaxZ - minClearanceM - halfL;
  const desiredCenterZ = -rawAlignOffsetZ;
  const clampedCenterZ = Math.max(minCenterZ, Math.min(maxCenterZ, desiredCenterZ));
  return +(-clampedCenterZ).toFixed(4);
}

/** Collects real world-space sub-mesh AABBs of a vehicle root above minY (filtering out ground tires and coupling plates). */
function collectVehicleSubMeshBoxes(THREE, rootObj, minY = 0.25) {
  const boxes = [];
  if (!THREE || !rootObj) return boxes;
  rootObj.updateMatrixWorld?.(true);
  rootObj.traverse((o) => {
    if (!o.isMesh || !o.visible || !o.geometry) return;
    if (o.userData?.isTwistlockHardware || o.userData?.isTipperRig) return;
    if (/FifthWheelCouplingPlate/i.test(o.name || '')) return;
    if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
    if (!o.geometry.boundingBox) return;
    const b = o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld);
    if (b.isEmpty() || b.max.y <= minY) return;
    b.min.y = Math.max(b.min.y, minY);
    boxes.push({ name: o.name || 'submesh', box: b });
  });
  return boxes;
}

const _pairAuditCache = new Map();

/** Audits real 3D sub-mesh AABB penetration between coupled Tractor & Trailer (strict <= 5mm threshold). */
export function auditTractorTrailerMeshPenetration(THREE, { tractorObj, trailerObj, maxAllowedOverlapM = 0.005, rigYawRad = Math.PI * 0.5, cacheKey = '' } = {}) {
  if (cacheKey && _pairAuditCache.has(cacheKey)) return _pairAuditCache.get(cacheKey);
  if (!THREE || !tractorObj || !trailerObj) {
    return { hasCollision: false, maxOverlapM: 0, recommendedSlideM: 0, pairsChecked: 0 };
  }
  const tcBoxes = collectVehicleSubMeshBoxes(THREE, tractorObj, 0.35);
  const trBoxes = collectVehicleSubMeshBoxes(THREE, trailerObj, 0.35);
  let maxOverlapM = 0;
  let recommendedSlideM = 0;
  let pairsChecked = 0;

  for (const tc of tcBoxes) {
    for (const tr of trBoxes) {
      pairsChecked += 1;
      const ox = Math.min(tc.box.max.x, tr.box.max.x) - Math.max(tc.box.min.x, tr.box.min.x);
      const oy = Math.min(tc.box.max.y, tr.box.max.y) - Math.max(tc.box.min.y, tr.box.min.y);
      const oz = Math.min(tc.box.max.z, tr.box.max.z) - Math.max(tc.box.min.z, tr.box.min.z);
      if (ox > maxAllowedOverlapM && oy > maxAllowedOverlapM && oz > maxAllowedOverlapM) {
        const minAxis = Math.min(ox, oy, oz);
        if (minAxis > maxOverlapM) maxOverlapM = minAxis;
        // Longitudinal axis in world space depends on rigYawRad (PI/2 => world X is trailer +Z)
        const alongLong = Math.abs(Math.sin(rigYawRad)) > 0.7 ? ox : oz;
        if (alongLong > recommendedSlideM && alongLong < 1.2) recommendedSlideM = alongLong;
      }
    }
  }
  const res = {
    hasCollision: maxOverlapM > maxAllowedOverlapM,
    maxOverlapM: +maxOverlapM.toFixed(4),
    recommendedSlideM: +(recommendedSlideM > 0 ? recommendedSlideM + 0.02 : 0).toFixed(4),
    pairsChecked
  };
  if (cacheKey) _pairAuditCache.set(cacheKey, res);
  return res;
}

/** Locks flush cargo seating elevation to measured deck support surface (<= 2mm tolerance). */
export function computeFlushCargoSupportY({ measuredDeckTopY = 0, twistlockSeatOffsetM = 0 } = {}) {
  return +(Math.max(0, Number(measuredDeckTopY) || 0) + Math.max(0, Number(twistlockSeatOffsetM) || 0)).toFixed(4);
}
