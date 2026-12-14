// @purpose: Facade tương thích ngược cho hằng số & hàm tọa độ Ngáng STS (đọc 100% từ src/core/sts/StsSuiteSpecs.js — 0 trùng lặp)
import {
  STS_SUITE_ISO, STS_SUITE_MODES, STS_SUITE_SPECS, STS_FLIPPER_KEYS,
  normalizeStsSizeMode, computeStsTargets, computeStsTwistlockPointsLocal,
  computeStsLiftingPointsLocal as computeSuiteLiftingPointsLocal
} from './sts/StsSuiteSpecs.js';

export const STS_ISO = Object.freeze({
  ...STS_SUITE_ISO,
  PADEYE_OFFSET_FROM_OUTER_X: STS_SUITE_ISO.PADEYE_OFFSET_X,
  PADEYE_SCALE: 0.92,
  PADEYE_PIN_DROP_Y: 0.1058,
  MAIN_FRAME_TOP_Y: 1.210
});

export const STS_ISO_MODES = STS_SUITE_MODES;
export const STS_EQUIPMENT_SPECS = STS_SUITE_SPECS;
export { STS_FLIPPER_KEYS };

export function normalizeStsIsoMode(raw) {
  return normalizeStsSizeMode(raw);
}

export function resolveStsIsoTargets(config = {}) {
  const fleet = config.fleet || (config.hasTwinLift === false ? 'single_sts' : 'twin_sts');
  const t = computeStsTargets(fleet, config.mode ?? config.sizeFt ?? '40ft', config.twinGap, config.tandemGap);
  return { ...t, hasTwinLift: fleet !== 'single_sts' };
}

export function computeStsTwistlockLocals(config = {}, seatingOffsetY = 0) {
  const fleet = config.fleet || (config.hasTwinLift === false ? 'single_sts' : 'twin_sts');
  const t = computeStsTargets(fleet, config.mode ?? config.sizeFt ?? '40ft', config.twinGap, config.tandemGap);
  return computeStsTwistlockPointsLocal(fleet, t, t.tandemGap, seatingOffsetY);
}

export function computeStsLiftingPointsLocal(config = {}, seatingOffsetY = 0) {
  const fleet = config.fleet || (config.hasTwinLift === false ? 'single_sts' : 'twin_sts');
  const t = computeStsTargets(fleet, config.mode ?? config.sizeFt ?? '40ft', config.twinGap, config.tandemGap);
  return computeSuiteLiftingPointsLocal(fleet, t.xOuter, t.tandemGap, seatingOffsetY);
}

export function computeStsBoundsMetrics(config = {}, seatingOffsetY = 0) {
  const fleet = config.fleet || (config.hasTwinLift === false ? 'single_sts' : 'twin_sts');
  const t = computeStsTargets(fleet, config.mode ?? config.sizeFt ?? '40ft', config.twinGap, config.tandemGap);
  const baseY = Number(seatingOffsetY) || 0;
  const topY = +(baseY + (config.withHeadblock ? 2.280 : STS_SUITE_ISO.HEADBLOCK_BASE_Y)).toFixed(4);
  return {
    effMode: t.effMode,
    sizeFt: t.sizeFt,
    isTwin: t.isTwin,
    extLenM: t.extLenM,
    extWidthM: t.extWidthM,
    twistlockSpanX: +(t.xOuter * 2).toFixed(4),
    twistlockSpanZ: +(STS_SUITE_ISO.Z_TWISTLOCK * 2).toFixed(4),
    seatingPlaneY: +baseY.toFixed(4),
    topFrameY: topY,
    totalHeightM: +(topY - baseY).toFixed(4),
    padEyePinY: +(baseY + STS_SUITE_ISO.PADEYE_PIN_Y).toFixed(4),
    padEyeClearanceAboveSeatM: STS_SUITE_ISO.PADEYE_BOTTOM_Y,
    tareT: t.tareT,
    swlT: t.swlT
  };
}
