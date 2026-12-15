// @purpose: Hình học phá hủy theo luật "Cái Bát Vỡ" v7.6: giữ nguyên 100% vật liệu gỗ + chụp nóc trắng + đai cam gốc, chỉ khuyết đúng góc va chạm, để lộ lõi kết cấu công nghiệp lọt lòng (0 mô-tơ xanh giả)
import * as THREE from 'three';

export function createSoftDustTexture() {
  if (typeof document === 'undefined') return null;
  const cvs = document.createElement('canvas'); cvs.width = 64; cvs.height = 64;
  const ctx = cvs.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  g.addColorStop(0, 'rgba(205, 175, 132, 0.88)');
  g.addColorStop(0.5, 'rgba(195, 172, 142, 0.42)');
  g.addColorStop(1, 'rgba(185, 168, 148, 0.0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(cvs); tex.needsUpdate = true;
  return tex;
}

export function createJaggedPlankGeo(len, thick, width, skewA, skewB) {
  const sh = new THREE.Shape();
  const hl = len * 0.5, hw = width * 0.5;
  sh.moveTo(-hl, -hw); sh.lineTo(hl - skewA, -hw); sh.lineTo(hl, -hw * 0.15);
  sh.lineTo(hl - skewB, hw); sh.lineTo(-hl + skewB * 0.7, hw); sh.lineTo(-hl, hw * 0.2);
  sh.closePath();
  const geo = new THREE.ExtrudeGeometry(sh, { depth: thick, bevelEnabled: false });
  geo.rotateX(-Math.PI * 0.5); geo.center();
  return geo;
}

export function createCrateWoodPlankMaterial(sourceMat = null) {
  if (sourceMat?.map) {
    const cloned = sourceMat.clone();
    cloned.roughness = Math.max(0.84, cloned.roughness ?? 0.88);
    return cloned;
  }
  let tex = null;
  if (typeof document !== 'undefined') {
    const cvs = document.createElement('canvas'); cvs.width = 256; cvs.height = 256;
    const ctx = cvs.getContext('2d');
    ctx.fillStyle = '#c1905a'; ctx.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 32) {
      ctx.fillStyle = (y % 64 === 0) ? 'rgba(95, 62, 28, 0.16)' : 'rgba(245, 222, 185, 0.10)';
      ctx.fillRect(0, y, 256, 30);
      ctx.fillStyle = 'rgba(65, 40, 16, 0.42)';
      ctx.fillRect(0, y + 30, 256, 2);
    }
    ctx.strokeStyle = 'rgba(92, 58, 26, 0.22)'; ctx.lineWidth = 2;
    for (let g = 0; g < 22; g++) { ctx.beginPath(); ctx.moveTo(0, g * 12); ctx.lineTo(256, g * 12 + (g % 2 ? 4 : -4)); ctx.stroke(); }
    tex = new THREE.CanvasTexture(cvs); tex.wrapS = THREE.RepeatWrapping; tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3, 2); tex.colorSpace = THREE.SRGBColorSpace;
  }
  return new THREE.MeshStandardMaterial({ map: tex, color: tex ? 0xffffff : 0xc1905a, roughness: 0.88, metalness: 0.03 });
}

/**
 * Original-Geometry Preserving "Broken Bowl" Crate Shell (v7.6):
 * Preserves 100% original crate outer box L×W×H, exact wood planks, lumber studs, 3 horizontal bands,
 * and white waterproof polyHood — ONLY missing the impacted corner wedge (impactSignX, impactSignZ),
 * revealing a compact industrial steel cargo core strictly recessed inside the cavity (NO fake blue motor!).
 */
export function buildBowlFracturedCrateShell(L, W, H, {
  impactSignX = 1, impactSignZ = 1, sourceWoodMat = null, hasPolyHood = true, severity = 'severe'
} = {}) {
  const g = new THREE.Group(); g.name = 'BowlFracturedCrateShell';
  const sx = impactSignX >= 0 ? 1 : -1;
  const sz = impactSignZ >= 0 ? 1 : -1;
  const plankMat = createCrateWoodPlankMaterial(sourceWoodMat);
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x8f6234, roughness: 0.90, metalness: 0.04 });
  const innerDarkMat = new THREE.MeshStandardMaterial({ color: 0x3b2a19, roughness: 0.96, metalness: 0.02, envMapIntensity: 0.16 });
  const polyHoodMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.46, metalness: 0.02 });
  const coreSteelMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.54, metalness: 0.62, envMapIntensity: 0.25 });
  const coreTrimMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.48, metalness: 0.72, envMapIntensity: 0.30 });

  const addBox = (w, h, d, x, y, z, mat, rx = 0, ry = 0, rz = 0, shadow = true) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z); m.rotation.set(rx, ry, rz);
    m.castShadow = shadow; m.receiveShadow = true;
    g.add(m); return m;
  };

  // 1. Intact timber skid base + dark crate floor
  const skidH = Math.max(0.10, H * 0.08), deckY = -H * 0.5 + skidH;
  const wallH = Math.max(0.45, H - skidH - 0.05), wallCY = deckY + 0.04 + wallH * 0.5;
  addBox(L, 0.05, W, 0, deckY + 0.025, 0, innerDarkMat);
  for (const bz of [-W * 0.38, 0, W * 0.38]) addBox(L * 0.98, skidH, 0.11, 0, -H * 0.5 + skidH * 0.5, bz, frameMat);

  // 2. Fully intact opposite long wall (-sz * W/2) + studs + 3 horizontal bands (exact match to original!)
  const oppZ = -sz * (W * 0.5 - 0.025);
  addBox(L, wallH, 0.05, 0, wallCY, oppZ, plankMat);
  const studN = Math.max(4, Math.min(8, Math.floor(L * 0.9)));
  for (let s = 0; s < studN; s++) {
    const px = -L * 0.48 + (s / Math.max(1, studN - 1)) * (L * 0.96);
    addBox(0.09, H, 0.07, px, 0, oppZ - sz * 0.015, frameMat, 0, 0, 0, false);
  }
  [0.06, 0.52, 0.96].forEach((hf) => addBox(L + 0.03, 0.09, 0.07, 0, -H * 0.5 + H * hf, oppZ - sz * 0.015, frameMat, 0, 0, 0, false));

  // 3. Fully intact opposite end wall (-sx * L/2)
  addBox(0.05, wallH, W, -sx * (L * 0.5 - 0.025), wallCY, 0, plankMat);
  [0.06, 0.52, 0.96].forEach((hf) => addBox(0.07, 0.09, W + 0.03, -sx * (L * 0.5 - 0.01), -H * 0.5 + H * hf, 0, frameMat, 0, 0, 0, false));

  // 4. Partially breached front wall (+sz * W/2) & breached end wall (+sx * L/2): missing ONLY impacted corner wedge!
  const missingFracL = severity === 'severe' ? 0.44 : 0.28;
  const keepL = L * (1 - missingFracL);
  const keepCenterX = -sx * (L * 0.5 - keepL * 0.5);
  const frontZ = sz * (W * 0.5 - 0.025);
  addBox(keepL, wallH, 0.05, keepCenterX, wallCY, frontZ, plankMat);
  [0.06, 0.52, 0.96].forEach((hf) => addBox(keepL, 0.09, 0.07, keepCenterX, -H * 0.5 + H * hf, frontZ + sz * 0.015, frameMat, 0, 0, 0, false));
  // Clean broken vertical timber framing stud at tear seam (NO floating horizontal plank tabs!)
  addBox(0.09, wallH, 0.075, keepCenterX + sx * (keepL * 0.5 - 0.03), wallCY, frontZ + sz * 0.012, frameMat, 0, 0, 0, true);
  // Intact back half of impacted end wall (+sx * L/2)
  const keepEndW = W * (severity === 'severe' ? 0.52 : 0.66);
  addBox(0.05, wallH, keepEndW, sx * (L * 0.5 - 0.025), wallCY, -sz * (W * 0.5 - keepEndW * 0.5), plankMat);

  // 5. Roof + Original White Waterproof PolyHood (missing ONLY the impacted corner!)
  const hoodH = Math.min(0.68, H * 0.28);
  addBox(keepL, 0.05, W, keepCenterX, H * 0.5 - 0.025, 0, plankMat);
  addBox(L * missingFracL, 0.05, keepEndW, sx * (L * 0.5 - L * missingFracL * 0.5), H * 0.5 - 0.025, -sz * (W * 0.5 - keepEndW * 0.5), plankMat);
  if (hasPolyHood) {
    // Un-impacted section keeps 100% original white waterproof polyHood flush over top!
    addBox(keepL + 0.05, hoodH, W + 0.05, keepCenterX, H * 0.5 - hoodH * 0.5 + 0.015, 0, polyHoodMat);
    addBox(L * missingFracL + 0.04, hoodH, keepEndW + 0.04, sx * (L * 0.5 - L * missingFracL * 0.5), H * 0.5 - hoodH * 0.5 + 0.015, -sz * (W * 0.5 - keepEndW * 0.5), polyHoodMat);
  }

  // 6. Recessed industrial structural cargo core strictly inside the crate cavity (<= 0.76 * innerBox, NO fake blue motor!)
  const coreL = Math.max(0.6, L * 0.74), coreW = Math.max(0.5, W * 0.70), coreH = Math.max(0.5, wallH * 0.72);
  const coreY = deckY + 0.05 + coreH * 0.5;
  const coreGrp = new THREE.Group(); coreGrp.name = 'CrateInnerCoreCargo';
  const mainFrame = new THREE.Mesh(new THREE.BoxGeometry(coreL, coreH, coreW), coreSteelMat);
  mainFrame.position.set(0, coreY, 0); mainFrame.castShadow = true; mainFrame.receiveShadow = true; coreGrp.add(mainFrame);
  for (const rx of [-coreL * 0.32, 0, coreL * 0.32]) {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.10, coreH + 0.03, coreW + 0.03), coreTrimMat);
    rib.position.set(rx, coreY, 0); coreGrp.add(rib);
  }
  g.add(coreGrp);

  g.userData.halfX = L * 0.5; g.userData.halfY = H * 0.5; g.userData.halfZ = W * 0.5;
  g.userData.exactDims = { L: +L.toFixed(3), W: +W.toFixed(3), H: +H.toFixed(3) };
  g.userData.breachSideZ = sz; g.userData.breachSideX = sx; g.userData.hasFakeBlueMotor = false;
  return g;
}
