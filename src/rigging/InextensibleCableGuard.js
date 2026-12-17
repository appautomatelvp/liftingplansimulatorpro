// @purpose: Bộ bảo vệ chiều dài bất biến cho cáp/xích (cấm tuyệt đối giãn dây thun >1.015*L0: kẹp trần tọa độ móc/dầm khi bị ghìm gù moóc LOCKED 90° hoặc kích nổ đứt MBL thật) (SafeLift3D v7.6)

const FRACTURE_STRAIN_BY_MATERIAL = Object.freeze({
  chain: 0.045,
  wire: 0.055,
  grommet: 0.055,
  web: 0.09,
  round_sling: 0.09
});

export const MAX_INEXTENSIBLE_CHORD_RATIO = 1.012;
const STRAIN_DEADBAND = 0.012;

export function getMaterialFractureStrain(material = 'wire') {
  const key = String(material || 'wire').toLowerCase();
  return FRACTURE_STRAIN_BY_MATERIAL[key] || FRACTURE_STRAIN_BY_MATERIAL.wire;
}

/** Computes true axial elastic tension (N) when an intact sling stretches past L0 * 1.012. */
export function computeAxialOverstretchTensionN({ dist = 0, restLengthM = 1, mblN = 350000, material = 'wire' } = {}) {
  const L0 = Math.max(0.08, Number(restLengthM) || 1);
  const ext = Math.max(0, (Number(dist) || 0) - L0);
  const strain = ext / L0;
  if (strain <= STRAIN_DEADBAND) return 0;

  const fractureStrain = Math.max(0.16, getMaterialFractureStrain(material) * 3.0);
  const safeMbl = Math.max(1000, Number(mblN) || 350000);
  const norm = (strain - STRAIN_DEADBAND) / Math.max(0.01, fractureStrain - STRAIN_DEADBAND);
  return Math.min(safeMbl * 3.0, Math.max(0, norm * safeMbl));
}

/** Triggers immediate real MBL snap when a cable is pulled beyond physical fracture elongation. */
export function shouldForceOverstretchSnap({ dist = 0, restLengthM = 1, tensionN = 0, mblN = 350000, material = 'wire', overstretchSubsteps = 0 } = {}) {
  const L0 = Math.max(0.08, Number(restLengthM) || 1);
  const strain = Math.max(0, ((Number(dist) || 0) - L0) / L0);
  const fractureStrain = getMaterialFractureStrain(material);
  const hardSnapStrain = Math.max(0.28, fractureStrain * 4.5);

  if (strain >= hardSnapStrain && overstretchSubsteps >= 14) return true;
  if (strain >= fractureStrain && tensionN >= mblN && overstretchSubsteps >= 5) return true;
  return false;
}

/**
 * Hard Inextensible Hook Ceiling Guard (v7.6): prevents rubber-band cable stretch (chord > 1.012 * L0)
 * in normal_hoist / locked-twistlock scenarios. If pinned cargo causes tension >= MBL, snaps the cable immediately;
 * otherwise clamps hookPos & hookTarget so chord / L0 NEVER exceeds 1.012.
 */
export function enforceHookInextensibleCeiling({ phy, state, attachWorld } = {}) {
  if (!phy || !state || !Array.isArray(phy.cables) || typeof attachWorld !== 'function') return { clamped: false, snapped: false, maxRatio: 0 };
  if (state.beamType === 'container_spreader' && state.stsAttachMode !== 'cable') return { clamped: false, snapped: false, maxRatio: 0 };

  let maxRatio = 0, clamped = false, snapped = false;
  const pinnedByTrailer = Boolean(phy._twistlockPinned || state._trailerTwistlocksLockedActive);
  const isPinned = Boolean(state.poseLock || pinnedByTrailer);

  for (let pass = 0; pass < 3; pass++) {
    let worstExcessY = 0, worstCable = null;
    for (let i = 0; i < phy.cables.length; i++) {
      const c = phy.cables[i];
      if (!c || c.broken || !(c.L0 > 0.25) || !c.a || !c.b) continue;
      const pA = attachWorld(c.a), pB = attachWorld(c.b);
      if (!pA || !pB) continue;
      const chord = pA.distanceTo(pB);
      const ratio = chord / c.L0;
      if (ratio > maxRatio) maxRatio = ratio;
      const maxLen = c.L0 * MAX_INEXTENSIBLE_CHORD_RATIO;
      if (chord > maxLen) {
        const mblN = Math.max(50000, (Number(c.mblT) || (Number(c.swlT) || 12) * 5) * 9810);
        const axialN = computeAxialOverstretchTensionN({ dist: chord, restLengthM: c.L0, mblN, material: state.slingType || 'chain' });
        if (isPinned && axialN >= mblN && (c.role === 'leg' || c.role === 'upper')) {
          c.broken = true;
          if (c.role === 'leg' && state.gear?.legs?.[c.index]) state.gear.legs[c.index].broken = true;
          if (c.role === 'upper' && state.gear?.uppers?.[c.index]) state.gear.uppers[c.index].broken = true;
          if (typeof window !== 'undefined') {
            window.SafeLiftDestructionFx?.onSlingRupture?.({
              linkId: `${c.role}_${c.index ?? i}`, material: state.slingType || 'chain',
              breakPos: { x: 0.5 * (pA.x + pB.x), y: 0.5 * (pA.y + pB.y), z: 0.5 * (pA.z + pB.z) },
              tangentDir: { x: pB.x - pA.x, y: pB.y - pA.y, z: pB.z - pA.z }, snapTensionN: axialN
            });
          }
          snapped = true;
          continue;
        }
        const excess = chord - maxLen;
        if (excess > worstExcessY) { worstExcessY = excess; worstCable = c; }
      }
    }
    if (!(worstExcessY > 1e-4) || !worstCable) break;
    // Clamp hook downward to exact inextensible envelope (never stretches past 1.012 * L0)
    // Only overwrite operator hookTarget/hookVel when cargo is physically pinned (poseLock or locked twistlocks),
    // otherwise free hoist commands (testLift / crane winch) continue lifting cargo smoothly without rubber-band stretch.
    if (phy.hookPos) phy.hookPos.y -= worstExcessY;
    if (isPinned) {
      if (phy.hookTarget && phy.hookTarget.y > phy.hookPos.y) phy.hookTarget.y = phy.hookPos.y;
      if (phy.hookVel && phy.hookVel.y > 0) phy.hookVel.y = 0;
    }
    if (Array.isArray(phy.beams)) {
      for (let b = 0; b < phy.beams.length; b++) {
        if (phy.beams[b]?.x && worstCable.role === 'leg') phy.beams[b].x.y -= worstExcessY * 0.85;
      }
    }
    clamped = true;
  }
  return { clamped, snapped, maxRatio: +maxRatio.toFixed(4) };
}

/** Applies stiff equal-and-opposite restoring impulses when a Rapier3D RopeJoint drifts past L0 * 1.006. */
export function applyOverstretchRestoringImpulse({ bridge, link, dt = 1 / 360 } = {}) {
  if (!bridge?.ready || !link || link.broken || !link.active) return false;
  const L0 = Math.max(0.08, link.restLengthM || 1);
  const ext = (link.currentDistM || 0) - L0 * 1.006;
  if (ext <= 0 || !link.dirAB) return false;
  const metaA = bridge.bodyMeta?.get(link.bodyA), metaB = bridge.bodyMeta?.get(link.bodyB);
  const dynA = metaA?.type === 'dynamic' && metaA.massKg > 0, dynB = metaB?.type === 'dynamic' && metaB.massKg > 0;
  if (!dynA && !dynB) return false;
  const { x: dx, y: dy, z: dz } = link.dirAB;
  const vA = dynA ? (bridge.getTransform(link.bodyA)?.linvel || { x: 0, y: 0, z: 0 }) : { x: 0, y: 0, z: 0 };
  const vB = dynB ? (bridge.getTransform(link.bodyB)?.linvel || { x: 0, y: 0, z: 0 }) : { x: 0, y: 0, z: 0 };
  const relSepSpeed = (vB.x - vA.x) * dx + (vB.y - vA.y) * dy + (vB.z - vA.z) * dz;
  if (relSepSpeed <= 0) return false; // Already rebounding inward; passive rope never injects inward energy
  const effMass = dynA && dynB ? (metaA.massKg * metaB.massKg) / (metaA.massKg + metaB.massKg) : (dynA ? metaA.massKg : metaB.massKg);
  const corrDv = Math.min(1.6, relSepSpeed * 0.85 + Math.min(0.45, ext * 18));
  const impMag = effMass * corrDv;
  if (impMag < 1) return false;
  if (dynA && link.worldA) bridge.backend.applyImpulseAtPoint(link.bodyA, { x: dx * impMag, y: dy * impMag, z: dz * impMag }, link.worldA);
  if (dynB && link.worldB) bridge.backend.applyImpulseAtPoint(link.bodyB, { x: -dx * impMag, y: -dy * impMag, z: -dz * impMag }, link.worldB);
  return true;
}

function hasLockedTrailerJoint(bridge, bodyId) {
  if (!bridge?.jointMeta) return false;
  for (const m of bridge.jointMeta.values()) {
    if (m && !m.broken && String(m.id || '').startsWith('tw_') && (m.bodyA === bodyId || m.bodyB === bodyId)) return true;
  }
  return false;
}

/** Hard Gauss-Seidel position projection preventing Rapier3D RopeJoint 1-frame rubber-band drift (>1.012*L0) under shock. */
export function projectRapierRopeOverstretch({ bridge, coupler } = {}) {
  if (!bridge?.ready || !coupler || typeof bridge.backend?.setBodyTranslation !== 'function') return 0;
  if (hasLockedTrailerJoint(bridge, 'cargo')) return 0;
  let fixed = 0;
  const links = coupler.getActiveLinks();
  for (let pass = 0; pass < 3; pass++) {
    let any = false;
    for (let i = 0; i < links.length; i++) {
      const l = links[i];
      if (!l || l.broken || !(l.restLengthM > 0.25)) continue;
      const wA = bridge.localToWorld(l.bodyA, l.localAnchorA);
      const wB = bridge.localToWorld(l.bodyB, l.localAnchorB);
      const dx = wA.x - wB.x, dy = wA.y - wB.y, dz = wA.z - wB.z;
      const dist = Math.hypot(dx, dy, dz);
      const maxLen = l.restLengthM * 1.010;
      if (dist <= maxLen || dist < 1e-6) continue;
      const metaB = bridge.bodyMeta?.get(l.bodyB);
      if (metaB?.type !== 'dynamic') continue;
      const excess = dist - l.restLengthM * 1.006;
      const tfB = bridge.getTransform(l.bodyB);
      bridge.backend.setBodyTranslation(l.bodyB, {
        x: tfB.position.x + (dx / dist) * excess,
        y: Math.max((bridge.floorY || 0) + 0.25, tfB.position.y + (dy / dist) * excess),
        z: tfB.position.z + (dz / dist) * excess
      });
      any = true; fixed++;
    }
    if (!any) break;
  }
  return fixed;
}
