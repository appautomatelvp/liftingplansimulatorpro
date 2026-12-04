// @purpose: Bảng ánh xạ tương thích ngược từ ID cũ có tên thương hiệu sang mã kỹ thuật trung tính SafeLift3D 3.0 (không làm hỏng phương án lưu cũ)

export const LEGACY_LIGHTING_PRESET_ALIASES = Object.freeze({
  liebherr_studio: 'industrial_daylight'
});

export const LEGACY_ASSET_ID_ALIASES = Object.freeze({
  modulift_spreader: 'modular_spreader',
  modulift_spreader_glb: 'modular_spreader_glb',
  preset_modulift_iso: 'preset_modular_spreader',
  crosby_shackle: 'safety_bow_shackle',
  crosby_shackle_17t: 'safety_bow_shackle_17t',
  crosby_shackle_glb: 'safety_bow_shackle_glb',
  liebherr_crane: 'hook_reference_envelope',
  liebherr_lhm550: 'hook_reference_envelope',
  liebherr_ltm1200: 'hook_reference_envelope',
  liebherr_lr1300: 'hook_reference_envelope',
  kato_kr500: 'hook_reference_envelope'
});

export const NEUTRAL_BRAND_REPLACEMENTS = Object.freeze([
  [/\bLiebherr\s+LTM\s*1200(?:-5\.1)?\b/gi, 'Reference Mobile Hook Envelope (200T Class)'],
  [/\bLiebherr\s+LR\s*1300\b/gi, 'Reference Crawler Hook Envelope (300T Class)'],
  [/\bLiebherr\s+LHM\s*550\b/gi, 'Port Quay Hook Envelope'],
  [/\bLiebherr\b/gi, 'Industrial'],
  [/\bKato\s+KR-?500\b/gi, 'Reference Compact Hook Envelope (50T Class)'],
  [/\bModulift\b/gi, 'Modular Tubular'],
  [/\bCrosby\s+G-?2130\b/gi, 'Safety Bolt-Type Bow Shackle'],
  [/\bCrosby\s+G-?2150\b/gi, 'Safety Bolt-Type Dee Shackle'],
  [/\bCrosby\b/gi, 'Forged Alloy'],
  [/\bBromma\s+STS\d*\b/gi, 'Telescopic ISO Container Spreader'],
  [/\b(?:RAM\/)?Bromma(?:\/(?:ZPMC|Stinis))?\b/gi, 'ISO Container Spreader'],
  [/\bStinis\s+Long-?Twin\b/gi, 'Long-Twin ISO Container Spreader'],
  [/\bStinis\b/gi, 'Twin-Lift ISO'],
  [/\bZPMC\b/gi, 'Quay Gantry'],
  [/\bCarrier\s+Transicold\s*\/\s*Thermo\s*King\b/gi, 'Marine Refrigeration Unit'],
  [/\bCarrier\s+Transicold\b/gi, 'Marine Refrigeration Unit'],
  [/\bThermo\s*King\b/gi, 'Marine Refrigeration Unit']
]);

export function normalizeLightingPresetId(presetId) {
  const key = String(presetId || '').trim();
  if (!key) return 'industrial_daylight';
  return LEGACY_LIGHTING_PRESET_ALIASES[key] || key;
}

export function normalizeLegacyRiggingId(assetId) {
  const key = String(assetId || '').trim();
  if (!key) return '';
  return LEGACY_ASSET_ID_ALIASES[key] || key;
}

export function sanitizeThirdPartyBrandText(text) {
  let out = String(text ?? '');
  for (const [pattern, replacement] of NEUTRAL_BRAND_REPLACEMENTS) {
    out = out.replace(pattern, replacement);
  }
  return out;
}

export function normalizeLegacySnapshot(snapshot) {
  if (!snapshot || typeof snapshot !== 'object') return snapshot;
  const next = { ...snapshot };
  if (next.craneType && next.craneType !== 'hook_only') {
    next.craneType = 'hook_only';
  }
  if (next.gfxPreset) {
    next.gfxPreset = normalizeLightingPresetId(next.gfxPreset);
  }
  if (next.lightingPreset) {
    next.lightingPreset = normalizeLightingPresetId(next.lightingPreset);
  }
  if (next.craneModelId) {
    next.craneModelId = normalizeLegacyRiggingId(next.craneModelId);
  }
  return next;
}
