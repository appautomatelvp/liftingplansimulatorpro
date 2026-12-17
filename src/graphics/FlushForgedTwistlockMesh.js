// @purpose: Dựng cụm 3D Gù Twistlock âm/phẳng ngang mặt sàn bolster (0.0mm hộp nhô, đồng màu thép khung, chỉ đầu nấm ISO 1161 +42mm nhô lên)
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const _housingGeoCache = new Map();
const _leverGeoCache = new Map();

function getMergedBolsterHousingGeo(THREE, sleeveH) {
  const key = sleeveH.toFixed(3);
  if (_housingGeoCache.has(key)) return _housingGeoCache.get(key);
  const plateGeo = new THREE.BoxGeometry(0.164, 0.008, 0.164);
  plateGeo.translate(0, -0.004, 0);
  const sleeveGeo = new THREE.CylinderGeometry(0.044, 0.044, sleeveH, 14);
  sleeveGeo.translate(0, -sleeveH * 0.5, 0);
  const merged = mergeGeometries([plateGeo, sleeveGeo], false);
  plateGeo.dispose(); sleeveGeo.dispose();
  merged.computeBoundingBox(); merged.computeBoundingSphere();
  _housingGeoCache.set(key, merged);
  return merged;
}

function getMergedLeverBodyGeo(THREE, sideSignZ) {
  const key = sideSignZ >= 0 ? 'P' : 'N';
  if (_leverGeoCache.has(key)) return _leverGeoCache.get(key);
  const s = sideSignZ >= 0 ? 1 : -1;
  const shankGeo = new THREE.CylinderGeometry(0.011, 0.012, 0.21, 10);
  shankGeo.rotateX(Math.PI * 0.5);
  shankGeo.translate(0, 0, s * 0.115);
  const gripGeo = new THREE.CylinderGeometry(0.016, 0.016, 0.055, 10);
  gripGeo.translate(0, -0.016, s * 0.215);
  const merged = mergeGeometries([shankGeo, gripGeo], false);
  shankGeo.dispose(); gripGeo.dispose();
  merged.computeBoundingBox(); merged.computeBoundingSphere();
  _leverGeoCache.set(key, merged);
  return merged;
}

/** Builds bevelled ISO 1161 locking cone geometry rising strictly from y = 0.000 to +0.042 m. */
export function createIso1161ConeGeometry(THREE) {
  const s = new THREE.Shape(), hx = 0.052, hz = 0.028, bev = 0.013;
  s.moveTo(-hx + bev, -hz);
  s.lineTo(hx - bev, -hz);
  s.lineTo(hx, -hz + bev);
  s.lineTo(hx, hz - bev);
  s.lineTo(hx - bev, hz);
  s.lineTo(-hx + bev, hz);
  s.lineTo(-hx, hz - bev);
  s.lineTo(-hx, -hz + bev);
  s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.034, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 2
  });
  geo.rotateX(-Math.PI * 0.5);
  geo.translate(0, 0.004, 0);
  return geo;
}

/**
 * Builds a realistic recessed-pocket bolster Twistlock:
 * - Steel bolster plate & collar sit strictly flush at local y <= 0.000 m (0.0mm raised black box)
 * - Recessed housing sleeve descends below deck top into the trailer bolster pocket
 * - Only TwistlockCone_${cornerId} rises +42mm into the ISO 1161 Corner Casting cavity
 */
export function buildFlushForgedTwistlockUnit(THREE, {
  cornerId,
  lockKey = cornerId,
  sideSignZ = 1,
  mats,
  coneGeo,
  sleeveHeightM = 0.09
} = {}) {
  const node = new THREE.Group();
  node.name = `ForgedTwistlock_${cornerId}`;
  const sleeveH = Math.max(0.06, Math.min(0.22, Number(sleeveHeightM) || 0.09));

  // Flat steel bolster wear plate + recessed forged sleeve merged (max.y === 0.000 m)
  const bolsterPlate = new THREE.Mesh(getMergedBolsterHousingGeo(THREE, sleeveH), mats.plateMat);
  bolsterPlate.name = `TwistlockBolsterPlate_${cornerId}`;
  bolsterPlate.userData.isSharedTransportCache = true;

  // Thin flush bearing collar (max.y === 0.000 m)
  const flushCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.042, 0.002, 14), mats.stemMat);
  flushCollar.name = `TwistlockCollar_${cornerId}`;
  flushCollar.position.y = -0.001;

  const rotPivot = new THREE.Group();
  rotPivot.name = `TwistlockRotPivot_${cornerId}`;
  rotPivot.position.y = 0;

  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.084, 12), mats.stemMat);
  stem.position.y = -0.042;

  const cone = new THREE.Mesh(coneGeo, mats.coneMat);
  cone.name = `TwistlockCone_${cornerId}`;
  cone.position.y = 0;

  const leverArm = new THREE.Group();
  leverArm.name = `TwistlockLever_${cornerId}`;
  leverArm.position.set(0, -0.046, 0);

  const leverBody = new THREE.Mesh(getMergedLeverBodyGeo(THREE, sideSignZ), mats.leverMat);
  leverBody.userData.isSharedTransportCache = true;

  const latchMat = mats.latchBaseMat.clone();
  const latchPin = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.032, 10), latchMat);
  latchPin.position.set(0, 0.010, sideSignZ * 0.195);
  leverArm.add(leverBody, latchPin);

  rotPivot.add(stem, cone, leverArm);
  node.add(bolsterPlate, flushCollar, rotPivot);
  node.userData.housingSeatOffsetM = 0;
  node.userData.isFlushBolsterTwistlock = true;
  node.traverse((m) => {
    if (m.isMesh) {
      m.castShadow = false;
      m.receiveShadow = true;
      m.userData.noCADEdge = true;
      m.userData.isTwistlockHardware = true;
    }
  });
  return { cornerId, lockKey, node, rotPivot, cone, leverArm, latchMat };
}
