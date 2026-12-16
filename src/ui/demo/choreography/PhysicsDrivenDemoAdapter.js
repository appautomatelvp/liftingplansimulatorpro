// @purpose: Cầu nối Demo thuần vật lý 1 trục (Hook-Driven) cho đủ 6 loại dầm × 4 bối cảnh: chỉ dẫn hướng hookTarget, tự khóa cặp Moóc×Hàng hợp lệ & nối phá hủy v7.3B bãi trống (SafeLift3D v7.4)
import { isTrailerCompatibleWithCargo } from '../../../core/TransportCompatibilityMatrix.js';

const BEAM_ALIASES = Object.freeze({
  modular_spreader: 'spreader', spreader: 'spreader',
  lifting_beam: 'lifting_beam', h_beam: 'frame', frame: 'frame',
  sts_spreader: 'container_spreader', container_spreader: 'container_spreader',
  bridle_sling: 'none', none: 'none',
  basket_spreader: 'basket', basket: 'basket'
});

export function normalizeDemoBeamType(beamType = 'spreader') {
  return BEAM_ALIASES[String(beamType || 'spreader').toLowerCase()] || String(beamType || 'spreader');
}

export function isDirectRigidStsMode(state = {}) {
  const b = normalizeDemoBeamType(state?.beamType);
  return b === 'container_spreader' && (state?.stsAttachMode || 'direct') !== 'cable';
}

/** Syncs Demo HUD 8 chapter pill labels to the active rig traits (never shows "STS Dock" on Basket/H-Beam/Spreader). */
export function buildTraitAwareHudChapters(baseChapters = [], state = {}) {
  const directSts = isDirectRigidStsMode(state);
  const hasTransport = Boolean(state?.transportMode && state.transportMode !== 'none');
  return (baseChapters || []).map((ch) => {
    if (!ch || directSts) return ch;
    if (ch.id === 'unlock' || /STS/i.test(`${ch.vi || ''} ${ch.en || ''}`)) {
      return { ...ch, vi: hasTransport ? 'Hồi 2 · Nhớm Cáp & Mở 4/4 Gù' : 'Hồi 2 · Nhớm Cáp S-Curve', en: hasTransport ? 'Act 2 · Pretension & Unlock 4/4' : 'Act 2 · Sling Pre-Tension' };
    }
    if (ch.id === 'transfer') return { ...ch, vi: 'Hồi 3 · Check-Lift & Parabol', en: 'Act 3 · Check-Lift & Parabolic' };
    return ch;
  });
}

/** Picks a guaranteed 0mm-clipping compatible trailer ID for the active cargo when Demo starts. */
export function pickSafeTrailerForCargo(state = {}) {
  const isoCode = String(state?.isoCode || '').toUpperCase();
  const isIso = Boolean(isoCode) || /container|tank|flatrack|reefer|opentop|hardtop|platform/i.test(String(state?.cargoType || ''));
  const lenM = Number(state?.L) || 6.058;
  const isTank = /^22T|^42T/.test(isoCode) || String(state?.cargoType || '').toLowerCase().includes('tank');
  if (!isIso) return lenM > 9.5 ? 'FLATBED_STD_40FT' : 'LOWBED_5AXLE_RAMPS';
  if (isTank && lenM < 9.0) return 'ISO_TANK_20FT_DROPFRAME';
  if (lenM >= 13.0) return 'EXTENDABLE_COMBI_EU';
  if (lenM >= 9.0) return 'SKELETON_40FT_STRAIGHT';
  return 'SKELETON_20FT_2AXLE';
}

/**
 * Single-axis Hook-Driven step for Demo motion:
 * - Soft-sling/chain rigs (!isDirectSts): commands ONLY `phy.hookTarget` so beam, cables, shackles,
 *   pendulum sway and 3-DOF trailer A/B suspension respond 100% by real physics (never teleports cargoPos/Quat).
 * - Direct rigid STS/OHF: retains full Port SOP precision seating & sway visualization.
 */
export function applyHookDrivenMotionStep({ state, phy, sample, hookAboveBottom, cargoH = 2.591, pointBY = 0 } = {}) {
  if (!phy?.hookTarget || !sample) return { mode: 'none' };
  const isDirectSts = isDirectRigidStsMode(state);
  const nextHookY = sample.y + hookAboveBottom;
  phy.hookTarget.x = sample.x;
  phy.hookTarget.y = nextHookY;
  phy.hookTarget.z = sample.z;
  phy.hoistSpeed = 0;
  phy.autoHoistActive = true;
  phy._setDownActive = false;

  if (isDirectSts) {
    if (state) state.cargoYawDeg = +sample.offsetYawDeg.toFixed(3);
    if (!phy.hoist?.kin && phy.hookPos) {
      phy.hookPos.x = sample.x; phy.hookPos.y = nextHookY; phy.hookPos.z = sample.z;
      if (phy.cargoPos) {
        phy.cargoPos.x = sample.x; phy.cargoPos.y = sample.y + cargoH * 0.5; phy.cargoPos.z = sample.z;
        phy.groundClearance = Math.max(0, sample.y - pointBY);
      }
    }
    if (phy.cargoQuat?.set && Math.abs(sample.swayRollDeg) > 0.001) {
      const halfR = (sample.swayRollDeg * Math.PI) / 360;
      phy.cargoQuat.set(Math.sin(halfR), 0, 0, Math.cos(halfR));
    }
    return { mode: 'sts_direct_sop', hookY: nextHookY };
  }

  // Headless unit-test fallback ONLY when no hoist kinematics & no live cables exist
  if (!phy.hoist?.kin && !(Array.isArray(phy.cables) && phy.cables.length > 0) && phy.hookPos) {
    phy.hookPos.x = sample.x; phy.hookPos.y = nextHookY; phy.hookPos.z = sample.z;
  }
  return { mode: 'hook_driven_physics', hookY: nextHookY };
}

/** Selects the highest-tension intact leg cable (or first live leg) for realistic rupture testing. */
export function pickMaxLoadLiveLeg({ state, phy } = {}) {
  const cables = Array.isArray(phy?.cables) ? phy.cables : [];
  let best = null, bestT = -1;
  for (let i = 0; i < cables.length; i++) {
    const c = cables[i];
    if (!c || c.broken || c.role !== 'leg') continue;
    const t = Number(c.tensionT ?? phy?.legTensions?.[c.index] ?? 0) || 0;
    if (!best || t > bestT) { best = c; bestT = t; }
  }
  if (best) return { role: 'leg', index: best.index ?? 0, simCable: best, tensionT: bestT };
  const legs = state?.gear?.legs || [];
  for (let i = 0; i < legs.length; i++) {
    if (legs[i] && !legs[i].broken) return { role: 'leg', index: i, simCable: null, tensionT: 0 };
  }
  return null;
}

export function createPhysicsDrivenDemoAdapter({ getState, getPhy, getWin } = {}) {
  let sanitizeSnap = null;

  /** Auto-locks valid Trailer×Cargo pairing & relieves cable overstretch before Demo starts (restored 100% on Esc). */
  const sanitizeDemoContextBeforeStart = () => {
    const st = getState?.(), phy = getPhy?.(), win = getWin?.();
    if (!st) return { sanitized: false };
    sanitizeSnap = {
      transportMode: st.transportMode || 'none', trailerAId: st.transportTrailerAId || null, trailerBId: st.transportTrailerBId || null,
      changedTrailer: false, gearBackup: null
    };
    if (!isDirectRigidStsMode(st) && st.gear) {
      const snapArr = (arr) => (arr || []).map((r) => (r ? { swlT: r.swlT, mblT: r.mblT, lengthM: r.lengthM, userSet: r.userSet } : null));
      sanitizeSnap.gearBackup = { uppers: snapArr(st.gear.uppers), legs: snapArr(st.gear.legs), wllPerLeg: st.wllPerLeg, cables: (phy?.cables || []).map((c) => c?.swlT) };
      const W = Math.max(4, Number(st.weight) || 24), nU = Math.max(1, (st.gear.uppers || []).length), nL = Math.max(1, (st.gear.legs || []).length);
      const minU = Math.ceil(((W * 1.35) / nU / 0.38) * 1.75 / 2) * 2, minL = Math.ceil(((W * 1.25) / nL / 0.50) * 1.65 / 2) * 2;
      const bump = (arr, minSwl) => (arr || []).forEach((r) => { if (r && (Number(r.swlT) || 0) < minSwl) { r.swlT = minSwl; r.mblT = minSwl * (Number(r.sf) || 5); } });
      bump(st.gear.uppers, minU); bump(st.gear.legs, minL);
      st.wllPerLeg = Math.max(Number(st.wllPerLeg) || 12, minL);
      (phy?.cables || []).forEach((c) => {
        if (!c) return;
        const m = c.role === 'upper' ? minU : minL;
        if ((Number(c.swlT) || 0) < m) c.swlT = m;
        c._isFlashing = false; c._hasFlashedForAngle = false; c._angleDanger = false;
      });
    }

    const hasTransport = Boolean(st.transportMode && st.transportMode !== 'none');
    if (hasTransport) {
      const isoCode = String(st.isoCode || '').toUpperCase();
      const isIso = Boolean(isoCode) || /container|tank|flatrack|reefer|opentop|hardtop|platform/i.test(String(st.cargoType || ''));
      const compatOpts = { isIsoContainer: isIso, isoCode, isTank: /^22T|^42T/.test(isoCode), isFlatRack: /^22P|^42P|^45P|^L5P|^29P/.test(isoCode) };
      const cargoL = Number(st.L) || 6.058;
      const safeId = pickSafeTrailerForCargo(st);
      if (st.transportTrailerAId && !isTrailerCompatibleWithCargo(st.transportTrailerAId, cargoL, compatOpts)) {
        st.transportTrailerAId = safeId; sanitizeSnap.changedTrailer = true;
      }
      if (st.transportMode === 'trailer_to_trailer' && st.transportTrailerBId && !isTrailerCompatibleWithCargo(st.transportTrailerBId, cargoL, compatOpts)) {
        st.transportTrailerBId = safeId; sanitizeSnap.changedTrailer = true;
      }
      if (sanitizeSnap.changedTrailer) {
        win?.__LIFTING_RUNTIME__?.transportPanel?.syncAll?.({ resetCargoPose: true });
      }
    }

    if (!isDirectRigidStsMode(st) && phy?.cables?.length) {
      phy.autoHoistActive = false; phy.hoistSpeed = 0; phy._trialLiftActive = false; phy._setDownActive = false;
      if (phy.hookPos && phy.hookTarget) {
        phy.hookTarget.x = phy.hookPos.x; phy.hookTarget.y = phy.hookPos.y; phy.hookTarget.z = phy.hookPos.z;
        if (phy.hoist?.kin) { phy.hoist.kin.x = phy.hookPos.x; phy.hoist.kin.y = phy.hookPos.y; phy.hoist.kin.z = phy.hookPos.z; phy.hoist.vel?.set?.(0, 0, 0); phy.hoist.off?.set?.(0, 0, 0); }
      }
      phy.hookVel?.set?.(0, 0, 0); (phy.beams || []).forEach((b) => { b?.v?.set?.(0, 0, 0); b?.w?.set?.(0, 0, 0); });
      win?.relieveCableOverstretch?.({ rising: false, margin: 0.010, persistToState: true });
      if (phy.beams?.length && phy.hookPos) {
        const mx = phy.hookPos.x, my = phy.hookPos.y - 0.56, mz = phy.hookPos.z;
        phy.cables.forEach((c) => {
          if (!c || c.broken || c.role !== 'upper' || c.b?.kind !== 'body' || !c.b.body?.x) return;
          const bx = c.b.body.x, loc = c.b.local || { x: 0, y: 0, z: 0 }, span = Math.hypot((bx.x + loc.x) - mx, (bx.y + loc.y) - my, (bx.z + loc.z) - mz);
          if (span > 0.25 && Math.abs((c.L0 || 0) - span) > 0.001) { c.L0 = Math.max(0.25, span - 0.0005); c.designL0 = c.L0; const rec = st.gear?.uppers?.[c.index]; if (rec) { rec.lengthM = c.L0; rec.userSet = true; } }
        });
      }
    }
    return { sanitized: sanitizeSnap.changedTrailer, mode: isDirectRigidStsMode(st) ? 'sts_direct_sop' : 'hook_driven_physics' };
  };

  /** Connects real v7.3B SlingRuptureDebrisFx into open-yard WIND_AND_CABLE_EVENT (never cuts over trailers). */
  const triggerOpenYardCableEvent = () => {
    const st = getState?.(), phy = getPhy?.(), win = getWin?.();
    if (!st || !phy) return { cut: false };
    if (Boolean(st.transportMode && st.transportMode !== 'none') && !phy._demoOnSafeOpenPad) return { cut: false, skippedTransport: true };
    if (isDirectRigidStsMode(st)) return { cut: false, skippedRigidSts: true };
    const target = pickMaxLoadLiveLeg({ state: st, phy });
    if (!target) return { cut: false };
    const idx = target.index;
    if (Array.isArray(st.gear?.legs) && st.gear.legs[idx]) st.gear.legs[idx].broken = true;
    if (target.simCable) target.simCable.broken = true;
    win?.SafeLiftUnifiedPhysics?.cutCable?.(idx, 'leg');
    const cPos = phy.cargoPos || { x: 0, y: 2.5, z: 0 }, hPos = phy.hookPos || { x: 0, y: 7.0, z: 0 };
    const matType = String(st.gear?.legs?.[idx]?.type || st.slingType || 'chain').toLowerCase();
    const diaMm = Number(st.gear?.legs?.[idx]?.diaMm) || (matType === 'chain' ? 16 : 20);
    win?.SafeLiftDestructionFx?.onSlingRupture?.({
      linkId: `leg_${idx}`, material: matType,
      breakPos: { x: 0.5 * (cPos.x + hPos.x), y: 0.5 * (cPos.y + hPos.y) + 0.4, z: 0.5 * (cPos.z + hPos.z) },
      tangentDir: { x: cPos.x - hPos.x, y: cPos.y - hPos.y, z: cPos.z - hPos.z },
      snapTensionN: Math.max(12000, (target.tensionT || 4) * 9810), diameterMm: diaMm
    });
    phy.shakeAmp = Math.max(phy.shakeAmp || 0, 0.24);
    return { cut: true, role: 'leg', index: idx, material: matType };
  };

  /** Restores sanitized trailer selection and clears 100% of v7.3B destruction FX on Demo end / Esc. */
  const restoreDemoContextAfterStop = () => {
    const st = getState?.(), win = getWin?.();
    win?.SafeLiftDestructionFx?.reset?.();
    if (sanitizeSnap?.gearBackup && st?.gear) {
      const rest = (arr, bk) => (bk || []).forEach((v, i) => { if (v && arr?.[i]) { arr[i].swlT = v.swlT; arr[i].mblT = v.mblT; arr[i].lengthM = v.lengthM; arr[i].userSet = v.userSet; } });
      rest(st.gear.uppers, sanitizeSnap.gearBackup.uppers); rest(st.gear.legs, sanitizeSnap.gearBackup.legs);
      if (sanitizeSnap.gearBackup.wllPerLeg !== undefined) st.wllPerLeg = sanitizeSnap.gearBackup.wllPerLeg;
      (getPhy?.()?.cables || []).forEach((c, i) => { if (c && sanitizeSnap.gearBackup.cables?.[i] !== undefined) c.swlT = sanitizeSnap.gearBackup.cables[i]; });
    }
    if (sanitizeSnap && st && sanitizeSnap.changedTrailer) {
      st.transportTrailerAId = sanitizeSnap.trailerAId; st.transportTrailerBId = sanitizeSnap.trailerBId;
      win?.__LIFTING_RUNTIME__?.transportPanel?.syncAll?.({ resetCargoPose: true });
    }
    sanitizeSnap = null;
    return true;
  };

  /** Prepares rig safety interlocks & taut hook datum when jumping directly to Act >= 2 on Demo HUD. */
  const prepareRigForChapterJump = (chapterIndex = 0) => {
    const st = getState?.(), phy = getPhy?.(), win = getWin?.();
    if (!st || chapterIndex < 1) return false;
    if (chapterIndex === 1 && isDirectRigidStsMode(st)) {
      st.stsTwistlocksLocked = false;
      if (phy?.cargoPos && st.transportMode !== 'none' && Number.isFinite(st.transportSupportY)) {
        phy.cargoPos.y = Number(st.transportSupportY) + (Number(st.H) || 2.591) * 0.5;
        phy.groundClearance = 0;
      }
      return true;
    }
    if (chapterIndex < 2) return false;
    const isTransport = Boolean(st.transportMode && st.transportMode !== 'none');
    if (isTransport && chapterIndex <= 5) {
      const ctrl = win?.__SAFELIFT_TWISTLOCK_INTERLOCK__, cur = ctrl?.getState?.();
      ['A', 'B'].forEach((rid) => {
        const r = cur?.rigs?.[rid]; if (!r) return;
        ctrl.toggleRigLock?.(rid, false, { trailerMinY: 0 });
        r.status = 'UNLOCKED'; r.angleRad = 0; r.targetAngleRad = 0;
        for (const c of Object.values(r.locks || {})) { c.status = 'UNLOCKED'; c.angleRad = 0; c.progress = 1; }
      });
    }
    if (isDirectRigidStsMode(st)) { st.stsTwistlocksLocked = true; st.stsFlippersDown = false; }
    else if (phy?.cables?.length) {
      phy._demoSnapHookToTaut = true;
      win?.relieveCableOverstretch?.({ rising: false, margin: 0.015, persistToState: true });
    }
    return true;
  };

  return {
    sanitizeDemoContextBeforeStart, prepareRigForChapterJump, triggerOpenYardCableEvent, restoreDemoContextAfterStop,
    getControlMode: () => (isDirectRigidStsMode(getState?.()) ? 'sts_direct_sop' : 'hook_driven_physics')
  };
}
