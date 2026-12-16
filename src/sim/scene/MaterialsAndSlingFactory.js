// @purpose: Khởi tạo thư viện vật liệu PBR công nghiệp (nạp lười Lazy Getter cho vật liệu ít dùng) và vật liệu dây cẩu mã màu động theo WLL
import { defineLazyMaterials } from '../../graphics/pbr/LazyPBRRegistry.js';

function createStsHazardStripeMaterial(THREE) {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#0a0a0a';
  ctx.fillRect(0, 0, 128, 128);
  ctx.fillStyle = '#fdb813';
  for (let i = -128; i < 256; i += 28) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 14, 0);
    ctx.lineTo(i + 14 + 128, 128);
    ctx.lineTo(i + 128, 128);
    ctx.closePath();
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshStandardMaterial({ map: tex, metalness: 0.25, roughness: 0.55 });
}

export function initMaterials(deps) {
  const { THREE, MATS, GFX } = deps;
  const win = typeof window !== 'undefined' ? window : null;
  const PbrClass = win?.GFX?.PBRMaterialFactory || GFX?.PBRMaterialFactory;
  if (PbrClass) {
    deps.pbrFactory = new PbrClass();
    if (win) win.pbrFactory = deps.pbrFactory;
  }
  if (win && MATS) win.MATS = MATS;
  const pbrFactory = deps.pbrFactory;

  const mkInd = (hex, rx = 2, ry = 1) => (pbrFactory && pbrFactory.createIndustrialCargoMaterial)
    ? pbrFactory.createIndustrialCargoMaterial(hex, { repeatX: rx, repeatY: ry })
    : new THREE.MeshStandardMaterial({ color: hex, metalness: 0.45, roughness: 0.62 });
  const mkPaint = (hex) => (pbrFactory && pbrFactory.createPaintedSteelBeamMaterial)
    ? pbrFactory.createPaintedSteelBeamMaterial(hex)
    : new THREE.MeshStandardMaterial({ color: hex, metalness: 0.25, roughness: 0.62 });

  // Core always-needed UI / Rigging / Floor materials (eager)
  MATS.flashRed = new THREE.MeshStandardMaterial({
    color: 0xff0022, emissive: 0xff0022, emissiveIntensity: 1.4,
    metalness: 0.35, roughness: 0.18
  });
  MATS.ferruleSilver = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, metalness: 0.92, roughness: 0.24 });
  MATS.lpHighlight = new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x064e3b, metalness: 0.55, roughness: 0.25 });
  MATS.lpSelected = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0369a1, metalness: 0.65, roughness: 0.2 });
  MATS.lpCtrlHover = new THREE.MeshStandardMaterial({
    color: 0x7dd3fc, emissive: 0x0ea5e9, emissiveIntensity: 1.15, metalness: 0.55, roughness: 0.22
  });
  MATS.cadEdgeLine = new THREE.LineBasicMaterial({
    color: 0x38bdf8, transparent: true, opacity: 0.85,
    polygonOffset: true, polygonOffsetFactor: -1.0, polygonOffsetUnits: -4.0, depthTest: true
  });
  MATS.cadLightEdge = new THREE.LineBasicMaterial({
    color: 0x93c5fd, transparent: true, opacity: 0.70,
    polygonOffset: true, polygonOffsetFactor: -1.0, polygonOffsetUnits: -4.0, depthTest: true
  });

  if (pbrFactory) {
    MATS.wireRope = pbrFactory.createWireRopeMaterial();
    MATS.quayConcrete = GFX?.createPortQuayPbrMaterial
      ? GFX.createPortQuayPbrMaterial(THREE, { maxAnisotropy: pbrFactory.maxAnisotropy || 16 })
      : pbrFactory.createQuayConcreteMaterial();
    MATS.hookChevrons = new THREE.MeshPhysicalMaterial({
      map: pbrFactory.createHazardChevronTexture(6),
      metalness: 0.42, roughness: 0.24, clearcoat: 0.5
    });
  } else {
    MATS.wireRope = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.86, roughness: 0.28 });
    MATS.quayConcrete = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.88, metalness: 0.08 });
    MATS.hookChevrons = mkPaint('#d97706');
  }

  MATS.yellowHazard = mkPaint('#d97706');
  MATS.orangeBeam = mkPaint('#ea580c');
  MATS.redMaster = mkPaint('#b91c1c');

  if (pbrFactory && pbrFactory.createForgedShackleMaterial) {
    const baseForged = pbrFactory.createForgedShackleMaterial();
    MATS.forgedAlloy = baseForged;
    MATS.galvSteel = baseForged.clone(); MATS.galvSteel.color.setHex(0xe2e8f0);
    MATS.darkSteel = baseForged.clone(); MATS.darkSteel.color.setHex(0x334155);
    MATS.gunmetal = baseForged.clone(); MATS.gunmetal.color.setHex(0x475569);
  } else {
    MATS.forgedAlloy = new THREE.MeshPhysicalMaterial({ color: 0xcbd5e1, metalness: 0.92, roughness: 0.22, clearcoat: 0.25 });
    MATS.galvSteel = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.90, roughness: 0.20 });
    MATS.darkSteel = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.76, roughness: 0.34 });
    MATS.gunmetal = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.84, roughness: 0.26 });
  }

  MATS.containerBlue = mkInd('#0369a1', 3, 1);

  // Lazy-instantiated materials: zero VRAM & canvas draw cost until that cargo/crane/sling/scene is actually used
  defineLazyMaterials(MATS, {
    chainDark: () => pbrFactory
      ? pbrFactory.createChainAlloyMaterial('body')
      : new THREE.MeshStandardMaterial({ color: 0x3e4554, metalness: 0.88, roughness: 0.32 }),
    chainPowderRed: () => pbrFactory
      ? pbrFactory.createChainAlloyMaterial('powder_red')
      : new THREE.MeshPhysicalMaterial({ color: 0xdc2626, metalness: 0.42, roughness: 0.22, clearcoat: 0.48 }),
    chainPowderYellow: () => pbrFactory
      ? pbrFactory.createChainAlloyMaterial('powder_yellow')
      : new THREE.MeshPhysicalMaterial({ color: 0xeab308, metalness: 0.42, roughness: 0.22, clearcoat: 0.48 }),
    webGreen: () => pbrFactory
      ? pbrFactory.createWebSlingMaterial('#16a34a', 2)
      : new THREE.MeshStandardMaterial({ color: 0x16a34a, metalness: 0.02, roughness: 0.94 }),
    waterDeepSea: () => pbrFactory
      ? pbrFactory.createMaritimeWaterMaterial()
      : new THREE.MeshPhysicalMaterial({ color: 0x03445e, roughness: 0.15, metalness: 0.8, transparent: true, opacity: 0.92 }),
    timberWood: () => (pbrFactory && pbrFactory.createTimberWoodMaterial)
      ? pbrFactory.createTimberWoodMaterial('#8b5a2b')
      : new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.88, metalness: 0.03 }),
    woodCrate: () => (pbrFactory && pbrFactory.createTimberWoodMaterial)
      ? pbrFactory.createTimberWoodMaterial('#9a5f26')
      : new THREE.MeshStandardMaterial({ color: 0xb45309, metalness: 0.04, roughness: 0.88 }),
    rubberTire: () => (pbrFactory && pbrFactory.createRubberMaterial)
      ? pbrFactory.createRubberMaterial('#16191f')
      : new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.90, metalness: 0.04 }),
    craneRed: () => mkPaint('#b91c1c'),
    gantryBlue: () => mkPaint('#0284c7'),
    bargePurple: () => mkPaint('#0f766e'),
    craneYellow: () => mkPaint('#eab308'),
    craneWhite: () => mkPaint('#e2e8f0'),
    craneSafetyRed: () => mkPaint('#dc2626'),
    spreaderYellow: () => mkPaint('#f59e0b'),
    stsFlipperRed: () => mkPaint('#be123c'),
    stsGreyBox: () => (MATS.gunmetal ? MATS.gunmetal.clone() : mkPaint('#475569')),
    stsHazardStripe: () => createStsHazardStripeMaterial(THREE),
    craneRailSteel: () => new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.88, roughness: 0.24 }),
    vesselSteel: () => mkInd('#94a3b8', 2, 1),
    trafoGrey: () => mkInd('#64748b', 2, 1),
    boxMaroon: () => mkInd('#9f1239', 3, 1),
    boxGreen: () => mkInd('#166534', 3, 1),
    reeferWhite: () => mkInd('#cbd5e1', 3, 1),
    porcelain: () => new THREE.MeshPhysicalMaterial({ color: 0x7c2d12, metalness: 0.15, roughness: 0.15, clearcoat: 0.9 }),
    carRed: () => new THREE.MeshPhysicalMaterial({ color: 0xb91c1c, metalness: 0.55, roughness: 0.16, clearcoat: 1.0, clearcoatRoughness: 0.12 }),
    carTrim: () => new THREE.MeshStandardMaterial({ color: 0x111827, metalness: 0.4, roughness: 0.45 }),
    headlamp: () => new THREE.MeshStandardMaterial({ color: 0xfff7d6, emissive: 0xfff1b8, emissiveIntensity: 0.8, metalness: 0.2, roughness: 0.25 }),
    taillamp: () => new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0x991b1b, emissiveIntensity: 0.6 }),
    boatHull: () => new THREE.MeshPhysicalMaterial({ color: 0xf8fafc, metalness: 0.28, roughness: 0.22, clearcoat: 0.75 }),
    hullBoot: () => new THREE.MeshPhysicalMaterial({ color: 0x7f1d1d, metalness: 0.35, roughness: 0.4, clearcoat: 0.3 }),
    boatDeck: () => new THREE.MeshPhysicalMaterial({ color: 0x0f766e, metalness: 0.25, roughness: 0.45, clearcoat: 0.25 }),
    tankSteel: () => new THREE.MeshPhysicalMaterial({ color: 0xe2e8f0, metalness: 0.82, roughness: 0.18, clearcoat: 0.55 }),
    glassDark: () => new THREE.MeshPhysicalMaterial({ color: 0x0f172a, metalness: 0.85, roughness: 0.08, clearcoat: 1.0 }),
    maerskCyan: () => new THREE.MeshPhysicalMaterial({ color: 0x0284c7, metalness: 0.3, roughness: 0.38, clearcoat: 0.3 }),
    evergreenGreen: () => new THREE.MeshPhysicalMaterial({ color: 0x15803d, metalness: 0.3, roughness: 0.38, clearcoat: 0.3 }),
    hapagOrange: () => new THREE.MeshPhysicalMaterial({ color: 0xea580c, metalness: 0.3, roughness: 0.38, clearcoat: 0.3 })
  });
}

// Resolves dynamic color-coded & PBR material for slings based on WLL
export function getDynamicSlingMaterial(look = 'wire', wllT = 15.0, deps) {
  const { MATS, pbrFactory } = deps;
  const wll = Math.max(0.2, Number(wllT) || 15.0);
  if (look === 'chain') return MATS.chainDark;
  if (look === 'wire' || look === 'grommet') return MATS.wireRope;

  let colorHex = '#16a34a';
  let stripeCount = 2;
  if (wll <= 1.0) { colorHex = '#9333ea'; stripeCount = 1; }
  else if (wll <= 2.0) { colorHex = '#16a34a'; stripeCount = 2; }
  else if (wll <= 3.0) { colorHex = '#eab308'; stripeCount = 3; }
  else if (wll <= 4.0) { colorHex = '#64748b'; stripeCount = 4; }
  else if (wll <= 5.0) { colorHex = '#dc2626'; stripeCount = 5; }
  else if (wll <= 6.0) { colorHex = '#92400e'; stripeCount = 6; }
  else if (wll <= 8.0) { colorHex = '#2563eb'; stripeCount = 8; }
  else if (wll < 12.0) { colorHex = '#ea580c'; stripeCount = 10; }
  else { colorHex = '#ea580c'; stripeCount = 0; }

  const win = typeof window !== 'undefined' ? window : null;
  const colorSpecGetter = (win && win.CAE && win.CAE.getSlingColorSpec)
    || (win && win.getSlingColorSpec)
    || (win && win.Core && win.Core.getSlingColorSpec);
  if (typeof colorSpecGetter === 'function') {
    const spec = colorSpecGetter(wll);
    if (spec) {
      colorHex = spec.colorHex;
      stripeCount = spec.stripeCount;
    }
  }

  if (look === 'web') {
    return (pbrFactory && typeof pbrFactory.createWebSlingMaterial === 'function')
      ? pbrFactory.createWebSlingMaterial(colorHex, stripeCount)
      : MATS.webGreen;
  }
  if (look === 'round_sling') {
    return (pbrFactory && typeof pbrFactory.createRoundSlingMaterial === 'function')
      ? pbrFactory.createRoundSlingMaterial(colorHex)
      : MATS.webGreen;
  }
  return MATS.wireRope;
}
