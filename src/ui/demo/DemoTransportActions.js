// @purpose: Điều phối kịch bản Demo 3D v5.6 nhánh Xe/Moóc (mở/khóa 4/4 gù Xe A & Xe B, chuyển làn, hạ đặt khít <=10mm & Snapshot/Restore 100%)
import { getCachedTransferLayout } from '../../graphics/TransportRigBuilder.js';
import { TWISTLOCK_HOUSING_SEAT_OFFSET_M } from '../../core/TrailerTwistlockInterlock.js';

export function isTransportScenarioActive(state) {
  return Boolean(state?.transportMode && state.transportMode !== 'none');
}

export function captureTransportDemoSnapshot(win, state) {
  const interlock = win?.__SAFELIFT_TWISTLOCK_INTERLOCK__?.getState?.() || null;
  const locksByRig = {};
  if (interlock?.rigs) {
    for (const [rid, rig] of Object.entries(interlock.rigs)) {
      locksByRig[rid] = {};
      for (const [cid, c] of Object.entries(rig.locks || {})) locksByRig[rid][cid] = c.status === 'LOCKED';
    }
  }
  return {
    active: isTransportScenarioActive(state),
    mode: state?.transportMode || 'none',
    seed: state?.transportSeed ?? 101,
    trailerAId: state?.transportTrailerAId || null,
    tractorAId: state?.transportTractorAId || null,
    locksByRig
  };
}

function snapRigLockImmediate(interlockState, rigId, locked) {
  const r = interlockState?.rigs?.[rigId];
  if (!r) return;
  r.status = locked ? 'LOCKED' : 'UNLOCKED';
  r.angleRad = locked ? Math.PI * 0.5 : 0;
  r.targetAngleRad = r.angleRad;
  for (const c of Object.values(r.locks || {})) {
    c.status = r.status; c.angleRad = r.angleRad; c.targetAngleRad = r.angleRad;
  }
}

export function restoreTransportDemoSnapshot(win, state, snap) {
  if (!snap || !snap.active) return false;
  const ctrl = win?.__SAFELIFT_TWISTLOCK_INTERLOCK__ || null;
  const tp = win?.__SAFELIFT_TRANSPORT_PHYSICS__ || null;
  tp?.reset?.(win?.sceneRenderer?.scene || null);
  if (ctrl && snap.locksByRig) {
    const cur = ctrl.getState?.();
    for (const [rid, corners] of Object.entries(snap.locksByRig)) {
      for (const [cid, wantLock] of Object.entries(corners)) {
        ctrl.toggleRigLock?.(rid, Boolean(wantLock), { cornerId: cid, trailerMinY: 0 });
      }
      const r = cur?.rigs?.[rid];
      if (!r) continue;
      let lockedCount = 0;
      for (const [cid, wantLock] of Object.entries(corners)) {
        const c = r.locks?.[cid];
        if (!c) continue;
        c.status = wantLock ? 'LOCKED' : 'UNLOCKED';
        c.angleRad = wantLock ? Math.PI * 0.5 : 0;
        c.targetAngleRad = c.angleRad;
        if (wantLock) lockedCount++;
      }
      r.status = lockedCount === 4 ? 'LOCKED' : (lockedCount === 0 ? 'UNLOCKED' : 'PARTIAL_LOCK');
      r.angleRad = lockedCount > 0 ? Math.PI * 0.5 : 0;
      r.targetAngleRad = r.angleRad;
    }
  }
  return true;
}

export function executeTransportDemoAction(action, params = {}, { state, phy, transitions, win } = {}) {
  const ctrl = win?.__SAFELIFT_TWISTLOCK_INTERLOCK__ || null;
  const layout = getCachedTransferLayout(state || {});
  const isHeadless = typeof win?.requestAnimationFrame !== 'function';

  if (action === 'transportUnlockTwistlocks') {
    const rigId = params.rigId || 'A';
    ctrl?.toggleRigLock?.(rigId, false, { trailerMinY: 0 });
    if (isHeadless) snapRigLockImmediate(ctrl?.getState?.(), rigId, false);
    if (params.ensureTargetOpenRigId) {
      ctrl?.toggleRigLock?.(params.ensureTargetOpenRigId, false, { trailerMinY: 0 });
      if (isHeadless) snapRigLockImmediate(ctrl?.getState?.(), params.ensureTargetOpenRigId, false);
    }
    return { unlocked: true, rigId, targetOpened: params.ensureTargetOpenRigId || null };
  }

  if (action === 'transportRelockTwistlocks') {
    const rigId = params.rigId || 'A';
    ctrl?.toggleRigLock?.(rigId, true, { trailerMinY: 0 });
    if (isHeadless) snapRigLockImmediate(ctrl?.getState?.(), rigId, true);
    return { locked: true, rigId };
  }

  if (action === 'transportTransferToTarget') {
    const dt = layout?.dropTarget;
    if (dt && phy?.hookTarget) {
      transitions?.startLateralTransfer?.({ targetX: dt.x, targetZ: dt.z, durSec: params.durSec || 6.2 });
      return { transferred: true, target: dt };
    }
    return { transferred: false };
  }

  if (action === 'transportReturnToOrigin') {
    if (phy?.hookTarget) {
      transitions?.startLateralTransfer?.({ targetX: 0, targetZ: 0, durSec: params.durSec || 5.0 });
      return { returned: true };
    }
    return { returned: false };
  }

  if (action === 'transportPrecisionSetDown' || action === 'transportSmoothSetDown') {
    let targetSupportY = Number.isFinite(params.targetSupportY) ? params.targetSupportY : (layout?.dropTarget?.y ?? 0);
    if (params.rigId) {
      const targetRig = layout?.rigs?.find((r) => r.rigId === params.rigId);
      if (targetRig) {
        const seatOff = (Number(targetRig.trailer?.twCount) || 0) >= 4 ? TWISTLOCK_HOUSING_SEAT_OFFSET_M : 0;
        targetSupportY = (Number(targetRig.transform?.deckY) || 1.45) + seatOff;
      }
    }
    const started = transitions?.startPrecisionSetDown?.({ targetSupportY, durSec: params.durSec || 5.8 });
    if (!started && typeof win?.beginSmoothSetDown === 'function') win.beginSmoothSetDown();
    return { settingDown: Boolean(started || typeof win?.beginSmoothSetDown === 'function'), targetSupportY };
  }
  return null;
}
