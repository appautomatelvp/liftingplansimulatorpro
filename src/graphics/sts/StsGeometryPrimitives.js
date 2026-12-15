// @purpose: Các khối hình học CAD vát cạnh chuẩn xác (BeveledBox, WorldUVBox, Padeye hàn lỗ xuyên, Đầu gù Twistlock ISO 1161 lofted stadium) port 1:1 từ STS.html
import * as THREE from 'three';

export function createBeveledBox(w, h, d, bevel = 0.006, mat, opts = {}) {
  const maxDim = Math.max(w, h, d);
  const minDim = Math.min(w, h, d);
  const isSmall = maxDim < 0.25 || minDim < 0.025;
  let geo;
  if (isSmall) {
    geo = new THREE.BoxGeometry(w, h, d);
  } else {
    const b = Math.min(bevel, w * 0.22, h * 0.22, d * 0.22);
    const sw = Math.max(0.002, w - 2 * b);
    const sh = Math.max(0.002, h - 2 * b);
    const sd = Math.max(0.002, d - 2 * b);
    const shape = new THREE.Shape();
    shape.moveTo(-sw / 2, -sh / 2);
    shape.lineTo(sw / 2, -sh / 2);
    shape.lineTo(sw / 2, sh / 2);
    shape.lineTo(-sw / 2, sh / 2);
    shape.closePath();
    geo = new THREE.ExtrudeGeometry(shape, {
      depth: sd,
      bevelEnabled: b > 0.0005,
      bevelThickness: b,
      bevelSize: b,
      bevelSegments: 1
    });
    geo.center();
  }
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = opts.castShadow ?? (!isSmall && maxDim >= 0.50 && minDim >= 0.08);
  mesh.receiveShadow = true;
  return mesh;
}

export function createWorldUVBox(w, h, d, materials, uvScale = 1.0, opts = {}) {
  const geo = new THREE.BoxGeometry(w, h, d);
  const uv = geo.attributes.uv;
  const pos = geo.attributes.position;
  const norm = geo.attributes.normal;
  for (let i = 0; i < pos.count; i++) {
    const nx = Math.abs(norm.getX(i));
    const ny = Math.abs(norm.getY(i));
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    if (nx > 0.5) uv.setXY(i, z * uvScale, y * uvScale);
    else if (ny > 0.5) uv.setXY(i, x * uvScale, z * uvScale);
    else uv.setXY(i, x * uvScale, y * uvScale);
  }
  uv.needsUpdate = true;
  const mesh = new THREE.Mesh(geo, materials);
  mesh.castShadow = opts.castShadow ?? (Math.max(w, h, d) >= 0.50 && Math.min(w, h, d) >= 0.08);
  mesh.receiveShadow = true;
  return mesh;
}

export function createBeveledPolygon(points, depth, bevel = 0.004, mat, opts = {}) {
  const shape = new THREE.Shape();
  points.forEach(([x, y], idx) => {
    if (idx === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  });
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.004, depth - 2 * bevel),
    bevelEnabled: bevel > 0.0005,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 1
  });
  geo.translate(0, 0, -(depth - 2 * bevel) / 2);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = opts.castShadow === true;
  mesh.receiveShadow = true;
  return mesh;
}

export function createCyl(rTop, rBot, len, segs = 16, mat, axis = 'y', opts = {}) {
  const maxR = Math.max(rTop, rBot);
  const isSmall = Math.max(maxR * 2, len) < 0.25 || maxR < 0.05;
  const effSegs = isSmall ? Math.min(segs, 10) : Math.min(segs, 18);
  const geo = new THREE.CylinderGeometry(rTop, rBot, len, effSegs);
  if (axis === 'x') geo.rotateZ(Math.PI / 2);
  else if (axis === 'z') geo.rotateX(Math.PI / 2);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = opts.castShadow ?? (!isSmall && maxR >= 0.055 && len >= 0.45);
  mesh.receiveShadow = true;
  return mesh;
}

export function createWeldedPadeye(mats, scale = 1.0, plateMat = null) {
  const grp = new THREE.Group();
  grp.name = 'Welded_OOG_Padeye';
  const matPlate = plateMat || mats.yellow;
  const R = 0.082 * scale;
  const holeR = 0.035 * scale;
  const drop = 0.115 * scale;
  const thick = 0.044 * scale;

  const shape = new THREE.Shape();
  shape.moveTo(-R * 1.15, 0);
  shape.lineTo(R * 1.15, 0);
  shape.lineTo(R, -drop);
  shape.absarc(0, -drop, R, 0, Math.PI, true);
  shape.closePath();

  const hole = new THREE.Path();
  hole.absarc(0, -drop, holeR, 0, Math.PI * 2, false);
  shape.holes.push(hole);

  const earGeo = new THREE.ExtrudeGeometry(shape, {
    depth: thick,
    bevelEnabled: true,
    bevelThickness: 0.004 * scale,
    bevelSize: 0.004 * scale,
    bevelSegments: 2
  });
  earGeo.translate(0, 0, -thick / 2);
  const ear = new THREE.Mesh(earGeo, matPlate);
  ear.castShadow = false;
  ear.receiveShadow = true;
  grp.add(ear);

  const bossShape = new THREE.Shape();
  bossShape.absarc(0, -drop, R * 0.78, 0, Math.PI * 2, false);
  const bossHole = new THREE.Path();
  bossHole.absarc(0, -drop, holeR, 0, Math.PI * 2, true);
  bossShape.holes.push(bossHole);
  const bossGeo = new THREE.ExtrudeGeometry(bossShape, {
    depth: 0.014 * scale,
    bevelEnabled: true,
    bevelThickness: 0.002 * scale,
    bevelSize: 0.002 * scale,
    bevelSegments: 1
  });
  [-1, 1].forEach((s) => {
    const b = new THREE.Mesh(bossGeo, mats.darkSteel);
    b.position.z = s > 0 ? thick / 2 : -thick / 2 - 0.014 * scale;
    b.castShadow = false;
    grp.add(b);
  });

  grp.userData.pinOffsetY = -drop;
  grp.userData.bottomOffsetY = -(drop + R);
  return grp;
}

export function getForgedTwistlockHeadGeometry() {
  const stations = [
    { y: -0.043, halfL: 0.050, halfW: 0.025, r: 0.024 },
    { y: -0.048, halfL: 0.052, halfW: 0.027, r: 0.026 },
    { y: -0.066, halfL: 0.051, halfW: 0.026, r: 0.025 },
    { y: -0.082, halfL: 0.042, halfW: 0.021, r: 0.020 },
    { y: -0.093, halfL: 0.028, halfW: 0.014, r: 0.013 },
    { y: -0.098, halfL: 0.014, halfW: 0.007, r: 0.0065 }
  ];
  const ringSegs = 28;
  const positions = [];
  const indices = [];

  function sampleStadium(halfL, halfW, r, t) {
    const ang = t * Math.PI * 2;
    const straight = Math.max(0, halfL - r);
    const cx = Math.cos(ang);
    const cz = Math.sin(ang);
    return [(cx >= 0 ? straight : -straight) + cx * r, cz * Math.min(halfW, r)];
  }

  stations.forEach((st) => {
    for (let j = 0; j < ringSegs; j++) {
      const [x, z] = sampleStadium(st.halfL, st.halfW, st.r, j / ringSegs);
      positions.push(x, st.y, z);
    }
  });

  for (let i = 0; i < stations.length - 1; i++) {
    for (let j = 0; j < ringSegs; j++) {
      const next = (j + 1) % ringSegs;
      const a = i * ringSegs + j;
      const b = i * ringSegs + next;
      const c = (i + 1) * ringSegs + next;
      const d = (i + 1) * ringSegs + j;
      indices.push(a, d, c, a, c, b);
    }
  }

  const topCenterIdx = positions.length / 3;
  positions.push(0, stations[0].y + 0.002, 0);
  for (let j = 0; j < ringSegs; j++) indices.push(topCenterIdx, j, (j + 1) % ringSegs);

  const botCenterIdx = positions.length / 3;
  const lastRing = (stations.length - 1) * ringSegs;
  positions.push(0, stations[stations.length - 1].y - 0.002, 0);
  for (let j = 0; j < ringSegs; j++) indices.push(botCenterIdx, lastRing + ((j + 1) % ringSegs), lastRing + j);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export function createISOTwistlockAssembly(mats, withFlag = true, withLandingPin = true) {
  const grp = new THREE.Group();
  grp.name = 'ISO_Twistlock_Unit';

  const seatPad = createBeveledBox(0.168, 0.024, 0.156, 0.005, mats.darkSteel);
  seatPad.position.y = 0.012;
  grp.add(seatPad);

  const collar = createCyl(0.050, 0.044, 0.018, 22, mats.darkSteel, 'y');
  collar.position.y = -0.008;
  grp.add(collar);

  const rotaryPivot = new THREE.Group();
  rotaryPivot.name = 'Twistlock_Rotary_Head';
  grp.add(rotaryPivot);

  const shank = createCyl(0.032, 0.029, 0.046, 20, mats.bareWear, 'y');
  shank.position.y = -0.025;
  rotaryPivot.add(shank);

  const forgedHead = new THREE.Mesh(getForgedTwistlockHeadGeometry(), mats.bareWear);
  forgedHead.castShadow = false;
  forgedHead.receiveShadow = true;
  rotaryPivot.add(forgedHead);

  let landingPin = null;
  if (withLandingPin) {
    landingPin = createCyl(0.014, 0.012, 0.048, 14, mats.chrome, 'y');
    landingPin.position.set(0.066, -0.018, 0);
    grp.add(landingPin);
  }

  let lockFlag = null;
  if (withFlag) {
    lockFlag = createBeveledBox(0.056, 0.032, 0.008, 0.002, mats.flagRed);
    lockFlag.position.set(0, 0.220, 0.084);
    grp.add(lockFlag);
  }

  return { grp, rotaryPivot, landingPin, lockFlag };
}
