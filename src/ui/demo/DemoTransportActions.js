// @purpose: Điều phối kịch bản Demo 3D nhánh Xe/Moóc (mở 4/4 gù Twistlock an toàn, nhấc tách/chuyển làn không cắt cáp đè xe & Snapshot/Restore 100% trạng thái từng gù FL/FR/RL/RR)
import { getCachedTransferLayout } from '../../graphics/TransportRigBuilder.js';

export function isTransportScenarioActive(state) {
  return Boolean(state?.transportMode && state.transportMode !== 'none');
}

export function captureTransportDemoSnapshot(win, state) {
  const interlock = win?.__SAFELIFT_TWISTLOCK_INTERLOCK__?.getState?.() || null;
  const locksByRig = {};
  if (interlock?.rigs) {
    for (const [rid, rig] of Object.entries(interlock.rigs)) {
      locksByRig[rid] = {};
      for (const [cid, c] of Object.entries(rig.locks || {})) {
        locksByRig[rid][cid] = c.status === 'LOCKED';
      }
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

export function restoreTransportDemoSnapshot(win, state, snap) {
  if (!snap || !snap.active) return false;
  const ctrl = win?.__SAFELIFT_TWISTLOCK_INTERLOCK__ || null;
  const tp = win?.__SAFELIFT_TRANSPORT_PHYSICS__ || null;
  tp?.reset?.(win?.sceneRenderer?.scene || null);
  if (ctrl && snap.locksByRig) {
    for (const [rid, corners] of Object.entries(snap.locksByRig)) {
      for (const [cid, wantLock] of Object.entries(corners)) {
        ctrl.toggleRigLock?.(rid, Boolean(wantLock), { cornerId: cid, trailerMinY: 0 });
      }
    }
    // Snap lock angles immediately on restore so post-Demo state matches pre-Demo 100%
    const cur = ctrl.getState?.();
    if (cur?.rigs) {
      for (const [rid, corners] of Object.entries(snap.locksByRig)) {
        const r = cur.rigs[rid];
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
  }
  return true;
}

export function executeTransportDemoAction(action, params = {}, { state, phy, transitions, win } = {}) {
  const ctrl = win?.__SAFELIFT_TWISTLOCK_INTERLOCK__ || null;
  const layout = getCachedTransferLayout(state || {});

  if (action === 'transportUnlockTwistlocks') {
    const rigId = params.rigId || 'A';
    ctrl?.toggleRigLock?.(rigId, false, { trailerMinY: 0 });
    // Ensure headless/unit environments immediately settle unlock state when RAF isn't running
    const stLock = ctrl?.getState?.();
    if (stLock?.rigs?.[rigId] && typeof win?.requestAnimationFrame !== 'function') {
      const r = stLock.rigs[rigId];
      r.status = 'UNLOCKED'; r.angleRad = 0; r.targetAngleRad = 0;
      for (const c of Object.values(r.locks || {})) { c.status = 'UNLOCKED'; c.angleRad = 0; c.targetAngleRad = 0; }
    }
    return { unlocked: true, rigId };
  }

  if (action === 'transportRelockTwistlocks') {
    const rigId = params.rigId || 'A';
    ctrl?.toggleRigLock?.(rigId, true, { trailerMinY: 0 });
    return { locked: true, rigId };
  }

  if (action === 'transportTransferToTarget') {
    const dt = layout?.dropTarget;
    if (dt && phy?.hookTarget) {
      transitions?.startLateralTransfer?.({ targetX: dt.x, targetZ: dt.z, durSec: params.durSec || 6.0 });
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

  if (action === 'transportSmoothSetDown') {
    if (typeof win?.beginSmoothSetDown === 'function') {
      win.beginSmoothSetDown();
      return { settingDown: true };
    }
    return { settingDown: false };
  }
  return null;
}
