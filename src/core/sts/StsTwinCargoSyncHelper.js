// @purpose: Nguồn chân lý thuần SI đồng bộ cặp stsTwinLift <-> stsIsoMode, độ hạ cụm gù giữa (twinDropY = 0.000m) & chiều dài 2x20ft cho Twin/Tandem STS
import {
  computeStsTargets, normalizeStsFleet, normalizeStsSizeMode
} from './StsSuiteSpecs.js';

const ISO_20FT_OUTER_LEN_M = 6.058;
const CARGO_OUTER_LEN_BY_FT = Object.freeze({ 20: 6.058, 30: 9.125, 40: 12.192, 45: 13.716 });

export function inferStsCargoSizeFt(cargoLengthM, fallbackFt = 40) {
  const len = Number(cargoLengthM);
  if (Number.isFinite(len) && len > 1.0) {
    if (len < 7.8) return 20;
    if (len > 13.0) return 45;
    if (len > 8.5 && len < 10.5) return 30;
    return 40;
  }
  return Number(fallbackFt) || 40;
}

export function resolveCanonicalStsTwinState({
  fleetRaw = 'twin_sts',
  modeRaw = '',
  stsTwinLift = false,
  cargoLengthM = null,
  fallbackFt = 40,
  isoCode = '',
  transportMode = 'none',
  stsTwinGapM = 0.400,
  stsTandemGapM = 0.400
} = {}) {
  const fleet = normalizeStsFleet(fleetRaw);
  const onTrailer = Boolean(transportMode && transportMode !== 'none');
  const explicitStr = typeof modeRaw === 'string' ? modeRaw.trim() : '';
  const explicitNorm = explicitStr ? normalizeStsSizeMode(explicitStr) : '';
  const supportsTwin = fleet === 'twin_sts' || fleet === 'tandem_sts';
  const wantsTwin = Boolean(stsTwinLift) || explicitNorm.startsWith('2x20ft');

  let raw;
  if (supportsTwin && wantsTwin) {
    raw = explicitNorm.startsWith('2x20ft') ? explicitNorm : '2x20ft_cell';
  } else if (isoCode || (Number.isFinite(Number(cargoLengthM)) && Number(cargoLengthM) > 1.0)) {
    raw = normalizeStsSizeMode(inferStsCargoSizeFt(cargoLengthM, fallbackFt));
  } else {
    raw = explicitNorm || normalizeStsSizeMode(inferStsCargoSizeFt(cargoLengthM, fallbackFt));
  }

  if (onTrailer && (raw === '2x20ft_sep' || (supportsTwin && wantsTwin))) {
    raw = '2x20ft_cell';
  }

  const twinGap = onTrailer ? 0.076 : Math.max(0.076, Math.min(1.600, Number(stsTwinGapM) || 0.400));
  const tandemGap = Math.max(0.120, Math.min(1.600, Number(stsTandemGapM) || 0.400));
  const targets = computeStsTargets(fleet, raw, twinGap, tandemGap);
  const effectiveTwinGap = targets.isTwin
    ? (targets.effMode === '2x20ft_sep' && !onTrailer ? twinGap : 0.076)
    : 0.076;
  const cargoEnvelopeL = targets.isTwin
    ? +(2 * ISO_20FT_OUTER_LEN_M + effectiveTwinGap).toFixed(4)
    : (CARGO_OUTER_LEN_BY_FT[targets.sizeFt] ?? 12.192);

  return {
    fleet,
    mode: targets.effMode,
    sizeFt: targets.sizeFt,
    isTwin: targets.isTwin,
    twinDropY: targets.twinDropY,
    twinGapM: effectiveTwinGap,
    tandemGapM: targets.tandemGap,
    tandemZ: targets.tandemZ,
    cargoEnvelopeL,
    targets
  };
}
