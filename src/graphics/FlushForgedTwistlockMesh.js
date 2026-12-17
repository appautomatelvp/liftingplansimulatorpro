// @purpose: Dựng cụm 3D Gù Twistlock âm phẳng hoàn toàn vào mặt dầm bolster (0.0mm trụ ống lơ lửng, chỉ đầu nấm ISO 1161 +42mm nhô lên khóa lỗ đáy Container)
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const _housingGeoCache = new Map();
const _leverGeoCache = new Map();

function getMergedBolsterHousingGeo(THREE) {
  if (_housingGeoCache.has('flush')) return _housingGeoCache.get('flush');
  // Recessed flush wear plate & slim lower collar (y in [-0.018, 0.000] — zero protruding column!)
  const plateGeo = new THREE.BoxGeometry(0.168, 0.004, 0.168);
  plateGeo.translate(0, -0.002, 0);
  const bezelGeo = new THREE.CylinderGeometry(0.046, 0.046, 0.014, 16);
  bezelGeo.translate(0, -0.008, 0);
  const merged = mergeGeometries([plateGeo, bezelGeo], false);
  plateGeo.dispose(); bezelGeo.dispose();
  merged.computeBoundingBox(); merged.computeBoundingSphere();
  _housingGeoCache.set('flush', merged);
  return merged;
}

function getMergedLeverBodyGeo(THREE, sideSignZ) {
  const key = sideSignZ >= 0 ? 'P' : 'N';
  if (_leverGeoCache.has(key)) return _leverGeoCache.get(key);
  const s = sideSignZ >= 0 ? 1 : -1;
  const shankGeo = new THREE.CylinderGeometry(0.010, 0.011, 0.18, 10);
  shankGeo.rotateX(Math.PI * 0.5);
  shankGeo.translate(0, 0, s * 0.10);
  const gripGeo = new THREE.CylinderGeometry(0.015, 0.015, 0.048, 10);
  gripGeo.translate(0, -0.014, s * 0.185);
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
 * Builds a realistic flush recessed-pocket bolster Twistlock:
 * - Bolster plate & collar sit strictly flush inside the bolster top (y <= 0.000 m, ZERO raised pedestals!)
 * - Only TwistlockCone_${cornerId} rises +42mm into the ISO 1161 Corner Casting cavity
 */
export function buildFlushForgedTwistlockUnit(THREE, {
  cornerId,
  lockKey = cornerId,
  sideSignZ = 1,
  mats,
  coneGeo
} = {}) {
  const node = new THREE.Group();
  node.name = `ForgedTwistlock_${cornerId}`;

  const bolsterPlate = new THREE.Mesh(getMergedBolsterHousingGeo(THREE), mats.plateMat);
  bolsterPlate.name = `TwistlockBolsterPlate_${cornerId}`;
  bolsterPlate.userData.isSharedTransportCache = true;

  const flushCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.042, 0.002, 14), mats.stemMat);
  flushCollar.name = `TwistlockCollar_${cornerId}`;
  flushCollar.position.y = -0.001;

  const rotPivot = new THREE.Group();
  rotPivot.name = `TwistlockRotPivot_${cornerId}`;
  rotPivot.position.y = 0;

  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.036, 12), mats.stemMat);
  stem.position.y = -0.018;

  const cone = new THREE.Mesh(coneGeo, mats.coneMat);
  cone.name = `TwistlockCone_${cornerId}`;
  cone.position.y = 0;

  const leverArm = new THREE.Group();
  leverArm.name = `TwistlockLever_${cornerId}`;
  leverArm.position.set(0, -0.032, 0);

  const leverBody = new THREE.Mesh(getMergedLeverBodyGeo(THREE, sideSignZ), mats.leverMat);
  leverBody.userData.isSharedTransportCache = true;

  const latchMat = mats.latchBaseMat.clone();
  const latchPin = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.028, 10), latchMat);
  latchPin.position.set(0, 0.008, sideSignZ * 0.168);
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
