// @purpose: Tạo hình học & vật liệu PBR siêu nhẹ cho hàng hóa ruột Container Khô/Lạnh (Thùng các-tông kraft băng keo + tem mũi tên, khoang lạnh Reefer chừa 0.80m đầu máy lạnh chống lòi 0mm, lòng tối AO) (SafeLift3D v7.5.2)
import * as THREE from 'three';

export function isReeferContainer(state = {}) {
  const ct = String(state?.cargoType || '').toLowerCase();
  const iso = String(state?.isoCode || '').toUpperCase();
  const fam = String(state?.isoFamily || state?.family || '').toLowerCase();
  return fam === 'reefer' || ct.includes('reefer') || /R[012]/.test(iso);
}

/** True insulated interior cavity bounds (strictly excludes 0.80m front refrigeration unit on Reefers). */
export function resolveTrueCavityBounds({ L = 12.192, W = 2.438, H = 2.591, doorSignX = 1, isReefer = false } = {}) {
  const noseInset = isReefer ? 0.80 : 0.18;
  const doorInset = 0.18;
  const sideInset = isReefer ? 0.19 : 0.18;
  const ceilInset = 0.24;
  const floorLocalY = -H * 0.5 + 0.16;
  const minX = doorSignX >= 0 ? (-L * 0.5 + noseInset) : (-L * 0.5 + doorInset);
  const maxX = doorSignX >= 0 ? (L * 0.5 - doorInset) : (L * 0.5 - noseInset);
  const innerL = Math.max(1.4, maxX - minX);
  const centerX = (minX + maxX) * 0.5;
  const innerW = Math.max(1.65, W - sideInset * 2);
  const innerH = Math.max(1.30, Math.min(H - 0.42, (H * 0.5 - ceilInset) - floorLocalY));
  return { minX, maxX, centerX, innerL, innerW, innerH, floorLocalY, ceilLocalY: floorLocalY + innerH, noseInset, isReefer };
}

function makeCanvas(w = 256, h = 256) {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c;
}

export function createCartonBoxMaterial() {
  const cvs = makeCanvas(256, 256);
  let tex = null;
  if (cvs) {
    const ctx = cvs.getContext('2d');
    ctx.fillStyle = '#c49664';
    ctx.fillRect(0, 0, 256, 256);
    // Subtle kraft corrugation streaks
    ctx.fillStyle = 'rgba(120, 74, 32, 0.09)';
    for (let y = 0; y < 256; y += 6) ctx.fillRect(0, y, 256, 2);
    // Center packing tape seam
    ctx.fillStyle = '#a67542';
    ctx.fillRect(0, 112, 256, 30);
    ctx.fillStyle = 'rgba(255, 240, 210, 0.25)';
    ctx.fillRect(0, 114, 256, 5);
    // Standard "THIS SIDE UP" arrows + neutral parcel barcode (0% third-party brands)
    ctx.strokeStyle = '#3b2412';
    ctx.fillStyle = '#3b2412';
    ctx.lineWidth = 4;
    for (const ax of [34, 60]) {
      ctx.beginPath(); ctx.moveTo(ax, 76); ctx.lineTo(ax, 42); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(ax - 8, 52); ctx.lineTo(ax, 38); ctx.lineTo(ax + 8, 52); ctx.closePath(); ctx.fill();
    }
    ctx.fillRect(24, 82, 46, 5);
    // Neutral shipping label patch
    ctx.fillStyle = '#f5f1e6';
    ctx.fillRect(156, 34, 78, 52);
    ctx.fillStyle = '#1f2937';
    for (let bx = 164; bx < 226; bx += 5) ctx.fillRect(bx, 56, (bx % 3 === 0 ? 3 : 2), 22);
    ctx.fillRect(164, 42, 44, 6);
    tex = new THREE.CanvasTexture(cvs);
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  return new THREE.MeshStandardMaterial({ map: tex, color: tex ? 0xffffff : 0xc49664, roughness: 0.88, metalness: 0.02 });
}

export function createWoodCrateMaterial() {
  const cvs = makeCanvas(256, 256);
  let tex = null;
  if (cvs) {
    const ctx = cvs.getContext('2d');
    ctx.fillStyle = '#b48753';
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = '#6f4c24';
    ctx.lineWidth = 10;
    ctx.strokeRect(8, 8, 240, 240);
    ctx.beginPath(); ctx.moveTo(12, 12); ctx.lineTo(244, 244); ctx.stroke();
    ctx.fillStyle = '#475569';
    ctx.fillRect(0, 68, 256, 8);
    ctx.fillRect(0, 180, 256, 8);
    tex = new THREE.CanvasTexture(cvs);
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  return new THREE.MeshStandardMaterial({ map: tex, color: tex ? 0xffffff : 0xb48753, roughness: 0.90, metalness: 0.04 });
}

export function createBulkGrainMaterial() {
  const cvs = makeCanvas(256, 256);
  let tex = null;
  if (cvs) {
    const ctx = cvs.getContext('2d');
    ctx.fillStyle = '#dfc896';
    ctx.fillRect(0, 0, 256, 256);
    let s = 48271;
    for (let i = 0; i < 2400; i++) {
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
      const x = (s & 255), y = ((s >>> 8) & 255);
      const tone = (s >>> 16) % 3;
      ctx.fillStyle = tone === 0 ? '#f2e3bc' : (tone === 1 ? '#c9ae74' : '#e6d2a2');
      ctx.fillRect(x, y, 3, 2);
    }
    tex = new THREE.CanvasTexture(cvs);
    tex.wrapS = THREE.RepeatWrapping; tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3, 3);
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  return new THREE.MeshStandardMaterial({ map: tex, color: tex ? 0xffffff : 0xdfc896, roughness: 0.93, metalness: 0.01 });
}

/** Builds dark interior cavity walls + AO-shaded stacked pallets/cartons strictly clamped inside True Cavity Bounds. */
export function buildInteriorCargoGroup({ mode = 'cartons', L = 12.192, W = 2.438, H = 2.591, doorSignX = 1, isReefer = false, mat }) {
  const g = new THREE.Group();
  g.name = 'SafeLiftContainerInteriorCargo';
  g.visible = false;
  const cb = resolveTrueCavityBounds({ L, W, H, doorSignX, isReefer });
  const { minX, maxX, centerX, innerL, innerW, innerH, floorLocalY, ceilLocalY } = cb;

  // Dark enclosed interior cavity shell (5 faces, open at doorSignX rear doors, envMapIntensity=0.16)
  const cavityWallMat = new THREE.MeshStandardMaterial({ color: isReefer ? 0x263240 : 0x222831, roughness: 0.92, metalness: 0.18, envMapIntensity: 0.16 });
  const cavityFloorMat = new THREE.MeshStandardMaterial({ color: isReefer ? 0x334155 : 0x3b2c1d, roughness: 0.95, metalness: isReefer ? 0.25 : 0.03, envMapIntensity: 0.18 });
  const addCavity = (w, h, d, x, y, z, m) => {
    const p = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    p.position.set(x, y, z); p.receiveShadow = true; p.castShadow = false; g.add(p);
  };
  const wallMidY = floorLocalY + innerH * 0.5;
  const backWallX = doorSignX >= 0 ? minX : maxX;
  addCavity(0.025, innerH, innerW, backWallX, wallMidY, 0, cavityWallMat);
  addCavity(innerL, innerH, 0.025, centerX, wallMidY, -innerW * 0.5, cavityWallMat);
  addCavity(innerL, innerH, 0.025, centerX, wallMidY, innerW * 0.5, cavityWallMat);
  addCavity(innerL, 0.025, innerW, centerX, ceilLocalY, 0, cavityWallMat);
  addCavity(innerL, 0.025, innerW, centerX, floorLocalY - 0.012, 0, cavityFloorMat);
  g.userData.cavityBounds = cb;

  // Bulk grain mode uses the seamless BulkOrganicFlowMesh spanning inside -> outside (no flat extruded wedge!)
  if (mode === 'bulk_grain') return g;

  // Stacked cartons/wood crates strictly clamped inside [minX + pad, maxX - pad] (0mm Reefer motor poke!)
  const palMat = new THREE.MeshStandardMaterial({ color: 0x4b351f, roughness: 0.94, metalness: 0.02, envMapIntensity: 0.16 });
  const boxL = 0.92, boxH = 0.52, boxW = Math.min(0.84, innerW * 0.44);
  const safeMinX = minX + boxL * 0.5 + 0.06;
  const safeMaxX = maxX - boxL * 0.5 - 0.10;
  const usableSpan = Math.max(0.2, safeMaxX - safeMinX);
  const rows = Math.max(2, Math.min(7, Math.floor(usableSpan / 1.18) + 1));
  const stackGeo = new THREE.BoxGeometry(boxL, boxH, boxW), palGeo = new THREE.BoxGeometry(boxL + 0.04, 0.11, boxW + 0.04);
  const latOff = Math.min(0.46, Math.max(0.36, innerW * 0.5 - boxW * 0.5 - 0.06));
  let minPlacedLocalX = Infinity;

  for (let r = 0; r < rows; r++) {
    const depthT = rows > 1 ? r / (rows - 1) : 1; // 0 = deepest nose, 1 = nearest open door
    const aoScale = 0.28 + 0.44 * depthT;
    const rowMat = mat.clone();
    rowMat.color.multiplyScalar(aoScale); rowMat.envMapIntensity = 0.16;
    const rawRx = doorSignX >= 0 ? (safeMinX + depthT * usableSpan) : (safeMaxX - depthT * usableSpan);
    const rx = Math.max(safeMinX, Math.min(safeMaxX, rawRx));
    const isNearDoor = r >= rows - 2;
    for (const sz of [-latOff, latOff]) {
      const pal = new THREE.Mesh(palGeo, palMat); pal.position.set(rx, floorLocalY + 0.055, sz); pal.receiveShadow = true; g.add(pal);
      const tiers = isNearDoor ? 2 : 3;
      for (let t = 0; t < tiers; t++) {
        const bx = Math.max(safeMinX, Math.min(safeMaxX, rx + (isNearDoor ? doorSignX * 0.04 * t : 0)));
        const by = Math.min(ceilLocalY - boxH * 0.5 - 0.04, floorLocalY + 0.11 + boxH * 0.5 + t * (boxH + 0.02));
        const box = new THREE.Mesh(stackGeo, rowMat);
        box.position.set(bx, by, sz);
        box.rotation.set(0, ((r + t) % 2 === 0 ? 0.025 : -0.025), isNearDoor ? -doorSignX * 0.10 * t : 0);
        box.castShadow = false; box.receiveShadow = true; g.add(box);
        if (bx - boxL * 0.5 < minPlacedLocalX) minPlacedLocalX = bx - boxL * 0.5;
      }
    }
  }
  g.userData.minInteriorCartonLocalX = Number.isFinite(minPlacedLocalX) ? +minPlacedLocalX.toFixed(4) : null;
  return g;
}

export function resolveDoorFrameWorld(cargoRootGroup, state) {
  let left = null, right = null;
  cargoRootGroup?.traverse((o) => {
    const nm = String(o.name || '');
    if (!left && /door_left_pivot/i.test(nm)) left = o;
    if (!right && /door_right_pivot/i.test(nm)) right = o;
  });
  const L = Number(state?.L) || 12.192, H = Number(state?.H) || 2.591;
  cargoRootGroup?.updateMatrixWorld(true);
  const rootPos = new THREE.Vector3(), rootQ = new THREE.Quaternion();
  if (cargoRootGroup) { cargoRootGroup.getWorldPosition(rootPos); cargoRootGroup.getWorldQuaternion(rootQ); }
  if (left && right) {
    const vA = new THREE.Vector3(), vB = new THREE.Vector3();
    left.getWorldPosition(vA); right.getWorldPosition(vB);
    const doorCenter = vA.add(vB).multiplyScalar(0.5);
    const outDir = doorCenter.clone().sub(rootPos); outDir.y = 0;
    if (outDir.lengthSq() < 1e-4) outDir.set(1, 0, 0).applyQuaternion(rootQ);
    outDir.normalize();
    const doorSignX = outDir.clone().applyQuaternion(rootQ.clone().invert()).x >= 0 ? 1 : -1;
    return { doorCenter, outDir, rightAxis: new THREE.Vector3(0, 1, 0).cross(outDir).normalize(), doorSignX, sillY: Math.max(0.16, rootPos.y - H * 0.5 + 0.18) };
  }
  const outDir = new THREE.Vector3(1, 0, 0).applyQuaternion(rootQ).normalize();
  return { doorCenter: rootPos.clone().addScaledVector(outDir, L * 0.49), outDir, rightAxis: new THREE.Vector3(0, 1, 0).cross(outDir).normalize(), doorSignX: 1, sillY: Math.max(0.16, rootPos.y - H * 0.5 + 0.18) };
}

export function disposeSpillTree(obj) {
  if (!obj) return;
  const seenGeo = new Set(), seenMat = new Set();
  obj.traverse((o) => {
    if (o.geometry && !seenGeo.has(o.geometry)) { seenGeo.add(o.geometry); o.geometry.dispose?.(); }
    const mats = Array.isArray(o.material) ? o.material : (o.material ? [o.material] : []);
    mats.forEach((m) => {
      if (!m || seenMat.has(m)) return;
      seenMat.add(m);
      m.map?.dispose?.();
      m.dispose?.();
    });
  });
}
