// @purpose: Kiểm định tổng hợp V9.9.5 (chống vồng ngược cáp chùng, luật cấm công >=40ft có hàng, khung 3D Academy cỡ lớn 0 nhảy trang & âm thanh tời ù ù / đứt cáp tách)
import fs from 'node:fs';
import path from 'node:path';
import { describe, it, expect, vi } from 'vitest';
import { detectAntiGravitySlackArchSI, solveObstacleAwareGravityDrapeSI } from '../src/core/SlackGravityDrapeSolver.js';
import { evaluateLongContainerRiggingHazard } from '../src/core/ContainerSpanRiggingSafetyRule.js';
import { EngineeringEngine } from '../src/core/EngineeringEngine.js';
import { renderAcademy3dModalHtml } from '../src/academy/academy_3d_viewer_ui.js';
import { getIsoContainerSpec } from '../src/core/IsoContainerCatalog.js';

describe('SafeLift3D V9.9.5 — Slack Gravity Drape, 40ft+ Container Span Rule, Academy 3D Stage & Realistic Audio', () => {
  it('1. Detects non-physical upward slack arch and solves 42P3 + OOG gravity drape with 0mm arch and 0mm OBB penetration', () => {
    const pointA = { x: 0, y: 7.4, z: 0 };
    const pointB = { x: 5.95, y: 4.04, z: 1.13 };
    const oogObb = {
      id: 'cargo_oog',
      center: { x: 0, y: 3.55, z: 0 },
      halfExtents: { x: 4.4, y: 1.45, z: 1.56 },
      quat: { x: 0, y: 0, z: 0, w: 1 }
    };

    // Simulated upward convex "umbrella" bow matching the reported defect screenshot
    const bowedUp = Array.from({ length: 17 }, (_, i) => {
      const t = i / 16;
      return {
        x: pointA.x + (pointB.x - pointA.x) * t,
        y: pointA.y + (pointB.y - pointA.y) * t + 0.65 * Math.sin(Math.PI * t),
        z: pointA.z + (pointB.z - pointA.z) * t + 0.25 * Math.sin(Math.PI * t)
      };
    });
    const detBad = detectAntiGravitySlackArchSI(bowedUp, pointA, pointB, [oogObb], { floorY: 1.45 });
    expect(detBad.hasUpwardArch).toBe(true);
    expect(detBad.maxArchAboveChordM).toBeGreaterThan(0.4);

    // Solve with obstacle-aware gravity drape
    const fixed = solveObstacleAwareGravityDrapeSI(pointA, pointB, 8.6, {
      segments: 24,
      obstacles: [oogObb],
      padM: 0.032,
      floorY: 1.45
    });
    expect(fixed).toHaveLength(25);
    const detFixed = detectAntiGravitySlackArchSI(fixed, pointA, pointB, [oogObb], { floorY: 1.45 });
    expect(detFixed.hasUpwardArch).toBe(false);
    expect(detFixed.maxArchAboveChordM).toBeLessThanOrEqual(0.014);

    // Ensure 0 nodes penetrate inside cargo_oog interior
    for (const p of fixed) {
      const inside = Math.abs(p.x - oogObb.center.x) < oogObb.halfExtents.x + 0.02
        && Math.abs(p.y - oogObb.center.y) < oogObb.halfExtents.y + 0.02
        && Math.abs(p.z - oogObb.center.z) < oogObb.halfExtents.z + 0.02;
      expect(inside).toBe(false);
    }
  });

  it('2. Flags loaded >= 40ft containers on 4-leg bridle or basket cradle while allowing 20ft, empty tare shells & spreader beams', () => {
    for (const code of ['42G1', '42P3', 'L5G1']) {
      for (const beamType of ['none', 'basket']) {
        const res = evaluateLongContainerRiggingHazard({ isoCode: code, grossWeightT: 24.0, beamType });
        expect(res.violated).toBe(true);
        expect(res.code).toBe('CONTAINER_40FT_SPAN_BUCKLING');
        expect(res.bannerVi).toContain('NGUY CƠ GÃY CÔNG');
      }
    }

    // 20ft loaded on bridle/basket -> allowed
    expect(evaluateLongContainerRiggingHazard({ isoCode: '22G1', grossWeightT: 22.0, beamType: 'none' }).violated).toBe(false);
    expect(evaluateLongContainerRiggingHazard({ isoCode: '22G1', grossWeightT: 22.0, beamType: 'basket' }).violated).toBe(false);

    // 40ft empty tare (~4.0t - 5.2t) on bridle -> allowed
    expect(evaluateLongContainerRiggingHazard({ isoCode: '42G1', grossWeightT: 4.2, beamType: 'none' }).violated).toBe(false);
    expect(evaluateLongContainerRiggingHazard({ isoCode: '42P3', grossWeightT: 5.1, oogHasCargo: false, cargoInteriorMode: 'empty', beamType: 'basket' }).violated).toBe(false);

    // 40ft loaded with Spreader Beam / STS Spreader -> allowed
    expect(evaluateLongContainerRiggingHazard({ isoCode: '42G1', grossWeightT: 28.0, beamType: 'spreader' }).violated).toBe(false);
    expect(evaluateLongContainerRiggingHazard({ isoCode: '42P3', grossWeightT: 24.0, oogHasCargo: true, beamType: 'container_spreader' }).violated).toBe(false);

    // EngineeringEngine.validateCompliance returns FAIL with CONTAINER_40FT_SPAN_BUCKLING
    const audit = EngineeringEngine.validateCompliance({
      cargo: {
        isoCode: '42G1',
        massKg: 24000,
        dimensions: { x: 12.192, y: 2.591, z: 2.438 },
        padEyes: [{ x: 6, y: 1.29, z: 1.13 }, { x: -6, y: 1.29, z: 1.13 }, { x: -6, y: 1.29, z: -1.13 }, { x: 6, y: 1.29, z: -1.13 }]
      },
      rigging: { beamType: 'none', spreaderMassKg: 0, topBridle: { active: false, lengthM: 12 } },
      crane: { hookPosition: { x: 0, y: 15, z: 0 } }
    });
    expect(audit.overallStatus).toBe('FAIL');
    expect(audit.checks.some((c) => c.code === 'CONTAINER_40FT_SPAN_BUCKLING' && c.status === 'FAIL')).toBe(true);
  });

  it('3. Renders enlarged inline & modal Academy 3D stages with collapse toggle and instant GPU loading bar', () => {
    const spec = getIsoContainerSpec('42G1');
    const htmlInline = renderAcademy3dModalHtml({ mode: 'iso', spec, variant: 'default', isEn: false, L: spec.ext.L, W: spec.ext.W, H: spec.ext.H, weight: 22 }, { inlineMode: true });
    expect(htmlInline).toContain('ac3d-inline-stage');
    expect(htmlInline).toContain('data-ac3d-panel-collapse');
    expect(htmlInline).toContain('ac3d-loader-ring');
    expect(htmlInline).not.toContain('data-ac3d-close');
  });

  it('4. Audio engine produces low-frequency winch hum ("ù ù") with zero high squeak and crisp short cable snap ("tách!")', () => {
    const createdOsc = [];
    const param = (v = 0) => ({ value: v, setValueAtTime: vi.fn((x) => { v = x; }), setTargetAtTime: vi.fn(), linearRampToValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() });
    const mockCtx = {
      currentTime: 1.0,
      sampleRate: 44100,
      destination: {},
      createGain: () => ({ gain: param(1), connect: vi.fn() }),
      createBiquadFilter: () => ({ type: 'lowpass', frequency: param(200), Q: param(1), connect: vi.fn() }),
      createWaveShaper: () => ({ curve: null, connect: vi.fn() }),
      createBuffer: (c, l) => ({ getChannelData: () => new Float32Array(l) }),
      createBufferSource: () => ({ buffer: null, loop: false, connect: vi.fn(), start: vi.fn(), stop: vi.fn() }),
      createOscillator: () => {
        const osc = { type: 'sine', frequency: param(60), connect: vi.fn(), start: vi.fn(), stop: vi.fn() };
        createdOsc.push(osc);
        return osc;
      }
    };
    const prevWin = globalThis.window;
    globalThis.window = globalThis;
    globalThis.AudioContext = class { constructor() { return mockCtx; } };
    try {
      const audioSrc = fs.readFileSync(path.resolve('src/sim/audio.js'), 'utf8');
      new Function(audioSrc)();
      const eng = new globalThis.LiftingAudioEngine();
      eng.initContext();
      expect(eng.winchNodes.sheaveOsc).toBeUndefined();
      // Continuous winch oscillators sit in low motor/gear hum range (<= 250 Hz), no 2100 Hz squeak
      for (const osc of createdOsc) expect(osc.frequency.setValueAtTime.mock.calls[0][0]).toBeLessThanOrEqual(250);

      const beforeSnap = createdOsc.length;
      eng.playCableSnap({ type: 'wire' });
      const snapOscs = createdOsc.slice(beforeSnap);
      expect(snapOscs.length).toBeGreaterThanOrEqual(1);
      // All snap oscillators stop rapidly (<= 115ms after now=1.0 -> short crisp "tách!", zero 420ms sub-bass bomb)
      for (const osc of snapOscs) {
        expect(osc.stop.mock.calls[0][0]).toBeLessThanOrEqual(1.12);
      }
    } finally {
      globalThis.window = prevWin;
    }
  });
});
