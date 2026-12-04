// @purpose: Danh mục thông số chuẩn ISO 668 thuần SI (0 DOM/Three.js) cho nhóm Container Đặc biệt: Flat Rack, ISO Tank, Platform, Double Door, Open Side & Pallet-Wide (16 mã ISO)
import { ISO_GLB_BASE } from './IsoSpecsStandard.js';

export const ISO_SPECS_SPECIAL = Object.freeze({
  '22P3': {
    isoCode: '22P3', category: 'flatrack', legacyType: 'flatrack20',
    labelVi: '20ft Flat Rack Gập Vách (22P3)', labelEn: '20ft Flat Rack Collapsible (22P3)',
    ext: { L: 6.058, W: 2.438, H: 2.591 }, collapsedH: 0.648, int: { L: 5.618, W: 2.228, H: 2.213 },
    deckTopY: 0.362, nominalDeckTopY: 0.378, endWallThick: 0.22, tareT: 2.95, maxGrossT: 34.00, maxPayloadT: 31.05,
    twistlockSpans: [5.853], twistlockSpanW: 2.438, supportsOog: true, variantType: 'wall',
    variants: {
      erected: `${ISO_GLB_BASE}container_22P3_20ft_FlatRack_Erected.glb`,
      collapsed: `${ISO_GLB_BASE}container_22P3_20ft_FlatRack_Collapsed.glb`
    }
  },
  '42P3': {
    isoCode: '42P3', category: 'flatrack', legacyType: 'flatrack',
    labelVi: '40ft Flat Rack Gập Vách (42P3)', labelEn: '40ft Flat Rack Collapsible (42P3)',
    ext: { L: 12.192, W: 2.438, H: 2.591 }, collapsedH: 0.648, int: { L: 11.652, W: 2.228, H: 1.955 },
    deckTopY: 0.620, nominalDeckTopY: 0.636, endWallThick: 0.27, tareT: 5.00, maxGrossT: 45.00, maxPayloadT: 40.00,
    twistlockSpans: [11.985], twistlockSpanW: 2.438, supportsOog: true, variantType: 'wall',
    variants: {
      erected: `${ISO_GLB_BASE}container_42P3_40ft_FlatRack_Erected.glb`,
      collapsed: `${ISO_GLB_BASE}container_42P3_40ft_FlatRack_Collapsed.glb`
    }
  },
  '45P3': {
    isoCode: '45P3', category: 'flatrack', legacyType: 'flatrack40hc',
    labelVi: '40ft Flat Rack High Cube (45P3)', labelEn: '40ft Flat Rack High Cube (45P3)',
    ext: { L: 12.192, W: 2.438, H: 2.896 }, collapsedH: 0.648, int: { L: 11.652, W: 2.228, H: 2.260 },
    deckTopY: 0.620, nominalDeckTopY: 0.636, endWallThick: 0.27, tareT: 5.24, maxGrossT: 52.50, maxPayloadT: 47.26,
    twistlockSpans: [11.985], twistlockSpanW: 2.438, supportsOog: true, variantType: 'wall',
    variants: {
      erected: `${ISO_GLB_BASE}container_45P3_40ft_FlatRack_HighCube_Erected.glb`,
      collapsed: `${ISO_GLB_BASE}container_45P3_40ft_FlatRack_HighCube_Collapsed.glb`
    }
  },
  'L5P3': {
    isoCode: 'L5P3', category: 'flatrack', legacyType: 'flatrack45hc',
    labelVi: '45ft Flat Rack High Cube (L5P3)', labelEn: '45ft Flat Rack High Cube (L5P3)',
    ext: { L: 13.716, W: 2.438, H: 2.896 }, collapsedH: 0.648, int: { L: 13.176, W: 2.228, H: 2.260 },
    deckTopY: 0.620, nominalDeckTopY: 0.636, endWallThick: 0.27, tareT: 5.95, maxGrossT: 52.50, maxPayloadT: 46.55,
    twistlockSpans: [11.985, 13.509], twistlockSpanW: 2.438, supportsOog: true, variantType: 'wall',
    variants: {
      erected: `${ISO_GLB_BASE}container_L5P3_45ft_FlatRack_HighCube_Erected.glb`,
      collapsed: `${ISO_GLB_BASE}container_L5P3_45ft_FlatRack_HighCube_Collapsed.glb`
    }
  },
  '22P1': {
    isoCode: '22P1', category: 'flatrack', legacyType: 'flatrack20fixed', fixedEnd: true,
    labelVi: '20ft Flat Rack Vách Cố Định (22P1)', labelEn: '20ft Flat Rack Fixed-End (22P1)',
    ext: { L: 6.058, W: 2.438, H: 2.591 }, int: { L: 5.618, W: 2.228, H: 2.213 },
    deckTopY: 0.362, nominalDeckTopY: 0.378, endWallThick: 0.22, tareT: 2.74, maxGrossT: 34.00, maxPayloadT: 31.26,
    twistlockSpans: [5.853], twistlockSpanW: 2.438, supportsOog: true, variantType: 'none',
    variants: { default: `${ISO_GLB_BASE}container_22P1_20ft_FlatRack_FixedEnd.glb` }
  },
  '42P1': {
    isoCode: '42P1', category: 'flatrack', legacyType: 'flatrack40fixed', fixedEnd: true,
    labelVi: '40ft Flat Rack Vách Cố Định (42P1)', labelEn: '40ft Flat Rack Fixed-End (42P1)',
    ext: { L: 12.192, W: 2.438, H: 2.591 }, int: { L: 11.652, W: 2.228, H: 1.955 },
    deckTopY: 0.620, nominalDeckTopY: 0.636, endWallThick: 0.27, tareT: 4.80, maxGrossT: 45.00, maxPayloadT: 40.20,
    twistlockSpans: [11.985], twistlockSpanW: 2.438, supportsOog: true, variantType: 'none',
    variants: { default: `${ISO_GLB_BASE}container_42P1_40ft_FlatRack_FixedEnd.glb` }
  },
  '22T6': {
    isoCode: '22T6', category: 'tank', legacyType: 'isotank', tankFrameOnly: true,
    labelVi: '20ft Bồn Lỏng ISO Tank (22T6)', labelEn: '20ft ISO Liquid Tank (22T6)',
    ext: { L: 6.058, W: 2.438, H: 2.591 }, int: { L: 5.850, W: 2.350, H: 2.350 },
    tankDiameterM: 2.35, deckTopY: 0.18, endWallThick: 0.12, tareT: 3.60, maxGrossT: 36.00, maxPayloadT: 32.40,
    twistlockSpans: [5.853], twistlockSpanW: 2.438, supportsOog: false, variantType: 'none',
    variants: { default: `${ISO_GLB_BASE}container_22T6_20ft_ISO_Tank.glb` }
  },
  '22T8': {
    isoCode: '22T8', category: 'tank', legacyType: 'isotankgas', tankFrameOnly: true,
    labelVi: '20ft Bồn Khí Áp Lực ISO Gas Tank (22T8)', labelEn: '20ft ISO Gas Tank (22T8)',
    ext: { L: 6.058, W: 2.438, H: 2.591 }, int: { L: 5.850, W: 2.350, H: 2.350 },
    tankDiameterM: 2.35, deckTopY: 0.18, endWallThick: 0.12, tareT: 6.50, maxGrossT: 36.00, maxPayloadT: 29.50,
    twistlockSpans: [5.853], twistlockSpanW: 2.438, supportsOog: false, variantType: 'none',
    variants: { default: `${ISO_GLB_BASE}container_22T8_20ft_ISO_GasTank.glb` }
  },
  '42T6': {
    isoCode: '42T6', category: 'tank', legacyType: 'isotank40', tankFrameOnly: true,
    labelVi: '40ft Bồn Khung ISO Tank (42T6)', labelEn: '40ft ISO Tank Container (42T6)',
    ext: { L: 12.192, W: 2.438, H: 2.591 }, int: { L: 11.850, W: 2.350, H: 2.350 },
    tankDiameterM: 2.35, deckTopY: 0.18, endWallThick: 0.12, tareT: 6.20, maxGrossT: 36.00, maxPayloadT: 29.80,
    twistlockSpans: [11.985], twistlockSpanW: 2.438, supportsOog: false, variantType: 'none',
    variants: { default: `${ISO_GLB_BASE}container_42T6_40ft_ISO_Tank.glb` }
  },
  '29P0': {
    isoCode: '29P0', category: 'platform', legacyType: 'platform20',
    labelVi: '20ft Sàn Phẳng Platform (29P0)', labelEn: '20ft Platform Flatbed (29P0)',
    ext: { L: 6.058, W: 2.438, H: 0.370 }, int: { L: 6.058, W: 2.438, H: 0.0 },
    deckTopY: 0.368, nominalDeckTopY: 0.370, endWallThick: 0.0, tareT: 2.52, maxGrossT: 30.48, maxPayloadT: 27.96,
    twistlockSpans: [5.853], twistlockSpanW: 2.438, supportsOog: true, variantType: 'none',
    variants: { default: `${ISO_GLB_BASE}container_29P0_20ft_Platform_Flatbed.glb` }
  },
  '42P0': {
    isoCode: '42P0', category: 'platform', legacyType: 'platform',
    labelVi: '40ft Sàn Phẳng Platform (42P0)', labelEn: '40ft Platform Flatbed (42P0)',
    ext: { L: 12.192, W: 2.438, H: 0.648 }, int: { L: 12.192, W: 2.438, H: 0.0 },
    deckTopY: 0.646, nominalDeckTopY: 0.648, endWallThick: 0.0, tareT: 4.20, maxGrossT: 45.00, maxPayloadT: 40.80,
    twistlockSpans: [11.985], twistlockSpanW: 2.438, supportsOog: true, variantType: 'none',
    variants: { default: `${ISO_GLB_BASE}container_42P0_40ft_Platform_Flatbed.glb` }
  },
  '22G2': {
    isoCode: '22G2', category: 'openside_pw', legacyType: 'doubledoor20',
    labelVi: '20ft Cửa Hai Đầu Double Door (22G2)', labelEn: '20ft Double Door Tunnel (22G2)',
    ext: { L: 6.058, W: 2.438, H: 2.591 }, int: { L: 5.898, W: 2.352, H: 2.393 },
    deckTopY: 0.165, endWallThick: 0.08, tareT: 2.38, maxGrossT: 30.48, maxPayloadT: 28.10,
    twistlockSpans: [5.853], twistlockSpanW: 2.438, supportsOog: false, variantType: 'none',
    variants: { default: `${ISO_GLB_BASE}container_22G2_20ft_DoubleDoor.glb` }
  },
  '22G3': {
    isoCode: '22G3', category: 'openside_pw', legacyType: 'openside20', hingeOverhangZ: 0.028,
    labelVi: '20ft Mở Hông Open Side (22G3)', labelEn: '20ft Open Side Container (22G3)',
    ext: { L: 6.058, W: 2.438, H: 2.591 }, int: { L: 5.898, W: 2.280, H: 2.350 },
    deckTopY: 0.165, endWallThick: 0.08, tareT: 2.95, maxGrossT: 30.48, maxPayloadT: 27.53,
    twistlockSpans: [5.853], twistlockSpanW: 2.438, supportsOog: false, variantType: 'none',
    variants: { default: `${ISO_GLB_BASE}container_22G3_20ft_OpenSide.glb` }
  },
  '45G3': {
    isoCode: '45G3', category: 'openside_pw', legacyType: 'openside40hc', hingeOverhangZ: 0.028,
    labelVi: '40ft HC Mở Hông Open Side (45G3)', labelEn: '40ft HC Open Side Container (45G3)',
    ext: { L: 12.192, W: 2.438, H: 2.896 }, int: { L: 12.032, W: 2.280, H: 2.655 },
    deckTopY: 0.165, endWallThick: 0.08, tareT: 5.40, maxGrossT: 30.48, maxPayloadT: 25.08,
    twistlockSpans: [11.985], twistlockSpanW: 2.438, supportsOog: false, variantType: 'none',
    variants: { default: `${ISO_GLB_BASE}container_45G3_40ft_OpenSide_HighCube.glb` }
  },
  '4EG1': {
    isoCode: '4EG1', category: 'openside_pw', legacyType: 'palletwide40hc', isPalletWide: true,
    labelVi: '40ft HC Pallet-Wide 2.5m (4EG1)', labelEn: '40ft HC Pallet-Wide 2.5m (4EG1)',
    ext: { L: 12.192, W: 2.500, H: 2.896 }, int: { L: 12.032, W: 2.440, H: 2.698 },
    deckTopY: 0.165, endWallThick: 0.08, tareT: 4.25, maxGrossT: 34.00, maxPayloadT: 29.75,
    twistlockSpans: [11.985], twistlockSpanW: 2.438, supportsOog: false, variantType: 'none',
    variants: { default: `${ISO_GLB_BASE}container_4EG1_40ft_PalletWide_HighCube.glb` }
  },
  'LEG1': {
    isoCode: 'LEG1', category: 'openside_pw', legacyType: 'palletwide45hc', isPalletWide: true,
    labelVi: '45ft HC Pallet-Wide 2.5m (LEG1)', labelEn: '45ft HC Pallet-Wide 2.5m (LEG1)',
    ext: { L: 13.716, W: 2.500, H: 2.896 }, int: { L: 13.556, W: 2.440, H: 2.698 },
    deckTopY: 0.165, endWallThick: 0.08, tareT: 4.95, maxGrossT: 34.00, maxPayloadT: 29.05,
    twistlockSpans: [11.985, 13.509], twistlockSpanW: 2.438, supportsOog: false, variantType: 'none',
    variants: { default: `${ISO_GLB_BASE}container_LEG1_45ft_PalletWide_HighCube.glb` }
  }
});
