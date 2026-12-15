// @purpose: Đồng bộ ma sát Khô/Mưa ướt (MaterialFrictionMatrix) và lực ghìm dây mồi Tagline đơn phương vào vòng lặp kéo/hạ thường normal_hoist

import { getContactFriction } from '../core/MaterialFrictionMatrix.js';
import { computeTaglineRestoringForceN } from './RealHitchAndGear3D.js';

/**
 * Resolves live dry/wet contact friction coefficient (mu) for normal_hoist XPBD ground contacts.
 * @param {object} state
 * @param {object} [phy]
 * @returns {number}
 */
export function resolveNormalHoistFriction(state, phy) {
  const rainMmH = Number(
    phy?.liveRainMmH ?? state?.weather?.rainMmH ?? (state?.weather?.rain ? 18 : 0)
  );
  const surfaceMat = (state?.dunnageQty || 0) > 0
    ? 'wood'
    : (state?.siteSurface || (state?.groundId === 'soil' ? 'soil' : 'concrete'));
  const cargoMat = state?.cargoMaterialClass || 'forged_steel';
  const res = getContactFriction(cargoMat, surfaceMat, { rainMmH });
  if (phy) phy._liveContactFriction = res;
  const mu = Number(res?.mu);
  return Math.max(0.06, Math.min(0.85, Number.isFinite(mu) ? mu : 0.4));
}

/**
 * Applies unilateral restoring pull & gentle horizontal sway damping from active Tagline(s)
 * onto airborne cargo in normal_hoist mode (zero push when slack).
 * @param {object} params
 * @returns {{ applied: boolean, tensionN: number }}
 */
export function applyNormalHoistTaglineImpulse({ state, phy, dt, invMass, vCom } = {}) {
  if (!state || !phy || !vCom || !(dt > 0) || !(invMass > 0)) {
    return { applied: false, tensionN: 0 };
  }
  const count = Number(state.taglineCount ?? phy.taglineConfig?.taglineCount ?? 0);
  if (count <= 0 || (phy.groundClearance || 0) <= 0.08) {
    phy.taglineTensionN = 0;
    return { applied: false, tensionN: 0 };
  }
  const handlerDistM = Math.max(1.5, Number(state.taglineHandlerDistM ?? phy.taglineConfig?.handlerDistM ?? 8.0));
  const restLengthM = Math.max(2.0, handlerDistM - 0.6);
  const cx = Number(phy.cargoPos?.x) || 0;
  const cy = Math.max(0.5, (Number(phy.cargoPos?.y) || 1.5) - 0.4);
  const cz = Number(phy.cargoPos?.z) || 0;
  const halfL = (Number(state.L) || 6.0) * 0.46;
  const ox0 = Number(phy.taglineOrigin?.x) || 0;
  const oz0 = Number(phy.taglineOrigin?.z) || 0;

  const sides = count >= 2 ? [1, -1] : [1];
  let totalTensionN = 0;
  for (let i = 0; i < sides.length; i++) {
    const dir = sides[i];
    const anchorWorld = { x: cx + dir * halfL, y: cy, z: cz };
    const operatorWorld = { x: ox0 + dir * handlerDistM, y: 1.1, z: oz0 + dir * 1.4 };
    const f = computeTaglineRestoringForceN({ anchorWorld, operatorWorld, restLengthM });
    if (f.taut) {
      vCom.x += f.fx * dt * invMass;
      vCom.z += f.fz * dt * invMass;
      totalTensionN += f.tensionN;
    }
  }

  const dampRate = count >= 2 ? 0.45 : 0.25;
  const damp = Math.exp(-dt * dampRate);
  vCom.x *= damp;
  vCom.z *= damp;

  phy.taglineTensionN = totalTensionN;
  return { applied: totalTensionN > 0, tensionN: totalTensionN };
}
