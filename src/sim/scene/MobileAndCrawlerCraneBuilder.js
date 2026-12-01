// @purpose: Dựng mô hình 3D cẩu lốp địa hình Liebherr LTM 1200-5.1 và cẩu xích cần giàn Liebherr LR 1300 tách từ scene.js

export function buildMobileTelescopicCrane(deps) {
  const { THREE, MATS, craneVehicleGroup, createTelescopicBoomMesh } = deps;
  // 2. LIEBHERR LTM 1200-5.1 ALL-TERRAIN MOBILE TELESCOPIC CRANE ON EXTENDED OUTRIGGERS
  // Positioned cleanly on flat testbed at (-7.5m, -8.5m) -> Working radius ~11.3m to (0,0)
  const baseX = -7.5;
  const baseZ = -8.5;
  const chassisYaw = Math.atan2(-baseX, -baseZ); // Align carrier neatly along working sector

  const carrierGroup = new THREE.Group();
  carrierGroup.position.set(baseX, 0, baseZ);
  carrierGroup.rotation.y = chassisYaw;
  craneVehicleGroup.add(carrierGroup);

  // 5-Axle All-Terrain Carrier Frame (11.0m long x 2.75m wide)
  const chassisDeck = new THREE.Mesh(new THREE.BoxGeometry(2.72, 0.58, 10.8), MATS.darkSteel);
  chassisDeck.position.set(0, 1.12, -0.4);
  chassisDeck.castShadow = true;
  const yellowSkirt = new THREE.Mesh(new THREE.BoxGeometry(2.78, 0.34, 9.2), MATS.craneYellow);
  yellowSkirt.position.set(0, 1.32, -0.2);
  carrierGroup.add(chassisDeck, yellowSkirt);

  // Front Carrier Driver Cab (+Z end)
  const driverCab = new THREE.Mesh(new THREE.BoxGeometry(2.68, 1.45, 2.05), MATS.craneYellow);
  driverCab.position.set(0, 1.75, 4.4);
  driverCab.castShadow = true;
  const driverWindshield = new THREE.Mesh(new THREE.BoxGeometry(2.52, 0.76, 1.15), MATS.glassDark);
  driverWindshield.position.set(0, 1.98, 4.92);
  const frontBumper = new THREE.Mesh(new THREE.BoxGeometry(2.76, 0.38, 0.42), MATS.gunmetal);
  frontBumper.position.set(0, 0.78, 5.38);
  carrierGroup.add(driverCab, driverWindshield, frontBumper);

  // 5 Axles (10 Heavy All-Terrain Tires raised slightly on outriggers!)
  [-4.2, -2.5, -0.8, 1.1, 2.8].forEach(az => {
    [-1.28, 1.28].forEach(ax => {
      const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.56, 0.42, 24), MATS.rubberTire);
      tire.rotation.z = Math.PI / 2;
      tire.position.set(ax, 0.64, az); // Raised 8cm clear of ground on outrigger jacks!
      tire.castShadow = true;
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.44, 16), MATS.galvSteel);
      rim.rotation.z = Math.PI / 2;
      rim.position.copy(tire.position);
      carrierGroup.add(tire, rim);
    });
  });

  // 4 Fully Extended H-Style Telescoping Outrigger Beams + Hydraulic Jacks + Timber/Steel Spreader Mats
  [-3.8, 3.2].forEach(oz => {
    const outBox = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.36, 0.48), MATS.darkSteel);
    outBox.position.set(0, 0.92, oz);
    outBox.castShadow = true;
    carrierGroup.add(outBox);

    [-3.95, 3.95].forEach(ox => {
      const innerBeam = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.28, 0.36), MATS.yellowHazard);
      innerBeam.position.set(ox * 0.82, 0.92, oz);

      const jackBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.88, 18), MATS.craneYellow);
      jackBarrel.position.set(ox, 0.78, oz);
      const jackRod = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.56, 16), MATS.ferruleSilver);
      jackRod.position.set(ox, 0.36, oz);
      const floatFoot = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.42, 0.10, 20), MATS.darkSteel);
      floatFoot.position.set(ox, 0.15, oz);

      const matSlot = new THREE.Group();
      matSlot.name = 'OutriggerMatSlot';
      matSlot.position.set(ox, 0, oz);
      matSlot.userData.isOutriggerMatSlot = true;

      carrierGroup.add(innerBeam, jackBarrel, jackRod, floatFoot, matSlot);
    });
  });

  // Slewing Bearing Turntable Ring (at rear-center of carrier: local z = -1.6m)
  const slewLocalZ = -1.6;
  const worldPivot = new THREE.Vector3(0, 0, slewLocalZ).applyAxisAngle(new THREE.Vector3(0, 1, 0), chassisYaw);
  const slewCenterX = baseX + worldPivot.x;
  const slewCenterZ = baseZ + worldPivot.z;

  const slewRing = new THREE.Mesh(new THREE.CylinderGeometry(1.28, 1.32, 0.28, 32), MATS.gunmetal);
  slewRing.position.set(slewCenterX, 1.54, slewCenterZ);
  craneVehicleGroup.add(slewRing);

  const slewGroup = new THREE.Group();
  slewGroup.position.set(slewCenterX, 1.68, slewCenterZ);
  craneVehicleGroup.add(slewGroup);

  // Superstructure Deck, Engine Cowling & Stacked 74T Counterweight Slabs
  const superDeck = new THREE.Mesh(new THREE.BoxGeometry(2.65, 1.55, 4.8), MATS.craneYellow);
  superDeck.position.set(0, 0.85, -1.1);
  superDeck.castShadow = true;
  const engineVent = new THREE.Mesh(new THREE.BoxGeometry(2.68, 0.85, 1.9), MATS.darkSteel);
  engineVent.position.set(0, 0.98, -1.8);
  slewGroup.add(superDeck, engineVent);

  for (let c = 0; c < 5; c++) {
    const cwSlab = new THREE.Mesh(
      new THREE.BoxGeometry(2.95, 0.28, 1.25),
      c % 2 === 0 ? MATS.darkSteel : MATS.craneYellow
    );
    cwSlab.position.set(0, 0.45 + c * 0.30, -3.45);
    cwSlab.castShadow = true;
    slewGroup.add(cwSlab);
  }

  // Tilted Crane Operator Superstructure Cab (+X side)
  const opCab = new THREE.Mesh(new THREE.BoxGeometry(0.98, 1.52, 1.95), MATS.craneYellow);
  opCab.position.set(1.56, 1.05, 0.65);
  opCab.rotation.x = -0.18; // Tilted upward to view high hook & boom tip
  opCab.castShadow = true;
  const opGlass = new THREE.Mesh(new THREE.BoxGeometry(1.02, 1.12, 1.52), MATS.glassDark);
  opGlass.position.set(1.58, 1.15, 0.78);
  opGlass.rotation.x = -0.18;
  slewGroup.add(opCab, opGlass);

  // Boom Heel Pivot Trunnion & Dynamic Hydraulic Luffing Cylinder
  const boomPivot = new THREE.Group();
  boomPivot.position.set(0, 1.65, -0.65);
  slewGroup.add(boomPivot);

  const boomLen = 21.5;
  const teleBoom = createTelescopicBoomMesh(boomLen, MATS.craneYellow);
  boomPivot.add(teleBoom);

  // Luffing Hydraulic Cylinder (Pivots dynamically in updateCraneKinematics)
  const luffBase = new THREE.Group();
  luffBase.position.set(0, 0.65, 0.65);
  const luffBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.24, 5.4, 20), MATS.darkSteel);
  luffBarrel.position.y = 2.7;
  luffBarrel.castShadow = true;
  const luffRod = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 5.4, 18), MATS.ferruleSilver);
  luffRod.name = 'luffRod';
  luffRod.position.y = 5.2;
  luffBase.add(luffBarrel, luffRod);
  slewGroup.add(luffBase);

  return {
    type: 'slewing_telescopic',
    slewGroup,
    boomPivot,
    luffBase,
    luffRod,
    boomLen,
    pivotLocal: new THREE.Vector3(0, 1.65, -0.65),
    luffLocal: new THREE.Vector3(0, 0.65, 0.65),
    slewOrigin: new THREE.Vector3(slewCenterX, 1.68, slewCenterZ)
  };
}

export function buildCrawlerCrane(deps) {
  const { THREE, MATS, craneVehicleGroup, createLatticeBoomMesh } = deps;
  // 3. LIEBHERR LR 1300 HEAVY LATTICE BOOM CRAWLER CRANE ON FLAT PAD
  const baseX = -8.5, baseZ = -7.2;

  [-2.1, 2.1].forEach(dz => {
    const trackSideFrame = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.72, 0.95), MATS.darkSteel);
    trackSideFrame.position.set(baseX, 0.55, baseZ + dz);
    trackSideFrame.castShadow = true;
    craneVehicleGroup.add(trackSideFrame);

    [-3.1, 3.1].forEach(sx => {
      const tumbler = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.52, 1.08, 20), MATS.gunmetal);
      tumbler.rotation.x = Math.PI / 2;
      tumbler.position.set(baseX + sx, 0.55, baseZ + dz);
      craneVehicleGroup.add(tumbler);
    });

    const beltTop = new THREE.Mesh(new THREE.BoxGeometry(6.5, 0.14, 1.12), MATS.rubberTire);
    beltTop.position.set(baseX, 1.02, baseZ + dz);
    const beltBot = beltTop.clone();
    beltBot.position.set(baseX, 0.08, baseZ + dz);
    craneVehicleGroup.add(beltTop, beltBot);
  });

  const carbody = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.75, 3.4), MATS.craneYellow);
  carbody.position.set(baseX, 1.1, baseZ);
  craneVehicleGroup.add(carbody);

  const slewGroup = new THREE.Group();
  slewGroup.position.set(baseX, 1.5, baseZ);
  craneVehicleGroup.add(slewGroup);

  const superBody = new THREE.Mesh(new THREE.BoxGeometry(3.4, 2.2, 4.8), MATS.craneYellow);
  superBody.position.set(0, 1.1, -0.7);
  superBody.castShadow = true;
  slewGroup.add(superBody);

  const engineBay = new THREE.Mesh(new THREE.BoxGeometry(3.45, 1.35, 2.2), MATS.darkSteel);
  engineBay.position.set(0, 1.3, -1.6);
  slewGroup.add(engineBay);

  const cab = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.65, 1.95), MATS.glassDark);
  cab.position.set(1.85, 1.15, 1.15);
  cab.rotation.x = -0.14;
  slewGroup.add(cab);

  for (let c = 0; c < 5; c++) {
    const cwSlab = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.38, 1.5), c % 2 === 0 ? MATS.darkSteel : MATS.craneYellow);
    cwSlab.position.set(0, 0.55 + c * 0.42, -3.7);
    slewGroup.add(cwSlab);
  }

  const mastL = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 6.5, 10), MATS.craneYellow);
  mastL.position.set(-0.9, 4.5, -0.8);
  mastL.rotation.x = -0.35;
  const mastR = mastL.clone();
  mastR.position.x = 0.9;
  slewGroup.add(mastL, mastR);

  const boomPivot = new THREE.Group();
  boomPivot.position.set(0, 1.6, 1.45);
  slewGroup.add(boomPivot);

  const boomLen = 22.0;
  const boomMesh = createLatticeBoomMesh(boomLen, 1.15, MATS.craneYellow);
  boomPivot.add(boomMesh);

  return {
    type: 'slewing',
    slewGroup,
    boomPivot,
    boomLen,
    basePos: new THREE.Vector3(baseX, 3.1, baseZ + 1.45)
  };
}
