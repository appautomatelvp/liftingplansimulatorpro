// @purpose: Golden Test kiểm chứng Lộ trình A→B (S-Curve + Target Yaw), An toàn Dây mồi Tagline (Line of Fire) & Khoảng hở Vật cản Hàng hải
import { describe, it, expect } from 'vitest';
import {
  DEFAULT_MISSION_PRESETS,
  buildMissionTimeline,
  sampleMissionAtTime
} from '../src/core/LiftMissionEngine.js';
import {
  PORT_OBSTACLE_PRESETS,
  evaluateTaglineSafety,
  computeMinObstacleClearance
} from '../src/core/TaglineAndObstacleEngine.js';

describe('LiftMissionEngine (A → Waypoints → B + Target Yaw)', () => {
  it('samples exact start point A, smooth transit with yaw rotation, and final landing B', () => {
    const wps = DEFAULT_MISSION_PRESETS[0].waypoints;
    const tl = buildMissionTimeline(wps, { speedMps: 2.0, yawRateDegPerSec: 30 });
    expect(tl.totalDurationSec).toBeGreaterThan(5);

    const start = sampleMissionAtTime(wps, 0);
    expect(start.x).toBeCloseTo(wps[0].x, 3);
    expect(start.yawDeg).toBeCloseTo(0, 3);
    expect(start.progressPct).toBe(0);
    expect(start.finished).toBe(false);

    const mid = sampleMissionAtTime(wps, tl.totalDurationSec * 0.55);
    expect(mid.progressPct).toBeGreaterThan(40);
    expect(mid.progressPct).toBeLessThan(70);

    const end = sampleMissionAtTime(wps, tl.totalDurationSec + 5);
    const lastWp = wps[wps.length - 1];
    expect(end.x).toBeCloseTo(lastWp.x, 3);
    expect(end.z).toBeCloseTo(lastWp.z, 3);
    expect(end.yawDeg).toBeCloseTo(lastWp.yawDeg, 3);
    expect(end.finished).toBe(true);
    expect(end.progressPct).toBe(100);
  });
});

describe('TaglineAndObstacleEngine (Line of Fire & Marine Obstacles)', () => {
  it('flags LINE_OF_FIRE when handler stands inside Drop Zone or angle > 45 deg, and damps sway with 2 taglines', () => {
    const safe = evaluateTaglineSafety({ cargoAttachY: 2.5, cargoRadiusM: 2.5, handlerDistM: 8.5, taglineCount: 2 });
    expect(safe.status).toBe('SAFE');
    expect(safe.angleDeg).toBeLessThanOrEqual(35);
    expect(safe.swayDampingFactor).toBeLessThan(0.3);

    const danger = evaluateTaglineSafety({ cargoAttachY: 4.0, cargoRadiusM: 3.0, handlerDistM: 3.2, taglineCount: 1 });
    expect(danger.status).toBe('LINE_OF_FIRE');
    expect(danger.warnings.some((w) => w.code === 'HANDLER_IN_DROP_ZONE')).toBe(true);
    expect(danger.warnings.some((w) => w.code === 'TAGLINE_TOO_STEEP')).toBe(true);
  });

  it('computes 3D AABB minimum clearance against Marine & Port Obstacles (SAFE / TIGHT / COLLISION)', () => {
    const hatch = PORT_OBSTACLE_PRESETS.find((o) => o.id === 'hatch_coaming');
    expect(hatch).toBeDefined();

    const safe = computeMinObstacleClearance({
      cargoPos: { x: -6.0, y: 5.5, z: 0 },
      cargoSize: { x: 4.0, y: 2.4, z: 2.4 },
      obstacles: [hatch]
    });
    expect(safe.status).toBe('SAFE');
    expect(safe.minClearanceM).toBeGreaterThan(1.0);

    const tight = computeMinObstacleClearance({
      cargoPos: { x: 0, y: 4.2, z: 0 },
      cargoSize: { x: 4.0, y: 2.4, z: 2.4 },
      obstacles: [hatch]
    });
    expect(tight.status).toBe('TIGHT');
    expect(tight.minClearanceM).toBeGreaterThanOrEqual(0);
    expect(tight.minClearanceM).toBeLessThan(0.5);

    const hit = computeMinObstacleClearance({
      cargoPos: { x: 0, y: 2.0, z: 0 },
      cargoSize: { x: 4.0, y: 2.4, z: 2.4 },
      obstacles: [hatch]
    });
    expect(hit.status).toBe('COLLISION');
    expect(hit.minClearanceM).toBeLessThan(0);
  });
});
