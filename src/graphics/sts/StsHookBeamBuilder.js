// @purpose: Dựng Dầm Móc Cẩu Hạng Nặng SL-CHB65 (2 lỗ càng xe nâng xuyên thấu 360×115mm, 4 tai cẩu góc ngoài, chân chống A-frame Ø124mm, xoay 360°, Móc đôi Ramshorn DIN 15402B)
import * as THREE from 'three';
import { STS_SUITE_SPECS } from '../../core/sts/StsSuiteSpecs.js';
import { createSWLStencilMesh, createSpecPlateMesh } from './StsPbrMaterials.js';
import { createBeveledBox, createCyl, createWeldedPadeye } from './StsGeometryPrimitives.js';

function buildRamshornHornGeometry(side) {
  const hornCurve = new THREE.CubicBezierCurve3(
    new THREE.Vector3(side * 0.090, -0.115, 0),
    new THREE.Vector3(side * 0.245, -0.245, 0),
    new THREE.Vector3(side * 0.465, -0.145, 0),
    new THREE.Vector3(side * 0.480, 0.190, 0)
  );
  const uSegs = 28;
  const ringN = 10;
  const positions = [];
  const indices = [];

  for (let i = 0; i <= uSegs; i++) {
    const t = i / uSegs;
    const pt = hornCurve.getPoint(t);
    const tan = hornCurve.getTangent(t).normalize();
    const nrm = new THREE.Vector3(-tan.y * side, tan.x * side, 0).normalize();
    const radH = THREE.MathUtils.lerp(0.098, 0.034, Math.pow(t, 1.25));
    const radZ = THREE.MathUtils.lerp(0.074, 0.026, Math.pow(t, 1.25));
    for (let j = 0; j < ringN; j++) {
      const ang = (j / ringN) * Math.PI * 2;
      positions.push(pt.x + nrm.x * Math.cos(ang) * radH, pt.y + nrm.y * Math.cos(ang) * radH, Math.sin(ang) * radZ);
    }
  }
  for (let i = 0; i < uSegs; i++) {
    for (let j = 0; j < ringN; j++) {
      const jn = (j + 1) % ringN;
      const a = i * ringN + j;
      const b = (i + 1) * ringN + j;
      const c = (i + 1) * ringN + jn;
      const d = i * ringN + jn;
      if (side > 0) indices.push(a, b, d, b, c, d);
      else indices.push(a, d, b, b, d, c);
    }
  }
  const tipIdx = positions.length / 3;
  const tipP = hornCurve.getPoint(1.0);
  const tipT = hornCurve.getTangent(1.0).normalize();
  positions.push(tipP.x + tipT.x * 0.018, tipP.y + tipT.y * 0.018, 0);
  const last = uSegs * ringN;
  for (let j = 0; j < ringN; j++) {
    const jn = (j + 1) % ringN;
    if (side > 0) indices.push(last + j, tipIdx, last + jn);
    else indices.push(last + j, last + jn, tipIdx);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export function buildCargoHookBeam(mats) {
  const grp = new THREE.Group();
  grp.name = '06_HeavyLift_Cargo_Hook_Beam';

  const towerX = 2.400;
  const tlZ = 0.800;

  // 1. Tapered Box Girder with 2 TRUE SEE-THROUGH hollow 360x115mm forklift tunnels
  const girderShape = new THREE.Shape();
  girderShape.moveTo(-2.22, 1.68);
  girderShape.lineTo(-0.46, 1.44);
  girderShape.lineTo(0.46, 1.44);
  girderShape.lineTo(2.22, 1.68);
  girderShape.lineTo(2.22, 2.20);
  girderShape.lineTo(-2.22, 2.20);
  girderShape.closePath();

  const fkHalfW = 0.180;
  const fkHalfH = 0.0575;
  const fkY = 1.795;
  [-1.18, 1.18].forEach((fx) => {
    const hole = new THREE.Path();
    hole.moveTo(fx - fkHalfW, fkY - fkHalfH);
    hole.lineTo(fx + fkHalfW, fkY - fkHalfH);
    hole.lineTo(fx + fkHalfW, fkY + fkHalfH);
    hole.lineTo(fx - fkHalfW, fkY + fkHalfH);
    hole.closePath();
    girderShape.holes.push(hole);
  });

  const girderGeo = new THREE.ExtrudeGeometry(girderShape, {
    depth: 0.712, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 2
  });
  girderGeo.translate(0, 0, -0.356);
  const taperedGirder = new THREE.Mesh(girderGeo, mats.yellow);
  taperedGirder.castShadow = true; taperedGirder.receiveShadow = true;
  grp.add(taperedGirder);

  [-1.18, 1.18].forEach((fx) => {
    const slTop = new THREE.Mesh(new THREE.BoxGeometry(0.380, 0.012, 0.736), mats.darkSteel);
    slTop.position.set(fx, fkY + fkHalfH + 0.004, 0);
    const slBot = new THREE.Mesh(new THREE.BoxGeometry(0.380, 0.012, 0.736), mats.darkSteel);
    slBot.position.set(fx, fkY - fkHalfH - 0.004, 0);
    const slL = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.131, 0.736), mats.darkSteel);
    slL.position.set(fx - fkHalfW - 0.004, fkY, 0);
    const slR = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.131, 0.736), mats.darkSteel);
    slR.position.set(fx + fkHalfW + 0.004, fkY, 0);
    grp.add(slTop, slBot, slL, slR);
  });

  const topFlange = createBeveledBox(4.560, 0.040, 0.780, 0.005, mats.yellow);
  topFlange.position.set(0, 2.215, 0); grp.add(topFlange);
  const centerBotPlate = createBeveledBox(0.940, 0.036, 0.780, 0.004, mats.yellow);
  centerBotPlate.position.set(0, 1.432, 0); grp.add(centerBotPlate);

  const slopeLen = Math.hypot(2.22 - 0.46, 1.68 - 1.44);
  const slopeAng = Math.atan2(1.68 - 1.44, 2.22 - 0.46);
  [-1, 1].forEach((sx) => {
    const slopePlate = createBeveledBox(slopeLen, 0.036, 0.780, 0.004, mats.yellow);
    slopePlate.position.set(sx * 1.34, 1.552, 0); slopePlate.rotation.z = sx * slopeAng;
    grp.add(slopePlate);
  });

  [-0.38, -0.19, 0.19, 0.38].forEach((rx) => {
    const rib = createBeveledBox(0.034, 0.750, 0.800, 0.004, mats.yellow);
    rib.position.set(rx, 1.825, 0); grp.add(rib);
  });

  const hookSpec = STS_SUITE_SPECS.hook_beam;
  [-1, 1].forEach((sz) => {
    const st = createSWLStencilMesh('SWL 65T • CARGO HOOK BEAM', 1.48, 0.21);
    st.position.set(-1.32 * sz, 2.055, sz * 0.366); if (sz < 0) st.rotation.y = Math.PI;
    grp.add(st);
    const sp = createSpecPlateMesh(hookSpec, 0.62, 0.26);
    sp.position.set(1.32 * sz, 2.055, sz * 0.366); if (sz < 0) sp.rotation.y = Math.PI;
    grp.add(sp);
  });

  // 2. Twin End Receiver Towers, 4 Outer-Corner Pad-Eyes & Ø124mm Tubular A-Frame Parking Legs
  [-1, 1].forEach((sx) => {
    const tx = sx * towerX;
    const endBlock = createBeveledBox(0.380, 0.560, 1.840, 0.006, mats.yellow);
    endBlock.position.set(tx, 1.940, 0); grp.add(endBlock);

    [-tlZ, tlZ].forEach((tz) => {
      const ped = createBeveledBox(0.410, 0.080, 0.320, 0.005, mats.yellow);
      ped.position.set(tx, 2.210, tz); grp.add(ped);
      const pocket = createBeveledBox(0.240, 0.044, 0.240, 0.003, mats.darkSteel);
      pocket.position.set(tx, 2.232, tz); grp.add(pocket);
      const pad = createWeldedPadeye(mats, 0.92, mats.yellow);
      pad.position.set(tx, 1.670, tz); pad.rotation.y = Math.PI / 2;
      grp.add(pad);
    });

    const legTopY = 1.675; const legBotY = 0.028; const topZ = 0.560; const botZ = 0.820;
    const legLen = Math.hypot(legTopY - legBotY, botZ - topZ);
    const legTiltX = Math.atan2(botZ - topZ, legTopY - legBotY);
    [-1, 1].forEach((sz) => {
      const tubeLeg = createCyl(0.062, 0.062, legLen, 18, mats.yellow, 'y');
      tubeLeg.position.set(tx, (legTopY + legBotY) / 2, sz * (topZ + botZ) / 2);
      tubeLeg.rotation.x = -sz * legTiltX; grp.add(tubeLeg);
      const footPad = createCyl(0.095, 0.105, 0.028, 18, mats.darkSteel, 'y');
      footPad.position.set(tx, 0.014, sz * botZ); grp.add(footPad);
    });
    const crossT = (legTopY - 0.620) / (legTopY - legBotY);
    const crossHalfZ = THREE.MathUtils.lerp(topZ, botZ, crossT);
    const crossBar = createCyl(0.048, 0.048, crossHalfZ * 2, 16, mats.yellow, 'z');
    crossBar.position.set(tx, 0.620, 0); grp.add(crossBar);
  });

  // 3. 360° Axial Thrust-Bearing Swivel Turret & Forged DIN 15402B Ramshorn Double Hook
  const turretFlange = createBeveledBox(0.540, 0.044, 0.540, 0.006, mats.darkSteel);
  turretFlange.position.set(0, 1.425, 0); grp.add(turretFlange);
  const turretBody = createCyl(0.180, 0.168, 0.140, 24, mats.darkSteel, 'y');
  turretBody.position.set(0, 1.350, 0); grp.add(turretBody);
  const thrustCollar = createCyl(0.138, 0.138, 0.042, 22, mats.bareWear, 'y');
  thrustCollar.position.set(0, 1.268, 0); grp.add(thrustCollar);

  const hookPivot = new THREE.Group();
  hookPivot.name = 'DIN15402B_Ramshorn_Hook_Swivel_Pivot';
  hookPivot.position.set(0, 0.920, 0);
  grp.add(hookPivot);

  const shank = createCyl(0.082, 0.082, 0.360, 24, mats.chrome, 'y');
  shank.position.set(0, 0.320, 0); hookPivot.add(shank);

  const saddleShape = new THREE.Shape();
  saddleShape.moveTo(-0.145, -0.220); saddleShape.lineTo(0.145, -0.220);
  saddleShape.lineTo(0.165, 0.020); saddleShape.lineTo(0.105, 0.250);
  saddleShape.lineTo(-0.105, 0.250); saddleShape.lineTo(-0.165, 0.020); saddleShape.closePath();
  const bore = new THREE.Path(); bore.absarc(0, -0.095, 0.032, 0, Math.PI * 2, false);
  saddleShape.holes.push(bore);
  const saddleGeo = new THREE.ExtrudeGeometry(saddleShape, { depth: 0.140, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 2 });
  saddleGeo.translate(0, 0, -0.070);
  const saddleMesh = new THREE.Mesh(saddleGeo, mats.darkSteel);
  saddleMesh.castShadow = true; saddleMesh.receiveShadow = true;
  hookPivot.add(saddleMesh);

  [-1, 1].forEach((side) => {
    const hornMesh = new THREE.Mesh(buildRamshornHornGeometry(side), mats.darkSteel);
    hornMesh.castShadow = true; hornMesh.receiveShadow = true;
    hookPivot.add(hornMesh);
    const latch = createBeveledBox(0.365, 0.022, 0.044, 0.003, mats.red);
    latch.position.set(side * 0.285, 0.195, 0); latch.rotation.z = -side * 0.14;
    hookPivot.add(latch);
    const lPin = createCyl(0.016, 0.016, 0.168, 12, mats.chrome, 'z');
    lPin.position.set(side * 0.105, 0.215, 0); hookPivot.add(lPin);
  });

  return { group: grp, hookPivot };
}
