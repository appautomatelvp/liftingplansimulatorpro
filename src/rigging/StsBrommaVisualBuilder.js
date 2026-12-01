// @purpose: Dựng cụm Headblock RAM/Bromma/Stinis gắn trực tiếp lên đỉnh Spreader (4 cụm puly đôi cỡ lớn + lan can vàng + 4 chốt khóa + 8 cáp tời thẳng đứng lên Trolley) và phối hợp StsStinisDetailsBuilder nâng cấp bao hình/màu sắc Stinis Long-Twin chuẩn ISO 2.438 m
import { buildStinisLongTwinAccents } from './StsStinisDetailsBuilder.js';

export { buildStinisLongTwinAccents };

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
 * Builds a port-standard Headblock mounted DIRECTLY on top of the Spreader center frame:
 * heavy steel saddle, 4 large corner twin-sheave pulley clusters, safety handrails, 4 lock pins & 8 vertical ropes.
 */
export function buildBrommaHeadblockVisual(THREE) {
  const root = new THREE.Group();
  root.name = 'STS_HeadblockVisual';

  const graphiteMat = new THREE.MeshStandardMaterial({ color: 0x2d333b, metalness: 0.68, roughness: 0.40 });
  const yellowMat = new THREE.MeshStandardMaterial({ color: 0xe5a910, metalness: 0.26, roughness: 0.44 });
  const sheaveMat = new THREE.MeshStandardMaterial({ color: 0x4b5563, metalness: 0.80, roughness: 0.32 });
  const pinMat = new THREE.MeshStandardMaterial({ color: 0x1e242b, metalness: 0.84, roughness: 0.34 });
  const ropeMat = new THREE.MeshStandardMaterial({ color: 0x1f2937, metalness: 0.55, roughness: 0.45 });

  const block = new THREE.Group();
  block.name = 'Bromma_Headblock_Frame';

  const mainDeck = new THREE.Mesh(new THREE.BoxGeometry(2.68, 0.22, 1.88), graphiteMat);
  mainDeck.position.y = 0.01;
  mainDeck.castShadow = true;
  block.add(mainDeck);

  const topTrim = new THREE.Mesh(new THREE.BoxGeometry(2.72, 0.06, 1.92), yellowMat);
  topTrim.position.y = 0.14;
  block.add(topTrim);

  const lockFootGeo = new THREE.BoxGeometry(0.24, 0.12, 0.24);
  [[0.96, 0.68], [-0.96, 0.68], [-0.96, -0.68], [0.96, -0.68]].forEach(([lx, lz], i) => {
    const foot = new THREE.Mesh(lockFootGeo, pinMat);
    foot.name = `Headblock_LockPin_${i}`;
    foot.position.set(lx, -0.10, lz);
    block.add(foot);
  });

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
 * Applies Stinis Long-Twin / Bromma industrial palette & mounts beefy Main Frame, Center Twin-Lift Boxes,
 * 4 deep-red (#B91C1C) V-funnel Flippers, Hydraulic Cabinet, Access Ladder & ISO 2.438m End-Beam stripes.
 */
export function applyBrommaStsChassisFinish(THREE, rootGroup, { outerL = 12.192, outerW = 2.438, halfX = 5.99, halfZ = 1.13 } = {}) {
  if (!THREE || !rootGroup) return null;
  const stinisYellow = new THREE.MeshStandardMaterial({ color: 0xe5a910, roughness: 0.44, metalness: 0.26 });
  const graphiteSteel = new THREE.MeshStandardMaterial({ color: 0x2d333b, roughness: 0.40, metalness: 0.68 });
  const darkTwistlock = new THREE.MeshStandardMaterial({ color: 0x1e242b, roughness: 0.34, metalness: 0.82 });
  const stinisRed = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.42, metalness: 0.24 });
  const cabinetGrey = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.48, metalness: 0.32 });
  const hazardTex = buildDiagonalStripeTexture(THREE, '#E5A910', '#181B20', 2);
  const hazardMat = new THREE.MeshStandardMaterial({ color: hazardTex ? 0xffffff : 0xe5a910, map: hazardTex || null, roughness: 0.48, metalness: 0.18 });

  rootGroup.traverse((o) => {
    if (!o.isMesh || !o.material) return;
    const label = `${o.name || ''} ${o.material.name || ''}`.toLowerCase();
    const col = o.material.color;
    const isBrightRed = Boolean(col && col.r > 0.55 && col.g < 0.28 && col.b < 0.28);
    if (label.includes('flip') || label.includes('guide') || isBrightRed) {
      o.material = stinisRed;
    } else if (label.includes('twistlock') || label.includes('pin')) {
      o.material = darkTwistlock;
    } else if (label.includes('telescop') || label.includes('slide') || label.includes('inner') || label.includes('sheave')) {
      o.material = graphiteSteel;
    } else if (col && col.r > 0.55 && col.g > 0.40 && col.b < 0.35) {
      o.material = stinisYellow;
    }
  });

  const oldAccents = rootGroup.getObjectByName('Bromma_Industrial_Accents');
  if (oldAccents) rootGroup.remove(oldAccents);

  const accents = buildStinisLongTwinAccents(THREE, {
    outerL, outerW, halfX, halfZ,
    mats: { stinisYellow, graphiteSteel, darkTwistlock, stinisRed, cabinetGrey, hazardMat }
  });
  rootGroup.add(accents);
  return accents;
}
