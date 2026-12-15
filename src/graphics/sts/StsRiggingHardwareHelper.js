// @purpose: Dựng phần cứng treo cáp chuẩn cảng biển (Ma ní Omega Ramshorn & Standard, Đầu bấm chì Thimble+Ferrule, Móc gù container ISO 1161, Dây cáp catenary bảo toàn độ dài)
import * as THREE from 'three';
import { createBeveledBox, createCyl } from './StsGeometryPrimitives.js';

export function createRiggingOmegaShackle(mats, opts = {}) {
  const mode = opts.mode || 'standard';
  const scale = opts.scale ?? 1.0;
  const g = new THREE.Group();
  g.name = mode === 'ramshorn' ? 'Master_Ramshorn_Bow_Shackle' : 'Forged_Omega_Bow_Shackle';

  if (mode === 'ramshorn') {
    const bowR = 0.022;
    const pinY = -0.285;
    const earZ = 0.104;
    const pin = createCyl(0.020, 0.020, 0.300, 16, mats.shacklePinRed, 'z');
    pin.position.y = pinY; g.add(pin);
    const pinHead = createCyl(0.032, 0.032, 0.024, 14, mats.shacklePinRed, 'z');
    pinHead.position.set(0, pinY, -0.156); g.add(pinHead);
    const hexNut = createCyl(0.033, 0.033, 0.028, 6, mats.shacklePinRed, 'z');
    hexNut.position.set(0, pinY, 0.154); g.add(hexNut);
    const cotter = createCyl(0.005, 0.005, 0.068, 8, mats.chrome, 'y');
    cotter.position.set(0, pinY, 0.174); g.add(cotter);
    [-earZ, earZ].forEach((ez) => {
      const ear = createCyl(0.038, 0.038, 0.028, 16, mats.galvSteel, 'z');
      ear.position.set(0, pinY, ez); g.add(ear);
    });
    const bowCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, pinY + 0.015, -earZ), new THREE.Vector3(0, -0.190, -0.124),
      new THREE.Vector3(0, -0.080, -0.124), new THREE.Vector3(0, -0.008, -0.072),
      new THREE.Vector3(0, bowR, 0.000), new THREE.Vector3(0, -0.008, 0.072),
      new THREE.Vector3(0, -0.080, 0.124), new THREE.Vector3(0, -0.190, 0.124),
      new THREE.Vector3(0, pinY + 0.015, earZ)
    ]);
    const bowMesh = new THREE.Mesh(new THREE.TubeGeometry(bowCurve, 32, bowR, 14, false), mats.galvSteel);
    bowMesh.castShadow = true; bowMesh.receiveShadow = true; g.add(bowMesh);
    g.userData = { pinY, bowR, eyeSpreadZ: 0.046 };
    return g;
  }

  const bowCenterY = (opts.bowLen ?? 0.185) * scale;
  const earX = (opts.earHalfSpan ?? 0.048) * scale;
  const bowR = 0.0165 * scale;
  const pinR = (opts.pinR ?? 0.0165) * scale;
  const pinLen = earX * 2 + 0.082 * scale;
  g.add(createCyl(pinR, pinR, pinLen, 14, mats.shacklePinRed, 'x'));
  const pinHead = createCyl(pinR * 1.55, pinR * 1.55, 0.020 * scale, 12, mats.shacklePinRed, 'x');
  pinHead.position.x = -(pinLen * 0.5 + 0.008 * scale); g.add(pinHead);
  const hexNut = createCyl(pinR * 1.60, pinR * 1.60, 0.024 * scale, 6, mats.shacklePinRed, 'x');
  hexNut.position.x = pinLen * 0.5 + 0.006 * scale; g.add(hexNut);
  const cotter = createCyl(0.0045 * scale, 0.0045 * scale, 0.056 * scale, 8, mats.chrome, 'y');
  cotter.position.x = pinLen * 0.5 + 0.025 * scale; g.add(cotter);
  [-earX, earX].forEach((ex) => {
    const ear = createCyl(0.031 * scale, 0.031 * scale, 0.020 * scale, 16, mats.galvSteel, 'x');
    ear.position.x = ex; g.add(ear);
  });
  const bowW = Math.max(earX + 0.024 * scale, 0.072 * scale);
  const bowCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-earX, 0.012 * scale, 0), new THREE.Vector3(-bowW * 0.90, bowCenterY * 0.34, 0),
    new THREE.Vector3(-bowW, bowCenterY * 0.68, 0), new THREE.Vector3(-bowW * 0.60, bowCenterY * 0.94, 0),
    new THREE.Vector3(0, bowCenterY, 0), new THREE.Vector3(bowW * 0.60, bowCenterY * 0.94, 0),
    new THREE.Vector3(bowW, bowCenterY * 0.68, 0), new THREE.Vector3(bowW * 0.90, bowCenterY * 0.34, 0),
    new THREE.Vector3(earX, 0.012 * scale, 0)
  ]);
  const bowMesh = new THREE.Mesh(new THREE.TubeGeometry(bowCurve, 28, bowR, 12, false), mats.galvSteel);
  bowMesh.castShadow = true; bowMesh.receiveShadow = true; g.add(bowMesh);
  g.userData = { bowCenterY, bowR };
  return g;
}

export function createThimbleAndSwagedFerrule(mats, scale = 1.0) {
  const g = new THREE.Group();
  g.name = 'Swaged_Ferrule_And_Thimble_Eye';
  const eyePts = [
    [-0.014, 0.118], [-0.042, 0.044], [-0.044, -0.008], [-0.028, -0.038], [0, -0.046],
    [0.028, -0.038], [0.044, -0.008], [0.042, 0.044], [0.014, 0.118]
  ].map(([x, y]) => new THREE.Vector3(x * scale, y * scale, 0));
  const eyeLoop = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(eyePts), 24, 0.0135 * scale, 10, false), mats.wireRope);
  eyeLoop.castShadow = true; g.add(eyeLoop);

  const thimblePts = [
    [-0.009, 0.098], [-0.031, 0.036], [-0.032, -0.006], [-0.020, -0.028], [0, -0.034],
    [0.020, -0.028], [0.032, -0.006], [0.031, 0.036], [0.009, 0.098]
  ].map(([x, y]) => new THREE.Vector3(x * scale, y * scale, 0));
  g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(thimblePts), 20, 0.0075 * scale, 8, false), mats.galvSteel));

  const ferruleBody = new THREE.Mesh(new THREE.CylinderGeometry(0.0225 * scale, 0.030 * scale, 0.130 * scale, 16), mats.swageFerrule);
  ferruleBody.scale.set(1.08, 1.0, 0.78); ferruleBody.position.y = 0.178 * scale; ferruleBody.castShadow = true; g.add(ferruleBody);
  const coneExit = new THREE.Mesh(new THREE.CylinderGeometry(0.0165 * scale, 0.0225 * scale, 0.030 * scale, 16), mats.swageFerrule);
  coneExit.scale.set(1.04, 1.0, 0.85); coneExit.position.y = 0.256 * scale; g.add(coneExit);
  const baseRing = new THREE.Mesh(new THREE.CylinderGeometry(0.032 * scale, 0.031 * scale, 0.018 * scale, 16), mats.galvSteel);
  baseRing.scale.set(1.08, 1.0, 0.78); baseRing.position.y = 0.115 * scale; g.add(baseRing);

  g.userData.ropeStartY = 0.264 * scale;
  return g;
}

export function createISOCornerLugHook(mats) {
  const g = new THREE.Group();
  g.name = 'ISO_1161_Container_Corner_Hook';
  const lugShank = createBeveledBox(0.048, 0.088, 0.042, 0.004, mats.darkSteel);
  lugShank.position.set(0, -0.028, 0); g.add(lugShank);
  const lugNose = createBeveledBox(0.082, 0.032, 0.042, 0.004, mats.darkSteel);
  lugNose.position.set(0.020, -0.056, 0); g.add(lugNose);
  const seatBoss = createBeveledBox(0.096, 0.030, 0.072, 0.005, mats.containerHook);
  seatBoss.position.set(0, 0.015, 0); g.add(seatBoss);

  const eyeY = 0.155; const boreR = 0.025;
  const neckShape = new THREE.Shape();
  neckShape.moveTo(-0.038, 0.024); neckShape.lineTo(0.038, 0.024);
  neckShape.lineTo(0.052, eyeY); neckShape.absarc(0, eyeY, 0.052, 0, Math.PI, false);
  neckShape.lineTo(-0.038, 0.024); neckShape.closePath();
  const eyeHole = new THREE.Path(); eyeHole.absarc(0, eyeY, boreR, 0, Math.PI * 2, true);
  neckShape.holes.push(eyeHole);
  const neckGeo = new THREE.ExtrudeGeometry(neckShape, { depth: 0.036, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 2 });
  neckGeo.translate(0, 0, -0.018);
  const neckMesh = new THREE.Mesh(neckGeo, mats.containerHook);
  neckMesh.castShadow = true; neckMesh.receiveShadow = true; g.add(neckMesh);

  const ringShape = new THREE.Shape(); ringShape.absarc(0, eyeY, 0.040, 0, Math.PI * 2, false);
  const ringHole = new THREE.Path(); ringHole.absarc(0, eyeY, boreR, 0, Math.PI * 2, true);
  ringShape.holes.push(ringHole);
  const ringGeo = new THREE.ExtrudeGeometry(ringShape, { depth: 0.008, bevelEnabled: true, bevelThickness: 0.0015, bevelSize: 0.0015, bevelSegments: 1 });
  [-1, 1].forEach((side) => {
    const bossRing = new THREE.Mesh(ringGeo, mats.darkSteel);
    bossRing.position.z = side > 0 ? 0.019 : -0.027; bossRing.castShadow = true; g.add(bossRing);
  });

  g.userData.eyeHeightY = eyeY;
  return g;
}

export function createDynamicCatenaryRopeMesh(mats, radius = 0.016, lengthSegs = 22, radialSegs = 10) {
  const ringVerts = radialSegs + 1;
  const vertCount = (lengthSegs + 1) * ringVerts;
  const positions = new Float32Array(vertCount * 3);
  const normals = new Float32Array(vertCount * 3);
  const uvs = new Float32Array(vertCount * 2);
  const indices = [];

  for (let i = 0; i <= lengthSegs; i++) {
    const v = i / lengthSegs;
    for (let j = 0; j <= radialSegs; j++) {
      const idx = (i * ringVerts + j) * 2;
      uvs[idx] = j / radialSegs; uvs[idx + 1] = v;
    }
  }
  for (let i = 0; i < lengthSegs; i++) {
    for (let j = 0; j < radialSegs; j++) {
      const a = i * ringVerts + j; const b = (i + 1) * ringVerts + j;
      const c = (i + 1) * ringVerts + j + 1; const d = i * ringVerts + j + 1;
      indices.push(a, d, c, a, c, b);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);

  const mesh = new THREE.Mesh(geo, mats.wireRope);
  mesh.castShadow = true; mesh.receiveShadow = true; mesh.frustumCulled = false;

  const _pt = new THREE.Vector3(); const _tan = new THREE.Vector3();
  const _nrm = new THREE.Vector3(); const _bin = new THREE.Vector3();
  const _chord = new THREE.Vector3();

  function updateGeometry(pStart, pEnd, sagDir, sagAmp) {
    _chord.subVectors(pEnd, pStart);
    const posAttr = geo.attributes.position;
    const nrmAttr = geo.attributes.normal;
    for (let i = 0; i <= lengthSegs; i++) {
      const t = i / lengthSegs;
      _pt.lerpVectors(pStart, pEnd, t).addScaledVector(sagDir, 4 * t * (1 - t) * sagAmp);
      _tan.copy(_chord).addScaledVector(sagDir, 4 * (1 - 2 * t) * sagAmp).normalize();
      _bin.crossVectors(_tan, sagDir);
      if (_bin.lengthSq() < 1e-6) { _bin.set(1, 0, 0).cross(_tan); if (_bin.lengthSq() < 1e-6) _bin.set(0, 0, 1).cross(_tan); }
      _bin.normalize();
      _nrm.crossVectors(_bin, _tan).normalize();
      for (let j = 0; j <= radialSegs; j++) {
        const ang = (j / radialSegs) * Math.PI * 2;
        const ca = Math.cos(ang); const sa = Math.sin(ang);
        const nx = _nrm.x * ca + _bin.x * sa; const ny = _nrm.y * ca + _bin.y * sa; const nz = _nrm.z * ca + _bin.z * sa;
        const vIdx = i * ringVerts + j;
        posAttr.setXYZ(vIdx, _pt.x + nx * radius, _pt.y + ny * radius, _pt.z + nz * radius);
        nrmAttr.setXYZ(vIdx, nx, ny, nz);
      }
    }
    posAttr.needsUpdate = true; nrmAttr.needsUpdate = true;
  }

  return { mesh, updateGeometry };
}
