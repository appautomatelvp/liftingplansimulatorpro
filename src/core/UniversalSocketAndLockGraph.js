// @purpose: Đồ thị khớp nối cơ khí vạn năng N-body chuẩn SI (ISO 1161 Twistlock 250kN & Padeye/Shackle, tự nhận diện/khóa/nhả/đứt động trong Rapier3D, 0 DOM/Three.js)

export const SOCKET_TYPES = Object.freeze({
  TWISTLOCK_MALE: 'ISO_1161_TWISTLOCK_MALE',
  CORNER_FEMALE: 'ISO_1161_CORNER_CASTING_FEMALE',
  PADEYE: 'PADEYE_LIFT_POINT',
  SHACKLE_PIN: 'SHACKLE_PIN'
});

export const ISO_1161_BREAK_FORCE_N = 250000; // 250 kN ISO 1161 shear/tension limit
export const SOCKET_CAPTURE_RADIUS_M = 0.035; // 35 mm capture envelope
export const SOCKET_CAPTURE_MAX_ANGLE_DEG = 4.0;

function rotateVec(v, q) {
  const qx = q?.x || 0, qy = q?.y || 0, qz = q?.z || 0, qw = q?.w !== undefined ? q.w : 1;
  const vx = v?.x || 0, vy = v?.y || 0, vz = v?.z || 0;
  const tx = 2 * (qy * vz - qz * vy), ty = 2 * (qz * vx - qx * vz), tz = 2 * (qx * vy - qy * vx);
  return {
    x: vx + qw * tx + (qy * tz - qz * ty),
    y: vy + qw * ty + (qz * tx - qx * tz),
    z: vz + qw * tz + (qx * ty - qy * tx)
  };
}

function quatAngleDeg(qA, qB) {
  const dot = Math.abs(
    (qA?.x || 0) * (qB?.x || 0)
    + (qA?.y || 0) * (qB?.y || 0)
    + (qA?.z || 0) * (qB?.z || 0)
    + (qA?.w ?? 1) * (qB?.w ?? 1)
  );
  const clamped = Math.max(-1, Math.min(1, dot));
  return (2 * Math.acos(clamped) * 180) / Math.PI;
}

function areSocketTypesCompatible(sA, sB) {
  if (sA.type === SOCKET_TYPES.TWISTLOCK_MALE && sB.type === SOCKET_TYPES.CORNER_FEMALE) return { ok: true, male: sA, female: sB };
  if (sA.type === SOCKET_TYPES.CORNER_FEMALE && sB.type === SOCKET_TYPES.TWISTLOCK_MALE) return { ok: true, male: sB, female: sA };
  if (sA.type === SOCKET_TYPES.SHACKLE_PIN && sB.type === SOCKET_TYPES.PADEYE) return { ok: true, male: sA, female: sB };
  if (sA.type === SOCKET_TYPES.PADEYE && sB.type === SOCKET_TYPES.SHACKLE_PIN) return { ok: true, male: sB, female: sA };
  return { ok: false, male: null, female: null };
}

/** Generates 8 ISO 1161 Female Corner Casting sockets (4 bottom + 4 top) for any ISO container/Flat Rack. */
export function buildIsoContainerCornerSockets(bodyId, { L = 12.192, W = 2.438, H = 2.591 } = {}) {
  const hx = Math.max(0.8, L * 0.5 - 0.1025);
  const hz = Math.min(1.1295, Math.max(0.5, W * 0.5 - 0.0895));
  const hy = Math.max(0.2, H * 0.5);
  const corners = [
    ['FL', hx, -hz], ['FR', hx, hz], ['RL', -hx, -hz], ['RR', -hx, hz]
  ];
  const out = [];
  for (const [cid, x, z] of corners) {
    out.push({ key: `${bodyId}:bot_${cid}`, bodyId, cornerId: cid, face: 'bottom', type: SOCKET_TYPES.CORNER_FEMALE, localPos: { x, y: -hy, z }, locked: true, breakForceN: ISO_1161_BREAK_FORCE_N });
    out.push({ key: `${bodyId}:top_${cid}`, bodyId, cornerId: cid, face: 'top', type: SOCKET_TYPES.CORNER_FEMALE, localPos: { x, y: hy, z }, locked: true, breakForceN: ISO_1161_BREAK_FORCE_N });
  }
  return out;
}

/** Generates 4 ISO 1161 Male Twistlock sockets for any STS Spreader, OHF or Trailer bolster bay. */
export function buildTwistlockBaySockets(bodyId, { spanX = 11.985, spanZ = 2.259, y = 0, locked = true, bayTag = 'main' } = {}) {
  const hx = Math.max(0.8, spanX * 0.5);
  const hz = Math.max(0.5, spanZ * 0.5);
  return [
    ['FL', hx, -hz], ['FR', hx, hz], ['RL', -hx, -hz], ['RR', -hx, hz]
  ].map(([cid, x, z]) => ({
    key: `${bodyId}:${bayTag}_${cid}`,
    bodyId,
    cornerId: cid,
    type: SOCKET_TYPES.TWISTLOCK_MALE,
    localPos: { x, y, z },
    locked: Boolean(locked),
    breakForceN: ISO_1161_BREAK_FORCE_N
  }));
}

export function createUniversalSocketAndLockGraph({
  captureRadiusM = SOCKET_CAPTURE_RADIUS_M,
  maxAngleDeg = SOCKET_CAPTURE_MAX_ANGLE_DEG
} = {}) {
  const sockets = new Map();
  const activeLocks = new Map(); // jointId -> { jointId, maleKey, femaleKey, maleBodyId, femaleBodyId, breakForceN, peakLoadN }
  const socketToJoint = new Map(); // socketKey -> jointId

  const registerBodySockets = (bodyId, socketList = []) => {
    for (const raw of socketList) {
      if (!raw?.type) continue;
      const key = raw.key || `${bodyId}:${raw.cornerId || sockets.size}`;
      sockets.set(key, {
        key,
        bodyId,
        cornerId: raw.cornerId || null,
        type: raw.type,
        localPos: { x: Number(raw.localPos?.x) || 0, y: Number(raw.localPos?.y) || 0, z: Number(raw.localPos?.z) || 0 },
        locked: raw.locked !== false,
        pinDiaMm: Number(raw.pinDiaMm) || 0,
        holeDiaMm: Number(raw.holeDiaMm) || 0,
        wllN: Number(raw.wllN) || 0,
        safetyFactor: Number(raw.safetyFactor) || 5,
        breakForceN: Number(raw.breakForceN) || (raw.wllN ? raw.wllN * (Number(raw.safetyFactor) || 5) : ISO_1161_BREAK_FORCE_N)
      });
    }
  };

  const unregisterBody = (bodyId, bridge = null) => {
    for (const [jid, lock] of activeLocks.entries()) {
      if (lock.maleBodyId === bodyId || lock.femaleBodyId === bodyId) {
        bridge?.removeJoint?.(jid);
        socketToJoint.delete(lock.maleKey);
        socketToJoint.delete(lock.femaleKey);
        activeLocks.delete(jid);
      }
    }
    for (const [k, s] of sockets.entries()) {
      if (s.bodyId === bodyId) sockets.delete(k);
    }
  };

  const setSocketLockState = (socketKey, locked) => {
    const s = sockets.get(socketKey);
    if (s) s.locked = Boolean(locked);
    return Boolean(s);
  };

  const setBodySocketsLockState = (bodyId, locked, cornerIds = null) => {
    const filter = Array.isArray(cornerIds) ? new Set(cornerIds) : null;
    let changed = 0;
    for (const s of sockets.values()) {
      if (s.bodyId !== bodyId) continue;
      if (filter && !filter.has(s.cornerId)) continue;
      s.locked = Boolean(locked);
      changed++;
    }
    return changed;
  };

  const worldPosOf = (bridge, s) => {
    const tf = bridge?.getTransform?.(s.bodyId);
    if (!tf) return null;
    const off = rotateVec(s.localPos, tf.quaternion);
    return { x: tf.position.x + off.x, y: tf.position.y + off.y, z: tf.position.z + off.z, quat: tf.quaternion };
  };

  const step = ({ bridge, externalLoadByJointN = null } = {}) => {
    const events = [];
    if (!bridge) return events;

    // 1. Evaluate existing active locks: unlock on 0 deg OR break on overload (>= 250 kN ISO 1161 / WLL*SF)
    for (const [jid, lock] of activeLocks.entries()) {
      const mSock = sockets.get(lock.maleKey);
      const fSock = sockets.get(lock.femaleKey);
      if (!mSock || !fSock || !mSock.locked) {
        bridge.removeJoint?.(jid);
        socketToJoint.delete(lock.maleKey);
        socketToJoint.delete(lock.femaleKey);
        activeLocks.delete(jid);
        events.push({ type: 'socket_unlocked', jointId: jid, maleBodyId: lock.maleBodyId, femaleBodyId: lock.femaleBodyId });
        continue;
      }

      const pM = worldPosOf(bridge, mSock);
      const pF = worldPosOf(bridge, fSock);
      const sepM = (pM && pF) ? Math.hypot(pM.x - pF.x, pM.y - pF.y, pM.z - pF.z) : 0;
      const extN = Number(externalLoadByJointN?.[jid]) || 0;
      const estLoadN = Math.max(extN, sepM * 5.0e6);
      if (estLoadN > lock.peakLoadN) lock.peakLoadN = estLoadN;
      if (estLoadN >= lock.breakForceN) {
        bridge.breakJoint?.(jid);
        mSock.sheared = true;
        mSock.locked = false;
        socketToJoint.delete(lock.maleKey);
        socketToJoint.delete(lock.femaleKey);
        activeLocks.delete(jid);
        events.push({ type: 'socket_sheared', jointId: jid, loadN: estLoadN, breakForceN: lock.breakForceN, maleBodyId: lock.maleBodyId, femaleBodyId: lock.femaleBodyId });
      }
    }

    // 2. Auto-detect & dynamically engage free MALE <-> FEMALE pairs within capture envelope (<= 35mm, <= 4 deg)
    const all = [...sockets.values()];
    for (let i = 0; i < all.length; i++) {
      const sA = all[i];
      if (socketToJoint.has(sA.key)) continue;
      for (let j = i + 1; j < all.length; j++) {
        const sB = all[j];
        if (sA.bodyId === sB.bodyId || socketToJoint.has(sB.key)) continue;
        const pair = areSocketTypesCompatible(sA, sB);
        if (!pair.ok || !pair.male.locked || pair.male.sheared) continue;
        if (pair.male.type === SOCKET_TYPES.SHACKLE_PIN && pair.male.pinDiaMm > 0 && pair.female.holeDiaMm > 0) {
          if (pair.male.pinDiaMm + 1.0 > pair.female.holeDiaMm) continue;
        }
        const pM = worldPosOf(bridge, pair.male);
        const pF = worldPosOf(bridge, pair.female);
        if (!pM || !pF) continue;
        const dist = Math.hypot(pM.x - pF.x, pM.y - pF.y, pM.z - pF.z);
        if (dist > captureRadiusM) continue;
        if (quatAngleDeg(pM.quat, pF.quat) > maxAngleDeg) continue;

        const jid = `usock_${pair.male.key}__${pair.female.key}`;
        const breakForceN = Math.min(pair.male.breakForceN, pair.female.breakForceN);
        bridge.createJoint?.({
          id: jid,
          type: 'generic',
          bodyA: pair.male.bodyId,
          bodyB: pair.female.bodyId,
          anchorA: pair.male.localPos,
          anchorB: pair.female.localPos,
          breakForceN,
          contactsEnabled: false
        });
        activeLocks.set(jid, {
          jointId: jid,
          maleKey: pair.male.key,
          femaleKey: pair.female.key,
          maleBodyId: pair.male.bodyId,
          femaleBodyId: pair.female.bodyId,
          breakForceN,
          peakLoadN: 0
        });
        socketToJoint.set(pair.male.key, jid);
        socketToJoint.set(pair.female.key, jid);
        events.push({ type: 'socket_engaged', jointId: jid, distM: dist, breakForceN, maleBodyId: pair.male.bodyId, femaleBodyId: pair.female.bodyId });
        break;
      }
    }
    return events;
  };

  return {
    registerBodySockets,
    unregisterBody,
    setSocketLockState,
    setBodySocketsLockState,
    step,
    getActiveLocks: () => [...activeLocks.values()],
    getSummary: () => ({ socketCount: sockets.size, activeLockCount: activeLocks.size }),
    reset: (bridge = null) => {
      for (const jid of activeLocks.keys()) bridge?.removeJoint?.(jid);
      activeLocks.clear();
      socketToJoint.clear();
    }
  };
}
