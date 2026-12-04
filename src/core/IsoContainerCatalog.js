// @purpose: Nguồn chân lý thuần SI (0 DOM/Three.js) cho đủ 16 mã ISO Container / 23 biến thể .glb chuẩn ISO 668 & ISO 6346

const BASE = '/models/containers/';

export const ISO_CONTAINER_CATALOG = Object.freeze({
  '22G1': {
    isoCode: '22G1', category: 'dry', legacyType: 'container',
    labelVi: '20ft Khô Tiêu Chuẩn (22G1)', labelEn: '20ft Dry Standard (22G1)',
    ext: { L: 6.058, W: 2.438, H: 2.591 }, int: { L: 5.898, W: 2.352, H: 2.393 },
    deckTopY: 0.165, endWallThick: 0.08, tareT: 2.25, maxGrossT: 30.48, maxPayloadT: 28.23,
    twistlockSpans: [5.853],
    variants: { default: `${BASE}container_22G1_20ft_Dry_Standard.glb` }
  },
  '25G1': {
    isoCode: '25G1', category: 'dry', legacyType: 'iso20hc',
    labelVi: '20ft Khô Cao High Cube (25G1)', labelEn: '20ft Dry High Cube (25G1)',
    ext: { L: 6.058, W: 2.438, H: 2.896 }, int: { L: 5.898, W: 2.352, H: 2.698 },
    deckTopY: 0.165, endWallThick: 0.08, tareT: 2.38, maxGrossT: 30.48, maxPayloadT: 28.10,
    twistlockSpans: [5.853],
    variants: { default: `${BASE}container_25G1_20ft_Dry_HighCube.glb` }
  },
  '42G1': {
    isoCode: '42G1', category: 'dry', legacyType: 'iso40',
    labelVi: '40ft Khô Tiêu Chuẩn (42G1)', labelEn: '40ft Dry Standard (42G1)',
    ext: { L: 12.192, W: 2.438, H: 2.591 }, int: { L: 12.032, W: 2.352, H: 2.393 },
    deckTopY: 0.165, endWallThick: 0.08, tareT: 3.75, maxGrossT: 30.48, maxPayloadT: 26.73,
    twistlockSpans: [11.985],
    variants: { default: `${BASE}container_42G1_40ft_Dry_Standard.glb` }
  },
  '45G1': {
    isoCode: '45G1', category: 'dry', legacyType: 'iso40hc',
    labelVi: '40ft Khô Cao High Cube (45G1)', labelEn: '40ft Dry High Cube (45G1)',
    ext: { L: 12.192, W: 2.438, H: 2.896 }, int: { L: 12.032, W: 2.352, H: 2.698 },
    deckTopY: 0.165, endWallThick: 0.08, tareT: 3.92, maxGrossT: 30.48, maxPayloadT: 26.56,
    twistlockSpans: [11.985],
    variants: { default: `${BASE}container_45G1_40ft_Dry_HighCube.glb` }
  },
  'L5G1': {
    isoCode: 'L5G1', category: 'dry', legacyType: 'iso45hc',
    labelVi: '45ft Khô Cao High Cube (L5G1)', labelEn: '45ft Dry High Cube (L5G1)',
    ext: { L: 13.716, W: 2.438, H: 2.896 }, int: { L: 13.556, W: 2.352, H: 2.698 },
    deckTopY: 0.165, endWallThick: 0.08, tareT: 4.80, maxGrossT: 32.50, maxPayloadT: 27.70,
    twistlockSpans: [11.985, 13.509],
    variants: { default: `${BASE}container_L5G1_45ft_Dry_HighCube.glb` }
  },
  '22R1': {
    isoCode: '22R1', category: 'reefer', legacyType: 'reefer20',
    labelVi: '20ft Lạnh Tiêu Chuẩn (22R1)', labelEn: '20ft Reefer Standard (22R1)',
    ext: { L: 6.058, W: 2.438, H: 2.591 }, int: { L: 5.444, W: 2.294, H: 2.276 },
    deckTopY: 0.175, endWallThick: 0.45, tareT: 3.05, maxGrossT: 30.48, maxPayloadT: 27.43,
    twistlockSpans: [5.853],
    variants: { default: `${BASE}container_22R1_20ft_Reefer_Standard.glb` }
  },
  '42R1': {
    isoCode: '42R1', category: 'reefer', legacyType: 'reefer40',
    labelVi: '40ft Lạnh Tiêu Chuẩn (42R1)', labelEn: '40ft Reefer Standard (42R1)',
    ext: { L: 12.192, W: 2.438, H: 2.591 }, int: { L: 11.584, W: 2.294, H: 2.252 },
    deckTopY: 0.175, endWallThick: 0.45, tareT: 4.45, maxGrossT: 32.50, maxPayloadT: 28.05,
    twistlockSpans: [11.985],
    variants: { default: `${BASE}container_45R1_40ft_Reefer_HighCube.glb` }
  },
  '45R1': {
    isoCode: '45R1', category: 'reefer', legacyType: 'reefer',
    labelVi: '40ft Lạnh High Cube (45R1)', labelEn: '40ft Reefer High Cube (45R1)',
    ext: { L: 12.192, W: 2.438, H: 2.896 }, int: { L: 11.584, W: 2.294, H: 2.557 },
    deckTopY: 0.175, endWallThick: 0.45, tareT: 4.80, maxGrossT: 34.00, maxPayloadT: 29.20,
    twistlockSpans: [11.985],
    variants: { default: `${BASE}container_45R1_40ft_Reefer_HighCube.glb` }
  },
  '22U1': {
    isoCode: '22U1', category: 'opentop', legacyType: 'opentop',
    labelVi: '20ft Mở Nóc Open Top (22U1)', labelEn: '20ft Open Top Standard (22U1)',
    ext: { L: 6.058, W: 2.438, H: 2.591 }, int: { L: 5.898, W: 2.352, H: 2.348 },
    roofOpening: { L: 5.488, W: 2.222 },
    deckTopY: 0.165, endWallThick: 0.08, tareT: 2.35, maxGrossT: 30.48, maxPayloadT: 28.13,
    twistlockSpans: [5.853],
    variants: {
      withTarp: `${BASE}container_22U1_20ft_OpenTop_Standard_WithTarp.glb`,
      noTarp: `${BASE}container_22U1_20ft_OpenTop_Standard_NoTarp.glb`
    }
  },
  '42U1': {
    isoCode: '42U1', category: 'opentop', legacyType: 'opentop40',
    labelVi: '40ft Mở Nóc Open Top (42U1)', labelEn: '40ft Open Top Standard (42U1)',
    ext: { L: 12.192, W: 2.438, H: 2.591 }, int: { L: 12.032, W: 2.352, H: 2.348 },
    roofOpening: { L: 11.622, W: 2.222 },
    deckTopY: 0.165, endWallThick: 0.08, tareT: 3.95, maxGrossT: 30.48, maxPayloadT: 26.53,
    twistlockSpans: [11.985],
    variants: {
      withTarp: `${BASE}container_42U1_40ft_OpenTop_Standard_WithTarp.glb`,
      noTarp: `${BASE}container_42U1_40ft_OpenTop_Standard_NoTarp.glb`
    }
  },
  '45U1': {
    isoCode: '45U1', category: 'opentop', legacyType: 'opentop40hc',
    labelVi: '40ft Mở Nóc High Cube (45U1)', labelEn: '40ft Open Top High Cube (45U1)',
    ext: { L: 12.192, W: 2.438, H: 2.896 }, int: { L: 12.032, W: 2.352, H: 2.653 },
    roofOpening: { L: 11.622, W: 2.222 },
    deckTopY: 0.165, endWallThick: 0.08, tareT: 4.20, maxGrossT: 32.50, maxPayloadT: 28.30,
    twistlockSpans: [11.985],
    variants: {
      withTarp: `${BASE}container_45U1_40ft_OpenTop_HighCube_WithTarp.glb`,
      noTarp: `${BASE}container_45U1_40ft_OpenTop_HighCube_NoTarp.glb`
    }
  },
  '22T6': {
    isoCode: '22T6', category: 'tank', legacyType: 'isotank',
    labelVi: '20ft Bồn Khung ISO Tank (22T6)', labelEn: '20ft ISO Tank Container (22T6)',
    ext: { L: 6.058, W: 2.438, H: 2.591 }, int: { L: 5.850, W: 2.350, H: 2.350 },
    tankDiameterM: 2.35, deckTopY: 0.18, endWallThick: 0.12, tareT: 3.60, maxGrossT: 36.00, maxPayloadT: 32.40,
    twistlockSpans: [5.853],
    variants: { default: `${BASE}container_22T6_20ft_ISO_Tank.glb` }
  },
  '42P0': {
    isoCode: '42P0', category: 'platform', legacyType: 'platform',
    labelVi: '40ft Sàn Phẳng Platform (42P0)', labelEn: '40ft Platform Flatbed (42P0)',
    ext: { L: 12.192, W: 2.438, H: 0.648 }, int: { L: 12.192, W: 2.438, H: 0.0 },
    deckTopY: 0.631, nominalDeckTopY: 0.648, endWallThick: 0.0, tareT: 4.20, maxGrossT: 45.00, maxPayloadT: 40.80,
    twistlockSpans: [11.985],
    variants: { default: `${BASE}container_42P0_40ft_Platform_Flatbed.glb` }
  },
  '22P3': {
    isoCode: '22P3', category: 'flatrack', legacyType: 'flatrack20',
    labelVi: '20ft Flat Rack Quá Khổ (22P3)', labelEn: '20ft Flat Rack OOG (22P3)',
    ext: { L: 6.058, W: 2.438, H: 2.591 }, collapsedH: 0.648, int: { L: 5.618, W: 2.228, H: 2.213 },
    deckTopY: 0.612, nominalDeckTopY: 0.378, endWallThick: 0.22, tareT: 2.95, maxGrossT: 34.00, maxPayloadT: 31.05,
    twistlockSpans: [5.853],
    variants: {
      erected: `${BASE}container_22P3_20ft_FlatRack_Erected.glb`,
      collapsed: `${BASE}container_22P3_20ft_FlatRack_Collapsed.glb`
    }
  },
  '42P3': {
    isoCode: '42P3', category: 'flatrack', legacyType: 'flatrack',
    labelVi: '40ft Flat Rack Quá Khổ (42P3)', labelEn: '40ft Flat Rack OOG (42P3)',
    ext: { L: 12.192, W: 2.438, H: 2.591 }, collapsedH: 0.648, int: { L: 11.652, W: 2.228, H: 1.955 },
    deckTopY: 0.612, nominalDeckTopY: 0.636, endWallThick: 0.27, tareT: 5.00, maxGrossT: 45.00, maxPayloadT: 40.00,
    twistlockSpans: [11.985],
    variants: {
      erected: `${BASE}container_42P3_40ft_FlatRack_Erected.glb`,
      collapsed: `${BASE}container_42P3_40ft_FlatRack_Collapsed.glb`
    }
  },
  '45P3': {
    isoCode: '45P3', category: 'flatrack', legacyType: 'flatrack40hc',
    labelVi: '40ft Flat Rack High Cube (45P3)', labelEn: '40ft Flat Rack High Cube (45P3)',
    ext: { L: 12.192, W: 2.438, H: 2.896 }, collapsedH: 0.648, int: { L: 11.652, W: 2.228, H: 2.260 },
    deckTopY: 0.612, nominalDeckTopY: 0.636, endWallThick: 0.27, tareT: 5.24, maxGrossT: 52.50, maxPayloadT: 47.26,
    twistlockSpans: [11.985],
    variants: {
      erected: `${BASE}container_45P3_40ft_FlatRack_HighCube_Erected.glb`,
      collapsed: `${BASE}container_45P3_40ft_FlatRack_HighCube_Collapsed.glb`
    }
  },
  'L5P3': {
    isoCode: 'L5P3', category: 'flatrack', legacyType: 'flatrack45hc',
    labelVi: '45ft Flat Rack High Cube (L5P3)', labelEn: '45ft Flat Rack High Cube (L5P3)',
    ext: { L: 13.716, W: 2.438, H: 2.896 }, collapsedH: 0.648, int: { L: 13.176, W: 2.228, H: 2.260 },
    deckTopY: 0.612, nominalDeckTopY: 0.636, endWallThick: 0.27, tareT: 5.95, maxGrossT: 52.50, maxPayloadT: 46.55,
    twistlockSpans: [11.985, 13.509],
    variants: {
      erected: `${BASE}container_L5P3_45ft_FlatRack_HighCube_Erected.glb`,
      collapsed: `${BASE}container_L5P3_45ft_FlatRack_HighCube_Collapsed.glb`
    }
  }
});

export const ISO_CODE_LIST = Object.freeze(Object.keys(ISO_CONTAINER_CATALOG));

const LEGACY_TO_ISO = {
  container: '22G1', container_20ft_glb: '22G1', container10: '22G1', halfheight: '22G1', drybulk: '22G1',
  iso20hc: '25G1',
  iso40: '42G1', container_40ft_glb: '42G1',
  iso40hc: '45G1',
  iso45hc: 'L5G1', iso53hc: 'L5G1',
  reefer20: '22R1',
  reefer40: '42R1',
  reefer: '45R1',
  opentop: '22U1',
  opentop40: '42U1',
  opentop40hc: '45U1',
  isotank: '22T6',
  platform: '42P0', platform20: '42P0',
  flatrack20: '22P3',
  flatrack: '42P3',
  flatrack40hc: '45P3',
  flatrack45hc: 'L5P3'
};

export function isIsoContainerCargoType(cargoType) {
  const key = String(cargoType || '').trim();
  return Boolean(ISO_CONTAINER_CATALOG[key.toUpperCase()] || LEGACY_TO_ISO[key.toLowerCase()]);
}

export function getIsoContainerSpec(codeOrLegacy) {
  const raw = String(codeOrLegacy || '').trim();
  const upper = raw.toUpperCase();
  if (ISO_CONTAINER_CATALOG[upper]) return ISO_CONTAINER_CATALOG[upper];
  const mapped = LEGACY_TO_ISO[raw.toLowerCase()];
  return mapped ? ISO_CONTAINER_CATALOG[mapped] : null;
}

export function resolveIsoSpecFromState(state = {}) {
  const explicit = getIsoContainerSpec(state?.isoCode);
  const byType = getIsoContainerSpec(state?.cargoType);
  if (explicit && byType && explicit.category === byType.category) return explicit;
  if (byType) {
    // Disambiguate flatrack 42P3 vs 45P3/L5P3 by L/H if isoCode was not set
    if (byType.isoCode === '42P3') {
      if ((Number(state?.L) || 0) > 13.0) return ISO_CONTAINER_CATALOG.L5P3;
      if ((Number(state?.H) || 0) > 2.75) return ISO_CONTAINER_CATALOG['45P3'];
    }
    if (byType.isoCode === '42G1' && (Number(state?.H) || 0) > 2.75) return ISO_CONTAINER_CATALOG['45G1'];
    if (byType.isoCode === '22G1' && (Number(state?.H) || 0) > 2.75) return ISO_CONTAINER_CATALOG['25G1'];
    if (byType.isoCode === '45R1' && (Number(state?.H) || 0) > 0.1 && (Number(state?.H) || 0) < 2.75) return ISO_CONTAINER_CATALOG['42R1'];
    if (byType.isoCode === '42U1' && (Number(state?.H) || 0) > 2.75) return ISO_CONTAINER_CATALOG['45U1'];
    return byType;
  }
  return explicit;
}

export function resolveContainerGlbUrl(isoCode, { tarp = true, overHeightCargo = false, collapsed = false } = {}) {
  const spec = getIsoContainerSpec(isoCode);
  if (!spec) return null;
  if (spec.category === 'opentop') {
    if (!tarp || overHeightCargo) return spec.variants.noTarp;
    return spec.variants.withTarp;
  }
  if (spec.category === 'flatrack') {
    return collapsed ? spec.variants.collapsed : spec.variants.erected;
  }
  return spec.variants.default;
}

export function listAll23GlbUrls() {
  const seen = new Set();
  for (const spec of Object.values(ISO_CONTAINER_CATALOG)) {
    for (const url of Object.values(spec.variants)) seen.add(url);
  }
  return [...seen];
}
