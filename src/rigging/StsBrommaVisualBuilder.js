// @purpose: Dựng cụm Headblock RAM/Bromma gắn trực tiếp lên đỉnh Spreader (4 cụm puly đôi cỡ lớn + lan can an toàn + 4 chốt khóa + 8 cáp tời thẳng đứng lên Trolley) và nâng cấp bao hình/màu sắc công nghiệp cho Ngáng STS

/**
 * Vertical mount offset of the Headblock center above the STS Spreader origin (sits flush on spreader top y ≈ +0.34 m).
 */
export const HEADBLOCK_MOUNT_Y = 0.44;

/**
 * 4 widely separated corner twin-sheave rope exit points in Headblock-local coordinates (8 parallel vertical hoist falls).
 */
export const BROMMA_SHEAVE_LOCALS = Object.freeze([
  Object.freeze([1.08, 0.34, 0.78]),
  Object.freeze([1.22, 0.34, 0.78]),
  Object.freeze([-1.08, 0.34, 0.78]),
  Object.freeze([-1.22, 0.34, 0.78]),
  Object.freeze([-1.08, 0.34, -0.78]),
  Object.freeze([-1.22, 0.34, -0.78]),
  Object.freeze([1.08, 0.34, -0.78]),
  Object.freeze([1.22, 0.34, -0.78])
]);

function buildDiagonalStripeTexture(THREE, bgHex, stripeHex, repeatX = 2) {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 256, 64);
  ctx.fillStyle = stripeHex;
  for (let x = -64; x < 320; x += 36) {
    ctx.beginPath();
    ctx.moveTo(x, 64); ctx.lineTo(x + 18, 64); ctx.lineTo(x + 50, 0); ctx.lineTo(x + 32, 0);
    ctx.closePath();
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, 1);
  if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Builds a port-standard RAM/Bromma Headblock mounted DIRECTLY on top of the Spreader center frame:
 * heavy steel saddle, 4 large corner twin-sheave pulley clusters, safety handrails, 4 lock pins & 8 vertical ropes.
 */
export function buildBrommaHeadblockVisual(THREE) {
  const root = new THREE.Group();
  root.name = 'STS_HeadblockVisual';

  const graphiteMat = new THREE.MeshStandardMaterial({ color: 0x2d333b, metalness: 0.68, roughness: 0.40 });
  const yellowMat = new THREE.MeshStandardMaterial({ color: 0xe5a910, metalness: 0.26, roughness: 0.46 });
  const sheaveMat = new THREE.MeshStandardMaterial({ color: 0x4b5563, metalness: 0.80, roughness: 0.32 });
  const pinMat = new THREE.MeshStandardMaterial({ color: 0x1e242b, metalness: 0.84, roughness: 0.34 });
  const ropeMat = new THREE.MeshStandardMaterial({ color: 0x1f2937, metalness: 0.55, roughness: 0.45 });

  const block = new THREE.Group();
  block.name = 'Bromma_Headblock_Frame';

  // Main Headblock box frame sitting flush on top of spreader center frame (bottom at local y = -0.10 -> spreader y = +0.34)
  const mainDeck = new THREE.Mesh(new THREE.BoxGeometry(2.68, 0.22, 1.88), graphiteMat);
  mainDeck.position.y = 0.01;
  mainDeck.castShadow = true;
  block.add(mainDeck);

  const topTrim = new THREE.Mesh(new THREE.BoxGeometry(2.72, 0.06, 1.92), yellowMat);
  topTrim.position.y = 0.14;
  block.add(topTrim);

  // 4 mechanical lock-pin pedestals directly bolting Headblock down onto the Spreader center frame
  const lockFootGeo = new THREE.BoxGeometry(0.24, 0.12, 0.24);
  [[0.96, 0.68], [-0.96, 0.68], [-0.96, -0.68], [0.96, -0.68]].forEach(([lx, lz], i) => {
    const foot = new THREE.Mesh(lockFootGeo, pinMat);
    foot.name = `Headblock_LockPin_${i}`;
    foot.position.set(lx, -0.10, lz);
    block.add(foot);
  });

  // 4 large corner twin-sheave pulley clusters (2 large R=0.22m grooved steel sheaves per corner = 8 vertical falls)
  const sheaveGeo = new THREE.CylinderGeometry(0.22, 0.22, 0.055, 18);
  sheaveGeo.rotateZ(Math.PI * 0.5);
  const housingGeo = new THREE.BoxGeometry(0.38, 0.42, 0.46);
  [[1.15, 0.78], [-1.15, 0.78], [-1.15, -0.78], [1.15, -0.78]].forEach(([cx, cz], idx) => {
    const cluster = new THREE.Group();
    cluster.name = `Headblock_SheaveCluster_${idx}`;
    cluster.position.set(cx, 0.22, cz);
    const housing = new THREE.Mesh(housingGeo, graphiteMat);
    housing.castShadow = true;
    cluster.add(housing);
    const cheek = new THREE.Mesh(new THREE.BoxGeometry(0.40, 0.06, 0.48), yellowMat);
    cheek.position.y = 0.18;
    cluster.add(cheek);
    [-0.07, 0.07].forEach((dx) => {
      const wheel = new THREE.Mesh(sheaveGeo, sheaveMat);
      wheel.position.set(dx, 0.04, 0);
      cluster.add(wheel);
    });
    block.add(cluster);
  });

  // Industrial yellow safety handrail around the Headblock top walkway (RAM/Bromma signature detail)
  const railGroup = new THREE.Group();
  railGroup.name = 'Headblock_Safety_Handrail';
  const postGeo = new THREE.CylinderGeometry(0.018, 0.018, 0.56, 6);
  [[-0.86, 0.88], [0, 0.88], [0.86, 0.88], [-0.86, -0.88], [0, -0.88], [0.86, -0.88]].forEach(([px, pz]) => {
    const post = new THREE.Mesh(postGeo, yellowMat);
    post.position.set(px, 0.44, pz);
    railGroup.add(post);
  });
  [-0.88, 0.88].forEach((rz) => {
    [0.70, 0.44].forEach((ry) => {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.032, 0.032), yellowMat);
      bar.position.set(0, ry, rz);
      railGroup.add(bar);
    });
  });
  block.add(railGroup);
  root.add(block);

  const ropes = [];
  const ropeGeo = new THREE.CylinderGeometry(0.017, 0.017, 1, 8);
  for (let i = 0; i < 8; i++) {
    const mesh = new THREE.Mesh(ropeGeo, ropeMat);
    mesh.castShadow = true;
    root.add(mesh);
    ropes.push(mesh);
  }
  return { root, block, ropes, ropeGeo, mountOffsetY: HEADBLOCK_MOUNT_Y };
}

/**
 * Upgrades STS Spreader chassis to RAM Spreaders / Bromma port standard with EXACT ISO outerW <= 2.438 m:
 * - Matte yellow (#E5A910) main chassis + graphite steel (#2D333B) telescopic mechanisms
 * - Flush black-yellow diagonal hazard stripes on End-Beam faces (zero overhang past container corners)
 * - 4 flush corner Twistlock boxes (bottom y = -0.340 m) & 4 compact hinged red-white safety Flippers
 */
export function applyBrommaStsChassisFinish(THREE, rootGroup, { outerL = 12.192, outerW = 2.438, halfX = 5.99, halfZ = 1.13 } = {}) {
  if (!THREE || !rootGroup) return null;
  const clampedOuterW = Math.min(2.438, Math.max(2.2, outerW || 2.438));
  const halfOuterX = (outerL || 12.192) * 0.5;
  const halfOuterZ = clampedOuterW * 0.5;
  const safeHalfZ = Math.min(halfZ, halfOuterZ - 0.09);

  const ramYellow = new THREE.MeshStandardMaterial({ color: 0xe5a910, roughness: 0.46, metalness: 0.26 });
  const graphiteSteel = new THREE.MeshStandardMaterial({ color: 0x2d333b, roughness: 0.40, metalness: 0.68 });
  const darkTwistlock = new THREE.MeshStandardMaterial({ color: 0x1e242b, roughness: 0.34, metalness: 0.82 });
  const hazardTex = buildDiagonalStripeTexture(THREE, '#E5A910', '#181B20', 2);
  const hazardMat = new THREE.MeshStandardMaterial({ color: hazardTex ? 0xffffff : 0xe5a910, map: hazardTex || null, roughness: 0.48, metalness: 0.18 });
  const flipperTex = buildDiagonalStripeTexture(THREE, '#DC2626', '#F8FAFC', 1);
  const flipperRedMat = new THREE.MeshStandardMaterial({ color: flipperTex ? 0xffffff : 0xdc2626, map: flipperTex || null, roughness: 0.42, metalness: 0.24 });

  rootGroup.traverse((o) => {
    if (!o.isMesh || !o.material) return;
    const label = `${o.name || ''} ${o.material.name || ''}`.toLowerCase();
    const col = o.material.color;
    const isBrightRed = Boolean(col && col.r > 0.55 && col.g < 0.28 && col.b < 0.28);
    if (label.includes('flip') || label.includes('guide') || isBrightRed) {
      o.material = flipperRedMat;
    } else if (label.includes('twistlock') || label.includes('pin')) {
      o.material = darkTwistlock;
    } else if (label.includes('telescop') || label.includes('slide') || label.includes('inner') || label.includes('sheave')) {
      o.material = graphiteSteel;
    } else if (col && col.r > 0.55 && col.g > 0.40 && col.b < 0.35) {
      o.material = ramYellow;
    }
  });

  const oldAccents = rootGroup.getObjectByName('Bromma_Industrial_Accents');
  if (oldAccents) rootGroup.remove(oldAccents);

  const accents = new THREE.Group();
  accents.name = 'Bromma_Industrial_Accents';

  const sleeveLen = Math.max(1.2, outerL * 0.26);
  [-1, 1].forEach((sx) => {
    const sleeve = new THREE.Mesh(new THREE.BoxGeometry(sleeveLen, 0.30, 0.66), graphiteSteel);
    sleeve.position.set(sx * (halfOuterX * 0.55), 0.04, 0);
    accents.add(sleeve);

    // Flush diagonal black-yellow hazard stripe strictly INSIDE ISO outerL & outerW (<= 2.438 m)
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.22, Math.min(clampedOuterW - 0.08, 2.34)), hazardMat);
    stripe.position.set(sx * (halfOuterX - 0.015), -0.06, 0);
    accents.add(stripe);
  });

  // 4 flush corner Twistlock boxes (bottom y = -0.340 m) + compact hinged red-white Flippers (envelope <= 2.448 m)
  [[1, 1], [-1, 1], [-1, -1], [1, -1]].forEach(([sx, sz], i) => {
    const tlBox = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.08, 0.18), darkTwistlock);
    tlBox.name = `RAM_TwistlockBox_${i}`;
    tlBox.position.set(sx * halfX, -0.30, sz * safeHalfZ);
    accents.add(tlBox);

    const armGroup = new THREE.Group();
    armGroup.name = `Bromma_Flipper_${i}`;
    armGroup.userData.isFlipperGuide = true;
    armGroup.position.set(sx * (halfOuterX - 0.13), -0.20, sz * (halfOuterZ - 0.025));
    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.20, 0.026), flipperRedMat);
    plate.rotation.x = sz * 0.14;
    plate.position.set(0, -0.04, 0);
    const hinge = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.16, 8), graphiteSteel);
    hinge.rotation.z = Math.PI * 0.5;
    hinge.position.set(0, 0.06, -sz * 0.015);
    armGroup.add(plate, hinge);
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
