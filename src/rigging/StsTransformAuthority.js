// @purpose: Một quyền ghi Transform duy nhất cho ngáng STS Direct/OHF (diệt xung đột đa bộ ghi & gắn nhãn ràng buộc ảo twistlock nội bộ)
import { isStsOhfActive, OHF_STACK_HEIGHT_M } from '../core/OhfSpecs.js';

export const STS_HALF_H_M = 0.34;
const EPS_POS_M = 1e-6;

export function isStsDirectRig(state) {
  const bt = String(state?.beamType || '');
  return (bt === 'container_spreader' || bt === 'sts_spreader') && (state?.stsAttachMode || 'direct') !== 'cable';
}

function hasBrokenStsLink(state, phy) {
  return (phy?.cables || []).some((c) => Boolean(c?.broken))
    || (state?.gear?.legs || []).some((l) => Boolean(l?.broken))
    || (state?.gear?.uppers || []).some((u) => Boolean(u?.broken));
}

/**
 * Explicitly marks STS Direct internal corner/headblock links in `phy.cables` as virtual constraints
 * (never rendered on screen, never fakes L0 to mask geometry).
 */
export function tagStsDirectVirtualConstraints(state, phy) {
  if (!phy || !Array.isArray(phy.cables)) return;
  const direct = isStsDirectRig(state);
  const isSts = state?.beamType === 'container_spreader' || state?.beamType === 'sts_spreader';
  for (let i = 0; i < phy.cables.length; i++) {
    const c = phy.cables[i];
    if (!c) continue;
    if (direct && c.role === 'leg') {
      c.virtualConstraint = true;
      c.constraintKind = 'sts_twistlock_pin';
    } else if (isSts && c.role === 'upper') {
      c.virtualConstraint = true;
      c.constraintKind = 'sts_headblock_link';
    } else if (c.virtualConstraint) {
      c.virtualConstraint = false;
      c.constraintKind = null;
    }
  }
}

/**
 * Single-writer roof containment for STS Spreader:
 * - Never fights UnifiedOogAndBeamSync when Rapier3D owns the frame (`phy.physicsAuthority === 'rapier'`).
 * - When STS twistlocks are UNLOCKED (`stsTwistlocksLocked === false`), NEVER overwrites X/Z so horizontal
 *   micro-jog alignment works smoothly; only clamps Y >= roof + halfH.
 * - When STS twistlocks are LOCKED (`stsTwistlocksLocked !== false`), skips redundant writes within 0.5 mm
 *   and leaves visual mesh sync exclusively to `BeamRestAndVisuals.applyBeamVisuals`.
 */
/**
 * Smooth rate-limited empty STS spreader tracking when twistlocks are UNLOCKED (0 deg).
 * Keeps spreader velocity <= 2.4 m/s and never drops below roofContactY.
 */
export function stepUnlockedEmptyStsSpreader({ state, phy, beam, supportY, headblockGapM = 0.22, dt = 1 / 60 } = {}) {
  if (!beam?.x || !phy) return null;
  const H0 = Number(state?.H) || 2.591;
  const gBase = typeof supportY === 'function' ? supportY(phy.cargoPos?.x || 0, phy.cargoPos?.z || 0) : 0;
  if (phy.cargoPos && (phy.groundClearance || 0) <= 0.08) {
    phy.cargoPos.y = gBase + H0 * 0.5;
    if (phy.cargoVel) phy.cargoVel.set(0, 0, 0);
    phy.groundClearance = 0;
  }
  const ohfH = isStsOhfActive(state) ? OHF_STACK_HEIGHT_M : 0;
  const roofContactY = gBase + H0 + STS_HALF_H_M + ohfH;
  const targetX = phy.hookPos?.x ?? beam.x.x;
  const targetZ = phy.hookPos?.z ?? beam.x.z;
  const targetY = Math.max(roofContactY, (phy.hookPos?.y ?? roofContactY + headblockGapM) - headblockGapM);
  const safeDt = Math.max(1e-4, Math.min(0.05, Number(dt) || (1 / 60)));
  const dx = targetX - beam.x.x, dy = targetY - beam.x.y, dz = targetZ - beam.x.z;
  const kp = 5.0, maxV = 2.4, maxA = 2.0;
  const ffVy = (Math.abs(Number(phy.hookVel?.y) || 0) > 1e-4 ? Number(phy.hookVel.y) : (Number(phy.hoistSpeed) || 0));
  let dvx = (Number(phy.hookVel?.x) || 0) + dx * kp;
  let dvy = ffVy + dy * kp;
  let dvz = (Number(phy.hookVel?.z) || 0) + dz * kp;
  const distToRoof = Math.max(0, beam.x.y - roofContactY);
  const maxDownBrakeV = -Math.sqrt(2 * (maxA * 0.65) * distToRoof);
  if (dvy < maxDownBrakeV) dvy = maxDownBrakeV;
  const dMag = Math.hypot(dvx, dvy, dvz);
  if (dMag > maxV) { const s = maxV / dMag; dvx *= s; dvy *= s; dvz *= s; }
  const cv = beam._stsCmdVel || (beam._stsCmdVel = { x: 0, y: 0, z: 0 });
  const maxDv = maxA * safeDt;
  const stepV = (c, tv) => c + Math.max(-maxDv, Math.min(maxDv, tv - c));
  const vx = stepV(cv.x, dvx), vy = stepV(cv.y, dvy), vz = stepV(cv.z, dvz);
  const ny = Math.max(roofContactY, beam.x.y + vy * safeDt);
  const nx = beam.x.x + vx * safeDt, nz = beam.x.z + vz * safeDt;
  const actualVy = (ny - beam.x.y) / safeDt;
  cv.x = vx; cv.y = actualVy; cv.z = vz;
  if (beam.v) beam.v.set(vx, actualVy, vz);
  if (Math.abs(nx - beam.x.x) > EPS_POS_M || Math.abs(ny - beam.x.y) > EPS_POS_M || Math.abs(nz - beam.x.z) > EPS_POS_M) {
    beam.x.set(nx, ny, nz);
  }
  phy._stsPinsSnug = false;
  beam.isRestingOnCargo = Math.abs(beam.x.y - roofContactY) <= 0.02;
  return roofContactY;
}

/**
 * Single-writer locked STS headblock follower (feedforward hookVel + smooth P-correction, v <= 2.4 m/s, a <= 2.2 m/s²).
 * Eliminates 0 -> 0.85 m/s single-frame velocity jumps and tracks trolley within < 20 mm (0 steady-state lag).
 */
export function stepLockedStsHeadblock({ beam, phy, roofContactY, headblockGapM = 0.22, maxSpeedMps = 2.4, dt = 1 / 60 } = {}) {
  if (!beam?.x || !phy?.hookPos) return;
  const safeDt = Math.max(1e-4, Math.min(0.05, Number(dt) || (1 / 60)));
  const targetX = Number(phy.hookPos.x) || 0;
  const targetZ = Number(phy.hookPos.z) || 0;
  const safeRoofY = Number(roofContactY) || 0;
  const targetY = Math.max(safeRoofY, (Number(phy.hookPos.y) || 0) - headblockGapM);
  const dx = targetX - beam.x.x, dy = targetY - beam.x.y, dz = targetZ - beam.x.z;
  const kp = 5.0, maxV = Math.max(2.4, Number(maxSpeedMps) || 2.4), maxA = 2.0;
  const ffVy = (Math.abs(Number(phy.hookVel?.y) || 0) > 1e-4 ? Number(phy.hookVel.y) : (Number(phy.hoistSpeed) || 0));
  let dvx = (Number(phy.hookVel?.x) || 0) + dx * kp;
  let dvy = ffVy + dy * kp;
  let dvz = (Number(phy.hookVel?.z) || 0) + dz * kp;
  const distToRoof = Math.max(0, beam.x.y - safeRoofY);
  const maxDownBrakeV = -Math.sqrt(2 * (maxA * 0.65) * distToRoof);
  if (dvy < maxDownBrakeV) dvy = maxDownBrakeV;
  const dMag = Math.hypot(dvx, dvy, dvz);
  if (dMag > maxV) { const s = maxV / dMag; dvx *= s; dvy *= s; dvz *= s; }
  const cv = beam._stsCmdVel || (beam._stsCmdVel = { x: 0, y: 0, z: 0 });
  const maxDv = maxA * safeDt;
  const stepV = (c, tv) => c + Math.max(-maxDv, Math.min(maxDv, tv - c));
  const vx = stepV(cv.x, dvx), vy = stepV(cv.y, dvy), vz = stepV(cv.z, dvz);
  const ny = Math.max(Number(roofContactY) || 0, beam.x.y + vy * safeDt);
  const nx = beam.x.x + vx * safeDt, nz = beam.x.z + vz * safeDt;
  const actualVy = (ny - beam.x.y) / safeDt;
  cv.x = vx; cv.y = actualVy; cv.z = vz;
  if (beam.v) beam.v.set(vx, actualVy, vz);
  if (Math.abs(nx - beam.x.x) > EPS_POS_M || Math.abs(ny - beam.x.y) > EPS_POS_M || Math.abs(nz - beam.x.z) > EPS_POS_M) {
    beam.x.set(nx, ny, nz);
  }
}

export function syncLockedStsBeamY(beam, targetY) {
  if (!beam?.x || !Number.isFinite(targetY)) return;
  const err = targetY - beam.x.y;
  if (Math.abs(err) <= EPS_POS_M) return;
  // Smooth micro-correction (<= 0.20mm/frame) prevents 1mm floorY datum step from adding to start-of-hoist acceleration
  beam.x.y += Math.abs(err) > 0.004 ? err : Math.max(-0.00020, Math.min(0.00020, err));
}

export function applySingleWriterStsRoofContainment({ state, phy, cargoRoofY = null, stsHalfH = STS_HALF_H_M } = {}) {

  const bt = String(state?.beamType || '');
  if ((bt !== 'container_spreader' && bt !== 'sts_spreader') || !phy) return false;
  tagStsDirectVirtualConstraints(state, phy);
  if (phy.physicsAuthority === 'rapier') return false;

  const b = Array.isArray(phy.beams) && phy.beams[0] ? phy.beams[0] : null;
  if (!b || !b.x) return false;

  const cargoH = Math.max(0.5, Number(state.H) || 2.591);
  const baseRoofY = (phy.cargoPos ? phy.cargoPos.y : cargoH * 0.5) + cargoH * 0.5;
  const ohfOn = isStsOhfActive(state);
  const oogExtra = (!ohfOn && state.cargoType === 'flatrack' && state.oogHasCargo !== false) ? Math.max(0, Number(state.oogOh) || 0) : 0;
  const roofY = ohfOn ? baseRoofY : (Number.isFinite(cargoRoofY) ? Math.max(baseRoofY + oogExtra, cargoRoofY) : (baseRoofY + oogExtra));
  const halfH = Math.max(STS_HALF_H_M, Number(stsHalfH) || STS_HALF_H_M) + (ohfOn ? OHF_STACK_HEIGHT_M : 0);
  const minCenterY = roofY + halfH;

  if (isStsDirectRig(state) && !hasBrokenStsLink(state, phy)) {
    const twistlocksLocked = state.stsTwistlocksLocked !== false;
    if (!twistlocksLocked) {
      if (b.x.y < minCenterY - EPS_POS_M) {
        b.x.y = minCenterY;
        if (b.v && b.v.y < 0) b.v.y = 0;
      }
      b.isRestingOnCargo = Math.abs(b.x.y - minCenterY) <= 0.02;
      return true;
    }
    if (phy.cargoPos) {
      if (Math.abs(b.x.x - phy.cargoPos.x) > EPS_POS_M) b.x.x = phy.cargoPos.x;
      if (Math.abs(b.x.z - phy.cargoPos.z) > EPS_POS_M) b.x.z = phy.cargoPos.z;
    }
    if (Math.abs(b.x.y - minCenterY) > EPS_POS_M) syncLockedStsBeamY(b, minCenterY);
    if (b.v && phy.cargoVel) b.v.y = phy.cargoVel.y;
    else if (b.v && b.v.y < 0) b.v.y = 0;
    if (phy.cargoQuat && b.q?.copy) b.q.copy(phy.cargoQuat);
    b.isRestingOnCargo = (phy.groundClearance || 0) <= 0.05;
    return true;
  }

  if (b.x.y <= minCenterY + 0.002) {
    if (b.x.y < minCenterY - EPS_POS_M) b.x.y = minCenterY;
    if (b.v && b.v.y < 0) b.v.y = 0;
    b.isRestingOnCargo = true;
    return true;
  }
  if (b.x.y > minCenterY + 0.04) b.isRestingOnCargo = false;
  return false;
}
