// @purpose: Đo thực tế 4 thanh khóa cửa (Rod #1..#4), ẩn stencil cũ lỗi & vẽ Canvas chuẩn ISO 6346 siêu nét 4 khoang Bay L1/L2/R1/R2 gắn con cánh cửa (+2mm Raycast)
import { buildFullIso6346Profile } from '../core/Iso6346Decoder.js';

const DOOR_STENCIL_TAG = 'Iso6346DoorStencilMesh';

function pickContrastInk(hexColor) {
  const hex = String(hexColor || '#1e40af').replace('#', '');
  const full = hex.length === 3 ? hex.split('').map((c) => c + c).join('') : hex.padEnd(6, '0');
  const r = parseInt(full.slice(0, 2), 16) / 255;
  const g = parseInt(full.slice(2, 4), 16) / 255;
  const b = parseInt(full.slice(4, 6), 16) / 255;
  const toLin = (c) => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
  const lum = 0.2126 * toLin(r) + 0.7152 * toLin(g) + 0.0722 * toLin(b);
  return lum > 0.36 ? '#0f172a' : '#f8fafc';
}

function fmtNum(n) {
  return Math.round(Number(n) || 0).toLocaleString('en-US');
}

/** Measures real locking-rod Z clusters and door outer panel X on a Door_Left/Right_Pivot node */
export function measureDoorPivotHardware(THREE, doorNode, isLeft) {
  const fallback = isLeft
    ? { outerX: 0.012, minY: 0.02, maxY: 2.27, outerRodZ: -0.47, innerRodZ: -0.93, rodHalfW: 0.028, handleY: 0.88, haspZ: -0.75, camBottomY: 0.14 }
    : { outerX: 0.012, minY: 0.02, maxY: 2.27, outerRodZ: 0.47, innerRodZ: 0.93, rodHalfW: 0.028, handleY: 0.88, haspZ: 0.75, camBottomY: 0.14 };
  if (!doorNode) return fallback;

  let panelMaxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  const rodZBuckets = new Map();

  doorNode.traverse((m) => {
    if (!m.isMesh || !m.geometry) return;
    const matName = String(Array.isArray(m.material) ? m.material[0]?.name : m.material?.name || '');
    if (/left_door_stencil|right_door_stencil/i.test(matName)) {
      m.visible = false; // Hide legacy corrupted/clipped GLB stencil primitive (0 black dots!)
      return;
    }
    const pos = m.geometry.attributes?.position;
    if (!pos) return;
    if (/corten_paint|reefer_cladding/i.test(matName)) {
      m.geometry.computeBoundingBox();
      const bb = m.geometry.boundingBox;
      if (bb) {
        if (bb.max.x > panelMaxX) panelMaxX = bb.max.x;
        if (bb.min.y < minY) minY = bb.min.y;
        if (bb.max.y > maxY) maxY = bb.max.y;
      }
    } else if (/dark_steel|galv_steel/i.test(matName)) {
      for (let i = 0; i < pos.count; i++) {
        const y = pos.getY(i);
        const z = pos.getZ(i);
        if (y > 0.35 && y < 2.05 && Math.abs(z) > 0.25 && Math.abs(z) < 1.02) {
          const b = Math.round(z * 50) / 50;
          rodZBuckets.set(b, (rodZBuckets.get(b) || 0) + 1);
        }
      }
    }
  });

  // Extract the two dominant locking-bar Z centers (outer ~0.47, inner ~0.93)
  let outerRodZ = fallback.outerRodZ;
  let innerRodZ = fallback.innerRodZ;
  if (rodZBuckets.size >= 2) {
    const sign = isLeft ? -1 : 1;
    const nearOuter = [...rodZBuckets.entries()].filter(([z]) => sign * z > 0.35 && sign * z < 0.60).sort((a, b) => b[1] - a[1]);
    const nearInner = [...rodZBuckets.entries()].filter(([z]) => sign * z > 0.82 && sign * z < 1.02).sort((a, b) => b[1] - a[1]);
    if (nearOuter.length) outerRodZ = nearOuter[0][0];
    if (nearInner.length) innerRodZ = nearInner[0][0];
  }

  return {
    outerX: Number.isFinite(panelMaxX) ? panelMaxX : fallback.outerX,
    minY: Number.isFinite(minY) ? minY : fallback.minY,
    maxY: Number.isFinite(maxY) ? maxY : fallback.maxY,
    outerRodZ,
    innerRodZ,
    rodHalfW: 0.028,
    handleY: Number.isFinite(minY) ? minY + 0.84 : 0.88,
    haspZ: isLeft ? outerRodZ - 0.28 : outerRodZ + 0.28,
    camBottomY: Number.isFinite(minY) ? minY + 0.12 : 0.14
  };
}

/** Pure geometric layout for all 4 ISO 6346 rear-door bays (0mm overlap with locking rods or text) */
export function computeIsoDoorBayLayout({ leftHw, rightHw, isHighCube = false } = {}) {
  const lh = leftHw || { outerX: 0.012, minY: 0.02, maxY: 2.27, outerRodZ: -0.47, innerRodZ: -0.93, rodHalfW: 0.028 };
  const rh = rightHw || { outerX: 0.012, minY: 0.02, maxY: 2.27, outerRodZ: 0.47, innerRodZ: 0.93, rodHalfW: 0.028 };
  const margin = 0.026; // >= 25mm guaranteed clearance to locking rods
  const doorTop = lh.maxY;

  // Left door local Z goes 0 (hinge) -> -1.079 (center seam)
  const bayL1 = { zMin: lh.outerRodZ + lh.rodHalfW + margin, zMax: -0.04, yMin: lh.minY + 0.06, yMax: doorTop - 0.08 };
  const bayL2 = { zMin: lh.innerRodZ + lh.rodHalfW + margin, zMax: lh.outerRodZ - lh.rodHalfW - margin, yMin: lh.minY + 0.06, yMax: doorTop - 0.08 };

  // Right door local Z goes 0 (hinge) -> +1.079 (center seam)
  const bayR2 = { zMin: 0.045, zMax: rh.outerRodZ - rh.rodHalfW - margin, yMin: rh.minY + 0.06, yMax: doorTop - 0.08 };
  const bayR1 = { zMin: rh.outerRodZ + rh.rodHalfW + margin, zMax: rh.innerRodZ - rh.rodHalfW - margin, yMin: rh.minY + 0.06, yMax: doorTop - 0.08 };

  // Specific clean rectangles (in each door's local Z, Y space)
  const l1CenterZ = (bayL1.zMin + bayL1.zMax) * 0.5;
  const l2CenterZ = (bayL2.zMin + bayL2.zMax) * 0.5;
  const cscRect = { zMin: l1CenterZ - 0.118, zMax: l1CenterZ + 0.118, yMin: lh.minY + 0.18, yMax: lh.minY + 0.45 };
  const imdgRect = { zMin: l2CenterZ - 0.175, zMax: l2CenterZ + 0.175, yMin: lh.minY + 0.92, yMax: lh.minY + 1.27 };
  const idRect = { zMin: bayR2.zMin, zMax: bayR1.zMax, yMin: doorTop - 0.48, yMax: doorTop - 0.14 };
  const weightRect = { zMin: bayR2.zMin, zMax: bayR1.zMax, yMin: doorTop - 1.32, yMax: doorTop - 0.62 };

  return {
    leftHw: lh,
    rightHw: rh,
    isHighCube,
    bayL1, bayL2, bayR1, bayR2,
    cscRect, imdgRect, idRect, weightRect,
    leftRods: [
      { id: 'Rod1', zMin: lh.outerRodZ - lh.rodHalfW, zMax: lh.outerRodZ + lh.rodHalfW },
      { id: 'Rod2', zMin: lh.innerRodZ - lh.rodHalfW, zMax: lh.innerRodZ + lh.rodHalfW }
    ],
    rightRods: [
      { id: 'Rod4', zMin: rh.outerRodZ - rh.rodHalfW, zMax: rh.outerRodZ + rh.rodHalfW },
      { id: 'Rod3', zMin: rh.innerRodZ - rh.rodHalfW, zMax: rh.innerRodZ + rh.rodHalfW }
    ]
  };
}

function drawDoorCanvas(side, { profile, ink, layout, maxAnisotropy = 4, THREE }) {
  if (typeof document === 'undefined') return null;
  const W = 1024;
  const H = 2048;
  const cvs = document.createElement('canvas');
  cvs.width = W;
  cvs.height = H;
  const ctx = cvs.getContext('2d');
  ctx.clearRect(0, 0, W, H);

  const hw = side === 'left' ? layout.leftHw : layout.rightHw;
  const leafW = 1.079;
  const leafH = hw.maxY - hw.minY;
  // Map door local (z, y) -> canvas (u, v) where u=0 is viewer's LEFT edge of that door leaf
  const zToU = (zLocal) => side === 'left'
    ? ((-zLocal) / leafW) * W
    : ((leafW - zLocal) / leafW) * W;
  const yToV = (yLocal) => ((hw.maxY - yLocal) / leafH) * H;
  const pxPerM = H / leafH;

  ctx.fillStyle = ink;
  ctx.strokeStyle = ink;
  ctx.textBaseline = 'middle';

  if (side === 'left') {
    // Bay L1 Top: Neutral White-Label Owner Mark (0% third-party brands!)
    const l1MidU = (zToU(layout.bayL1.zMax) + zToU(layout.bayL1.zMin)) * 0.5;
    const logoV = yToV(hw.maxY - 0.36);
    ctx.textAlign = 'center';
    ctx.font = `900 ${Math.round(0.056 * pxPerM)}px "Segoe UI", Arial, sans-serif`;
    ctx.fillText('MARITIME', l1MidU, logoV);
    ctx.font = `700 ${Math.round(0.038 * pxPerM)}px "Segoe UI", Arial, sans-serif`;
    ctx.fillText('LOGISTICS', l1MidU, logoV + 0.058 * pxPerM);
    ctx.fillRect(l1MidU - 0.14 * pxPerM, logoV + 0.092 * pxPerM, 0.28 * pxPerM, 4);

    // Bay L2 Top: Crisp White-Label Classification Emblem (replaces corrupted black circle!)
    const l2MidU = (zToU(layout.bayL2.zMax) + zToU(layout.bayL2.zMin)) * 0.5;
    const clsV = yToV(hw.maxY - 0.38);
    const rPx = 0.072 * pxPerM;
    ctx.save();
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(l2MidU, clsV, rPx, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(l2MidU, clsV, rPx * 0.80, 0, Math.PI * 2);
    ctx.stroke();
    ctx.font = `800 ${Math.round(0.026 * pxPerM)}px "Segoe UI", Arial, sans-serif`;
    ctx.fillText('INTL CLASS', l2MidU, clsV - 0.015 * pxPerM);
    ctx.font = `700 ${Math.round(0.022 * pxPerM)}px "Segoe UI", Arial, sans-serif`;
    ctx.fillText('ISO 1496', l2MidU, clsV + 0.022 * pxPerM);
    ctx.restore();
  } else {
    // Right door: Bay R1 (left half of right leaf) & Bay R2 (right half of right leaf)
    const r1LeftU = zToU(layout.bayR1.zMax);
    const r1RightU = zToU(layout.bayR1.zMin);
    const r2LeftU = zToU(layout.bayR2.zMax);
    const r2RightU = zToU(layout.bayR2.zMin);
    const idY = hw.maxY - 0.24;
    const sizeY = hw.maxY - 0.40;
    const h100 = Math.round(0.088 * pxPerM); // crisp 100mm-scale ISO 6346 typography
    const h50 = Math.round(0.044 * pxPerM);  // crisp 50mm-scale operational table

    // Bay R1 Top: Owner + Category (ISOU)
    ctx.textAlign = 'right';
    ctx.font = `900 ${h100}px "Consolas", "Arial Narrow", monospace`;
    ctx.fillText(profile.id.prefix4, r1RightU - 10, yToV(idY));

    // Bay R2 Top: 6-digit Serial + Boxed Check Digit (keeping >= 40mm right margin)
    ctx.textAlign = 'left';
    const serialTxt = profile.id.serialNumber;
    const digitTxt = String(profile.id.checkDigit);
    const sU = r2LeftU + 8;
    ctx.font = `900 ${Math.round(h100 * 0.86)}px "Consolas", "Arial Narrow", monospace`;
    ctx.fillText(serialTxt, sU, yToV(idY));
    const sw = ctx.measureText(serialTxt).width;
    const boxW = Math.round(0.068 * pxPerM);
    const boxH = Math.round(0.094 * pxPerM);
    const boxX = Math.min(r2RightU - boxW - 6, sU + sw + 12);
    ctx.lineWidth = 6;
    ctx.strokeRect(boxX, yToV(idY) - boxH * 0.5, boxW, boxH);
    ctx.textAlign = 'center';
    ctx.fillText(digitTxt, boxX + boxW * 0.5, yToV(idY) + 2);

    // Bay R2 Row 2: 4-char ISO Size & Type Code (e.g. 22G1, 45G1)
    ctx.textAlign = 'left';
    ctx.font = `900 ${h100}px "Consolas", "Arial Narrow", monospace`;
    ctx.fillText(profile.sizeType.isoCode, sU, yToV(sizeY));

    // Bay R1 + Bay R2 Operational Ratings Table (perfectly row-aligned!)
    const rows = [
      ['MAX. GROSS', `${fmtNum(profile.ratings.maxGrossKg)} KG`, `${fmtNum(profile.ratings.maxGrossLb)} LB`],
      ['TARE', `${fmtNum(profile.ratings.tareKg)} KG`, `${fmtNum(profile.ratings.tareLb)} LB`],
      ['PAYLOAD', `${fmtNum(profile.ratings.payloadKg)} KG`, `${fmtNum(profile.ratings.payloadLb)} LB`],
      ['CU. CAP.', `${profile.ratings.cubeM3.toFixed(1)} CU.M`, `${fmtNum(profile.ratings.cubeFt3)} CU.FT`]
    ];
    rows.forEach(([lbl, v1, v2], idx) => {
      const yRow = hw.maxY - 0.72 - idx * 0.165;
      ctx.textAlign = 'left';
      ctx.font = `800 ${h50}px "Segoe UI", Arial, sans-serif`;
      ctx.fillText(lbl, r1LeftU + 12, yToV(yRow));
      ctx.font = `800 ${Math.round(h50 * 0.92)}px "Consolas", Arial, monospace`;
      ctx.fillText(v1, r2LeftU + 8, yToV(yRow + 0.028));
      ctx.fillText(v2, r2LeftU + 8, yToV(yRow - 0.032));
    });

    // Bay R2 Lower: High Cube 2.9m / 9'6" Warning Triangle (HC only) + neutral ISO-BUILD stamp
    if (layout.isHighCube) {
      const triU = (r2LeftU + r2RightU) * 0.5;
      const triV = yToV(hw.minY + 0.44);
      const triR = 0.105 * pxPerM;
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(triU, triV - triR);
      ctx.lineTo(triU + triR * 0.95, triV + triR * 0.78);
      ctx.lineTo(triU - triR * 0.95, triV + triR * 0.78);
      ctx.closePath();
      ctx.fillStyle = '#facc15';
      ctx.fill();
      ctx.lineWidth = 10;
      ctx.strokeStyle = '#0f172a';
      ctx.stroke();
      ctx.fillStyle = '#0f172a';
      ctx.textAlign = 'center';
      ctx.font = `900 ${Math.round(0.042 * pxPerM)}px Arial, sans-serif`;
      ctx.fillText('2.9m', triU, triV + 0.008 * pxPerM);
      ctx.font = `900 ${Math.round(0.036 * pxPerM)}px Arial, sans-serif`;
      ctx.fillText("9'6\"", triU, triV + 0.052 * pxPerM);
      ctx.restore();
    }
    ctx.fillStyle = ink;
    ctx.textAlign = 'right';
    ctx.font = `700 ${Math.round(0.026 * pxPerM)}px "Segoe UI", Arial, sans-serif`;
    ctx.fillText('ISO-BUILD · CORTEN', r2RightU - 10, yToV(hw.minY + 0.14));
  }

  const tex = new THREE.CanvasTexture(cvs);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAnisotropy || 4);
  tex.needsUpdate = true;
  return tex;
}

/** Attaches crisp ISO 6346 4-bay door stencils directly onto Door_Left_Pivot & Door_Right_Pivot */
export function applyIsoDoorStencils({ THREE, surfaceRoot, spec, paintHex = '#1e40af', containerId = null, maxAnisotropy = 4 } = {}) {
  if (!THREE || !surfaceRoot || !spec) return null;
  let doorLeft = null;
  let doorRight = null;
  surfaceRoot.traverse((o) => {
    if (!doorLeft && /door_left_pivot/i.test(o.name || '')) doorLeft = o;
    if (!doorRight && /door_right_pivot/i.test(o.name || '')) doorRight = o;
  });
  if (!doorLeft || !doorRight) return null;

  // Clean previous stencil planes before rebuilding
  [doorLeft, doorRight].forEach((d) => {
    const old = d.getObjectByName(DOOR_STENCIL_TAG);
    if (old) {
      d.remove(old);
      old.geometry?.dispose?.();
      old.material?.map?.dispose?.();
      old.material?.dispose?.();
    }
  });

  const leftHw = measureDoorPivotHardware(THREE, doorLeft, true);
  const rightHw = measureDoorPivotHardware(THREE, doorRight, false);
  const profile = buildFullIso6346Profile({ isoCode: spec.isoCode, containerId, spec });
  const layout = computeIsoDoorBayLayout({ leftHw, rightHw, isHighCube: profile.sizeType.isHighCube });
  const ink = pickContrastInk(paintHex);

  const mountLeaf = (doorNode, side, hw) => {
    const tex = drawDoorCanvas(side, { profile, ink, layout, maxAnisotropy, THREE });
    if (!tex) return;
    const leafW = 1.079;
    const leafH = hw.maxY - hw.minY;
    const geo = new THREE.PlaneGeometry(leafW, leafH);
    const mat = new THREE.MeshBasicMaterial({
      map: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.name = DOOR_STENCIL_TAG;
    mesh.rotation.y = Math.PI * 0.5; // Normal faces +X (outward from rear doors)
    mesh.position.set(hw.outerX + 0.0022, (hw.minY + hw.maxY) * 0.5, side === 'left' ? -leafW * 0.5 : leafW * 0.5);
    mesh.renderOrder = 2;
    mesh.userData = { isMaritimeTag: true, isIsoDoorStencil: true, noCADEdge: true };
    doorNode.add(mesh);
  };

  mountLeaf(doorLeft, 'left', leftHw);
  mountLeaf(doorRight, 'right', rightHw);
  surfaceRoot.userData.iso6346Profile = profile;
  surfaceRoot.userData.isoDoorLayout = layout;
  return { profile, layout, doorLeft, doorRight };
}
