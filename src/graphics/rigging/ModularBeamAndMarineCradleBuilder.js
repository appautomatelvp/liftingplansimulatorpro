// @purpose: Dựng kết cấu Dầm Modular Spreader mặt bích bắt dàn 10 bu-lông + gân tam giác gusset + End-Unit côn + thanh thả Drop-Link lắc tự do, lỗ chốt gia công H-Beam & Khung đai bẹ bản rộng đỡ bụng chữ V cho tàu/xuồng (boat)
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
const _beamPoolCache = new WeakMap();

function getBeamPool(THREE) {
  let pool = _beamPoolCache.get(THREE);
  if (pool) return pool;
  const hexBoltGeo = new THREE.CylinderGeometry(0.011, 0.011, 0.056, 6);
  const gussetShape = new THREE.Shape();
  gussetShape.moveTo(0, 0); gussetShape.lineTo(0.095, 0); gussetShape.lineTo(0, 0.062); gussetShape.closePath();
  const gussetGeo = new THREE.ExtrudeGeometry(gussetShape, { depth: 0.012, bevelEnabled: false });
  gussetGeo.translate(0, 0, -0.006);
  const dropLinkPlateGeo = new THREE.BoxGeometry(0.032, 0.210, 0.115);
  const dropPinGeo = new THREE.CylinderGeometry(0.019, 0.019, 0.140, 14);
  const pinHoleBossGeo = new THREE.CylinderGeometry(0.022, 0.022, 0.036, 12); pinHoleBossGeo.rotateX(Math.PI * 0.5);
  const collectorRingGeo = new THREE.TorusGeometry(0.058, 0.013, 10, 20);
  pool = {
    hexBoltGeo, gussetGeo, dropLinkPlateGeo, dropPinGeo, pinHoleBossGeo, collectorRingGeo,
    boltRingCache: new Map(), gussetRingCache: new Map(), pinArrayCache: new Map()
  };
  _beamPoolCache.set(THREE, pool);
  return pool;
}

function attachAsMember(obj, memberId, spreaderRootGroup) {
  const tag = (c) => {
    c.userData.gearKind = 'member'; c.userData.memberId = memberId; c.userData.memberBody = true;
    if (c.isMesh) { c.castShadow = !c.userData?.isMicroHardware; c.receiveShadow = true; }
  };
  tag(obj); obj.traverse?.(tag);
  spreaderRootGroup.add(obj);
}

function addFlangeBoltsAndGussets(THREE, pool, parent, boltCircleR, od, boltMat, yellowMat, withGussets = true) {
  const bKey = boltCircleR.toFixed(4), dummy = new THREE.Object3D();
  let boltRingGeo = pool.boltRingCache.get(bKey);
  if (!boltRingGeo) {
    const parts = [];
    for (let b = 0; b < 10; b++) {
      const ang = (b / 10) * Math.PI * 2;
      dummy.rotation.set(0, 0, Math.PI * 0.5);
      dummy.position.set(0, Math.cos(ang) * boltCircleR, Math.sin(ang) * boltCircleR);
      dummy.updateMatrix();
      parts.push(pool.hexBoltGeo.clone().applyMatrix4(dummy.matrix));
    }
    boltRingGeo = mergeGeometries(parts, false);
    parts.forEach((g) => g.dispose());
    boltRingGeo.computeBoundingBox(); boltRingGeo.computeBoundingSphere();
    pool.boltRingCache.set(bKey, boltRingGeo);
  }
  const boltRing = new THREE.Mesh(boltRingGeo, boltMat);
  boltRing.userData.isMicroHardware = true;
  parent.add(boltRing);
  if (!withGussets) return;
  const gKey = od.toFixed(4);
  let gussetRingGeo = pool.gussetRingCache.get(gKey);
  if (!gussetRingGeo) {
    const gParts = [];
    for (let g = 0; g < 4; g++) {
      const ang = (g / 4) * Math.PI * 2 + Math.PI * 0.25;
      for (const side of [-1, 1]) {
        dummy.rotation.set(ang, side < 0 ? Math.PI : 0, 0);
        dummy.position.set(side * 0.025, Math.cos(ang) * (od * 0.475), Math.sin(ang) * (od * 0.475));
        dummy.updateMatrix();
        gParts.push(pool.gussetGeo.clone().applyMatrix4(dummy.matrix));
      }
    }
    gussetRingGeo = mergeGeometries(gParts, false);
    gParts.forEach((g) => g.dispose());
    gussetRingGeo.computeBoundingBox(); gussetRingGeo.computeBoundingSphere();
    pool.gussetRingCache.set(gKey, gussetRingGeo);
  }
  const gussetRing = new THREE.Mesh(gussetRingGeo, yellowMat);
  gussetRing.userData.isMicroHardware = true;
  parent.add(gussetRing);
}

/** Builds paired Bolted Flanges (10 hex bolts + 4 triangular gusset ribs) at each modular strut joint. */
export function dressBoltedFlangedModularStrut(length, y, axis, memberId, originX = 0, originZ = 0, deps) {
  const { THREE, MATS, spreaderRootGroup, memberDiameter } = deps;
  const pool = getBeamPool(THREE), segments = Math.max(2, Math.round(length / 1.35));
  const od = memberDiameter(memberId), flangeR = od * 0.76, boltCircleR = od * 0.63;
  const darkMat = MATS.darkSteel, boltMat = MATS.galvSteel || MATS.forgedAlloy || darkMat, yellowMat = MATS.yellowHazard;

  for (let i = 1; i < segments; i++) {
    const along = (-0.5 + i / segments) * length;
    const joint = new THREE.Group();
    joint.name = `Modular_Bolted_Flange_Joint_${i}`;
    if (axis === 'x') joint.position.set(originX + along, y, originZ);
    else { joint.position.set(originX, y, originZ + along); joint.rotation.y = Math.PI * 0.5; }
    for (const dx of [-0.013, 0.013]) {
      const plate = new THREE.Mesh(new THREE.CylinderGeometry(flangeR, flangeR, 0.026, 24), darkMat);
      plate.rotation.z = Math.PI * 0.5; plate.position.x = dx; joint.add(plate);
    }
    addFlangeBoltsAndGussets(THREE, pool, joint, boltCircleR, od, boltMat, yellowMat, true);
    attachAsMember(joint, memberId, spreaderRootGroup);
  }
}

/** Builds Tapered Modular End-Unit with 10-bolt flange, angled upper lug & free-pivoting lower Drop-Links. */
export function buildBoltedModularEndAndDropLink(x, y, memberId, outward, twinLowerEars, deps) {
  const { THREE, MATS, spreaderRootGroup, memberDiameter, addLugPlate, tagMember } = deps;
  const pool = getBeamPool(THREE), od = memberDiameter(memberId), flangeR = od * 0.76, boltCircleR = od * 0.63;
  const darkMat = MATS.darkSteel, boltMat = MATS.galvSteel || MATS.forgedAlloy || darkMat, yellowMat = MATS.yellowHazard;

  const endFlange = new THREE.Group();
  endFlange.name = `Modular_End_Flange_${outward > 0 ? 'R' : 'L'}`;
  endFlange.position.set(x - outward * 0.30, y, 0);
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(flangeR, flangeR, 0.032, 24), darkMat);
  disc.rotation.z = Math.PI * 0.5; endFlange.add(disc);
  addFlangeBoltsAndGussets(THREE, pool, endFlange, boltCircleR, od, boltMat, yellowMat, false);
  attachAsMember(endFlange, memberId, spreaderRootGroup);

  const taper = new THREE.Mesh(new THREE.CylinderGeometry(od * 0.40, od * 0.60, 0.32, 22), yellowMat);
  taper.rotation.z = outward > 0 ? -Math.PI * 0.5 : Math.PI * 0.5;
  taper.position.set(x - outward * 0.16, y, 0);
  tagMember(taper, memberId, deps);

  const dropBox = new THREE.Mesh(new THREE.BoxGeometry(0.165, 0.255, twinLowerEars ? 0.42 : 0.145), yellowMat);
  dropBox.position.set(x, y, 0);
  tagMember(dropBox, memberId, deps);
  addLugPlate(x - outward * 0.025, y + 0.22, 0, memberId, false, deps);

  (twinLowerEars ? [0.16, -0.16] : [0]).forEach((zo, idx) => {
    const pivot = new THREE.Group();
    pivot.name = `Modular_Drop_Link_Pivot_${outward > 0 ? 'R' : 'L'}_${idx}`;
    pivot.position.set(x, y - 0.11, zo);
    pivot.userData = { isDropLinkPivot: true, dropSideX: outward, dropOffsetZ: zo };

    const clevisPin = new THREE.Mesh(pool.dropPinGeo, boltMat);
    if (twinLowerEars) clevisPin.rotation.z = Math.PI * 0.5;
    else clevisPin.rotation.x = Math.PI * 0.5;

    const dropPlate = new THREE.Mesh(pool.dropLinkPlateGeo, darkMat);
    dropPlate.name = 'Modular_Forged_Drop_Link';
    if (!twinLowerEars) dropPlate.rotation.y = Math.PI * 0.5;
    dropPlate.position.set(0, -0.095, 0);
    pivot.add(clevisPin, dropPlate);
    attachAsMember(pivot, memberId, spreaderRootGroup);
    addLugPlate(x, y - 0.22, zo, memberId, Boolean(twinLowerEars), deps);
  });
}

export function updateModularDropLinkAngles(spreaderRootGroup, lowerDirLocal = null) {
  if (!spreaderRootGroup) return 0;
  let updated = 0;
  const tiltZ = lowerDirLocal ? Math.atan2(lowerDirLocal.x || 0, Math.max(0.2, -(lowerDirLocal.y || -1))) : 0;
  const tiltX = lowerDirLocal ? Math.atan2(lowerDirLocal.z || 0, Math.max(0.2, -(lowerDirLocal.y || -1))) : 0;
  spreaderRootGroup.traverse((o) => {
    if (!o.userData?.isDropLinkPivot) return;
    o.rotation.z = Math.max(-0.55, Math.min(0.55, tiltZ));
    o.rotation.x = Math.max(-0.55, Math.min(0.55, -tiltX));
    updated++;
  });
  return updated;
}

export function addMachinedBeamPinHoleArray(THREE, group, outerX, matDark, attachFn) {
  const pool = getBeamPool(THREE), holeCount = Math.max(6, Math.min(16, Math.round(outerX * 2.2)));
  const pKey = `${holeCount}|${Number(outerX).toFixed(3)}`;
  let mergedPinGeo = pool.pinArrayCache.get(pKey);
  if (!mergedPinGeo) {
    const pParts = [];
    for (let i = 0; i < holeCount; i++) {
      const hx = -outerX * 0.44 + (i / Math.max(1, holeCount - 1)) * (outerX * 0.88);
      if (Math.abs(hx) < 0.22) continue;
      const c = pool.pinHoleBossGeo.clone();
      c.translate(hx, -0.095, 0);
      pParts.push(c);
    }
    if (!pParts.length) return;
    mergedPinGeo = mergeGeometries(pParts, false);
    pParts.forEach((g) => g.dispose());
    mergedPinGeo.computeBoundingBox(); mergedPinGeo.computeBoundingSphere();
    pool.pinArrayCache.set(pKey, mergedPinGeo);
  }
  const boss = new THREE.Mesh(mergedPinGeo, matDark);
  boss.name = 'Beam_Machined_Pin_Hole_0';
  if (typeof attachFn === 'function') attachFn(boss, false);
  else group?.add(boss);
}

/** Builds 2 Wide Belly-Band Marine Webbing Slings + Overhead Anti-Crush Spreader Cross-Bars contoured to Deep-V boat hull. */
export function attachMarineBoatBellyBandCradle(group, L, W, H, { THREE, MATS }) {
  if (!group || !THREE) return null;
  const pool = getBeamPool(THREE), cradleRoot = new THREE.Group();
  cradleRoot.name = 'Marine_Boat_Belly_Sling_Cradle';
  const cradleBaseY = -H * 0.5, hullBottomKeelY = cradleBaseY + H * 0.12, sheerMidY = cradleBaseY + H * 0.52;
  const strapW = Math.max(0.24, Math.min(0.36, L * 0.042)), strapThick = 0.018;
  const bandMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.78, metalness: 0.04 });
  const padMat = new THREE.MeshStandardMaterial({ color: 0x181c24, roughness: 0.92, metalness: 0.02 });
  const barMat = MATS?.yellowHazard ? MATS.yellowHazard.clone() : new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.36, metalness: 0.48 });
  const ringMat = MATS?.redMaster || barMat;

  [-0.26, 0.20].forEach((xf, sIdx) => {
    const x = xf * L, u = Math.max(0.05, Math.min(0.92, (x + L * 0.44) / (L * 0.92)));
    const beamFactor = u < 0.55 ? 0.92 + 0.08 * Math.sin((u / 0.55) * Math.PI * 0.5) : Math.cos(((u - 0.55) / 0.45) * Math.PI * 0.5);
    const halfSheerW = Math.min(W * 0.445, Math.max(0.25, (W * 0.47) * Math.pow(Math.max(0, beamFactor), 0.78)) + 0.018);
    const halfChineW = halfSheerW * THREE.MathUtils.lerp(0.84, 0.45, Math.pow(u, 1.4)) + 0.016;
    const keelY = Math.max(cradleBaseY + 0.05, hullBottomKeelY + (u > 0.72 ? Math.pow((u - 0.72) / 0.28, 1.8) * (H * 0.34) : 0) - 0.016);
    const chineY = keelY + THREE.MathUtils.lerp(H * 0.13, H * 0.08, u) * (1 - Math.pow(u, 3) * 0.7);
    const sheerY = sheerMidY + Math.pow(u, 1.6) * (H * 0.12) - (1 - u) * (H * 0.04);
    const spreaderY = Math.min(H * 0.42, sheerY + H * 0.22);

    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(x, spreaderY - 0.08, -halfSheerW - 0.035), new THREE.Vector3(x, sheerY, -halfSheerW - 0.022),
      new THREE.Vector3(x, chineY, -halfChineW), new THREE.Vector3(x, keelY, 0), new THREE.Vector3(x, chineY, halfChineW),
      new THREE.Vector3(x, sheerY, halfSheerW + 0.022), new THREE.Vector3(x, spreaderY - 0.08, halfSheerW + 0.035)
    ], false, 'centripetal', 0.35);

    const pts = curve.getPoints(36), pos = [], idx = [];
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i], tan = new THREE.Vector3().subVectors(pts[Math.min(pts.length - 1, i + 1)], pts[Math.max(0, i - 1)]).normalize();
      const outN = new THREE.Vector3(0, -tan.z, tan.y).normalize();
      for (const sx of [-strapW * 0.5, strapW * 0.5]) {
        for (const st of [-strapThick * 0.5, strapThick * 0.5]) pos.push(p.x + sx, p.y + outN.y * st, p.z + outN.z * st);
      }
    }
    for (let i = 0; i < pts.length - 1; i++) {
      const a = i * 4, b = (i + 1) * 4;
      idx.push(a, b, a + 2, b, b + 2, a + 2, a + 1, a + 3, b + 1, b + 1, a + 3, b + 3, a, a + 1, b, b, a + 1, b + 1, a + 2, b + 2, a + 3, b + 2, b + 3, a + 3);
    }
    const bandGeo = new THREE.BufferGeometry();
    bandGeo.setIndex(idx); bandGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); bandGeo.computeVertexNormals();
    const bandMesh = new THREE.Mesh(bandGeo, bandMat);
    bandMesh.name = sIdx === 0 ? 'Wide_Belly_Band_Sling_Aft' : 'Wide_Belly_Band_Sling_Fore';
    bandMesh.castShadow = true; cradleRoot.add(bandMesh);

    for (const [py, pz] of [[keelY - 0.008, 0], [chineY, -halfChineW], [chineY, halfChineW]]) {
      const pad = new THREE.Mesh(new THREE.BoxGeometry(strapW * 1.12, 0.036, 0.22), padMat);
      pad.name = 'Belly_Band_Hull_Wear_Pad'; pad.position.set(x, py, pz); cradleRoot.add(pad);
    }
    const crossHalfW = Math.min(W * 0.485, halfSheerW + 0.045);
    const crossBar = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, crossHalfW * 2, 18), barMat);
    crossBar.name = sIdx === 0 ? 'Marine_AntiCrush_Spreader_Aft' : 'Marine_AntiCrush_Spreader_Fore';
    crossBar.rotation.x = Math.PI * 0.5; crossBar.position.set(x, spreaderY, 0); cradleRoot.add(crossBar);
    for (const sz of [-1, 1]) {
      const ring = new THREE.Mesh(pool.collectorRingGeo, ringMat);
      ring.rotation.y = Math.PI * 0.5; ring.position.set(x, spreaderY - 0.052, sz * (crossHalfW - 0.018)); cradleRoot.add(ring);
    }
  });
  group.add(cradleRoot);
  return cradleRoot;
}
