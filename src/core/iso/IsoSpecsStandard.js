// @purpose: Danh mục thông số chuẩn ISO 668 thuần SI (0 DOM/Three.js) cho nhóm Container Tiêu chuẩn, Lạnh, Mở nóc, Half-Height, Hard-Top, Rời & Thông gió (19 mã ISO)

export const ISO_GLB_BASE = '/models/containers/';

export const ISO_SPECS_STANDARD = Object.freeze({
  '12G1': {
    isoCode: '12G1', category: 'dry', legacyType: 'container10',
    labelVi: '10ft Khô Offshore (12G1)', labelEn: '10ft Dry Offshore (12G1)',
    ext: { L: 2.991, W: 2.438, H: 2.591 }, int: { L: 2.831, W: 2.352, H: 2.393 },
    deckTopY: 0.165, endWallThick: 0.08, tareT: 1.35, maxGrossT: 15.00, maxPayloadT: 13.65,
    twistlockSpans: [2.787], twistlockSpanW: 2.438, supportsOog: false, variantType: 'none',
    variants: { default: `${ISO_GLB_BASE}container_12G1_10ft_Dry_Offshore.glb` }
  },
  '22G1': {
    isoCode: '22G1', category: 'dry', legacyType: 'container',
    labelVi: '20ft Khô Tiêu Chuẩn (22G1)', labelEn: '20ft Dry Standard (22G1)',
    ext: { L: 6.058, W: 2.438, H: 2.591 }, int: { L: 5.898, W: 2.352, H: 2.393 },
    deckTopY: 0.165, endWallThick: 0.08, tareT: 2.25, maxGrossT: 30.48, maxPayloadT: 28.23,
    twistlockSpans: [5.853], twistlockSpanW: 2.438, supportsOog: false, variantType: 'none',
    variants: { default: `${ISO_GLB_BASE}container_22G1_20ft_Dry_Standard.glb` }
  },
  '25G1': {
    isoCode: '25G1', category: 'dry', legacyType: 'iso20hc',
    labelVi: '20ft Khô Cao High Cube (25G1)', labelEn: '20ft Dry High Cube (25G1)',
    ext: { L: 6.058, W: 2.438, H: 2.896 }, int: { L: 5.898, W: 2.352, H: 2.698 },
    deckTopY: 0.165, endWallThick: 0.08, tareT: 2.38, maxGrossT: 30.48, maxPayloadT: 28.10,
    twistlockSpans: [5.853], twistlockSpanW: 2.438, supportsOog: false, variantType: 'none',
    variants: { default: `${ISO_GLB_BASE}container_25G1_20ft_Dry_HighCube.glb` }
  },
  '42G1': {
    isoCode: '42G1', category: 'dry', legacyType: 'iso40',
    labelVi: '40ft Khô Tiêu Chuẩn (42G1)', labelEn: '40ft Dry Standard (42G1)',
    ext: { L: 12.192, W: 2.438, H: 2.591 }, int: { L: 12.032, W: 2.352, H: 2.393 },
    deckTopY: 0.165, endWallThick: 0.08, tareT: 3.75, maxGrossT: 30.48, maxPayloadT: 26.73,
    twistlockSpans: [11.985], twistlockSpanW: 2.438, supportsOog: false, variantType: 'none',
    variants: { default: `${ISO_GLB_BASE}container_42G1_40ft_Dry_Standard.glb` }
  },
  '45G1': {
    isoCode: '45G1', category: 'dry', legacyType: 'iso40hc',
    labelVi: '40ft Khô Cao High Cube (45G1)', labelEn: '40ft Dry High Cube (45G1)',
    ext: { L: 12.192, W: 2.438, H: 2.896 }, int: { L: 12.032, W: 2.352, H: 2.698 },
    deckTopY: 0.165, endWallThick: 0.08, tareT: 3.92, maxGrossT: 30.48, maxPayloadT: 26.56,
    twistlockSpans: [11.985], twistlockSpanW: 2.438, supportsOog: false, variantType: 'none',
    variants: { default: `${ISO_GLB_BASE}container_45G1_40ft_Dry_HighCube.glb` }
  },
  'L5G1': {
    isoCode: 'L5G1', category: 'dry', legacyType: 'iso45hc',
    labelVi: '45ft Khô Cao High Cube (L5G1)', labelEn: '45ft Dry High Cube (L5G1)',
    ext: { L: 13.716, W: 2.438, H: 2.896 }, int: { L: 13.556, W: 2.352, H: 2.698 },
    deckTopY: 0.165, endWallThick: 0.08, tareT: 4.80, maxGrossT: 32.50, maxPayloadT: 27.70,
    twistlockSpans: [11.985, 13.509], twistlockSpanW: 2.438, supportsOog: false, variantType: 'none',
    variants: { default: `${ISO_GLB_BASE}container_L5G1_45ft_Dry_HighCube.glb` }
  },
  '22R1': {
    isoCode: '22R1', category: 'reefer', legacyType: 'reefer20',
    labelVi: '20ft Lạnh Tiêu Chuẩn (22R1)', labelEn: '20ft Reefer Standard (22R1)',
    ext: { L: 6.058, W: 2.438, H: 2.591 }, int: { L: 5.444, W: 2.294, H: 2.276 },
    deckTopY: 0.175, endWallThick: 0.45, tareT: 3.05, maxGrossT: 30.48, maxPayloadT: 27.43,
    twistlockSpans: [5.853], twistlockSpanW: 2.438, supportsOog: false, variantType: 'none',
    variants: { default: `${ISO_GLB_BASE}container_22R1_20ft_Reefer_Standard.glb` }
  },
  '42R1': {
    isoCode: '42R1', category: 'reefer', legacyType: 'reefer40',
    labelVi: '40ft Lạnh Tiêu Chuẩn (42R1)', labelEn: '40ft Reefer Standard (42R1)',
    ext: { L: 12.192, W: 2.438, H: 2.591 }, int: { L: 11.584, W: 2.294, H: 2.252 },
    deckTopY: 0.175, endWallThick: 0.45, tareT: 4.50, maxGrossT: 32.50, maxPayloadT: 28.00,
    twistlockSpans: [11.985], twistlockSpanW: 2.438, supportsOog: false, variantType: 'none',
    variants: { default: `${ISO_GLB_BASE}container_42R1_40ft_Reefer_Standard.glb` }
  },
  '45R1': {
    isoCode: '45R1', category: 'reefer', legacyType: 'reefer',
    labelVi: '40ft Lạnh High Cube (45R1)', labelEn: '40ft Reefer High Cube (45R1)',
    ext: { L: 12.192, W: 2.438, H: 2.896 }, int: { L: 11.584, W: 2.294, H: 2.557 },
    deckTopY: 0.175, endWallThick: 0.45, tareT: 4.80, maxGrossT: 34.00, maxPayloadT: 29.20,
    twistlockSpans: [11.985], twistlockSpanW: 2.438, supportsOog: false, variantType: 'none',
    variants: { default: `${ISO_GLB_BASE}container_45R1_40ft_Reefer_HighCube.glb` }
  },
  'L5R1': {
    isoCode: 'L5R1', category: 'reefer', legacyType: 'reefer45hc',
    labelVi: '45ft Lạnh High Cube (L5R1)', labelEn: '45ft Reefer High Cube (L5R1)',
    ext: { L: 13.716, W: 2.438, H: 2.896 }, int: { L: 13.100, W: 2.294, H: 2.557 },
    deckTopY: 0.175, endWallThick: 0.45, tareT: 5.40, maxGrossT: 34.00, maxPayloadT: 28.60,
    twistlockSpans: [11.985, 13.509], twistlockSpanW: 2.438, supportsOog: false, variantType: 'none',
    variants: { default: `${ISO_GLB_BASE}container_L5R1_45ft_Reefer_HighCube.glb` }
  },
  '22U1': {
    isoCode: '22U1', category: 'opentop', legacyType: 'opentop',
    labelVi: '20ft Mở Nóc Open Top (22U1)', labelEn: '20ft Open Top Standard (22U1)',
    ext: { L: 6.058, W: 2.438, H: 2.591 }, int: { L: 5.898, W: 2.352, H: 2.348 },
    roofOpening: { L: 5.488, W: 2.222 },
    deckTopY: 0.165, endWallThick: 0.08, tareT: 2.35, maxGrossT: 30.48, maxPayloadT: 28.13,
    twistlockSpans: [5.853], twistlockSpanW: 2.438, supportsOog: true, variantType: 'tarp',
    variants: {
      withTarp: `${ISO_GLB_BASE}container_22U1_20ft_OpenTop_Standard_WithTarp.glb`,
      noTarp: `${ISO_GLB_BASE}container_22U1_20ft_OpenTop_Standard_NoTarp.glb`
    }
  },
  '42U1': {
    isoCode: '42U1', category: 'opentop', legacyType: 'opentop40',
    labelVi: '40ft Mở Nóc Open Top (42U1)', labelEn: '40ft Open Top Standard (42U1)',
    ext: { L: 12.192, W: 2.438, H: 2.591 }, int: { L: 12.032, W: 2.352, H: 2.348 },
    roofOpening: { L: 11.622, W: 2.222 },
    deckTopY: 0.165, endWallThick: 0.08, tareT: 3.95, maxGrossT: 30.48, maxPayloadT: 26.53,
    twistlockSpans: [11.985], twistlockSpanW: 2.438, supportsOog: true, variantType: 'tarp',
    variants: {
      withTarp: `${ISO_GLB_BASE}container_42U1_40ft_OpenTop_Standard_WithTarp.glb`,
      noTarp: `${ISO_GLB_BASE}container_42U1_40ft_OpenTop_Standard_NoTarp.glb`
    }
  },
  '45U1': {
    isoCode: '45U1', category: 'opentop', legacyType: 'opentop40hc',
    labelVi: '40ft Mở Nóc High Cube (45U1)', labelEn: '40ft Open Top High Cube (45U1)',
    ext: { L: 12.192, W: 2.438, H: 2.896 }, int: { L: 12.032, W: 2.352, H: 2.653 },
    roofOpening: { L: 11.622, W: 2.222 },
    deckTopY: 0.165, endWallThick: 0.08, tareT: 4.20, maxGrossT: 32.50, maxPayloadT: 28.30,
    twistlockSpans: [11.985], twistlockSpanW: 2.438, supportsOog: true, variantType: 'tarp',
    variants: {
      withTarp: `${ISO_GLB_BASE}container_45U1_40ft_OpenTop_HighCube_WithTarp.glb`,
      noTarp: `${ISO_GLB_BASE}container_45U1_40ft_OpenTop_HighCube_NoTarp.glb`
    }
  },
  '28U1': {
    isoCode: '28U1', category: 'halfheight', legacyType: 'halfheight',
    labelVi: '20ft Half-Height Mở Nóc 4\'3" (28U1)', labelEn: '20ft Half-Height Open Top (28U1)',
    ext: { L: 6.058, W: 2.438, H: 1.295 }, int: { L: 5.898, W: 2.352, H: 1.050 },
    roofOpening: { L: 5.488, W: 2.222 },
    deckTopY: 0.165, endWallThick: 0.08, tareT: 2.15, maxGrossT: 30.48, maxPayloadT: 28.33,
    twistlockSpans: [5.853], twistlockSpanW: 2.438, supportsOog: true, variantType: 'tarp',
    variants: {
      withTarp: `${ISO_GLB_BASE}container_28U1_20ft_HalfHeight_OpenTop_WithTarp.glb`,
      noTarp: `${ISO_GLB_BASE}container_28U1_20ft_HalfHeight_OpenTop_NoTarp.glb`
    }
  },
  '22U6': {
    isoCode: '22U6', category: 'hardtop', legacyType: 'hardtop20',
    labelVi: '20ft Nắp Thép Rời Hard-Top (22U6)', labelEn: '20ft Hard-Top Standard (22U6)',
    ext: { L: 6.058, W: 2.438, H: 2.591 }, int: { L: 5.898, W: 2.352, H: 2.370 },
    roofOpening: { L: 5.590, W: 2.290 },
    deckTopY: 0.165, endWallThick: 0.08, tareT: 2.70, maxGrossT: 30.48, maxPayloadT: 27.78,
    twistlockSpans: [5.853], twistlockSpanW: 2.438, supportsOog: true, variantType: 'roof',
    variants: {
      closedRoof: `${ISO_GLB_BASE}container_22U6_20ft_HardTop_ClosedRoof.glb`,
      openRoof: `${ISO_GLB_BASE}container_22U6_20ft_HardTop_OpenRoof.glb`
    }
  },
  '42U6': {
    isoCode: '42U6', category: 'hardtop', legacyType: 'hardtop40',
    labelVi: '40ft Nắp Thép Rời Hard-Top (42U6)', labelEn: '40ft Hard-Top Standard (42U6)',
    ext: { L: 12.192, W: 2.438, H: 2.591 }, int: { L: 12.032, W: 2.352, H: 2.370 },
    roofOpening: { L: 11.720, W: 2.290 },
    deckTopY: 0.165, endWallThick: 0.08, tareT: 4.70, maxGrossT: 30.48, maxPayloadT: 25.78,
    twistlockSpans: [11.985], twistlockSpanW: 2.438, supportsOog: true, variantType: 'roof',
    variants: {
      closedRoof: `${ISO_GLB_BASE}container_42U6_40ft_HardTop_ClosedRoof.glb`,
      openRoof: `${ISO_GLB_BASE}container_42U6_40ft_HardTop_OpenRoof.glb`
    }
  },
  '45U6': {
    isoCode: '45U6', category: 'hardtop', legacyType: 'hardtop40hc',
    labelVi: '40ft Hard-Top High Cube (45U6)', labelEn: '40ft Hard-Top High Cube (45U6)',
    ext: { L: 12.192, W: 2.438, H: 2.896 }, int: { L: 12.032, W: 2.352, H: 2.675 },
    roofOpening: { L: 11.720, W: 2.290 },
    deckTopY: 0.165, endWallThick: 0.08, tareT: 4.95, maxGrossT: 30.48, maxPayloadT: 25.53,
    twistlockSpans: [11.985], twistlockSpanW: 2.438, supportsOog: true, variantType: 'roof',
    variants: {
      closedRoof: `${ISO_GLB_BASE}container_45U6_40ft_HardTop_HighCube_ClosedRoof.glb`,
      openRoof: `${ISO_GLB_BASE}container_45U6_40ft_HardTop_HighCube_OpenRoof.glb`
    }
  },
  '22B0': {
    isoCode: '22B0', category: 'bulk_vent', legacyType: 'drybulk',
    labelVi: '20ft Hàng Rời Dry Bulk (22B0)', labelEn: '20ft Dry Bulk Container (22B0)',
    ext: { L: 6.058, W: 2.438, H: 2.591 }, int: { L: 5.898, W: 2.352, H: 2.393 },
    deckTopY: 0.165, endWallThick: 0.08, tareT: 2.45, maxGrossT: 30.48, maxPayloadT: 28.03,
    twistlockSpans: [5.853], twistlockSpanW: 2.438, supportsOog: false, variantType: 'none',
    variants: { default: `${ISO_GLB_BASE}container_22B0_20ft_DryBulk.glb` }
  },
  '22V0': {
    isoCode: '22V0', category: 'bulk_vent', legacyType: 'ventilated20',
    labelVi: '20ft Thông Gió Ventilated (22V0)', labelEn: '20ft Ventilated Container (22V0)',
    ext: { L: 6.058, W: 2.438, H: 2.591 }, int: { L: 5.898, W: 2.352, H: 2.393 },
    deckTopY: 0.165, endWallThick: 0.08, tareT: 2.40, maxGrossT: 30.48, maxPayloadT: 28.08,
    twistlockSpans: [5.853], twistlockSpanW: 2.438, supportsOog: false, variantType: 'none',
    variants: { default: `${ISO_GLB_BASE}container_22V0_20ft_Ventilated.glb` }
  }
});
