// @purpose: Điều khiển Over-Travel Slack-Off (0..5cm), Backlash (+2.5cm), Khóa liên động Landing Pin (LED Vàng/Xanh/Đỏ) & truyền tải 9.5–12.2t ngáng STS xuống rơ-moóc cho cả thao tác tay /app/ lẫn Demo
import { resolveSpreaderMassKg } from '../core/demo/ChassisLandingProfile.js';
import { STS_SUITE_ISO } from '../core/sts/StsSuiteSpecs.js';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const DEG_TO_RAD = Math.PI / 180;

export const STS_LANDING_LIMITS = Object.freeze({
  overTravelMaxM: 0.050,
  backlashTakeupM: 0.025,
  landingPinGapMaxM: 0.006,
  landingPinTensionMax: 0.25,
  headblockMaxTiltDeg: 1.40
});

export function createStsLandingPinState() {
  return {
    slackM: 0,
    overTravelM: 0,
    backlashRemainingM: 0,
    backlashTakenM: 0,
    headblockTiltDeg: 0,
    hoistTensionRatio: 1.0,
    landingPinsPressed: false,
    canToggleTwistlock: false,
    spreaderSeatedMassKg: 0,
    ledState: 'RED',
    lastNotifiedSpreaderKg: -1,
    lastLandedVisual: null
  };
}

/**
 * Pure SI step for STS Headblock Over-Travel Slack-Off, mechanical backlash takeup (+2.5cm),
 * Landing Pin interlock (gap <= 6mm && hoistTensionRatio < 0.25) and LED state (AMBER/GREEN/RED).
 */
export function stepStsLandingPinAndSlack(ctrl, {
  gapM = 0,
  hookY = 0,
  nominalSeatedHookY = 0,
  spreaderMassKg = 11200,
  stsLocked = false,
  hoistCmdVy = 0,
  profileSample = null
} = {}, dt = 1 / 60) {
  if (!ctrl) return null;
  const safeDt = clamp(Number(dt) || (1 / 60), 0.001, 0.05);
  const gap = Math.max(0, Number(gapM) || 0);
  const sprKg = clamp(Number(spreaderMassKg) || 11200, 9500, 12200);

  if (profileSample) {
    ctrl.overTravelM = clamp(Number(profileSample.headblockOverTravelM) || 0, 0, STS_LANDING_LIMITS.overTravelMaxM);
    ctrl.slackM = clamp(Number(profileSample.hoistCableSlackM) || ctrl.overTravelM, 0, STS_LANDING_LIMITS.overTravelMaxM);
    ctrl.backlashTakenM = clamp(Number(profileSample.backlashTakeupM) || 0, 0, STS_LANDING_LIMITS.backlashTakeupM);
    ctrl.backlashRemainingM = Math.max(0, STS_LANDING_LIMITS.backlashTakeupM - ctrl.backlashTakenM);
    ctrl.headblockTiltDeg = clamp(Number(profileSample.headblockTiltDeg) || 0, 0, 1.8);
    ctrl.hoistTensionRatio = clamp(Number(profileSample.hoistTensionRatio) ?? 1.0, 0, 1);
    ctrl.landingPinsPressed = Boolean(profileSample.landingPinsPressed);
    ctrl.canToggleTwistlock = ctrl.landingPinsPressed;
    ctrl.spreaderSeatedMassKg = Math.max(0, Number(profileSample.spreaderSeatedMassKg) || 0);
    ctrl.ledState = profileSample.stsLocked ? 'GREEN' : (ctrl.landingPinsPressed ? 'AMBER' : 'RED');
    return ctrl;
  }

  const rawOver = gap <= 0.012 ? clamp(nominalSeatedHookY - hookY, 0, STS_LANDING_LIMITS.overTravelMaxM) : 0;
  const rising = hoistCmdVy > 0.01 || (hookY > nominalSeatedHookY + 0.002);

  if (rawOver > 0.001) {
    ctrl.overTravelM = rawOver;
    ctrl.slackM = rawOver;
    ctrl.backlashRemainingM = STS_LANDING_LIMITS.backlashTakeupM;
    ctrl.backlashTakenM = 0;
  } else if (rising && ctrl.backlashRemainingM > 0 && gap <= 0.015) {
    const stepUp = Math.max(0.001, Math.abs(hoistCmdVy || 0.35) * safeDt);
    ctrl.overTravelM = Math.max(0, ctrl.overTravelM - stepUp);
    ctrl.slackM = ctrl.overTravelM;
    if (ctrl.overTravelM <= 0.0005) {
      const taken = Math.min(ctrl.backlashRemainingM, stepUp);
      ctrl.backlashRemainingM = Math.max(0, ctrl.backlashRemainingM - taken);
      ctrl.backlashTakenM = STS_LANDING_LIMITS.backlashTakeupM - ctrl.backlashRemainingM;
    }
  } else {
    ctrl.overTravelM = 0;
    ctrl.slackM = 0;
    if (gap > 0.02) {
      ctrl.backlashRemainingM = 0;
      ctrl.backlashTakenM = STS_LANDING_LIMITS.backlashTakeupM;
    }
  }

  if (gap > 0.015) {
    ctrl.hoistTensionRatio = 1.0;
  } else if (ctrl.overTravelM > 0.001) {
    ctrl.hoistTensionRatio = clamp(1 - ctrl.overTravelM / 0.026, 0.04, 0.98);
  } else if (ctrl.backlashRemainingM > 0.001) {
    const frac = ctrl.backlashTakenM / STS_LANDING_LIMITS.backlashTakeupM;
    ctrl.hoistTensionRatio = clamp(0.10 + frac * 0.45, 0.10, 0.55);
  } else {
    ctrl.hoistTensionRatio = rising ? 1.0 : 0.32;
  }

  ctrl.landingPinsPressed = (gap <= STS_LANDING_LIMITS.landingPinGapMaxM)
    && (ctrl.hoistTensionRatio < STS_LANDING_LIMITS.landingPinTensionMax);
  ctrl.canToggleTwistlock = ctrl.landingPinsPressed;
  ctrl.headblockTiltDeg = +((ctrl.slackM / STS_LANDING_LIMITS.overTravelMaxM) * STS_LANDING_LIMITS.headblockMaxTiltDeg).toFixed(3);
  ctrl.spreaderSeatedMassKg = ctrl.landingPinsPressed
    ? sprKg
    : (gap <= 0.010 ? Math.round(sprKg * (1 - ctrl.hoistTensionRatio)) : 0);
  ctrl.ledState = stsLocked ? 'GREEN' : (ctrl.landingPinsPressed ? 'AMBER' : 'RED');
  return ctrl;
}

function getStsSuiteHandle(win, phy = null) {
  const b0Grp = phy?.beams?.[0]?.group || null;
  if (b0Grp?.userData?.stsSuiteHandle) return b0Grp.userData.stsSuiteHandle;
  const sg = win?.spreaderRootGroup || win?.__LIFTING_RUNTIME__?.spreaderRootGroup
    || win?.sceneRenderer?.scene?.children?.find?.((o) => o?.userData?.stsSuiteHandle || o?.userData?.isoStsHandle) || null;
  return sg?.userData?.stsSuiteHandle || sg?.userData?.isoStsHandle || null;
}

/** Applies zero-alloc Headblock over-travel dip/tilt, 8-rope slack sway, Landing Pin LED & trailer combined load. */
export function applyStsLandingSlackVisuals({ state, phy, win = typeof window !== 'undefined' ? window : null, ctrl, rigId = null } = {}) {
  if (!ctrl) return false;
  if (state) {
    state.stsLandedPins = ctrl.landingPinsPressed;
    state.stsLedState = ctrl.ledState;
    state.stsCanToggleTwistlock = ctrl.canToggleTwistlock;
  }
  if (phy) phy._stsLandingState = ctrl;

  const suite = getStsSuiteHandle(win, phy);
  if (suite) {
    if (ctrl.lastLandedVisual !== ctrl.landingPinsPressed && typeof suite.setState === 'function') {
      ctrl.lastLandedVisual = ctrl.landingPinsPressed;
      suite.setState({ landed: ctrl.landingPinsPressed }, false);
    }
    if (typeof suite.step === 'function') suite.step(1 / 60);
    const hb = suite.parts?.headblockSingle;
    if (hb) {
      delete hb.userData._v83BaseY;
      const activeFleet = suite.state?.fleet || 'twin_sts';
      const baseY = activeFleet === 'ohf'
        ? STS_SUITE_ISO.OHF_CLEAR_H
        : (activeFleet === 'hook_beam' ? (STS_SUITE_ISO.HOOK_BEAM_TOP_Y - STS_SUITE_ISO.HEADBLOCK_BASE_Y) : 0);
      const dropY = ctrl.overTravelM * 0.85;
      hb.position.y = baseY - dropY;
      hb.rotation.z = ctrl.headblockTiltDeg * DEG_TO_RAD;
      const ropes = hb.userData?.hoistRopesGroup;
      if (ropes) {
        const slackFrac = clamp(ctrl.slackM / STS_LANDING_LIMITS.overTravelMaxM, 0, 1);
        ropes.rotation.z = -ctrl.headblockTiltDeg * 0.65 * DEG_TO_RAD;
        ropes.scale.x = 1 + slackFrac * 0.032;
      }
    }
  }

  const slot = rigId || (state?.transportMode === 'trailer_to_trailer' && (phy?.cargoPos?.z || 0) > 2.0 ? 'B' : (state?.transportMode && state.transportMode !== 'none' ? 'A' : null));
  if (slot && Math.abs(ctrl.spreaderSeatedMassKg - ctrl.lastNotifiedSpreaderKg) >= 250) {
    ctrl.lastNotifiedSpreaderKg = ctrl.spreaderSeatedMassKg;
    const cargoMassKg = Math.max(0, (Number(state?.weight) || 24) * 1000);
    const cargoGrounded = (phy?.groundClearance || 0) <= 0.06;
    win?.__SAFELIFT_TRANSPORT_PHYSICS__?.notifyCombinedLoadChange?.(slot, {
      cargoMassKg: cargoGrounded ? cargoMassKg : 0,
      spreaderSeatedMassKg: cargoGrounded ? ctrl.spreaderSeatedMassKg : 0
    });
  }
  return true;
}

/** Lightweight <=5L delegate entry point for manual /app/ STS seating & headblock hoist/lower. */
export function syncManualStsLandingAndSlack({ state, phy, beam, roofContactY, headblockGapM = 0.22, dt = 1 / 60, win = typeof window !== 'undefined' ? window : null } = {}) {
  if (!state || !phy || !beam?.x) return null;
  if (phy._v83DemoLandingActive) return phy._stsLandingState || null;
  const ctrl = phy._v83ManualLandingCtrl || (phy._v83ManualLandingCtrl = createStsLandingPinState());
  const gapM = Math.max(0, beam.x.y - roofContactY);
  const nominalHookY = roofContactY + headblockGapM;
  const sprKg = resolveSpreaderMassKg({ stsSizeFt: state.stsSizeFt, stsTwinLift: state.stsTwinLift });
  const out = stepStsLandingPinAndSlack(ctrl, {
    gapM,
    hookY: Number(phy.hookPos?.y) || nominalHookY,
    nominalSeatedHookY: nominalHookY,
    spreaderMassKg: sprKg,
    stsLocked: state.stsTwistlocksLocked !== false,
    hoistCmdVy: Number(phy.hoistSpeed || phy.hookVel?.y || 0)
  }, dt);
  applyStsLandingSlackVisuals({ state, phy, win, ctrl: out });
  return out;
}
