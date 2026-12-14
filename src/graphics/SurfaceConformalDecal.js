// @purpose: Khóa bề mặt 0mm bay (cấm chồng đè cửa sau 4 khoang, đo Tank_Vessel/Tank_Frame/ladderBBox trên ISO Tank, chân giá thép nối khung & uốn cong trụ 16×4)
import { raycastSurfaceSnap5Point, conformDecalToCylinder } from './CurvedSurfaceDecalHelper.js';

export { raycastSurfaceSnap5Point, conformDecalToCylinder };

export function aabbIntersects2D(a, b, pad = 0) {
  if (!a || !b) return false;
  return (a.zMin - pad) < (b.zMax + pad)
    && (a.zMax + pad) > (b.zMin - pad)
    && (a.yMin - pad) < (b.yMax + pad)
    && (a.yMax + pad) > (b.yMin - pad);
}

/** Hides legacy static ISO Tank placards trapped behind the ladder and measures real Vessel, Frame & Ladder AABB */
export function measureIsoTankGeometry(THREE, surfaceRoot, { L = 6.058, W = 2.438, H = 2.591, verticalOrigin = 'bottom' } = {}) {
  const yOff = verticalOrigin === 'center' ? -H * 0.5 : 0;
  const fallback = {
    radiusM: 1.076,
    vesselCenter: { x: 0, y: 1.32 + yOff, z: 0 },
    frameHalfL: L * 0.5,
    frameHalfW: W * 0.5,
    frameMinY: yOff,
    frameMaxY: H + yOff,
    ladderBBox: { xMin: L * 0.5 - 0.35, xMax: L * 0.5 + 0.05, yMin: 0.14 + yOff, yMax: 2.55 + yOff, zMin: -0.28, zMax: 0.96 }
  };
  if (!THREE || !surfaceRoot) return fallback;

  surfaceRoot.updateMatrixWorld(true);
  const invRoot = new THREE.Matrix4().copy(surfaceRoot.matrixWorld).invert();
  let vesselBox = null;
  let frameBox = null;
  let ladderBox = null;

  surfaceRoot.traverse((m) => {
    if (!m.isMesh || !m.geometry) return;
    const matName = String(Array.isArray(m.material) ? m.material[0]?.name : m.material?.name || '');
    // Hide legacy baked ISO Tank placards/plates that get trapped behind the rear ladder
    if (/imdg_placard|tank_plate/i.test(matName)) {
      m.visible = false;
      return;
    }
    const parentName = `${m.name || ''} ${m.parent?.name || ''}`;
    const mb = new THREE.Box3().setFromObject(m).applyMatrix4(invRoot);
    if (/tank_vessel/i.test(parentName)) {
      vesselBox = vesselBox ? vesselBox.union(mb) : mb.clone();
    } else if (/tank_frame/i.test(parentName)) {
      frameBox = frameBox ? frameBox.union(mb) : mb.clone();
    } else if (/tank_fittings/i.test(parentName) && /galv_steel/i.test(matName)) {
      // Rear vertical climbing ladder in Tank_Fittings (galv_steel near +X end)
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
    frameHalfW: +Math.max(Math.abs(fMin.z), Math.abs(fMax.z)).toFixed(4),
    frameMinY: +fMin.y.toFixed(4),
    frameMaxY: +fMax.y.toFixed(4),
    ladderBBox: lad
  };
}

/** Resolves 0mm-overlap rear-door placement directly on Door_Left_Pivot or Door_Right_Pivot */
export function resolveRearDoorMount({ item, slot, doorInfo }) {
  if (!doorInfo || !item || !slot) return null;
  const isRear = slot.face === 'rear' || (Array.isArray(slot.normal) && slot.normal[0] > 0.75);
  if (!isRear) return null;

  const { layout, doorLeft, doorRight } = doorInfo;
  const xLeft = layout.leftHw.outerX + 0.003;

  // 1. CSC Safety Plate -> cleanly centered inside Bay L1 (>=25mm clear of Rod #1)
  if (item.id === 'plate_csc_combined') {
    const r = layout.cscRect;
    return {
      parentNode: doorLeft,
      localPos: [xLeft, (r.yMin + r.yMax) * 0.5, (r.zMin + r.zMax) * 0.5],
      localRotY: Math.PI * 0.5,
      scale: 0.96,
      rect2D: r
    };
  }
  // 2. ACEP/PES inspection strip -> directly above CSC plate inside Bay L1
  if (item.id === 'decal_acep_pes_inspection') {
    const r = layout.cscRect;
    return {
      parentNode: doorLeft,
      localPos: [xLeft, r.yMax + 0.055, (r.zMin + r.zMax) * 0.5],
      localRotY: Math.PI * 0.5,
      scale: 0.92
    };
  }
  // 3. Rear IMDG Placard / Subsidiary Mark -> centered inside Bay L2 (between Rod #1 & Rod #2, 0mm overlap!)
  if (item.category === '01_imdg_placards' || item.category === '02_imdg_subsidiary_marks') {
    const r = layout.imdgRect;
    const isOrange = item.id.includes('orange_panel');
    const yPos = isOrange ? r.yMin - 0.14 : (r.yMin + r.yMax) * 0.5;
    return {
      parentNode: doorLeft,
      localPos: [xLeft + 0.001, yPos, (r.zMin + r.zMax) * 0.5],
      localRotY: Math.PI * 0.5,
      scale: isOrange ? 0.88 : 0.92,
      rect2D: r,
      swappable: true
    };
  }
  // 4. High Cube 2.9m triangle already crisply rendered in Bay R2 by IsoDoorStencilRenderer -> skip duplicate rear mesh
  if (item.id === 'decal_high_cube_29m') {
    return { skip: true };
  }
  // 5. Rear seal / hanging tag handled on Door_Right_Pivot Rod #3
  if (item.id === 'seal_3d_iso17712_bolt' || item.id === 'seal_3d_cable_seal' || item.id.startsWith('tag_3d_')) {
    return { doorRightHardware: true, doorRight, rightHw: layout.rightHw };
  }
  return null;
}

/** Resolves ISO Tank 0mm-floating, ladder-clear (>=120mm) & conformal barrel placements */
export function resolveIsoTankPlacement({ item, slot, tankGeo }) {
  if (!tankGeo || !item || !slot) return null;
  const nx = slot.normal?.[0] || 0;
  const nz = slot.normal?.[2] || 0;
  const fL = tankGeo.frameHalfL;
  const fW = tankGeo.frameHalfW;
  const midY = tankGeo.vesselCenter.y;
  const lad = tankGeo.ladderBBox;

  // Choose clean Z side strictly opposite the rear ladder (>= 140 mm outside ladderBBox!)
  const clearOppositeZ = lad.zMax > 0.25 ? Math.min(-0.62, lad.zMin - 0.34) : Math.max(0.62, lad.zMax + 0.34);

  // Barrel-wrapped conformal decals (FOODSTUFFS ONLY, Elevated Temp, etc.) -> hug Tank_Vessel at R + 2.5mm
  if (/foodstuffs|elevated_temperature/i.test(item.id) && Math.abs(nz) > 0.7) {
    const signZ = nz >= 0 ? 1 : -1;
    return {
      pos: [0, midY, signZ * (tankGeo.radiusM + 0.0025)],
      normal: [0, 0, signZ],
      conformalCylinder: true,
      swappable: item.category === '02_imdg_subsidiary_marks',
      needsBracket: false
    };
  }

  // Electrical warning triangle -> compact on vertical outer frame post beside ladder foot (Y ≈ 1.15m)
  if (item.id === 'decal_electrical_danger') {
    const postZ = Math.min(fW - 0.08, Math.max(lad.zMax + 0.14, fW - 0.12));
    return {
      pos: [fL + 0.0025, tankGeo.frameMinY + 1.15, postZ],
      normal: [1, 0, 0],
      scale: 0.78,
      needsBracket: false
    };
  }

  // Pressure data plate -> lower rear frame strictly opposite ladder (>= 140mm clear of ladder!)
  if (item.id === 'plate_iso_tank_data' || item.id === 'plate_csc_combined') {
    return {
      pos: [fL + 0.003, tankGeo.frameMinY + 0.56, clearOppositeZ],
      normal: [1, 0, 0],
      scale: 0.92,
      needsBracket: true
    };
  }

  // Side holders, IMDG placards & Orange UN panels -> welded to side Tank_Frame diagonal/horizontal rail
  if (Math.abs(nz) > 0.7) {
    const signZ = nz >= 0 ? 1 : -1;
    const isHolder = item.id.includes('holder_iso_tank');
    const isOrange = item.id.includes('orange_panel');
    const xPos = isOrange ? -0.58 : 0.0;
    const zPos = signZ * (fW + (isHolder ? 0.0015 : 0.0045));
    return {
      pos: [xPos, midY - 0.08, zPos],
      normal: [0, 0, signZ],
      needsBracket: isHolder || isOrange,
      swappable: !isHolder
    };
  }

  // Front & Rear holders, IMDG placards & Orange UN panels -> strictly opposite rear ladder (>= 140mm clearance!)
  if (Math.abs(nx) > 0.7) {
    const signX = nx >= 0 ? 1 : -1;
    const isHolder = item.id.includes('holder_iso_tank');
    const isOrange = item.id.includes('orange_panel');
    const yPos = isOrange ? midY - 0.34 : midY + 0.04;
    const xPos = signX * (fL + (isHolder ? 0.0015 : 0.0045));
    return {
      pos: [xPos, yPos, clearOppositeZ],
      normal: [signX, 0, 0],
      needsBracket: isHolder || isOrange,
      swappable: !isHolder
    };
  }
  return null;
}

/** Adds a compact 3D structural steel weld bracket behind an ISO Tank holder so it connects solidly to Tank_Frame */
export function attachTankMountingBracket(THREE, tagObj, { width = 0.34, height = 0.34 } = {}) {
  if (!THREE || !tagObj) return;
  const mat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.65, roughness: 0.45 });
  const plate = new THREE.Mesh(new THREE.BoxGeometry(width, height, 0.012), mat);
  plate.position.set(0, 0, -0.008);
  plate.castShadow = false;
  plate.receiveShadow = true;
  plate.userData = { isMaritimeTag: true, noCADEdge: true };
  tagObj.add(plate);
}
