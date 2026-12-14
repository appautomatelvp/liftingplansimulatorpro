// @purpose: Thư viện vật liệu PBR công nghiệp & cụm chi tiết rèn ISO 1161 (Pad-Eye 40T, Twistlock đầu nấm stadium, Monolithic V-Scoop Flipper, nhãn SWL trung tính)
import * as THREE from 'three';

function makeHazardChevronTexture() {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  ctx.fillStyle = '#eab308';
  ctx.fillRect(0, 0, 256, 256);
  ctx.fillStyle = '#14171c';
  for (let i = -256; i < 512; i += 64) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 32, 0);
    ctx.lineTo(i - 224, 256);
    ctx.lineTo(i - 256, 256);
    ctx.closePath();
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.repeat.set(3, 1);
  return tex;
}

export function createStsMaterials() {
  const chevronTex = makeHazardChevronTexture();
  const mats = {
    yellow: new THREE.MeshStandardMaterial({ color: 0xeab308, metalness: 0.24, roughness: 0.44 }),
    yellowGrease: new THREE.MeshStandardMaterial({ color: 0xc2920c, metalness: 0.36, roughness: 0.38 }),
    darkSteel: new THREE.MeshStandardMaterial({ color: 0x222831, metalness: 0.65, roughness: 0.42 }),
    bareWear: new THREE.MeshStandardMaterial({ color: 0x6b7280, metalness: 0.78, roughness: 0.30 }),
    chrome: new THREE.MeshStandardMaterial({ color: 0xdbe3ec, metalness: 0.92, roughness: 0.14 }),
    red: new THREE.MeshStandardMaterial({ color: 0xdc2626, metalness: 0.22, roughness: 0.44 }),
    greyHPU: new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.35, roughness: 0.52 }),
    blackRubber: new THREE.MeshStandardMaterial({ color: 0x161a20, metalness: 0.08, roughness: 0.85 }),
    grating: new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.55, roughness: 0.56 }),
    chevron: new THREE.MeshStandardMaterial({ map: chevronTex, color: 0xffffff, metalness: 0.18, roughness: 0.48 }),
    flagGreen: new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x15803d, emissiveIntensity: 0.55, roughness: 0.35 }),
    flagRed: new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0x991b1b, emissiveIntensity: 0.55, roughness: 0.35 }),
    ledGreen: new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x22c55e, emissiveIntensity: 0.9, roughness: 0.2 }),
    ledRed: new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 0.25, roughness: 0.2 }),
    ledAmber: new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xf59e0b, emissiveIntensity: 0.65, roughness: 0.2 }),
    ledBlue: new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x38bdf8, emissiveIntensity: 0.2, roughness: 0.2 }),
    padeyeHighlight: new THREE.MeshStandardMaterial({ color: 0x22d3ee, emissive: 0x06b6d4, emissiveIntensity: 1.15, roughness: 0.25, transparent: true, opacity: 0.88 })
  };
  return { mats, textures: chevronTex ? [chevronTex] : [] };
}

export function createBeveledBox(w, h, d, _bevel, mat) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

export function createCyl(rt, rb, h, segs, mat, axis = 'y') {
  const geo = new THREE.CylinderGeometry(rt, rb, h, segs);
  if (axis === 'x') geo.rotateZ(Math.PI / 2);
  else if (axis === 'z') geo.rotateX(Math.PI / 2);
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

export function createSWLStencilMesh(text, w, h, texturesOut) {
  if (typeof document === 'undefined') return new THREE.Group();
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 512, 128);
    ctx.fillStyle = '#0f172a';
    ctx.font = '900 50px "Segoe UI", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text || 'SWL 41T / TWIN 65T', 256, 64);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  if (texturesOut) texturesOut.push(tex);
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 });
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
}

export function createSpecPlateMesh(spec, w, h, texturesOut) {
  if (typeof document === 'undefined') return new THREE.Group();
  const c = document.createElement('canvas');
  c.width = 384;
  c.height = 224;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, 384, 224);
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 6;
    ctx.strokeRect(6, 6, 372, 212);
    ctx.fillStyle = '#facc15';
    ctx.font = '800 26px "Segoe UI", Arial, sans-serif';
    ctx.fillText(`SAFELIFT3D · ${spec?.code || 'SL-TL65'}`, 22, 46);
    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 22px "Segoe UI", Arial, sans-serif';
    ctx.fillText(`SWL: ${spec?.swlT || 65} T  |  TARE: ${spec?.tareT || 12.2} T`, 22, 98);
    ctx.fillText(spec?.lugsText || '4 × 10 T OOG LUGS', 22, 140);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '600 18px "Segoe UI", Arial, sans-serif';
    ctx.fillText('ISO 668 / ISO 1161 REFERENCE', 22, 188);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  if (texturesOut) texturesOut.push(tex);
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.42, metalness: 0.25 });
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
}

export function createWeldedPadeye(scale = 0.92, mats) {
  const grp = new THREE.Group();
  grp.name = 'Welded_OOG_Padeye';
  const R = 0.082 * scale;
  const holeR = 0.035 * scale;
  const drop = 0.115 * scale;
  const thick = 0.044 * scale;

  const shape = new THREE.Shape();
  shape.moveTo(-R * 1.15, 0);
  shape.lineTo(R * 1.15, 0);
  shape.lineTo(R, -drop);
  shape.absarc(0, -drop, R, 0, Math.PI, true);
  shape.closePath();
  const hole = new THREE.Path();
  hole.absarc(0, -drop, holeR, 0, Math.PI * 2, false);
  shape.holes.push(hole);

  const earGeo = new THREE.ExtrudeGeometry(shape, {
    depth: thick, bevelEnabled: true, bevelThickness: 0.004 * scale, bevelSize: 0.004 * scale, bevelSegments: 1
  });
  earGeo.translate(0, 0, -thick / 2);
  const ear = new THREE.Mesh(earGeo, mats.yellow);
  ear.castShadow = true;
  grp.add(ear);

  const bossGeo = new THREE.RingGeometry(holeR, R * 0.78, 18);
  [-1, 1].forEach((s) => {
    const b = new THREE.Mesh(bossGeo, mats.darkSteel);
    b.position.set(0, -drop, s * (thick * 0.5 + 0.004));
    if (s < 0) b.rotation.y = Math.PI;
    grp.add(b);
  });

  const hiRing = new THREE.Mesh(new THREE.TorusGeometry(R * 0.95, 0.011, 10, 22), mats.padeyeHighlight);
  hiRing.position.set(0, -drop, 0);
  hiRing.visible = false;
  hiRing.name = 'Padeye_Highlight_Ring';
  grp.add(hiRing);

  grp.userData = { pinOffsetY: -drop, bottomOffsetY: -(drop + R), highlightRing: hiRing };
  return grp;
}

export function buildForgedTwistlockHeadGeo() {
  const stations = [
    { y: -0.043, halfL: 0.050, halfW: 0.025, r: 0.024 },
    { y: -0.048, halfL: 0.052, halfW: 0.027, r: 0.026 },
    { y: -0.066, halfL: 0.051, halfW: 0.026, r: 0.025 },
    { y: -0.082, halfL: 0.042, halfW: 0.021, r: 0.020 },
    { y: -0.093, halfL: 0.028, halfW: 0.014, r: 0.013 },
    { y: -0.098, halfL: 0.014, halfW: 0.007, r: 0.0065 }
  ];
  const ringSegs = 20;
  const pos = [];
  const idx = [];
  stations.forEach((st) => {
    const straight = Math.max(0, st.halfL - st.r);
    for (let j = 0; j < ringSegs; j++) {
      const a = (j / ringSegs) * Math.PI * 2;
      const cx = Math.cos(a), cz = Math.sin(a);
      pos.push((cx >= 0 ? straight : -straight) + cx * st.r, st.y, cz * Math.min(st.halfW, st.r));
    }
  });
  for (let i = 0; i < stations.length - 1; i++) {
    for (let j = 0; j < ringSegs; j++) {
      const nx = (j + 1) % ringSegs;
      const a = i * ringSegs + j, b = i * ringSegs + nx;
      const c = (i + 1) * ringSegs + nx, d = (i + 1) * ringSegs + j;
      idx.push(a, d, c, a, c, b);
    }
  }
  const topC = pos.length / 3;
  pos.push(0, stations[0].y + 0.002, 0);
  for (let j = 0; j < ringSegs; j++) idx.push(topC, j, (j + 1) % ringSegs);
  const botC = pos.length / 3;
  const lastR = (stations.length - 1) * ringSegs;
  pos.push(0, stations[stations.length - 1].y - 0.002, 0);
  for (let j = 0; j < ringSegs; j++) idx.push(botC, lastR + ((j + 1) % ringSegs), lastR + j);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

export function createISOTwistlockAssembly(mats, sharedHeadGeo, withFlag = true, withLandingPin = true) {
  const grp = new THREE.Group();
  grp.name = 'ISO_Twistlock_Unit';
  const seatPad = createBeveledBox(0.168, 0.024, 0.156, 0.004, mats.darkSteel);
  seatPad.position.y = 0.012;
  grp.add(seatPad);
  const collar = createCyl(0.050, 0.044, 0.018, 16, mats.darkSteel, 'y');
  collar.position.y = -0.008;
  grp.add(collar);

  const rotaryPivot = new THREE.Group();
  rotaryPivot.name = 'Twistlock_Rotary_Head';
  grp.add(rotaryPivot);
  const shank = createCyl(0.032, 0.029, 0.046, 14, mats.bareWear, 'y');
  shank.position.y = -0.025;
  rotaryPivot.add(shank);
  const head = new THREE.Mesh(sharedHeadGeo, mats.bareWear);
  head.castShadow = true;
  rotaryPivot.add(head);

  let landingPin = null;
  if (withLandingPin) {
    landingPin = createCyl(0.014, 0.012, 0.048, 10, mats.chrome, 'y');
    landingPin.position.set(0.066, -0.018, 0);
    grp.add(landingPin);
  }
  let lockFlag = null;
  if (withFlag) {
    lockFlag = createBeveledBox(0.056, 0.032, 0.008, 0.002, mats.flagRed);
    lockFlag.position.set(0, 0.220, 0.084);
    grp.add(lockFlag);
  }
  return { grp, rotaryPivot, landingPin, lockFlag };
}
