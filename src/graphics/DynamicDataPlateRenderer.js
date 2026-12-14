// @purpose: Sinh CanvasTexture động 512×588 chuẩn ISO cho Biển Inox CSC/ACEP/TIR & Biển Áp suất ISO Tank (khớp 100% isoCode & tải trọng từng công, 0% in cứng 22G1)
import { buildFullIso6346Profile } from '../core/Iso6346Decoder.js';

const ISO_TANK_PLATE_SPECS = Object.freeze({
  '22T6': { unCode: 'T11', capacityL: 24000, mawpBar: 4.0, testBar: 6.0, medium: 'LIQUID CHEMICALS / GENERAL', summaryLine: 'T11 · 24,000 L · MAWP 4.0 BAR' },
  '22T8': { unCode: 'T50', capacityL: 24500, mawpBar: 22.0, testBar: 33.0, medium: 'LIQUEFIED GAS / LPG', summaryLine: 'T50 · 24,500 L (LPG/GAS) · MAWP 22.0 BAR' },
  '42T6': { unCode: 'T11', capacityL: 44000, mawpBar: 4.0, testBar: 6.0, medium: 'BULK LIQUID / CHEMICALS', summaryLine: 'T11 · 44,000 L · MAWP 4.0 BAR' }
});

const fmtNum = (n) => Math.round(Number(n) || 0).toLocaleString('en-US');

export function buildDynamicCscPlateData({ spec = null, isoCode = null, profile = null } = {}) {
  const p = profile || buildFullIso6346Profile({ spec, isoCode: spec?.isoCode || isoCode || '22G1' });
  const code = p.sizeType.isoCode;
  return {
    plateType: 'CSC_COMBINED',
    isoCode: code,
    tirType: code,
    containerId: p.id.formatted,
    maxGrossKg: p.ratings.maxGrossKg,
    maxGrossLb: p.ratings.maxGrossLb,
    tareKg: p.ratings.tareKg,
    tareLb: p.ratings.tareLb,
    payloadKg: p.ratings.payloadKg,
    payloadLb: p.ratings.payloadLb,
    stackingKg: Math.round(p.ratings.maxGrossKg * 6.3),
    rackingKn: 150,
    approvalRef: `INTL-CLASS / CSC-${code}`,
    acepCode: 'ACEP-INTL-026'
  };
}

export function buildDynamicIsoTankPlateData({ spec = null, isoCode = null, profile = null } = {}) {
  const p = profile || buildFullIso6346Profile({ spec, isoCode: spec?.isoCode || isoCode || '22T6' });
  const code = p.sizeType.isoCode;
  const tankSpec = ISO_TANK_PLATE_SPECS[code] || ISO_TANK_PLATE_SPECS['22T6'];
  return {
    plateType: 'ISO_TANK_DATA',
    isoCode: code,
    containerId: p.id.formatted,
    ...tankSpec,
    maxGrossKg: p.ratings.maxGrossKg,
    tareKg: p.ratings.tareKg
  };
}

function createBrushedSteelCanvas(w, h) {
  if (typeof document === 'undefined' || typeof document.createElement !== 'function') return null;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, '#dbe2ea');
  grad.addColorStop(0.5, '#cbd5e1');
  grad.addColorStop(1, '#b8c4d1');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 6;
  ctx.strokeRect(10, 10, w - 20, h - 20);
  ctx.lineWidth = 2;
  ctx.strokeRect(20, 20, w - 40, h - 40);
  return { canvas, ctx };
}

function attachFrontOverlay(THREE, plateObj, canvas, widthM, heightM, maxAnisotropy = 4) {
  if (!THREE || !plateObj || !canvas) return false;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAnisotropy || 4);
  tex.needsUpdate = true;
  const stale = plateObj.getObjectByName?.('DynamicDataPlateFace');
  if (stale) {
    stale.parent?.remove(stale);
    stale.geometry?.dispose?.();
    stale.material?.map?.dispose?.();
    stale.material?.dispose?.();
  }
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.34, metalness: 0.42 });
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(widthM, heightM), mat);
  plane.name = 'DynamicDataPlateFace';
  plane.position.set(0, 0, 0.0025);
  plane.castShadow = false;
  plane.receiveShadow = true;
  plane.userData = { isMaritimeTag: true, noCADEdge: true };
  plateObj.add(plane);
  return true;
}

export function applyDynamicCscPlateTexture(THREE, plateObj, { spec = null, profile = null, maxAnisotropy = 4 } = {}) {
  const data = buildDynamicCscPlateData({ spec, profile });
  if (plateObj) {
    plateObj.userData.dynamicPlateData = data;
    plateObj.traverse?.((o) => { o.userData.dynamicPlateData = data; });
  }
  const surface = createBrushedSteelCanvas(512, 588);
  if (!surface || !THREE || !plateObj) return data;
  const { canvas, ctx } = surface;
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(22, 22, 468, 66);
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 28px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('CSC SAFETY APPROVAL', 256, 60);
  ctx.font = 'bold 14px Arial, sans-serif';
  ctx.fillStyle = '#fbbf24';
  ctx.fillText('CONSOLIDATED DATA PLATE · ISO 1496 / ACEP / TIR', 256, 81);

  const rows = [
    ['IDENTIFICATION NO.', data.containerId],
    ['ISO SIZE / TYPE CODE', `${data.isoCode}  (TIR APPROVED)`],
    ['APPROVAL REF.', data.approvalRef],
    ['MAX. GROSS WEIGHT', `${fmtNum(data.maxGrossKg)} KG  /  ${fmtNum(data.maxGrossLb)} LB`],
    ['TARE WEIGHT', `${fmtNum(data.tareKg)} KG  /  ${fmtNum(data.tareLb)} LB`],
    ['MAX. PAYLOAD (NET)', `${fmtNum(data.payloadKg)} KG  /  ${fmtNum(data.payloadLb)} LB`],
    ['ALLOW. STACKING (1.8G)', `${fmtNum(data.stackingKg)} KG`],
    ['RACKING TEST LOAD', `${data.rackingKn} kN`],
    ['MAINTENANCE SCHEME', data.acepCode],
    ['TIMBER TREATMENT', 'ISPM-15 / IMMUNIZED']
  ];
  ctx.textAlign = 'left';
  let y = 122;
  for (const [k, v] of rows) {
    ctx.fillStyle = '#475569';
    ctx.font = 'bold 14px Arial, sans-serif';
    ctx.fillText(k, 34, y);
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 19px Consolas, monospace';
    ctx.fillText(v, 34, y + 22);
    ctx.strokeStyle = 'rgba(30,41,59,0.22)';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(32, y + 30); ctx.lineTo(480, y + 30); ctx.stroke();
    y += 43;
  }
  attachFrontOverlay(THREE, plateObj, canvas, 0.231, 0.266, maxAnisotropy);
  return data;
}

export function applyDynamicIsoTankPlateTexture(THREE, plateObj, { spec = null, profile = null, maxAnisotropy = 4 } = {}) {
  const data = buildDynamicIsoTankPlateData({ spec, profile });
  if (plateObj) {
    plateObj.userData.dynamicPlateData = data;
    plateObj.traverse?.((o) => { o.userData.dynamicPlateData = data; });
  }
  const surface = createBrushedSteelCanvas(600, 400);
  if (!surface || !THREE || !plateObj) return data;
  const { canvas, ctx } = surface;
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(22, 22, 556, 60);
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 26px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`ISO PORTABLE TANK · ${data.isoCode} (${data.unCode})`, 300, 58);
  ctx.fillStyle = '#1e293b';
  ctx.font = 'bold 22px Consolas, monospace';
  ctx.fillText(data.summaryLine, 300, 114);

  const rows = [
    ['UNIT NO.', data.containerId],
    ['UN PORTABLE CODE', `${data.unCode} — ${data.medium}`],
    ['NOMINAL CAPACITY', `${fmtNum(data.capacityL)} LITERS`],
    ['MAWP / TEST PRESS.', `${data.mawpBar.toFixed(1)} BAR  /  ${data.testBar.toFixed(1)} BAR`],
    ['MAX GROSS / TARE', `${fmtNum(data.maxGrossKg)} KG  /  ${fmtNum(data.tareKg)} KG`]
  ];
  ctx.textAlign = 'left';
  let y = 152;
  for (const [k, v] of rows) {
    ctx.fillStyle = '#475569';
    ctx.font = 'bold 15px Arial, sans-serif';
    ctx.fillText(k, 36, y);
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 20px Consolas, monospace';
    ctx.fillText(v, 226, y);
    ctx.strokeStyle = 'rgba(30,41,59,0.22)';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(34, y + 12); ctx.lineTo(566, y + 12); ctx.stroke();
    y += 45;
  }
  attachFrontOverlay(THREE, plateObj, canvas, 0.296, 0.196, maxAnisotropy);
  return data;
}
