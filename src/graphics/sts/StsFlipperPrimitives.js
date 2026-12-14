// @purpose: Dựng cụm Flipper dẫn hướng liền khối V-Scoop 45° (corner) & Flipper đầu dọc cho khe giữa Tandem (endface) chuẩn Cell-Guide ISO 668
import * as THREE from 'three';
import { createBeveledBox, createBeveledPolygon, createCyl } from './StsGeometryPrimitives.js';

export function getMonolithicVScoopGeometry() {
  const yTop = 0.0;
  const yBot = -0.355;
  const vSteps = 10;
  const uSamples = 15;
  const halfThick = 0.011;

  function sampleVSection(t) {
    const apexZ = 0.148 + t * 0.072;
    const wingLen = 0.155 + t * 0.038;
    const wingAng = THREE.MathUtils.degToRad(45 + t * 7.5);
    const bendR = 0.028;
    const outerPts = [];
    const innerPts = [];
    const dx = Math.sin(wingAng);
    const dz = -Math.cos(wingAng);

    for (let i = 0; i < uSamples; i++) {
      const s = (i / (uSamples - 1)) * 2 - 1;
      const absS = Math.abs(s);
      let cx, cz, nx, nz;
      if (absS < 0.22) {
        const u = s / 0.22;
        cx = u * bendR * 1.15;
        cz = apexZ - (u * u) * bendR * 0.72;
        const tx = 1.15;
        const tz = -2 * u * 0.72;
        const tl = Math.hypot(tx, tz);
        nx = -tz / tl;
        nz = tx / tl;
        if (nz < 0) { nx = -nx; nz = -nz; }
      } else {
        const frac = (absS - 0.22) / 0.78;
        const sign = s < 0 ? -1 : 1;
        cx = sign * bendR * 1.15 + sign * dx * wingLen * frac;
        cz = (apexZ - bendR * 0.72) + dz * wingLen * frac;
        nx = sign * Math.cos(wingAng);
        nz = Math.sin(wingAng);
      }
      outerPts.push([cx + nx * halfThick, cz + nz * halfThick]);
      innerPts.push([cx - nx * halfThick, cz - nz * halfThick]);
    }
    return [...outerPts, ...innerPts.reverse()];
  }

  const ringN = uSamples * 2;
  const positions = [];
  const indices = [];

  for (let i = 0; i <= vSteps; i++) {
    const t = i / vSteps;
    const y = THREE.MathUtils.lerp(yTop, yBot, t);
    const ring = sampleVSection(t);
    for (let j = 0; j < ringN; j++) positions.push(ring[j][0], y, ring[j][1]);
  }
  for (let i = 0; i < vSteps; i++) {
    for (let j = 0; j < ringN; j++) {
      const next = (j + 1) % ringN;
      const a = i * ringN + j;
      const b = i * ringN + next;
      const c = (i + 1) * ringN + next;
      const d = (i + 1) * ringN + j;
      indices.push(a, d, c, a, c, b);
    }
  }
  for (let j = 0; j < uSamples - 1; j++) {
    const o0 = j, o1 = j + 1;
    const i0 = ringN - 1 - j, i1 = ringN - 2 - j;
    indices.push(o0, o1, i1, o0, i1, i0);
    const base = vSteps * ringN;
    indices.push(base + o0, base + i1, base + o1, base + o0, base + i0, base + i1);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export function buildFlipperAssembly(mats, xSide, zSide, key, mode = 'corner') {
  const mount = new THREE.Group();
  mount.name = `Flipper_${mode === 'endface' ? 'EndFace' : 'Corner'}_${key}`;

  if (mode === 'endface') {
    const pivX = xSide * 0.032;
    const pivY = 0.635;
    const pivZ = zSide * 1.076;
    const ped = createBeveledBox(0.072, 0.075, 0.078, 0.004, mats.yellow);
    ped.position.set(pivX, 0.597, pivZ);
    mount.add(ped);

    const drum = createCyl(0.038, 0.038, 0.118, 18, mats.darkSteel, 'z');
    drum.position.set(pivX, pivY, pivZ);
    mount.add(drum);

    const pivot = new THREE.Group();
    pivot.position.set(pivX, pivY, pivZ);
    pivot.userData = { mode: 'endface', xSide, zSide };
    mount.add(pivot);

    [-0.070, 0.070].forEach((dz) => {
      const ear = createBeveledBox(0.106, 0.064, 0.016, 0.003, mats.red);
      ear.position.set(xSide * 0.042, 0, dz);
      pivot.add(ear);
    });
    const yoke = createBeveledBox(0.022, 0.064, 0.156, 0.003, mats.red);
    yoke.position.set(xSide * 0.094, 0, 0);
    pivot.add(yoke);

    const arm = createBeveledBox(0.022, 0.650, 0.126, 0.004, mats.red);
    arm.position.set(xSide * 0.094, -0.335, 0);
    pivot.add(arm);

    const scoop = createBeveledBox(0.022, 0.340, 0.168, 0.004, mats.red);
    scoop.position.set(xSide * 0.122, -0.800, 0);
    scoop.rotation.z = xSide * 0.20;
    pivot.add(scoop);

    return { mount, pivot };
  }

  const pivX = xSide * 0.028;
  const pivY = 0.635;
  const pivZ = zSide * 1.144;
  const hingeFrame = new THREE.Group();
  hingeFrame.position.set(pivX, pivY, pivZ);
  hingeFrame.rotation.y = Math.atan2(xSide * Math.SQRT1_2, zSide * Math.SQRT1_2);
  mount.add(hingeFrame);

  const cradle = createBeveledBox(0.080, 0.076, 0.076, 0.004, mats.yellow);
  cradle.position.set(0, -0.038, 0);
  hingeFrame.add(cradle);

  const drum = createCyl(0.040, 0.040, 0.098, 20, mats.darkSteel, 'x');
  hingeFrame.add(drum);
  [-0.054, 0.054].forEach((tx) => {
    const cap = createCyl(0.032, 0.032, 0.012, 16, mats.red, 'x');
    cap.position.x = tx;
    hingeFrame.add(cap);
  });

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

  const spineGusset = createBeveledPolygon(
    [[0.120, -0.040], [0.120, -0.635], [0.172, -0.665], [0.220, -0.920], [0.160, -0.635], [0.136, -0.450]],
    0.024, 0.003, mats.red
  );
  spineGusset.rotation.y = -Math.PI / 2;
  pivot.add(spineGusset);

  const vScoop = new THREE.Mesh(getMonolithicVScoopGeometry(), mats.red);
  vScoop.position.set(0, -0.630, 0);
  vScoop.castShadow = true;
  vScoop.receiveShadow = true;
  pivot.add(vScoop);

  return { mount, pivot };
}
