// @purpose: Điều phối Demo 3D v5.9 nhánh Xe/Moóc & Ngáng STS (quỹ đạo Parabol 5 pha lệch→nhớm→micro-jog→ngồi khít, Chụp/Nhả STS, khóa 4/4 gù & Snapshot/Restore 100%)
import { getCachedTransferLayout } from '../../graphics/TransportRigBuilder.js';
import { TWISTLOCK_HOUSING_SEAT_OFFSET_M } from '../../core/TrailerTwistlockInterlock.js';
import { computeSafeDemoEccentricCogX } from '../../core/demo/FlexibleDemoMotionGuard.js';
import { snapshotAndSizeDemoGear, unlockTrailerRigsImmediate } from './choreography/FlexibleRigDemoStabilizer.js';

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
    tipperAngleDeg: Number(state?.transportTipperAngleDeg) || 0,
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
  if (state && snap.tipperAngleDeg !== undefined) {
    state.transportTipperAngleDeg = Number(snap.tipperAngleDeg) || 0;
    tp?.setTipperAngle?.(state.transportTipperAngleDeg, 'A');
  }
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
    const isStsDir = state?.beamType === 'container_spreader' && (state?.stsAttachMode || 'direct') !== 'cable';
    ctrl?.toggleRigLock?.(rigId, false, { trailerMinY: 0 });
    if (isHeadless || !isStsDir) snapRigLockImmediate(ctrl?.getState?.(), rigId, false);
    if (params.ensureTargetOpenRigId) {
      ctrl?.toggleRigLock?.(params.ensureTargetOpenRigId, false, { trailerMinY: 0 });
      if (isHeadless || !isStsDir) snapRigLockImmediate(ctrl?.getState?.(), params.ensureTargetOpenRigId, false);
    }
    if (!isStsDir) { if (phy) phy._twistlockPinned = false; if (state) state._trailerTwistlocksLockedActive = false; }
    return { unlocked: true, rigId, targetOpened: params.ensureTargetOpenRigId || null };
  }

  if (action === 'transportRelockTwistlocks') {
    const rigId = params.rigId || 'A';
    ctrl?.toggleRigLock?.(rigId, true, { trailerMinY: 0 });
    if (isHeadless) snapRigLockImmediate(ctrl?.getState?.(), rigId, true);
    return { locked: true, rigId };
  }

  if (action === 'demoStsDockContainer') {
    const isStsDir = state?.beamType === 'container_spreader' && (state?.stsAttachMode || 'direct') !== 'cable';
    if (isStsDir && transitions?.startStsSpreaderDock) {
      const ok = transitions.startStsSpreaderDock({ durSec: params.durSec || 5.4, misalignX: params.misalignX ?? 0.09, misalignZ: params.misalignZ ?? -0.06 });
      return { stsDockStarted: ok };
    }
    transitions?.startHoistSCurve?.('pretension', { durationSec: params.durSec || 3.0 });
    return { stsDockStarted: false, fallbackPretension: true };
  }

  if (action === 'demoStsReleaseSpreader') {
    const isStsDir = state?.beamType === 'container_spreader' && (state?.stsAttachMode || 'direct') !== 'cable';
    if (isStsDir && transitions?.startStsSpreaderRelease) {
      return { stsReleaseStarted: transitions.startStsSpreaderRelease({ durSec: params.durSec || 3.2, relockRigId: params.relockRigId || null }) };
    }
    return { stsReleaseStarted: false };
  }

  if (action === 'transportParabolicTransferCycle' || action === 'demoParabolicLiftAndSeat') {
    const H = Number(state?.H) || 2.591;
    const startY = phy?.cargoPos ? Math.max(0, Number(phy.cargoPos.y) - H * 0.5) : (Number(state?.transportSupportY) || 0);
    const pointA = { x: Number(phy?.hookTarget?.x) || 0, y: startY, z: Number(phy?.hookTarget?.z) || 0 };
    let pointB = { x: Number(params.targetX ?? 0), y: Number(params.targetSupportY ?? 0), z: Number(params.targetZ ?? 4.8) };
    if (action === 'transportParabolicTransferCycle') {
      const dt = layout?.dropTarget;
      let xB = dt?.x ?? 0;
      let yB = Number.isFinite(params.targetSupportY) ? params.targetSupportY : (dt?.y ?? 0);
      let zB = dt?.z ?? 6.2;
      if (params.rigId) {
        const targetRig = layout?.rigs?.find((r) => r.rigId === params.rigId);
        if (targetRig) {
          const seatOff = (Number(targetRig.trailer?.twCount) || 0) >= 4 ? TWISTLOCK_HOUSING_SEAT_OFFSET_M : 0;
          yB = (Number(targetRig.transform?.deckY) || 1.45) + seatOff;
          if (Array.isArray(targetRig.transform?.rigPos)) { xB = targetRig.transform.rigPos[0]; zB = targetRig.transform.rigPos[2]; }
        }
      }
      pointB = { x: xB, y: yB, z: zB };
    }
    const relockRigId = params.relockRigId || null;
    const modeNow = state?.transportMode || 'none';
    const fromSlot = params.fromSlot !== undefined ? params.fromSlot : (modeNow === 'ground_to_trailer' ? null : 'A');
    const toSlot = params.toSlot !== undefined ? params.toSlot : (params.rigId || (modeNow === 'trailer_to_trailer' ? 'B' : (modeNow === 'ground_to_trailer' ? 'A' : null)));
    const started = transitions?.startParabolicTransferCycle?.({
      pointA, pointB, arcHeightM: params.arcHeightM ?? 3.2, durSec: params.durSec || 21.0,
      misalignX: params.misalignX ?? 0.11, misalignZ: params.misalignZ ?? -0.08, misalignYawDeg: params.misalignYawDeg ?? 1.4,
      fromSlot, toSlot,
      onSeatLock: relockRigId ? () => executeTransportDemoAction('transportRelockTwistlocks', { rigId: relockRigId }, { state, phy, transitions, win }) : null
    });
    return { parabolicStarted: Boolean(started), pointA, pointB };
  }

  if (action === 'transportTransferToTarget') {
    const dt = layout?.dropTarget;
    if (dt && phy?.hookTarget) {
      transitions?.startLateralTransfer?.({ targetX: dt.x, targetZ: dt.z, durSec: params.durSec || 6.2 });
      return { transferred: true, target: dt };
    }
    return { transferred: false };
  }

  if (action === 'transportMoveToSafeOpenPad') {
    // v8.7.1: STS Direct stays over container/rig for STS-family fault drill (never abandon spreader or fly hook away!)
    const isStsDir = state?.beamType === 'container_spreader' && (state.stsAttachMode || 'direct') !== 'cable';
    if (isStsDir) {
      if (phy) phy._demoOnSafeOpenPad = false;
      return { movedToSafePad: false, stsDirectInPlaceFault: true };
    }
    const safeZ = -Math.max(7.2, (Number(state?.W) || 2.438) + 4.8);
    if (phy?.hookTarget) {
      transitions?.startLateralTransfer?.({ targetX: 0, targetZ: safeZ, durSec: params.durSec || 4.5 });
      phy._demoOnSafeOpenPad = true;
      return { movedToSafePad: true, safeZ };
    }
    return { movedToSafePad: false, safeZ };
  }

  if (action === 'demoEccentricCogTilt') {
    const isStsDir = state?.beamType === 'container_spreader' && (state.stsAttachMode || 'direct') !== 'cable';
    const frac = Number(params.cogXFraction) || 0;
    const tiltDeg = Number(params.tiltDeg) || 0;
    const stsSync = transitions?.syncStsForEccentricCogTilt?.({ cogXFraction: frac, tiltDeg }) || null;
    if (isStsDir) {
      // v8.7.1: Keep STS Direct in direct mode, zero forced >=6 deg snap & zero mode swap!
      if (state) { state.cogX = +((Number(state.L) || 6.058) * frac * 0.5).toFixed(3); state.poseLock = false; }
      return { cogX: state?.cogX || 0, tiltDeg: 0, stsSync };
    }
    unlockTrailerRigsImmediate({ state, phy, win, rigIds: params.unlockBeforeLiftRigId ? [params.unlockBeforeLiftRigId, 'A', 'B'] : ['A', 'B'] });
    snapshotAndSizeDemoGear({ state, phy, captureBackup: false });
    const hasDeckOog = Boolean(state?.oogHasCargo !== false && (/flatrack|platform/i.test(String(state?.cargoType || '')) || /^22P|^42P|^45P|^L5P|^29P/i.test(String(state?.isoCode || ''))));
    const targetCogX = computeSafeDemoEccentricCogX({ cargoLengthM: state?.L, cogXFraction: frac, hasDeckOog });
    if (state) {
      state.poseLock = false;
      if (typeof transitions?.startSmoothCogRamp === 'function') transitions.startSmoothCogRamp(targetCogX);
      else state.cogX = targetCogX;
    }
    if (Math.abs(frac) > 0.01 && (phy?.groundClearance || 0) < 0.8) transitions?.startHoistSCurve?.('trialLift', { durationSec: 2.6 });
    return { cogX: targetCogX, tiltDeg, stsSync };
  }

  if (action === 'demoYawShowcase') {
    if (state) state.cargoYawDeg = Number(params.targetYawDeg) || 0;
    return { yawDeg: state?.cargoYawDeg || 0 };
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
    let targetX = layout?.dropTarget?.x ?? Number(phy?.hookTarget?.x) ?? 0;
    let targetZ = layout?.dropTarget?.z ?? Number(phy?.hookTarget?.z) ?? 0;
    if (params.rigId) {
      const targetRig = layout?.rigs?.find((r) => r.rigId === params.rigId);
      if (targetRig) {
        const seatOff = (Number(targetRig.trailer?.twCount) || 0) >= 4 ? TWISTLOCK_HOUSING_SEAT_OFFSET_M : 0;
        targetSupportY = (Number(targetRig.transform?.deckY) || 1.45) + seatOff;
        if (Array.isArray(targetRig.transform?.rigPos)) { targetX = targetRig.transform.rigPos[0]; targetZ = targetRig.transform.rigPos[2]; }
      }
    }
    const useChassis = action === 'transportPrecisionSetDown' && transitions?.startChassisLanding && params.useChassisLanding !== false;
    const started = useChassis
      ? transitions.startChassisLanding({ targetType: params.targetType || (params.rigId ? 'trailer' : null), pointB: { x: targetX, y: targetSupportY, z: targetZ }, toSlot: params.rigId || null, durSec: params.durSec || 10.5 })
      : transitions?.startPrecisionSetDown?.({ targetSupportY, durSec: params.durSec || 5.8 });
    if (!started && typeof win?.beginSmoothSetDown === 'function') win.beginSmoothSetDown();
    return { settingDown: Boolean(started || typeof win?.beginSmoothSetDown === 'function'), targetSupportY };
  }
  return null;
}
