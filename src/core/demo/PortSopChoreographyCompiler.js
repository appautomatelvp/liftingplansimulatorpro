// @purpose: Trình biên dịch Quy trình Nghiệp vụ Cảng SOP 8 Hồi thuần SI khớp Beat-Grid & Pre-Roll đón đầu quán tính cơ học (0 DOM, 0 Three.js)
import {
  MEASURED_TRACK_SPEC,
  MECHANICAL_PRE_ROLL_SEC,
  getScaledMusicalActs,
  computePreRollTriggerSec,
  snapToNearestStrongBeat
} from './DemoBeatGridSpec.js';

const DEFAULT_DURATION_SEC = MEASURED_TRACK_SPEC.durationSec;

function resolveMechanicalLeadSec(actionType) {
  if (/APPROACH_WITH_FLIPPERS|FLIPPER/i.test(actionType)) return MECHANICAL_PRE_ROLL_SEC.flippers;
  if (/STS_LOCK|SOURCE_UNLOCK|TARGET_LOCK/i.test(actionType)) return MECHANICAL_PRE_ROLL_SEC.twistlock;
  if (/CHECK_LIFT/i.test(actionType)) return MECHANICAL_PRE_ROLL_SEC.checkLiftBrake;
  if (/JAMMED_CORNER/i.test(actionType)) return MECHANICAL_PRE_ROLL_SEC.jammedCornerClimax;
  if (/WIND_AND_CABLE/i.test(actionType)) return MECHANICAL_PRE_ROLL_SEC.cableDropClimax;
  return 0;
}

const ph = (id, actIndex, weight, actionType, cameraShot, captionVi, captionEn, params = {}) => (
  { id, actIndex, weight: Math.max(0.4, weight), actionType, cameraShot, captionVi, captionEn, params }
);

function buildStsBranchesPhases(traits) {
  const { cargo, source, target, weightFeel } = traits;
  const isOhf = traits.branch === 'B_STS_OHF';
  const toSlot = target.active ? (traits.laneCount === 2 ? 'B' : 'A') : null;
  const fromSlot = source.active ? 'A' : null;
  const phases = [
    ph('ESTABLISH_QUAY', 0, 1.3, 'ESTABLISH_SCENE', 'ESTABLISHING_HERO',
      `HỒI 1 · TOÀN CẢNH CẦU BẾN — ${cargo.isoCode || 'CONTAINER'} (${cargo.massT}t) · ${isOhf ? 'NGÁNG STS + KHUNG OHF +2.0m' : 'NGÁNG STS CHỤP TRỰC TIẾP'}`,
      `ACT 1 · QUAYSIDE OVERVIEW — ${cargo.isoCode || 'CONTAINER'} (${cargo.massT}t) · ${isOhf ? 'STS + OHF +2.0m FRAME' : 'DIRECT STS SPREADER'}`,
      { clearFirst: true, skyTime: '09:00', windMs: 3.5, rainMmH: 0 })
  ];

  if (source.hasTipperHydraulics) {
    phases.push(ph('TIPPER_LOWER_VERIFY', 0, 0.7, 'TIPPER_LOWER_VERIFY', 'BOLSTER_SIGHTLINE_PRECISION',
      'HỒI 1 · KIỂM TRA HẠ PHẲNG TI BEN THỦY LỰC MOÓC A VỀ 0.0° TRƯỚC KHI CẨU',
      'ACT 1 · VERIFYING TRAILER A HYDRAULIC TIPPER FULLY RETRACTED TO 0.0°',
      { rigId: 'A', targetAngleDeg: 0 }));
  }

  phases.push(
    ph('APPROACH_WITH_FLIPPERS_DOWN', 1, 1.1, 'APPROACH_WITH_FLIPPERS_DOWN', 'FLIPPER_TWISTLOCK_MACRO',
      'HỒI 2 · TIẾP CẬN +2.5 m — HẠ CHÂN VỊT FLIPPERS THỦY LỰC MƯỢT 180° → 0° (GÙ STS MỞ 0° · LED ĐỎ)',
      'ACT 2 · +2.5 m APPROACH — DEPLOYING HYDRAULIC FLIPPERS 180° → 0° (STS UNLOCKED 0° · RED LED)',
      { approachHeightM: 2.5, flippersTargetDeg: 0, flippersDurSec: 1.2, stsLocked: false, ledState: 'RED' }),
    ph('MICRO_JOG_AND_SEAT', 1, 1.3, 'MICRO_JOG_AND_SEAT', 'FLIPPER_TWISTLOCK_MACRO',
      `HỒI 2 · HẠ RÙA (${weightFeel.creepSpeedMps} m/s) — FLIPPERS ÔM GÓC, NHẤP MICRO-JOG CĂN LỖ GÙ → 4/4 LANDED (LED VÀNG)`,
      `ACT 2 · CREEP LOWER (${weightFeel.creepSpeedMps} m/s) — FLIPPER GUIDE, MICRO-JOG SEAT → 4/4 LANDED (AMBER LED)`,
      { creepSpeedMps: weightFeel.creepSpeedMps, misalignX: 0.09, misalignZ: -0.06, misalignYawDeg: 1.2, landedToleranceM: 0.003, ledState: 'AMBER' })
  );

  if (isOhf) {
    phases.push(ph('OHF_CLEARANCE_INSPECT', 1, 0.9, 'OHF_CLEARANCE_INSPECT', 'BOLSTER_SIGHTLINE_PRECISION',
      `HỒI 2 · KIỂM CHỨNG TĨNH KHÔNG KHUNG OHF +2.00 m VƯỢT HÀNG QUÁ KHỔ OOG (${cargo.oogOverHeightM} m · 0 mm CẮT XUYÊN)`,
      `ACT 2 · VERIFYING +2.00 m OHF HEADROOM CLEARANCE OVER OOG CARGO (${cargo.oogOverHeightM} m · 0 mm CLIP)`,
      { ohfClearHeightM: 2.0, oogOverHeightM: cargo.oogOverHeightM }));
  }

  phases.push(ph('STS_LOCK_AND_FLIPPERS_RETRACT', 1, 1.2, 'STS_LOCK_AND_FLIPPERS_RETRACT', 'FLIPPER_TWISTLOCK_MACRO',
    'HỒI 2 · KHÓA GÙ STS 0° → 90° (0.85 s · LED XANH) → NÂNG GỌN FLIPPERS 0° → 180° (1.2 s) THOÁT VƯỚNG',
    'ACT 2 · LOCKING STS TWISTLOCKS 0° → 90° (0.85 s · GREEN LED) → RETRACTING FLIPPERS 0° → 180° (1.2 s)',
    { stsLocked: true, lockDurSec: 0.85, ledState: 'GREEN', flippersTargetDeg: 180, flippersDurSec: 1.2 }));

  if (source.hasTrailerTwistlocks) {
    phases.push(
      ph('SOURCE_UNLOCK_INTERLOCK', 1, 1.0, 'SOURCE_UNLOCK_INTERLOCK', 'BOGIE_WEIGHT_LOW',
        'HỒI 2 · CÔNG NHÂN MỞ GÙ MOÓC A LỆCH NHỊP (FL+FR → RL+RR · 90° → 0°)',
        'ACT 2 · STAGGERED TRAILER A TWISTLOCK UNLOCK (FL+FR → RL+RR · 90° → 0°)',
        { rigId: 'A', staggerSec: 0.22, targetLocked: false, ensureTargetOpenRigId: target.hasTrailerTwistlocks ? toSlot : null }),
      ph('JAMMED_CORNER_RR_RECOVERY', 3, 1.4, 'JAMMED_CORNER_RR_RECOVERY', 'BOGIE_WEIGHT_LOW',
        '⚠️ HỒI 4 · TÌNH HUỐNG QUÊN MỞ 1/4 GÙ GÓC RR MOÓC A → BÊNH GÓC & BÁO ĐỘNG ĐỎ → DỪNG HẠ, MỞ RR & AN TOÀN!',
        '⚠️ ACT 4 · FORGOTTEN 1/4 RR CORNER LOCK ON RIG A → CORNER LIFT & RED ALARM → STOP, LOWER, UNLOCK RR!',
        { rigId: 'A', jammedCorner: 'RR', alarmTrigger: 'TWISTLOCK_LOCKED_LIFT_HAZARD', recoverUnlock: true })
    );
  } else {
    phases.push(ph('OPEN_YARD_WIND_GUST_CHECK', 3, 1.1, 'WIND_GUST_STABILITY', 'ESTABLISHING_HERO',
      '💨 HỒI 4 · KIỂM THỬ CHỐNG LẮC ACTIVE ANTI-SWAY TRONG GIÓ GIẬT BẾN CẢNG 16 m/s',
      '💨 ACT 4 · ACTIVE ANTI-SWAY VERIFICATION UNDER 16 m/s QUAYSIDE GUSTS',
      { windMs: 16, gust: true, rainMmH: 20, activeAntiSway: true }));
  }

  phases.push(
    ph('CHECK_LIFT_WEIGHT_FEEL', 2, 1.1, 'CHECK_LIFT_WEIGHT_FEEL', 'BOGIE_WEIGHT_LOW',
      `HỒI 3 · NHẤC THỬ CHECK-LIFT +0.40 m (${cargo.massT}t · DỪNG PHANH ${weightFeel.checkLiftHoldSec} s) & GIẢI TẢI PHUỘC MOÓC A`,
      `ACT 3 · CHECK-LIFT +0.40 m (${cargo.massT}t · BRAKE HOLD ${weightFeel.checkLiftHoldSec} s) & RIG A SUSPENSION REBOUND`,
      { clearanceM: 0.40, holdSec: weightFeel.checkLiftHoldSec, accelScale: weightFeel.hoistAccelScale, fromSlot }),
    ph('PARABOLIC_TRANSFER', 5, 1.8, 'PARABOLIC_TRANSFER', 'PARABOLIC_CHASE',
      `HỒI 6 · BAY QUỸ ĐẠO PARABOL (ĐỈNH 4.0–5.0 m · GIA TỐC ${Math.round(weightFeel.trolleyAccelScale * 100)}%) SANG ${target.active ? 'MOÓC B' : 'BÃI ĐÍCH'}`,
      `ACT 6 · PARABOLIC ARC (4.0–5.0 m PEAK · ${Math.round(weightFeel.trolleyAccelScale * 100)}% ACCEL) TO ${target.active ? 'RIG B' : 'TARGET PAD'}`,
      { peakMinM: 4.0, peakMaxM: 5.0, arcHeightM: 4.3, accelScale: weightFeel.trolleyAccelScale, fromSlot, toSlot }),
    ph('TARGET_APPROACH_MICRO_SEAT', 6, 1.5, 'TARGET_APPROACH_MICRO_SEAT', target.active ? 'CHASSIS_BOLSTER_SIGHTLINE' : 'BOLSTER_SIGHTLINE_PRECISION',
      `HỒI 7 · HẠ FLIPPERS 0° CĂN HƯỚNG — HẠ RÙA, CẠ NHẸ GÓC (${target.has3DofSuspension ? 'PHUỘC NHÚN 3-DOF' : 'BÃI PHẲNG'}) → NHỚM +0.30 m → NGỒI KHÍT <= 2 mm`,
      `ACT 7 · FLIPPERS 0° ALIGN — CREEP LOWER, CORNER GRAZE (${target.has3DofSuspension ? '3-DOF SUSPENSION' : 'FLAT PAD'}) → +0.30 m RE-HOIST → FLUSH <= 2 mm`,
      { flippersTargetDeg: 0, rehoistM: 0.30, seatTolM: 0.002, toSlot, expectedSagM: weightFeel.expectedSuspensionSagM }),
    ph('TARGET_LOCK_AND_STS_RELEASE', 7, 1.3, 'TARGET_LOCK_AND_STS_RELEASE', 'DEPARTURE_PULLBACK',
      target.hasTrailerTwistlocks
        ? 'HỒI 8 · KHÓA 4/4 GÙ MOÓC ĐÍCH → MỞ GÙ STS 90°→0° (LED ĐỎ) → GẬP FLIPPERS 180° → RÚT NGÁNG TRỐNG +2.2 m'
        : 'HỒI 8 · NGỒI ỔN ĐỊNH → MỞ GÙ STS 90°→0° (LED ĐỎ) → GẬP FLIPPERS 180° → RÚT NGÁNG TRỐNG +2.2 m',
      target.hasTrailerTwistlocks
        ? 'ACT 8 · LOCK 4/4 TARGET TWISTLOCKS → UNLOCK STS 90°→0° (RED LED) → RETRACT FLIPPERS 180° → CLEAR +2.2 m'
        : 'ACT 8 · SEATED CLEAN → UNLOCK STS 90°→0° (RED LED) → RETRACT FLIPPERS 180° → CLEAR +2.2 m',
      { lockTargetRigId: target.hasTrailerTwistlocks ? toSlot : null, stsLocked: false, flippersTargetDeg: 180, retractClearM: 2.2 })
  );
  return phases;
}

function buildFlexibleRiggingPhases(traits) {
  const { cargo, rigging, source, target, weightFeel } = traits;
  const toSlot = target.active ? (traits.laneCount === 2 ? 'B' : 'A') : null;
  const sloshVi = cargo.sloshSensitive ? ' · GIẢM 40% GIA TỐC CHỐNG SÓNG SÁNH TANK' : '';
  const sloshEn = cargo.sloshSensitive ? ' · -40% ACCEL ANTI-SLOSH TANK' : '';
  const phases = [
    ph('SLACK_DRAPE_INSPECT', 0, 1.2, 'SLACK_DRAPE_INSPECT', 'ESTABLISHING_HERO',
      `HỒI 1 · KIỂM TRA CÁP CHÙNG MỀM (T = 0 N · BẢO TOÀN CUNG L0)${sloshVi}`,
      `ACT 1 · SLACK SLING DRAPE INSPECTION (T = 0 N · EXACT L0 ARC)${sloshEn}`,
      { clearFirst: true, skyTime: '09:00', windMs: 3.5, rainMmH: 0, enforceSlackZeroTension: true })
  ];

  if (source.hasTipperHydraulics) {
    phases.push(ph('TIPPER_LOWER_VERIFY', 0, 0.7, 'TIPPER_LOWER_VERIFY', 'BOLSTER_SIGHTLINE_PRECISION',
      'HỒI 1 · HẠ PHẲNG TI BEN THỦY LỰC MOÓC A VỀ 0.0° TRƯỚC KHI NHỚM CÁP',
      'ACT 1 · RETRACTING TRAILER A TIPPER RAM TO 0.0° BEFORE PRETENSION',
      { rigId: 'A', targetAngleDeg: 0 }));
  }
  if (source.hasTrailerTwistlocks) {
    phases.push(ph('SOURCE_UNLOCK_INTERLOCK', 1, 0.9, 'SOURCE_UNLOCK_INTERLOCK', 'BOGIE_WEIGHT_LOW',
      'HỒI 2 · MỞ 4/4 GÙ MOÓC A (FL+FR → RL+RR · 90° → 0°)',
      'ACT 2 · UNLOCKING 4/4 TRAILER A TWISTLOCKS (FL+FR → RL+RR · 90° → 0°)',
      { rigId: 'A', staggerSec: 0.22, targetLocked: false }));
  }

  phases.push(
    ph('PRETENSION_TAKEUP', 1, 1.2, 'PRETENSION_TAKEUP', 'FLIPPER_TWISTLOCK_MACRO',
      `HỒI 2 · NHỚM CÁP PRE-TENSION (CÁP TRÊN → CÁP DƯỚI CĂNG ĐỀU · GIA TỐC ${Math.round(weightFeel.hoistAccelScale * 100)}%)`,
      `ACT 2 · SLING PRE-TENSION TAKE-UP (UPPER → LOWER EQUALIZED · ${Math.round(weightFeel.hoistAccelScale * 100)}% ACCEL)`,
      { accelScale: weightFeel.hoistAccelScale, sloshSensitive: cargo.sloshSensitive }),
    ph('CHECK_LIFT_COG_AND_BETA', 2, 1.2, 'CHECK_LIFT_COG_AND_BETA', 'BOGIE_WEIGHT_LOW',
      `HỒI 3 · NHẤC THỬ +0.35 m (${cargo.massT}t · DỪNG ${weightFeel.checkLiftHoldSec} s) — SOI LỆCH TÂM CoG & GÓC SLING β`,
      `ACT 3 · CHECK-LIFT +0.35 m (${cargo.massT}t · HOLD ${weightFeel.checkLiftHoldSec} s) — CoG & SLING ANGLE β CHECK`,
      { clearanceM: 0.35, holdSec: weightFeel.checkLiftHoldSec, vectors: true, cog: true, angleGizmo: true }),
    ph('TAGLINE_AND_SWIVEL_TRANSFER', 3, 1.7, 'TAGLINE_AND_SWIVEL_TRANSFER', 'PARABOLIC_CHASE',
      rigging.hasRamshornSwivel
        ? 'HỒI 4 · XOAY MÓC RAMSHORN SL-CHB65 CĂN YAW + BAY PARABOL 4–5 m & DÂY MỒI TAGLINE'
        : `HỒI 4 · BAY PARABOL 4–5 m & GIỮ HƯỚNG DÂY MỒI TAGLINE${sloshVi}`,
      rigging.hasRamshornSwivel
        ? 'ACT 4 · RAMSHORN SWIVEL YAW ALIGN (SL-CHB65) + 4–5 m PARABOLIC ARC & TAGLINE'
        : `ACT 4 · 4–5 m PARABOLIC TRANSFER & TAGLINE DIRECTIONAL CONTROL${sloshEn}`,
      { peakMinM: 4.0, peakMaxM: 5.0, accelScale: weightFeel.trolleyAccelScale, ramshornSwivelDeg: rigging.hasRamshornSwivel ? 90 : 0, taglineActive: rigging.hasTagline })
  );

  if (source.hasTrailerTwistlocks) {
    phases.push(ph('JAMMED_CORNER_RR_RECOVERY', 4, 1.2, 'JAMMED_CORNER_RR_RECOVERY', 'BOGIE_WEIGHT_LOW',
      '⚠️ HỒI 5 · KIỂM TRA SỰ CỐ KẸT GÙ GÓC RR → DỪNG AN TOÀN, MỞ KHÓA & ỔN ĐỊNH',
      '⚠️ ACT 5 · JAMMED RR CORNER LOCK DRILL → SAFE STOP, UNLOCK & RECOVER',
      { rigId: 'A', jammedCorner: 'RR', alarmTrigger: 'TWISTLOCK_LOCKED_LIFT_HAZARD', recoverUnlock: true }));
  } else {
    phases.push(ph('WIND_AND_CABLE_EVENT', 4, 1.4, 'WIND_AND_CABLE_EVENT', 'PARABOLIC_CHASE',
      '⛈️ HỒI 5 · GIÓ GIẬT CẤP 8 + LỆCH TÂM CoG / CẮT 1 NHÁNH CÁP XPBD TRÊN BÃI TRỐNG & HỒI PHỤC 100%',
      '⛈️ ACT 5 · FORCE 8 GUST + ECCENTRIC CoG / OPEN-YARD 1-SLING XPBD CUT & 100% RECOVERY',
      { windMs: 19, gust: true, rainMmH: 45, allowCutOnOpenPad: true, recoverAfter: true }));
  }

  phases.push(
    ph('PRECISION_TOUCHDOWN', 5, 1.3, 'PRECISION_TOUCHDOWN', 'BOLSTER_SIGHTLINE_PRECISION',
      `HỒI 6 · HẠ CHẬM (${weightFeel.creepSpeedMps} m/s) NGỒI KHÍT ĐÍCH <= 2 mm`,
      `ACT 6 · PRECISION CREEP TOUCHDOWN (${weightFeel.creepSpeedMps} m/s) <= 2 mm`,
      { creepSpeedMps: weightFeel.creepSpeedMps, seatTolM: 0.002, toSlot }),
    ph('TARGET_LOCK_AND_SLACK_OFF', 6, 1.2, 'TARGET_LOCK_AND_SLACK_OFF', 'DEPARTURE_PULLBACK',
      'HỒI 7–8 · KHÓA CHẶT ĐÍCH & HẠ CHÙNG MÓC ĐỂ CÁP VÕNG MỀM BẢO TOÀN CUNG L0 (0 mm XUYÊN VỎ)',
      'ACT 7–8 · SECURE TARGET & SLACK-OFF HOOK FOR NATURAL L0 CATENARY DRAPE (0 mm CLIP)',
      { lockTargetRigId: target.hasTrailerTwistlocks ? toSlot : null, slackOffDropM: 0.55 })
  );
  return phases;
}

function buildDualHookUpendPhases(traits) {
  const { cargo, weightFeel } = traits;
  return [
    ph('DUAL_PRETENSION', 0, 1.2, 'DUAL_PRETENSION', 'ESTABLISHING_HERO', `HỒI 1–2 · ĐỒNG BỘ 2 MÓC CẨU (MAIN + TAIL) NHỚM CĂNG CÁP (${cargo.massT}t)`, `ACT 1–2 · DUAL-HOOK (MAIN + TAIL) SYNCHRONIZED PRE-TENSION (${cargo.massT}t)`, { clearFirst: true, accelScale: weightFeel.hoistAccelScale }),
    ph('DUAL_LIFT_CLEAR', 2, 1.4, 'DUAL_LIFT_CLEAR', 'BOGIE_WEIGHT_LOW', 'HỒI 3–4 · NHẤC ĐỒNG BỘ 2 MÓC RỜI ĐÀ KÊ GỖ +1.2 m GIỮ THĂNG BẰNG', 'ACT 3–4 · SYNCHRONIZED DUAL-HOOK LIFT +1.2 m CLEAR OF DUNNAGE', { clearanceM: 1.2, holdSec: weightFeel.checkLiftHoldSec }),
    ph('UPEND_0_TO_90_TAIL_CLEAR', 4, 2.0, 'UPEND_0_TO_90_TAIL_CLEAR', 'PARABOLIC_CHASE', 'HỒI 5–6 · DỰNG ĐỨNG MƯỢT 0° → 90° GIỮ ĐUÔI KIỆN CÁCH SÀN > 0.35 m (0 mm CHẠM SÀN)', 'ACT 5–6 · SMOOTH 0° → 90° UPENDING WITH > 0.35 m TAIL GROUND CLEARANCE', { targetPitchDeg: 90, minTailClearanceM: 0.35 }),
    ph('TAIL_HOOK_SLACK_OFF', 6, 1.4, 'TAIL_HOOK_SLACK_OFF', 'DEPARTURE_PULLBACK', 'HỒI 7–8 · THẢ CHÙNG MÓC ĐUÔI TAIL HOOK #2 & ĐỊNH VỊ THẲNG ĐỨNG AN TOÀN', 'ACT 7–8 · TAIL HOOK #2 SLACK-OFF & VERTICAL POSITIONING COMPLETE', { slackTailHook: true })
  ];
}

/** Compiles deterministic, trait-accurate Port SOP Choreography normalized to tNorm ∈ [0, 1]. */
export function compilePortDemoChoreography(traits, totalDurationSec = DEFAULT_DURATION_SEC) {
  const dur = Math.max(45, Number(totalDurationSec) || DEFAULT_DURATION_SEC);
  const rawPhases = traits.branch === 'D_DUAL_HOOK_UPEND'
    ? buildDualHookUpendPhases(traits)
    : ((traits.branch === 'A_STS_DIRECT' || traits.branch === 'B_STS_OHF')
      ? buildStsBranchesPhases(traits)
      : buildFlexibleRiggingPhases(traits));

  const scaledActs = getScaledMusicalActs(dur);
  const totalW = rawPhases.reduce((s, p) => s + p.weight, 0) || 1;
  let acc = 0;
  const phases = rawPhases.map((p) => {
    const tNormStart = acc / totalW;
    acc += p.weight;
    const tNormEnd = Math.min(1, acc / totalW);
    const tStartRaw = +(tNormStart * dur).toFixed(2);
    const targetBeatSec = snapToNearestStrongBeat(tStartRaw, dur);
    const preRollLeadSec = resolveMechanicalLeadSec(p.actionType);
    const preRollTriggerSec = computePreRollTriggerSec(targetBeatSec, preRollLeadSec);
    const musicalAct = scaledActs[Math.max(0, Math.min(scaledActs.length - 1, p.actIndex))] || scaledActs[0];
    return Object.freeze({
      id: p.id, actIndex: p.actIndex, musicalActId: musicalAct.actId,
      actionType: p.actionType, cameraShot: p.cameraShot,
      captionVi: p.captionVi, captionEn: p.captionEn, params: Object.freeze({ ...p.params }),
      tNormStart: +tNormStart.toFixed(4), tNormEnd: +tNormEnd.toFixed(4),
      tStart: tStartRaw, tEnd: +(tNormEnd * dur).toFixed(2),
      targetBeatSec, preRollLeadSec, preRollTriggerSec
    });
  });

  const chapterMap = new Map();
  for (const p of phases) {
    if (!chapterMap.has(p.actIndex)) {
      chapterMap.set(p.actIndex, { id: p.id.toLowerCase(), tNorm: p.tNormStart, tSec: p.tStart, vi: p.captionVi.slice(0, 34), en: p.captionEn.slice(0, 34) });
    }
  }
  return Object.freeze({ branch: traits.branch, totalDurationSec: dur, traits, phases: Object.freeze(phases), chapters: Object.freeze([...chapterMap.values()]) });
}
