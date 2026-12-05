// @purpose: Complete Golden Physics, v3.4 Zero-Regression & v4.0 3-Phase Invariants Gate (UI/UX, Port Protocol, Dry/Wet Friction, D/d, Relative Deformation, GPU Adaptive 3A & Free PDF Policy 4A)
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
import { getContactFriction, computeSharpEdgeDerating } from '../src/core/MaterialFrictionMatrix.js';
import { computeImpactDeformationSplit } from '../src/rigging/DynamicMeshDentingEngine.js';
import { computeTaglineRestoringForceN, interpolateWaypointHookTarget } from '../src/rigging/RealHitchAndGear3D.js';
import { createAdaptiveGraphicsRig } from '../src/graphics/AaaPostAndHdriRig.js';
import { evaluatePdfExportPolicy } from '../src/core/RiskAssessmentReport.js';

describe('SafeLift3D v4.0 — Complete Golden Invariants (v3.4 + Phases 1, 2 & 3)', () => {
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

  it('Phase 3 — Material friction drops in rain, steel-on-steel < steel-on-wood & sharp-edge D/d derating', () => {
    const drySS = getContactFriction('forged_steel', 'forged_steel', { rainMmH: 0 });
    const wetSS = getContactFriction('forged_steel', 'forged_steel', { rainMmH: 30 });
    const drySW = getContactFriction('forged_steel', 'wood', { rainMmH: 0 });

    expect(wetSS.mu).toBeLessThan(drySS.mu);
    expect(drySS.mu).toBeLessThan(drySW.mu);
    expect(drySS.mu).toBeCloseTo(0.15, 2);
    expect(wetSS.mu).toBeCloseTo(0.08, 2);

    expect(computeSharpEdgeDerating({ bendRatioDd: 0.5, cornerProtector: true, slingType: 'webbing' }).eta).toBe(1.0);
    const sharpWeb = computeSharpEdgeDerating({ bendRatioDd: 0.8, cornerProtector: false, slingType: 'webbing' });
    expect(sharpWeb.eta).toBe(0.5);
    expect(sharpWeb.cutRiskAlert).toBe(true);
  });

  it('Phase 3 — Relative deformation shares more damage to softer body & ignores gentle set-down (< 0.45 m/s)', () => {
    const gentle = computeImpactDeformationSplit({ yieldA_MPa: 180, yieldB_MPa: 260, closingSpeedMps: 0.15, massKg: 25000 });
    expect(gentle.triggered).toBe(false);

    const heavyDrop = computeImpactDeformationSplit({ yieldA_MPa: 180, yieldB_MPa: 450, closingSpeedMps: 4.5, massKg: 25000 });
    expect(heavyDrop.triggered).toBe(true);
    expect(heavyDrop.shareA).toBeGreaterThan(heavyDrop.shareB);
    expect(heavyDrop.shareA + heavyDrop.shareB).toBeCloseTo(1.0, 5);
  });

  it('Phase 3 — Adaptive GPU 3A defaults iGPU to High (SSAO off), enables SSAO in Ultra/Demo & auto-downgrades < 45 FPS', () => {
    const rig = createAdaptiveGraphicsRig({ gpuRenderer: 'Intel(R) Arc(TM) Graphics' });
    expect(rig.getQualityProfile().tier).toBe('high');
    expect(rig.getQualityProfile().ssao).toBe(false);

    rig.setQualityTier('ultra');
    expect(rig.getQualityProfile().ssao).toBe(true);
    expect(rig.getQualityProfile().bloom).toBe(true);

    // Sustained 38 FPS for 2.1s must downgrade ultra -> high
    expect(rig.reportFrameFps(38, 1.1).downgraded).toBe(false);
    const dg = rig.reportFrameFps(38, 1.1);
    expect(dg.downgraded).toBe(true);
    expect(dg.tier).toBe('high');

    // Unilateral Tagline pull-only & Waypoint interpolation
    const slackTag = computeTaglineRestoringForceN({ anchorWorld: { x: 0, y: 2, z: 0 }, operatorWorld: { x: 4, y: 0, z: 0 }, restLengthM: 8 });
    expect(slackTag.tensionN).toBe(0);
    const tautTag = computeTaglineRestoringForceN({ anchorWorld: { x: 0, y: 2, z: 0 }, operatorWorld: { x: 10, y: 0, z: 0 }, restLengthM: 8 });
    expect(tautTag.tensionN).toBeGreaterThan(0);

    const wp = interpolateWaypointHookTarget([{ x: 0, y: 8, z: 0, yawDeg: 0 }, { x: 10, y: 12, z: 4, yawDeg: 90 }], 0.5);
    expect(wp.x).toBeCloseTo(5, 3);
    expect(wp.yawDeg).toBeCloseTo(45, 3);
  });

  it('Commercial Rule 4A — Free tier allows PDF export WITH Community watermark and locks custom logo', () => {
    const freePolicy = evaluatePdfExportPolicy({ tier: 'free' });
    const proPolicy = evaluatePdfExportPolicy({ tier: 'pro' });

    expect(freePolicy.allowExport).toBe(true);
    expect(freePolicy.showCommunityWatermark).toBe(true);
    expect(freePolicy.allowCustomLogo).toBe(false);

    expect(proPolicy.allowExport).toBe(true);
    expect(proPolicy.showCommunityWatermark).toBe(false);
    expect(proPolicy.allowCustomLogo).toBe(true);
  });
});
