// @purpose: Dựng mô hình 3D xe SUV/Pickup công nghiệp trên khung giá đỡ bánh xe (Wheel-Grid Lifting Cradle)
export function addRealisticCar(group, L, W, H, { THREE, MATS }) {
  const paintMat = MATS.carRed.clone();
  const trimMat = MATS.carTrim ? MATS.carTrim.clone() : MATS.darkSteel.clone();
  const glassMat = MATS.glassDark.clone();
  const alloyMat = MATS.galvSteel.clone();
  const tireMat = MATS.rubberTire.clone();

  // 1. Under-Wheel Heavy Rigging Lifting Grid / Wheel Chock Cradle
  const cradleH = 0.09;
  const cradleY = -H / 2 + cradleH / 2;
  [-1, 1].forEach((sz) => {
    const sideBeam = new THREE.Mesh(new THREE.BoxGeometry(L * 0.86, cradleH, 0.11), MATS.yellowHazard);
    sideBeam.position.set(0, cradleY, sz * (W * 0.46));
    sideBeam.castShadow = true;
    group.add(sideBeam);
  });
  [-0.38, -0.24, 0.24, 0.38].forEach((xf) => {
    const chockBar = new THREE.Mesh(new THREE.BoxGeometry(0.09, cradleH * 0.9, W * 0.96), MATS.darkSteel);
    chockBar.position.set(xf * L, cradleY, 0);
    group.add(chockBar);
  });

  // 2. 3D Sculpted Lower Body Tub, Flared Fenders & Hood
  const wheelR = H * 0.22;
  const wheelCenterY = -H / 2 + cradleH + wheelR * 0.88;
  const bodyLowerH = H * 0.34;
  const bodyLowerY = wheelCenterY + wheelR * 0.28;

  const lowerTub = new THREE.Mesh(new THREE.BoxGeometry(L * 0.94, bodyLowerH, W * 0.86), paintMat);
  lowerTub.position.set(0, bodyLowerY, 0);
  lowerTub.castShadow = true;
  lowerTub.receiveShadow = true;
  group.add(lowerTub);

  const hood = new THREE.Mesh(new THREE.BoxGeometry(L * 0.32, H * 0.12, W * 0.82), paintMat);
  hood.position.set(L * 0.30, bodyLowerY + bodyLowerH * 0.46, 0);
  hood.rotation.z = -0.09;
  hood.castShadow = true;
  group.add(hood);

  [-1, 1].forEach((sz) => {
    const sideSkirt = new THREE.Mesh(new THREE.BoxGeometry(L * 0.52, 0.10, 0.08), trimMat);
    sideSkirt.position.set(0, wheelCenterY - wheelR * 0.32, sz * (W * 0.44));
    group.add(sideSkirt);

    [-0.31, 0.31].forEach((xf) => {
      const arch = new THREE.Mesh(new THREE.TorusGeometry(wheelR * 1.12, 0.055, 10, 20, Math.PI), trimMat);
      arch.position.set(xf * L, wheelCenterY + 0.02, sz * (W * 0.42));
      group.add(arch);

      const well = new THREE.Mesh(new THREE.CylinderGeometry(wheelR * 1.06, wheelR * 1.06, 0.28, 20, 1, false, 0, Math.PI), trimMat);
      well.rotation.x = Math.PI / 2;
      well.rotation.y = Math.PI / 2;
      well.position.set(xf * L, wheelCenterY, sz * (W * 0.35));
      group.add(well);
    });
  });

  // 3. Tapered 3D Greenhouse Cabin
  const cabBaseY = bodyLowerY + bodyLowerH * 0.48;
  const cabH = H * 0.36;
  const cabShape = new THREE.Shape();
  cabShape.moveTo(-L * 0.40, 0);
  cabShape.lineTo(L * 0.16, 0);
  cabShape.lineTo(L * 0.02, cabH);
  cabShape.lineTo(-L * 0.34, cabH);
  cabShape.closePath();

  const cabGeo = new THREE.ExtrudeGeometry(cabShape, {
    depth: W * 0.76, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 3
  });
  cabGeo.translate(0, cabBaseY, -W * 0.38);
  const cPos = cabGeo.attributes.position;
  for (let i = 0; i < cPos.count; i++) {
    const vy = cPos.getY(i) - cabBaseY;
    const t = THREE.MathUtils.clamp(vy / Math.max(0.1, cabH), 0, 1);
    cPos.setZ(i, cPos.getZ(i) * (1 - 0.14 * t));
  }
  cabGeo.computeVertexNormals();
  const cabinMesh = new THREE.Mesh(cabGeo, paintMat);
  cabinMesh.castShadow = true;
  group.add(cabinMesh);

  const windshield = new THREE.Mesh(new THREE.BoxGeometry(0.03, cabH * 0.88, W * 0.64), glassMat);
  windshield.position.set(L * 0.095, cabBaseY + cabH * 0.48, 0);
  windshield.rotation.z = 0.42;
  const rearGlass = new THREE.Mesh(new THREE.BoxGeometry(0.03, cabH * 0.82, W * 0.62), glassMat);
  rearGlass.position.set(-L * 0.375, cabBaseY + cabH * 0.48, 0);
  rearGlass.rotation.z = -0.22;
  group.add(windshield, rearGlass);

  [-1, 1].forEach((sz) => {
    const sideWin = new THREE.Mesh(new THREE.BoxGeometry(L * 0.36, cabH * 0.64, 0.03), glassMat);
    sideWin.position.set(-L * 0.14, cabBaseY + cabH * 0.52, sz * (W * 0.365));
    sideWin.rotation.x = -sz * 0.12;
    group.add(sideWin);

    const roofRail = new THREE.Mesh(new THREE.BoxGeometry(L * 0.32, 0.035, 0.04), alloyMat);
    roofRail.position.set(-L * 0.16, cabBaseY + cabH + 0.045, sz * (W * 0.26));
    const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.075, 0.16), paintMat);
    mirror.position.set(L * 0.08, cabBaseY + 0.08, sz * (W * 0.45));
    group.add(roofRail, mirror);
  });

  // 4. Front Grille, Bumpers, LED Headlamps & Tail Light Bar
  const frontBumper = new THREE.Mesh(new THREE.BoxGeometry(0.14, H * 0.16, W * 0.88), trimMat);
  frontBumper.position.set(L * 0.46, bodyLowerY - bodyLowerH * 0.22, 0);
  const skidPlate = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.08, W * 0.52), alloyMat);
  skidPlate.position.set(L * 0.47, bodyLowerY - bodyLowerH * 0.36, 0);
  const grille = new THREE.Mesh(new THREE.BoxGeometry(0.06, H * 0.18, W * 0.54), trimMat);
  grille.position.set(L * 0.47, bodyLowerY + 0.04, 0);
  const rearBumper = new THREE.Mesh(new THREE.BoxGeometry(0.14, H * 0.16, W * 0.88), trimMat);
  rearBumper.position.set(-L * 0.46, bodyLowerY - bodyLowerH * 0.22, 0);
  const tailBar = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.07, W * 0.78), MATS.taillamp);
  tailBar.position.set(-L * 0.47, bodyLowerY + 0.12, 0);
  group.add(frontBumper, skidPlate, grille, rearBumper, tailBar);

  [-1, 1].forEach((sz) => {
    const headLight = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.09, 0.22), MATS.headlamp);
    headLight.position.set(L * 0.465, bodyLowerY + 0.08, sz * (W * 0.32));
    group.add(headLight);
  });

  // 5. 4 Multi-Spoke Alloy Wheels, Tires & Brake Discs
  const tireW = 0.25;
  const tireGeo = new THREE.CylinderGeometry(wheelR, wheelR, tireW, 28);
  tireGeo.rotateX(Math.PI / 2);
  const rimOuterGeo = new THREE.CylinderGeometry(wheelR * 0.68, wheelR * 0.68, tireW + 0.01, 24);
  rimOuterGeo.rotateX(Math.PI / 2);
  const discGeo = new THREE.CylinderGeometry(wheelR * 0.48, wheelR * 0.48, 0.04, 20);
  discGeo.rotateX(Math.PI / 2);

  [[0.31, -1], [0.31, 1], [-0.31, -1], [-0.31, 1]].forEach(([xf, sz]) => {
    const wGroup = new THREE.Group();
    wGroup.position.set(xf * L, wheelCenterY, sz * (W * 0.40));
    const tire = new THREE.Mesh(tireGeo, tireMat);
    tire.castShadow = true;
    const rim = new THREE.Mesh(rimOuterGeo, trimMat);
    const disc = new THREE.Mesh(discGeo, alloyMat);
    const hubCap = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, tireW + 0.03, 12), alloyMat);
    hubCap.rotation.x = Math.PI / 2;
    wGroup.add(tire, rim, disc, hubCap);

    for (let s = 0; s < 6; s++) {
      const ang = (s / 6) * Math.PI * 2;
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.035, wheelR * 0.64, 0.025), alloyMat);
      spoke.position.set(Math.cos(ang) * wheelR * 0.30, Math.sin(ang) * wheelR * 0.30, sz * (tireW * 0.48));
      spoke.rotation.z = ang + Math.PI / 2;
      wGroup.add(spoke);
    }
    group.add(wGroup);
  });
}
