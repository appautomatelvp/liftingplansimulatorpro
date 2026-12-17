// @purpose: Máy trạng thái thuần SI Khóa An Toàn Gù Twistlock ISO 1161 (độc lập 4 góc FL/FR/RL/RR, xoay 0° MỞ ↔ 90° KHÓA trong 0.85s, 0 DOM, 0 Three.js)
export const TWISTLOCK_ANIM_DURATION_S = 0.85;
export const TWISTLOCK_UNLOCKED_ANGLE_RAD = 0;
export const TWISTLOCK_LOCKED_ANGLE_RAD = Math.PI * 0.5;
export const TWISTLOCK_CORNER_IDS = Object.freeze(['FL', 'FR', 'RL', 'RR']);
export const TWISTLOCK_HOUSING_SEAT_OFFSET_M = 0.000;

function makeCornerLock(id, startLocked) {
  return {
    id,
    status: startLocked ? 'LOCKED' : 'UNLOCKED',
    progress: startLocked ? 0 : 1,
    angleRad: startLocked ? TWISTLOCK_LOCKED_ANGLE_RAD : TWISTLOCK_UNLOCKED_ANGLE_RAD
  };
}

function summarizeRigStatus(rig) {
  const vals = Object.values(rig.locks || {});
  if (!vals.length) return 'UNLOCKED';
  if (vals.some((c) => c.status === 'UNLOCKING')) return 'UNLOCKING';
  if (vals.some((c) => c.status === 'LOCKING')) return 'LOCKING';
  const lockedCnt = vals.filter((c) => c.status === 'LOCKED').length;
  if (lockedCnt === vals.length) return 'LOCKED';
  if (lockedCnt === 0) return 'UNLOCKED';
  return 'PARTIAL_LOCK';
}

export function createTwistlockInterlockState({ mode = 'none', isIsoContainer = true, layout = null } = {}) {
  const rigs = {};
  if (!mode || mode === 'none' || !isIsoContainer || !layout?.rigs?.length) {
    return { applicable: false, mode: mode || 'none', rigs, lastBlockedMsg: '' };
  }

  let anyTwistlockRig = false;
  for (const rig of layout.rigs) {
    const hasTw = Boolean(isIsoContainer) || (Number(rig.trailer?.twCount) || 0) >= 4;
    if (!hasTw) continue;
    anyTwistlockRig = true;
    const startLocked = rig.role === 'source' && (mode === 'trailer_to_ground' || mode === 'trailer_to_trailer');
    const locks = {};
    for (const cid of TWISTLOCK_CORNER_IDS) locks[cid] = makeCornerLock(cid, startLocked);
    rigs[rig.rigId] = {
      rigId: rig.rigId,
      role: rig.role,
      locks,
      status: startLocked ? 'LOCKED' : 'UNLOCKED',
      progress: startLocked ? 0 : 1,
      angleRad: startLocked ? TWISTLOCK_LOCKED_ANGLE_RAD : TWISTLOCK_UNLOCKED_ANGLE_RAD,
      deckY: rig.transform.deckY,
      rigPos: [...rig.transform.rigPos],
      deckFootprintWorld: { ...rig.transform.deckFootprintWorld }
    };
  }

  return { applicable: anyTwistlockRig, mode, rigs, lastBlockedMsg: '' };
}

export function getLockedCornerIds(interlock, rigId = 'A') {
  const rig = interlock?.rigs?.[rigId];
  if (!rig?.locks) return [];
  return TWISTLOCK_CORNER_IDS.filter((cid) => {
    const st = rig.locks[cid]?.status;
    return st === 'LOCKED' || st === 'UNLOCKING' || st === 'LOCKING';
  });
}

export function hasAnyLockedCorner(interlock, rigId = 'A') {
  return getLockedCornerIds(interlock, rigId).length > 0;
}

export function evaluateContainerTwistlockAlignment({
  cargoPos,
  cargoH = 2.591,
  rigState,
  tolXZ = 0.30,
  tolY = 0.16
} = {}) {
  if (!cargoPos || !rigState?.deckFootprintWorld) {
    return { seatedOnDeck: false, alignedXZ: false, canLock: false };
  }
  const fp = rigState.deckFootprintWorld;
  const cx = (fp.minX + fp.maxX) * 0.5;
  const cz = (fp.minZ + fp.maxZ) * 0.5;
  const alignedXZ = Math.abs(cargoPos.x - cx) <= ((fp.maxX - fp.minX) * 0.5 + tolXZ)
    && Math.abs(cargoPos.z - cz) <= ((fp.maxZ - fp.minZ) * 0.5 + tolXZ);
  const cargoBottomY = Number(cargoPos.y) - (Number(cargoH) || 2.591) * 0.5;
  const seatedOnDeck = alignedXZ && cargoBottomY <= (rigState.deckY + tolY);
  return { seatedOnDeck, alignedXZ, canLock: seatedOnDeck && alignedXZ };
}

export function canLiftCargoFromTrailer(interlock, { cargoPos, cargoH = 2.591 } = {}) {
  if (!interlock?.applicable || !cargoPos) {
    return { allowed: true, reasonCode: 'OK', blockedRigId: null, lockedCorners: [] };
  }
  for (const r of Object.values(interlock.rigs)) {
    const locked = getLockedCornerIds(interlock, r.rigId);
    if (locked.length > 0) {
      const check = evaluateContainerTwistlockAlignment({ cargoPos, cargoH, rigState: r });
      if (check.seatedOnDeck) {
        return {
          allowed: false,
          reasonCode: locked.length === 4 ? 'TWISTLOCKS_LOCKED' : 'TWISTLOCKS_PARTIAL_LOCKED',
          blockedRigId: r.rigId,
          lockedCorners: locked
        };
      }
    }
  }
  return { allowed: true, reasonCode: 'OK', blockedRigId: null, lockedCorners: [] };
}

export function beginTwistlockToggle(interlock, rigId = 'A', targetLock = false, cornerId = null, { allowMidAir = false, trailerMinY = 0 } = {}) {
  const rig = interlock?.rigs?.[rigId];
  if (!interlock?.applicable || !rig?.locks) return false;
  if (!targetLock && !allowMidAir && Number(trailerMinY) > 0.08) {
    return false; // Safety: forbid unlocking twistlocks while trailer is suspended mid-air!
  }
  const targets = cornerId && rig.locks[cornerId] ? [rig.locks[cornerId]] : Object.values(rig.locks);
  let startedAny = false;
  for (const c of targets) {
    if (targetLock) {
      if (c.status === 'LOCKED' || c.status === 'LOCKING') continue;
      c.status = 'LOCKING';
      startedAny = true;
    } else {
      if (c.status === 'UNLOCKED' || c.status === 'UNLOCKING') continue;
      c.status = 'UNLOCKING';
      startedAny = true;
    }
  }
  if (startedAny) {
    rig.status = summarizeRigStatus(rig);
    if (!targetLock && !hasAnyLockedCorner(interlock, rigId)) interlock.lastBlockedMsg = '';
  }
  return startedAny;
}

export function stepTwistlockInterlock(interlock, dtSec = 1 / 60) {
  if (!interlock?.applicable) return false;
  const step = Math.max(0.001, Number(dtSec) || (1 / 60)) / TWISTLOCK_ANIM_DURATION_S;
  let anyAnimating = false;

  for (const r of Object.values(interlock.rigs)) {
    let angleSum = 0;
    let progSum = 0;
    const corners = Object.values(r.locks || {});
    for (const c of corners) {
      if (c.status === 'UNLOCKING') {
        c.progress = Math.min(1, c.progress + step);
        const ease = 0.5 - 0.5 * Math.cos(Math.PI * c.progress);
        c.angleRad = (1 - ease) * TWISTLOCK_LOCKED_ANGLE_RAD;
        if (c.progress >= 1) {
          c.status = 'UNLOCKED';
          c.angleRad = TWISTLOCK_UNLOCKED_ANGLE_RAD;
        } else {
          anyAnimating = true;
        }
      } else if (c.status === 'LOCKING') {
        c.progress = Math.max(0, c.progress - step);
        const ease = 0.5 - 0.5 * Math.cos(Math.PI * c.progress);
        c.angleRad = (1 - ease) * TWISTLOCK_LOCKED_ANGLE_RAD;
        if (c.progress <= 0) {
          c.status = 'LOCKED';
          c.angleRad = TWISTLOCK_LOCKED_ANGLE_RAD;
        } else {
          anyAnimating = true;
        }
      }
      angleSum += c.angleRad;
      progSum += c.progress;
    }
    if (corners.length) {
      r.angleRad = angleSum / corners.length;
      r.progress = progSum / corners.length;
    }
    r.status = summarizeRigStatus(r);
  }
  return anyAnimating;
}

/** Deterministic instant corner lock setter (0 animation delay) for scenario setup & automated tests. */
export function setCornerLocksImmediate(interlock, rigId = 'A', lockedCornerIds = []) {
  const rig = interlock?.rigs?.[rigId];
  if (!rig?.locks) return interlock;
  const want = new Set(lockedCornerIds || []);
  for (const cid of TWISTLOCK_CORNER_IDS) {
    const locked = want.has(cid);
    rig.locks[cid].status = locked ? 'LOCKED' : 'UNLOCKED';
    rig.locks[cid].progress = locked ? 0 : 1;
    rig.locks[cid].angleRad = locked ? TWISTLOCK_LOCKED_ANGLE_RAD : TWISTLOCK_UNLOCKED_ANGLE_RAD;
  }
  rig.status = summarizeRigStatus(rig);
  rig.progress = want.size === 0 ? 1 : (want.size === TWISTLOCK_CORNER_IDS.length ? 0 : 0.5);
  rig.angleRad = want.size === 0 ? TWISTLOCK_UNLOCKED_ANGLE_RAD : TWISTLOCK_LOCKED_ANGLE_RAD;
  if (want.size === 0) interlock.lastBlockedMsg = '';
  return interlock;
}

/** Deterministic instant toggle for all rigs (0 animation delay, eliminates hidden lock leaks). */
export function setAllRigLocks(interlock, locked = false) {
  if (!interlock?.rigs) return interlock;
  const corners = locked ? TWISTLOCK_CORNER_IDS : [];
  for (const rigId of Object.keys(interlock.rigs)) setCornerLocksImmediate(interlock, rigId, corners);
  return interlock;
}
