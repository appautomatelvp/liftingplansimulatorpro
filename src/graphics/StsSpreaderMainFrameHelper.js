// @purpose: Dựng Khung Giữa 5.40m (Main Center Frame), Tủ Thủy Lực HPU, Đèn Tín Hiệu LED & Xi-lanh Ống Lồng chuẩn ISO cho Ngáng QC/STS
import * as THREE from 'three';
import { STS_ISO } from '../core/StsSpreaderIsoSpecs.js';
import { createBeveledBox, createCyl, createSWLStencilMesh, createSpecPlateMesh } from './StsSpreaderPartsHelper.js';

export function buildMainCenterFrame(mats, spec, texturesOut) {
  const mf = new THREE.Group();
  mf.name = '01_Main_Center_Frame';
  [-0.660, 0.660].forEach((bz) => {
    const beam = createBeveledBox(STS_ISO.MAIN_FRAME_HALF_X * 2, 0.800, 0.160, 0.006, mats.yellow);
    beam.position.set(0, 0.740, bz);
    mf.add(beam);
  });

  const stF = createSWLStencilMesh(spec.stencil, 1.85, 0.30, texturesOut);
  stF.position.set(-1.12, 0.86, 0.744);
  mf.add(stF);
  const spF = createSpecPlateMesh(spec, 0.64, 0.38, texturesOut);
  spF.position.set(1.88, 0.78, 0.744);
  mf.add(spF);
  const stR = createSWLStencilMesh(spec.stencil, 1.85, 0.30, texturesOut);
  stR.position.set(1.12, 0.86, -0.744);
  stR.rotation.y = Math.PI;
  mf.add(stR);
  const spR = createSpecPlateMesh(spec, 0.64, 0.38, texturesOut);
  spR.position.set(-1.88, 0.78, -0.744);
  spR.rotation.y = Math.PI;
  mf.add(spR);

  for (let tx = -2.10; tx <= 2.11; tx += 0.60) {
    const tie = createBeveledBox(0.110, 0.065, 1.180, 0.004, mats.yellow);
    tie.position.set(tx, 0.312, 0);
    mf.add(tie);
  }
  [-2.450, 2.450].forEach((cx) => {
    const cTop = createBeveledBox(0.500, 0.070, 1.480, 0.005, mats.yellow);
    cTop.position.set(cx, 1.175, 0);
    mf.add(cTop);
    const cBot = createBeveledBox(0.500, 0.060, 1.480, 0.005, mats.yellow);
    cBot.position.set(cx, 0.310, 0);
    mf.add(cBot);
    [-0.440, -0.220, 0.220, 0.440].forEach((lz) => {
      const pT = createBeveledBox(0.460, 0.022, 0.165, 0.002, mats.blackRubber);
      pT.position.set(cx, 1.132, lz);
      mf.add(pT);
      const pB = createBeveledBox(0.460, 0.022, 0.165, 0.002, mats.blackRubber);
      pB.position.set(cx, 0.352, lz);
      mf.add(pB);
    });
    const hbBridge = createBeveledBox(0.460, 0.270, 1.780, 0.006, mats.yellow);
    hbBridge.position.set(cx > 0 ? 2.400 : -2.400, 1.345, 0);
    mf.add(hbBridge);
    [-0.800, 0.800].forEach((pz) => {
      const pocket = createBeveledBox(0.240, 0.048, 0.240, 0.003, mats.darkSteel);
      pocket.position.set(cx > 0 ? 2.400 : -2.400, 1.462, pz);
      mf.add(pocket);
    });
  });

  const hpu = new THREE.Group();
  hpu.name = 'HPU_Hydraulic_Cabinet';
  hpu.position.set(-0.52, 1.38, -0.44);
  hpu.add(createBeveledBox(1.18, 0.42, 0.32, 0.005, mats.greyHPU));
  const pump = createCyl(0.088, 0.088, 0.34, 14, mats.darkSteel, 'x');
  pump.position.set(0.76, -0.08, 0.02);
  hpu.add(pump);
  const filter = createCyl(0.046, 0.046, 0.21, 12, mats.red, 'y');
  filter.position.set(0.96, -0.02, 0.02);
  hpu.add(filter);
  mf.add(hpu);

  const ledBank = new THREE.Group();
  ledBank.name = 'Operator_LED_Signal_Bank';
  ledBank.position.set(0.32, 1.04, 0.785);
  ledBank.add(createBeveledBox(0.72, 0.21, 0.14, 0.005, mats.blackRubber));
  [
    { x: -0.24, mat: mats.ledGreen },
    { x: -0.08, mat: mats.ledRed },
    { x: 0.08, mat: mats.ledAmber },
    { x: 0.24, mat: mats.ledBlue }
  ].forEach((l) => {
    const lens = new THREE.Mesh(new THREE.SphereGeometry(0.044, 14, 10), l.mat);
    lens.position.set(l.x, 0, 0.068);
    ledBank.add(lens);
  });
  mf.add(ledBank);

  const barrel = createCyl(0.085, 0.085, 3.600, 18, mats.darkSteel, 'x');
  barrel.position.set(0, 0.660, 0);
  mf.add(barrel);
  [-1.20, 0, 1.20].forEach((sx) => {
    const sad = createBeveledBox(0.120, 0.280, 0.210, 0.004, mats.darkSteel);
    sad.position.set(sx, 0.480, 0);
    mf.add(sad);
  });
  return mf;
}
