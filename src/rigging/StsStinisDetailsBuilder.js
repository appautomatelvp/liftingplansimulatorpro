// @purpose: Dựng bộ chi tiết cơ khí 3D chuẩn Stinis Long-Twin cho Ngáng STS: khung chính & thanh ống lồng dày dặn, cụm mấu bắt Twin-Lift đôi ở chính giữa, 4 cánh Flipper hình phễu chữ V màu đỏ đậm #B91C1C, tủ điện/thủy lực xám trắng, thang trèo bảo trì & sọc cảnh báo đen-vàng đúng chuẩn phủ bì ISO 2.438 m

/**
 * Builds authentic Stinis Long-Twin mechanical assemblies inside exact ISO outer envelope (<= 2.438 m):
 * - Beefy main spine & telescopic sleeves (keeps full industrial thickness at 20ft and 40ft)
 * - Dual Center Twin-Lift Twistlock housings (twinLiftBoxes) with red/yellow armor & sliding locks
 * - 4 deep-red (#B91C1C) V-funnel corner guide flippers on rotary pivot actuators
 * - Light-grey hydraulic/electrical power-pack cabinet, maintenance access ladder & End-Beam hazard stripes
 */
export function buildStinisLongTwinAccents(THREE, {
  outerL = 12.192,
  outerW = 2.438,
  halfX = 5.99,
  halfZ = 1.13,
  mats = {}
} = {}) {
  const clampedOuterW = Math.min(2.438, Math.max(2.2, outerW || 2.438));
  const halfOuterX = (outerL || 12.192) * 0.5;
  const halfOuterZ = clampedOuterW * 0.5;
  const safeHalfZ = Math.min(halfZ, halfOuterZ - 0.09);

  const stinisYellow = mats.stinisYellow || new THREE.MeshStandardMaterial({ color: 0xe5a910, roughness: 0.44, metalness: 0.26 });
  const graphiteSteel = mats.graphiteSteel || new THREE.MeshStandardMaterial({ color: 0x2d333b, roughness: 0.40, metalness: 0.68 });
  const darkTwistlock = mats.darkTwistlock || new THREE.MeshStandardMaterial({ color: 0x1e242b, roughness: 0.34, metalness: 0.82 });
  const stinisRed = mats.stinisRed || new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.42, metalness: 0.24 });
  const cabinetGrey = mats.cabinetGrey || new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.48, metalness: 0.32 });
  const hazardMat = mats.hazardMat || stinisYellow;

  const accents = new THREE.Group();
  accents.name = 'Bromma_Industrial_Accents';
  const twinLiftBoxes = [];
  const vFlippers = [];

  // 1. Heavy-duty Stinis central Main Frame spine & thick telescopic sleeves (stays beefy even at 20ft)
  const mainSpineLen = Math.min(outerL * 0.54, 4.4);
  const mainSpine = new THREE.Mesh(new THREE.BoxGeometry(mainSpineLen, 0.56, 1.08), stinisYellow);
  mainSpine.name = 'Stinis_MainFrame_Spine';
  mainSpine.position.set(0, 0.06, 0);
  accents.add(mainSpine);

  const sleeveLen = Math.max(1.15, outerL * 0.27);
  [-1, 1].forEach((sx) => {
    const sleeve = new THREE.Mesh(new THREE.BoxGeometry(sleeveLen, 0.42, 0.78), stinisYellow);
    sleeve.position.set(sx * (halfOuterX * 0.54), 0.02, 0);
    accents.add(sleeve);

    const rail = new THREE.Mesh(new THREE.BoxGeometry(sleeveLen * 0.96, 0.10, 0.82), graphiteSteel);
    rail.position.set(sx * (halfOuterX * 0.54), 0.24, 0);
    accents.add(rail);

    // Flush diagonal black-yellow hazard stripes strictly inside ISO outerL & outerW (<= 2.438 m)
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.24, Math.min(clampedOuterW - 0.08, 2.34)), hazardMat);
    stripe.name = `Stinis_HazardStripe_${sx > 0 ? 'Pos' : 'Neg'}`;
    stripe.position.set(sx * (halfOuterX - 0.015), -0.06, 0);
    accents.add(stripe);
  });

  // 2. Center Stinis Twin-Lift Assembly (2 side-by-side center Twistlock boxes w/ red/yellow armor & sliding locks)
  const twinCenterGroup = new THREE.Group();
  twinCenterGroup.name = 'Stinis_TwinLift_Center';
  [-0.17, 0.17].forEach((cx, idx) => {
    const boxGroup = new THREE.Group();
    boxGroup.name = `Stinis_TwinLift_Box_${idx}`;
    boxGroup.position.set(cx, -0.06, 0);

    const housing = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.48, Math.min(clampedOuterW - 0.06, 2.36)), stinisYellow);
    housing.position.y = -0.04;
    const redArmor = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.24, Math.min(clampedOuterW - 0.12, 2.28)), stinisRed);
    redArmor.position.y = -0.10;
    const slideBar = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 1.35), graphiteSteel);
    slideBar.position.y = 0.24;
    boxGroup.add(housing, redArmor, slideBar);

    [-safeHalfZ, safeHalfZ].forEach((cz) => {
      const twinPod = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.08, 0.16), darkTwistlock);
      twinPod.position.set(0, -0.24, cz);
      boxGroup.add(twinPod);
    });
    twinCenterGroup.add(boxGroup);
    twinLiftBoxes.push(boxGroup);
  });
  accents.add(twinCenterGroup);

  // 3. 4 Flush Corner Twistlock Boxes (bottom y = -0.340 m) + 4 Deep-Red V-Funnel Flippers (#B91C1C)
  [[1, 1], [-1, 1], [-1, -1], [1, -1]].forEach(([sx, sz], i) => {
    const tlBox = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.08, 0.18), darkTwistlock);
    tlBox.name = `RAM_TwistlockBox_${i}`;
    tlBox.position.set(sx * halfX, -0.30, sz * safeHalfZ);
    accents.add(tlBox);

    const vGroup = new THREE.Group();
    vGroup.name = `Stinis_Flipper_${i}`;
    vGroup.userData.isFlipperGuide = true;
    vGroup.position.set(sx * (halfOuterX - 0.11), -0.17, sz * (halfOuterZ - 0.048));

    // Rotary actuator hub + dual-wing V-funnel guide chute (stays within <= 2.448 m ISO envelope)
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.16, 10), graphiteSteel);
    hub.rotation.z = Math.PI * 0.5;
    hub.position.set(-sx * 0.04, 0.07, -sz * 0.025);

    const sideWing = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 0.026), stinisRed);
    sideWing.rotation.x = sz * 0.10;
    sideWing.position.set(0, -0.05, 0);

    const endWing = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.22, 0.18), stinisRed);
    endWing.rotation.z = -sx * 0.10;
    endWing.position.set(sx * 0.095, -0.05, -sz * 0.08);

    vGroup.add(hub, sideWing, endWing);
    accents.add(vGroup);
    vFlippers.push(vGroup);
  });

  // 4. Industrial Deck Hardware: Hydraulic/Electrical Control Cabinet (#CBD5E1) + Maintenance Access Ladder
  const cabinet = new THREE.Group();
  cabinet.name = 'Stinis_Hydraulic_Cabinet';
  cabinet.position.set(-0.78, 0.22, 0.62);
  const cabBody = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.44, 0.34), cabinetGrey);
  const cabPanel = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.28, 0.03), graphiteSteel);
  cabPanel.position.set(0, 0.02, 0.17);
  cabinet.add(cabBody, cabPanel);
  accents.add(cabinet);

  const ladder = new THREE.Group();
  ladder.name = 'Stinis_Access_Ladder';
  ladder.position.set(0.82, 0.14, 0.62);
  [-0.14, 0.14].forEach((lx) => {
    const stile = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.64, 0.028), graphiteSteel);
    stile.position.set(lx, 0, 0);
    ladder.add(stile);
  });
  [-0.22, -0.07, 0.08, 0.23].forEach((ry) => {
    const rung = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.28, 6), stinisYellow);
    rung.rotation.z = Math.PI * 0.5;
    rung.position.set(0, ry, 0);
    ladder.add(rung);
  });
  accents.add(ladder);

  accents.userData.twinLiftBoxes = twinLiftBoxes;
  accents.userData.vFlippers = vFlippers;
  accents.traverse((m) => {
    if (!m.isMesh) return;
    m.castShadow = true;
    m.receiveShadow = true;
    m.userData.gearKind = 'member';
    m.userData.memberId = 'spreader_main';
    m.userData.memberBody = true;
  });
  return accents;
}
