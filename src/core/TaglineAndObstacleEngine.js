// @purpose: Lõi vật lý & an toàn thuần SI cho Dây mồi (Tagline), Vùng nguy hiểm (Line of Fire / Drop Zone) và Khoảng hở Vật cản Hàng hải

export const PORT_OBSTACLE_PRESETS = Object.freeze([
  {
    id: 'hatch_coaming',
    titleVi: 'Thành miệng hầm tàu (Hatch Coaming)',
    titleEn: 'Ship Hatch Coaming Wall',
    colorHex: 0xd97706,
    center: { x: 0.0, y: 1.4, z: 0.0 },
    size: { x: 1.4, y: 2.8, z: 14.0 }
  },
  {
    id: 'spmt_trailer',
    titleVi: 'Rơ-moóc lùn / Sàn SPMT',
    titleEn: 'Low-Bed / SPMT Trailer Deck',
    colorHex: 0x0284c7,
    center: { x: 5.0, y: 0.7, z: 3.0 },
    size: { x: 13.5, y: 1.4, z: 2.8 }
  },
  {
    id: 'container_stack',
    titleVi: 'Dãy Container xếp 2 tầng',
    titleEn: '2-High Container Stack Row',
    colorHex: 0xb91c1c,
    center: { x: 0.0, y: 2.6, z: 0.0 },
    size: { x: 2.6, y: 5.2, z: 12.2 }
  },
  {
    id: 'quay_wall_edge',
    titleVi: 'Mép cầu cảng / Bờ kè (Quay Coping)',
    titleEn: 'Quay Wall Coping Edge',
    colorHex: 0x475569,
    center: { x: -9.0, y: 0.6, z: 0.0 },
    size: { x: 1.6, y: 1.2, z: 18.0 }
  }
]);

/**
 * Evaluates Tagline geometry, pendulum sway damping, Drop Zone radius, and Line-of-Fire safety.
 */
export function evaluateTaglineSafety({
  cargoAttachY = 3.0,
  cargoRadiusM = 3.0,
  handlerDistM = 7.0,
  taglineCount = 2,
  windSpeedMps = 6.0
} = {}) {
  const count = Math.max(0, Math.min(2, Math.round(Number(taglineCount) || 0)));
  const attachY = Math.max(0.5, Number(cargoAttachY) || 3.0);
  const rCargo = Math.max(0.8, Number(cargoRadiusM) || 3.0);
  const dropZoneRadiusM = Math.round((rCargo + 1.5 + attachY * 0.25) * 100) / 100;
  const dist = Math.max(1.0, Number(handlerDistM) || 7.0);
  const horizSpan = Math.max(0.5, dist - rCargo * 0.5);
  const angleDeg = Math.round((Math.atan2(attachY, horizSpan) * 180 / Math.PI) * 10) / 10;
  const ropeLengthM = Math.round(Math.hypot(horizSpan, attachY) * 100) / 100;

  // Sway damping multiplier applied to lateral cargo swing velocity
  const swayDampingFactor = count === 2 ? 0.22 : (count === 1 ? 0.42 : 1.0);
  const warnings = [];
  let status = 'SAFE';

  if (count === 0) {
    if ((Number(windSpeedMps) || 0) >= 5.0) {
      status = 'CAUTION';
      warnings.push({
        code: 'NO_TAGLINE_WIND',
        severity: 'CAUTION',
        vi: 'Chưa gắn dây mồi (Tagline) trong điều kiện có gió — kiện hàng dễ xoay lắc tự do.',
        en: 'No tagline attached in windy conditions—suspended cargo may spin or sway freely.'
      });
    }
  } else {
    if (dist < dropZoneRadiusM) {
      status = 'LINE_OF_FIRE';
      warnings.push({
        code: 'HANDLER_IN_DROP_ZONE',
        severity: 'CRITICAL',
        vi: `🚨 VÙNG NGUY HIỂM: Người cầm dây đứng cách tâm ${dist.toFixed(1)} m (< bán kính Vùng rơi ${dropZoneRadiusM.toFixed(1)} m)! Phải lùi ra ngoài ngay.`,
        en: `🚨 LINE OF FIRE: Tagline handler at ${dist.toFixed(1)} m is inside the ${dropZoneRadiusM.toFixed(1)} m Drop Zone! Step back immediately.`
      });
    }
    if (angleDeg > 45.0) {
      status = 'LINE_OF_FIRE';
      warnings.push({
        code: 'TAGLINE_TOO_STEEP',
        severity: 'CRITICAL',
        vi: `🚨 Góc dây mồi quá dốc (${angleDeg.toFixed(1)}° > 45°) — nguy cơ kẹt tay/kéo vào vùng rơi. Cần dây dài hơn.`,
        en: `🚨 Tagline angle too steep (${angleDeg.toFixed(1)}° > 45°)—increase tagline length to stay outside Drop Zone.`
      });
    } else if (angleDeg > 35.0 && status === 'SAFE') {
      status = 'CAUTION';
      warnings.push({
        code: 'TAGLINE_STEEP_WARN',
        severity: 'CAUTION',
        vi: `Góc dây mồi ${angleDeg.toFixed(1)}° (gần ngưỡng 45°) — nên lùi thêm để giữ lực điều hướng ngang êm.`,
        en: `Tagline angle ${angleDeg.toFixed(1)}° approaches 45° limit—step back for better horizontal control.`
      });
    }
  }

  return {
    taglineCount: count,
    handlerDistM: dist,
    dropZoneRadiusM,
    angleDeg,
    ropeLengthM,
    swayDampingFactor,
    status,
    warnings
  };
}

/**
 * Computes minimum 3D AABB clearance (m) between cargo and all active marine/port obstacles.
 */
export function computeMinObstacleClearance({
  cargoPos = { x: 0, y: 2.0, z: 0 },
  cargoSize = { x: 6.0, y: 2.6, z: 2.4 },
  obstacles = []
} = {}) {
  const list = Array.isArray(obstacles) ? obstacles : [];
  if (!list.length) {
    return { minClearanceM: Infinity, nearestId: null, status: 'CLEAR' };
  }

  const cHx = (Number(cargoSize?.x) || 6) * 0.5;
  const cHy = (Number(cargoSize?.y) || 2.6) * 0.5;
  const cHz = (Number(cargoSize?.z) || 2.4) * 0.5;
  const cx = Number(cargoPos?.x) || 0;
  const cy = Number(cargoPos?.y) || 0;
  const cz = Number(cargoPos?.z) || 0;

  let minClearanceM = Infinity;
  let nearestId = null;

  for (const ob of list) {
    const oHx = (Number(ob?.size?.x) || 1) * 0.5;
    const oHy = (Number(ob?.size?.y) || 1) * 0.5;
    const oHz = (Number(ob?.size?.z) || 1) * 0.5;
    const dx = Math.abs(cx - (Number(ob?.center?.x) || 0)) - (cHx + oHx);
    const dy = Math.abs(cy - (Number(ob?.center?.y) || 0)) - (cHy + oHy);
    const dz = Math.abs(cz - (Number(ob?.center?.z) || 0)) - (cHz + oHz);

    let dist;
    if (dx <= 0 && dy <= 0 && dz <= 0) {
      dist = Math.max(dx, dy, dz); // Negative penetration depth
    } else {
      dist = Math.hypot(Math.max(0, dx), Math.max(0, dy), Math.max(0, dz));
    }
    if (dist < minClearanceM) {
      minClearanceM = dist;
      nearestId = ob.id || 'obstacle';
    }
  }

  const rounded = Math.round(minClearanceM * 100) / 100;
  const status = rounded < 0 ? 'COLLISION' : (rounded < 0.5 ? 'TIGHT' : 'SAFE');
  return { minClearanceM: rounded, nearestId, status };
}
