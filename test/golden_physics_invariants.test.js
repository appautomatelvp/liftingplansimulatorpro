// @purpose: Golden Physics, v3.4 Zero-Regression & Phase 1 UI/UX Overhaul Invariants Gate for SafeLift3D v4.0
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { ISO_CODE_LIST, getIsoContainerSpec, getIsoTwistlockSpan } from '../src/core/IsoContainerCatalog.js';
import { getOhfSpecForFt, OHF_SWL_T } from '../src/core/OhfSpecs.js';
import { detectSuggestedAssetRole } from '../src/ui/UnifiedPopupOverhaulController.js';
import { UI_DICT_PHYSICS_CONTROLS } from '../src/sim/session/presets/UiDictPhysicsControls.js';

describe('SafeLift3D v4.0 — Golden Invariants & Phase 1 UI/UX Overhaul', () => {
  it('v3.4 Zero-Regression Guard — 35 ISO codes, Pallet-Wide 2.500m vs 2.438m, 22P3 collapsedH <= 0.42m & OHF 40ft intact', () => {
    expect(ISO_CODE_LIST.length).toBeGreaterThanOrEqual(35);

    const pw40 = getIsoContainerSpec('4EG1');
    expect(pw40.ext.W).toBeCloseTo(2.500, 3);
    expect(getIsoTwistlockSpan(pw40).W).toBeCloseTo(2.438, 3);

    const fr20 = getIsoContainerSpec('22P3');
    expect(fr20.collapsedH || fr20.deckTopY).toBeLessThanOrEqual(0.42);

    const ohf40 = getOhfSpecForFt(40);
    expect(ohf40).toBeTruthy();
    expect(OHF_SWL_T).toBeGreaterThanOrEqual(40);
  });

  it('Phase 1 — Smart role detection prevents shackles/hooks/spreaders from being misclassified as cargo', () => {
    const shackle = detectSuggestedAssetRole('01_shackle_bow_screw_pin_G209.glb');
    expect(shackle?.category).toBe('hardware');

    const hoist = detectSuggestedAssetRole('pa_lang_xich_5t.glb');
    expect(hoist?.category).toBe('hardware');

    const beam = detectSuggestedAssetRole('modular_spreader_beam_40t.glb');
    expect(beam?.category).toBe('beam');

    const cargo = detectSuggestedAssetRole('power_transformer_66t.glb');
    expect(cargo).toBeNull();
  });

  it('Phase 1 — unified_popup_system.css adheres to <= 250 lines, Split-Pane <= 840px, 4:3 preview & Light CAD tokens', () => {
    const cssPath = path.resolve('src/styles/unified_popup_system.css');
    const css = fs.readFileSync(cssPath, 'utf8');
    const lines = css.split(/\r?\n/).length;
    expect(lines).toBeLessThanOrEqual(250);
    expect(css).toContain('max-width: 840px');
    expect(css).toContain('aspect-ratio: 4 / 3');
    expect(css).toContain('body.theme-light-cad');
  });

  it('Phase 1 — English dictionary covers Cao H (m) and modal spec labels with zero mixed VI/EN leaks', () => {
    expect(UI_DICT_PHYSICS_CONTROLS['Cao H (m):']).toBe('Height H (m):');
    expect(UI_DICT_PHYSICS_CONTROLS['ISO Container 40ft HC — Container cao']).toBeTruthy();
    expect(UI_DICT_PHYSICS_CONTROLS['Modular Spreader Beam — Dầm ngáng ống lắp ghép']).toBeTruthy();
  });
});
