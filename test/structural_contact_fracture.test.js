// @purpose: Golden Test kiểm chứng lõi vật lý tiếp xúc chịu lực & phá hủy chi tiết 3D (ví dụ gương ô tô 0.08t bị cáp ép gãy rơi chạm sàn y=0, lắp ngáng rộng F=0t an toàn)
import { describe, it, expect } from 'vitest';
import {
  buildStructuralFixRecommendation,
  computeCableRadialContactForce,
  computeRigidImpactForce,
  evaluatePartStructuralStress,
  normalizeStructuralSpec,
  stepFracturedDebrisBody
} from '../src/core/StructuralContactEngine.js';

describe('StructuralContactEngine — Real 3D Contact Crush & Fracture Physics (SI)', () => {
  it('calculates F = 2*T*sin(theta/2) accurately and fractures a 0.08t car mirror when a 2.5t sling bends 15 deg over it', () => {
    const mirror = normalizeStructuralSpec({
      partId: 'car_mirror_L', labelVi: 'Gương chiếu hậu trái', labelEn: 'Left Side Mirror',
      grade: 'fragile', breakForceT: 0.08, mode: 'detach', massKg: 2.5
    });

    // Cable tension T = 2.5 t bending 15 degrees over mirror -> F = 2 * 2.5 * sin(7.5 deg) ≈ 0.6526 t >> 0.08 t!
    const contact = computeCableRadialContactForce({ tensionT: 2.5, bendAngleRad: (15 * Math.PI) / 180 });
    expect(contact.forceT).toBeCloseTo(0.6526, 3);
    expect(contact.forceKN).toBeCloseTo(6.40, 1);

    const evalRes = evaluatePartStructuralStress({ spec: mirror, contactForceT: contact.forceT });
    expect(evalRes.state).toBe('fractured');
    expect(evalRes.utilizationPct).toBeGreaterThan(800);

    // With a wide Spreader Bar clearing the mirror -> F = 0 t -> safe!
    const clearEval = evaluatePartStructuralStress({ spec: mirror, contactForceT: 0 });
    expect(clearEval.state).toBe('safe');
    expect(clearEval.utilizationPct).toBe(0);

    const rec = buildStructuralFixRecommendation({ part: mirror, sourceType: 'cable', lang: 'vi' });
    expect(rec).toContain('Gương chiếu hậu trái');
  });

  it('triggers elastic bending warning between 60% and 99% and computes rigid beam impact force', () => {
    const fin = normalizeStructuralSpec({ partId: 'rad_fin', grade: 'thin_shell', breakForceT: 1.0, mode: 'crush' });
    const warn = evaluatePartStructuralStress({ spec: fin, contactForceT: 0.75 });
    expect(warn.state).toBe('warning');
    expect(warn.bendRatio).toBeGreaterThan(0.3);

    // 1.2t spreader beam lowering at 0.4 m/s onto fragile bushing (0.25t) -> F = 1.2*9.81 + 1.2*0.4/0.08 = 17.77 kN (~1.81t)
    const impact = computeRigidImpactForce({ massT: 1.2, closingSpeedMps: 0.4, contactDurationS: 0.08 });
    expect(impact.forceT).toBeCloseTo(1.8116, 2);
    const bushing = normalizeStructuralSpec({ partId: 'bushing_1', grade: 'fragile', breakForceT: 0.25 });
    expect(evaluatePartStructuralStress({ spec: bushing, contactForceT: impact.forceT }).state).toBe('fractured');
  });

  it('simulates a detached car mirror falling under 9.81 m/s² gravity, bouncing on y=0 and coming to rest', () => {
    let debris = {
      id: 'car_mirror_L',
      pos: { x: 0.5, y: 1.35, z: 1.05 },
      vel: { x: 0.4, y: 0.2, z: 1.1 },
      rot: { x: 0, y: 0, z: 0 },
      omega: { x: 4.0, y: 1.5, z: -3.2 },
      halfExtentY: 0.06,
      resting: false
    };
    for (let step = 0; step < 300; step++) {
      debris = stepFracturedDebrisBody(debris, 1 / 60, 0);
    }
    expect(debris.pos.y).toBeCloseTo(0.06, 3);
    expect(debris.pos.z).toBeGreaterThan(1.1);
    expect(debris.resting).toBe(true);
  });
});
