// @purpose: Dựng Khung Trung Tâm Ngáng STS 5.400m (UHMWPE pads, cầu Headblock, Tủ HPU + motor/van/solenoid/lọc đỏ, dải 4 đèn LED mái che rỗng, xi-lanh trung tâm) port 1:1 từ STS.html
import * as THREE from 'three';
import { STS_SUITE_ISO, STS_SUITE_SPECS } from '../../core/sts/StsSuiteSpecs.js';
import { createSWLStencilMesh, createSpecPlateMesh } from './StsPbrMaterials.js';
import { createBeveledBox, createBeveledPolygon, createCyl } from './StsGeometryPrimitives.js';
import { buildTelescopicArmsAndTwin, applySpreaderPose } from './StsSpreaderArmsHelper.js';

function buildHpuCabinet(mats) {
  const hpu = new THREE.Group();
  hpu.name = 'HPU_Hydraulic_Cabinet';
  hpu.position.set(-0.52, 1.38, -0.44);

  const hpuPlinth = createBeveledBox(1.26, 0.05, 0.36, 0.003, mats.darkSteel);
  hpuPlinth.position.set(0, -0.225, -0.04);
  hpu.add(hpuPlinth);
  hpu.add(createBeveledBox(1.18, 0.42, 0.32, 0.006, mats.greyHPU));

  const hpuRoof = createBeveledBox(1.24, 0.032, 0.36, 0.004, mats.greyHPU);
  hpuRoof.position.y = 0.225;
  hpu.add(hpuRoof);
  [-0.28, 0.28].forEach((dx) => {
    const door = createBeveledBox(0.50, 0.34, 0.018, 0.003, mats.greyHPU);
    door.position.set(dx, 0, -0.165);
    hpu.add(door);
  });

  const hpuPlug = createBeveledBox(0.11, 0.07, 0.09, 0.003, mats.darkSteel);
  hpuPlug.position.set(0, 0.255, 0);
  hpu.add(hpuPlug);

  const pumpMotor = createCyl(0.088, 0.088, 0.34, 18, mats.darkSteel, 'x');
  pumpMotor.position.set(0.76, -0.08, 0.02);
  hpu.add(pumpMotor);
  [-0.10, -0.04, 0.02, 0.08].forEach((fx) => {
    const fin = createCyl(0.098, 0.098, 0.014, 18, mats.darkSteel, 'x');
    fin.position.set(0.76 + fx, -0.08, 0.02);
    hpu.add(fin);
  });

  const manifold = createBeveledBox(0.28, 0.14, 0.16, 0.004, mats.bareWear);
  manifold.position.set(0.74, 0.09, 0.02);
  hpu.add(manifold);
  [-0.09, -0.03, 0.03, 0.09].forEach((sx) => {
    const coil = createBeveledBox(0.042, 0.056, 0.042, 0.002, mats.blackRubber);
    coil.position.set(0.74 + sx, 0.185, 0.02);
    hpu.add(coil);
  });
  const oilFilter = createCyl(0.046, 0.046, 0.21, 16, mats.red, 'y');
  oilFilter.position.set(0.96, -0.02, 0.02);
  hpu.add(oilFilter);
  const gaugeDial = createCyl(0.036, 0.036, 0.024, 16, mats.chrome, 'z');
  gaugeDial.position.set(0.66, 0.12, 0.11);
  hpu.add(gaugeDial);

  [-0.032, 0.032].forEach((ox) => {
    const pipeVert = createCyl(0.014, 0.014, 0.62, 12, mats.bareWear, 'y');
    pipeVert.position.set(0.74 + ox, -0.38, 0.02);
    hpu.add(pipeVert);
    const fitting = createCyl(0.022, 0.022, 0.028, 6, mats.chrome, 'y');
    fitting.position.set(0.74 + ox, -0.08, 0.02);
    hpu.add(fitting);
  });
  return hpu;
}

function buildOperatorLedBank(mats) {
  const ledBank = new THREE.Group();
  ledBank.name = 'Operator_LED_Signal_Bank';
  ledBank.position.set(0.76, 1.32, 0.785);

  const ledBracket = createBeveledBox(0.70, 0.05, 0.14, 0.004, mats.darkSteel);
  ledBracket.position.set(0, -0.09, -0.04);
  ledBank.add(ledBracket);
  [-0.24, 0.24].forEach((sx) => {
    const stanchion = createBeveledBox(0.048, 0.20, 0.048, 0.003, mats.darkSteel);
    stanchion.position.set(sx, -0.10, -0.125);
    ledBank.add(stanchion);
  });
  ledBank.add(createBeveledBox(0.72, 0.21, 0.14, 0.006, mats.blackRubber));

  const visorGeo = new THREE.CylinderGeometry(0.058, 0.058, 0.070, 20, 1, true);
  visorGeo.rotateX(Math.PI / 2);
  const visorMat = new THREE.MeshStandardMaterial({
    name: 'LED_Sun_Visor', color: 0x17181c, roughness: 0.72, metalness: 0.12, side: THREE.DoubleSide
  });
  const lensGeo = new THREE.SphereGeometry(0.044, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.55);
  lensGeo.rotateX(Math.PI / 2);

  [
    { x: -0.24, mat: mats.ledGreen },
    { x: -0.08, mat: mats.ledRed },
    { x: 0.08, mat: mats.ledAmber },
    { x: 0.24, mat: mats.ledBlue }
  ].forEach((lamp) => {
    const visor = new THREE.Mesh(visorGeo, visorMat);
    visor.position.set(lamp.x, 0, 0.095);
    ledBank.add(visor);
    const lens = new THREE.Mesh(lensGeo, lamp.mat);
    lens.position.set(lamp.x, 0, 0.068);
    ledBank.add(lens);
  });
  return ledBank;
}

export function buildSTSSpreaderRig(mats, opts = {}) {
  const hasTwinLift = opts.hasTwinLift ?? true;
  const tandemSide = opts.tandemSide ?? 0;
  const root = new THREE.Group();
  root.name = opts.name || (hasTwinLift ? '01_STS_TwinLift_Spreader' : '01_STS_SingleLift_Spreader');

  const mainFrame = new THREE.Group();
  mainFrame.name = '01_Main_Center_Frame';
  root.add(mainFrame);

  [-0.660, 0.660].forEach((bz) => {
    const beam = createBeveledBox(STS_SUITE_ISO.MAIN_FRAME_HALF_X * 2, 0.800, 0.160, 0.006, mats.yellow);
    beam.position.set(0, 0.740, bz);
    mainFrame.add(beam);
    [-1.65, -0.55, 0.55, 1.65].forEach((sx) => {
      const topRib = createBeveledPolygon([[-0.20, 0], [0.20, 0], [0.14, 0.055], [-0.14, 0.055]], 0.14, 0.004, mats.yellow);
      topRib.position.set(sx, 1.140, bz);
      mainFrame.add(topRib);
    });
  });

  const spSpec = tandemSide !== 0
    ? STS_SUITE_SPECS.tandem_sts
    : (hasTwinLift ? STS_SUITE_SPECS.twin_sts : STS_SUITE_SPECS.single_sts);

  const stF = createSWLStencilMesh(spSpec.stencil, 1.85, 0.30);
  stF.position.set(-1.12, 0.86, 0.744); mainFrame.add(stF);
  const spF = createSpecPlateMesh(spSpec, 0.64, 0.38);
  spF.position.set(1.88, 0.78, 0.744); mainFrame.add(spF);

  const stR = createSWLStencilMesh(spSpec.stencil, 1.85, 0.30);
  stR.position.set(1.12, 0.86, -0.744); stR.rotation.y = Math.PI; mainFrame.add(stR);
  const spR = createSpecPlateMesh(spSpec, 0.64, 0.38);
  spR.position.set(-1.88, 0.78, -0.744); spR.rotation.y = Math.PI; mainFrame.add(spR);

  for (let tx = -2.10; tx <= 2.11; tx += 0.60) {
    const tie = createBeveledBox(0.110, 0.065, 1.180, 0.004, mats.yellow);
    tie.position.set(tx, 0.312, 0); mainFrame.add(tie);
  }

  [-2.450, 2.450].forEach((cx) => {
    const collarTop = createBeveledBox(0.500, 0.070, 1.480, 0.005, mats.yellow);
    collarTop.position.set(cx, 1.175, 0); mainFrame.add(collarTop);
    const collarBot = createBeveledBox(0.500, 0.060, 1.480, 0.005, mats.yellow);
    collarBot.position.set(cx, 0.310, 0); mainFrame.add(collarBot);

    [-0.440, -0.220, 0.220, 0.440].forEach((lz) => {
      const padT = createBeveledBox(0.460, 0.022, 0.165, 0.002, mats.blackRubber);
      padT.position.set(cx, 1.132, lz); mainFrame.add(padT);
      const padB = createBeveledBox(0.460, 0.022, 0.165, 0.002, mats.blackRubber);
      padB.position.set(cx, 0.352, lz); mainFrame.add(padB);
    });

    const hbBridge = createBeveledBox(0.460, 0.270, 1.780, 0.006, mats.yellow);
    hbBridge.position.set(cx > 0 ? 2.400 : -2.400, 1.345, 0); mainFrame.add(hbBridge);
    [-0.800, 0.800].forEach((pz) => {
      const pocket = createBeveledBox(0.240, 0.048, 0.240, 0.003, mats.darkSteel);
      pocket.position.set(cx > 0 ? 2.400 : -2.400, 1.462, pz); mainFrame.add(pocket);
    });
  });

  mainFrame.add(buildHpuCabinet(mats));
  mainFrame.add(buildOperatorLedBank(mats));

  const barrel = createCyl(0.085, 0.085, 3.600, 22, mats.darkSteel, 'x');
  barrel.position.set(0, 0.660, 0); mainFrame.add(barrel);
  [-1.78, 1.78].forEach((gx) => {
    const gland = createCyl(0.102, 0.102, 0.11, 20, mats.darkSteel, 'x');
    gland.position.set(gx, 0.660, 0); mainFrame.add(gland);
    const portBlk = createBeveledBox(0.072, 0.056, 0.064, 0.003, mats.bareWear);
    portBlk.position.set(gx - Math.sign(gx) * 0.06, 0.748, 0); mainFrame.add(portBlk);
  });
  [-1.20, 0, 1.20].forEach((sx) => {
    const saddle = createBeveledBox(0.120, 0.280, 0.210, 0.004, mats.darkSteel);
    saddle.position.set(sx, 0.480, 0); mainFrame.add(saddle);
  });
  [-0.028, 0.028].forEach((lz) => {
    const feedLine = createCyl(0.011, 0.011, 3.44, 10, mats.chrome, 'x');
    feedLine.position.set(0, 0.758, lz); mainFrame.add(feedLine);
  });

  const parts = buildTelescopicArmsAndTwin(mats, root, { hasTwinLift, tandemSide });
  return { root, ...parts };
}

export { applySpreaderPose };
