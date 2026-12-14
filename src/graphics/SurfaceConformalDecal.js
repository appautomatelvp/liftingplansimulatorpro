// @purpose: Khóa bề mặt 0mm bay (cấm đè cửa sau 4 khoang + IoT Bay L1 + IMDG +4.5mm chống Z-fighting, cụm TankPlacardRack thép trắng 2 thanh đứng ISO Tank & Tam giác điện 115mm <=1.219m)
import { raycastSurfaceSnap5Point, conformDecalToCylinder } from './CurvedSurfaceDecalHelper.js';

export { raycastSurfaceSnap5Point, conformDecalToCylinder };

export function aabbIntersects2D(a, b, pad = 0) {
  if (!a || !b) return false;
  return (a.zMin - pad) < (b.zMax + pad) && (a.zMax + pad) > (b.zMin - pad)
    && (a.yMin - pad) < (b.yMax + pad) && (a.yMax + pad) > (b.yMin - pad);
}

/** Hides legacy trapped ISO Tank placards & misaligned diamond frames and measures real Vessel, Frame & Ladder AABB */
export function measureIsoTankGeometry(THREE, surfaceRoot, { L = 6.058, W = 2.438, H = 2.591, verticalOrigin = 'bottom' } = {}) {
  const yOff = verticalOrigin === 'center' ? -H * 0.5 : 0;
  const fallback = {
    radiusM: 1.076, vesselCenter: { x: 0, y: 1.32 + yOff, z: 0 },
    frameHalfL: L * 0.5, frameHalfW: Math.min(1.219, W * 0.5),
    frameMinY: yOff, frameMaxY: H + yOff,
    ladderBBox: { xMin: L * 0.5 - 0.35, xMax: L * 0.5 + 0.05, yMin: 0.14 + yOff, yMax: 2.55 + yOff, zMin: -0.28, zMax: 0.96 }
  };
  if (!THREE || !surfaceRoot) return fallback;

  surfaceRoot.updateMatrixWorld(true);
  const invRoot = new THREE.Matrix4().copy(surfaceRoot.matrixWorld).invert();
  let vesselBox = null, frameBox = null, ladderBox = null;

  surfaceRoot.traverse((m) => {
    if (!m.isMesh || !m.geometry) return;
    const matName = String(Array.isArray(m.material) ? m.material[0]?.name : m.material?.name || '');
    const nm = `${m.name || ''} ${matName}`;
    // Hide legacy static ISO Tank placards, tank plates & misaligned diamond cross frames
    if (/imdg_placard|tank_plate|placard_frame|diamond_frame|placard_holder_old/i.test(nm)) {
      m.visible = false;
      return;
    }
    const parentName = `${m.name || ''} ${m.parent?.name || ''}`;
    const mb = new THREE.Box3().setFromObject(m).applyMatrix4(invRoot);
    if (/tank_vessel/i.test(parentName)) vesselBox = vesselBox ? vesselBox.union(mb) : mb.clone();
    else if (/tank_frame/i.test(parentName)) frameBox = frameBox ? frameBox.union(mb) : mb.clone();
    else if (/tank_fittings/i.test(parentName) && /galv_steel/i.test(matName)) {
      ladderBox = ladderBox ? ladderBox.union(mb) : mb.clone();
    }
  });

  const vCenter = vesselBox ? vesselBox.getCenter(new THREE.Vector3()) : new THREE.Vector3(0, 1.32 + yOff, 0);
  const vSize = vesselBox ? vesselBox.getSize(new THREE.Vector3()) : new THREE.Vector3(5.6, 2.152, 2.152);
  const radiusM = Math.max(0.60, Math.min(vSize.y, vSize.z) * 0.5);
  const fMin = frameBox ? frameBox.min : new THREE.Vector3(-L * 0.5, yOff, -W * 0.5);
  const fMax = frameBox ? frameBox.max : new THREE.Vector3(L * 0.5, H + yOff, W * 0.5);
  const lad = ladderBox
    ? { xMin: Math.max(fMax.x - 0.45, ladderBox.min.x), xMax: fMax.x + 0.04, yMin: ladderBox.min.y, yMax: ladderBox.max.y, zMin: Math.max(-0.35, ladderBox.min.z), zMax: Math.min(1.08, ladderBox.max.z) }
    : fallback.ladderBBox;

  return {
    radiusM: +radiusM.toFixed(4),
    vesselCenter: { x: +vCenter.x.toFixed(4), y: +vCenter.y.toFixed(4), z: +vCenter.z.toFixed(4) },
    frameHalfL: +Math.max(Math.abs(fMin.x), Math.abs(fMax.x)).toFixed(4),
    frameHalfW: +Math.min(1.219, Math.max(Math.abs(fMin.z), Math.abs(fMax.z))).toFixed(4),
    frameMinY: +fMin.y.toFixed(4),
    frameMaxY: +fMax.y.toFixed(4),
    ladderBBox: lad
  };
}

/** Resolves 0mm-overlap rear-door placement directly on Door_Left_Pivot or Door_Right_Pivot */
export function resolveRearDoorMount({ item, slot, doorInfo }) {
  if (!doorInfo || !item || !slot) return null;
  const isRear = slot.face === 'rear' || slot.face === '+X' || (Array.isArray(slot.normal) && slot.normal[0] > 0.75);
  if (!isRear) return null;

  const { layout, doorLeft, doorRight } = doorInfo;
  const xLeft = layout.leftHw.outerX + 0.003;

  if (item.id === 'plate_csc_combined') {
    const r = layout.cscRect;
    return { parentNode: doorLeft, localPos: [xLeft, (r.yMin + r.yMax) * 0.5, (r.zMin + r.zMax) * 0.5], localRotY: Math.PI * 0.5, scale: 0.96, rect2D: r };
  }
  if (item.id === 'decal_acep_pes_inspection') {
    const r = layout.cscRect;
    return { parentNode: doorLeft, localPos: [xLeft, r.yMax + 0.055, (r.zMin + r.zMax) * 0.5], localRotY: Math.PI * 0.5, scale: 0.92 };
  }
  // IoT tracker strictly centered inside Bay L1 (>=30mm clear of Rod #1 — NEVER overlapping locking rods!)
  if (item.id === 'device_3d_iot_smart_tracker') {
    const zMid = (layout.bayL1.zMin + layout.bayL1.zMax) * 0.5;
    const yMid = Math.max(layout.cscRect.yMax + 0.24, layout.bayL1.yMax - 0.56);
    return {
      parentNode: doorLeft,
      localPos: [xLeft + 0.002, yMid, zMid],
      localRotY: Math.PI * 0.5,
      scale: 0.88,
      rect2D: { zMin: zMid - 0.045, zMax: zMid + 0.045, yMin: yMid - 0.06, yMax: yMid + 0.06 }
    };
  }
  // Rear IMDG Placard / Orange UN Panel -> Bay L2 (+4.5mm clear of corrugated door ribs, 0 Z-fighting!)
  if (item.category === '01_imdg_placards' || item.category === '02_imdg_subsidiary_marks') {
    const r = layout.imdgRect;
    const isOrange = item.id.includes('orange_panel');
    const yPos = isOrange ? r.yMin - 0.14 : (r.yMin + r.yMax) * 0.5;
    return {
      parentNode: doorLeft,
      localPos: [layout.leftHw.outerX + 0.0045, yPos, (r.zMin + r.zMax) * 0.5],
      localRotY: Math.PI * 0.5,
      scale: isOrange ? 0.88 : 0.92,
      rect2D: r,
      swappable: true
    };
  }
  if (item.id === 'decal_high_cube_29m') return { skip: true };
  if (item.id === 'seal_3d_iso17712_bolt' || item.id === 'seal_3d_cable_seal' || item.id.startsWith('tag_3d_')) {
    return { doorRightHardware: true, doorRight, rightHw: layout.rightHw };
  }
  return null;
}

/** Resolves ISO Tank 0mm-floating placements resting <=3mm against vertical white TankPlacardRack struts */
export function resolveIsoTankPlacement({ item, slot, tankGeo }) {
  if (!tankGeo || !item || !slot) return null;
  const nx = slot.normal?.[0] || 0, nz = slot.normal?.[2] || 0;
  const fL = tankGeo.frameHalfL, fW = Math.min(1.219, tankGeo.frameHalfW);
  const midY = tankGeo.vesselCenter.y, lad = tankGeo.ladderBBox;
  const clearOppositeZ = lad.zMax > 0.25 ? Math.min(-0.62, lad.zMin - 0.34) : Math.max(0.62, lad.zMax + 0.34);

  if (/foodstuffs|elevated_temperature/i.test(item.id) && Math.abs(nz) > 0.7) {
    const signZ = nz >= 0 ? 1 : -1;
    return { pos: [0, midY, signZ * (tankGeo.radiusM + 0.0025)], normal: [0, 0, signZ], conformalCylinder: true, swappable: item.category === '02_imdg_subsidiary_marks', needsBracket: false };
  }
  // Electrical warning triangle compact 115mm strictly inside |Z| <= 1.219m (0mm protruding past corner post!)
  if (item.id === 'decal_electrical_danger') {
    const halfTri = 0.058;
    const maxSafeZ = 1.219 - halfTri - 0.012; // 1.149m -> right edge <= 1.207m <= 1.219m!
    const postZ = Math.min(maxSafeZ, Math.max(lad.zMax + 0.08, 1.06));
    return { pos: [fL + 0.0025, tankGeo.frameMinY + 1.15, postZ], normal: [1, 0, 0], scale: 115 / 150, needsBracket: false, maxOuterZ: +(postZ + halfTri).toFixed(4) };
  }
  // Pressure data plate & CSC plate flush <= 3mm on white TankPlacardRack opposite rear ladder (>=140mm clear)
  if (item.id === 'plate_iso_tank_data' || item.id === 'plate_csc_combined') {
    return { pos: [fL + 0.0025, tankGeo.frameMinY + 0.56, clearOppositeZ], normal: [1, 0, 0], scale: 0.92, needsBracket: true, rackFace: '+X', rackAxisPos: clearOppositeZ };
  }
  // Side holders (45° aluminum diamond only, NO black square plate!), IMDG & Orange UN resting <=3mm on white vertical rack
  if (Math.abs(nz) > 0.7) {
    const signZ = nz >= 0 ? 1 : -1;
    const isHolder = item.id.includes('holder_iso_tank'), isOrange = item.id.includes('orange_panel');
    const xPos = isOrange ? -0.52 : 0.0;
    const zPos = signZ * (fW + (isHolder ? 0.001 : 0.003));
    return { pos: [xPos, midY - 0.08, zPos], normal: [0, 0, signZ], needsBracket: true, rackFace: signZ > 0 ? '+Z' : '-Z', rackAxisPos: xPos, swappable: !isHolder, aluminumDiamondOnly: isHolder };
  }
  if (Math.abs(nx) > 0.7) {
    const signX = nx >= 0 ? 1 : -1;
    const isHolder = item.id.includes('holder_iso_tank'), isOrange = item.id.includes('orange_panel');
    const yPos = isOrange ? midY - 0.34 : midY + 0.04;
    const xPos = signX * (fL + (isHolder ? 0.0015 : 0.0035));
    return { pos: [xPos, yPos, clearOppositeZ], normal: [signX, 0, 0], needsBracket: true, rackFace: signX > 0 ? '+X' : '-X', rackAxisPos: clearOppositeZ, swappable: !isHolder, aluminumDiamondOnly: isHolder };
  }
  return null;
}

/** Builds white 30×30mm vertical TankPlacardRack welded top-to-bottom on Tank_Frame (0 black backing squares, 0mm floating). */
export function buildIsoTankPlacardRacks(THREE, tankGeo) {
  if (!THREE || !tankGeo) return null;
  const g = new THREE.Group();
  g.name = 'TankPlacardRackGroup';
  const railMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.32, roughness: 0.45 });
  const spanH = Math.max(1.8, (tankGeo.frameMaxY - tankGeo.frameMinY) - 0.14);
  const midY = (tankGeo.frameMinY + tankGeo.frameMaxY) * 0.5;
  const fL = tankGeo.frameHalfL, fW = Math.min(1.219, tankGeo.frameHalfW);
  const lad = tankGeo.ladderBBox;
  const oppZ = lad.zMax > 0.25 ? Math.min(-0.62, lad.zMin - 0.34) : Math.max(0.62, lad.zMax + 0.34);

  const addPair = (positions) => {
    for (const [x, z] of positions) {
      const strut = new THREE.Mesh(new THREE.BoxGeometry(0.030, spanH, 0.030), railMat);
      strut.position.set(x, midY, z);
      strut.castShadow = false; strut.receiveShadow = true;
      strut.userData = { isMaritimeTag: true, isTankPlacardRack: true, noCADEdge: true };
      g.add(strut);
    }
  };
  // 2 side racks (+Z/-Z) + 2 end racks (+X/-X strictly opposite ladder) flush with outer rail within <= 1.219m envelope
  const sideZ = fW - 0.015;
  addPair([[-0.14, sideZ], [0.14, sideZ], [-0.62, sideZ], [-0.42, sideZ]]);
  addPair([[-0.14, -sideZ], [0.14, -sideZ], [-0.62, -sideZ], [-0.42, -sideZ]]);
  addPair([[fL - 0.018, oppZ - 0.13], [fL - 0.018, oppZ + 0.13], [-(fL - 0.018), oppZ - 0.13], [-(fL - 0.018), oppZ + 0.13]]);
  g.userData = { isMaritimeTag: true, isTankPlacardRack: true, noCADEdge: true };
  return g;
}

/** Restyles ISO Tank diamond holder to bright brushed aluminum #BCC4CE (ZERO black square backing plate!). */
export function styleIsoTankAluminumHolder(THREE, holderObj) {
  if (!THREE || !holderObj) return;
  const aluMat = new THREE.MeshStandardMaterial({ color: 0xbcc4ce, metalness: 0.78, roughness: 0.34 });
  holderObj.traverse((o) => {
    if (!o.isMesh) return;
    o.material = aluMat;
    o.castShadow = false;
    o.receiveShadow = true;
    o.userData.isAluminumDiamondHolder = true;
  });
}

export function attachTankMountingBracket() {
  // Deprecated legacy black square plate intentionally removed in v5.5 — replaced by full-height white TankPlacardRack!
  return null;
}
