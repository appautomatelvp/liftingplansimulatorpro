// @purpose: Hằng số & công thức hình học thuần SI chuẩn ISO 668/1161 cho Ngáng QC/STS Spreader (port 1:1 từ STS.html, 0 DOM/Three.js, 0% thương hiệu hãng)

export const STS_ISO = Object.freeze({
  WIDTH_EXT: 2.438,
  HALF_WIDTH_EXT: 1.219,
  Z_TWISTLOCK: 1.1295,
  END_OFFSET_X: 0.1025,
  MAIN_FRAME_HALF_X: 2.700,
  ENDBEAM_INNER_X: 0.175,
  ENDBEAM_OUTER_X: 0.096,
  ENDBEAM_HALF_Z: 1.212,
  SLIDING_BEAM_LEN: 5.000,
  OHF_CLEAR_H: 2.438,
  PADEYE_OFFSET_FROM_OUTER_X: 0.035,
  PADEYE_MOUNT_Y: 0.280,
  PADEYE_SCALE: 0.92,
  PADEYE_PIN_DROP_Y: 0.1058,
  PADEYE_PIN_Y: 0.1742,
  PADEYE_BOTTOM_Y: 0.09876,
  PADEYE_Z: 0.875,
  PADEYE_HOLE_RADIUS_M: 0.0322,
  APP_SEATING_OFFSET_Y: -0.340,
  HEADBLOCK_BASE_Y: 1.480,
  MAIN_FRAME_TOP_Y: 1.210
});

export const STS_ISO_MODES = Object.freeze({
  '20ft': {
    code: '20ft', sizeFt: 20, labelVi: '20ft Tiêu chuẩn (6.058m)', labelEn: '20ft Standard (6.058m)',
    len: 6.058, pitch: 5.853, xOuter: 2.9265, isTwin: false, gap: 0.400, xInner: 0.3025, twinDropY: 0.290,
    tareT: 11.2, swlT: 41.0, lugSwlT: 40.0, defaultIsoCode: '22G1'
  },
  '30ft': {
    code: '30ft', sizeFt: 30, labelVi: '30ft Trung gian (9.125m)', labelEn: '30ft Intermediate (9.125m)',
    len: 9.125, pitch: 8.918, xOuter: 4.4590, isTwin: false, gap: 0.400, xInner: 0.3025, twinDropY: 0.290,
    tareT: 11.8, swlT: 41.0, lugSwlT: 40.0, defaultIsoCode: '42G1'
  },
  '40ft': {
    code: '40ft', sizeFt: 40, labelVi: '40ft Tiêu chuẩn (12.192m)', labelEn: '40ft Standard (12.192m)',
    len: 12.192, pitch: 11.985, xOuter: 5.9925, isTwin: false, gap: 0.400, xInner: 0.3025, twinDropY: 0.290,
    tareT: 12.2, swlT: 41.0, lugSwlT: 40.0, defaultIsoCode: '42G1'
  },
  '45ft': {
    code: '45ft', sizeFt: 45, labelVi: '45ft High-Cube (13.716m)', labelEn: '45ft High-Cube (13.716m)',
    len: 13.716, pitch: 13.509, xOuter: 6.7545, isTwin: false, gap: 0.400, xInner: 0.3025, twinDropY: 0.290,
    tareT: 12.8, swlT: 41.0, lugSwlT: 40.0, defaultIsoCode: 'L5G1'
  },
  '2x20ft_cell': {
    code: '2x20ft_cell', sizeFt: 40, labelVi: 'Twin 2×20ft Khít Hầm (76mm)', labelEn: 'Twin 2×20ft Cell-Guide (76mm)',
    len: 12.192, pitch: 5.853, xOuter: 5.9935, isTwin: true, gap: 0.076, xInner: 0.1405, twinDropY: 0.000,
    tareT: 12.5, swlT: 65.0, lugSwlT: 40.0, defaultIsoCode: '22G1'
  },
  '2x20ft_sep': {
    code: '2x20ft_sep', sizeFt: 40, labelVi: 'Twin 2×20ft Hở Khung (400mm)', labelEn: 'Twin 2×20ft Separated (400mm)',
    len: 12.516, pitch: 5.853, xOuter: 6.1555, isTwin: true, gap: 0.400, xInner: 0.3025, twinDropY: 0.000,
    tareT: 12.5, swlT: 65.0, lugSwlT: 40.0, defaultIsoCode: '22G1'
  }
});

export const STS_EQUIPMENT_SPECS = Object.freeze({
  single_sts: {
    code: 'SL-SL41',
    nameVi: 'Ngáng QC Ống Lồng Đơn',
    nameEn: 'Single-Lift Telescopic QC Spreader',
    swlT: 41.0,
    tareT: 9.5,
    lugsText: '4 × 10 T OOG LUGS',
    stencil: 'SWL 41T · ISO 668'
  },
  twin_sts: {
    code: 'SL-TL65',
    nameVi: 'Ngáng QC Ống Lồng Kép Twin-Lift',
    nameEn: 'Twin-Lift Telescopic QC Spreader',
    swlT: 65.0,
    singleSwlT: 41.0,
    tareT: 12.2,
    lugsText: '4 × 10 T OOG LUGS',
    stencil: 'SWL 41T / TWIN 65T'
  },
  headblock: {
    code: 'SL-HB65',
    nameVi: 'Cụm Puly Đầu Ngáng QC',
    nameEn: 'QC Headblock Sheave Assembly',
    swlT: 65.0,
    tareT: 5.5,
    lugsText: '4 × 16.25 T PAD-EYES',
    stencil: 'HEADBLOCK SWL 65T'
  }
});

export const STS_FLIPPER_KEYS = Object.freeze(['FL', 'FR', 'RL', 'RR']);

export function normalizeStsIsoMode(raw) {
  if (typeof raw === 'number') {
    if (raw >= 44) return '45ft';
    if (raw >= 38) return '40ft';
    if (raw >= 28) return '30ft';
    return '20ft';
  }
  const s = String(raw || '').trim().toLowerCase();
  if (s === '2x20ft_cell' || s === 'twin_2x20_cell' || s === 'twin_cell' || s === 'twin20_cell') return '2x20ft_cell';
  if (s === '2x20ft_sep' || s === 'twin_2x20_sep400' || s === 'twin_2x20' || s === 'twin') return '2x20ft_sep';
  if (s.includes('45')) return '45ft';
  if (s.includes('30')) return '30ft';
  if (s.includes('20')) return '20ft';
  return '40ft';
}

export function resolveStsIsoTargets(config = {}) {
  const modeKey = normalizeStsIsoMode(config.mode ?? config.sizeFt ?? '40ft');
  const hasTwinLift = config.hasTwinLift !== false;
  const effMode = (!hasTwinLift && modeKey.startsWith('2x20ft')) ? '40ft' : modeKey;
  const spec = STS_ISO_MODES[effMode] || STS_ISO_MODES['40ft'];
  const twinGap = effMode === '2x20ft_sep'
    ? Math.max(0.076, Math.min(1.600, Number(config.twinGap) || spec.gap))
    : spec.gap;
  const isTwin = Boolean(spec.isTwin);
  const xInner = isTwin ? (twinGap * 0.5 + STS_ISO.END_OFFSET_X) : spec.xInner;
  const xOuter = isTwin ? (xInner + STS_ISO_MODES['20ft'].pitch) : spec.xOuter;
  const extLenM = +(xOuter * 2 + STS_ISO.ENDBEAM_OUTER_X * 2).toFixed(3);
  const equipmentSpec = hasTwinLift ? STS_EQUIPMENT_SPECS.twin_sts : STS_EQUIPMENT_SPECS.single_sts;
  const tareT = hasTwinLift ? spec.tareT : +(spec.tareT - 2.2).toFixed(1);
  const swlT = isTwin ? 65.0 : 41.0;

  return {
    effMode,
    sizeFt: spec.sizeFt,
    isTwin,
    hasTwinLift,
    gap: twinGap,
    xOuter,
    xInner,
    twinDropY: isTwin ? 0.000 : 0.290,
    extLenM,
    extWidthM: STS_ISO.WIDTH_EXT,
    tareT,
    swlT,
    lugSwlT: spec.lugSwlT,
    equipmentSpec
  };
}

export function computeStsTwistlockLocals(config = {}, seatingOffsetY = 0) {
  const t = resolveStsIsoTargets(config);
  const y = Number(seatingOffsetY) || 0;
  const pts = [];
  for (const xSide of [-1, 1]) {
    for (const zSide of [-1, 1]) {
      pts.push({
        id: `OUTER_${zSide > 0 ? 'F' : 'R'}${xSide < 0 ? 'L' : 'R'}`,
        role: 'outer',
        xSide,
        zSide,
        x: +(xSide * t.xOuter).toFixed(4),
        y: +y.toFixed(4),
        z: +(zSide * STS_ISO.Z_TWISTLOCK).toFixed(4)
      });
    }
  }
  if (t.isTwin) {
    for (const xSide of [-1, 1]) {
      for (const zSide of [-1, 1]) {
        pts.push({
          id: `INNER_${zSide > 0 ? 'F' : 'R'}${xSide < 0 ? 'L' : 'R'}`,
          role: 'inner',
          xSide,
          zSide,
          x: +(xSide * t.xInner).toFixed(4),
          y: +(y + t.twinDropY).toFixed(4),
          z: +(zSide * STS_ISO.Z_TWISTLOCK).toFixed(4)
        });
      }
    }
  }
  return pts;
}

export function computeStsLiftingPointsLocal(config = {}, seatingOffsetY = 0) {
  const t = resolveStsIsoTargets(config);
  const yPin = +(Number(seatingOffsetY || 0) + STS_ISO.PADEYE_PIN_Y).toFixed(4);
  const pts = [];
  for (const xSide of [-1, 1]) {
    for (const zSide of [-1, 1]) {
      const x = +(xSide * (t.xOuter - STS_ISO.PADEYE_OFFSET_FROM_OUTER_X)).toFixed(4);
      const z = +(zSide * STS_ISO.PADEYE_Z).toFixed(4);
      pts.push({
        id: `LUG_${zSide > 0 ? 'F' : 'R'}${xSide < 0 ? 'L' : 'R'}`,
        xSide,
        zSide,
        x,
        y: yPin,
        z,
        boreAxis: 'x',
        holeRadiusM: STS_ISO.PADEYE_HOLE_RADIUS_M,
        wllT: 10.0
      });
    }
  }
  return pts;
}

export function computeStsBoundsMetrics(config = {}, seatingOffsetY = 0) {
  const t = resolveStsIsoTargets(config);
  const baseY = Number(seatingOffsetY) || 0;
  const topY = +(baseY + (config.withHeadblock ? 2.280 : STS_ISO.HEADBLOCK_BASE_Y)).toFixed(4);
  return {
    effMode: t.effMode,
    sizeFt: t.sizeFt,
    isTwin: t.isTwin,
    extLenM: t.extLenM,
    extWidthM: STS_ISO.WIDTH_EXT,
    twistlockSpanX: +(t.xOuter * 2).toFixed(4),
    twistlockSpanZ: +(STS_ISO.Z_TWISTLOCK * 2).toFixed(4),
    seatingPlaneY: +baseY.toFixed(4),
    topFrameY: topY,
    totalHeightM: +(topY - baseY).toFixed(4),
    padEyePinY: +(baseY + STS_ISO.PADEYE_PIN_Y).toFixed(4),
    padEyeClearanceAboveSeatM: STS_ISO.PADEYE_BOTTOM_Y,
    tareT: t.tareT,
    swlT: t.swlT
  };
}
