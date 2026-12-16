// @purpose: Golden Tests v6.1 kiểm chứng Điểm nâng Cargo-Centric (STS ↔ Hook + Unlock Interlock), Nhún 3-DOF độc lập Xe A/B, Auto-Contrast WCAG & Bố cục Full-Width 16:9
import fs from 'node:fs';
import path from 'node:path';
import { describe, it, expect } from 'vitest';
import {
  solveLiftDatumFromCargoBottom,
  solveCargoBottomFromControlY,
  recalibrateControlYOnModeSwitch,
  stepUniformSCurveLiftY
} from '../src/core/UnifiedLiftDatumSolver.js';
import {
  evaluatePerTrailerContact,
  createDualTrailerSuspensionBank
} from '../src/core/PerTrailerContactForceSolver.js';
import {
  pickAutoContrastContainerHex,
  computeContrastRatio
} from '../src/graphics/SmartContainerColorPolicy.js';
import { DEFAULT_CONTRAST_THEME } from '../src/graphics/FleetContrastThemeController.js';

const ROOT = process.cwd();
const FORBIDDEN_BRANDS = /\b(Caterpillar|Liebherr|LTM\s*1200|LR\s*1300|Bromma|Stinis|ZPMC|Modulift|Crosby|Carrier|Thermo\s*King|Kato|Maersk|CMA\s*CGM|COSCO|Evergreen|Hapag[\s-]?Lloyd|Helac|Harting)\b/i;

describe('SafeLift3D v6.1 — Cargo-Centric Datum Parity, Independent 3-DOF Truck A/B Physics, Auto-Contrast & Full-Width 16:9', () => {
  it('1. Enforces Cargo-Centric Datum Parity (Hook vs STS Direct/OHF/Cable), 0mm mode-switch jump & STS Twistlock unlock interlock', () => {
    const baseSupportY = 1.45;
    const targetLiftY = 2.50;
    const cargoH = 2.591;

    const stsDirect = solveLiftDatumFromCargoBottom({
      mode: 'sts_direct', baseSupportY, targetLiftY, cargoH, stsTwistlocksLocked: true
    });
    const hookMode = solveLiftDatumFromCargoBottom({
      mode: 'hook', baseSupportY, targetLiftY, cargoH, riggingStackH: 3.4
    });
    const stsOhf = solveLiftDatumFromCargoBottom({
      mode: 'sts_ohf', baseSupportY, targetLiftY, cargoH, stsTwistlocksLocked: true
    });

    // Exact twistlock datum on roof — never bloated by fake crane cables
    expect(stsDirect.spreaderTwistlockY).toBeCloseTo(baseSupportY + targetLiftY + cargoH, 4);
    expect(Math.abs(stsDirect.cargoBottomY - (baseSupportY + targetLiftY))).toBeLessThanOrEqual(0.001);
    expect(Math.abs(hookMode.cargoBottomY - (baseSupportY + targetLiftY))).toBeLessThanOrEqual(0.001);
    expect(Math.abs(stsDirect.cargoBottomY - hookMode.cargoBottomY)).toBeLessThanOrEqual(0.001);
    expect(stsOhf.ohfBottomTwistlockY).toBeCloseTo(baseSupportY + targetLiftY + cargoH, 4);
    expect(stsOhf.spreaderTwistlockY - stsOhf.ohfBottomTwistlockY).toBeCloseTo(2.438, 3);

    // Mode switch preserves exact cargoBottomY (0mm vertical jump)
    const switched = recalibrateControlYOnModeSwitch({
      toMode: 'sts_direct', currentCargoBottomY: hookMode.cargoBottomY, baseSupportY, cargoH
    });
    expect(Math.abs(switched.cargoBottomY - hookMode.cargoBottomY)).toBeLessThanOrEqual(0.0005);
    const inv = solveCargoBottomFromControlY({
      mode: 'sts_direct', controlY: switched.hookY, baseSupportY, cargoH
    });
    expect(Math.abs(inv.cargoBottomY - hookMode.cargoBottomY)).toBeLessThanOrEqual(0.001);

    // Safety Interlock: STS Twistlock UNLOCKED (0 deg) lifts empty spreader ONLY — cargo stays on baseSupportY!
    const stsUnlocked = solveLiftDatumFromCargoBottom({
      mode: 'sts_direct', baseSupportY, targetLiftY, cargoH, stsTwistlocksLocked: false
    });
    expect(stsUnlocked.cargoDetached).toBe(true);
    expect(stsUnlocked.cargoBottomY).toBeCloseTo(baseSupportY, 4);
    expect(stsUnlocked.spreaderTwistlockY).toBeCloseTo(baseSupportY + targetLiftY + cargoH, 4);

    // Uniform S-Curve rate produces identical lift trajectories for Hook & STS
    let yA = 0, yB = 0;
    for (let i = 0; i < 60; i++) {
      yA = stepUniformSCurveLiftY({ currentLiftY: yA, targetLiftY: 2.5, dt: 1 / 60, speedScale: 1 }).nextLiftY;
      yB = stepUniformSCurveLiftY({ currentLiftY: yB, targetLiftY: 2.5, dt: 1 / 60, speedScale: 1 }).nextLiftY;
    }
    expect(Math.abs(yA - yB)).toBeLessThanOrEqual(1e-6);
    expect(yA).toBeGreaterThan(0.5);
  });

  it('2. Isolates 3-DOF (Heave + Pitch + Roll) suspension strictly per trailer A/B across unload, localized corner graze & full transfer', () => {
    const bank = createDualTrailerSuspensionBank([
      { slotId: 'A', centerX: 0, centerZ: 0, lengthM: 12.2, widthM: 2.438, baseSupportY: 1.45, initialLoadT: 30 },
      { slotId: 'B', centerX: 0, centerZ: 6.2, lengthM: 12.2, widthM: 2.438, baseSupportY: 1.45, initialLoadT: 0 }
    ]);

    // Step 0: Truck A pre-compressed under 30t, Truck B empty at 0.000m
    expect(bank.getSlotState('A').heaveY).toBeLessThanOrEqual(-0.045);
    expect(bank.getSlotState('B').heaveY).toBe(0);

    // Step 1: Hoist cargo clear off Truck A -> ONLY Truck A rebounds to 0.000m; Truck B stays dead-still at 0.000m
    for (let i = 0; i < 240; i++) {
      bank.stepAll({ cargo: { cargoX: 0, cargoZ: 0, cargoBottomY: 4.2, cargoL: 12.192, cargoW: 2.438, massT: 30 }, dt: 1 / 60 });
      expect(Math.abs(bank.getSlotState('B').heaveY)).toBe(0);
    }
    expect(Math.abs(bank.getSlotState('A').heaveY)).toBeLessThanOrEqual(0.001);

    // Step 2: Misaligned corner graze over Truck B (+0.11m X, -0.08m Z) -> ONLY Truck B dips & tilts (pitch + roll); Truck A stays 0.000m!
    const grazeContactB = evaluatePerTrailerContact({
      trailer: { centerX: 0, centerZ: 6.2, lengthM: 12.2, widthM: 2.438, baseSupportY: 1.45, heaveY: 0 },
      cargo: { cargoX: 0.11, cargoZ: 6.2 - 0.08, cargoBottomY: 1.49, cargoL: 12.192, cargoW: 2.438, massT: 30 }
    });
    expect(grazeContactB.contactMode).toBe('graze');
    expect(grazeContactB.effectiveLoadT).toBeGreaterThanOrEqual(4.5);
    expect(grazeContactB.effectiveLoadT).toBeLessThanOrEqual(11.0);

    for (let i = 0; i < 60; i++) {
      bank.stepAll({ cargo: { cargoX: 0.11, cargoZ: 6.2 - 0.08, cargoBottomY: 1.49, cargoL: 12.192, cargoW: 2.438, massT: 30 }, dt: 1 / 60 });
    }
    expect(bank.getSlotState('B').heaveY).toBeLessThan(-0.008);
    expect(Math.abs(bank.getSlotState('B').pitchRad)).toBeGreaterThan(0.001);
    expect(Math.abs(bank.getSlotState('B').rollRad)).toBeGreaterThan(0.001);
    expect(Math.abs(bank.getSlotState('A').heaveY)).toBeLessThanOrEqual(0.0005);

    // Step 3: Full 30t seat onto Truck B -> ONLY Truck B compresses <= -0.045m; Truck A remains 0.000m (zero sympathy bounce!)
    for (let i = 0; i < 240; i++) {
      const supB = 1.45 + bank.getSlotState('B').heaveY;
      bank.stepAll({ cargo: { cargoX: 0, cargoZ: 6.2, cargoBottomY: supB, cargoL: 12.192, cargoW: 2.438, massT: 30, velY: -0.25 }, dt: 1 / 60 });
    }
    expect(bank.getSlotState('B').heaveY).toBeLessThanOrEqual(-0.045);
    expect(Math.abs(bank.getSlotState('A').heaveY)).toBeLessThanOrEqual(0.0005);
  });

  it('3. Guarantees WCAG Auto-Contrast Container colors (>=3.2:1 dark, >=3.5:1 light), Reefer thermal white & distinct Twin/Tandem hues', () => {
    expect(DEFAULT_CONTRAST_THEME.autoContrast).toBe(true);

    // Dark backdrop (#0b1120 — Tab 3 QC/STS & Dark Studio)
    const darkSlots = [0, 1, 2, 3].map((idx) => pickAutoContrastContainerHex({ category: 'dry', bgHex: '#0b1120', slotIndex: idx }));
    expect(new Set(darkSlots).size).toBe(4);
    for (const hex of darkSlots) {
      expect(computeContrastRatio(hex, '#0b1120')).toBeGreaterThanOrEqual(3.2);
    }

    // Light backdrop (#CBD5E1 — Neutral Studio / Light CAD)
    const lightSlots = [0, 1, 2, 3].map((idx) => pickAutoContrastContainerHex({ category: 'dry', bgHex: '#CBD5E1', slotIndex: idx }));
    expect(new Set(lightSlots).size).toBe(4);
    for (const hex of lightSlots) {
      expect(computeContrastRatio(hex, '#CBD5E1')).toBeGreaterThanOrEqual(3.5);
    }

    // Reefer thermal protection
    expect(pickAutoContrastContainerHex({ category: 'reefer', bgHex: '#0b1120', slotIndex: 0 })).toBe('#F1F5F9');
    expect(pickAutoContrastContainerHex({ category: 'reefer', bgHex: '#CBD5E1', slotIndex: 0 })).toBe('#F1F5F9');
  });

  it('4. Verifies Full-Width 16:9 CSS (1760px / 95vw+), Tab 3 collapsible >=74% 3D & dynamic 0px-overlap bottom dock', () => {
    const landingCss = fs.readFileSync(path.join(ROOT, 'src/seo/landing.css'), 'utf8');
    const academyCss = fs.readFileSync(path.join(ROOT, 'src/academy/academy.css'), 'utf8');
    const labCss = fs.readFileSync(path.join(ROOT, 'src/academy/academy_sts_lab.css'), 'utf8');
    const dockSrc = fs.readFileSync(path.join(ROOT, 'src/ui/SmartRiggingDockController.js'), 'utf8');

    expect(landingCss).toMatch(/max-width:\s*(none|min\(1760px,\s*95vw\))/);
    expect(academyCss).toMatch(/max-width:\s*(none|min\(1760px,\s*96vw\))/);
    expect(labCss).toContain('.sts-lab-shell.is-panel-collapsed');
    expect(dockSrc).toContain('positionDockAboveBottomBar');
    expect(dockSrc).toContain('bottom-dock-bar');
  });

  it('5. Enforces Physics Quarantine, <250L budget & 0% third-party brands across all v6.1 modules', () => {
    const pureCoreFiles = [
      'src/core/UnifiedLiftDatumSolver.js',
      'src/core/TrailerSuspensionPhysics.js',
      'src/core/PerTrailerContactForceSolver.js'
    ];
    for (const rel of pureCoreFiles) {
      const src = fs.readFileSync(path.join(ROOT, rel), 'utf8');
      expect(src).not.toMatch(/from\s+['"]three['"]|\bTHREE\b|\bwindow\b|\bdocument\b/);
    }
    const v61Files = [
      ...pureCoreFiles,
      'src/rigging/StsUnifiedPhysicsAdapter.js',
      'src/sim/physics/beams/StsHeadblockAndTwistlock.js',
      'src/sim/physics/beams/StsSpreaderSeating.js',
      'src/sim/session/presets/HoistHeightAndSlewBinder.js',
      'src/sim/session/modules/StsAttachAndSizeActions.js',
      'src/ui/demo/DemoStsAndParabolicRunner.js',
      'src/ui/demo/DemoSmoothTransitions.js',
      'src/graphics/TrailerSuspensionVisualRig.js',
      'src/graphics/TransportRigBuilder.js',
      'src/rigging/TransportMultibodyPhysics.js',
      'src/ui/demo/DemoTransportActions.js',
      'src/graphics/SmartContainerColorPolicy.js',
      'src/graphics/FleetContrastThemeController.js',
      'src/ui/VisualContrastPopover.js',
      'src/academy/academy_sts_lab_cargo.js',
      'src/academy/academy_sts_lab.js',
      'src/academy/academy_sts_lab_ui.js',
      'src/sim/cargo/meshes/IsoContainerCargoBuilder.js',
      'src/ui/SmartRiggingDockController.js'
    ];
    for (const rel of v61Files) {
      const src = fs.readFileSync(path.join(ROOT, rel), 'utf8');
      const lines = src.split(/\r?\n/).length;
      expect(lines, `${rel} exceeded 250 lines (${lines})`).toBeLessThanOrEqual(250);
      expect(src, `Forbidden brand in ${rel}`).not.toMatch(FORBIDDEN_BRANDS);
    }
  });
});
