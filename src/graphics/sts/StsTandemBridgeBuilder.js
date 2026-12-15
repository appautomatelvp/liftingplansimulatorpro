// @purpose: Dựng Cầu Thủy Lực Tách Ngang Tandem Headblock (2 xi-lanh đối xứng + 2 hộp trượt UHMWPE + clevis + ống dầu cho khoảng hở 120-1600mm) port 1:1 từ STS.html
import * as THREE from 'three';
import { STS_SUITE_ISO } from '../../core/sts/StsSuiteSpecs.js';
import { createBeveledBox, createCyl } from './StsGeometryPrimitives.js';

export function buildTandemSeparatorBridge(mats) {
  const grp = new THREE.Group();
  grp.name = 'Tandem_Hydraulic_Separator_Bridge';

  const yAxis = 1.880;
  const guideX = [-1.32, 1.32];
  const cylX = [-0.74, 0.74];

  const centerSpine = createBeveledBox(2.96, 0.160, 0.280, 0.005, mats.yellow);
  centerSpine.position.set(0, yAxis - 0.140, 0);
  grp.add(centerSpine);

  const manifold = createBeveledBox(0.36, 0.140, 0.200, 0.004, mats.bareWear);
  manifold.position.set(0, yAxis + 0.04, 0);
  grp.add(manifold);
  [-0.035, 0.035].forEach((oz) => {
    const pipe = createCyl(0.012, 0.012, 1.56, 10, mats.chrome, 'x');
    pipe.position.set(0, yAxis + 0.095, oz);
    grp.add(pipe);
  });

  const guideBeams = [];
  const guidePlates = [];
  const pistonRods = [];
  const clevisMounts = [];

  guideX.forEach((gx) => {
    const sleeve = createBeveledBox(0.240, 0.240, 0.440, 0.006, mats.yellow);
    sleeve.position.set(gx, yAxis, 0);
    grp.add(sleeve);

    [-0.224, 0.224].forEach((wz) => {
      const wearPad = createBeveledBox(0.215, 0.215, 0.024, 0.003, mats.blackRubber);
      wearPad.position.set(gx, yAxis, wz);
      grp.add(wearPad);
    });

    [-1, 1].forEach((zSide) => {
      const bar = createBeveledBox(0.155, 0.155, 1.0, 0.004, mats.yellowGrease);
      bar.position.set(gx, yAxis, 0);
      grp.add(bar);
      guideBeams.push({ bar, zSide });

      const flange = createBeveledBox(0.250, 0.260, 0.036, 0.004, mats.darkSteel);
      flange.position.set(gx, yAxis, 0);
      grp.add(flange);
      guidePlates.push({ flange, zSide });
    });
  });

  cylX.forEach((cx) => {
    const barrel = createCyl(0.076, 0.076, 0.480, 20, mats.darkSteel, 'z');
    barrel.position.set(cx, yAxis, 0);
    grp.add(barrel);

    [-0.235, 0.235].forEach((gz) => {
      const gland = createCyl(0.092, 0.092, 0.055, 18, mats.darkSteel, 'z');
      gland.position.set(cx, yAxis, gz);
      grp.add(gland);
    });

    const portBlk = createBeveledBox(0.080, 0.056, 0.090, 0.003, mats.bareWear);
    portBlk.position.set(cx, yAxis + 0.088, 0);
    grp.add(portBlk);

    [-1, 1].forEach((zSide) => {
      const rod = createCyl(0.042, 0.042, 1.0, 18, mats.chrome, 'z');
      rod.position.set(cx, yAxis, 0);
      grp.add(rod);
      pistonRods.push({ rod, zSide });

      const clevis = new THREE.Group();
      const basePl = createBeveledBox(0.180, 0.180, 0.026, 0.003, mats.darkSteel);
      basePl.position.z = zSide * 0.013;
      clevis.add(basePl);
      [-0.055, 0.055].forEach((ex) => {
        const ear = createBeveledBox(0.024, 0.115, 0.095, 0.003, mats.darkSteel);
        ear.position.set(ex, 0, -zSide * 0.045);
        clevis.add(ear);
      });
      const pin = createCyl(0.024, 0.024, 0.155, 14, mats.chrome, 'x');
      pin.position.set(0, 0, -zSide * 0.058);
      clevis.add(pin);
      clevis.position.set(cx, yAxis, 0);
      grp.add(clevis);
      clevisMounts.push({ clevis, zSide });
    });
  });

  function update(zCenter) {
    const zWall = Math.max(0.320, zCenter - 0.950);
    guideBeams.forEach(({ bar, zSide }) => {
      const len = Math.max(0.12, zWall - 0.04);
      bar.scale.z = len;
      bar.position.z = zSide * (len / 2);
    });
    guidePlates.forEach(({ flange, zSide }) => {
      flange.position.z = zSide * (zWall - 0.018);
    });
    pistonRods.forEach(({ rod, zSide }) => {
      const rodEnd = zWall - 0.058;
      const rodStart = 0.200;
      const len = Math.max(0.08, rodEnd - rodStart);
      rod.scale.z = len;
      rod.position.z = zSide * (rodStart + len / 2);
    });
    clevisMounts.forEach(({ clevis, zSide }) => {
      clevis.position.z = zSide * zWall;
    });
  }

  update(STS_SUITE_ISO.HALF_WIDTH_EXT + 0.150);
  return { group: grp, update };
}
