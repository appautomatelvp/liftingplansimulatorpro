// @purpose: Dựng cụm mui bạt Open-Top (xà gồ mui cong, bạt PVC, dây chằng TIR, sàn gỗ/lốp) và bộ điều phối dựng họ Container ISO
import { addReeferMachineryUnit } from './ReeferMachineryMesh.js';

export function addOpenTopTopAssembly(targetGroup, L, W, H, { THREE, MATS, state }) {
  const topGroup = new THREE.Group();
  topGroup.name = 'openTopRoofAssembly';

  const wallMat = MATS.containerBlue.clone();
  const galvMat = MATS.galvSteel.clone();
  const hasTarp = state.oogTarp !== false;
  const hasCargo = state.oogHasCargo !== false;

  // 1. Removable Swinging Rear Door Header
  const headerH = 0.12;
  const headerW = W - 0.22;
  const rearHeader = new THREE.Mesh(new THREE.BoxGeometry(0.12, headerH, headerW), wallMat);
  rearHeader.position.set(L / 2 - 0.08, H / 2 - headerH / 2, 0);
  rearHeader.castShadow = true;
  topGroup.add(rearHeader);

  [-headerW / 2 + 0.04, headerW / 2 - 0.04].forEach((hz) => {
    const hingeLug = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.14, 12), galvMat);
    hingeLug.position.set(L / 2 - 0.08, H / 2 - headerH / 2, hz);
    topGroup.add(hingeLug);
  });

  // 2. Removable Arched Tubular Steel Roof Bows
  const bowCount = Math.max(5, Math.floor(L * 1.1));
  for (let i = 0; i < bowCount; i++) {
    const bx = -L * 0.38 + (i / (bowCount - 1)) * (L * 0.76);
    const curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(bx, H / 2 - 0.03, -W / 2 + 0.10),
      new THREE.Vector3(bx, H / 2 + 0.055, 0),
      new THREE.Vector3(bx, H / 2 - 0.03, W / 2 - 0.10)
    );
    const bow = new THREE.Mesh(new THREE.TubeGeometry(curve, 16, 0.016, 8, false), galvMat);
    bow.castShadow = true;
    topGroup.add(bow);
  }

  // 3. Tarpaulin Cover vs Open Internal Floor/Cargo
  if (hasTarp) {
    const tarpL = L - 0.04;
    const tarpW = W - 0.04;
    const skirtDrop = 0.28;
    const tarpMat = new THREE.MeshStandardMaterial({
      color: 0xdbe4ee, roughness: 0.62, metalness: 0.06, side: THREE.DoubleSide
    });

    const topGeo = new THREE.PlaneGeometry(tarpL, tarpW, 36, 20);
    topGeo.rotateX(-Math.PI / 2);
    const pos = topGeo.attributes.position;
    const floorTopY = -H / 2 + 0.18;
    const cH = THREE.MathUtils.clamp(state.oogCargoH || H * 1.15, 0.6, 4.8);
    const overTop = hasCargo ? Math.max(0, floorTopY + cH - H / 2 + 0.04) : 0;
    const cL = THREE.MathUtils.clamp(state.oogCargoL || L * 0.84, 1.2, L - 0.22);
    const cW = THREE.MathUtils.clamp(state.oogCargoW || W * 0.88, 0.9, W - 0.16);

    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i), vz = pos.getZ(i);
      const edgeX = Math.abs(vx) / (tarpL * 0.5);
      const edgeZ = Math.abs(vz) / (tarpW * 0.5);
      const rimLock = Math.max(0, 1 - Math.pow(Math.max(edgeX, edgeZ), 6));
      const ux = Math.max(0, 1 - Math.pow(vx / Math.max(0.35, cL * 0.54), 2));
      const uz = Math.max(0, 1 - Math.pow(vz / Math.max(0.30, cW * 0.54), 2));
      const dome = Math.pow(ux * uz, 0.65);
      const bowWave = Math.cos((vx / Math.max(0.5, L)) * bowCount * Math.PI * 2) * 0.012 * (1 - dome * 0.6);
      const baseCrown = 0.045 * (1 - edgeZ * edgeZ);
      pos.setY(i, H / 2 + 0.01 + rimLock * (overTop * dome + baseCrown + bowWave));
    }
    topGeo.computeVertexNormals();
    const topTarpMesh = new THREE.Mesh(topGeo, tarpMat);
    topTarpMesh.castShadow = true;
    topTarpMesh.receiveShadow = true;
    topGroup.add(topTarpMesh);

    [-1, 1].forEach((sz) => {
      const flap = new THREE.Mesh(new THREE.BoxGeometry(tarpL, skirtDrop, 0.02), tarpMat);
      flap.position.set(0, H / 2 - skirtDrop / 2 + 0.01, sz * (tarpW / 2 + 0.01));
      flap.castShadow = true;
      topGroup.add(flap);

      const eyeletCount = Math.floor(L * 2.8);
      for (let e = 0; e < eyeletCount; e++) {
        const ex = -tarpL / 2 + 0.22 + (e / (eyeletCount - 1)) * (tarpL - 0.44);
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.014, 0.0035, 6, 12), MATS.brassGold || galvMat);
        ring.position.set(ex, H / 2 - skirtDrop + 0.04, sz * (tarpW / 2 + 0.022));
        topGroup.add(ring);
      }
    });
    [-1, 1].forEach((sx) => {
      const endFlap = new THREE.Mesh(new THREE.BoxGeometry(0.02, skirtDrop, tarpW - 0.06), tarpMat);
      endFlap.position.set(sx * (tarpL / 2 + 0.01), H / 2 - skirtDrop / 2 + 0.01, 0);
      endFlap.castShadow = true;
      topGroup.add(endFlap);
    });

    const tirPoints = [];
    const nSteps = Math.floor(L * 3.2);
    for (let s = 0; s <= nSteps; s++) {
      const px = -tarpL / 2 + 0.20 + (s / nSteps) * (tarpL - 0.40);
      const py = (s % 2 === 0) ? (H / 2 - 0.02) : (H / 2 - skirtDrop + 0.02);
      tirPoints.push(new THREE.Vector3(px, py, tarpW / 2 + 0.026));
    }
    topGroup.add(new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(tirPoints),
      new THREE.LineBasicMaterial({ color: 0x38bdf8, linewidth: 2 })
    ));

    const seal = new THREE.Mesh(
      new THREE.CylinderGeometry(0.018, 0.018, 0.04, 12),
      new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.8 })
    );
    seal.position.set(tarpL / 2, H / 2 - skirtDrop + 0.02, tarpW / 2 + 0.03);
    topGroup.add(seal);
  } else {
    const floorH = 0.18;
    const floorTopY = -H / 2 + floorH;
    const floorMat = MATS.timberWood ? MATS.timberWood.clone() : MATS.woodCrate.clone();
    const baseFloor = new THREE.Mesh(new THREE.BoxGeometry(L - 0.20, floorH, W - 0.20), floorMat);
    baseFloor.position.y = -H / 2 + floorH / 2;
    baseFloor.receiveShadow = true;
    topGroup.add(baseFloor);

    if (hasCargo) {
      const cargoGroup = new THREE.Group();
      const cL = THREE.MathUtils.clamp(state.oogCargoL || L * 0.84, 1.2, L - 0.22);
      const cW = THREE.MathUtils.clamp(state.oogCargoW || W * 0.88, 0.9, W - 0.16);
      const cH = THREE.MathUtils.clamp(state.oogCargoH || H * 1.15, 0.6, 4.8);
      const skidH = Math.min(0.18, cH * 0.12);
      const skid = new THREE.Mesh(new THREE.BoxGeometry(cL, skidH, cW), MATS.woodCrate.clone());
      skid.position.y = floorTopY + skidH / 2;
      cargoGroup.add(skid);

      const bodyH = Math.max(0.3, cH - skidH);
      const tireR = bodyH * 0.5;
      const tireThick = Math.min(cW * 0.42, 0.78);
      const numTires = Math.max(2, Math.min(5, Math.floor(cL / Math.max(0.75, bodyH * 0.72))));
      const tireMat = MATS.rubberTire ? MATS.rubberTire.clone() : MATS.darkSteel.clone();

      const rack = new THREE.Mesh(new THREE.BoxGeometry(cL * 0.92, bodyH * 0.52, cW * 0.76), MATS.woodCrate.clone());
      rack.position.y = floorTopY + skidH + bodyH * 0.26;
      rack.castShadow = true;
      cargoGroup.add(rack);

      for (let t = 0; t < numTires; t++) {
        const tx = numTires === 1 ? 0 : (-cL * 0.34 + (t / (numTires - 1)) * (cL * 0.68));
        [-1, 1].forEach((side) => {
          const tire = new THREE.Mesh(new THREE.CylinderGeometry(tireR, tireR, tireThick, 24), tireMat);
          tire.rotation.x = Math.PI / 2;
          tire.position.set(tx, floorTopY + skidH + tireR, side * (cW * 0.28));
          tire.castShadow = true;
          cargoGroup.add(tire);
        });
      }
      topGroup.add(cargoGroup);
    }
  }
  targetGroup.add(topGroup);
}

export function addIsoFamily(group, type, L, W, H, ctx) {
  const {
    THREE, MATS, addOpenTopContainer3D, addFlatRackContainer3D,
    addIsoTankContainer3D, addCornerCastings, addDeckOogCargoOverlay, addCorrugatedShell
  } = ctx;
  if (type === 'opentop') { addOpenTopContainer3D(group, L, W, H); return; }
  if (type === 'flatrack' || type === 'flatrack20') { addFlatRackContainer3D(group, L, W, H); return; }
  if (type === 'isotank') { addIsoTankContainer3D(group, L, W, H); return; }
  if (type === 'platform' || type === 'platform20') {
    const deckH = Math.max(0.22, H * 0.55);
    const deckTopY = -H / 2 + deckH;
    const deck = new THREE.Mesh(new THREE.BoxGeometry(L, deckH, W), MATS.darkSteel.clone());
    deck.position.y = -H / 2 + deckH * 0.5;
    deck.castShadow = true;
    group.add(deck);
    [-0.55, 0.55].forEach((xf) => [-1, 1].forEach((sz) => {
      const pocket = new THREE.Mesh(new THREE.BoxGeometry(L * 0.28, 0.1, 0.32), MATS.gunmetal);
      pocket.position.set(xf * L * 0.5, -H / 2 + 0.18, sz * W * 0.22);
      group.add(pocket);
    }));
    addCornerCastings(group, L, W, H);
    addDeckOogCargoOverlay(group, L, W, H, deckTopY);
    return;
  }
  const mat = type === 'iso40' ? MATS.boxMaroon : (type === 'iso40hc' ? MATS.boxGreen : MATS.reeferWhite);
  addCorrugatedShell(group, L, W, H, mat);
  if (type === 'reefer') addReeferMachineryUnit(group, L, W, H, { THREE });
}
