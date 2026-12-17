// @purpose: Dựng cụm 3D Gù Twistlock âm/phẳng ngang mặt sàn bolster (0.0mm hộp nhô, đồng màu thép khung, chỉ đầu nấm ISO 1161 +42mm nhô lên)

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

  // Flat steel bolster wear plate flush with trailer bolster top (max.y === 0.000 m)
  const bolsterPlate = new THREE.Mesh(new THREE.BoxGeometry(0.164, 0.008, 0.164), mats.plateMat);
  bolsterPlate.name = `TwistlockBolsterPlate_${cornerId}`;
  bolsterPlate.position.y = -0.004;

  // Recessed forged pocket sleeve buried inside trailer bolster steel
  const recessedSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.044, sleeveH, 14), mats.plateMat);
  recessedSleeve.name = `TwistlockPocketSleeve_${cornerId}`;
  recessedSleeve.position.y = -sleeveH * 0.5;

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

  const shank = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.012, 0.21, 10), mats.leverMat);
  shank.rotation.x = Math.PI * 0.5;
  shank.position.z = sideSignZ * 0.115;

  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.055, 10), mats.plateMat);
  grip.position.set(0, -0.016, sideSignZ * 0.215);

  const latchMat = mats.latchBaseMat.clone();
  const latchPin = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.032, 10), latchMat);
  latchPin.position.set(0, 0.010, sideSignZ * 0.195);
  leverArm.add(shank, grip, latchPin);

  rotPivot.add(stem, cone, leverArm);
  node.add(bolsterPlate, recessedSleeve, flushCollar, rotPivot);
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
