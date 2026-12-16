// @purpose: Bộ dựng khớp nối Twistlock đúng bậc tự do (P4: 3-4 gù = 1 fixed, 2 gù cạnh = 1 revolute, 1 gù = 1 spherical, 0mm sai số neo, cấm chốt khi hở > 25mm) & phân tách Collision Groups (BODY_SOLID vs LOCK_SOCKET)
import { rotateVecByQuat } from '../core/TransportPhysicsProfile.js';
import { resolveIsoCornerHoleOffsets } from '../core/TwistlockAlignmentSolver.js';

export const COLLISION_BITS = Object.freeze({
  FLOOR: 1 << 0,
  CARGO_SOLID: 1 << 1,
  TRAILER_SOLID: 1 << 2,
  TRACTOR_SOLID: 1 << 3,
  LOCK_SOCKET: 1 << 4
});

export function packCollisionGroups(membership, filter) {
  return (((membership & 0xffff) << 16) | (filter & 0xffff)) >>> 0;
}

export const COLLISION_GROUPS = Object.freeze({
  CARGO_SOLID: packCollisionGroups(
    COLLISION_BITS.CARGO_SOLID,
    COLLISION_BITS.FLOOR | COLLISION_BITS.CARGO_SOLID | COLLISION_BITS.TRAILER_SOLID | COLLISION_BITS.TRACTOR_SOLID
  ),
  TRAILER_SOLID: packCollisionGroups(
    COLLISION_BITS.TRAILER_SOLID,
    COLLISION_BITS.FLOOR | COLLISION_BITS.CARGO_SOLID | COLLISION_BITS.TRAILER_SOLID
  ),
  TRACTOR_SOLID: packCollisionGroups(
    COLLISION_BITS.TRACTOR_SOLID,
    COLLISION_BITS.FLOOR | COLLISION_BITS.CARGO_SOLID | COLLISION_BITS.TRACTOR_SOLID
  ),
  LOCK_SOCKET: packCollisionGroups(COLLISION_BITS.LOCK_SOCKET, 0)
});

export const MAX_TWISTLOCK_ENGAGE_GAP_M = 0.025;

function quatConjugate(q = { x: 0, y: 0, z: 0, w: 1 }) {
  return { x: -(q.x || 0), y: -(q.y || 0), z: -(q.z || 0), w: q.w !== undefined ? q.w : 1 };
}

function worldToBodyLocal(worldPt, tf) {
  const rel = { x: worldPt.x - tf.position.x, y: worldPt.y - tf.position.y, z: worldPt.z - tf.position.z };
  return rotateVecByQuat(rel, quatConjugate(tf.quaternion));
}

function localToWorld(localPt, tf) {
  const rot = rotateVecByQuat(localPt, tf.quaternion);
  return { x: tf.position.x + rot.x, y: tf.position.y + rot.y, z: tf.position.z + rot.z };
}

function cornerLocalOffsets(cargoL, trailer = null, isoCode = '') {
  return resolveIsoCornerHoleOffsets({ cargoL, trailer, isoCode }).corners;
}

function isSameEdgePair(cA, cB) {
  const s = `${cA}_${cB}`;
  return ['FL_FR', 'FR_FL', 'RL_RR', 'RR_RL', 'FL_RL', 'RL_FL', 'FR_RR', 'RR_FR'].includes(s);
}

/** Resolves a single non-overconstrained joint spec from LIVE transforms with 0mm initial anchor error & <= 25mm engagement gate. */
export function resolveExactTwistlockJointSpec({ lockedCorners = [], cargoL = 6.058, cargoH = 2.591, trailer = null, isoCode = '', cargoTf, trailerProfile, trailerTf }) {
  if (!lockedCorners.length || !cargoTf || !trailerTf || !trailerProfile) return null;
  const map = cornerLocalOffsets(cargoL, trailer, isoCode);
  const mx = trailerProfile.meshOriginWorld.x, mz = trailerProfile.meshOriginWorld.z;
  const bo = trailerProfile.bodyOrigin, deckY = trailerProfile.deckTopY;

  const matchedPts = [];
  let minGapM = Infinity;
  for (const cid of lockedCorners) {
    const off = map[cid];
    if (!off) continue;
    const pCargoW = localToWorld({ x: off[0], y: -cargoH * 0.5, z: off[1] }, cargoTf);
    const pTrLocal = { x: (mx + off[0]) - bo.x, y: deckY - bo.y, z: (mz + off[1]) - bo.z };
    const pTrailerW = localToWorld(pTrLocal, trailerTf);
    const gap = Math.hypot(pCargoW.x - pTrailerW.x, pCargoW.y - pTrailerW.y, pCargoW.z - pTrailerW.z);
    if (gap < minGapM) minGapM = gap;
    matchedPts.push({
      cid, gap,
      midWorld: { x: 0.5 * (pCargoW.x + pTrailerW.x), y: 0.5 * (pCargoW.y + pTrailerW.y), z: 0.5 * (pCargoW.z + pTrailerW.z) }
    });
  }
  if (!matchedPts.length || minGapM > MAX_TWISTLOCK_ENGAGE_GAP_M) {
    return { blockedByGap: true, gapM: +minGapM.toFixed(4) };
  }

  let sx = 0, sy = 0, sz = 0;
  for (const m of matchedPts) { sx += m.midWorld.x; sy += m.midWorld.y; sz += m.midWorld.z; }
  const pivotWorld = { x: sx / matchedPts.length, y: sy / matchedPts.length, z: sz / matchedPts.length };
  const anchorA = worldToBodyLocal(pivotWorld, cargoTf);
  const anchorB = worldToBodyLocal(pivotWorld, trailerTf);

  let jointType = 'fixed';
  let axis = { x: 0, y: 0, z: 1 };
  if (matchedPts.length === 1) {
    jointType = 'spherical';
  } else if (matchedPts.length === 2 && isSameEdgePair(matchedPts[0].cid, matchedPts[1].cid)) {
    jointType = 'revolute';
    const dW = {
      x: matchedPts[1].midWorld.x - matchedPts[0].midWorld.x,
      y: matchedPts[1].midWorld.y - matchedPts[0].midWorld.y,
      z: matchedPts[1].midWorld.z - matchedPts[0].midWorld.z
    };
    const dLoc = rotateVecByQuat(dW, quatConjugate(cargoTf.quaternion));
    const len = Math.hypot(dLoc.x, dLoc.y, dLoc.z) || 1;
    axis = { x: dLoc.x / len, y: dLoc.y / len, z: dLoc.z / len };
  }

  return {
    blockedByGap: false,
    gapM: +minGapM.toFixed(4),
    type: jointType,
    anchorA,
    anchorB,
    axis,
    contactsEnabled: true,
    lockedCorners: matchedPts.map((m) => m.cid)
  };
}

function toSolidColliders(boxes, groupMask) {
  return boxes.map((b) => ({
    name: b.name, type: 'box',
    hx: b.halfExtents.x, hy: b.halfExtents.y, hz: b.halfExtents.z,
    offset: b.offset, friction: b.friction, restitution: b.restitution,
    collisionGroups: groupMask, solverGroups: groupMask
  }));
}

function buildTwistlockHousingPadColliders(trProf, cargoL, groupMask, trailer = null, isoCode = '', cargoType = '') {
  const seatOff = Number(trProf?.seatOff) || 0;
  const isIsoCargo = Boolean(isoCode) || /iso|container|flatrack|opentop|hardtop|reefer|tank|platform|halfheight|drybulk/i.test(String(cargoType || ''));
  if (seatOff <= 0.004 || !isIsoCargo) return [];
  const map = cornerLocalOffsets(cargoL, trailer, isoCode), bo = trProf.bodyOrigin;
  const mx = trProf.meshOriginWorld.x, mz = trProf.meshOriginWorld.z;
  const padHy = seatOff * 0.5, padCy = trProf.deckTopY - padHy - bo.y;
  return Object.entries(map).map(([cid, [cx, cz]]) => ({
    name: `twistlock_housing_${cid}`, type: 'box', hx: 0.095, hy: padHy, hz: 0.095,
    offset: { x: +(mx + cx - bo.x).toFixed(4), y: +padCy.toFixed(4), z: +(mz + cz - bo.z).toFixed(4) },
    friction: 0.78, restitution: 0.06, collisionGroups: groupMask, solverGroups: groupMask
  }));
}

/** Mounts Trailer + Tractor with P4 Collision Groups, immediate mass refresh, Kingpin spherical joint, and 1 exact-DOF Twistlock joint. */
export function mountRigBodiesAndTwistlocks({ bridge, rig, rid, state, trProf, tcProf, trQuat, lockedCorners = [] }) {
  if (bridge?.bodyIds && !bridge.bodyIds.has('floor')) {
    const fY = Number(bridge.floorY) || 0;
    bridge.registerDynamicEntity(
      { id: 'floor', type: 'fixed', position: { x: 0, y: fY - 0.5, z: 0 } },
      [{ name: 'ground_floor', type: 'box', hx: 45, hy: 0.5, hz: 45, friction: 0.72, restitution: 0.04 }]
    );
  }
  const trailerId = `trailer_${rid}`, tractorId = `tractor_${rid}`, kingpinJointId = `kingpin_${rid}`;
  const trCols = [
    ...toSolidColliders(trProf.compoundBoxes, COLLISION_GROUPS.TRAILER_SOLID),
    ...buildTwistlockHousingPadColliders(trProf, Number(state?.L) || 6.058, COLLISION_GROUPS.TRAILER_SOLID, rig?.trailer || null, state?.isoCode || '', state?.cargoType || '')
  ];
  const tcCols = toSolidColliders(tcProf.compoundBoxes, COLLISION_GROUPS.TRACTOR_SOLID);

  bridge.registerDynamicEntity(
    { id: trailerId, type: 'dynamic', mass: trProf.massKg, position: trProf.bodyOrigin, rotation: trQuat, linearDamping: 0.35, angularDamping: 1.6, ccdEnabled: true },
    trCols, trProf.comLocal, trProf.dims
  );
  bridge.registerDynamicEntity(
    { id: tractorId, type: 'dynamic', mass: tcProf.massKg, position: tcProf.bodyOrigin, rotation: { x: 0, y: 0, z: 0, w: 1 }, linearDamping: 0.30, angularDamping: 1.4, ccdEnabled: true },
    tcCols, tcProf.comLocal, tcProf.dims
  );
  bridge.backend.createImpulseJoint({ id: kingpinJointId, type: 'spherical', bodyA: tractorId, bodyB: trailerId, anchorA: tcProf.kingpinLocal, anchorB: trProf.kingpinLocal, contactsEnabled: false });

  const twistlockJointIds = [];
  let appliedCorners = [];
  if (bridge.bodyIds?.has('cargo') && rig.role === 'source') {
    const cargoH = Number(state?.H) || 2.591;
    const cTf0 = bridge.getTransform('cargo');
    const embedM = trProf.deckTopY - (cTf0.position.y - cargoH * 0.5);
    if (embedM > 0.001 && embedM <= 0.045) {
      bridge.backend.setBodyTranslation('cargo', { x: cTf0.position.x, y: cTf0.position.y + embedM, z: cTf0.position.z });
      bridge.refreshMassProperties?.();
    }
  }
  if (lockedCorners.length > 0 && bridge.bodyIds?.has('cargo') && rig.role === 'source') {
    const spec = resolveExactTwistlockJointSpec({
      lockedCorners,
      cargoL: Number(state?.L) || 6.058,
      cargoH: Number(state?.H) || 2.591,
      trailer: rig?.trailer || null,
      isoCode: state?.isoCode || '',
      cargoTf: bridge.getTransform('cargo'),
      trailerProfile: trProf,
      trailerTf: bridge.getTransform(trailerId)
    });
    if (spec && !spec.blockedByGap) {
      const jid = `tw_${rid}_${spec.type}`;
      bridge.backend.createImpulseJoint({
        id: jid, type: spec.type, bodyA: 'cargo', bodyB: trailerId,
        anchorA: spec.anchorA, anchorB: spec.anchorB, axis: spec.axis,
        contactsEnabled: true
      });
      twistlockJointIds.push(jid);
      appliedCorners = spec.lockedCorners;
    }
  }
  bridge.refreshMassProperties?.();
  return { trailerId, tractorId, kingpinJointId, twistlockJointIds, appliedCorners };
}

/** Updates the single exact-DOF Twistlock joint when locked corner count changes live during simulation. */
export function syncLiveTwistlockConstraint({ bridge, entry, state, lockedNow = [] }) {
  const prevKey = (entry.appliedCorners || []).join(',');
  const nextKey = lockedNow.join(',');
  if (prevKey === nextKey) return;
  for (const jid of entry.twistlockJointIds) bridge.backend.removeImpulseJoint(jid);
  entry.twistlockJointIds.length = 0;
  entry.appliedCorners = [];
  if (lockedNow.length > 0 && bridge.bodyIds?.has('cargo') && entry.rig?.role === 'source') {
    const spec = resolveExactTwistlockJointSpec({
      lockedCorners: lockedNow,
      cargoL: Number(state?.L) || 6.058,
      cargoH: Number(state?.H) || 2.591,
      trailer: entry.rig?.trailer || null,
      isoCode: state?.isoCode || '',
      cargoTf: bridge.getTransform('cargo'),
      trailerProfile: entry.trProf,
      trailerTf: bridge.getTransform(entry.trailerId)
    });
    if (spec && !spec.blockedByGap) {
      const jid = `tw_${entry.rid}_${spec.type}`;
      bridge.backend.createImpulseJoint({ id: jid, type: spec.type, bodyA: 'cargo', bodyB: entry.trailerId, anchorA: spec.anchorA, anchorB: spec.anchorB, axis: spec.axis, contactsEnabled: true });
      entry.twistlockJointIds.push(jid);
      entry.appliedCorners = spec.lockedCorners;
    }
  }
  entry.lockedCount = entry.appliedCorners.length;
}
