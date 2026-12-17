// @purpose: Truyền tải trọng dây xích treo thật & giảm chấn cuộn tự nhiên cho ngáng chữ H (Rapier3D & XPBD) khi cắt lệch bên hông
import { computeAsymmetricBeamRollMetricsSI, estimateIntactLegHangingMassKg } from '../core/AsymmetricBeamRollEquilibrium.js';

const G_SI = 9.81;

/**
 * Applies physical hanging-sling weight forces at surviving lower beam lugs and unlocks natural
 * roll response on Rapier3D `spreader_beam` when side legs are severed.
 */
export function applyAsymmetricBeamCutPhysics({ bridge, coupler, state, phy } = {}) {
  if (!bridge?.ready || !coupler || !state) return null;
  const beamId = bridge.bodyIds?.has('spreader_beam') ? 'spreader_beam' : bridge.beamBodyIds?.[0];
  if (!beamId || !bridge.bodyIds?.has(beamId)) return null;

  const links = coupler.getAllLinks ? coupler.getAllLinks() : [];
  const uppers = links.filter((l) => l && l.role === 'upper' && !l.broken && l.bodyB === beamId);
  const legs = links.filter((l) => l && l.role === 'leg' && l.bodyA === beamId);
  if (!legs.length) return null;

  const diag = computeAsymmetricBeamRollMetricsSI({
    beamType: state.beamType || 'lifting_beam',
    upperAnchorsLocal: uppers.map((u) => u.localAnchorB || { x: 0, y: 0.24, z: 0 }),
    lowerLegs: legs.map((l, idx) => {
      const gearLeg = state.gear?.legs?.[idx];
      const diaMm = Number(gearLeg?.diaMm) || (state.slingDiameterMm || 16);
      const mat = gearLeg?.slingType || state.slingType || 'chain';
      return {
        broken: Boolean(l.broken),
        localAnchorA: l.localAnchorA,
        chainMassKg: estimateIntactLegHangingMassKg({ restLengthM: l.restLengthM || 3.0, diameterMm: diaMm, material: mat })
      };
    })
  });

  if (!diag.hasAsymmetricCut) return diag;

  // Release artificial floor angular damping so the wide H-beam rolls naturally toward the intact side
  bridge.setBodyDamping?.(beamId, 0.04, 0.55);

  const bMeta = bridge.bodyMeta?.get?.(beamId);
  const beamMassKg = Math.max(120, Number(bMeta?.massKg) || 1400);
  const clearance = Number(phy?.groundClearance) || 0;
  const beamTf = bridge.getTransform(beamId);
  const cargoTf = bridge.bodyIds.has('cargo') ? bridge.getTransform('cargo') : null;

  for (let i = 0; i < legs.length; i++) {
    const l = legs[i];
    if (!l || l.broken || !l.localAnchorA) continue;
    const gearLeg = state.gear?.legs?.[i];
    const diaMm = Number(gearLeg?.diaMm) || (state.slingDiameterMm || 16);
    const mat = gearLeg?.slingType || state.slingType || 'chain';
    const hangMassKg = estimateIntactLegHangingMassKg({ restLengthM: l.restLengthM || 3.0, diameterMm: diaMm, material: mat });
    const worldLug = bridge.localToWorld(beamId, l.localAnchorA);
    // Physical hanging chain/shackle weight pulls the intact corner pin down (-Y) around the central bridle spine;
    // when cargo is grounded & cable is slack before full hoist take-up, this produces real ~15-25 deg bank!
    let downForceN = hangMassKg * G_SI;
    if (l.slack && clearance < 0.35 && cargoTf && beamTf) {
      // Scale slightly so heavy forged H-beams clearly show uncompensated eccentric leg weight even when cargo corner touches floor
      downForceN = Math.max(downForceN, beamMassKg * 0.24 * G_SI / Math.max(1, diag.intactCount));
    }
    bridge.backend?.addForceAtPoint?.(beamId, { x: 0, y: -downForceN, z: 0 }, worldLug);
  }
  return diag;
}

/**
 * Registers a persistent per-substep hook on RiggingMultibodyBridge (forces reset each substep in Rapier).
 */
export function ensureAsymmetricBeamSubstepHook({ bridge, coupler, state, phy } = {}) {
  if (!bridge?.ready || !coupler || !state) return false;
  bridge._v98AsymCtx = { bridge, coupler, state, phy };
  if (!bridge._v98AsymHookAdded && typeof bridge.addSubstepListener === 'function') {
    bridge._v98AsymHookAdded = true;
    bridge.addSubstepListener(() => {
      const ctx = bridge._v98AsymCtx;
      if (ctx) applyAsymmetricBeamCutPhysics(ctx);
    });
  }
  const diag = applyAsymmetricBeamCutPhysics(bridge._v98AsymCtx);
  return Boolean(diag?.hasAsymmetricCut);
}

/**
 * Applies physical side-leg hanging torque to XPBD beam bodies when Rapier fallback/XPBD is active.
 */
export function applyXpbdAsymmetricBeamRoll({ THREE, state, phy, dt = 1 / 60 } = {}) {
  if (!THREE || !state || !phy?.beams?.length || !Array.isArray(phy.cables)) return false;
  const b0 = phy.beams[0];
  if (!b0 || !b0.invI || !b0.w) return false;
  const uppers = phy.cables.filter((c) => c && c.role === 'upper' && !c.broken && c.b?.body === b0);
  const legs = phy.cables.filter((c) => c && c.role === 'leg' && c.a?.body === b0);
  const diag = computeAsymmetricBeamRollMetricsSI({
    beamType: state.beamType || 'lifting_beam',
    upperAnchorsLocal: uppers.map((u) => u.b?.local || { x: 0, y: 0.24, z: 0 }),
    lowerLegs: legs.map((l) => ({ broken: Boolean(l.broken), localAnchorA: l.a?.local || { x: 0, y: -0.22, z: 0 } }))
  });
  if (!diag.hasAsymmetricCut) return false;
  const invX = b0.invI.Ixx || 0.008;
  const e = new THREE.Euler().setFromQuaternion(b0.q, 'YXZ');
  const rollErr = diag.loadedEquilibriumRollRad - e.x;
  b0.w.x += Math.max(-2.5, Math.min(2.5, rollErr * 3.5 + diag.unloadedChainTorqueNm * invX * 0.25)) * dt * 6;
  return true;
}

/**
 * Computes extra hoist takeup (m) when Snug Rig is triggered with asymmetric cut side legs.
 */
export function resolveAsymmetricSnugTakeupM({ state, phy, cableIsBroken } = {}) {
  if (!state || !Array.isArray(phy?.cables)) return 0;
  const uppers = phy.cables.filter((c) => c && c.role === 'upper' && !(cableIsBroken && cableIsBroken(c)));
  const legs = phy.cables.filter((c) => c && c.role === 'leg');
  const diag = computeAsymmetricBeamRollMetricsSI({
    beamType: state.beamType || 'lifting_beam',
    upperAnchorsLocal: uppers.map((u) => u.b?.local || { x: 0, y: 0.24, z: 0 }),
    lowerLegs: legs.map((l) => ({
      broken: Boolean(l.broken || (cableIsBroken && cableIsBroken(l))),
      localAnchorA: l.a?.local || { x: 0, y: -0.22, z: 0 }
    }))
  });
  return diag.extraSnugTakeupM || 0;
}
