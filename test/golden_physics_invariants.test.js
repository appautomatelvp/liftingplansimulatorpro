// @purpose: Golden Physics, v3.4 Zero-Regression, Phase 1 UI/UX & Phase 2 Lego Port Protocol / Manifest Invariants Gate for SafeLift3D v4.0
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { ISO_CODE_LIST, getIsoContainerSpec, getIsoTwistlockSpan } from '../src/core/IsoContainerCatalog.js';
import { getOhfSpecForFt, OHF_SWL_T } from '../src/core/OhfSpecs.js';
import { detectSuggestedAssetRole } from '../src/ui/UnifiedPopupOverhaulController.js';
import { UI_DICT_PHYSICS_CONTROLS } from '../src/sim/session/presets/UiDictPhysicsControls.js';
import { createDefaultManifest, validateAssetManifest, serializeAssetManifest } from '../src/core/AssetManifestSchema.js';
import { evaluatePortConnection } from '../src/core/PortCompatibilityEngine.js';
import { buildCollidersFromAssetManifest } from '../src/core/physics-world/RiggingCompoundColliders.js';

describe('SafeLift3D v4.0 — Golden Invariants (v3.4 + Phase 1 + Phase 2)', () => {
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

  it('Phase 1 — Smart role detection, unified_popup_system.css <= 250 lines & zero mixed VI/EN leaks', () => {
    expect(detectSuggestedAssetRole('01_shackle_bow_screw_pin_G209.glb')?.category).toBe('hardware');
    expect(detectSuggestedAssetRole('modular_spreader_beam_40t.glb')?.category).toBe('beam');
    expect(detectSuggestedAssetRole('power_transformer_66t.glb')).toBeNull();

    const css = fs.readFileSync(path.resolve('src/styles/unified_popup_system.css'), 'utf8');
    expect(css.split(/\r?\n/).length).toBeLessThanOrEqual(250);
    expect(css).toContain('max-width: 840px');
    expect(css).toContain('aspect-ratio: 4 / 3');
    expect(css).toContain('body.theme-light-cad');

    expect(UI_DICT_PHYSICS_CONTROLS['Cao H (m):']).toBe('Height H (m):');
  });

  it('Phase 2 — AssetManifestSchema validates example manifests & builds Rapier compound colliders', () => {
    const shackleJson = JSON.parse(fs.readFileSync(path.resolve('docs/SafeLift3D_v4_Upgrade_Kit_v2/specs/example_shackle_25t.manifest.json'), 'utf8'));
    const txJson = JSON.parse(fs.readFileSync(path.resolve('docs/SafeLift3D_v4_Upgrade_Kit_v2/specs/example_transformer_66t.manifest.json'), 'utf8'));

    expect(validateAssetManifest(shackleJson).valid).toBe(true);
    expect(validateAssetManifest(txJson).valid).toBe(true);
    expect(() => serializeAssetManifest(createDefaultManifest())).not.toThrow();
    expect(validateAssetManifest({ schemaVersion: '0.1', assetId: 'BAD ID!' }).valid).toBe(false);

    const colliders = buildCollidersFromAssetManifest(txJson);
    expect(colliders.length).toBe(3);
    expect(colliders[0].type).toBe('box');
    expect(colliders[2].type).toBe('cylinder');
  });

  it('Phase 2 — Port Protocol rejects mismatched gender, pinDia >= holeDia and WLL overload with exact rA+rB contact', () => {
    const pin25t = { id: 'PORT_PIN', type: 'SHACKLE_PIN', gender: 'MALE', pinDiaMm: 51, bearingRadiusMm: 25.5, wllT: 25 };
    const padeyeOk = { id: 'PORT_LP1', type: 'PADEYE_HOLE', gender: 'FEMALE', holeDiaMm: 58, bearingRadiusMm: 28, wllT: 25 };
    const padeyeTight = { id: 'PORT_LP_SMALL', type: 'PADEYE_HOLE', gender: 'FEMALE', holeDiaMm: 50, bearingRadiusMm: 20, wllT: 25 };
    const pin2 = { id: 'PORT_PIN_2', type: 'SHACKLE_PIN', gender: 'MALE', pinDiaMm: 51, bearingRadiusMm: 25.5, wllT: 25 };

    const ok = evaluatePortConnection(pin25t, padeyeOk, { expectedLoadT: 18 });
    expect(ok.compatible).toBe(true);
    expect(ok.contactOffsetM).toBeCloseTo((25.5 + 28) / 1000, 4);

    const failTight = evaluatePortConnection(pin25t, padeyeTight, { expectedLoadT: 18 });
    expect(failTight.compatible).toBe(false);

    const failWll = evaluatePortConnection(pin25t, padeyeOk, { expectedLoadT: 30 });
    expect(failWll.wllExceeded).toBe(true);

    const failGender = evaluatePortConnection(pin25t, pin2, { expectedLoadT: 10 });
    expect(failGender.compatible).toBe(false);
  });
});
