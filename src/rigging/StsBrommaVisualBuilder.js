// @purpose: Dựng cụm Headblock 4 cụm puly đôi chuẩn Bromma/ZPMC (tách 8 cáp tời thành 4 cặp song song thẳng đứng) và nâng cấp màu sắc/chi tiết cơ khí Ngáng STS (thân vàng nhám #D99B16, ống lồng xám than chì #2B3038, vạch cảnh báo đen-vàng, 4 cụm Twistlock & 4 cánh Flipper thủy lực cam/vàng)

/**
 * 4 widely separated corner twin-sheave clusters (8 parallel vertical hoist ropes — zero center clumping).
 */
export const BROMMA_SHEAVE_LOCALS = Object.freeze([
  Object.freeze([1.08, 0.46, 0.78]),
  Object.freeze([1.22, 0.46, 0.78]),
  Object.freeze([-1.08, 0.46, 0.78]),
  Object.freeze([-1.22, 0.46, 0.78]),
  Object.freeze([-1.08, 0.46, -0.78]),
  Object.freeze([-1.22, 0.46, -0.78]),
  Object.freeze([1.08, 0.46, -0.78]),
  Object.freeze([1.22, 0.46, -0.78])
]);

function buildHazardStripeTexture(THREE) {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.fillStyle = '#D99B16';
  ctx.fillRect(0, 0, 256, 64);
  ctx.fillStyle = '#1B1F24';
  for (let x = -64; x < 320; x += 36) {
    ctx.beginPath();
    ctx.moveTo(x, 64);
    ctx.lineTo(x + 18, 64);
    ctx.lineTo(x + 50, 0);
    ctx.lineTo(x + 32, 0);
    ctx.closePath();
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 1);
  if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Builds a port-standard Bromma/ZPMC Headblock with 4 distinct corner twin-sheave housings and 8 vertical hoist ropes.
 */
export function buildBrommaHeadblockVisual(THREE) {
  const root = new THREE.Group();
  root.name = 'STS_HeadblockVisual';

  const graphiteMat = new THREE.MeshStandardMaterial({ color: 0x2b3038, metalness: 0.68, roughness: 0.40 });
  const yellowTrimMat = new THREE.MeshStandardMaterial({ color: 0xd99b16, metalness: 0.28, roughness: 0.48 });
  const sheaveMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.78, roughness: 0.34 });
  const ropeMat = new THREE.MeshStandardMaterial({ color: 0x1f2937, metalness: 0.55, roughness: 0.45 });

  const block = new THREE.Group();
  block.name = 'Bromma_Headblock_Frame';
  const mainDeck = new THREE.Mesh(new THREE.BoxGeometry(2.64, 0.26, 1.84), graphiteMat);
  mainDeck.castShadow = true;
  block.add(mainDeck);

  const topTrim = new THREE.Mesh(new THREE.BoxGeometry(2.68, 0.06, 1.88), yellowTrimMat);
  topTrim.position.y = 0.14;
  block.add(topTrim);

  // 4 corner twin-sheave pulley clusters (2 grooved steel sheaves per corner = 8 vertical falls)
  const sheaveGeo = new THREE.CylinderGeometry(0.16, 0.16, 0.055, 16);
  sheaveGeo.rotateZ(Math.PI * 0.5);
  const housingGeo = new THREE.BoxGeometry(0.32, 0.30, 0.34);
  [[1.15, 0.78], [-1.15, 0.78], [-1.15, -0.78], [1.15, -0.78]].forEach(([cx, cz], idx) => {
    const cluster = new THREE.Group();
    cluster.name = `Headblock_SheaveCluster_${idx}`;
    cluster.position.set(cx, -0.06, cz);
    const housing = new THREE.Mesh(housingGeo, graphiteMat);
    housing.castShadow = true;
    cluster.add(housing);
    [-0.07, 0.07].forEach((dx) => {
      const wheel = new THREE.Mesh(sheaveGeo, sheaveMat);
      wheel.position.set(dx, -0.04, 0);
      cluster.add(wheel);
    });
    block.add(cluster);
  });
  root.add(block);

  const ropes = [];
  const ropeGeo = new THREE.CylinderGeometry(0.017, 0.017, 1, 8);
  for (let i = 0; i < 8; i++) {
    const mesh = new THREE.Mesh(ropeGeo, ropeMat);
    mesh.castShadow = true;
    root.add(mesh);
    ropes.push(mesh);
  }
  return { root, block, ropes, ropeGeo };
}

/**
 * Upgrades STS Spreader chassis colors & mechanical accents to Bromma/ZPMC port standard:
 * - Matte industrial yellow (#D99B16) main chassis + graphite (#2B3038) telescopic beams
 * - Black-yellow hazard warning stripes on both End-Beams
 * - Dark steel twistlock housings (#1E242B) & clean amber-orange hydraulic flipper arms (#F59E0B)
 */
export function applyBrommaStsChassisFinish(THREE, rootGroup, { outerL = 12.192, outerW = 2.438, halfX = 5.99, halfZ = 1.13 } = {}) {
  if (!THREE || !rootGroup) return null;
  const brommaYellow = new THREE.MeshStandardMaterial({ color: 0xd99b16, roughness: 0.48, metalness: 0.28 });
  const graphiteSteel = new THREE.MeshStandardMaterial({ color: 0x2b3038, roughness: 0.42, metalness: 0.68 });
  const darkTwistlock = new THREE.MeshStandardMaterial({ color: 0x1e242b, roughness: 0.36, metalness: 0.82 });
  const flipperAmber = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.44, metalness: 0.30 });
  const hazardTex = buildHazardStripeTexture(THREE);
  const hazardMat = new THREE.MeshStandardMaterial({
    color: hazardTex ? 0xffffff : 0xd99b16,
    map: hazardTex || null,
    roughness: 0.50,
    metalness: 0.18
  });

  // Harmonize existing CAD/procedural meshes into Bromma/ZPMC palette (eliminates garish bright red flippers)
  rootGroup.traverse((o) => {
    if (!o.isMesh || !o.material) return;
    const label = `${o.name || ''} ${o.material.name || ''}`.toLowerCase();
    const col = o.material.color;
    const isBrightRed = Boolean(col && col.r > 0.55 && col.g < 0.28 && col.b < 0.28);
    if (label.includes('flip') || label.includes('guide') || isBrightRed) {
      o.material = flipperAmber;
    } else if (label.includes('twistlock') || label.includes('pin')) {
      o.material = darkTwistlock;
    } else if (label.includes('telescop') || label.includes('slide') || label.includes('inner') || label.includes('sheave')) {
      o.material = graphiteSteel;
    } else if (col && col.r > 0.55 && col.g > 0.40 && col.b < 0.35) {
      o.material = brommaYellow;
    }
  });

  // Add crisp Bromma telescopic beam accents, hazard end-beam bands & 4 hydraulic corner flippers
  const oldAccents = rootGroup.getObjectByName('Bromma_Industrial_Accents');
  if (oldAccents) rootGroup.remove(oldAccents);

  const accents = new THREE.Group();
  accents.name = 'Bromma_Industrial_Accents';
  accents.userData.gearKind = 'member';
  accents.userData.memberId = 'spreader_main';
  accents.userData.memberBody = true;

  const halfOuterX = outerL * 0.5;
  const sleeveLen = Math.max(1.2, outerL * 0.26);
  [-1, 1].forEach((sx) => {
    const sleeve = new THREE.Mesh(new THREE.BoxGeometry(sleeveLen, 0.32, 0.68), graphiteSteel);
    sleeve.position.set(sx * (halfOuterX * 0.56), 0.04, 0);
    accents.add(sleeve);

    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.22, Math.max(1.8, outerW * 0.92)), hazardMat);
    stripe.position.set(sx * (halfOuterX + 0.015), -0.02, 0);
    accents.add(stripe);
  });

  // 4 compact amber hydraulic corner flippers angled outward-downward at realistic port gather angle
  [[1, 1], [-1, 1], [-1, -1], [1, -1]].forEach(([sx, sz], i) => {
    const armGroup = new THREE.Group();
    armGroup.name = `Bromma_Flipper_${i}`;
    armGroup.position.set(sx * (halfX + 0.08), -0.16, sz * (halfZ + 0.09));
    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.24, 0.055), flipperAmber);
    plate.rotation.x = sz * 0.42;
    plate.position.set(0, -0.08, sz * 0.06);
    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.22, 8), darkTwistlock);
    cyl.position.set(-sx * 0.06, 0.06, -sz * 0.02);
    armGroup.add(plate, cyl);
    accents.add(armGroup);
  });

  accents.traverse((m) => {
    if (!m.isMesh) return;
    m.castShadow = true;
    m.receiveShadow = true;
    m.userData.gearKind = 'member';
    m.userData.memberId = 'spreader_main';
    m.userData.memberBody = true;
  });
  rootGroup.add(accents);
  return accents;
}
