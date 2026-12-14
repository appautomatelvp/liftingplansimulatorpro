// @purpose: Golden Tests v6.2 kiểm chứng Mở/Khóa Gù Moóc Xe A/B + 4 góc + chặn mở khi treo, Khóa tương thích moóc 40/45ft, Demo Hồi 4 STS 4 cáp & Cinema Demo HUD
import fs from 'node:fs';
import path from 'node:path';
import { describe, it, expect } from 'vitest';
import {
  createTwistlockInterlockState,
  beginTwistlockToggle,
  stepTwistlockInterlock,
  getLockedCornerIds,
  canLiftCargoFromTrailer
} from '../src/core/TrailerTwistlockInterlock.js';
import { isTrailerCompatibleWithCargo } from '../src/core/TransportCompatibilityMatrix.js';
import { computeTransferScenarioLayout } from '../src/core/TractorTrailerCoupler.js';
import { formatTrailerLockPill } from '../src/ui/TrailerTwistlockQuickBar.js';
import { createDemoStsAndParabolicRunner } from '../src/ui/demo/DemoStsAndParabolicRunner.js';
import { executeTransportDemoAction } from '../src/ui/demo/DemoTransportActions.js';
import { enforceStsRoofContainment, STS_TWISTLOCK_OFFSET } from '../src/rigging/StsUnifiedPhysicsAdapter.js';

const ROOT = process.cwd();
const FORBIDDEN_BRANDS = /\b(Caterpillar|Liebherr|LTM\s*1200|LR\s*1300|Bromma|Stinis|ZPMC|Modulift|Crosby|Carrier|Thermo\s*King|Kato|Maersk|CMA\s*CGM|COSCO|Evergreen|Hapag[\s-]?Lloyd|Helac|Harting)\b/i;

describe('SafeLift3D v6.2 — Trailer Twistlock QuickBar, Cargo-Length Trailer Lock, Demo Act 4 STS Sync & HUD Fit', () => {
  it('1. Controls Rig A & Rig B independently (FL/FR/RL/RR), blocks airborne unlock & triggers TWISTLOCK_LOCKED_LIFT_HAZARD', () => {
    const il = createTwistlockInterlockState({
      mode: 'trailer_to_trailer',
      isIsoContainer: true,
      layout: {
        mode: 'trailer_to_trailer',
        rigs: [
          { rigId: 'A', role: 'source', trailer: { twCount: 4 }, transform: { rigPos: [0, 0, 0], deckY: 1.45, deckFootprintWorld: { minX: -6.2, maxX: 6.2, minZ: -1.4, maxZ: 1.4 } } },
          { rigId: 'B', role: 'destination', trailer: { twCount: 4 }, transform: { rigPos: [0, 0, 6.2], deckY: 1.45, deckFootprintWorld: { minX: -6.2, maxX: 6.2, minZ: 4.8, maxZ: 7.6 } } }
        ]
      }
    });

    // Unlock 2 corners on Rig A -> partial lock 2/4; Rig B stays 0/4 (destination unlocked)
    beginTwistlockToggle(il, 'A', false, 'FL', { trailerMinY: 0 });
    beginTwistlockToggle(il, 'A', false, 'FR', { trailerMinY: 0 });
    for (let i = 0; i < 65; i++) stepTwistlockInterlock(il, 1 / 60);
    expect(getLockedCornerIds(il, 'A')).toEqual(['RL', 'RR']);
    expect(formatTrailerLockPill({ rigId: 'A', lockedCount: 2, status: 'PARTIAL_LOCK', isEn: false }).state).toBe('partial');

    // Airborne safety interlock: cannot unlock remaining corners when trailerMinY > 0.08m
    const blockedAir = beginTwistlockToggle(il, 'A', false, 'RL', { trailerMinY: 0.45 });
    expect(blockedAir).toBe(false);
    expect(getLockedCornerIds(il, 'A')).toEqual(['RL', 'RR']);

    // Pulling hoist with >= 1 locked corner blocks free lift & flags partial/full locked interlock hazard
    const hazard = canLiftCargoFromTrailer(il, { cargoPos: { x: 0, y: 1.45 + 1.3, z: 0 }, cargoH: 2.591 });
    expect(hazard.allowed).toBe(false);
    expect(hazard.reasonCode).toBe('TWISTLOCKS_PARTIAL_LOCKED');
    expect(hazard.lockedCorners).toEqual(['RL', 'RR']);

    // Lock Rig B independently -> 4/4 locked pill turns red (#DC2626)
    beginTwistlockToggle(il, 'B', true, null, { trailerMinY: 0 });
    for (let i = 0; i < 65; i++) stepTwistlockInterlock(il, 1 / 60);
    expect(getLockedCornerIds(il, 'B').length).toBe(4);
    const pillB = formatTrailerLockPill({ rigId: 'B', lockedCount: 4, status: 'LOCKED', isEn: false });
    expect(pillB.state).toBe('locked');
    expect(pillB.colorHex).toBe('#DC2626');
  });

  it('2. Blocks 20ft trailers on 40ft/45ft containers and auto-swaps both Rig A & Rig B on cargo resize', () => {
    for (const shortId of ['SKELETON_20FT_2AXLE', 'SKELETON_20FT_US_SLIDER', 'ISO_TANK_20FT_DROPFRAME', 'RGN_LOWBOY_4AXLE', 'LOWBED_5AXLE_RAMPS']) {
      expect(isTrailerCompatibleWithCargo(shortId, 12.192), `${shortId} must fail for 40ft`).toBe(false);
      expect(isTrailerCompatibleWithCargo(shortId, 13.716), `${shortId} must fail for 45ft`).toBe(false);
    }
    expect(isTrailerCompatibleWithCargo('SKELETON_40FT_STRAIGHT', 12.192)).toBe(true);
    expect(isTrailerCompatibleWithCargo('FLATBED_STD_40FT', 12.192)).toBe(true);
    expect(isTrailerCompatibleWithCargo('EXTENDABLE_COMBI_EU', 13.716)).toBe(true);
    expect(isTrailerCompatibleWithCargo('SKELETON_20FT_2AXLE', 6.058)).toBe(true);

    // Even if stale 20ft preferredTrailerA/B is passed for a 40ft container, coupler auto-swaps to valid 40ft rigs!
    const layout40 = computeTransferScenarioLayout({
      mode: 'trailer_to_trailer', isIsoContainer: true, isoCode: '42G1', L: 12.192, W: 2.438, H: 2.591,
      preferredTrailerA: 'SKELETON_20FT_2AXLE', preferredTrailerB: 'RGN_LOWBOY_4AXLE'
    });
    expect(layout40.rigs.length).toBe(2);
    for (const r of layout40.rigs) {
      expect(isTrailerCompatibleWithCargo(r.trailer, 12.192)).toBe(true);
      expect(r.trailer.id).not.toBe('SKELETON_20FT_2AXLE');
      expect(r.trailer.id).not.toBe('RGN_LOWBOY_4AXLE');
    }
  });

  it('3. Switches STS Spreader to 4-leg Pad-Eye cables on Demo Act 4 CoG tilt (>=6 deg) & keeps direct mode flush + quat-synced', () => {
    const state = { beamType: 'container_spreader', stsAttachMode: 'direct', stsTwistlocksLocked: true, L: 12.192, W: 2.438, H: 2.591, cogX: 0 };
    const phy = {
      cargoPos: { x: 0, y: 4.5, z: 0 },
      cargoQuat: { x: 0, y: 0, z: 0, w: 1, set(x, y, z, w) { this.x = x; this.y = y; this.z = z; this.w = w; } },
      beams: [{ x: { x: 0, y: 6.1355, z: 0 }, q: { x: 0, y: 0, z: 0, w: 1, copy(src) { Object.assign(this, { x: src.x, y: src.y, z: src.z, w: src.w }); } } }],
      cables: [0, 1, 2, 3].map((i) => ({ role: 'leg', index: i, broken: false, slack: false, L0: 0.06 })),
      groundClearance: 2.0
    };
    const runner = createDemoStsAndParabolicRunner({ getState: () => state, getPhy: () => phy, getWin: () => ({}) });

    // Enter Demo Act 4 eccentric tilt (7.5 deg) -> auto switches to 'cable' with 4 intact legs
    const resTilt = executeTransportDemoAction('demoEccentricCogTilt', { cogXFraction: 0.16, tiltDeg: 7.5 }, {
      state, phy, transitions: { syncStsForEccentricCogTilt: runner.syncStsForEccentricCogTilt }, win: {}
    });
    expect(state.stsAttachMode).toBe('cable');
    expect(resTilt.stsSync.cablesConnected).toBe(4);
    expect(phy.cables.every((c) => !c.broken && c.L0 >= 2.2)).toBe(true);

    // Re-center CoG -> restores original 'direct' attach mode cleanly
    executeTransportDemoAction('demoEccentricCogTilt', { cogXFraction: 0, tiltDeg: 0 }, {
      state, phy, transitions: { syncStsForEccentricCogTilt: runner.syncStsForEccentricCogTilt }, win: {}
    });
    expect(state.stsAttachMode).toBe('direct');

    // Direct invariant: flush <= 3mm on roof AND quaternion synced with tilted container
    phy.cargoQuat.set(0, 0, Math.sin(0.06), Math.cos(0.06));
    enforceStsRoofContainment({ state, phy, stsHalfH: STS_TWISTLOCK_OFFSET });
    const cargoRoofY = phy.cargoPos.y + state.H * 0.5;
    const spreaderTwistlockY = phy.beams[0].x.y - STS_TWISTLOCK_OFFSET;
    expect(Math.abs(spreaderTwistlockY - cargoRoofY)).toBeLessThanOrEqual(0.003);
    expect(phy.beams[0].q.z).toBeCloseTo(phy.cargoQuat.z, 5);
  });

  it('4. Enforces Cinema Demo HUD safe-area CSS, Physics Quarantine, <250L budget & 0% third-party brands', () => {
    const demoCss = fs.readFileSync(path.join(ROOT, 'src/styles/demo_cinematic.css'), 'utf8');
    expect(demoCss).toMatch(/width:\s*min\(1280px,\s*94vw\)/);
    expect(demoCss).toContain('env(safe-area-inset-bottom');

    const v62Files = [
      'src/ui/TrailerTwistlockQuickBar.js',
      'src/ui/SmartRiggingDockController.js',
      'src/ui/TransportScenarioPanel.js',
      'src/core/TransportCompatibilityMatrix.js',
      'src/core/TractorTrailerCoupler.js',
      'src/ui/demo/DemoStsAndParabolicRunner.js',
      'src/ui/demo/DemoSmoothTransitions.js',
      'src/ui/demo/DemoTransportActions.js',
      'src/rigging/StsUnifiedPhysicsAdapter.js'
    ];
    for (const rel of v62Files) {
      const src = fs.readFileSync(path.join(ROOT, rel), 'utf8');
      const lines = src.split(/\r?\n/).length;
      expect(lines, `${rel} exceeded 250 lines (${lines})`).toBeLessThanOrEqual(250);
      expect(src, `Forbidden brand in ${rel}`).not.toMatch(FORBIDDEN_BRANDS);
      if (rel.startsWith('src/core/')) {
        expect(src).not.toMatch(/from\s+['"]three['"]|\bTHREE\b|\bwindow\b|\bdocument\b/);
      }
    }
  });
});
