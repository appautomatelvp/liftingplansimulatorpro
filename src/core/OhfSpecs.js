// @purpose: Nguồn chân lý thuần SI (0 DOM/Three.js) cho 3 mẫu Khung Nâng Quá Khổ OHF (Over-Height Frame 20ft/40ft/45ft) gắn dưới Ngáng cẩu STS Spreader
export const OHF_BASE_SEAT_Y = 0.065;      // Container top seating plane (leg bearing pads, m)
export const OHF_GIRDER_UNDERSIDE_Y = 2.065;
export const OHF_CLEAR_HEIGHT_M = 2.000;   // Exact 2,000 mm OOG clear headroom
export const OHF_TOP_RECEIVER_Y = 2.503;   // Top ISO 1161 spreader receiver seating plane (m)
export const OHF_STACK_HEIGHT_M = 2.438;   // Net vertical elevation added to STS spreader (2.503 - 0.065)
export const OHF_SWL_T = 50.0;

export const OHF_CATALOG = Object.freeze({
  20: Object.freeze({
    ft: 20, isoL: 6.058, spanX: 5.853, spanZ: 2.259,
    clearHeightM: OHF_CLEAR_HEIGHT_M, stackHeightM: OHF_STACK_HEIGHT_M,
    topReceiverY: OHF_TOP_RECEIVER_Y, baseSeatY: OHF_BASE_SEAT_Y,
    tareT: 2.3, swlT: OHF_SWL_T,
    url: '/models/OHF/ohf_20ft_overheight_frame.glb'
  }),
  40: Object.freeze({
    ft: 40, isoL: 12.192, spanX: 11.985, spanZ: 2.259,
    clearHeightM: OHF_CLEAR_HEIGHT_M, stackHeightM: OHF_STACK_HEIGHT_M,
    topReceiverY: OHF_TOP_RECEIVER_Y, baseSeatY: OHF_BASE_SEAT_Y,
    tareT: 3.2, swlT: OHF_SWL_T,
    url: '/models/OHF/ohf_40ft_overheight_frame.glb'
  }),
  45: Object.freeze({
    ft: 45, isoL: 13.716, spanX: 13.509, spanZ: 2.259,
    clearHeightM: OHF_CLEAR_HEIGHT_M, stackHeightM: OHF_STACK_HEIGHT_M,
    topReceiverY: OHF_TOP_RECEIVER_Y, baseSeatY: OHF_BASE_SEAT_Y,
    tareT: 3.6, swlT: OHF_SWL_T,
    url: '/models/OHF/ohf_45ft_overheight_frame.glb'
  })
});

export function getOhfSpecForFt(ft = 40) {
  const n = Number(ft) || 40;
  if (n <= 20) return OHF_CATALOG[20];
  if (n >= 45) return OHF_CATALOG[45];
  return OHF_CATALOG[40];
}

export function isStsOhfActive(state) {
  return Boolean(
    state
    && (state.beamType === 'container_spreader' || state.beamType === 'sts_spreader')
    && state.stsAttachMode === 'ohf'
    && !state.stsTwinLift
  );
}

export function computeOogOverHeightAboveIsoRoofM(state) {
  if (!state || state.oogHasCargo === false) return 0;
  const ct = String(state.cargoType || '').toLowerCase();
  if (ct.includes('flatrack') || ct.includes('platform')) {
    return Math.max(0, Number(state.oogOh) || 0);
  }
  if (ct.includes('opentop') || ct.includes('halfheight') || ct.includes('hardtop')) {
    const deckY = Number.isFinite(state.measuredDeckTopY) ? state.measuredDeckTopY : 0.165;
    const cargoTop = deckY + 0.10 + (Number(state.oogCargoH) || 0);
    return Math.max(0, cargoTop - (Number(state.H) || 2.591));
  }
  return 0;
}

export function evaluateOhfClearance({ ft = 40, cargoWeightT = 24, oogTopAboveRoofM = 0 } = {}) {
  const spec = getOhfSpecForFt(ft);
  const oh = Math.max(0, Number(oogTopAboveRoofM) || 0);
  const wt = Math.max(0, Number(cargoWeightT) || 0);
  const remainingClearM = Math.round((spec.clearHeightM - oh) * 1000) / 1000;
  const clearanceOk = oh <= spec.clearHeightM - 0.02;
  const swlOk = wt <= spec.swlT;
  const utilizationPct = Math.round((wt / spec.swlT) * 100);
  const ok = clearanceOk && swlOk;
  return {
    spec,
    overHeightM: Math.round(oh * 1000) / 1000,
    remainingClearM,
    clearanceOk,
    swlOk,
    utilizationPct,
    statusLevel: ok ? 'safe' : 'danger',
    messageVi: !clearanceOk
      ? `⚠️ VƯỢT TĨNH KHÔNG OHF: hàng nhô +${oh.toFixed(2)}m > 2.00m — cần đổi sang cáp treo dài!`
      : (!swlOk
        ? `⚠️ QUÁ TẢI OHF: ${wt.toFixed(1)}t > SWL ${spec.swlT}t!`
        : `✅ OHF ${spec.ft}ft đạt chuẩn · Khoảng hở còn ${remainingClearM.toFixed(2)}m / 2.00m · Tải ${wt.toFixed(1)}/${spec.swlT}t (+${spec.tareT}t khung)`),
    messageEn: !clearanceOk
      ? `⚠️ EXCEEDS OHF CLEARANCE: +${oh.toFixed(2)}m > 2.00m — switch to cable slings!`
      : (!swlOk
        ? `⚠️ EXCEEDS OHF SWL: ${wt.toFixed(1)}t > ${spec.swlT}t!`
        : `✅ OHF ${spec.ft}ft OK · Margin ${remainingClearM.toFixed(2)}m / 2.00m · Load ${wt.toFixed(1)}/${spec.swlT}t (+${spec.tareT}t tare)`)
  };
}
