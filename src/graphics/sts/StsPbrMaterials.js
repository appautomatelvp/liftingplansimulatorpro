// @purpose: Bộ vật liệu PBR STS có Global Singleton Cache (<2ms lần 2, dọn sạch VRAM khi hết tham chiếu) + Stencil 1:1 & Bảng Spec trung tính 0% thương hiệu hãng
import * as THREE from 'three';
import {
  createCanvasTex, generateWeatheredPBRMaps,
  createChevronTexture, createGratingTexture, createWireRopeMaps
} from './StsPbrTextures.js';

let _sharedMaterialSet = null;
let _sharedRefCount = 0;
let _sharedCacheHits = 0;

function stdMat(name, hex, maps, opts = {}) {
  const cfg = { name, metalness: opts.metalness ?? 0.20, roughness: opts.roughness ?? 0.80 };
  if (maps?.map) cfg.map = maps.map;
  else cfg.color = opts.linearColor || hex;
  if (maps?.roughnessMap) cfg.roughnessMap = maps.roughnessMap;
  if (maps?.bumpMap) { cfg.bumpMap = maps.bumpMap; cfg.bumpScale = opts.bumpScale ?? 0.008; }
  if (opts.linearColor && maps?.map) cfg.color = opts.linearColor;
  return new THREE.MeshStandardMaterial(cfg);
}

export function getStsPbrMaterialCacheStats() {
  return { warm: Boolean(_sharedMaterialSet), refCount: _sharedRefCount, hits: _sharedCacheHits };
}

export function createStsPbrMaterialSet(opts = {}) {
  if (!opts.fresh && _sharedMaterialSet) {
    _sharedRefCount += 1;
    _sharedCacheHits += 1;
    return _sharedMaterialSet;
  }
  const yellowMaps = generateWeatheredPBRMaps('#E69E0C', { seed: 19, grime: 0.42, scuff: 0.22 });
  const greaseMaps = generateWeatheredPBRMaps('#D9930A', { seed: 53, grime: 0.55, grease: true, scuff: 0.30 });
  const redMaps = generateWeatheredPBRMaps('#D61410', { seed: 83, grime: 0.30, scuff: 0.45 });
  const greyMaps = generateWeatheredPBRMaps('#979FA6', { seed: 41, grime: 0.25, scuff: 0.10 });
  const ohfMaps = generateWeatheredPBRMaps('#E66E00', { seed: 67, grime: 0.36, scuff: 0.20 });
  const wireMaps = createWireRopeMaps();
  const chevronTex = createChevronTexture();
  const gratingTex = createGratingTexture();

  const ohfLinear = new THREE.Color().setRGB(0.791, 0.155, 0.000, THREE.LinearSRGBColorSpace);

  const mats = {
    yellow: stdMat('Yellow_RAL1028_Weathered', 0xe69e0c, yellowMaps, { metalness: 0.18, roughness: 0.85, bumpScale: 0.008 }),
    yellowGrease: stdMat('Yellow_Telescopic_Grease', 0xd9930a, greaseMaps, { metalness: 0.22, roughness: 0.78, bumpScale: 0.010 }),
    red: stdMat('Red_Safety_RAL3020', 0xd61410, redMaps, { metalness: 0.20, roughness: 0.82, bumpScale: 0.009 }),
    ohfAmber: new THREE.MeshStandardMaterial({
      name: 'ohf_yellow',
      color: ohfLinear,
      roughnessMap: ohfMaps.roughnessMap || null,
      bumpMap: ohfMaps.bumpMap || null,
      bumpScale: 0.008, metalness: 0.20, roughness: 0.80
    }),
    chevron: new THREE.MeshStandardMaterial({ name: 'Hazard_Chevron_45deg', map: chevronTex, color: chevronTex ? 0xffffff : 0xe69e0c, roughness: 0.56, metalness: 0.10 }),
    grating: new THREE.MeshStandardMaterial({ name: 'Walkway_Steel_Grating', map: gratingTex, color: gratingTex ? 0xffffff : 0x3b4452, roughness: 0.58, metalness: 0.75 }),
    darkSteel: new THREE.MeshStandardMaterial({ name: 'DarkSteel_Forged', color: 0x333942, metalness: 0.86, roughness: 0.34 }),
    bareWear: new THREE.MeshStandardMaterial({ name: 'BareSteel_Wear', color: 0x8b95a3, metalness: 0.90, roughness: 0.28 }),
    chrome: new THREE.MeshStandardMaterial({ name: 'Chrome_PistonRod', color: 0xd0d6de, metalness: 0.98, roughness: 0.10 }),
    galvSteel: new THREE.MeshStandardMaterial({ name: 'Forged_Galv_Shackle_Steel', color: 0xa6b0bc, metalness: 0.88, roughness: 0.30 }),
    swageFerrule: new THREE.MeshStandardMaterial({ name: 'Swaged_Aluminium_Ferrule', color: 0xc9d2dc, metalness: 0.92, roughness: 0.24 }),
    wireRope: new THREE.MeshStandardMaterial({
      name: 'Braided_Wire_Rope_6x36', map: wireMaps.map, bumpMap: wireMaps.bumpMap,
      bumpScale: 0.012, color: 0x9aa4b4, metalness: 0.78, roughness: 0.42
    }),
    shacklePinRed: new THREE.MeshStandardMaterial({ name: 'Forged_Red_Shackle_Pin', color: 0xdc2626, metalness: 0.28, roughness: 0.34 }),
    containerHook: new THREE.MeshStandardMaterial({ name: 'ISO_Container_Lug_Hook', color: 0xea580c, metalness: 0.34, roughness: 0.36 }),
    blackRubber: new THREE.MeshStandardMaterial({ name: 'Black_UHMWPE_Rubber', color: 0x17181c, metalness: 0.06, roughness: 0.76 }),
    greyHPU: stdMat('Grey_HPU_RAL7035', 0x979fa6, greyMaps, { metalness: 0.25, roughness: 0.75 }),
    flagGreen: new THREE.MeshStandardMaterial({ name: 'Indicator_Green', color: 0x16a34a, emissive: 0x052e16, roughness: 0.35, metalness: 0.10 }),
    flagRed: new THREE.MeshStandardMaterial({ name: 'Indicator_Red', color: 0xdc2626, emissive: 0x450a0a, roughness: 0.35, metalness: 0.10 }),
    ledGreen: new THREE.MeshStandardMaterial({ name: 'LED_Green', color: 0x16a34a, emissive: 0x00ff55, emissiveIntensity: 0.28, roughness: 0.18, metalness: 0.05 }),
    ledRed: new THREE.MeshStandardMaterial({ name: 'LED_Red', color: 0xdc2626, emissive: 0xff2222, emissiveIntensity: 2.80, roughness: 0.18, metalness: 0.05 }),
    ledAmber: new THREE.MeshStandardMaterial({ name: 'LED_Amber', color: 0xd97706, emissive: 0xffb000, emissiveIntensity: 0.28, roughness: 0.18, metalness: 0.05 }),
    ledBlue: new THREE.MeshStandardMaterial({ name: 'LED_Blue', color: 0x2563eb, emissive: 0x0095ff, emissiveIntensity: 0.28, roughness: 0.18, metalness: 0.05 }),
    oogWireClear: new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.65 }),
    oogWireClash: new THREE.LineBasicMaterial({ color: 0xef4444, transparent: true, opacity: 1.0 }),
    clashMarker: new THREE.MeshStandardMaterial({ name: 'Collision_Contact_Ring', color: 0xff1e1e, emissive: 0xff0000, emissiveIntensity: 2.4, roughness: 0.2, metalness: 0.1 })
  };

  mats._textures = [
    yellowMaps.map, yellowMaps.roughnessMap, yellowMaps.bumpMap,
    greaseMaps.map, greaseMaps.roughnessMap, greaseMaps.bumpMap,
    redMaps.map, redMaps.roughnessMap, redMaps.bumpMap,
    greyMaps.map, greyMaps.roughnessMap, greyMaps.bumpMap,
    ohfMaps.map, ohfMaps.roughnessMap, ohfMaps.bumpMap,
    wireMaps.map, wireMaps.bumpMap, chevronTex, gratingTex
  ].filter(Boolean);
  mats._matValues = new Set(Object.values(mats).filter((v) => v && typeof v.dispose === 'function'));

  if (!opts.fresh) {
    mats._isShared = true;
    _sharedMaterialSet = mats;
    _sharedRefCount = 1;
  }
  return mats;
}

export function setStsWeatheringIntensity(mats, pct = 65) {
  if (!mats) return;
  const f = Math.max(0, Math.min(1, Number(pct) / 100));
  if (mats.yellow) { mats.yellow.bumpScale = 0.002 + f * 0.012; mats.yellow.roughness = 0.58 + f * 0.34; }
  if (mats.yellowGrease) { mats.yellowGrease.bumpScale = 0.003 + f * 0.014; mats.yellowGrease.roughness = 0.50 + f * 0.36; }
  if (mats.red) { mats.red.bumpScale = 0.002 + f * 0.012; mats.red.roughness = 0.54 + f * 0.34; }
  if (mats.ohfAmber) { mats.ohfAmber.bumpScale = 0.002 + f * 0.011; mats.ohfAmber.roughness = 0.56 + f * 0.32; }
}

export function disposeStsPbrMaterialSet(mats, opts = {}) {
  if (!mats) return;
  if (mats === _sharedMaterialSet) {
    _sharedRefCount = Math.max(0, _sharedRefCount - 1);
    if (!opts.force && _sharedRefCount > 0) return;
    if (!opts.force && opts.keepWarm) return;
    _sharedMaterialSet = null;
    _sharedRefCount = 0;
  }
  (mats._textures || []).forEach((t) => { try { t.dispose(); } catch (_) {} });
  Object.keys(mats).forEach((k) => {
    if (k.startsWith('_')) return;
    const m = mats[k];
    if (m && typeof m.dispose === 'function') {
      try { m.dispose(); } catch (_) {}
    }
  });
}

export function createSWLStencilMesh(text, widthM, heightM, bgHex = '#E69E0C', fgHex = '#111318') {
  let mat;
  if (typeof document !== 'undefined') {
    const pxPerM = 480;
    const cw = Math.max(256, Math.round(widthM * pxPerM));
    const ch = Math.max(96, Math.round(heightM * pxPerM));
    const c = document.createElement('canvas');
    c.width = cw; c.height = ch;
    const g = c.getContext ? c.getContext('2d') : null;
    if (g) {
      g.fillStyle = bgHex;
      g.fillRect(0, 0, cw, ch);
      const pad = Math.max(6, Math.round(ch * 0.06));
      g.strokeStyle = fgHex;
      g.lineWidth = Math.max(4, Math.round(ch * 0.04));
      g.strokeRect(pad, pad, cw - pad * 2, ch - pad * 2);
      let fontSize = Math.round(ch * 0.48);
      g.font = `900 ${fontSize}px Inter, Arial, sans-serif`;
      const targetW = cw * 0.88;
      while (fontSize > 14 && g.measureText(text).width > targetW) {
        fontSize -= 2;
        g.font = `900 ${fontSize}px Inter, Arial, sans-serif`;
      }
      g.fillStyle = fgHex;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(text, cw / 2, ch / 2 + Math.round(fontSize * 0.04));
      const tex = createCanvasTex(c, true, 1, 1);
      tex.wrapS = THREE.ClampToEdgeWrapping;
      tex.wrapT = THREE.ClampToEdgeWrapping;
      mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.46, metalness: 0.12, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    }
  }
  if (!mat) {
    mat = new THREE.MeshStandardMaterial({ color: bgHex, roughness: 0.46, metalness: 0.12, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  }
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(widthM, heightM), mat);
  mesh.name = 'SWL_MainBeam_Stencil';
  return mesh;
}

export function createSpecPlateMesh(spec, widthM = 0.68, heightM = 0.42) {
  let mat;
  if (typeof document !== 'undefined') {
    const pxPerM = 960;
    const cw = Math.max(480, Math.round(widthM * pxPerM));
    const ch = Math.max(280, Math.round(heightM * pxPerM));
    const c = document.createElement('canvas');
    c.width = cw; c.height = ch;
    const g = c.getContext ? c.getContext('2d') : null;
    if (g) {
      const drawFit = (txt, x, y, maxW, maxPx, wt, fam, col) => {
        let fs = Math.round(maxPx);
        g.font = `${wt} ${fs}px ${fam}`;
        while (fs > 9 && g.measureText(txt).width > maxW) { fs -= 1; g.font = `${wt} ${fs}px ${fam}`; }
        g.fillStyle = col; g.textAlign = 'left'; g.textBaseline = 'middle';
        g.fillText(txt, x, y);
      };
      g.fillStyle = '#0f172a'; g.fillRect(0, 0, cw, ch);
      const border = Math.max(5, Math.round(ch * 0.022));
      g.strokeStyle = '#38bdf8'; g.lineWidth = border;
      g.strokeRect(border, border, cw - border * 2, ch - border * 2);
      const headerH = Math.round(ch * 0.16);
      const inset = Math.round(border * 1.6);
      g.fillStyle = '#0369a1'; g.fillRect(inset, inset, cw - inset * 2, headerH);
      const tx = inset + 14;
      const maxW = cw - inset * 2 - 28;
      drawFit(spec.title, tx, inset + headerH / 2, maxW, headerH * 0.45, '800', 'Inter, Arial, sans-serif', '#ffffff');
      const top = inset + headerH + Math.round(ch * 0.048);
      const step = Math.round(ch * 0.098);
      const tareKg = Math.round((spec.tareT || 0) * 1000).toLocaleString();
      const proofT = Number(spec.proofLoadT || 0).toFixed(1);
      drawFit(spec.swlText, tx, top, maxW, ch * 0.052, '700', 'monospace', '#f8fafc');
      drawFit(`TARE: ${tareKg} KG  |  PROOF: 1.25× SWL (${proofT} T)`, tx, top + step, maxW, ch * 0.045, '600', 'monospace', '#cbd5e1');
      drawFit(`STANDARD: ${spec.standard}`, tx, top + step * 2, maxW, ch * 0.043, '600', 'monospace', '#cbd5e1');
      drawFit(`DUTY: ${spec.notes}`, tx, top + step * 3, maxW, ch * 0.043, '700', 'monospace', '#fde047');
      const warnY = Math.round(ch * 0.63);
      const warnH = ch - warnY - inset;
      g.fillStyle = '#eab308'; g.fillRect(inset, warnY, cw - inset * 2, warnH);
      drawFit('▲ MANDATORY PORT LIFTING SAFETY PROTOCOL', tx, warnY + warnH * 0.22, maxW, warnH * 0.18, '900', 'Inter, Arial, sans-serif', '#09090b');
      drawFit('• VERIFY GREEN TWISTLOCK LOCKED BEFORE LIFT', tx, warnY + warnH * 0.47, maxW, warnH * 0.15, '700', 'Inter, Arial, sans-serif', '#09090b');
      drawFit('• DO NOT EXCEED SWL OR ±10% LOAD ECCENTRICITY', tx, warnY + warnH * 0.68, maxW, warnH * 0.15, '700', 'Inter, Arial, sans-serif', '#09090b');
      drawFit('• KEEP CLEAR OF SUSPENDED LOAD & FLIPPER ARCS', tx, warnY + warnH * 0.88, maxW, warnH * 0.15, '700', 'Inter, Arial, sans-serif', '#09090b');
      const tex = createCanvasTex(c, true, 1, 1);
      tex.wrapS = THREE.ClampToEdgeWrapping; tex.wrapT = THREE.ClampToEdgeWrapping;
      mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.35, metalness: 0.25, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    }
  }
  if (!mat) {
    mat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.35, metalness: 0.25, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  }
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(widthM, heightM), mat);
  mesh.name = 'Safety_Spec_Nameplate';
  return mesh;
}
