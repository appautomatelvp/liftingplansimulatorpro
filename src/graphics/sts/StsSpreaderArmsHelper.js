// @purpose: Dựng 2 cánh ống lồng dầm I sole 5.0m bám dầu mỡ, xích dẫn cáp polymer 180°, Endbeam chevron, 4 tai cẩu 40T OOG, Flippers & hệ Twin-Lift Drop Box bọc giáp
import * as THREE from 'three';
import { STS_SUITE_ISO } from '../../core/sts/StsSuiteSpecs.js';
import {
  createBeveledBox, createWorldUVBox, createBeveledPolygon,
  createCyl, createWeldedPadeye, createISOTwistlockAssembly
} from './StsGeometryPrimitives.js';
import { buildFlipperAssembly } from './StsFlipperPrimitives.js';

export function buildTelescopicArmsAndTwin(mats, root, { hasTwinLift = true, tandemSide = 0 } = {}) {
  const arms = {};
  const rods = {};
  const chains = {};
  const outerTwistlocks = [];
  const flippers = {};

  [-1, 1].forEach((xSide) => {
    const isLeft = xSide < 0;
    const armKey = isLeft ? 'L' : 'R';
    const arm = new THREE.Group();
    arm.name = isLeft ? '02_Telescopic_Arm_Left' : '03_Telescopic_Arm_Right';
    root.add(arm);
    arms[armKey] = arm;

    const zLanes = isLeft ? [0.440, -0.220] : [-0.440, 0.220];
    zLanes.forEach((zl) => {
      const beamXCenter = -xSide * (STS_SUITE_ISO.ENDBEAM_INNER_X + STS_SUITE_ISO.SLIDING_BEAM_LEN / 2);
      const web = createBeveledBox(STS_SUITE_ISO.SLIDING_BEAM_LEN, 0.720, 0.105, 0.004, mats.yellowGrease);
      web.position.set(beamXCenter, 0.740, zl); arm.add(web);
      [1.095, 0.385].forEach((fy) => {
        const flg = createBeveledBox(STS_SUITE_ISO.SLIDING_BEAM_LEN, 0.036, 0.158, 0.003, mats.yellowGrease);
        flg.position.set(beamXCenter, fy, zl); arm.add(flg);
      });
      const endCap = createBeveledBox(0.032, 0.746, 0.168, 0.004, mats.yellow);
      endCap.position.set(-xSide * (STS_SUITE_ISO.ENDBEAM_INNER_X + 0.016), 0.740, zl); arm.add(endCap);
      const topHaunch = createBeveledPolygon([[0, 0], [-xSide * 0.42, 0], [0, -0.22]], 0.152, 0.004, mats.yellow);
      topHaunch.position.set(-xSide * STS_SUITE_ISO.ENDBEAM_INNER_X, 1.112, zl); arm.add(topHaunch);
      const botHaunch = createBeveledPolygon([[0, 0], [-xSide * 0.42, 0], [0, 0.22]], 0.152, 0.004, mats.yellow);
      botHaunch.position.set(-xSide * STS_SUITE_ISO.ENDBEAM_INNER_X, 0.368, zl); arm.add(botHaunch);
    });

    const rod = createCyl(0.052, 0.052, 1.0, 20, mats.chrome, 'x');
    rod.position.set(0, 0.660, 0); root.add(rod); rods[armKey] = rod;
    const clevis = createBeveledBox(0.14, 0.16, 0.18, 0.004, mats.darkSteel);
    clevis.position.set(-xSide * (STS_SUITE_ISO.ENDBEAM_INNER_X + 0.06), 0.660, 0); arm.add(clevis);
    const cPin = createCyl(0.034, 0.034, 0.21, 14, mats.chrome, 'z');
    cPin.position.set(-xSide * (STS_SUITE_ISO.ENDBEAM_INNER_X + 0.07), 0.660, 0); arm.add(cPin);

    const chainZ = isLeft ? 0.072 : -0.072;
    const trough = createBeveledBox(1.0, 0.014, 0.076, 0.002, mats.darkSteel);
    trough.position.set(0, 0.805, chainZ); root.add(trough);
    const lowerRun = createBeveledBox(1.0, 0.030, 0.058, 0.003, mats.blackRubber);
    lowerRun.position.set(0, 0.828, chainZ); root.add(lowerRun);
    const upperRun = createBeveledBox(1.0, 0.030, 0.058, 0.003, mats.blackRubber);
    upperRun.position.set(0, 0.900, chainZ); root.add(upperRun);
    const loopCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.828, chainZ), new THREE.Vector3(xSide * 0.048, 0.846, chainZ),
      new THREE.Vector3(xSide * 0.048, 0.882, chainZ), new THREE.Vector3(0, 0.900, chainZ)
    ]);
    const bendLoop = new THREE.Mesh(new THREE.TubeGeometry(loopCurve, 14, 0.019, 10, false), mats.blackRubber);
    bendLoop.castShadow = true; root.add(bendLoop);

    const ebAnchor = createBeveledBox(0.095, 0.078, 0.084, 0.003, mats.darkSteel);
    ebAnchor.position.set(-xSide * (STS_SUITE_ISO.ENDBEAM_INNER_X + 0.042), 0.888, chainZ); arm.add(ebAnchor);
    const ebValveBlk = createBeveledBox(0.085, 0.110, 0.160, 0.003, mats.bareWear);
    ebValveBlk.position.set(-xSide * (STS_SUITE_ISO.ENDBEAM_INNER_X + 0.042), 0.770, chainZ); arm.add(ebValveBlk);
    [0.745, 0.795].forEach((hy) => {
      const ebHydLine = createCyl(0.009, 0.009, 1.98, 10, mats.chrome, 'z');
      ebHydLine.position.set(-xSide * (STS_SUITE_ISO.ENDBEAM_INNER_X + 0.022), hy, 0); arm.add(ebHydLine);
    });
    chains[armKey] = { trough, lowerRun, upperRun, bendLoop, chainZ };

    const ebDepth = STS_SUITE_ISO.ENDBEAM_INNER_X + STS_SUITE_ISO.ENDBEAM_OUTER_X;
    const ebCenterX = (STS_SUITE_ISO.ENDBEAM_OUTER_X - STS_SUITE_ISO.ENDBEAM_INNER_X) * xSide / 2;
    const ebCenter = createWorldUVBox(ebDepth, 0.680, 1.880, [
      xSide > 0 ? mats.chevron : mats.yellow, xSide < 0 ? mats.chevron : mats.yellow,
      mats.yellow, mats.yellow, mats.yellow, mats.yellow
    ], 1.8);
    ebCenter.position.set(ebCenterX, 0.620, 0); arm.add(ebCenter);
    const ebTopCap = createBeveledBox(ebDepth + 0.012, 0.028, 1.900, 0.005, mats.yellow);
    ebTopCap.position.set(ebCenterX, 0.968, 0); arm.add(ebTopCap);

    [-1, 1].forEach((zSide) => {
      const key = `${zSide > 0 ? 'F' : 'R'}${armKey}`;
      const cornerBoxLower = createBeveledBox(0.271, 0.536, 0.272, 0.006, mats.yellow);
      cornerBoxLower.position.set(-xSide * 0.0395, 0.292, zSide * 1.076); arm.add(cornerBoxLower);
      const cornerSlope = createBeveledPolygon([[0, 0], [zSide * 0.14, 0], [0, 0.16]], 0.240, 0.004, mats.yellow);
      cornerSlope.rotation.y = Math.PI / 2;
      cornerSlope.position.set(-xSide * 0.0395, 0.560, zSide * 0.940); arm.add(cornerSlope);

      const pad = createWeldedPadeye(mats, 0.92, mats.yellow);
      pad.position.set(-xSide * 0.035, 0.280, zSide * 0.875);
      pad.rotation.y = Math.PI / 2; arm.add(pad);

      const tl = createISOTwistlockAssembly(mats, true, true);
      tl.grp.position.set(0, 0, zSide * STS_SUITE_ISO.Z_TWISTLOCK);
      if (zSide < 0 && tl.lockFlag) tl.lockFlag.position.z = -0.084;
      arm.add(tl.grp); outerTwistlocks.push(tl);

      const isTandemInnerGap = (tandemSide !== 0) && ((tandemSide < 0 && zSide > 0) || (tandemSide > 0 && zSide < 0));
      const flp = buildFlipperAssembly(mats, xSide, zSide, key, isTandemInnerGap ? 'endface' : 'corner');
      arm.add(flp.mount); flippers[key] = flp.pivot;
    });
  });

  let twinSystem = null;
  const innerTwistlocks = [];
  if (hasTwinLift) {
    const ts = new THREE.Group();
    ts.name = '04_TwinLift_Separating_System';
    root.add(ts);
    const carriages = {};
    const dropBoxes = {};
    const sepRods = {};

    [-1, 1].forEach((xSide) => {
      const key = xSide < 0 ? 'L' : 'R';
      const cz = xSide < 0 ? 0.28 : -0.28;
      const sepCyl = createCyl(0.042, 0.042, 1.15, 16, mats.darkSteel, 'x');
      sepCyl.position.set(xSide * 1.48, 0.440, cz); ts.add(sepCyl);
      const fClev = createBeveledBox(0.08, 0.09, 0.11, 0.003, mats.darkSteel);
      fClev.position.set(xSide * 2.08, 0.440, cz); ts.add(fClev);
      const sRod = createCyl(0.024, 0.024, 1.0, 14, mats.chrome, 'x');
      sRod.position.set(0, 0.440, cz); ts.add(sRod);
      sepRods[key] = { rod: sRod, xSide, cz };

      const car = new THREE.Group();
      car.name = `Twin_Carriage_${key}`; ts.add(car); carriages[key] = car;
      const cClev = createBeveledBox(0.08, 0.09, 0.10, 0.003, mats.darkSteel);
      cClev.position.set(xSide * 0.11, 0.440, cz); car.add(cClev);
      const cPin = createCyl(0.016, 0.016, 0.12, 12, mats.chrome, 'z');
      cPin.position.set(xSide * 0.11, 0.440, cz); car.add(cPin);
      const jacketBridge = createBeveledBox(0.200, 0.160, 2.340, 0.005, mats.yellow);
      jacketBridge.position.set(0, 0.940, 0); car.add(jacketBridge);

      [-1, 1].forEach((zSide) => {
        const armorCol = createBeveledBox(0.210, 0.720, 0.220, 0.005, mats.yellow);
        armorCol.position.set(0, 0.620, zSide * 1.070); car.add(armorCol);
        const win = createBeveledBox(0.085, 0.240, 0.012, 0.002, mats.blackRubber);
        win.position.set(0, 0.640, zSide * 1.178); car.add(win);
        const dropCylHint = createCyl(0.028, 0.028, 0.210, 12, mats.chrome, 'y');
        dropCylHint.position.set(0, 0.640, zSide * 1.172); car.add(dropCylHint);
        const topPort = createCyl(0.022, 0.022, 0.045, 10, mats.bareWear, 'y');
        topPort.position.set(0, 1.035, zSide * 1.070); car.add(topPort);
      });

      const dropBox = new THREE.Group();
      dropBox.name = `Twin_Drop_Box_${key}`; car.add(dropBox); dropBoxes[key] = dropBox;
      const dropTie = createBeveledBox(0.150, 0.110, 2.020, 0.004, mats.yellow);
      dropTie.position.set(0, 0.340, 0); dropBox.add(dropTie);
      [-1, 1].forEach((zSide) => {
        const innerHousing = createBeveledBox(0.184, 0.420, 0.222, 0.004, mats.yellow);
        innerHousing.position.set(0, 0.234, zSide * 1.101); dropBox.add(innerHousing);
        const tl = createISOTwistlockAssembly(mats, true, true);
        tl.grp.position.set(0, 0, zSide * STS_SUITE_ISO.Z_TWISTLOCK);
        if (zSide < 0 && tl.lockFlag) tl.lockFlag.position.z = -0.084;
        dropBox.add(tl.grp); innerTwistlocks.push(tl);
      });
    });
    twinSystem = { group: ts, carriages, dropBoxes, sepRods };
  }

  return { arms, rods, chains, outerTwistlocks, innerTwistlocks, flippers, twinSystem };
}

export function applySpreaderPose(rig, mats, xOuter, xInner, twinDropY, flipAngles, lockRad, pinY, isLocked) {
  rig.arms.L.position.x = -xOuter;
  rig.arms.R.position.x = xOuter;

  const rodStart = 1.680;
  const rodEnd = Math.max(rodStart + 0.10, xOuter - STS_SUITE_ISO.ENDBEAM_INNER_X - 0.070);
  const rodLen = rodEnd - rodStart;
  rig.rods.L.scale.x = rodLen; rig.rods.L.position.x = -(rodStart + rodLen / 2);
  rig.rods.R.scale.x = rodLen; rig.rods.R.position.x = rodStart + rodLen / 2;

  const xMin = 0.240;
  const xEnd = Math.max(xMin + 0.25, xOuter - STS_SUITE_ISO.ENDBEAM_INNER_X - 0.042);
  const bendX = Math.max(xMin + 0.16, xEnd - 0.048);
  const troughLen = xEnd - xMin;
  const runLen = bendX - xMin;
  ['L', 'R'].forEach((k) => {
    const s = k === 'L' ? -1 : 1;
    const ch = rig.chains[k];
    ch.trough.scale.x = troughLen; ch.trough.position.x = s * (xMin + troughLen / 2);
    ch.lowerRun.scale.x = runLen; ch.lowerRun.position.x = s * (xMin + runLen / 2);
    ch.upperRun.scale.x = runLen; ch.upperRun.position.x = s * (xMin + runLen / 2);
    ch.bendLoop.position.x = s * bendX;
  });

  if (rig.twinSystem) {
    rig.twinSystem.carriages.L.position.x = -xInner;
    rig.twinSystem.carriages.R.position.x = xInner;
    rig.twinSystem.dropBoxes.L.position.y = twinDropY;
    rig.twinSystem.dropBoxes.R.position.y = twinDropY;
    ['L', 'R'].forEach((k) => {
      const { rod, xSide } = rig.twinSystem.sepRods[k];
      const sStart = xInner + 0.110;
      const sLen = Math.max(0.08, 1.480 - sStart);
      rod.scale.x = sLen;
      rod.position.x = xSide * (sStart + sLen / 2);
    });
  }

  [...rig.outerTwistlocks, ...rig.innerTwistlocks].forEach((tl) => {
    tl.rotaryPivot.rotation.y = lockRad;
    if (tl.landingPin) tl.landingPin.position.y = pinY;
    if (tl.lockFlag) tl.lockFlag.material = isLocked ? mats.flagGreen : mats.flagRed;
  });

  Object.entries(rig.flippers).forEach(([k, piv]) => {
    const rad = THREE.MathUtils.degToRad(flipAngles[k] ?? 180);
    if (piv.userData.mode === 'endface') piv.rotation.set(0, 0, piv.userData.xSide * rad);
    else piv.rotation.set(-rad, 0, 0);
  });
}
