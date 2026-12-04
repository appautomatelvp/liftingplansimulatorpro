// @purpose: Lõi tính toán thuần SI cho Lộ trình nâng hạ A → Waypoints → B, nội suy S-Curve mượt và xoay hướng kiện hàng (Target Yaw)

export const DEFAULT_MISSION_PRESETS = Object.freeze([
  {
    id: 'quay_to_hatch',
    titleVi: 'Rơ-moóc cầu cảng A → Hầm tàu B (Xoay 90°)',
    titleEn: 'Quay Trailer A → Ship Hatch B (90° Yaw)',
    waypoints: [
      { id: 'A', label: 'A: Pickup Trailer', x: -6.0, y: 11.5, z: 0.0, yawDeg: 0, dwellSec: 0.6 },
      { id: 'W1', label: 'W1: Lift Clear Hatch', x: -6.0, y: 16.5, z: 0.0, yawDeg: 0, dwellSec: 0.4 },
      { id: 'W2', label: 'W2: Transit & Rotate 90°', x: 6.0, y: 16.5, z: 2.0, yawDeg: 90, dwellSec: 0.5 },
      { id: 'B', label: 'B: Land in Hatch Hold', x: 6.0, y: 12.0, z: 2.0, yawDeg: 90, dwellSec: 0.6 }
    ]
  },
  {
    id: 'yard_to_spmt',
    titleVi: 'Bãi tập kết A → Rơ-moóc SPMT B (Xoay 45°)',
    titleEn: 'Yard Pad A → SPMT Trailer B (45° Yaw)',
    waypoints: [
      { id: 'A', label: 'A: Yard Pick', x: -5.0, y: 11.5, z: -3.0, yawDeg: 0, dwellSec: 0.5 },
      { id: 'W1', label: 'W1: Clear Height', x: -5.0, y: 15.5, z: -3.0, yawDeg: 0, dwellSec: 0.3 },
      { id: 'W2', label: 'W2: Align Over SPMT', x: 5.0, y: 15.5, z: 3.0, yawDeg: 45, dwellSec: 0.4 },
      { id: 'B', label: 'B: Land on SPMT', x: 5.0, y: 12.2, z: 3.0, yawDeg: 45, dwellSec: 0.5 }
    ]
  },
  {
    id: 'container_hop',
    titleVi: 'Vượt dãy Container 2 tầng (A → B, Xoay 180°)',
    titleEn: 'Hop Over 2-High Container Row (180° Yaw)',
    waypoints: [
      { id: 'A', label: 'A: Start Bay', x: -7.0, y: 11.5, z: 0.0, yawDeg: 0, dwellSec: 0.5 },
      { id: 'W1', label: 'W1: Climb +8m', x: -7.0, y: 18.0, z: 0.0, yawDeg: 0, dwellSec: 0.4 },
      { id: 'W2', label: 'W2: Cross Stack & Turn', x: 7.0, y: 18.0, z: 0.0, yawDeg: 180, dwellSec: 0.4 },
      { id: 'B', label: 'B: Target Bay', x: 7.0, y: 11.5, z: 0.0, yawDeg: 180, dwellSec: 0.5 }
    ]
  }
]);

function smoothstep(u) {
  const t = Math.max(0, Math.min(1, u));
  return t * t * (3 - 2 * t);
}

export function normalizeMissionWaypoints(raw = []) {
  const list = Array.isArray(raw) && raw.length >= 2 ? raw : DEFAULT_MISSION_PRESETS[0].waypoints;
  return list.map((wp, idx) => ({
    id: String(wp?.id || `WP${idx}`),
    label: String(wp?.label || `Point ${idx + 1}`),
    x: Number.isFinite(Number(wp?.x)) ? Number(wp.x) : 0,
    y: Number.isFinite(Number(wp?.y)) ? Math.max(4.0, Math.min(45.0, Number(wp.y))) : 12.0,
    z: Number.isFinite(Number(wp?.z)) ? Number(wp.z) : 0,
    yawDeg: Number.isFinite(Number(wp?.yawDeg)) ? Number(wp.yawDeg) : 0,
    dwellSec: Number.isFinite(Number(wp?.dwellSec)) ? Math.max(0, Math.min(10, Number(wp.dwellSec))) : 0.4
  }));
}

export function buildMissionTimeline(waypoints, { speedMps = 2.2, yawRateDegPerSec = 25.0 } = {}) {
  const pts = normalizeMissionWaypoints(waypoints);
  const spd = Math.max(0.25, Number(speedMps) || 2.2);
  const yawRate = Math.max(5.0, Number(yawRateDegPerSec) || 25.0);

  const segments = [];
  let cursor = 0;

  for (let i = 0; i < pts.length; i++) {
    const cur = pts[i];
    if (cur.dwellSec > 0) {
      segments.push({ kind: 'dwell', from: cur, to: cur, startSec: cursor, endSec: cursor + cur.dwellSec, index: i });
      cursor += cur.dwellSec;
    }
    if (i < pts.length - 1) {
      const nxt = pts[i + 1];
      const dist = Math.hypot(nxt.x - cur.x, nxt.y - cur.y, nxt.z - cur.z);
      const dYaw = Math.abs(nxt.yawDeg - cur.yawDeg);
      const dur = Math.max(0.6, dist / spd, dYaw / yawRate);
      segments.push({ kind: 'move', from: cur, to: nxt, startSec: cursor, endSec: cursor + dur, index: i });
      cursor += dur;
    }
  }
  return { waypoints: pts, segments, totalDurationSec: Math.max(0.1, cursor) };
}

export function sampleMissionAtTime(waypoints, elapsedSec = 0, opts = {}) {
  const tl = buildMissionTimeline(waypoints, opts);
  const t = Math.max(0, Math.min(tl.totalDurationSec, Number(elapsedSec) || 0));
  const seg = tl.segments.find((s) => t >= s.startSec && t <= s.endSec) || tl.segments[tl.segments.length - 1];
  const span = Math.max(1e-6, seg.endSec - seg.startSec);
  const u = seg.kind === 'dwell' ? 0 : smoothstep((t - seg.startSec) / span);

  return {
    x: seg.from.x + (seg.to.x - seg.from.x) * u,
    y: seg.from.y + (seg.to.y - seg.from.y) * u,
    z: seg.from.z + (seg.to.z - seg.from.z) * u,
    yawDeg: seg.from.yawDeg + (seg.to.yawDeg - seg.from.yawDeg) * u,
    elapsedSec: t,
    totalDurationSec: tl.totalDurationSec,
    progressPct: Math.round((t / tl.totalDurationSec) * 1000) / 10,
    activeLabel: seg.kind === 'dwell' ? seg.from.label : `${seg.from.id} → ${seg.to.id}`,
    finished: t >= tl.totalDurationSec - 1e-4
  };
}
