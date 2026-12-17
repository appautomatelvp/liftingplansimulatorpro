// @purpose: Dựng cơ khí thép rèn chuẩn công trường cho Ma ní Bow/Omega & Dee (tiết diện biến thiên, bu-lông lục giác + đai ốc + chốt chẻ, nhãn WLL) và Tai cẩu Padeye (má gia cường + vảy hàn góc), cache GPU BufferGeometry (<0.2ms)
const _geoCache = new WeakMap();

function buildVariableTubeGeo(THREE, curve, tubSegs, radSegs, radiusFn) {
  const frames = curve.computeFrenetFrames(tubSegs, false);
  const pos = [], norm = [], uvs = [], idx = [];
  const v = new THREE.Vector3(), n = new THREE.Vector3();
  for (let i = 0; i <= tubSegs; i++) {
    const u = i / tubSegs, P = curve.getPointAt(u), N = frames.normals[i], B = frames.binormals[i], r = radiusFn(u);
    for (let j = 0; j <= radSegs; j++) {
      const a = (j / radSegs) * Math.PI * 2, s = Math.sin(a), c = -Math.cos(a);
      n.set(c * N.x + s * B.x, c * N.y + s * B.y, c * N.z + s * B.z).normalize();
      v.set(P.x + r * n.x, P.y + r * n.y, P.z + r * n.z);
      pos.push(v.x, v.y, v.z); norm.push(n.x, n.y, n.z); uvs.push(u, j / radSegs);
    }
  }
  const st = radSegs + 1;
  for (let i = 0; i < tubSegs; i++) {
    for (let j = 0; j < radSegs; j++) {
      const a = i * st + j, b = (i + 1) * st + j, c = (i + 1) * st + j + 1, d = i * st + j + 1;
      idx.push(a, b, d, b, c, d);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setIndex(idx);
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  g.userData.isSharedForgedCache = true;
  return g;
}

function mergeStaticGeos(THREE, geos) {
  const pos = [], norm = [], idx = [];
  let vOff = 0;
  for (const g of geos) {
    const p = g.attributes?.position, n = g.attributes?.normal;
    if (!p || !n) continue;
    for (let i = 0; i < p.array.length; i++) { pos.push(p.array[i]); norm.push(n.array[i]); }
    if (g.index) {
      for (let i = 0; i < g.index.count; i++) idx.push(g.index.getX(i) + vOff);
    } else {
      for (let i = 0; i < p.count; i++) idx.push(vOff + i);
    }
    vOff += p.count;
  }
  const out = new THREE.BufferGeometry();
  out.setIndex(idx);
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3));
  return out;
}

function getForgedPool(THREE) {
  let pool = _geoCache.get(THREE);
  if (pool) return pool;

  const makeBowGeo = (wScale, hCrown, baseR) => {
    const jawX = 0.039;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-jawX, 0.004, 0),
      new THREE.Vector3(-0.044 * wScale, 0.040, 0),
      new THREE.Vector3(-0.075 * wScale, hCrown * 0.60, 0),
      new THREE.Vector3(-0.049 * wScale, hCrown * 0.90, 0),
      new THREE.Vector3(0.000, hCrown, 0),
      new THREE.Vector3(0.049 * wScale, hCrown * 0.90, 0),
      new THREE.Vector3(0.075 * wScale, hCrown * 0.60, 0),
      new THREE.Vector3(0.044 * wScale, 0.040, 0),
      new THREE.Vector3(jawX, 0.004, 0)
    ], false, 'centripetal', 0.45);
    // Variable forged cross-section: thickened crown (+26%) at u=0.5, tapered neck at u=0.18/0.82, flared eye blend at ends
    return buildVariableTubeGeo(THREE, curve, 36, 16, (u) => {
      const crownSwelling = 0.26 * Math.exp(-Math.pow((u - 0.5) / 0.18, 2));
      const neckTaper = -0.10 * (Math.exp(-Math.pow((u - 0.17) / 0.09, 2)) + Math.exp(-Math.pow((u - 0.83) / 0.09, 2)));
      return baseR * (1.0 + crownSwelling + neckTaper);
    });
  };

  const makeDeeGeo = () => {
    const jawX = 0.040;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-jawX, 0.004, 0), new THREE.Vector3(-jawX, 0.094, 0),
      new THREE.Vector3(-jawX * 0.72, 0.142, 0), new THREE.Vector3(0.000, 0.155, 0),
      new THREE.Vector3(jawX * 0.72, 0.142, 0), new THREE.Vector3(jawX, 0.094, 0),
      new THREE.Vector3(jawX, 0.004, 0)
    ], false, 'centripetal', 0.35);
    return buildVariableTubeGeo(THREE, curve, 30, 16, (u) => 0.018 * (1.0 + 0.22 * Math.exp(-Math.pow((u - 0.5) / 0.20, 2))));
  };

  const eyeBossGeo = new THREE.CylinderGeometry(0.033, 0.035, 0.030, 20); eyeBossGeo.rotateZ(Math.PI * 0.5);
  const eyeCollarGeo = new THREE.TorusGeometry(0.023, 0.0045, 8, 18); eyeCollarGeo.rotateY(Math.PI * 0.5);
  const pinShankGeo = new THREE.CylinderGeometry(0.0198, 0.0198, 0.162, 18); pinShankGeo.rotateZ(Math.PI * 0.5);
  const hexHeadGeo = new THREE.CylinderGeometry(0.034, 0.034, 0.022, 6); hexHeadGeo.rotateZ(Math.PI * 0.5);
  const washerGeo = new THREE.CylinderGeometry(0.029, 0.029, 0.004, 18); washerGeo.rotateZ(Math.PI * 0.5);
  const hexNutGeo = new THREE.CylinderGeometry(0.031, 0.031, 0.019, 6); hexNutGeo.rotateZ(Math.PI * 0.5);
  const cotterLoopGeo = new THREE.TorusGeometry(0.0065, 0.0022, 6, 12);
  const cotterLegGeo = new THREE.CylinderGeometry(0.0022, 0.0020, 0.044, 8);
  const wllBadgeGeo = new THREE.BoxGeometry(0.036, 0.014, 0.010);

  // Padeye geometry: base plate, beveled fillet weld bead ring, bored main lug, twin cheek boss rings (holeDia = 41.2mm for 39.6mm pin -> 1.6mm clearance <= 2mm!)
  const padBaseGeo = new THREE.BoxGeometry(0.250, 0.020, 0.164);
  const weldSideXGeo = new THREE.CylinderGeometry(0.011, 0.011, 0.184, 6); weldSideXGeo.rotateZ(Math.PI * 0.5);
  const weldSideZGeo = new THREE.CylinderGeometry(0.011, 0.011, 0.044, 6); weldSideZGeo.rotateX(Math.PI * 0.5);

  const lugShape = new THREE.Shape();
  lugShape.moveTo(-0.086, 0.018); lugShape.lineTo(-0.068, 0.102);
  lugShape.absarc(0, 0.120, 0.068, Math.PI, 0, true);
  lugShape.lineTo(0.086, 0.018); lugShape.closePath();
  const lugHole = new THREE.Path(); lugHole.absarc(0, 0.120, 0.0206, 0, Math.PI * 2, false);
  lugShape.holes.push(lugHole);
  const padLugGeo = new THREE.ExtrudeGeometry(lugShape, { depth: 0.026, bevelEnabled: true, bevelThickness: 0.0025, bevelSize: 0.0025, bevelSegments: 1, curveSegments: 24 });
  padLugGeo.translate(0, 0, -0.013);

  const bossShape = new THREE.Shape(); bossShape.absarc(0, 0, 0.044, 0, Math.PI * 2, false);
  const bossHole = new THREE.Path(); bossHole.absarc(0, 0, 0.0206, 0, Math.PI * 2, true);
  bossShape.holes.push(bossHole);
  const cheekBossGeo = new THREE.ExtrudeGeometry(bossShape, { depth: 0.011, bevelEnabled: true, bevelThickness: 0.0018, bevelSize: 0.0018, bevelSegments: 1, curveSegments: 22 });
  cheekBossGeo.translate(0, 0, -0.0055);

  const cotterMergedGeo = mergeStaticGeos(THREE, [
    cotterLoopGeo.clone().translate(0, 0.025, 0),
    cotterLegGeo.clone().rotateX(0.08).translate(0, 0.002, 0.0022),
    cotterLegGeo.clone().rotateX(-0.11).translate(0, 0.000, -0.0022)
  ]);
  const eyeBossLGeo = mergeStaticGeos(THREE, [eyeBossGeo, eyeCollarGeo.clone().translate(-0.015, 0, 0)]);
  const eyeBossRGeo = mergeStaticGeos(THREE, [eyeBossGeo, eyeCollarGeo.clone().translate(0.015, 0, 0)]);
  const weldMergedGeo = mergeStaticGeos(THREE, [
    weldSideXGeo.clone().translate(0, 0.020, -0.0165), weldSideXGeo.clone().translate(0, 0.020, 0.0165),
    weldSideZGeo.clone().translate(-0.089, 0.020, 0), weldSideZGeo.clone().translate(0.089, 0.020, 0)
  ]);

  pool = {
    bowStdGeo: makeBowGeo(1.0, 0.160, 0.0185),
    bowWideGeo: makeBowGeo(1.32, 0.194, 0.0200),
    deeGeo: makeDeeGeo(),
    eyeBossLGeo, eyeBossRGeo, cotterMergedGeo, weldMergedGeo,
    pinShankGeo, hexHeadGeo, washerGeo, hexNutGeo, wllBadgeGeo,
    padBaseGeo, padLugGeo, cheekBossGeo
  };
  _geoCache.set(THREE, pool);
  return pool;
}

/** Builds a variable-section forged Alloy Bow/Omega or Dee Shackle with 4-part Safety Bolt Pin & WLL mark. */
export function buildForgedShackleGroup(type, group, { THREE, MATS }) {
  const isBow = type === 'bow_shackle' || type === 'wide_shackle' || type === 'crosby_shackle_glb';
  const isDee = type === 'd_shackle';
  if (!isBow && !isDee) return false;

  const pool = getForgedPool(THREE);
  const wide = type === 'wide_shackle';
  const alloyMat = MATS.forgedAlloy || MATS.galvSteel;
  const pinMat = MATS.redMaster || alloyMat;
  const platedPinMat = MATS.galvSteel || alloyMat;
  const cotterMat = MATS.yellowHazard || alloyMat;
  const badgeMat = MATS.darkSteel || alloyMat;

  group.name = wide ? 'Wide_Body_Bow_Shackle' : (isDee ? 'D_Shackle' : 'Bow_Shackle');
  const jawX = isDee ? 0.040 : 0.039;
  const hCrown = wide ? 0.194 : (isDee ? 0.155 : 0.160);

  for (const ex of [-jawX, jawX]) {
    const boss = new THREE.Mesh(ex > 0 ? pool.eyeBossRGeo : pool.eyeBossLGeo, alloyMat);
    boss.name = ex > 0 ? 'Shackle_Eye_Boss_R' : 'Shackle_Eye_Boss_L';
    boss.position.set(ex, 0, 0);
    group.add(boss);
  }

  const bodyGeo = wide ? pool.bowWideGeo : (isDee ? pool.deeGeo : pool.bowStdGeo);
  const bodyMesh = new THREE.Mesh(bodyGeo, alloyMat);
  bodyMesh.name = isDee ? 'Dee_Shackle_Body' : 'Shackle_Bow';
  bodyMesh.castShadow = true;

  // 4-part safety bolt pin: 1) Hex Bolt Head, 2) Plated Shaft, 3) Hex Nut (+ Washer), 4) Split Cotter Pin
  const pinShank = new THREE.Mesh(pool.pinShankGeo, platedPinMat);
  pinShank.name = 'Safety_Bolt_Pin';
  pinShank.castShadow = true;
  const hexHead = new THREE.Mesh(pool.hexHeadGeo, pinMat);
  hexHead.name = 'Safety_Hex_Bolt_Head'; hexHead.position.set(0.065, 0, 0);
  const washer = new THREE.Mesh(pool.washerGeo, badgeMat);
  washer.position.set(-0.057, 0, 0);
  const hexNut = new THREE.Mesh(pool.hexNutGeo, pinMat);
  hexNut.name = 'Safety_Hex_Nut'; hexNut.position.set(-0.066, 0, 0);

  const cotterPin = new THREE.Mesh(pool.cotterMergedGeo, cotterMat);
  cotterPin.name = 'Safety_Cotter_Pin';
  cotterPin.position.set(-0.078, 0, 0);

  const wllMark = new THREE.Mesh(pool.wllBadgeGeo, badgeMat);
  wllMark.name = 'Shackle_WLL_Forged_Mark';
  wllMark.position.set(0, hCrown * 0.96, 0.018);

  group.add(bodyMesh, pinShank, hexHead, washer, hexNut, cotterPin, wllMark);
  group.userData.pinDiaMm = 39.6;
  group.userData.jawClearanceMm = +(jawX * 2000 - 30).toFixed(1);
  group.userData.crownOffsetM = hCrown;
  return true;
}

/** Builds a forged steel Padeye with twin cheek bosses, 41.2mm bore (1.6mm pin clearance <= 2mm) & fillet weld bead. */
export function buildForgedPadeyeGroup(lpIndex, { THREE, MATS }) {
  const pool = getForgedPool(THREE);
  const group = new THREE.Group();
  const alloyMat = MATS.forgedAlloy || MATS.galvSteel;
  const weldMat = MATS.darkSteel || alloyMat;

  const basePlate = new THREE.Mesh(pool.padBaseGeo, MATS.lpHighlight || alloyMat);
  basePlate.position.y = 0.010; basePlate.name = 'lpBase';

  const weldGroup = new THREE.Mesh(pool.weldMergedGeo, weldMat);
  weldGroup.name = 'Padeye_Fillet_Weld_Bead';

  const cheekPlate = new THREE.Mesh(pool.padLugGeo, MATS.yellowHazard || alloyMat);
  cheekPlate.name = 'Padeye_Main_Lug_Plate';

  const bossL = new THREE.Mesh(pool.cheekBossGeo, alloyMat);
  bossL.name = 'Padeye_Cheek_Boss_Front'; bossL.position.set(0, 0.120, 0.0185);
  const bossR = new THREE.Mesh(pool.cheekBossGeo, alloyMat);
  bossR.name = 'Padeye_Cheek_Boss_Rear'; bossR.position.set(0, 0.120, -0.0185);

  const hitSphere = new THREE.Mesh(new THREE.SphereGeometry(0.36, 12, 12), new THREE.MeshBasicMaterial({ visible: false }));
  hitSphere.position.y = 0.120;
  hitSphere.userData = { dragType: 'lp', lpIndex };

  group.add(basePlate, weldGroup, cheekPlate, bossL, bossR, hitSphere);
  group.userData.holeDiaMm = 41.2; // 41.2 - 39.6 = 1.6 mm pin-in-padeye clearance (<= 2.0 mm!)
  group.userData.pinCenterLocalY = 0.120;
  basePlate.castShadow = true;
  cheekPlate.castShadow = true;
  return group;
}
