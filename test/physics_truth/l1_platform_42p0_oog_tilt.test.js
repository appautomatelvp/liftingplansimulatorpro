// @purpose: Tầng L1 Physics Truth — Kiểm chứng Platform Container 42P0 × Kiện hàng OOG dưới tải nghiêng lệch tâm & gió giật 19.2 m/s (0 xuyên Base_Frame_Mesh <= 12.0 mm, 0 NaN)
import { describe, it, expect } from 'vitest';
import { TwoWayCableCoupler } from '../../src/rigging/TwoWayCableCoupler.js';
import { mountSafeOogLashingJoint } from '../../src/rigging/UnifiedOogAndBeamSync.js';
import { configureIndustrialRigidContactSolver } from '../../src/core/ProductionColliderBuilder.js';
import {
  FIXED_DT, createHeadlessBridge, stepFrames, computeCompoundPairMaxPenMm
} from './helpers/truth_harness.js';

describe('L1 — Platform Container 42P0 × OOG Payload under Eccentric Tilt & Storm Wind', () => {
  it('42P0 Base_Frame_Mesh × cargo_oog (with dunnage/lashing skid envelope) stays <= 12.0mm under eccentric hoist & wind gust', async () => {
    const bridge = await createHeadlessBridge();
    try {
      configureIndustrialRigidContactSolver(bridge);
      const L = 12.192, W = 2.438, H = 0.648, deckTopLocalY = 0.324;
      const dunnageH = 0.120, oogL = 8.78, oogW = 2.08, oogH = 1.95;
      const cargo = {
        shape: 'box', cargoType: 'platform', L, W, H, massKg: 5700,
        deckThickness: H, deckTopLocalY, pos: { x: 0, y: 2.2, z: 0 },
        cogLocal: { x: -0.40, y: 0, z: 0.08 }
      };
      const oogPayload = {
        massKg: 18300, L: oogL, W: oogW, H: oogH,
        localCenter: { x: 0, y: deckTopLocalY + dunnageH + oogH * 0.5, z: 0 },
        lashSecured: true,
        lashingBreakForceN: 18300 * 9.81 * 0.45
      };

      bridge.buildRiggingChain({
        hookPos: { x: 0, y: 11.2, z: 0 },
        cargo,
        oogPayload: { ...oogPayload, lashSecured: false },
        beam: { id: 'spreader_beam', type: 'container_spreader', L: 12.192, W: 2.438, H: 0.68, massKg: 9800, pos: { x: 0, y: 7.4, z: 0 } },
        skipHookCollider: true,
        floorY: 0
      });
      const jointId = mountSafeOogLashingJoint(bridge, oogPayload, { deckTopLocalY });
      expect(jointId).toBe('joint_oog_lashing');

      const coupler = new TwoWayCableCoupler(bridge);
      const corners = [
        [5.9925, 1.1295], [5.9925, -1.1295], [-5.9925, 1.1295], [-5.9925, -1.1295]
      ];
      corners.forEach(([cx, cz], idx) => {
        const upA = { x: 0, y: -0.25, z: 0 }, upB = { x: cx * 0.85, y: 0.34, z: cz };
        const wUpA = bridge.localToWorld('hook_block', upA), wUpB = bridge.localToWorld('spreader_beam', upB);
        coupler.registerCableLink({ id: `upper_${idx}`, bodyA: 'hook_block', localAnchorA: upA, bodyB: 'spreader_beam', localAnchorB: upB, restLengthM: Math.hypot(wUpB.x - wUpA.x, wUpB.y - wUpA.y, wUpB.z - wUpA.z) });

        const legA = { x: cx, y: -0.34, z: cz }, legB = { x: cx, y: deckTopLocalY, z: cz };
        const wLegA = bridge.localToWorld('spreader_beam', legA), wLegB = bridge.localToWorld('cargo', legB);
        coupler.registerCableLink({ id: `leg_${idx}`, bodyA: 'spreader_beam', localAnchorA: legA, bodyB: 'cargo', localAnchorB: legB, restLengthM: Math.hypot(wLegB.x - wLegA.x, wLegB.y - wLegA.y, wLegB.z - wLegA.z) });
      });

      bridge.setHoistTarget({ x: 0, y: 13.6, z: 0 }, { maxStepM: 0.04 });
      const cargoCols = bridge.bodyMeta.get('cargo').colliders;
      const oogCols = bridge.bodyMeta.get('oog_payload').colliders;
      expect(oogCols.some((c) => c.name === 'oog_base_skid')).toBe(true);

      // Visual envelope of cargo_oog including lower dRing/lashing hardware down to deckTopLocalY + 2mm
      const oogVisualEnvelope = [{
        type: 'box', hx: oogL * 0.5, hy: (oogH + dunnageH - 0.002) * 0.5, hz: oogW * 0.5,
        offset: { x: 0, y: -(dunnageH - 0.002) * 0.5, z: 0 }
      }];

      let maxColPenMm = 0, maxVisualPenMm = 0;
      stepFrames(bridge, 300, FIXED_DT, (f) => {
        const gustFz = 9800 * Math.sin(f * 0.08);
        const oTf0 = bridge.getTransform('oog_payload');
        bridge.backend.applyImpulseAtPoint('oog_payload', { x: 2400 * FIXED_DT, y: -1800 * FIXED_DT, z: gustFz * FIXED_DT }, oTf0.position);
        const cTf = bridge.getTransform('cargo'), oTf = bridge.getTransform('oog_payload');
        expect(Number.isFinite(cTf.position.y) && Number.isFinite(oTf.position.y)).toBe(true);
        maxColPenMm = Math.max(maxColPenMm, computeCompoundPairMaxPenMm(cargoCols, cTf, oogCols, oTf));
        maxVisualPenMm = Math.max(maxVisualPenMm, computeCompoundPairMaxPenMm(cargoCols, cTf, oogVisualEnvelope, oTf));
      });

      expect(maxColPenMm).toBeLessThanOrEqual(12.0);
      expect(maxVisualPenMm).toBeLessThanOrEqual(12.0);
    } finally { bridge.dispose(); }
  });
});
