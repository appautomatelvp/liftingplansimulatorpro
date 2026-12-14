// @purpose: Danh mục thuần SI 13 mẫu Ngáng chụp Container STS Fleet CAD chuẩn công nghiệp (?v=v56, tự trọng 8.5–23.5t & SWL 45–100t, 0 DOM/Three.js)
export const STS_FLEET_BASE_URL = '/models/sts-fleet';
export const STS_FLEET_ASSET_VERSION = 'v56';

export const STS_FLEET_CATALOG = Object.freeze([
  { id: 'twin_20', mode: 'twin', ft: 20, outerL: 6.058, outerW: 2.438, spanX: 5.853, spanZ: 2.259, tareT: 8.5, swlT: 50, url: `${STS_FLEET_BASE_URL}/01_TwinLift_STS_20ft.glb`, labelVi: 'Ngáng STS Twin-Lift 20ft', labelEn: 'STS Twin-Lift Spreader 20ft' },
  { id: 'twin_30', mode: 'twin', ft: 30, outerL: 9.125, outerW: 2.438, spanX: 8.918, spanZ: 2.259, tareT: 9.8, swlT: 55, url: `${STS_FLEET_BASE_URL}/02_TwinLift_STS_30ft.glb`, labelVi: 'Ngáng STS Twin-Lift 30ft', labelEn: 'STS Twin-Lift Spreader 30ft' },
  { id: 'twin_40', mode: 'twin', ft: 40, outerL: 12.192, outerW: 2.438, spanX: 11.985, spanZ: 2.259, tareT: 11.2, swlT: 65, url: `${STS_FLEET_BASE_URL}/03_TwinLift_STS_40ft.glb`, labelVi: 'Ngáng STS Twin-Lift 40ft', labelEn: 'STS Twin-Lift Spreader 40ft' },
  { id: 'twin_45', mode: 'twin', ft: 45, outerL: 13.716, outerW: 2.438, spanX: 13.509, spanZ: 2.259, tareT: 12.0, swlT: 65, url: `${STS_FLEET_BASE_URL}/04_TwinLift_STS_45ft.glb`, labelVi: 'Ngáng STS Twin-Lift 45ft', labelEn: 'STS Twin-Lift Spreader 45ft' },
  { id: 'twin_2x20_cell', mode: 'twin_2x20_cell', ft: 40, outerL: 12.192, outerW: 2.438, spanX: 11.985, spanZ: 2.259, tareT: 11.5, swlT: 65, url: `${STS_FLEET_BASE_URL}/05_TwinLift_STS_2x20_Cell.glb`, labelVi: 'Ngáng STS Đôi 2×20ft Khít Hầm', labelEn: 'STS Twin 2×20ft Cell-Guide' },
  { id: 'twin_2x20_sep400', mode: 'twin_2x20_sep400', ft: 40, outerL: 12.592, outerW: 2.438, spanX: 12.385, spanZ: 2.259, tareT: 11.8, swlT: 65, url: `${STS_FLEET_BASE_URL}/06_TwinLift_STS_2x20_Sep400mm.glb`, labelVi: 'Ngáng STS Đôi 2×20ft Hở 400mm', labelEn: 'STS Twin 2×20ft Sep 400mm' },
  { id: 'single_40', mode: 'single', ft: 40, outerL: 12.192, outerW: 2.438, spanX: 11.985, spanZ: 2.259, tareT: 9.2, swlT: 45, url: `${STS_FLEET_BASE_URL}/07_SingleLift_STS_40ft.glb`, labelVi: 'Ngáng STS Đơn 40ft', labelEn: 'STS Single-Lift Spreader 40ft' },
  { id: 'tandem_2x40', mode: 'tandem_2x40', ft: 40, outerL: 12.192, outerW: 5.10, spanX: 11.985, spanZ: 4.80, tareT: 22.0, swlT: 85, url: `${STS_FLEET_BASE_URL}/08_Tandem_STS_2x40ft.glb`, labelVi: 'Ngáng STS Tandem Đôi 2×40ft', labelEn: 'STS Tandem Dual 2×40ft' },
  { id: 'quad_4x20', mode: 'quad_4x20', ft: 40, outerL: 12.192, outerW: 5.10, spanX: 11.985, spanZ: 4.80, tareT: 23.5, swlT: 100, url: `${STS_FLEET_BASE_URL}/09_Tandem_STS_4x20ft_Quad.glb`, labelVi: 'Ngáng STS Quad 4×20ft', labelEn: 'STS Quad Lift 4×20ft' },
  { id: 'ohf_20', mode: 'ohf', ft: 20, outerL: 6.058, outerW: 2.438, spanX: 5.853, spanZ: 2.259, tareT: 3.2, swlT: 45, url: `${STS_FLEET_BASE_URL}/10_OverHeight_OHF_20ft.glb`, labelVi: 'Khung OOG 20ft STS CAD', labelEn: 'Over-Height Frame 20ft CAD' },
  { id: 'ohf_40', mode: 'ohf', ft: 40, outerL: 12.192, outerW: 2.438, spanX: 11.985, spanZ: 2.259, tareT: 4.8, swlT: 50, url: `${STS_FLEET_BASE_URL}/11_OverHeight_OHF_40ft.glb`, labelVi: 'Khung OOG 40ft STS CAD', labelEn: 'Over-Height Frame 40ft CAD' },
  { id: 'hook_beam_65t', mode: 'hook_beam', ft: 40, outerL: 12.192, outerW: 2.438, spanX: 11.985, spanZ: 2.259, tareT: 6.5, swlT: 65, url: `${STS_FLEET_BASE_URL}/12_Cargo_Hook_Beam_65T.glb`, labelVi: 'Dầm Móc Cẩu Hạng Nặng 65T', labelEn: 'Cargo Hook Beam 65T' },
  { id: 'headblock_65t', mode: 'headblock', ft: 40, outerL: 5.20, outerW: 2.20, spanX: 4.80, spanZ: 2.00, tareT: 4.5, swlT: 65, url: `${STS_FLEET_BASE_URL}/13_STS_Headblock_65T.glb`, labelVi: 'Cụm Puly Đầu Ngáng Headblock 65T', labelEn: 'STS Headblock 65T' }
]);

const STS_BY_ID = new Map(STS_FLEET_CATALOG.map((m) => [m.id, m]));

export function getStsFleetModelById(id) {
  return STS_BY_ID.get(id) || null;
}

export function getStsFleetGlbUrl(entryOrId) {
  const entry = typeof entryOrId === 'string' ? STS_BY_ID.get(entryOrId) : entryOrId;
  if (!entry?.url) return '';
  return `${entry.url}?v=${STS_FLEET_ASSET_VERSION}`;
}

export function listAllStsFleetUrls() {
  return STS_FLEET_CATALOG.map((m) => m.url);
}

export function listSelectableStsFleetModels() {
  return STS_FLEET_CATALOG.filter((m) => m.id !== 'headblock_65t');
}

export function resolveStsFleetModelForState(state = {}, fit = {}) {
  if (state?.stsFleetModelId && STS_BY_ID.has(state.stsFleetModelId)) {
    return STS_BY_ID.get(state.stsFleetModelId);
  }
  const ft = Number(fit?.ft || state?.stsSizeFt) || 40;
  if (state?.stsTwinLift) {
    if (ft <= 20) return STS_BY_ID.get('twin_20');
    if (ft <= 30) return STS_BY_ID.get('twin_30');
    if (ft >= 45) return STS_BY_ID.get('twin_45');
    return (Number(state?.stsTwinGapM) || 0) >= 0.25 ? STS_BY_ID.get('twin_2x20_sep400') : STS_BY_ID.get('twin_2x20_cell');
  }
  if (ft <= 20) return STS_BY_ID.get('twin_20');
  if (ft <= 30) return STS_BY_ID.get('twin_30');
  if (ft >= 45) return STS_BY_ID.get('twin_45');
  return STS_BY_ID.get('single_40');
}
