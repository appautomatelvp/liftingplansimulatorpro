// @purpose: Máy trạng thái thuần SI Khóa An Toàn Gù Twistlock Moóc Chở Container (chặn nâng khi khóa, mở/khóa xoay 90° trong 0.85s, 0 DOM, 0 Three.js)
export const TWISTLOCK_ANIM_DURATION_S = 0.85;
export const TWISTLOCK_OPEN_ANGLE_RAD = Math.PI * 0.5;

export function createTwistlockInterlockState({ mode = 'none', isIsoContainer = true, layout = null } = {}) {
  const rigs = {};
  if (!mode || mode === 'none' || !isIsoContainer || !layout?.rigs?.length) {
    return { applicable: false, mode: mode || 'none', rigs, lastBlockedMsg: '' };
  }

  let anyTwistlockRig = false;
  for (const rig of layout.rigs) {
    const hasTw = (Number(rig.trailer?.twCount) || 0) >= 4;
    if (!hasTw) continue;
    anyTwistlockRig = true;
    const isSourceStartLocked = rig.role === 'source' && (mode === 'trailer_to_ground' || mode === 'trailer_to_trailer');
    rigs[rig.rigId] = {
      rigId: rig.rigId,
      role: rig.role,
      status: isSourceStartLocked ? 'LOCKED' : 'UNLOCKED',
      progress: isSourceStartLocked ? 0 : 1,
      angleRad: isSourceStartLocked ? 0 : TWISTLOCK_OPEN_ANGLE_RAD,
      deckY: rig.transform.deckY,
      rigPos: [...rig.transform.rigPos],
      deckFootprintWorld: { ...rig.transform.deckFootprintWorld }
    };
  }

  return {
    applicable: anyTwistlockRig,
    mode,
    rigs,
    lastBlockedMsg: ''
  };
}

export function evaluateContainerTwistlockAlignment({
  cargoPos,
  cargoH = 2.591,
  rigState,
  tolXZ = 0.30,
  tolY = 0.14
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
    return { allowed: true, reasonCode: 'OK', blockedRigId: null };
  }
  for (const r of Object.values(interlock.rigs)) {
    if (r.status === 'LOCKED' || r.status === 'UNLOCKING' || r.status === 'LOCKING') {
      const check = evaluateContainerTwistlockAlignment({ cargoPos, cargoH, rigState: r });
      if (check.seatedOnDeck) {
        return { allowed: false, reasonCode: 'TWISTLOCKS_LOCKED', blockedRigId: r.rigId };
      }
    }
  }
  return { allowed: true, reasonCode: 'OK', blockedRigId: null };
}

export function beginTwistlockToggle(interlock, rigId = 'A', targetLock = false) {
  const rig = interlock?.rigs?.[rigId];
  if (!interlock?.applicable || !rig) return false;
  if (targetLock) {
    if (rig.status === 'LOCKED' || rig.status === 'LOCKING') return false;
    rig.status = 'LOCKING';
    return true;
  }
  if (rig.status === 'UNLOCKED' || rig.status === 'UNLOCKING') return false;
  rig.status = 'UNLOCKING';
  interlock.lastBlockedMsg = '';
  return true;
}

export function stepTwistlockInterlock(interlock, dtSec = 1 / 60) {
  if (!interlock?.applicable) return false;
  const step = Math.max(0.001, Number(dtSec) || (1 / 60)) / TWISTLOCK_ANIM_DURATION_S;
  let anyAnimating = false;

  for (const r of Object.values(interlock.rigs)) {
    if (r.status === 'UNLOCKING') {
      r.progress = Math.min(1, r.progress + step);
      const ease = 0.5 - 0.5 * Math.cos(Math.PI * r.progress);
      r.angleRad = ease * TWISTLOCK_OPEN_ANGLE_RAD;
      if (r.progress >= 1) {
        r.status = 'UNLOCKED';
        r.angleRad = TWISTLOCK_OPEN_ANGLE_RAD;
      } else {
        anyAnimating = true;
      }
    } else if (r.status === 'LOCKING') {
      r.progress = Math.max(0, r.progress - step);
      const ease = 0.5 - 0.5 * Math.cos(Math.PI * r.progress);
      r.angleRad = ease * TWISTLOCK_OPEN_ANGLE_RAD;
      if (r.progress <= 0) {
        r.status = 'LOCKED';
        r.angleRad = 0;
      } else {
        anyAnimating = true;
      }
    }
  }
  return anyAnimating;
}
