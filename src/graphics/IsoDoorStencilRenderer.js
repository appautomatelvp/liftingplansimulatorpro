// @purpose: Vẽ Canvas chuẩn ISO 6346 độ phân giải 1024×2048 cho 4 khoang Bay L1/L2/R1/R2 gắn con cánh cửa (lề phải >=55mm chống cắt Check Digit, WCAG 2.1)
import { buildFullIso6346Profile } from '../core/Iso6346Decoder.js';
import { hasRearDoorsForStencils, isHighCubeEligibleIsoSpec, hasEnclosedCubicCapacity } from '../core/IsoMarkingEligibilityPolicy.js';
import { measureDoorPivotHardware, computeIsoDoorBayLayout } from './IsoDoorGeometryLayout.js';

export { measureDoorPivotHardware, computeIsoDoorBayLayout };
const DOOR_STENCIL_TAG = 'Iso6346DoorStencilMesh';
const MAX_DOOR_STENCIL_CACHE = 16;
const _doorStencilTexCache = new Map();
export const CHECK_DIGIT_RIGHT_MARGIN_M = 0.056; // >= 55 mm guaranteed clearance before right door gasket!

function touchDoorStencilCache(key, tex) {
  _doorStencilTexCache.delete(key);
  _doorStencilTexCache.set(key, tex);
  while (_doorStencilTexCache.size > MAX_DOOR_STENCIL_CACHE) {
    const oldestKey = _doorStencilTexCache.keys().next().value;
    const oldestTex = _doorStencilTexCache.get(oldestKey);
    _doorStencilTexCache.delete(oldestKey);
    oldestTex?.dispose?.();
  }
}

function pickContrastInk(hexColor) {
  const hex = String(hexColor || '#1e40af').replace('#', '');
  const full = hex.length === 3 ? hex.split('').map((c) => c + c).join('') : hex.padEnd(6, '0');
  const toLin = (c) => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
  const r = toLin(parseInt(full.slice(0, 2), 16) / 255);
  const g = toLin(parseInt(full.slice(2, 4), 16) / 255);
  const b = toLin(parseInt(full.slice(4, 6), 16) / 255);
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) > 0.36 ? '#0f172a' : '#f8fafc';
}

const fmtNum = (n) => Math.round(Number(n) || 0).toLocaleString('en-US');

/** Computes exact auto-fit horizontal layout for 6-digit serial + [Check Digit] inside Bay R2 (>=55mm right margin). */
export function computeBayR2SerialBoxMetrics({ bayR2, leafW = 1.079, canvasW = 1024 } = {}) {
  const safeRightZ = Math.max(CHECK_DIGIT_RIGHT_MARGIN_M, Number(bayR2?.zMin) || CHECK_DIGIT_RIGHT_MARGIN_M);
  const safeLeftZ = Math.max(safeRightZ + 0.24, Number(bayR2?.zMax) || 0.416);
  const zToU = (zLocal) => ((leafW - zLocal) / leafW) * canvasW;
  const r2LeftU = zToU(safeLeftZ);
  const r2RightU = zToU(safeRightZ);
  const availWidthPx = Math.max(120, r2RightU - r2LeftU - 12);
  return {
    safeRightZ: +safeRightZ.toFixed(4),
    safeLeftZ: +safeLeftZ.toFixed(4),
    rightMarginM: +safeRightZ.toFixed(4),
    r2LeftU,
    r2RightU,
    availWidthPx
  };
}

function drawDoorCanvas(side, { profile, ink, layout, maxAnisotropy = 16, THREE }) {
  if (typeof document === 'undefined') return null;
  const aniso = Math.min(16, maxAnisotropy || 16);
  const fullId = profile?.id?.fullCode || `${profile?.id?.prefix4 || ''}${profile?.id?.serialNumber || ''}${profile?.id?.checkDigit ?? ''}`;
  const cacheKey = `${side}|${fullId}|${profile?.sizeType?.isoCode || ''}|${ink}|${layout?.isHighCube ? 1 : 0}|${aniso}`;
  const cached = _doorStencilTexCache.get(cacheKey);
  if (cached) {
    touchDoorStencilCache(cacheKey, cached);
    return cached;
  }
  const W = 1024, H = 2048;
  const cvs = document.createElement('canvas');
  cvs.width = W; cvs.height = H;
  const ctx = cvs.getContext('2d');
  ctx.clearRect(0, 0, W, H);

  const hw = side === 'left' ? layout.leftHw : layout.rightHw;
  const leafW = 1.079, leafH = hw.maxY - hw.minY;
  const zToU = (zLocal) => (side === 'left' ? ((-zLocal) / leafW) * W : ((leafW - zLocal) / leafW) * W);
  const yToV = (yLocal) => ((hw.maxY - yLocal) / leafH) * H;
  const pxPerM = H / leafH;

  ctx.fillStyle = ink; ctx.strokeStyle = ink; ctx.textBaseline = 'middle';

  if (side === 'left') {
    const l1MidU = (zToU(layout.bayL1.zMax) + zToU(layout.bayL1.zMin)) * 0.5;
    const logoV = yToV(hw.maxY - 0.36);
    ctx.textAlign = 'center';
    ctx.font = `900 ${Math.round(0.056 * pxPerM)}px "Segoe UI", Arial, sans-serif`;
    ctx.fillText('MARITIME', l1MidU, logoV);
    ctx.font = `700 ${Math.round(0.038 * pxPerM)}px "Segoe UI", Arial, sans-serif`;
    ctx.fillText('LOGISTICS', l1MidU, logoV + 0.058 * pxPerM);
    ctx.fillRect(l1MidU - 0.14 * pxPerM, logoV + 0.092 * pxPerM, 0.28 * pxPerM, 4);

    const l2MidU = (zToU(layout.bayL2.zMax) + zToU(layout.bayL2.zMin)) * 0.5;
    const clsV = yToV(hw.maxY - 0.38);
    const rPx = 0.072 * pxPerM;
    ctx.save();
    ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(l2MidU, clsV, rPx, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(l2MidU, clsV, rPx * 0.80, 0, Math.PI * 2); ctx.stroke();
    ctx.font = `800 ${Math.round(0.026 * pxPerM)}px "Segoe UI", Arial, sans-serif`;
    ctx.fillText('INTL CLASS', l2MidU, clsV - 0.015 * pxPerM);
    ctx.font = `700 ${Math.round(0.022 * pxPerM)}px "Segoe UI", Arial, sans-serif`;
    ctx.fillText('ISO 1496', l2MidU, clsV + 0.022 * pxPerM);
    ctx.restore();
  } else {
    const r1LeftU = zToU(layout.bayR1.zMax);
    const r1RightU = zToU(layout.bayR1.zMin);
    const r2m = computeBayR2SerialBoxMetrics({ bayR2: layout.bayR2, leafW, canvasW: W });
    const idY = hw.maxY - 0.24;
    const sizeY = hw.maxY - 0.40;
    const h100 = Math.round(0.088 * pxPerM);
    const h50 = Math.round(0.044 * pxPerM);

    ctx.textAlign = 'right';
    ctx.font = `900 ${h100}px "JetBrains Mono", "Be Vietnam Pro", "Segoe UI", monospace`;
    ctx.fillText(profile.id.prefix4, r1RightU - 10, yToV(idY));

    // Auto-fit 6-digit serial + [Check Digit] strictly inside Bay R2 keeping >=55mm right gasket margin!
    const serialTxt = profile.id.serialNumber;
    const sU = r2m.r2LeftU + 6;
    let fontPx = Math.round(h100 * 0.84);
    let boxW = Math.round(0.062 * pxPerM);
    const gapPx = 10;
    ctx.font = `900 ${fontPx}px "JetBrains Mono", "Be Vietnam Pro", "Segoe UI", monospace`;
    let sw = ctx.measureText(serialTxt).width;
    const maxSpan = Math.max(100, r2m.r2RightU - sU);
    if (sw + gapPx + boxW > maxSpan) {
      const ratio = maxSpan / (sw + gapPx + boxW);
      fontPx = Math.max(28, Math.floor(fontPx * ratio));
      boxW = Math.max(36, Math.floor(boxW * ratio));
      ctx.font = `900 ${fontPx}px "JetBrains Mono", "Be Vietnam Pro", "Segoe UI", monospace`;
      sw = ctx.measureText(serialTxt).width;
    }
    ctx.textAlign = 'left';
    ctx.fillText(serialTxt, sU, yToV(idY));
    const boxH = Math.round(fontPx * 1.18);
    const boxX = Math.min(r2m.r2RightU - boxW, sU + sw + gapPx);
    ctx.lineWidth = 6; ctx.strokeRect(boxX, yToV(idY) - boxH * 0.5, boxW, boxH);
    ctx.textAlign = 'center';
    ctx.fillText(String(profile.id.checkDigit), boxX + boxW * 0.5, yToV(idY) + 2);

    ctx.textAlign = 'left';
    ctx.font = `900 ${Math.round(h100 * 0.94)}px "JetBrains Mono", "Be Vietnam Pro", "Segoe UI", monospace`;
    ctx.fillText(profile.sizeType.isoCode, sU, yToV(sizeY));

    const showCube = hasEnclosedCubicCapacity(profile.spec);
    const rows = [
      ['MAX. GROSS', `${fmtNum(profile.ratings.maxGrossKg)} KG`, `${fmtNum(profile.ratings.maxGrossLb)} LB`],
      ['TARE', `${fmtNum(profile.ratings.tareKg)} KG`, `${fmtNum(profile.ratings.tareLb)} LB`],
      ['PAYLOAD', `${fmtNum(profile.ratings.payloadKg)} KG`, `${fmtNum(profile.ratings.payloadLb)} LB`],
      ['CU. CAP.', showCube ? `${profile.ratings.cubeM3.toFixed(1)} CU.M` : '—', showCube ? `${fmtNum(profile.ratings.cubeFt3)} CU.FT` : '']
    ];
    rows.forEach(([lbl, v1, v2], idx) => {
      const yRow = hw.maxY - 0.72 - idx * 0.165;
      ctx.textAlign = 'left';
      ctx.font = `800 ${h50}px "Segoe UI", Arial, sans-serif`;
      ctx.fillText(lbl, r1LeftU + 12, yToV(yRow));
      ctx.font = `800 ${Math.round(h50 * 0.90)}px "JetBrains Mono", "Be Vietnam Pro", "Segoe UI", monospace`;
      ctx.fillText(v1, sU, yToV(yRow + 0.028));
      ctx.fillText(v2, sU, yToV(yRow - 0.032));
    });

    if (layout.isHighCube) {
      const triU = (r2m.r2LeftU + r2m.r2RightU) * 0.5;
      const triV = yToV(hw.minY + 0.44);
      const triR = 0.102 * pxPerM;
      ctx.save();
      ctx.beginPath(); ctx.moveTo(triU, triV - triR); ctx.lineTo(triU + triR * 0.95, triV + triR * 0.78); ctx.lineTo(triU - triR * 0.95, triV + triR * 0.78); ctx.closePath();
      ctx.fillStyle = '#facc15'; ctx.fill();
      ctx.lineWidth = 10; ctx.strokeStyle = '#0f172a'; ctx.stroke();
      ctx.fillStyle = '#0f172a'; ctx.textAlign = 'center';
      ctx.font = `900 ${Math.round(0.040 * pxPerM)}px Arial, sans-serif`; ctx.fillText('2.9m', triU, triV + 0.008 * pxPerM);
      ctx.font = `900 ${Math.round(0.034 * pxPerM)}px Arial, sans-serif`; ctx.fillText("9'6\"", triU, triV + 0.050 * pxPerM);
      ctx.restore();
    }
    ctx.fillStyle = ink; ctx.textAlign = 'right';
    ctx.font = `700 ${Math.round(0.024 * pxPerM)}px "Segoe UI", Arial, sans-serif`;
    ctx.fillText('ISO-BUILD · CORTEN', r2m.r2RightU, yToV(hw.minY + 0.14));
  }

  const tex = new THREE.CanvasTexture(cvs);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = aniso;
  tex.needsUpdate = true;
  tex.userData = { ...(tex.userData || {}), isCachedDoorStencil: true };
  touchDoorStencilCache(cacheKey, tex);
  return tex;
}

export function applyIsoDoorStencils({ THREE, surfaceRoot, spec, paintHex = '#1e40af', containerId = null, maxAnisotropy = 4 } = {}) {
  if (!THREE || !surfaceRoot || !spec || !hasRearDoorsForStencils(spec)) return null;
  let doorLeft = null, doorRight = null;
  surfaceRoot.traverse((o) => {
    if (!doorLeft && /door_left_pivot/i.test(o.name || '')) doorLeft = o;
    if (!doorRight && /door_right_pivot/i.test(o.name || '')) doorRight = o;
  });
  if (!doorLeft || !doorRight) return null;

  [doorLeft, doorRight].forEach((d) => {
    const old = d.getObjectByName(DOOR_STENCIL_TAG);
    if (old) {
      d.remove(old);
      old.geometry?.dispose?.();
      if (old.material?.map && !old.material.map.userData?.isCachedDoorStencil) old.material.map.dispose?.();
      old.material?.dispose?.();
    }
  });

  const leftHw = measureDoorPivotHardware(THREE, doorLeft, true);
  const rightHw = measureDoorPivotHardware(THREE, doorRight, false);
  const profile = buildFullIso6346Profile({ isoCode: spec.isoCode, containerId, spec });
  const layout = computeIsoDoorBayLayout({ leftHw, rightHw, isHighCube: isHighCubeEligibleIsoSpec(spec) });
  layout.checkDigitRightMarginM = computeBayR2SerialBoxMetrics({ bayR2: layout.bayR2 }).rightMarginM;
  const ink = pickContrastInk(paintHex);

  const mountLeaf = (doorNode, side, hw) => {
    const tex = drawDoorCanvas(side, { profile, ink, layout, maxAnisotropy, THREE });
    if (!tex) return;
    const leafW = 1.079, leafH = hw.maxY - hw.minY;
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(leafW, leafH),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })
    );
    mesh.name = DOOR_STENCIL_TAG;
    mesh.rotation.y = Math.PI * 0.5;
    mesh.position.set(hw.outerX + 0.0024, (hw.minY + hw.maxY) * 0.5, side === 'left' ? -leafW * 0.5 : leafW * 0.5);
    mesh.renderOrder = 2;
    mesh.userData = { isMaritimeTag: true, isIsoDoorStencil: true, noCADEdge: true };
    doorNode.add(mesh);
  };

  mountLeaf(doorLeft, 'left', leftHw);
  mountLeaf(doorRight, 'right', rightHw);
  for (let cur = doorLeft.parent; cur; cur = cur.parent) {
    cur.userData.iso6346Profile = profile; cur.userData.isoDoorLayout = layout;
    if (cur === surfaceRoot) break;
  }
  surfaceRoot.userData.iso6346Profile = profile; surfaceRoot.userData.isoDoorLayout = layout;
  return { profile, layout, doorLeft, doorRight };
}
