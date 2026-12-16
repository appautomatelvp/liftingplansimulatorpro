// @purpose: Dựng mô hình 3D tàu tuần tra/cano du thuyền trên giá kê chữ V kèm Khung ngáng & 2 dải Đai bẹ bản rộng đỡ bụng chữ V (Marine Belly-Band Cradle)
import { attachMarineBoatBellyBandCradle } from '../../../graphics/rigging/ModularBeamAndMarineCradleBuilder.js';

export function addRealisticShip(group, L, W, H, { THREE, MATS }) {
  const hullMat = MATS.boatHull.clone();
  const bottomPaintMat = MATS.boxMaroon.clone();
  const deckMat = MATS.boatDeck ? MATS.boatDeck.clone() : MATS.timberWood.clone();
  const glassMat = MATS.glassDark.clone();
  const steelMat = MATS.galvSteel.clone();
  const darkMat = MATS.darkSteel.clone();

  // 1. Heavy Marine Lifting Cradle with Longitudinal Skid Beams & Contoured Hull Chocks
  const cradleBaseY = -H / 2;
  const skidH = H * 0.10;
  [-1, 1].forEach((sz) => {
    const skidBeam = new THREE.Mesh(new THREE.BoxGeometry(L * 0.72, skidH, 0.16), MATS.orangeBeam.clone());
    skidBeam.position.set(-L * 0.04, cradleBaseY + skidH / 2, sz * (W * 0.42));
    skidBeam.castShadow = true;
    group.add(skidBeam);
  });
  [-0.28, 0.18].forEach((xf) => {
    const cross = new THREE.Mesh(new THREE.BoxGeometry(0.24, skidH * 1.35, W * 0.92), MATS.orangeBeam.clone());
    cross.position.set(xf * L, cradleBaseY + skidH * 0.68, 0);
    [-1, 1].forEach((sz) => {
      const chock = new THREE.Mesh(new THREE.BoxGeometry(0.22, H * 0.14, W * 0.34), darkMat);
      chock.position.set(xf * L, cradleBaseY + skidH * 1.45, sz * (W * 0.22));
      chock.rotation.x = -sz * 0.32;
      group.add(chock);
    });
    group.add(cross);
  });

  // 2. True 3D Lofted Deep-V Marine Planing Hull
  const stations = 24;
  const hullBottomKeelY = cradleBaseY + H * 0.12;
  const sheerMidY = cradleBaseY + H * 0.52;
  const positions = [];
  const indices = [];
  const ringVerts = 7;

  for (let i = 0; i <= stations; i++) {
    const u = i / stations;
    const x = THREE.MathUtils.lerp(-L * 0.44, L * 0.48, u);
    const beamFactor = u < 0.55
      ? 0.92 + 0.08 * Math.sin((u / 0.55) * Math.PI * 0.5)
      : Math.cos(((u - 0.55) / 0.45) * Math.PI * 0.5);
    const halfSheerW = Math.max(0.015, (W * 0.48) * Math.pow(Math.max(0, beamFactor), 0.78));
    const halfChineW = halfSheerW * THREE.MathUtils.lerp(0.84, 0.45, Math.pow(u, 1.4));

    const keelRise = u > 0.72 ? Math.pow((u - 0.72) / 0.28, 1.8) * (H * 0.34) : 0;
    const keelY = hullBottomKeelY + keelRise;
    const chineY = keelY + THREE.MathUtils.lerp(H * 0.13, H * 0.08, u) * (1 - Math.pow(u, 3) * 0.7);
    const sheerY = sheerMidY + Math.pow(u, 1.6) * (H * 0.12) - (1 - u) * (H * 0.04);

    [
      [x, keelY, 0], [x, chineY, -halfChineW], [x, sheerY, -halfSheerW],
      [x, sheerY + 0.03, 0], [x, sheerY, halfSheerW], [x, chineY, halfChineW], [x, keelY, 0]
    ].forEach((p) => positions.push(p[0], p[1], p[2]));
  }

  for (let i = 0; i < stations; i++) {
    for (let j = 0; j < ringVerts - 1; j++) {
      const a = i * ringVerts + j;
      const b = (i + 1) * ringVerts + j;
      const c = (i + 1) * ringVerts + (j + 1);
      const d = i * ringVerts + (j + 1);
      indices.push(a, b, d, b, c, d);
    }
  }
  indices.push(0, 2, 1, 0, 3, 2, 0, 4, 3, 0, 5, 4);

  const hullGeo = new THREE.BufferGeometry();
  hullGeo.setIndex(indices);
  hullGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  hullGeo.computeVertexNormals();
  const hullMesh = new THREE.Mesh(hullGeo, hullMat);
  hullMesh.castShadow = true;
  hullMesh.receiveShadow = true;
  group.add(hullMesh);

  const deckSole = new THREE.Mesh(new THREE.BoxGeometry(L * 0.74, 0.05, W * 0.78), deckMat);
  deckSole.position.set(-L * 0.04, sheerMidY - 0.02, 0);
  group.add(deckSole);

  // 3. Cabin Superstructure, Wrap-Around Windshield & Radar Arch
  const cabBaseY = sheerMidY + 0.01;
  const cabH = H * 0.26;
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(L * 0.34, cabH, W * 0.62), hullMat);
  cabin.position.set(-L * 0.04, cabBaseY + cabH * 0.45, 0);
  cabin.castShadow = true;
  group.add(cabin);

  const frontScreen = new THREE.Mesh(new THREE.BoxGeometry(L * 0.14, cabH * 0.78, W * 0.58), glassMat);
  frontScreen.position.set(L * 0.12, cabBaseY + cabH * 0.46, 0);
  frontScreen.rotation.z = 0.52;
  const sideGlass = new THREE.Mesh(new THREE.BoxGeometry(L * 0.28, cabH * 0.52, W * 0.64), glassMat);
  sideGlass.position.set(-L * 0.05, cabBaseY + cabH * 0.56, 0);
  group.add(frontScreen, sideGlass);

  const archY = cabBaseY + cabH;
  const radarArch = new THREE.Mesh(new THREE.BoxGeometry(0.18, H * 0.16, W * 0.56), hullMat);
  radarArch.position.set(-L * 0.14, archY + H * 0.07, 0);
  radarArch.rotation.z = -0.24;
  const radome = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.12, 20), hullMat);
  radome.position.set(-L * 0.15, archY + H * 0.17, 0);
  const gpsMast = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.025, H * 0.18, 10), steelMat);
  gpsMast.position.set(-L * 0.15, archY + H * 0.26, 0);
  group.add(radarArch, radome, gpsMast);

  // 4. Bow Pulpit Rail & Life Buoys
  [-1, 1].forEach((sz) => {
    const bowRail = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, L * 0.36, 10), steelMat);
    bowRail.rotation.z = Math.PI / 2 - 0.10;
    bowRail.rotation.y = -sz * 0.24;
    bowRail.position.set(L * 0.24, sheerMidY + 0.18, sz * (W * 0.28));
    const buoy = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.038, 10, 20), bottomPaintMat);
    buoy.position.set(-L * 0.14, cabBaseY + cabH * 0.45, sz * (W * 0.33));
    group.add(bowRail, buoy);
  });

  // 5. Twin Outboard Marine Engines
  [-0.18, 0.18].forEach((zf) => {
    const obGroup = new THREE.Group();
    obGroup.position.set(-L * 0.46, sheerMidY - H * 0.08, zf * W);
    const cowling = new THREE.Mesh(new THREE.BoxGeometry(0.36, H * 0.22, 0.24), darkMat);
    cowling.position.y = H * 0.12;
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.16, H * 0.28, 0.08), darkMat);
    leg.position.y = -H * 0.10;
    const propHub = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.18, 12), steelMat);
    propHub.rotation.z = Math.PI / 2;
    propHub.position.set(-0.08, -H * 0.22, 0);
    obGroup.add(cowling, leg, propHub);
    group.add(obGroup);
  });
  attachMarineBoatBellyBandCradle(group, L, W, H, { THREE, MATS });
}
