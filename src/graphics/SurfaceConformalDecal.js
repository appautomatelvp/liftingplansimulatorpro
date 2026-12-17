// @purpose: Khóa bề mặt 0mm bay (cấm đè cửa sau & IoT Bay L1, dán trực tiếp thân trụ 24×8 & chỏm cầu 12×12 ISO Tank — né vòng inox & gỡ tấm đen!)
import { raycastSurfaceSnap5Point, conformDecalToCylinder, projectDecalOntoDomedSurface } from './CurvedSurfaceDecalHelper.js';
import { stripIsoTankBakedPlacardPlates, collectIsoTankRingAndPostBands, pickClearTankBayX } from './IsoTankDecalBayResolver.js';
export { raycastSurfaceSnap5Point, conformDecalToCylinder, projectDecalOntoDomedSurface };
export function aabbIntersects2D(a, b, pad = 0) {
  if (!a || !b) return false;
  return (a.zMin - pad) < (b.zMax + pad) && (a.zMax + pad) > (b.zMin - pad) && (a.yMin - pad) < (b.yMax + pad) && (a.yMax + pad) > (b.yMin - pad);
}
export function measureIsoTankGeometry(THREE, surfaceRoot, { L = 6.058, W = 2.438, H = 2.591, verticalOrigin = 'bottom' } = {}) {
  const yOff = verticalOrigin === 'center' ? -H * 0.5 : 0;
  const fallback = {
    radiusM: 1.076, cylLengthM: Math.max(3.6, L - 1.2), vesselCenter: { x: 0, y: 1.32 + yOff, z: 0 },
    vesselHalfL: Math.max(2.4, L * 0.5 - 0.14), frameHalfL: L * 0.5, frameHalfW: Math.min(1.219, W * 0.5),
    frameMinY: yOff, frameMaxY: H + yOff, vesselMeshes: [], frameMeshes: [],
    ladderBBox: { xMin: L * 0.5 - 0.35, xMax: L * 0.5 + 0.05, yMin: 0.14 + yOff, yMax: 2.55 + yOff, zMin: -0.28, zMax: 0.96 }
  };
  if (!THREE || !surfaceRoot) return fallback;

  surfaceRoot.updateMatrixWorld(true);
  const invRoot = new THREE.Matrix4().copy(surfaceRoot.matrixWorld).invert();
  const toRoot = new THREE.Matrix4();
  let vesselBox = null, claddingBox = null, frameBox = null, ladderBox = null;
  const vesselMeshes = [], claddingMeshes = [], frameMeshes = [], fittingDarkMeshes = [];

  surfaceRoot.traverse((m) => {
    if (!m.isMesh || !m.geometry) return;
    const matName = String(Array.isArray(m.material) ? m.material[0]?.name : m.material?.name || '');
    const nm = `${m.name || ''} ${matName}`;
    if (/imdg_placard|tank_plate|placard_frame|diamond_frame|placard_holder_old/i.test(nm)) {
      m.visible = false;
      return;
    }
    const parentName = `${m.name || ''} ${m.parent?.name || ''}`;
    m.geometry.computeBoundingBox?.();
    let mb;
    if (m.geometry.boundingBox) {
      toRoot.copy(invRoot).multiply(m.matrixWorld);
      mb = m.geometry.boundingBox.clone().applyMatrix4(toRoot);
    } else {
      mb = new THREE.Box3().setFromObject(m).applyMatrix4(invRoot);
    }
    if (/tank_vessel/i.test(parentName)) {
      vesselBox = vesselBox ? vesselBox.union(mb) : mb.clone();
      vesselMeshes.push(m);
      const isOuterCladding = /reefer_cladding|cladding|tank_shell|paint/i.test(matName)
        || (!/stainless|saddle|collar|ring/i.test(matName) && mb.getSize(new THREE.Vector3()).x > 1.2);
      if (isOuterCladding) {
        claddingBox = claddingBox ? claddingBox.union(mb) : mb.clone();
        claddingMeshes.push(m);
      }
    } else if (/tank_frame/i.test(parentName)) {
      frameBox = frameBox ? frameBox.union(mb) : mb.clone();
      frameMeshes.push(m);
    } else if (/tank_fittings/i.test(parentName) && /galv_steel/i.test(matName)) {
      ladderBox = ladderBox ? ladderBox.union(mb) : mb.clone();
    } else if (/tank_fittings/i.test(parentName) && /dark_steel/i.test(matName)) {
      fittingDarkMeshes.push(m);
    }
  });

  const shellBox = claddingBox || vesselBox;
  const vCenter = shellBox ? shellBox.getCenter(new THREE.Vector3()) : new THREE.Vector3(0, 1.32 + yOff, 0);
  const vSize = shellBox ? shellBox.getSize(new THREE.Vector3()) : new THREE.Vector3(Math.max(4.8, L - 0.3), 2.152, 2.152);
  const radiusM = Math.max(0.60, Math.min(vSize.y, vSize.z) * 0.5);
  const vesselHalfL = shellBox ? Math.max(Math.abs(shellBox.min.x), Math.abs(shellBox.max.x)) : fallback.vesselHalfL;
  const fMin = frameBox ? frameBox.min : new THREE.Vector3(-L * 0.5, yOff, -W * 0.5);
  const fMax = frameBox ? frameBox.max : new THREE.Vector3(L * 0.5, H + yOff, W * 0.5);
  const frameHalfL = +Math.max(Math.abs(fMin.x), Math.abs(fMax.x)).toFixed(4);
  const frameHalfW = +Math.min(1.219, Math.max(Math.abs(fMin.z), Math.abs(fMax.z))).toFixed(4);
  const frameBounds = { frameHalfL, frameHalfW, frameMinY: +fMin.y.toFixed(4), frameMaxY: +fMax.y.toFixed(4) };
  for (const fm of fittingDarkMeshes) stripIsoTankBakedPlacardPlates(THREE, fm, invRoot, frameBounds);
  const blockedSideXBands = collectIsoTankRingAndPostBands(THREE, vesselMeshes, frameMeshes, invRoot, { radiusM, frameHalfL, midY: vCenter.y });
  const lad = ladderBox
    ? { xMin: Math.max(fMax.x - 0.45, ladderBox.min.x), xMax: fMax.x + 0.04, yMin: ladderBox.min.y, yMax: ladderBox.max.y, zMin: Math.max(-0.35, ladderBox.min.z), zMax: Math.min(1.08, ladderBox.max.z) }
    : fallback.ladderBBox;

  return {
    radiusM: +radiusM.toFixed(4),
    cylLengthM: +Math.max(2.6, vSize.x - radiusM * 0.9).toFixed(4),
    vesselCenter: { x: +vCenter.x.toFixed(4), y: +vCenter.y.toFixed(4), z: +vCenter.z.toFixed(4) },
    vesselHalfL: +vesselHalfL.toFixed(4),
    ...frameBounds,
    vesselMeshes, claddingMeshes: claddingMeshes.length ? claddingMeshes : vesselMeshes, frameMeshes, blockedSideXBands, ladderBBox: lad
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
  if (item.id === 'device_3d_iot_smart_tracker') {
    const zMid = (layout.bayL1.zMin + layout.bayL1.zMax) * 0.5;
    const yMid = Math.max(layout.cscRect.yMax + 0.24, layout.bayL1.yMax - 0.56);
    return {
      parentNode: doorLeft, localPos: [xLeft + 0.002, yMid, zMid], localRotY: Math.PI * 0.5, scale: 0.88,
      rect2D: { zMin: zMid - 0.045, zMax: zMid + 0.045, yMin: yMid - 0.06, yMax: yMid + 0.06 }
    };
  }
  if (item.category === '01_imdg_placards' || item.category === '02_imdg_subsidiary_marks') {
    const r = layout.imdgRect;
    const isOrange = item.id.includes('orange_panel');
    const yPos = isOrange ? r.yMin - 0.14 : (r.yMin + r.yMax) * 0.5;
    return {
      parentNode: doorLeft, localPos: [layout.leftHw.outerX + 0.0045, yPos, (r.zMin + r.zMax) * 0.5],
      localRotY: Math.PI * 0.5, scale: isOrange ? 0.88 : 0.92, rect2D: r, swappable: true
    };
  }
  if (item.id === 'decal_high_cube_29m') return { skip: true };
  if (item.id === 'seal_3d_iso17712_bolt' || item.id === 'seal_3d_cable_seal' || item.id.startsWith('tag_3d_')) {
    return { doorRightHardware: true, doorRight, rightHw: layout.rightHw };
  }
  return null;
}

/**
 * Resolves v5.6 ISO Tank placements DIRECTLY onto curved Tank_Vessel barrel (24x8),
 * domed end heads (12x12 raycast >= 140mm clear of ladder), and existing Tank_Frame steel beams (<=3mm).
 * ZERO synthetic TankPlacardRack struts & ZERO floating outer-frame holders!
 */
export function resolveIsoTankPlacement({ item, slot, tankGeo }) {
  if (!tankGeo || !item || !slot) return null;
  // v5.6: Eliminate floating outer-frame aluminum holders; decals wrap directly onto Tank_Vessel!
  if (item.id.includes('holder_iso_tank') || item.category === '05_terminal_tags_and_seals_3d') {
    return { skip: true, reason: 'v56_barrel_direct_wrap' };
  }

  const nx = slot.normal?.[0] || 0, nz = slot.normal?.[2] || 0;
  const fL = tankGeo.frameHalfL;
  const midY = tankGeo.vesselCenter.y, vZ = tankGeo.vesselCenter.z || 0;
  const R = tankGeo.radiusM;
  const lad = tankGeo.ladderBBox;
  // Opposite side of ladder on domed head, keeping >= 140mm clear of ladderBBox AND inside dome radius
  const clearOppZ = lad.zMax > 0.20 ? Math.max(-0.62, Math.min(-0.52, lad.zMin - 0.34)) : Math.min(0.62, Math.max(0.52, lad.zMax + 0.34));

  // 1. Electrical danger triangle (115mm) directly on existing rear corner post of Tank_Frame (|Z| <= 1.219m)
  if (item.id === 'decal_electrical_danger') {
    const halfTri = 0.058;
    const postZ = Math.min(1.219 - halfTri - 0.012, Math.max(lad.zMax + 0.08, 1.06));
    return { pos: [fL + 0.0025, tankGeo.frameMinY + 1.15, postZ], normal: [1, 0, 0], scale: 115 / 150, snapToFrameBeam: true, maxOuterZ: +(postZ + halfTri).toFixed(4) };
  }
  // 2. Pressure Data Plate, CSC Plate & ACEP decal directly on existing bottom steel crossbeam of Tank_Frame (<=3mm raycast)
  if (item.id === 'plate_iso_tank_data' || item.id === 'plate_csc_combined' || item.id === 'decal_acep_pes_inspection') {
    const isCsc = item.id === 'plate_csc_combined', isAcep = item.id === 'decal_acep_pes_inspection';
    const plateZ = (isCsc || isAcep) ? Math.max(-0.98, clearOppZ - 0.28) : clearOppZ;
    const plateY = tankGeo.frameMinY + (isAcep ? 0.225 : 0.145);
    return { pos: [fL + 0.0025, plateY, plateZ], normal: [1, 0, 0], scale: isCsc ? 0.72 : (isAcep ? 0.80 : 0.85), snapToFrameBeam: true };
  }
  // 3. Side Decals (±Z): wrap conformally (24x8) DIRECTLY onto unobstructed Tank_Vessel barrel bay (0% stainless ring overlap!)
  if (Math.abs(nz) > 0.7) {
    const signZ = nz >= 0 ? 1 : -1;
    const isOrange = item.id.includes('orange_panel');
    const isSub = /foodstuffs|elevated_temperature|marine_pollutant/i.test(item.id);
    const role = isOrange ? 'orange' : (isSub ? 'sub' : 'primary');
    const xPos = pickClearTankBayX({ role, tankGeo, widthM: isOrange ? 0.34 : 0.32 });
    return {
      pos: [xPos, midY, vZ + signZ * (R + 0.0025)],
      normal: [0, 0, signZ],
      conformalCylinder: true,
      segsU: 24,
      segsV: 8,
      swappable: item.category === '01_imdg_placards' || item.category === '02_imdg_subsidiary_marks'
    };
  }
  // 4. End Head Decals (±X): ONLY primary IMDG placard & orange UN panel project onto Tank_Vessel domed end head!
  if (Math.abs(nx) > 0.7) {
    const signX = nx >= 0 ? 1 : -1;
    const isOrange = item.id.includes('orange_panel');
    if (!isOrange && item.category !== '01_imdg_placards') return { skip: true, reason: 'dome_primary_only' };
    const yPos = isOrange ? midY - 0.24 : midY + 0.10;
    const domeApproxX = signX * (Math.min(fL - 0.12, tankGeo.vesselHalfL || (fL - 0.16)));
    return {
      pos: [domeApproxX, yPos, clearOppZ],
      normal: [signX, 0, 0],
      conformalDome: true,
      segsU: 12,
      segsV: 12,
      swappable: item.category === '01_imdg_placards' || item.category === '02_imdg_subsidiary_marks'
    };
  }
  return null;
}

export const buildIsoTankPlacardRacks = () => null;
export const attachTankMountingBracket = () => null;

export function inspectBakedContainerMarkings(surfaceRoot) {
  const res = { hasBakedHcTri: false, hasBakedHcTape: false, hasBakedEmptyLift: false, hasBakedFrontStencil: false, hiddenLegacyCsc: 0, liftedValleyMeshes: 0 };
  if (!surfaceRoot) return res;
  surfaceRoot.traverse((o) => {
    if (!o.isMesh || !o.visible) return;
    const matList = (Array.isArray(o.material) ? o.material : [o.material]).filter((m) => m && m.visible !== false);
    if (!matList.length) return;
    const sig = `${o.name || ''} ${matList.map((m) => m?.name || '').join(' ')}`;
    if (/hc_tri|hc_triangle|hc_albedo/i.test(sig)) res.hasBakedHcTri = true;
    if (/retro_hc_tape|hc_tape/i.test(sig)) res.hasBakedHcTape = true;
    if (/empty_lift_rail|empty_lift|beam_marking|beam_swl|beam_id|beam_wt/i.test(sig)) res.hasBakedEmptyLift = true;
    if (/front_stencil|fr_id_block|fr_wt_block|front_iso/i.test(sig)) {
      res.hasBakedFrontStencil = true;
      if (!Array.isArray(o.material) && !/corten_paint|reefer_cladding|dark_steel/i.test(o.material?.name || '') && !o.userData._v98FrontLifted) {
        o.position.x -= 0.005; o.updateMatrix?.(); o.userData._v98FrontLifted = true;
      }
      matList.forEach((m) => { if (m && /front_stencil|fr_id_block|fr_wt_block|front_iso/i.test(m.name || '')) { m.polygonOffset = true; m.polygonOffsetFactor = -4; m.polygonOffsetUnits = -4; m.depthWrite = false; } });
    }
    if (/static_csc|baked_csc|csc_plate_old/i.test(sig) && !o.userData?.isMaritimeTag) { o.visible = false; res.hiddenLegacyCsc++; }
    if (/vert_id_valley|vert_iso_valley/i.test(sig)) {
      if (!o.userData._v55ValleyLifted) {
        o.geometry?.computeBoundingBox?.();
        const cz = o.geometry?.boundingBox ? (o.geometry.boundingBox.min.z + o.geometry.boundingBox.max.z) * 0.5 : (o.position?.z || 0);
        o.position.z += (cz >= 0 ? 1 : -1) * 0.004; o.updateMatrix?.(); o.userData._v55ValleyLifted = true;
      }
      matList.forEach((m) => { if (m && /vert_id_valley|vert_iso_valley|roof_stencil/i.test(m.name || '')) { m.polygonOffset = true; m.polygonOffsetFactor = -3; m.polygonOffsetUnits = -3; m.depthWrite = false; } });
      res.liftedValleyMeshes++;
    }
  });
  return res;
}
export function filterDeduplicatedPlacements(placements = [], bakedInfo = {}) {
  const seen = new Set(), faceRects = new Map();
  return placements.filter((p) => {
    const id = p?.item?.id || '', face = p?.slot?.face || '', isFront = face === '-X' || (p?.slot?.normal?.[0] ?? 0) < -0.75;
    if ((bakedInfo.hasBakedEmptyLift && id === 'decal_forklift_empty_only') || (bakedInfo.hasBakedHcTri && id === 'decal_high_cube_29m' && (face === '+Z' || face === '-Z')) || (bakedInfo.hasBakedHcTape && id === 'decal_high_cube_tape' && (face === '+Z' || face === '-Z')) || (bakedInfo.hasBakedFrontStencil && isFront && !/imdg|orange_panel|csc/i.test(id))) return false;
    const key = `${id}|${p?.slot?.slotId || face}`;
    if (seen.has(key)) return false;
    const pos = p?.slot?.pos;
    if (Array.isArray(pos) && pos.length >= 3) {
      const faceKey = face || `${Math.round(p?.slot?.normal?.[0] || 0)},${Math.round(p?.slot?.normal?.[2] || 0)}`, u = Math.abs(p?.slot?.normal?.[0] || 0) > 0.7 ? pos[2] : pos[0];
      const hw = (Number(p?.item?.dimensions_m?.width_m) || 0.25) * 0.5, hh = (Number(p?.item?.dimensions_m?.height_m) || 0.25) * 0.5;
      const rect = { zMin: u - hw, zMax: u + hw, yMin: pos[1] - hh, yMax: pos[1] + hh }, prev = faceRects.get(faceKey) || [];
      if (prev.some((r) => aabbIntersects2D(rect, r, 0.015))) return false;
      prev.push(rect); faceRects.set(faceKey, prev);
    }
    seen.add(key); return true;
  });
}
