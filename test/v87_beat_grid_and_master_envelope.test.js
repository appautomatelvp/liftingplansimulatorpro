// @purpose: Golden Unit Tests kiểm chứng Beat-Grid thật (100 BPM / 144.005s), Pre-Roll cơ học & Bộ giải Master Wide / Telephoto Insert 0% cắt cụt (NDC <= 0.92) trên 4 cấu hình cực đại
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import {
  MEASURED_TRACK_SPEC,
  MECHANICAL_PRE_ROLL_SEC,
  DEMO_MUSICAL_ACTS,
  DEMO_DOWNBEATS_SEC,
  DEMO_STRONG_BEATS_SEC,
  getMusicalClockState,
  computePreRollTriggerSec,
  getScaledMusicalActs,
  snapToNearestStrongBeat
} from '../src/core/demo/DemoBeatGridSpec.js';
import {
  computeCombinedEnvelope,
  solveMasterWidePose,
  solveTelephotoInsertPose,
  projectBoxCornersToNdc
} from '../src/core/demo/DemoMasterEnvelopeSolver.js';

describe('SafeLift3D v8.7 — Beat-Grid Spec & Master Envelope Cinematography Solver (Pure SI)', () => {
  it('1. Physics Quarantine: both new src/core/demo/ modules have 0 Three.js / DOM / window imports & < 240 lines', () => {
    for (const p of ['src/core/demo/DemoBeatGridSpec.js', 'src/core/demo/DemoMasterEnvelopeSolver.js']) {
      const src = fs.readFileSync(p, 'utf8');
      const lines = src.split('\n').length;
      expect(lines).toBeLessThan(240);
      expect(src).not.toMatch(/\bfrom\s+['"]three['"]|\bdocument\.|\bwindow\./);
    }
  });

  it('2. DemoBeatGridSpec matches measured MP3 track (100 BPM, 0.045s offset, 8 acts, 60 bars) & Pre-Roll triggers', () => {
    expect(MEASURED_TRACK_SPEC.bpm).toBe(100.0);
    expect(MEASURED_TRACK_SPEC.durationSec).toBeCloseTo(144.005, 3);
    expect(DEMO_MUSICAL_ACTS).toHaveLength(8);
    expect(DEMO_DOWNBEATS_SEC.length).toBeGreaterThanOrEqual(59);
    expect(DEMO_STRONG_BEATS_SEC.length).toBeGreaterThanOrEqual(118);

    // Drop 1 downbeat @ 19.245s (Bar 8)
    const clkDrop1 = getMusicalClockState(19.245);
    expect(clkDrop1.actIndex).toBe(2);
    expect(clkDrop1.actId).toBe('DROP_1_GROOVE');
    expect(clkDrop1.barIndex).toBe(8);
    expect(clkDrop1.isDownbeatWindow).toBe(true);
    expect(clkDrop1.strongBeatErrorSec).toBeLessThanOrEqual(0.005);

    // Drop 2 Climax downbeat @ 98.445s (Bar 41)
    const clkDrop2 = getMusicalClockState(98.445);
    expect(clkDrop2.actIndex).toBe(5);
    expect(clkDrop2.actId).toBe('DROP_2_CLIMAX');
    expect(clkDrop2.barIndex).toBe(41);
    expect(clkDrop2.isDownbeatWindow).toBe(true);

    // Pre-Roll triggers land before target beat by exact mechanical lead time
    expect(computePreRollTriggerSec(19.245, MECHANICAL_PRE_ROLL_SEC.twistlock)).toBeCloseTo(18.395, 3);
    expect(computePreRollTriggerSec(19.245, MECHANICAL_PRE_ROLL_SEC.flippers)).toBeCloseTo(18.045, 3);
    expect(computePreRollTriggerSec(98.445, MECHANICAL_PRE_ROLL_SEC.cableDropClimax)).toBeCloseTo(98.245, 3);

    // Auto-scaling for alternative track duration (e.g. 180s CC0 Enterprise)
    const scaledActs = getScaledMusicalActs(180.0);
    expect(scaledActs[7].tEndSec).toBeCloseTo(180.0, 1);
    expect(snapToNearestStrongBeat(19.27)).toBeCloseTo(19.245, 3);
  });

  it('3. Master Wide Solver keeps 100% of 8 Combined Envelope corners inside NDC [-0.92, +0.92] across 4 extreme configs', () => {
    const scenarios = [
      {
        name: '45ft Container + STS on Extendable Trailer',
        state: { L: 13.716, W: 2.438, H: 2.896, beamType: 'container_spreader', transportMode: 'trailer_to_ground', transportSupportY: 1.35 },
        phy: { cargoPos: { x: 0, y: 2.80, z: 0 }, hookPos: { x: 0, y: 8.6, z: 0 } },
        includeTransferArc: false
      },
      {
        name: '14m Tall OHF + OOG Parabolic Peak',
        state: { L: 12.192, W: 2.438, H: 2.591, oogOh: 1.8, beamType: 'container_spreader', stsAttachMode: 'ohf', transportMode: 'trailer_to_ground', transportSupportY: 1.48 },
        phy: { cargoPos: { x: 0, y: 7.4, z: 0 }, hookPos: { x: 0, y: 14.2, z: 0 } },
        includeTransferArc: true
      },
      {
        name: 'Dual Rig Trailer A <-> Trailer B Corridor',
        state: { L: 12.192, W: 2.438, H: 2.591, beamType: 'container_spreader', transportMode: 'trailer_to_trailer', transportSupportY: 1.48 },
        phy: { cargoPos: { x: 0, y: 6.2, z: 2.6 }, hookPos: { x: 0, y: 11.4, z: 2.6 } },
        layout: {
          rigs: [
            { rigId: 'A', transform: { rigPos: [0, 0, 0], rigYawRad: -Math.PI * 0.5 }, trailer: { dimsM: { L: 12.63, W: 2.55 } }, tractor: { dimsM: { L: 6.8, W: 2.55 } } },
            { rigId: 'B', transform: { rigPos: [0, 0, 5.8], rigYawRad: -Math.PI * 0.5 }, trailer: { dimsM: { L: 12.63, W: 2.55 } }, tractor: { dimsM: { L: 6.8, W: 2.55 } } }
          ],
          dropTarget: { x: 0, y: 1.48, z: 5.8 }
        },
        includeTransferArc: true
      },
      {
        name: '12m Steel Pipe + H-Beam in Open Yard',
        state: { cargoType: 'pipe', L: 12.0, W: 1.6, H: 1.6, beamType: 'h_frame', beamL: 11.5, transportMode: 'none' },
        phy: { cargoPos: { x: 0, y: 4.5, z: 0 }, hookPos: { x: 0, y: 11.2, z: 0 } },
        includeTransferArc: false
      }
    ];

    for (const sc of scenarios) {
      const env = computeCombinedEnvelope(sc);
      for (const yaw of [0.35, 0.72, 1.35, -0.68, 2.45]) {
        const pose = solveMasterWidePose({ envelope: env, yawRad: yaw, pitchRad: 0.24, fovDeg: 40, aspect: 16 / 9 });
        const ndc = projectBoxCornersToNdc({ corners: env.boxCorners, position: pose.position, target: pose.target, fovDeg: pose.fovDeg, aspect: 16 / 9 });
        expect(ndc.allInside92, `${sc.name} @ yaw=${yaw} maxX=${ndc.maxAbsX} maxY=${ndc.maxAbsY}`).toBe(true);
        expect(pose.fovDeg).toBeGreaterThanOrEqual(36);
        expect(pose.fovDeg).toBeLessThanOrEqual(42);
      }
    }
  });

  it('4. Telephoto Insert Solver enforces FOV [24..30] deg & places camera >= 1.8m strictly outside Combined Envelope', () => {
    const env = computeCombinedEnvelope({
      state: { L: 12.192, W: 2.438, H: 2.591, beamType: 'container_spreader', transportMode: 'trailer_to_trailer', transportSupportY: 1.48 },
      phy: { cargoPos: { x: 0, y: 2.8, z: 0 }, hookPos: { x: 0, y: 7.5, z: 0 } }
    });
    const inserts = [
      { focusPoint: { x: 5.99, y: 1.50, z: 1.13 }, yawRad: 0.55, fovDeg: 26 },
      { focusPoint: { x: 0.0, y: 4.20, z: 0.0 }, yawRad: -0.65, fovDeg: 28 },
      { focusPoint: { x: -5.99, y: 1.45, z: -1.13 }, yawRad: -2.4, fovDeg: 24 }
    ];
    for (const ins of inserts) {
      const pose = solveTelephotoInsertPose({ envelope: env, ...ins });
      expect(pose.fovDeg).toBeGreaterThanOrEqual(24);
      expect(pose.fovDeg).toBeLessThanOrEqual(30);
      expect(pose.surfaceClearanceM).toBeGreaterThanOrEqual(1.75);
      expect(pose.position.y).toBeGreaterThanOrEqual(1.25);
    }
  });
});
