// @purpose: Máy trạng thái có điều kiện (Guard-Driven FSM) thuần SI cho quy trình cẩu bờ STS Direct / OHF — không đạt guard thì giữ pha chờ nhịp kế, cấm nhảy cóc/teleport (0 DOM, 0 Three.js)

export const STS_FSM_STATES = Object.freeze([
  'IDLE',
  'APPROACH',
  'LAND',
  'LOCK',
  'UNLOCK_SOURCE',
  'CHECK_LIFT',
  'LIFT',
  'TRAVERSE',
  'LOWER',
  'SEAT',
  'LOCK_TARGET',
  'UNLOCK_SPREADER',
  'RAISE_EMPTY',
  'STOW_FLIPPERS',
  'STS_FAULT_DRILL',
  'RECOVER_SMOOTH',
  'COMPLETE'
]);

const NEXT_ORDER = Object.freeze({
  IDLE: 'APPROACH',
  APPROACH: 'LAND',
  LAND: 'LOCK',
  LOCK: 'UNLOCK_SOURCE',
  UNLOCK_SOURCE: 'CHECK_LIFT',
  CHECK_LIFT: 'LIFT',
  LIFT: 'TRAVERSE',
  TRAVERSE: 'LOWER',
  LOWER: 'SEAT',
  SEAT: 'LOCK_TARGET',
  LOCK_TARGET: 'UNLOCK_SPREADER',
  UNLOCK_SPREADER: 'RAISE_EMPTY',
  RAISE_EMPTY: 'STOW_FLIPPERS',
  STOW_FLIPPERS: 'STS_FAULT_DRILL',
  STS_FAULT_DRILL: 'RECOVER_SMOOTH',
  RECOVER_SMOOTH: 'COMPLETE',
  COMPLETE: 'COMPLETE'
});

export const STS_GUARD_LIMITS = Object.freeze({
  pinTolM: 0.003,
  seatTolM: 0.005,
  checkLiftClearM: 0.35,
  raiseEmptyClearM: 1.0,
  flippersStowedDeg: 170
});

/**
 * Evaluates hard physical precondition guards before allowing a state transition.
 * Pre-Roll may start motion early, NEVER bypass lock/unlock safety guards.
 */
export function evaluateStsTransitionGuard(fromState, toState, tel = {}) {
  const pinErr = Number.isFinite(tel.pinErrorM) ? Math.abs(tel.pinErrorM) : Infinity;
  const heightAboveRoof = Number.isFinite(tel.heightAboveRoofM) ? Math.abs(tel.heightAboveRoofM) : Infinity;
  const stsLocked = Boolean(tel.stsLocked);
  const srcHasTw = Boolean(tel.sourceHasTwistlocks);
  const srcUnlocked = !srcHasTw || Boolean(tel.sourceTrailerUnlocked);
  const tgtHasTw = Boolean(tel.targetHasTwistlocks);
  const tgtLocked = !tgtHasTw || Boolean(tel.targetTrailerLocked);
  const clearanceM = Number(tel.cargoClearanceM) || 0;
  const emptyLiftM = Number(tel.emptySpreaderClearM) || 0;
  const flippersDeg = Number(tel.flippersDeg) || 0;
  const distToTargetXZ = Number.isFinite(tel.distToTargetXZM) ? tel.distToTargetXZM : Infinity;

  if (toState === 'LOCK') {
    const ok = pinErr <= STS_GUARD_LIMITS.pinTolM && heightAboveRoof <= STS_GUARD_LIMITS.seatTolM;
    return { allowed: ok, reason: ok ? 'landed_within_3mm' : `unseated(pin=${(pinErr * 1000).toFixed(1)}mm,h=${(heightAboveRoof * 1000).toFixed(1)}mm)` };
  }
  if (toState === 'UNLOCK_SOURCE') {
    const ok = stsLocked;
    return { allowed: ok, reason: ok ? 'sts_locked_4_of_4' : 'sts_not_locked_4_of_4' };
  }
  if (toState === 'CHECK_LIFT') {
    const ok = stsLocked && srcUnlocked;
    return { allowed: ok, reason: ok ? 'source_unlocked_ready' : (!stsLocked ? 'sts_unlocked_cannot_lift' : 'source_trailer_still_locked') };
  }
  if (toState === 'LIFT') {
    const ok = stsLocked && srcUnlocked && clearanceM >= STS_GUARD_LIMITS.checkLiftClearM;
    return { allowed: ok, reason: ok ? 'check_lift_verified' : `check_lift_incomplete(clr=${clearanceM.toFixed(2)}m)` };
  }
  if (toState === 'TRAVERSE') {
    const ok = stsLocked && clearanceM >= 2.0;
    return { allowed: ok, reason: ok ? 'safe_vertical_clearance' : `clearance_low(${clearanceM.toFixed(2)}m)` };
  }
  if (toState === 'LOWER') {
    const ok = stsLocked && distToTargetXZ <= 0.15;
    return { allowed: ok, reason: ok ? 'over_target_zone' : `traverse_incomplete(dXZ=${distToTargetXZ.toFixed(2)}m)` };
  }
  if (toState === 'SEAT') {
    const ok = stsLocked && distToTargetXZ <= 0.01;
    return { allowed: ok, reason: ok ? 'aligned_for_seat' : `align_incomplete(dXZ=${(distToTargetXZ * 1000).toFixed(1)}mm)` };
  }
  if (toState === 'LOCK_TARGET') {
    const ok = clearanceM <= 0.015 && distToTargetXZ <= STS_GUARD_LIMITS.seatTolM;
    return { allowed: ok, reason: ok ? 'seated_on_target' : `not_seated(clr=${(clearanceM * 1000).toFixed(1)}mm)` };
  }
  if (toState === 'UNLOCK_SPREADER') {
    const ok = tgtLocked && clearanceM <= 0.015;
    return { allowed: ok, reason: ok ? 'target_secured_4_of_4' : 'target_trailer_not_locked' };
  }
  if (toState === 'RAISE_EMPTY') {
    const ok = !stsLocked && tgtLocked;
    return { allowed: ok, reason: ok ? 'spreader_unlocked_safe_to_raise' : (stsLocked ? 'spreader_still_locked' : 'target_trailer_not_locked') };
  }
  if (toState === 'STOW_FLIPPERS') {
    const ok = !stsLocked && emptyLiftM >= STS_GUARD_LIMITS.raiseEmptyClearM;
    return { allowed: ok, reason: ok ? 'spreader_clear_for_stow' : `empty_lift_low(${emptyLiftM.toFixed(2)}m)` };
  }
  if (toState === 'STS_FAULT_DRILL') {
    const ok = flippersDeg >= STS_GUARD_LIMITS.flippersStowedDeg;
    return { allowed: ok, reason: ok ? 'flippers_stowed' : `flippers_open(${flippersDeg.toFixed(0)}deg)` };
  }
  return { allowed: true, reason: 'ok' };
}

export function createStsDemoStateMachine({ initialState = 'IDLE' } = {}) {
  let state = STS_FSM_STATES.includes(initialState) ? initialState : 'IDLE';
  let elapsedInStateSec = 0;
  let holdCount = 0;
  const history = [{ state, tSec: 0, reason: 'init' }];

  const reset = (next = 'IDLE') => {
    state = STS_FSM_STATES.includes(next) ? next : 'IDLE';
    elapsedInStateSec = 0;
    holdCount = 0;
    history.length = 0;
    history.push({ state, tSec: 0, reason: 'reset' });
  };

  const requestTransition = (toState, tel = {}, tSec = 0) => {
    if (!STS_FSM_STATES.includes(toState) || toState === state) {
      return { transitioned: false, state, holdReason: 'same_or_invalid', retryNextBeat: false };
    }
    const guard = evaluateStsTransitionGuard(state, toState, tel);
    if (!guard.allowed) {
      holdCount++;
      return { transitioned: false, state, holdReason: guard.reason, retryNextBeat: true };
    }
    state = toState;
    elapsedInStateSec = 0;
    history.push({ state, tSec: +Number(tSec || 0).toFixed(3), reason: guard.reason });
    return { transitioned: true, state, holdReason: null, retryNextBeat: false };
  };

  const tryAdvance = (tel = {}, dt = 1 / 60, tSec = 0) => {
    elapsedInStateSec += Math.max(0, Number(dt) || 0);
    const next = NEXT_ORDER[state] || 'COMPLETE';
    return requestTransition(next, tel, tSec);
  };

  return {
    reset,
    requestTransition,
    tryAdvance,
    getState: () => state,
    getElapsedInStateSec: () => elapsedInStateSec,
    getHoldCount: () => holdCount,
    getHistory: () => history.slice()
  };
}
