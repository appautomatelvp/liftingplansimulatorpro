// @purpose: Bộ lọc & tự động đồng bộ mã Container ISO (.glb v8.0) theo cỡ Ngáng STS (20/30/40/45ft, Twin, Tandem, OHF) — thuần SI 0 DOM/Three.js
import { getIsoContainerSpec } from '../IsoContainerCatalog.js';
import { computeStsTargets } from './StsSuiteSpecs.js';

export const STS_LAB_ISO_OPTIONS_BY_SIZE = Object.freeze({
  20: Object.freeze(['22G1', '25G1', '22R1', '22U1', '22P3', '22T6', '28U1', '22U6']),
  30: Object.freeze(['42G1', '45G1', '42U1', '42P3', '42T6']),
  40: Object.freeze(['42G1', '45G1', '42R1', '45R1', '42U1', '45U1', '42P3', '45P3', '42T6', '4EG1', '42U6']),
  45: Object.freeze(['L5G1', 'L5R1', 'L5P3', 'LEG1'])
});

export const STS_LAB_MULTI_COLORS = Object.freeze(['#1B3B5F', '#1F4D36', '#8B2620', '#C2410C']);

export function resolveStsCargoSizeBucket(fleet, mode) {
  if (fleet === 'hook_beam' || fleet === 'headblock') return 20;
  const t = computeStsTargets(fleet, mode);
  if (t.isTwin || t.effMode === '20ft') return 20;
  if (t.effMode === '30ft') return 30;
  if (t.effMode === '45ft') return 45;
  return 40;
}

export function getCompatibleIsoOptionsForSts(fleet, mode) {
  const bucket = resolveStsCargoSizeBucket(fleet, mode);
  const codes = STS_LAB_ISO_OPTIONS_BY_SIZE[bucket] || STS_LAB_ISO_OPTIONS_BY_SIZE[40];
  return codes.map((code) => {
    const spec = getIsoContainerSpec(code);
    return {
      isoCode: code,
      bucket,
      is30ftEuScaled: bucket === 30,
      spec,
      category: spec?.category || 'dry',
      labelVi: bucket === 30 ? `${code} (Scale 30ft EU · 9.125m)` : `${code} — ${spec?.labelVi || spec?.nameVi || code}`,
      labelEn: bucket === 30 ? `${code} (30ft EU Scaled · 9.125m)` : `${code} — ${spec?.labelEn || spec?.nameEn || code}`
    };
  }).filter((item) => Boolean(item.spec));
}

export function resolveAutoSyncedIsoCode(currentIsoCode, fleet, mode) {
  const bucket = resolveStsCargoSizeBucket(fleet, mode);
  const codes = STS_LAB_ISO_OPTIONS_BY_SIZE[bucket] || STS_LAB_ISO_OPTIONS_BY_SIZE[40];
  const currSpec = getIsoContainerSpec(currentIsoCode);

  if (fleet === 'ohf') {
    if (currSpec && (currSpec.category === 'opentop' || currSpec.category === 'flatrack') && codes.includes(currSpec.isoCode)) {
      return currSpec.isoCode;
    }
    if (bucket === 20) return '22U1';
    if (bucket === 45) return 'L5P3';
    return '42U1';
  }

  if (currSpec && codes.includes(currSpec.isoCode)) return currSpec.isoCode;

  if (currSpec) {
    const isHc = (currSpec.ext?.H || 2.591) > 2.75;
    const sameCategory = codes
      .map((c) => getIsoContainerSpec(c))
      .filter((s) => s && s.category === currSpec.category);
    if (sameCategory.length > 0) {
      const hcMatch = sameCategory.find((s) => ((s.ext?.H || 2.591) > 2.75) === isHc);
      return (hcMatch || sameCategory[0]).isoCode;
    }
  }

  return codes[0] || '42G1';
}

export function resolveSlotPaintHex({ slotIndex, isoCategory, paintHex, multiColor }) {
  if (isoCategory === 'reefer') return null;
  if (multiColor) return STS_LAB_MULTI_COLORS[slotIndex % STS_LAB_MULTI_COLORS.length];
  return paintHex || '#1B3B5F';
}
