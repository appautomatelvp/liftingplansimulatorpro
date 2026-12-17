// @purpose: Nguồn chân lý thuần SI (0 DOM/Three.js) cho toàn bộ 6 dòng thiết bị QC/STS + Tandem Headblock port 1:1 từ STS.html (0% thương hiệu hãng thứ 3)

export const STS_SUITE_ISO = Object.freeze({
  WIDTH_EXT: 2.438, HALF_WIDTH_EXT: 1.219, Z_TWISTLOCK: 1.1295, END_OFFSET_X: 0.1025,
  MAIN_FRAME_HALF_X: 2.700, ENDBEAM_INNER_X: 0.175, ENDBEAM_OUTER_X: 0.096, ENDBEAM_HALF_Z: 1.212,
  SLIDING_BEAM_LEN: 5.000, OHF_CLEAR_H: 2.438, OHF_INTERIOR_CLEAR_H: 2.000,
  HEADBLOCK_BASE_Y: 1.480, HOOK_BEAM_TOP_Y: 2.250, SHEAVE_PITCH_RADIUS: 0.324,
  PADEYE_OFFSET_X: 0.035, PADEYE_MOUNT_Y: 0.280, PADEYE_PIN_Y: 0.1742, PADEYE_BOTTOM_Y: 0.09876,
  PADEYE_Z: 0.875, PADEYE_HOLE_RADIUS_M: 0.0322, APP_SEATING_OFFSET_Y: -0.340
});

export const STS_SUITE_FAMILIES = Object.freeze(['twin_sts', 'single_sts', 'tandem_sts', 'ohf', 'hook_beam', 'headblock']);
export const STS_FLIPPER_KEYS = Object.freeze(['FL', 'FR', 'RL', 'RR']);

export const STS_SUITE_MODES = Object.freeze({
  '20ft': { code: '20ft', sizeFt: 20, label: '1×20ft ISO', labelVi: '20ft Tiêu chuẩn (6.058m)', labelEn: '20ft Standard (6.058m)', extL: 6.058, len: 6.058, pitch: 5.853, xOuter: 2.9265, twin: false, isTwin: false, gap: 0.400, xInner: 0.3025, twinDropY: 0.290, defaultIsoCode: '22G1' },
  '30ft': { code: '30ft', sizeFt: 30, label: '1×30ft ISO', labelVi: '30ft Trung gian (9.125m)', labelEn: '30ft Intermediate (9.125m)', extL: 9.125, len: 9.125, pitch: 8.918, xOuter: 4.4590, twin: false, isTwin: false, gap: 0.400, xInner: 0.3025, twinDropY: 0.290, defaultIsoCode: '42G1' },
  '40ft': { code: '40ft', sizeFt: 40, label: '1×40ft ISO', labelVi: '40ft Tiêu chuẩn (12.192m)', labelEn: '40ft Standard (12.192m)', extL: 12.192, len: 12.192, pitch: 11.985, xOuter: 5.9925, twin: false, isTwin: false, gap: 0.400, xInner: 0.3025, twinDropY: 0.290, defaultIsoCode: '42G1' },
  '45ft': { code: '45ft', sizeFt: 45, label: '1×45ft ISO', labelVi: '45ft High-Cube (13.716m)', labelEn: '45ft High-Cube (13.716m)', extL: 13.716, len: 13.716, pitch: 13.509, xOuter: 6.7545, twin: false, isTwin: false, gap: 0.400, xInner: 0.3025, twinDropY: 0.290, defaultIsoCode: 'L5G1' },
  '2x20ft_cell': { code: '2x20ft_cell', sizeFt: 40, label: '2×20ft Cell (76mm)', labelVi: 'Twin 2×20ft Khít Hầm (76mm)', labelEn: 'Twin 2×20ft Cell-Guide (76mm)', extL: 12.192, len: 12.192, pitch: 5.853, xOuter: 5.9935, twin: true, isTwin: true, gap: 0.076, xInner: 0.1405, twinDropY: 0.000, defaultIsoCode: '22G1' },
  '2x20ft_sep': { code: '2x20ft_sep', sizeFt: 40, label: '2×20ft Separated', labelVi: 'Twin 2×20ft Hở Khung (400mm)', labelEn: 'Twin 2×20ft Separated (400mm)', extL: 12.516, len: 12.516, pitch: 5.853, xOuter: 6.1555, twin: true, isTwin: true, gap: 0.400, xInner: 0.3025, twinDropY: 0.000, defaultIsoCode: '22G1' }
});

export const STS_OHF_ASSETS = Object.freeze({
  '20ft': { sizeFt: 20, rootName: 'OHF_20ft_OverHeight_Frame', extL: 6.058, extW: 2.438, spanL: 5.853, spanW: 2.259, clearH: 2.000, seatingY: 0.065, spreaderLockY: 2.503, tareT: 2.3, swlT: 50.0, proofLoadT: 62.5 },
  '40ft': { sizeFt: 40, rootName: 'OHF_40ft_OverHeight_Frame', extL: 12.192, extW: 2.438, spanL: 11.985, spanW: 2.259, clearH: 2.000, seatingY: 0.065, spreaderLockY: 2.503, tareT: 3.2, swlT: 50.0, proofLoadT: 62.5 },
  '45ft': { sizeFt: 45, rootName: 'OHF_45ft_OverHeight_Frame', extL: 13.716, extW: 2.438, spanL: 13.509, spanW: 2.259, clearH: 2.000, seatingY: 0.065, spreaderLockY: 2.503, tareT: 3.6, swlT: 50.0, proofLoadT: 62.5 }
});

export const STS_SUITE_SPECS = Object.freeze({
  headblock: {
    id: 'headblock', code: 'SL-HB65', nameVi: 'Cụm Puly Đầu Ngáng Headblock (SL-HB65)', nameEn: 'QC Headblock Sheave Assembly (SL-HB65)',
    title: 'STS QUAY CRANE HEADBLOCK — MODEL SL-HB65', stencil: 'STS HEADBLOCK • SWL 65T • LUGS 4×12.5T',
    swlText: 'SWL: 65,000 KG (TWISTLOCKS) | LUGS: 4 × 12,500 KG (50T)',
    swlT: 65.0, singleSwlT: 65.0, lugSwlT: 50.0, tareT: 5.5, proofLoadT: 81.25,
    standard: 'ISO 668 • ISO 1161 • Ref Engineering Calc', notes: 'MAX TILT/TRIM ±5° • SAFETY FACTOR ≥ 3:1 YIELD'
  },
  tandem_headblock: {
    id: 'tandem_headblock', code: 'SL-THB100', nameVi: 'Đầu Ngáng Đôi Tandem Headblock (SL-THB100)', nameEn: 'STS Tandem Headblock (SL-THB100)',
    title: 'STS TANDEM HEADBLOCK — MODEL SL-THB100', stencil: 'TANDEM HEADBLOCK • SWL 100T (2×50T)',
    swlText: 'SWL: 100,000 KG (2 × 50,000 KG) | DUAL INTERLOCK',
    swlT: 100.0, singleSwlT: 100.0, lugSwlT: 50.0, tareT: 12.5, proofLoadT: 125.0,
    standard: 'ISO 668 • ISO 1161 • Ref Engineering Calc', notes: 'MAX LOAD IMBALANCE ≤ 10% • DUAL HYD SPACING'
  },
  single_sts: {
    id: 'single_sts', code: 'SL-SL41', nameVi: 'Ngáng QC Đơn Single-Lift (SL-SL41)', nameEn: 'Single-Lift STS Spreader (SL-SL41)',
    title: 'SINGLE-LIFT STS SPREADER — MODEL SL-SL41', stencil: 'SWL 41T SINGLE • LUGS 4×10T',
    swlText: 'SWL: 41,000 KG (20/30/40/45FT) | LUGS: 4 × 10,000 KG',
    swlT: 41.0, singleSwlT: 41.0, lugSwlT: 40.0, tareT: 9.5, proofLoadT: 51.25,
    standard: 'ISO 668 • ISO 1161 • Ref Engineering Calc', notes: 'MAX ECCENTRICITY ±10% • CELL-GUIDE FIT'
  },
  twin_sts: {
    id: 'twin_sts', code: 'SL-TL65', nameVi: 'Ngáng QC Kép Twin-Lift (SL-TL65)', nameEn: 'Twin-Lift STS Spreader (SL-TL65)',
    title: 'TWIN-LIFT STS SPREADER — MODEL SL-TL65', stencil: 'SWL 41T SINGLE / TWIN 2×32.5T (65T)',
    swlText: 'SWL: 41,000 KG SINGLE | 2 × 32,500 KG = 65,000 KG TWIN',
    swlT: 65.0, singleSwlT: 41.0, lugSwlT: 40.0, tareT: 12.2, proofLoadT: 81.25,
    standard: 'ISO 668 • ISO 1161 • Ref Engineering Calc', notes: 'TWIN GAP 76–1600MM • MAX ECCENTRICITY ±10%'
  },
  tandem_sts: {
    id: 'tandem_sts', code: 'SL-TD100', nameVi: 'Ngáng QC Đôi Tandem 2×40 / 4×20 (SL-TD100)', nameEn: 'Tandem STS Spreader 2×40 / 4×20 (SL-TD100)',
    title: 'TANDEM STS SPREADER — MODEL SL-TD100', stencil: 'TANDEM SWL 100T (2×50T / 4×25T)',
    swlText: 'SWL: 100,000 KG (2×40FT OR 4×20FT QUAD-LIFT)',
    swlT: 100.0, singleSwlT: 100.0, lugSwlT: 80.0, tareT: 26.0, proofLoadT: 125.0,
    standard: 'ISO 668 • ISO 1161 • Ref Engineering Calc', notes: 'END-FACE INNER FLIPPERS • ZERO GAP CROSSING'
  },
  ohf: {
    id: 'ohf', code: 'SL-OHF50', nameVi: 'Khung Nâng Quá Khổ OHF +2.0m (SL-OHF50)', nameEn: 'Over-Height Frame OHF +2.0m (SL-OHF50)',
    title: 'OVER-HEIGHT FRAME — MODEL SL-OHF50', stencil: 'OVER-HEIGHT FRAME • SWL 50T • CLEAR H 2.0M',
    swlText: 'SWL: 50,000 KG | CLEAR HEIGHT: 2.00 M (SEAT 2.438 M)',
    swlT: 50.0, singleSwlT: 50.0, lugSwlT: 40.0, tareT: 3.2, proofLoadT: 62.5,
    standard: 'ISO 668 • ISO 1161 • Ref Engineering Calc', notes: 'MECH INTERLOCKED TWISTLOCKS • SNAG-FREE PROFILE'
  },
  hook_beam: {
    id: 'hook_beam', code: 'SL-CHB65', nameVi: 'Dầm Móc Cẩu Hạng Nặng Ramshorn (SL-CHB65)', nameEn: 'Heavy-Lift Cargo Hook Beam (SL-CHB65)',
    title: 'HEAVY-LIFT CARGO HOOK BEAM — MODEL SL-CHB65', stencil: 'CARGO HOOK BEAM • SWL 65T (DIN 15402B)',
    swlText: 'SWL: 65,000 KG RAMSHORN HOOK | AUX LUGS: 4 × 12.5T',
    swlT: 65.0, singleSwlT: 65.0, lugSwlT: 50.0, tareT: 4.5, proofLoadT: 81.25,
    standard: 'ISO 668 • ISO 1161 • DIN 15402B • Ref Calc', notes: '360° AXIAL SWIVEL • SAFETY LATCH MANDATORY'
  }
});

export function normalizeStsFleet(raw) {
  const s = String(raw || '').trim().toLowerCase();
  if (STS_SUITE_FAMILIES.includes(s)) return s;
  if (s.includes('tandem') || s.includes('quad')) return 'tandem_sts';
  if (s.includes('single')) return 'single_sts';
  if (s.includes('hook') || s.includes('ramshorn') || s.includes('chb')) return 'hook_beam';
  if (s.includes('headblock') || s === 'hb') return 'headblock';
  if (s.includes('ohf') || s.includes('overheight')) return 'ohf';
  return 'twin_sts';
}

export function normalizeStsSizeMode(raw) {
  if (typeof raw === 'number') return raw >= 44 ? '45ft' : (raw >= 38 ? '40ft' : (raw >= 28 ? '30ft' : '20ft'));
  const s = String(raw || '').trim().toLowerCase();
  if (s === '2x20ft_cell' || s === 'twin_2x20_cell' || s === 'twin_cell' || s === 'quad_4x20') return '2x20ft_cell';
  if (s === '2x20ft_sep' || s === 'twin_2x20_sep400' || s === 'twin_2x20' || s === 'twin') return '2x20ft_sep';
  if (s.includes('45')) return '45ft';
  if (s.includes('30')) return '30ft';
  if (s.includes('20')) return '20ft';
  return '40ft';
}

export function resolveOhfSizeKey(mode) {
  const m = normalizeStsSizeMode(mode);
  return m === '20ft' ? '20ft' : (m === '45ft' ? '45ft' : '40ft');
}

export function computeStsTargets(fleetRaw = 'twin_sts', modeRaw = '40ft', twinGapRaw = 0.400, tandemGapRaw = 0.400) {
  const fleet = normalizeStsFleet(fleetRaw);
  const modeKey = normalizeStsSizeMode(modeRaw);
  let effMode = modeKey;
  if (fleet === 'single_sts' && modeKey.startsWith('2x20ft')) effMode = '40ft';
  else if (fleet === 'ohf') effMode = resolveOhfSizeKey(modeKey);
  else if (fleet === 'tandem_sts' && modeKey === '30ft') effMode = '40ft';

  const spec = STS_SUITE_MODES[effMode] || STS_SUITE_MODES['40ft'];
  const isTwin = Boolean(spec.twin && (fleet === 'twin_sts' || fleet === 'tandem_sts'));
  const gap = effMode === '2x20ft_sep' ? Math.max(0.076, Math.min(1.600, Number(twinGapRaw) || spec.gap)) : spec.gap;
  const tandemGap = Math.max(0.120, Math.min(1.600, Number(tandemGapRaw) || 0.400));
  const xInner = isTwin ? (gap * 0.5 + STS_SUITE_ISO.END_OFFSET_X) : 0.3025;
  const xOuter = isTwin ? (xInner + STS_SUITE_MODES['20ft'].pitch) : spec.xOuter;
  const tandemZ = STS_SUITE_ISO.HALF_WIDTH_EXT + tandemGap * 0.5;
  const equip = STS_SUITE_SPECS[fleet] || STS_SUITE_SPECS.twin_sts;
  const ohfAsset = STS_OHF_ASSETS[resolveOhfSizeKey(effMode)];
  const tareT = fleet === 'ohf' ? +(STS_SUITE_SPECS.twin_sts.tareT + ohfAsset.tareT).toFixed(2) : equip.tareT;
  const swlT = fleet === 'twin_sts' ? (isTwin ? equip.swlT : equip.singleSwlT) : equip.swlT;
  if (fleet === 'hook_beam' || fleet === 'headblock') {
    const fixedX = fleet === 'hook_beam' ? 2.400 : 2.320;
    const fixedL = fleet === 'hook_beam' ? 5.360 : 5.200;
    const fixedW = fleet === 'hook_beam' ? 2.040 : 2.200;
    return {
      fleet, effMode: '40ft', sizeFt: 20, isTwin: false, gap: 0, tandemGap: 0, tandemZ: 0,
      xOuter: fixedX, xInner: 0.3025, twinDropY: 0.290,
      extLenM: fixedL, extWidthM: fixedW,
      tareT, swlT, lugSwlT: equip.lugSwlT, equipmentSpec: equip, ohfAsset
    };
  }

  return {
    fleet, effMode, sizeFt: spec.sizeFt, isTwin, gap, tandemGap, tandemZ,
    xOuter, xInner, twinDropY: isTwin ? 0.000 : 0.290,
    extLenM: +(xOuter * 2 + STS_SUITE_ISO.ENDBEAM_OUTER_X * 2).toFixed(3),
    extWidthM: fleet === 'tandem_sts' ? +(STS_SUITE_ISO.WIDTH_EXT * 2 + tandemGap).toFixed(3) : STS_SUITE_ISO.WIDTH_EXT,
    tareT, swlT, lugSwlT: equip.lugSwlT, equipmentSpec: equip, ohfAsset
  };
}

export function computeStsLiftingPointsLocal(fleetRaw = 'twin_sts', xOuter = 5.9925, tandemGap = 0.400, offsetY = 0) {
  const fleet = normalizeStsFleet(fleetRaw);
  const dy = Number(offsetY) || 0;
  const pts = [];
  if (fleet === 'headblock') {
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      pts.push({ id: `HB_LUG_${sz > 0 ? 'F' : 'R'}${sx < 0 ? 'L' : 'R'}`, role: 'headblock_lug', xSide: sx, zSide: sz, x: +(sx * 2.320).toFixed(4), y: +(1.584 + dy).toFixed(4), z: +(sz * 1.018).toFixed(4), wllT: 12.5 });
    }
    return pts;
  }
  if (fleet === 'hook_beam') {
    pts.push({ id: 'RAMSHORN_L', role: 'ramshorn', xSide: -1, zSide: 0, x: -0.314, y: +(0.720 + dy).toFixed(4), z: 0, wllT: 32.5 });
    pts.push({ id: 'RAMSHORN_R', role: 'ramshorn', xSide: 1, zSide: 0, x: 0.314, y: +(0.720 + dy).toFixed(4), z: 0, wllT: 32.5 });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      pts.push({ id: `CHB_LUG_${sz > 0 ? 'F' : 'R'}${sx < 0 ? 'L' : 'R'}`, role: 'aux_lug', xSide: sx, zSide: sz, x: +(sx * 2.400).toFixed(4), y: +(1.564 + dy).toFixed(4), z: +(sz * 0.800).toFixed(4), wllT: 12.5 });
    }
    return pts;
  }
  const laneOffsets = fleet === 'tandem_sts' ? [-(STS_SUITE_ISO.HALF_WIDTH_EXT + tandemGap * 0.5), STS_SUITE_ISO.HALF_WIDTH_EXT + tandemGap * 0.5] : [0];
  laneOffsets.forEach((zLane, li) => {
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      pts.push({
        id: `${fleet === 'tandem_sts' ? `T${li + 1}_` : ''}LUG_${sz > 0 ? 'F' : 'R'}${sx < 0 ? 'L' : 'R'}`,
        role: 'spreader_oog_lug', lane: li, xSide: sx, zSide: sz,
        x: +(sx * (xOuter - STS_SUITE_ISO.PADEYE_OFFSET_X)).toFixed(4),
        y: +(STS_SUITE_ISO.PADEYE_PIN_Y + dy).toFixed(4),
        z: +(zLane + sz * STS_SUITE_ISO.PADEYE_Z).toFixed(4),
        boreAxis: 'x', holeRadiusM: STS_SUITE_ISO.PADEYE_HOLE_RADIUS_M, wllT: 10.0
      });
    }
  });
  return pts;
}

export function computeStsTwistlockPointsLocal(fleetRaw = 'twin_sts', targetsInput = null, tandemGapRaw = 0.400, offsetY = 0) {
  const fleet = normalizeStsFleet(fleetRaw);
  const t = targetsInput || computeStsTargets(fleet, '40ft', 0.400, tandemGapRaw);
  const dy = Number(offsetY) || 0;
  if (fleet === 'headblock') {
    return [[-2.40, -0.80], [2.40, -0.80], [-2.40, 0.80], [2.40, 0.80]].map(([x, z], idx) => ({
      id: `HB_TL_${idx}`, role: 'headblock', xSide: Math.sign(x), zSide: Math.sign(z), x, y: +(STS_SUITE_ISO.HEADBLOCK_BASE_Y + dy).toFixed(4), z
    }));
  }
  if (fleet === 'hook_beam') return [];
  const laneOffsets = fleet === 'tandem_sts' ? [-t.tandemZ, t.tandemZ] : [0];
  const pts = [];
  laneOffsets.forEach((zLane, li) => {
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      pts.push({ id: `${fleet === 'tandem_sts' ? `L${li}_` : ''}OUTER_${sz > 0 ? 'F' : 'R'}${sx < 0 ? 'L' : 'R'}`, role: 'outer', lane: li, xSide: sx, zSide: sz, x: +(sx * t.xOuter).toFixed(4), y: +dy.toFixed(4), z: +(zLane + sz * STS_SUITE_ISO.Z_TWISTLOCK).toFixed(4) });
    }
    if (t.isTwin) {
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        pts.push({ id: `${fleet === 'tandem_sts' ? `L${li}_` : ''}INNER_${sz > 0 ? 'F' : 'R'}${sx < 0 ? 'L' : 'R'}`, role: 'inner', lane: li, xSide: sx, zSide: sz, x: +(sx * t.xInner).toFixed(4), y: +(dy + t.twinDropY).toFixed(4), z: +(zLane + sz * STS_SUITE_ISO.Z_TWISTLOCK).toFixed(4) });
      }
    }
  });
  return pts;
}

export function getStsEquipmentMassSummary(fleetRaw = 'twin_sts', modeRaw = '40ft', showHeadblock = true) {
  const t = computeStsTargets(fleetRaw, modeRaw);
  const hbSpec = t.fleet === 'tandem_sts' ? STS_SUITE_SPECS.tandem_headblock : STS_SUITE_SPECS.headblock;
  const headblockTareT = (t.fleet === 'headblock') ? 0 : (showHeadblock ? hbSpec.tareT : 0);
  const totalTareT = +(t.tareT + headblockTareT).toFixed(2);
  return { fleet: t.fleet, code: t.equipmentSpec.code, gearTareT: t.tareT, headblockTareT, totalTareT, swlT: t.swlT, lugSwlT: t.lugSwlT };
}
