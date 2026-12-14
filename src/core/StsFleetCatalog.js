// @purpose: Facade danh mục 6 dòng thiết bị QC/STS đọc 100% từ nguồn chân lý duy nhất src/core/sts/StsSuiteSpecs.js (0 DOM/Three.js, 0 bản sao thông số cũ)
import {
  STS_SUITE_ISO, STS_SUITE_MODES, STS_OHF_ASSETS, STS_SUITE_SPECS,
  computeStsTargets, normalizeStsFleet, normalizeStsSizeMode
} from './sts/StsSuiteSpecs.js';

export const STS_FLEET_CATALOG = Object.freeze([
  { id: 'twin_20', fleet: 'twin_sts', mode: '20ft', ft: 20, outerL: 6.058, outerW: STS_SUITE_ISO.WIDTH_EXT, spanX: 5.853, spanZ: 2.259, tareT: STS_SUITE_SPECS.twin_sts.tareT, swlT: STS_SUITE_SPECS.twin_sts.singleSwlT, code: 'SL-TL65', labelVi: 'Ngáng STS Twin-Lift 20ft (SL-TL65)', labelEn: 'STS Twin-Lift Spreader 20ft (SL-TL65)' },
  { id: 'twin_30', fleet: 'twin_sts', mode: '30ft', ft: 30, outerL: 9.125, outerW: STS_SUITE_ISO.WIDTH_EXT, spanX: 8.918, spanZ: 2.259, tareT: STS_SUITE_SPECS.twin_sts.tareT, swlT: STS_SUITE_SPECS.twin_sts.singleSwlT, code: 'SL-TL65', labelVi: 'Ngáng STS Twin-Lift 30ft (SL-TL65)', labelEn: 'STS Twin-Lift Spreader 30ft (SL-TL65)' },
  { id: 'twin_40', fleet: 'twin_sts', mode: '40ft', ft: 40, outerL: 12.192, outerW: STS_SUITE_ISO.WIDTH_EXT, spanX: 11.985, spanZ: 2.259, tareT: STS_SUITE_SPECS.twin_sts.tareT, swlT: STS_SUITE_SPECS.twin_sts.singleSwlT, code: 'SL-TL65', labelVi: 'Ngáng STS Twin-Lift 40ft (SL-TL65)', labelEn: 'STS Twin-Lift Spreader 40ft (SL-TL65)' },
  { id: 'twin_45', fleet: 'twin_sts', mode: '45ft', ft: 45, outerL: 13.716, outerW: STS_SUITE_ISO.WIDTH_EXT, spanX: 13.509, spanZ: 2.259, tareT: STS_SUITE_SPECS.twin_sts.tareT, swlT: STS_SUITE_SPECS.twin_sts.singleSwlT, code: 'SL-TL65', labelVi: 'Ngáng STS Twin-Lift 45ft (SL-TL65)', labelEn: 'STS Twin-Lift Spreader 45ft (SL-TL65)' },
  { id: 'twin_2x20_cell', fleet: 'twin_sts', mode: '2x20ft_cell', ft: 40, outerL: 12.192, outerW: STS_SUITE_ISO.WIDTH_EXT, spanX: 11.985, spanZ: 2.259, tareT: STS_SUITE_SPECS.twin_sts.tareT, swlT: STS_SUITE_SPECS.twin_sts.swlT, code: 'SL-TL65', labelVi: 'Ngáng STS Đôi 2×20ft Khít Hầm', labelEn: 'STS Twin 2×20ft Cell-Guide' },
  { id: 'twin_2x20_sep400', fleet: 'twin_sts', mode: '2x20ft_sep', ft: 40, outerL: 12.516, outerW: STS_SUITE_ISO.WIDTH_EXT, spanX: 12.311, spanZ: 2.259, tareT: STS_SUITE_SPECS.twin_sts.tareT, swlT: STS_SUITE_SPECS.twin_sts.swlT, code: 'SL-TL65', labelVi: 'Ngáng STS Đôi 2×20ft Hở 400mm', labelEn: 'STS Twin 2×20ft Sep 400mm' },
  { id: 'single_40', fleet: 'single_sts', mode: '40ft', ft: 40, outerL: 12.192, outerW: STS_SUITE_ISO.WIDTH_EXT, spanX: 11.985, spanZ: 2.259, tareT: STS_SUITE_SPECS.single_sts.tareT, swlT: STS_SUITE_SPECS.single_sts.swlT, code: 'SL-SL41', labelVi: 'Ngáng STS Đơn 40ft (SL-SL41)', labelEn: 'STS Single-Lift Spreader 40ft (SL-SL41)' },
  { id: 'tandem_2x40', fleet: 'tandem_sts', mode: '40ft', ft: 40, outerL: 12.192, outerW: 5.276, spanX: 11.985, spanZ: 5.097, tareT: STS_SUITE_SPECS.tandem_sts.tareT, swlT: STS_SUITE_SPECS.tandem_sts.swlT, code: 'SL-TD100', labelVi: 'Ngáng STS Tandem Đôi 2×40ft (SL-TD100)', labelEn: 'STS Tandem Dual 2×40ft (SL-TD100)' },
  { id: 'quad_4x20', fleet: 'tandem_sts', mode: '2x20ft_cell', ft: 40, outerL: 12.192, outerW: 5.276, spanX: 11.985, spanZ: 5.097, tareT: STS_SUITE_SPECS.tandem_sts.tareT, swlT: STS_SUITE_SPECS.tandem_sts.swlT, code: 'SL-TD100', labelVi: 'Ngáng STS Quad 4×20ft (SL-TD100)', labelEn: 'STS Quad Lift 4×20ft (SL-TD100)' },
  { id: 'ohf_20', fleet: 'ohf', mode: '20ft', ft: 20, outerL: 6.058, outerW: STS_SUITE_ISO.WIDTH_EXT, spanX: 5.853, spanZ: 2.259, tareT: STS_OHF_ASSETS['20ft'].tareT, swlT: STS_OHF_ASSETS['20ft'].swlT, code: 'SL-OHF50', labelVi: 'Khung OOG 20ft (+2.0m)', labelEn: 'Over-Height Frame 20ft (+2.0m)' },
  { id: 'ohf_40', fleet: 'ohf', mode: '40ft', ft: 40, outerL: 12.192, outerW: STS_SUITE_ISO.WIDTH_EXT, spanX: 11.985, spanZ: 2.259, tareT: STS_OHF_ASSETS['40ft'].tareT, swlT: STS_OHF_ASSETS['40ft'].swlT, code: 'SL-OHF50', labelVi: 'Khung OOG 40ft (+2.0m)', labelEn: 'Over-Height Frame 40ft (+2.0m)' },
  { id: 'ohf_45', fleet: 'ohf', mode: '45ft', ft: 45, outerL: 13.716, outerW: STS_SUITE_ISO.WIDTH_EXT, spanX: 13.509, spanZ: 2.259, tareT: STS_OHF_ASSETS['45ft'].tareT, swlT: STS_OHF_ASSETS['45ft'].swlT, code: 'SL-OHF50', labelVi: 'Khung OOG 45ft (+2.0m)', labelEn: 'Over-Height Frame 45ft (+2.0m)' },
  { id: 'hook_beam_65t', fleet: 'hook_beam', mode: '40ft', ft: 40, outerL: 5.360, outerW: 2.040, spanX: 4.800, spanZ: 1.600, tareT: STS_SUITE_SPECS.hook_beam.tareT, swlT: STS_SUITE_SPECS.hook_beam.swlT, code: 'SL-CHB65', labelVi: 'Dầm Móc Cẩu Ramshorn 65T (SL-CHB65)', labelEn: 'Cargo Hook Beam 65T (SL-CHB65)' },
  { id: 'headblock_65t', fleet: 'headblock', mode: '40ft', ft: 40, outerL: 5.200, outerW: 2.200, spanX: 4.800, spanZ: 1.600, tareT: STS_SUITE_SPECS.headblock.tareT, swlT: STS_SUITE_SPECS.headblock.swlT, code: 'SL-HB65', labelVi: 'Cụm Puly Đầu Ngáng Headblock 65T (SL-HB65)', labelEn: 'STS Headblock 65T (SL-HB65)' }
]);

const STS_BY_ID = new Map(STS_FLEET_CATALOG.map((m) => [m.id, m]));

export function getStsFleetModelById(id) {
  return STS_BY_ID.get(id) || null;
}

export function listSelectableStsFleetModels() {
  return STS_FLEET_CATALOG;
}

export function resolveStsFleetModelForState(state = {}, fit = {}) {
  if (state?.stsFleetModelId && STS_BY_ID.has(state.stsFleetModelId)) {
    return STS_BY_ID.get(state.stsFleetModelId);
  }
  const fleet = normalizeStsFleet(state?.stsFleetFamily || (state?.stsOhfEnabled ? 'ohf' : 'twin_sts'));
  const mode = normalizeStsSizeMode(state?.stsIsoMode || fit?.ft || state?.stsSizeFt || 40);
  if (fleet === 'headblock') return STS_BY_ID.get('headblock_65t');
  if (fleet === 'hook_beam') return STS_BY_ID.get('hook_beam_65t');
  if (fleet === 'tandem_sts') return mode.startsWith('2x20ft') ? STS_BY_ID.get('quad_4x20') : STS_BY_ID.get('tandem_2x40');
  if (fleet === 'ohf') return mode === '20ft' ? STS_BY_ID.get('ohf_20') : (mode === '45ft' ? STS_BY_ID.get('ohf_45') : STS_BY_ID.get('ohf_40'));
  if (fleet === 'single_sts') return STS_BY_ID.get('single_40');
  if (state?.stsTwinLift || mode.startsWith('2x20ft')) {
    return (Number(state?.stsTwinGapM) || 0) >= 0.25 || mode === '2x20ft_sep'
      ? STS_BY_ID.get('twin_2x20_sep400')
      : STS_BY_ID.get('twin_2x20_cell');
  }
  const t = computeStsTargets('twin_sts', mode);
  if (t.sizeFt <= 20) return STS_BY_ID.get('twin_20');
  if (t.sizeFt <= 30) return STS_BY_ID.get('twin_30');
  if (t.sizeFt >= 45) return STS_BY_ID.get('twin_45');
  return STS_BY_ID.get('twin_40');
}

export { STS_SUITE_MODES, STS_SUITE_SPECS };
