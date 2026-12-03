// @purpose: Dựng cụm máy lạnh công nghiệp 3D (Carrier Transicold / Thermo King) cho Container Reefer
export function addReeferMachineryUnit(targetGroup, L, W, H, { THREE }) {
  const unitGroup = new THREE.Group();
  unitGroup.name = 'reeferRefrigerationUnit';

  const unitW = W * 0.88;
  const unitH = H * 0.84;
  const unitDepth = 0.38;
  const posX = -L / 2;

  const frameMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.38, metalness: 0.65 });
  const panelMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.35, metalness: 0.45 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.6, metalness: 0.3 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.18, metalness: 0.92 });
  const safetyYellow = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4, metalness: 0.1 });
  const ledGreen = new THREE.MeshStandardMaterial({
    color: 0x10b981, emissive: 0x10b981, emissiveIntensity: 0.85, roughness: 0.2
  });

  // 1. Recessed Machinery Bay Casing
  const casing = new THREE.Mesh(new THREE.BoxGeometry(unitDepth, unitH, unitW), frameMat);
  casing.position.set(posX + unitDepth / 2, 0, 0);
  casing.castShadow = true;
  casing.receiveShadow = true;
  unitGroup.add(casing);

  const flangeThick = 0.05;
  [-unitW / 2, unitW / 2].forEach((fz) => {
    const sideFlange = new THREE.Mesh(new THREE.BoxGeometry(0.06, unitH, flangeThick), frameMat);
    sideFlange.position.set(posX + 0.02, 0, fz);
    unitGroup.add(sideFlange);
  });
  [-unitH / 2, unitH / 2].forEach((fy) => {
    const hFlange = new THREE.Mesh(new THREE.BoxGeometry(0.06, flangeThick, unitW), frameMat);
    hFlange.position.set(posX + 0.02, fy, 0);
    unitGroup.add(hFlange);
  });

  // 2. Twin High-Flow Condenser Fan Grilles
  const fanR = Math.min(0.24, unitW * 0.22);
  const fanY = unitH * 0.22;
  [-unitW * 0.24, unitW * 0.24].forEach((fz) => {
    const cowl = new THREE.Mesh(new THREE.CylinderGeometry(fanR, fanR * 1.05, 0.06, 24), darkMat);
    cowl.rotation.z = Math.PI / 2;
    cowl.position.set(posX + 0.05, fanY, fz);
    unitGroup.add(cowl);

    const guardRing = new THREE.Mesh(new THREE.TorusGeometry(fanR * 0.94, 0.012, 8, 24), chromeMat);
    guardRing.rotation.y = Math.PI / 2;
    guardRing.position.set(posX + 0.01, fanY, fz);
    unitGroup.add(guardRing);

    const hub = new THREE.Mesh(new THREE.CylinderGeometry(fanR * 0.28, fanR * 0.28, 0.05, 16), darkMat);
    hub.rotation.z = Math.PI / 2;
    hub.position.set(posX + 0.04, fanY, fz);
    unitGroup.add(hub);

    for (let b = 0; b < 4; b++) {
      const angle = (b * Math.PI) / 2 + Math.PI / 8;
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.018, fanR * 0.65, 0.045), chromeMat);
      blade.position.set(posX + 0.04, fanY + Math.cos(angle) * fanR * 0.45, fz + Math.sin(angle) * fanR * 0.45);
      blade.rotation.x = angle;
      blade.rotation.y = 0.35;
      unitGroup.add(blade);
    }
  });

  // 3. Condenser Intake Louvered Air Grille
  const louverH = unitH * 0.32;
  const louverY = -unitH * 0.08;
  const louverW = unitW * 0.88;
  const numLouvers = 8;
  for (let l = 0; l < numLouvers; l++) {
    const ly = louverY - louverH / 2 + (l / (numLouvers - 1)) * louverH;
    const slat = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.016, louverW), panelMat);
    slat.position.set(posX + 0.03, ly, 0);
    slat.rotation.z = 0.35;
    unitGroup.add(slat);
  }

  // 4. Microprocessor Electronic Control Box
  const ctrlW = unitW * 0.34;
  const ctrlH = unitH * 0.22;
  const ctrlBox = new THREE.Mesh(new THREE.BoxGeometry(0.08, ctrlH, ctrlW), frameMat);
  ctrlBox.position.set(posX + 0.04, -unitH * 0.32, -unitW * 0.26);
  unitGroup.add(ctrlBox);

  const ledDisp = new THREE.Mesh(new THREE.BoxGeometry(0.01, ctrlH * 0.32, ctrlW * 0.65), ledGreen);
  ledDisp.position.set(posX + 0.005, -unitH * 0.30, -unitW * 0.26);
  unitGroup.add(ledDisp);

  [-0.04, 0.04].forEach((bz) => {
    const btnMesh = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.025, 0.035), chromeMat);
    btnMesh.position.set(posX + 0.005, -unitH * 0.38, -unitW * 0.26 + bz);
    unitGroup.add(btnMesh);
  });

  // 5. 460V 3-Phase Industrial Power Cable & Plug Locker
  const cableBoxW = unitW * 0.34;
  const cableBoxH = unitH * 0.22;
  const cableBox = new THREE.Mesh(new THREE.BoxGeometry(0.10, cableBoxH, cableBoxW), darkMat);
  cableBox.position.set(posX + 0.05, -unitH * 0.32, unitW * 0.26);
  unitGroup.add(cableBox);

  const cableCoil = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.022, 10, 20), darkMat);
  cableCoil.rotation.y = Math.PI / 2;
  cableCoil.position.set(posX + 0.02, -unitH * 0.32, unitW * 0.26);
  unitGroup.add(cableCoil);

  const plug = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.08, 12), safetyYellow);
  plug.rotation.z = Math.PI / 2;
  plug.position.set(posX + 0.01, -unitH * 0.32, unitW * 0.34);
  unitGroup.add(plug);

  // 6. Decals & Compliance Badges
  const voltDecal = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.09, 0.09), safetyYellow);
  voltDecal.rotation.x = Math.PI / 4;
  voltDecal.position.set(posX + 0.01, -unitH * 0.18, unitW * 0.26);
  unitGroup.add(voltDecal);

  const rPlate = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.06, 0.16), ledGreen);
  rPlate.position.set(posX + 0.01, -unitH * 0.18, -unitW * 0.26);
  unitGroup.add(rPlate);

  targetGroup.add(unitGroup);
}
