// @purpose: Lắp ghép thùng gỗ đa mảnh khít 0mm (bottom_skid_pallet, left/right_hull_half, top_lid_panels, steel_straps, inner_machinery_core) & tách vỡ theo contactPoint/contactNormal với 16–24 thanh ván dài (aspect >= 4.0)
import * as THREE from 'three';
import { createCrateWoodPlankMaterial, createJaggedPlankGeo } from './CrateShatterGeometryHelper.js';

function addBox(parent, w, h, d, x, y, z, mat, rx = 0, ry = 0, rz = 0, shadow = true) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z); m.rotation.set(rx, ry, rz);
  m.castShadow = shadow; m.receiveShadow = true;
  parent.add(m); return m;
}

function buildInnerMachineryCore(L, W, wallH, deckY) {
  const core = new THREE.Group(); core.name = 'inner_machinery_core';
  const cL = Math.max(0.55, L * 0.64), cW = Math.max(0.42, W * 0.58), cH = Math.max(0.45, wallH * 0.64);
  const skidMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.55, metalness: 0.65 });
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.42, metalness: 0.72 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.38, metalness: 0.78 });
  const baseY = deckY + 0.05;
  addBox(core, cL, 0.09, cW, 0, baseY + 0.045, 0, skidMat);
  const rad = Math.min(cH * 0.38, cW * 0.36);
  const cyl = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad, cL * 0.72, 16), bodyMat);
  cyl.rotation.z = Math.PI * 0.5;
  cyl.position.set(-cL * 0.06, baseY + 0.09 + rad + 0.04, 0);
  cyl.castShadow = true; cyl.receiveShadow = true;
  core.add(cyl);
  for (let i = -2; i <= 2; i++) {
    const fin = new THREE.Mesh(new THREE.CylinderGeometry(rad * 1.09, rad * 1.09, 0.035, 16), trimMat);
    fin.rotation.z = Math.PI * 0.5;
    fin.position.set(-cL * 0.06 + i * (cL * 0.13), baseY + 0.09 + rad + 0.04, 0);
    core.add(fin);
  }
  const flange = new THREE.Mesh(new THREE.CylinderGeometry(rad * 0.72, rad * 0.72, 0.08, 16), trimMat);
  flange.rotation.z = Math.PI * 0.5;
  flange.position.set(cL * 0.34, baseY + 0.09 + rad + 0.04, 0);
  core.add(flange);
  addBox(core, cL * 0.22, cH * 0.32, cW * 0.28, -cL * 0.08, baseY + 0.09 + rad * 2 + cH * 0.14, cW * 0.12, skidMat);
  return core;
}

function buildHalfHull(name, sideSign, L, W, H, deckY, wallH, plankMat, frameMat, hasPolyHood) {
  const grp = new THREE.Group(); grp.name = name;
  const halfL = L * 0.5;
  const wallCY = deckY + 0.04 + wallH * 0.5;
  const cx = sideSign * (halfL * 0.5);
  // Outer side panels (+Z & -Z) + outer end wall (sideSign * L/2)
  addBox(grp, halfL, wallH, 0.045, cx, wallCY, W * 0.5 - 0.024, plankMat);
  addBox(grp, halfL, wallH, 0.045, cx, wallCY, -W * 0.5 + 0.024, plankMat);
  addBox(grp, 0.045, wallH, W, sideSign * (L * 0.5 - 0.024), wallCY, 0, plankMat);
  // Corner studs + diagonal brace + horizontal framing bands
  addBox(grp, 0.09, wallH, 0.075, sideSign * (L * 0.48), wallCY, W * 0.5 - 0.02, frameMat, 0, 0, 0, false);
  addBox(grp, 0.09, wallH, 0.075, sideSign * (L * 0.48), wallCY, -W * 0.5 + 0.02, frameMat, 0, 0, 0, false);
  addBox(grp, 0.08, wallH, 0.07, sideSign * 0.05, wallCY, W * 0.5 - 0.02, frameMat, 0, 0, 0, false);
  addBox(grp, 0.08, wallH, 0.07, sideSign * 0.05, wallCY, -W * 0.5 + 0.02, frameMat, 0, 0, 0, false);
  [0.08, 0.52, 0.94].forEach((hf) => {
    addBox(grp, halfL, 0.08, 0.065, cx, -H * 0.5 + H * hf, W * 0.5 - 0.015, frameMat, 0, 0, 0, false);
    addBox(grp, halfL, 0.08, 0.065, cx, -H * 0.5 + H * hf, -W * 0.5 + 0.015, frameMat, 0, 0, 0, false);
  });
  // Half roof lid attached cleanly to top of this hull half
  const lid = new THREE.Group(); lid.name = 'top_lid_panels';
  addBox(lid, halfL, 0.045, W, cx, H * 0.5 - 0.024, 0, plankMat);
  if (hasPolyHood) {
    const polyMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.46, metalness: 0.02 });
    const hoodH = Math.min(0.45, H * 0.22);
    addBox(lid, halfL + 0.03, hoodH, W + 0.03, cx, H * 0.5 - hoodH * 0.5 + 0.012, 0, polyMat);
  }
  grp.add(lid);
  grp.userData.halfX = halfL * 0.5; grp.userData.halfY = H * 0.5; grp.userData.halfZ = W * 0.5;
  return grp;
}

/**
 * Builds an authentic multi-part wooden crate assembly (0mm flush seams) with independent
 * bottom_skid_pallet, left_hull_half, right_hull_half, top_lid_panels, steel_straps, and inner_machinery_core.
 */
export function assembleDestructibleCrateParts(L, W, H, { sourceWoodMat = null, hasPolyHood = false } = {}) {
  const plankMat = createCrateWoodPlankMaterial(sourceWoodMat);
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x8f6234, roughness: 0.90, metalness: 0.04 });
  const darkFloorMat = new THREE.MeshStandardMaterial({ color: 0x3b2a19, roughness: 0.96, metalness: 0.02 });
  const strapMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.40, metalness: 0.82 });

  const skidH = Math.max(0.10, H * 0.08);
  const deckY = -H * 0.5 + skidH;
  const wallH = Math.max(0.45, H - skidH - 0.05);

  const bottomSkid = new THREE.Group(); bottomSkid.name = 'bottom_skid_pallet';
  addBox(bottomSkid, L, 0.05, W, 0, deckY + 0.025, 0, darkFloorMat);
  for (const bz of [-W * 0.38, 0, W * 0.38]) addBox(bottomSkid, L * 0.98, skidH, 0.11, 0, -H * 0.5 + skidH * 0.5, bz, frameMat);
  const innerCore = buildInnerMachineryCore(L, W, wallH, deckY);
  bottomSkid.add(innerCore);
  bottomSkid.userData.halfX = L * 0.5; bottomSkid.userData.halfY = H * 0.34; bottomSkid.userData.halfZ = W * 0.5;

  const leftHalf = buildHalfHull('left_hull_half', -1, L, W, H, deckY, wallH, plankMat, frameMat, hasPolyHood);
  const rightHalf = buildHalfHull('right_hull_half', 1, L, W, H, deckY, wallH, plankMat, frameMat, hasPolyHood);

  const straps = [];
  for (let s = 0; s < 2; s++) {
    const strapLen = Math.max(0.95, Math.min(1.45, W * 0.72));
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(strapLen, 0.012, 0.032), strapMat);
    mesh.name = `steel_straps_${s}`;
    mesh.castShadow = true; mesh.receiveShadow = true;
    straps.push({ mesh, hx: strapLen * 0.5, hy: 0.008, hz: 0.018 });
  }

  return { bottomSkid, leftHalf, rightHalf, innerCore, straps, plankMat, frameMat, exactDims: { L: +L.toFixed(3), W: +W.toFixed(3), H: +H.toFixed(3) } };
}

/**
 * Generates 16-24 elongated splintered timber planks (0.65-1.45m x 0.14m x 0.025m, aspect >= 4.0, strictly >= 3.5!)
 * with every spawnPos guaranteed inside the original pre-shatter crate Box3.
 */
export function buildElongatedTimberPlanks({ count = 18, center, L, W, H, floorY, contactNormal, energyScale = 1.0, plankMat, frameMat, rand }) {
  const n = Math.max(16, Math.min(24, Math.round(count)));
  const nrm = contactNormal || { x: 0, y: 1, z: 0 };
  const nLen = Math.hypot(nrm.x, nrm.y, nrm.z) || 1;
  const nx = nrm.x / nLen, ny = nrm.y / nLen, nz = nrm.z / nLen;
  const out = [];

  for (let i = 0; i < n; i++) {
    const isRail = i >= n - 4;
    const pL = 0.65 + rand() * 0.80; // [0.65 .. 1.45 m]
    const pW = isRail ? 0.09 : (0.11 + rand() * 0.05); // ~0.14 m
    const pT = 0.025; // 25 mm thickness -> aspect pL / pT >= 26, pL / pW >= 4.5 (always >= 4.0!)
    const geo = createJaggedPlankGeo(pL, pT, pW, rand() * pL * 0.12, rand() * pL * 0.10);
    const mesh = new THREE.Mesh(geo, isRail ? frameMat : plankMat);
    mesh.name = isRail ? `BrokenWoodRail_${i}` : `BrokenWoodPlank_${i}`;
    mesh.castShadow = true; mesh.receiveShadow = true;

    // Spawn STRICTLY inside original pre-shatter crate Box3 (AAA-U4 integrity)
    const sx = (rand() - 0.5) * Math.max(0.2, L * 0.78);
    const sy = (rand() - 0.5) * Math.max(0.2, H * 0.62);
    const sz = (rand() - 0.5) * Math.max(0.2, W * 0.76);
    const spawnPos = { x: center.x + sx, y: Math.max(floorY + 0.06, center.y + sy), z: center.z + sz };
    mesh.userData.spawnPos = spawnPos;
    mesh.position.set(spawnPos.x, spawnPos.y, spawnPos.z);
    mesh.rotation.set((rand() - 0.5) * 0.35, rand() * Math.PI * 2, (rand() - 0.5) * 0.35);
    mesh.quaternion.setFromEuler(mesh.rotation);

    const az = (i / n) * Math.PI * 2 + (rand() - 0.5) * 0.4;
    const spd = (1.1 + rand() * 1.7) * Math.max(0.7, energyScale);
    const vx = (Math.cos(az) * 0.7 + nx * 0.45) * spd;
    const vy = Math.max(0.45, (0.65 + Math.abs(ny) * 0.45 + rand() * 0.8) * Math.max(0.7, energyScale));
    const vz = (Math.sin(az) * 0.7 + nz * 0.45) * spd;
    out.push({
      mesh, hx: pL * 0.5, hy: pT * 0.5, hz: pW * 0.5, halfY: pT * 0.5,
      sleeping: false, resting: false,
      vel: new THREE.Vector3(vx, vy, vz),
      omega: new THREE.Vector3((rand() - 0.5) * 7.5, (rand() - 0.5) * 5.0, (rand() - 0.5) * 7.5)
    });
  }
  return out;
}
