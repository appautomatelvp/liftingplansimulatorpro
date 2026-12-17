// @purpose: Nguồn chân lý thuần SI (0 DOM/Three.js) tổng hợp 10 Họ · 35 Mã ISO Container · 46 biến thể .glb chuẩn ISO 668 & ISO 6346
import { ISO_SPECS_STANDARD } from './iso/IsoSpecsStandard.js';
import { ISO_SPECS_SPECIAL } from './iso/IsoSpecsSpecial.js';

export const ISO_FAMILIES = Object.freeze([
  { id: 'dry', labelVi: 'Khô (Dry/HC)', labelEn: 'Dry & High Cube', icon: '📦', codes: ['12G1', '22G1', '25G1', '42G1', '45G1', 'L5G1'] },
  { id: 'reefer', labelVi: 'Lạnh (Reefer)', labelEn: 'Reefer Thermal', icon: '❄️', codes: ['22R1', '42R1', '45R1', 'L5R1'] },
  { id: 'opentop', labelVi: 'Mở Nóc (OT)', labelEn: 'Open Top', icon: '🏗️', codes: ['22U1', '42U1', '45U1'] },
  { id: 'halfheight', labelVi: 'Half-Height', labelEn: 'Half-Height OT', icon: '⛏️', codes: ['28U1'] },
  { id: 'hardtop', labelVi: 'Nắp Thép (HT)', labelEn: 'Hard-Top', icon: '🛡️', codes: ['22U6', '42U6', '45U6'] },
  { id: 'flatrack', labelVi: 'Flat Rack', labelEn: 'Flat Rack OOG', icon: '🧱', codes: ['22P3', '42P3', '45P3', 'L5P3', '22P1', '42P1'] },
  { id: 'tank', labelVi: 'ISO Tank', labelEn: 'ISO Tank', icon: '🛢️', codes: ['22T6', '22T8', '42T6'] },
  { id: 'platform', labelVi: 'Platform', labelEn: 'Platform Flatbed', icon: '▬', codes: ['29P0', '42P0'] },
  { id: 'bulk_vent', labelVi: 'Bulk & Vent', labelEn: 'Bulk & Ventilated', icon: '🌾', codes: ['22B0', '22V0'] },
  { id: 'openside_pw', labelVi: 'OpenSide & PW', labelEn: 'Double/Side/PW', icon: '🚪', codes: ['22G2', '22G3', '45G3', '4EG1', 'LEG1'] }
]);

export const ISO_CONTAINER_CATALOG = Object.freeze({
  ...ISO_SPECS_STANDARD,
  ...ISO_SPECS_SPECIAL
});

export const ISO_CODE_LIST = Object.freeze(Object.keys(ISO_CONTAINER_CATALOG));

const LEGACY_TO_ISO = Object.freeze({
  container10: '12G1',
  container: '22G1', container_20ft_glb: '22G1',
  iso20hc: '25G1',
  iso40: '42G1', container_40ft_glb: '42G1',
  iso40hc: '45G1',
  iso45hc: 'L5G1', iso53hc: 'L5G1',
  reefer20: '22R1', reefer40: '42R1', reefer: '45R1', reefer45hc: 'L5R1',
  opentop: '22U1', opentop40: '42U1', opentop40hc: '45U1',
  halfheight: '28U1',
  hardtop20: '22U6', hardtop40: '42U6', hardtop40hc: '45U6',
  flatrack20: '22P3', flatrack: '42P3', flatrack40hc: '45P3', flatrack45hc: 'L5P3',
  flatrack20fixed: '22P1', flatrack40fixed: '42P1',
  isotank: '22T6', isotankgas: '22T8', isotank40: '42T6',
  platform20: '29P0', platform: '42P0',
  drybulk: '22B0', ventilated20: '22V0',
  doubledoor20: '22G2', openside20: '22G3', openside40hc: '45G3',
  palletwide40hc: '4EG1', palletwide45hc: 'LEG1'
});

export function getIsoFamilyById(familyId) {
  return ISO_FAMILIES.find((f) => f.id === familyId) || null;
}

export function listIsoSpecsByFamily(familyId) {
  const fam = getIsoFamilyById(familyId);
  if (!fam) return [];
  return fam.codes.map((c) => ISO_CONTAINER_CATALOG[c]).filter(Boolean);
}

export function isIsoContainerCargoType(cargoType) {
  const key = String(cargoType || '').trim();
  return Boolean(ISO_CONTAINER_CATALOG[key.toUpperCase()] || LEGACY_TO_ISO[key.toLowerCase()]);
}

export function getIsoContainerSpec(codeOrLegacy) {
  const raw = String(codeOrLegacy || '').trim();
  if (!raw) return null;
  const upper = raw.toUpperCase();
  if (ISO_CONTAINER_CATALOG[upper]) return ISO_CONTAINER_CATALOG[upper];
  const mapped = LEGACY_TO_ISO[raw.toLowerCase()];
  return mapped ? ISO_CONTAINER_CATALOG[mapped] : null;
}

export function isOpenTopTarpIsoSpec(spec) {
  return Boolean(spec && spec.variantType === 'tarp');
}

export function isHardTopIsoSpec(spec) {
  return Boolean(spec && spec.variantType === 'roof');
}

export function isOogCapableIsoSpec(spec, { roofOpen = false } = {}) {
  if (!spec || !spec.supportsOog) return false;
  if (spec.variantType === 'roof') return Boolean(roofOpen);
  return true;
}

export function getIsoTwistlockSpan(spec) {
  if (!spec) return null;
  const spansL = Array.isArray(spec.twistlockSpans) && spec.twistlockSpans.length
    ? spec.twistlockSpans
    : [spec.ext.L - 0.205];
  return {
    L: spansL[0],
    maxL: spansL[spansL.length - 1],
    W: spec.twistlockSpanW || 2.438,
    spansL
  };
}

export function resolveIsoSpecFromState(state = {}) {
  const explicit = getIsoContainerSpec(state?.isoCode);
  const rawType = String(state?.cargoType || '').trim();
  const byType = getIsoContainerSpec(rawType);
  // If cargoType is explicitly a non-ISO project cargo (boat, car, transformer, etc.), never leak a stale isoCode!
  if (rawType && !byType) return null;
  const reqLen = Number(state?.L);
  const explicitLenOk = Boolean(explicit) && (!Number.isFinite(reqLen) || reqLen <= 0.1 || Math.abs(explicit.ext.L - reqLen) < 1.2);
  if (explicit && byType && explicit.category === byType.category && explicitLenOk) return explicit;
  if (byType) {
    if (byType.isoCode === '42P3') {
      if ((Number(state?.L) || 0) > 13.0) return ISO_CONTAINER_CATALOG.L5P3;
      if ((Number(state?.H) || 0) > 2.75) return ISO_CONTAINER_CATALOG['45P3'];
    }
    if (byType.isoCode === '42G1' && (Number(state?.H) || 0) > 2.75) return ISO_CONTAINER_CATALOG['45G1'];
    if (byType.isoCode === '22G1' && (Number(state?.H) || 0) > 2.75) return ISO_CONTAINER_CATALOG['25G1'];
    if (byType.isoCode === '45R1' && (Number(state?.H) || 0) > 0.1 && (Number(state?.H) || 0) < 2.75) return ISO_CONTAINER_CATALOG['42R1'];
    if (byType.isoCode === '42U1' && (Number(state?.H) || 0) > 2.75) return ISO_CONTAINER_CATALOG['45U1'];
    return byType;
  }
  return explicit;
}

export function resolveContainerGlbUrl(isoCode, { tarp = true, overHeightCargo = false, collapsed = false, roofOpen = false } = {}) {
  const spec = getIsoContainerSpec(isoCode);
  if (!spec) return null;
  if (spec.variantType === 'tarp') {
    if (!tarp || overHeightCargo) return spec.variants.noTarp;
    return spec.variants.withTarp;
  }
  if (spec.variantType === 'roof') {
    return (roofOpen || overHeightCargo) ? spec.variants.openRoof : spec.variants.closedRoof;
  }
  if (spec.variantType === 'wall') {
    return collapsed ? spec.variants.collapsed : spec.variants.erected;
  }
  return spec.variants.default;
}

export function listAll46GlbUrls() {
  const seen = new Set();
  for (const spec of Object.values(ISO_CONTAINER_CATALOG)) {
    for (const url of Object.values(spec.variants)) seen.add(url);
  }
  return [...seen];
}

export function buildIsoLibraryPresets() {
  return ISO_CODE_LIST.map((code) => {
    const s = ISO_CONTAINER_CATALOG[code];
    const defaultWeight = s.category === 'platform'
      ? (s.ext.L > 9 ? 20 : 16)
      : (s.category === 'flatrack'
        ? (s.ext.L > 9 ? 24 : 20)
        : (s.category === 'tank' ? 28 : (s.ext.L < 4 ? 10 : (s.ext.L > 9 ? 26 : 22))));
    const cogX = s.category === 'reefer' ? (s.ext.L > 9 ? -0.35 : -0.25) : 0;
    const cogY = s.category === 'flatrack' ? -0.55 : (s.category === 'platform' ? 0 : (s.category === 'tank' || s.category === 'reefer' ? 0.05 : -0.10));
    return {
      id: s.legacyType,
      meshName: `ISO_${s.isoCode}`,
      name: `${s.labelEn} — ${s.labelVi}`,
      sub: `ISO 668 ${s.isoCode} · ${Math.round(s.ext.L * 1000)}×${Math.round(s.ext.W * 1000)}×${Math.round(s.ext.H * 1000)} mm · Tare ${s.tareT}t / MGW ${s.maxGrossT}t`,
      L: s.ext.L,
      W: s.ext.W,
      H: s.ext.H,
      weight: defaultWeight,
      tareT: s.tareT,
      maxPayloadT: s.maxPayloadT,
      maxGrossT: s.maxGrossT,
      isoCode: s.isoCode,
      category: s.category,
      cogX,
      cogY,
      cogZ: 0,
      badge: `ISO ${s.isoCode}`
    };
  });
}

// Backward-compatible alias for legacy callers/tests
export const listAll23GlbUrls = listAll46GlbUrls;
