// @purpose: Lõi vật lý thuần SI tính lực ép tiếp xúc cáp/dầm/sàn lên từng chi tiết nhô ra (F = 2·T·sin(θ/2), F_impact = m·g + m·Δv/Δt), đánh giá 3 ngưỡng an toàn/cong-móp/gãy-rời và sinh gợi ý khắc phục kỹ thuật (Vùng cách ly vật lý — không DOM/Three.js)
import { computeAerodynamicDragAndFlutter } from './AerodynamicDragAndHoistInertiaSolver.js';
export const GRAVITY_MPS2 = 9.81;

export const STRUCTURAL_GRADES = Object.freeze({
  fragile: {
    id: 'fragile',
    labelVi: 'Chi tiết dễ gãy (Gương/Sứ/Kính)',
    labelEn: 'Fragile Part (Mirror/Bushing/Glass)',
    defaultBreakForceT: 0.12,
    minBreakT: 0.02,
    maxBreakT: 0.5,
    defaultMode: 'detach'
  },
  thin_shell: {
    id: 'thin_shell',
    labelVi: 'Vỏ mỏng dễ móp (Cánh tản nhiệt/Tôn/Nóc)',
    labelEn: 'Thin Shell (Fins/Roof/Sheet)',
    defaultBreakForceT: 1.2,
    minBreakT: 0.3,
    maxBreakT: 5.0,
    defaultMode: 'crush'
  },
  medium_frame: {
    id: 'medium_frame',
    labelVi: 'Khung phụ (Cản xe/Thanh giằng)',
    labelEn: 'Secondary Frame (Bumper/Rail)',
    defaultBreakForceT: 5.0,
    minBreakT: 1.5,
    maxBreakT: 15.0,
    defaultMode: 'crush'
  },
  structural: {
    id: 'structural',
    labelVi: 'Kết cấu chịu lực chính (Sắt-xi/Thép I)',
    labelEn: 'Primary Structural (Chassis/Skid)',
    defaultBreakForceT: 60.0,
    minBreakT: 15.0,
    maxBreakT: 500.0,
    defaultMode: 'none'
  }
});

export function normalizeStructuralSpec(raw) {
  const gradeKey = STRUCTURAL_GRADES[raw?.grade] ? raw.grade : 'structural';
  const preset = STRUCTURAL_GRADES[gradeKey];
  const rawForce = Number(raw?.breakForceT);
  const breakForceT = Number.isFinite(rawForce) && rawForce > 0
    ? +Math.max(0.02, Math.min(500, rawForce)).toFixed(3)
    : preset.defaultBreakForceT;
  const mode = ['detach', 'crush', 'none'].includes(raw?.mode) ? raw.mode : preset.defaultMode;
  return {
    partId: String(raw?.partId || 'part').slice(0, 48),
    labelVi: String(raw?.labelVi || raw?.label || 'Chi tiết kết cấu').slice(0, 64),
    labelEn: String(raw?.labelEn || raw?.label || 'Structural Part').slice(0, 64),
    grade: gradeKey,
    breakForceT,
    mode,
    massKg: Math.max(0.5, Math.min(5000, Number(raw?.massKg) || (gradeKey === 'fragile' ? 4 : 45)))
  };
}

/**
 * Radial contact/crushing force (in Tonnes-force and kN) exerted by a cable with
 * tension `tensionT` (tonnes) deflecting by angle `bendAngleRad` over a protruding part.
 * Pure static equilibrium: F = 2 * T * sin(theta / 2).
 * Even small glancing snag / side-rub contact exerts minimum transverse pinch factor when grazing.
 */
export function computeCableRadialContactForce({ tensionT = 0, bendAngleRad = 0, penetrationM = 0 } = {}) {
  const T = Math.max(0, Number(tensionT) || 0);
  if (T <= 0.001) return { forceT: 0, forceKN: 0, bendDeg: 0 };
  const theta = Math.max(0, Math.min(Math.PI, Number(bendAngleRad) || 0));
  const sinTerm = Math.sin(theta * 0.5);
  // Real penetration/pinch over an edge introduces a finite wrap angle even before full wrap settles
  const penBoost = penetrationM > 0.005 ? Math.min(0.45, penetrationM * 2.2) : 0;
  const effSin = Math.min(1.0, Math.max(sinTerm, penBoost));
  const forceT = +(2 * T * effSin).toFixed(4);
  const forceKN = +(forceT * GRAVITY_MPS2).toFixed(2);
  return { forceT, forceKN, bendDeg: +((theta * 180) / Math.PI).toFixed(1) };
}

/**
 * Impact & bearing force (in Tonnes-force and kN) from a rigid beam/hardware resting on
 * or striking a protruding part with mass `massT` (tonnes) and closing speed `closingSpeedMps`.
 */
export function computeRigidImpactForce({ massT = 0, closingSpeedMps = 0, contactDurationS = 0.08 } = {}) {
  const mT = Math.max(0, Number(massT) || 0);
  if (mT <= 0) return { forceT: 0, forceKN: 0 };
  const v = Math.max(0, Number(closingSpeedMps) || 0);
  const dt = Math.max(0.02, Number(contactDurationS) || 0.08);
  // F = m*g + m*dv/dt (in kN when m in tonnes), divide by g to express in tonnes-force
  const forceKN = mT * GRAVITY_MPS2 + (mT * v) / dt;
  const forceT = +(forceKN / GRAVITY_MPS2).toFixed(4);
  return { forceT, forceKN: +forceKN.toFixed(2) };
}

/**
 * Evaluates structural damage state of a sub-part under applied contact force.
 * Returns 'safe' (ratio < 0.6), 'warning' (0.6 <= ratio < 1.0), or 'fractured' (ratio >= 1.0).
 */
export function evaluatePartStructuralStress({ spec, contactForceT = 0 } = {}) {
  const norm = normalizeStructuralSpec(spec);
  const forceT = Math.max(0, Number(contactForceT) || 0);
  const ratio = norm.breakForceT > 0 ? forceT / norm.breakForceT : 0;
  let state = 'safe';
  if (norm.mode !== 'none' && ratio >= 1.0) state = 'fractured';
  else if (norm.mode !== 'none' && ratio >= 0.6) state = 'warning';
  return {
    partId: norm.partId,
    grade: norm.grade,
    mode: norm.mode,
    contactForceT: +forceT.toFixed(3),
    contactForceKN: +(forceT * GRAVITY_MPS2).toFixed(2),
    breakForceT: norm.breakForceT,
    utilizationPct: Math.round(ratio * 100),
    state,
    bendRatio: state === 'safe' ? 0 : Math.min(1, (ratio - 0.6) / 0.4)
  };
}

/**
 * Generates an actionable engineering mitigation recommendation for a damaged/stressed part.
 */
export function buildStructuralFixRecommendation({ part, sourceType = 'cable', lang = 'vi' } = {}) {
  const vi = lang !== 'en';
  const name = vi ? (part?.labelVi || 'chi tiết nhô ra') : (part?.labelEn || 'protruding part');
  if (sourceType === 'beam') {
    return vi
      ? `Nâng cao chiều dài cáp dưới hoặc đổi sang dầm chữ H / ngáng rộng hơn để tránh đè lên ${name}.`
      : `Increase lower sling clearance or switch to a wider spreader/H-beam to clear ${name}.`;
  }
  if (sourceType === 'ground') {
    return vi
      ? `Kê thêm đà gỗ cao hơn hoặc cân bằng góc nghiêng trước khi hạ để tránh đập ${name} xuống sàn.`
      : `Add taller dunnage sleepers or level cargo trim before set-down to protect ${name}.`;
  }
  return vi
    ? `Lắp dầm ngáng Spreader rộng hơn kiện hoặc dịch điểm móc ra ngoài / bọc đệm góc để tách dây cáp khỏi ${name}.`
    : `Use a wider Spreader Bar, move lifting lugs outward, or install corner softeners to keep slings clear of ${name}.`;
}

/**
 * Pure SI 6-DOF rigid debris step (single fixed timestep under gravity, angular tumble,
 * and ground bounce + Coulomb friction rest on y = floorY).
 */
export function stepFracturedDebrisBody(body, dt = 1 / 60, floorY = 0) {
  const g = GRAVITY_MPS2;
  const r = Math.max(0.04, Number(body.halfExtentY) || 0.08);
  const next = {
    ...body,
    pos: { ...body.pos },
    vel: { ...body.vel },
    rot: { ...body.rot },
    omega: { ...body.omega },
    resting: Boolean(body.resting)
  };
  if (next.resting) return next;

  next.vel.y -= g * dt;
  const aero = computeAerodynamicDragAndFlutter({
    massKg: Number(body.massKg) || 12,
    L: Number(body.dimsM?.L) || 1.2,
    W: Number(body.dimsM?.W) || 0.3,
    H: Number(body.dimsM?.H) || Math.max(0.04, r * 2),
    linvel: next.vel,
    angvel: next.omega
  });
  const mInv = 1 / Math.max(0.5, Number(body.massKg) || 12);
  next.vel.x += aero.force.x * mInv * dt;
  next.vel.y += aero.force.y * mInv * dt;
  next.vel.z += aero.force.z * mInv * dt;
  next.omega.x += aero.torque.x * mInv * dt;
  next.omega.z += aero.torque.z * mInv * dt;
  next.pos.x += next.vel.x * dt;
  next.pos.y += next.vel.y * dt;
  next.pos.z += next.vel.z * dt;
  next.rot.x += next.omega.x * dt;
  next.rot.y += next.omega.y * dt;
  next.rot.z += next.omega.z * dt;

  const minCenterY = floorY + r;
  if (next.pos.y <= minCenterY) {
    next.pos.y = minCenterY;
    if (next.vel.y < -0.35) {
      next.vel.y = -next.vel.y * 0.32; // damped real impact bounce
      next.vel.x *= 0.68;
      next.vel.z *= 0.68;
      next.omega.x *= 0.65;
      next.omega.y *= 0.65;
      next.omega.z *= 0.65;
    } else {
      next.vel.y = 0;
      const fric = Math.max(0, 1 - 6.5 * dt);
      next.vel.x *= fric;
      next.vel.z *= fric;
      next.omega.x *= fric;
      next.omega.y *= fric;
      next.omega.z *= fric;
      const speedSq = next.vel.x ** 2 + next.vel.z ** 2 + next.omega.x ** 2 + next.omega.z ** 2;
      if (speedSq < 0.002) {
        next.vel.x = next.vel.y = next.vel.z = 0;
        next.omega.x = next.omega.y = next.omega.z = 0;
        next.resting = true;
      }
    }
  }
  return next;
}
