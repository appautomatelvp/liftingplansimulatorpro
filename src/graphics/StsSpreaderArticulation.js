// @purpose: Dựng cụm Monolithic V-Scoop Flippers (0°↔180° không xuyên ISO 2.438m), cụm Twin-Lift Drop Box, Headblock & bộ nội suy chuyển động ống lồng mượt
import * as THREE from 'three';
import { STS_ISO, STS_FLIPPER_KEYS } from '../core/StsSpreaderIsoSpecs.js';
import { createBeveledBox, createCyl, createISOTwistlockAssembly } from './StsSpreaderPartsHelper.js';

export function buildMonolithicVScoopGeo() {
  const yTop = 0.0, yBot = -0.355, vSteps = 8, uSamples = 11, halfThick = 0.011;
  const sampleRing = (t) => {
    const apexZ = 0.148 + t * 0.072;
    const wingLen = 0.155 + t * 0.038;
    const wingAng = THREE.MathUtils.degToRad(45 + t * 7.5);
    const bendR = 0.028;
    const dx = Math.sin(wingAng), dz = -Math.cos(wingAng);
    const out = [], inn = [];
    for (let i = 0; i < uSamples; i++) {
      const s = (i / (uSamples - 1)) * 2 - 1;
      const absS = Math.abs(s);
      let cx, cz, nx, nz;
      if (absS < 0.22) {
        const u = s / 0.22;
        cx = u * bendR * 1.15;
        cz = apexZ - u * u * bendR * 0.72;
        const tl = Math.hypot(1.15, -2 * u * 0.72);
        nx = (2 * u * 0.72) / tl;
        nz = 1.15 / tl;
      } else {
        const frac = (absS - 0.22) / 0.78;
        const sign = s < 0 ? -1 : 1;
        cx = sign * bendR * 1.15 + sign * dx * wingLen * frac;
        cz = apexZ - bendR * 0.72 + dz * wingLen * frac;
        nx = sign * Math.cos(wingAng);
        nz = Math.sin(wingAng);
      }
      out.push([cx + nx * halfThick, cz + nz * halfThick]);
      inn.push([cx - nx * halfThick, cz - nz * halfThick]);
    }
    return [...out, ...inn.reverse()];
  };
  const ringN = uSamples * 2, pos = [], idx = [];
  for (let i = 0; i <= vSteps; i++) {
    const t = i / vSteps, y = THREE.MathUtils.lerp(yTop, yBot, t);
    for (const p of sampleRing(t)) pos.push(p[0], y, p[1]);
  }
  for (let i = 0; i < vSteps; i++) {
    for (let j = 0; j < ringN; j++) {
      const nx = (j + 1) % ringN, a = i * ringN + j, b = i * ringN + nx;
      idx.push(a, (i + 1) * ringN + j, (i + 1) * ringN + nx, a, (i + 1) * ringN + nx, b);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

export function buildCornerFlipperAssembly(xSide, zSide, key, mats, sharedScoopGeo) {
  const mount = new THREE.Group();
  mount.name = `Flipper_Corner_${key}`;
  const hingeFrame = new THREE.Group();
  hingeFrame.position.set(xSide * 0.028, 0.635, zSide * 1.144);
  hingeFrame.rotation.y = Math.atan2(xSide * Math.SQRT1_2, zSide * Math.SQRT1_2);
  mount.add(hingeFrame);

  const cradle = createBeveledBox(0.080, 0.076, 0.076, 0.004, mats.yellow);
  cradle.position.set(0, -0.038, 0);
  hingeFrame.add(cradle);
  hingeFrame.add(createCyl(0.040, 0.040, 0.098, 16, mats.darkSteel, 'x'));

  const pivot = new THREE.Group();
  pivot.userData = { mode: 'corner', xSide, zSide };
  hingeFrame.add(pivot);

  [-0.064, 0.064].forEach((tx) => {
    const ear = createBeveledBox(0.016, 0.066, 0.126, 0.003, mats.red);
    ear.position.set(tx, 0, 0.055);
    pivot.add(ear);
  });
  const yoke = createBeveledBox(0.144, 0.064, 0.022, 0.003, mats.red);
  yoke.position.set(0, 0, 0.118);
  pivot.add(yoke);
  const arm = createBeveledBox(0.104, 0.625, 0.020, 0.004, mats.red);
  arm.position.set(0, -0.320, 0.118);
  pivot.add(arm);

  const vScoop = new THREE.Mesh(sharedScoopGeo, mats.red);
  vScoop.position.set(0, -0.635, 0);
  vScoop.castShadow = true;
  vScoop.receiveShadow = true;
  pivot.add(vScoop);
  return { mount, pivot };
}

export function buildTwinLiftSubsystem(mats, sharedHeadGeo) {
  const ts = new THREE.Group();
  ts.name = '04_TwinLift_Separating_System';
  const carriages = {}, dropBoxes = {}, sepRods = {};
  const innerTwistlocks = [];

  [-1, 1].forEach((xSide) => {
    const key = xSide < 0 ? 'L' : 'R';
    const cz = xSide < 0 ? 0.28 : -0.28;
    const sepCyl = createCyl(0.042, 0.042, 1.15, 14, mats.darkSteel, 'x');
    sepCyl.position.set(xSide * 1.48, 0.440, cz);
    ts.add(sepCyl);
    const sRod = createCyl(0.024, 0.024, 1.0, 12, mats.chrome, 'x');
    sRod.position.set(0, 0.440, cz);
    ts.add(sRod);
    sepRods[key] = { rod: sRod, xSide };

    const car = new THREE.Group();
    car.name = `Twin_Carriage_${key}`;
    ts.add(car);
    carriages[key] = car;

    const jacketBridge = createBeveledBox(0.200, 0.160, 2.340, 0.004, mats.yellow);
    jacketBridge.position.set(0, 0.940, 0);
    car.add(jacketBridge);
    [-1, 1].forEach((zSide) => {
      const col = createBeveledBox(0.210, 0.720, 0.220, 0.004, mats.yellow);
      col.position.set(0, 0.620, zSide * 1.070);
      car.add(col);
      const cylHint = createCyl(0.026, 0.026, 0.220, 10, mats.chrome, 'y');
      cylHint.position.set(0, 0.640, zSide * 1.172);
      car.add(cylHint);
    });

    const dropBox = new THREE.Group();
    dropBox.name = `Twin_Drop_Box_${key}`;
    car.add(dropBox);
    dropBoxes[key] = dropBox;

    const dropTie = createBeveledBox(0.150, 0.110, 2.020, 0.004, mats.yellow);
    dropTie.position.set(0, 0.340, 0);
    dropBox.add(dropTie);
    [-1, 1].forEach((zSide) => {
      const innerH = createBeveledBox(0.184, 0.420, 0.222, 0.004, mats.yellow);
      innerH.position.set(0, 0.234, zSide * 1.101);
      dropBox.add(innerH);
      const tl = createISOTwistlockAssembly(mats, sharedHeadGeo, true, true);
      tl.grp.position.set(0, 0, zSide * STS_ISO.Z_TWISTLOCK);
      if (zSide < 0 && tl.lockFlag) tl.lockFlag.position.z = -0.084;
      dropBox.add(tl.grp);
      innerTwistlocks.push(tl);
    });
  });

  return { group: ts, carriages, dropBoxes, sepRods, innerTwistlocks };
}

export function buildCompactHeadblockCrown(mats) {
  const hb = new THREE.Group();
  hb.name = '00_STS_Headblock_Crown';
  const baseY = STS_ISO.HEADBLOCK_BASE_Y;
  const beamH = 0.64;
  [-0.82, 0.82].forEach((bz) => {
    const g = createBeveledBox(5.16, beamH, 0.24, 0.005, mats.yellow);
    g.position.set(0, baseY + beamH * 0.5, bz);
    hb.add(g);
  });
  [-2.40, 2.40].forEach((bx) => {
    const eb = createBeveledBox(0.36, beamH, 1.78, 0.005, mats.yellow);
    eb.position.set(bx, baseY + beamH * 0.5, 0);
    hb.add(eb);
  });
  [-1.76, 1.76].forEach((sx) => {
    [-0.62, 0.62].forEach((sz) => {
      const shv = createCyl(0.33, 0.33, 0.14, 20, mats.darkSteel, 'z');
      shv.position.set(sx, baseY + 0.56, sz);
      hb.add(shv);
      const axle = createCyl(0.06, 0.06, 0.30, 12, mats.chrome, 'z');
      axle.position.set(sx, baseY + 0.56, sz);
      hb.add(axle);
    });
  });
  const deck = createBeveledBox(2.60, 0.036, 1.66, 0.002, mats.grating);
  deck.position.set(0, baseY + beamH + 0.018, 0);
  hb.add(deck);
  return hb;
}

export function applyStsRigPose(rig, live, mats) {
  const xOuter = live.xOuter;
  const xInner = live.xInner;
  rig.arms.L.position.x = -xOuter;
  rig.arms.R.position.x = xOuter;

  const rodStart = 1.680;
  const rodEnd = Math.max(rodStart + 0.10, xOuter - STS_ISO.ENDBEAM_INNER_X - 0.070);
  const rodLen = rodEnd - rodStart;
  rig.rods.L.scale.x = rodLen;
  rig.rods.L.position.x = -(rodStart + rodLen * 0.5);
  rig.rods.R.scale.x = rodLen;
  rig.rods.R.position.x = rodStart + rodLen * 0.5;

  const xMin = 0.240;
  const xEnd = Math.max(xMin + 0.25, xOuter - STS_ISO.ENDBEAM_INNER_X - 0.042);
  const troughLen = xEnd - xMin;
  ['L', 'R'].forEach((k) => {
    const s = k === 'L' ? -1 : 1;
    const ch = rig.chains[k];
    ch.trough.scale.x = troughLen;
    ch.trough.position.x = s * (xMin + troughLen * 0.5);
    ch.upperRun.scale.x = troughLen;
    ch.upperRun.position.x = s * (xMin + troughLen * 0.5);
  });

  if (rig.twinSystem) {
    rig.twinSystem.carriages.L.position.x = -xInner;
    rig.twinSystem.carriages.R.position.x = xInner;
    rig.twinSystem.dropBoxes.L.position.y = live.twinDropY;
    rig.twinSystem.dropBoxes.R.position.y = live.twinDropY;
    ['L', 'R'].forEach((k) => {
      const { rod, xSide } = rig.twinSystem.sepRods[k];
      const sStart = xInner + 0.110;
      const sLen = Math.max(0.08, 1.480 - sStart);
      rod.scale.x = sLen;
      rod.position.x = xSide * (sStart + sLen * 0.5);
    });
  }

  const lockRad = live.lockRad;
  const isLocked = lockRad >= Math.PI * 0.25;
  const pinY = live.seated ? 0.010 : -0.018;
  const allTl = [...rig.outerTwistlocks, ...(rig.twinSystem?.innerTwistlocks || [])];
  for (const tl of allTl) {
    tl.rotaryPivot.rotation.y = lockRad;
    if (tl.landingPin) tl.landingPin.position.y = pinY;
    if (tl.lockFlag) tl.lockFlag.material = isLocked ? mats.flagGreen : mats.flagRed;
  }

  for (const k of STS_FLIPPER_KEYS) {
    const piv = rig.flippers[k];
    if (!piv) continue;
    const deg = live.flippers[k] ?? 180;
    piv.rotation.set(-THREE.MathUtils.degToRad(deg), 0, 0);
  }

  mats.ledGreen.emissiveIntensity = isLocked ? 1.25 : 0.12;
  mats.ledRed.emissiveIntensity = isLocked ? 0.12 : 1.15;
  mats.ledAmber.emissiveIntensity = live.seated ? 1.10 : 0.15;
  mats.ledBlue.emissiveIntensity = live.isTwin ? 1.15 : 0.12;

  for (const pad of rig.padeyes) {
    if (pad.userData?.highlightRing) pad.userData.highlightRing.visible = Boolean(live.highlightLiftingPoints);
  }
}
