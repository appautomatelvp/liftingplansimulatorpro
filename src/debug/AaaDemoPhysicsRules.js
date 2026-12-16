// @purpose: Cổng luật kiểm định vật lý Demo v8.7.1 (DEMO-P1..P6) chạy mọi khung cố định 1/60s, theo dõi trực tiếp thân ngáng, không sửa ngưỡng Oracle/Fuzzer cũ

export const DEMO_PHYSICS_RULES_META = Object.freeze({
  DEMO_P1: { id: 'DEMO-P1', name: 'Spreader <-> Hook Design Tracking Error', threshold: '<= 0.35 m (STS Direct)' },
  DEMO_P2: { id: 'DEMO-P2', name: 'Locked Container <-> Spreader Relative Pose Drift', threshold: '<= 5 mm' },
  DEMO_P3: { id: 'DEMO-P3', name: 'Kinematic Limits (v <= 4 m/s, a <= 3 m/s^2 normal)', threshold: 'v<=4m/s, a<=3m/s^2' },
  DEMO_P4: { id: 'DEMO-P4', name: 'Physical Cable Inextensibility (<= 1.012*L0) & Zero Slack Tension', threshold: 'ratio<=1.012, T_slack=0' },
  DEMO_P5: { id: 'DEMO-P5', name: 'Sequence Safety Guard (Unlock Before Raise, Seated Before Lock)', threshold: 'guard=true' },
  DEMO_P6: { id: 'DEMO-P6', name: 'Anti-Teleport Spreader Per-Frame Displacement Guard', threshold: '<= 0.15 m/frame' }
});

export const DEMO_PHYSICS_THRESHOLDS = Object.freeze({
  maxHookSpreaderTrackErrM: 0.35,
  maxLockedRelativeDriftM: 0.005,
  maxNormalSpreaderSpeedMps: 4.0,
  maxNormalSpreaderAccelMps2: 3.0,
  maxTautCableStretchRatio: 1.012,
  maxSlackTensionT: 0.01,
  maxSpreaderStepM: 0.15,
  maxLockSeatGapM: 0.005,
  maxLockPinErrM: 0.005
});

function makeViolation(key, frame, tSec, measured, detail = '') {
  const meta = DEMO_PHYSICS_RULES_META[key];
  return { ruleId: meta.id, ruleName: meta.name, frame, tSec: +Number(tSec || 0).toFixed(4), measured, threshold: meta.threshold, detail };
}

/**
 * Stateful per-frame evaluator for DEMO-P1..P6 (every fixed 1/60s frame, zero sparse sampling).
 */
export function createDemoPhysicsRuleEvaluator({ dt = 1 / 60 } = {}) {
  const stepDt = Math.max(1e-4, Number(dt) || (1 / 60));
  let prevSpreaderPos = null;
  let prevSpreaderVel = null;
  let prevStsLocked = null;
  let prevEmptyClearM = 0;
  const violations = [];
  const counts = { 'DEMO-P1': 0, 'DEMO-P2': 0, 'DEMO-P3': 0, 'DEMO-P4': 0, 'DEMO-P5': 0, 'DEMO-P6': 0 };

  const push = (v) => {
    violations.push(v);
    counts[v.ruleId] = (counts[v.ruleId] || 0) + 1;
  };

  const reset = () => {
    prevSpreaderPos = null; prevSpreaderVel = null; prevStsLocked = null; prevEmptyClearM = 0;
    violations.length = 0;
    Object.keys(counts).forEach((k) => { counts[k] = 0; });
  };

  /**
   * Evaluates one fixed-step frame snapshot:
   * { frame, tSec, beamType, stsAttachMode, stsLocked, cargoH, ohfStackM,
   *   hookPos, spreaderPos, cargoPos, expectedHeadblockGapM, cables,
   *   isIntentionalFaultFrame, trailerLockedUnderLoad, pinErrorM, heightAboveRoofM }
   */
  const evaluateFrame = (snap = {}) => {
    const f = Number(snap.frame) || 0;
    const tSec = Number(snap.tSec) || (f * stepDt);
    const fault = Boolean(snap.isIntentionalFaultFrame);
    const isSts = snap.beamType === 'container_spreader' || snap.beamType === 'sts_spreader';
    const isStsDirect = isSts && (snap.stsAttachMode || 'direct') !== 'cable';
    const hP = snap.hookPos || null;
    const sP = snap.spreaderPos || null;
    const cP = snap.cargoPos || null;
    const frameOut = [];

    // DEMO-P1: Spreader <-> hook design tracking error (STS Direct/OHF)
    if (isStsDirect && hP && sP && !fault) {
      const gapY = Number.isFinite(snap.expectedHeadblockGapM) ? snap.expectedHeadblockGapM : 0.22;
      const dxz = Math.hypot((sP.x || 0) - (hP.x || 0), (sP.z || 0) - (hP.z || 0));
      const dy = Math.abs((sP.y || 0) - ((hP.y || 0) - gapY));
      const err = Math.max(dxz, dy);
      if (err > DEMO_PHYSICS_THRESHOLDS.maxHookSpreaderTrackErrM) {
        const v = makeViolation('DEMO_P1', f, tSec, `err=${err.toFixed(3)}m (dXZ=${dxz.toFixed(3)}m, dY=${dy.toFixed(3)}m)`, 'STS Direct tracking');
        push(v); frameOut.push(v);
      }
    }

    // DEMO-P2: Locked container <-> spreader relative pose drift <= 5 mm
    if (isStsDirect && snap.stsLocked === true && sP && cP && !fault) {
      const H = Math.max(0.5, Number(snap.cargoH) || 2.591);
      const ohfM = Number(snap.ohfStackM) || 0;
      const expectedSprY = (cP.y || 0) + H * 0.5 + 0.34 + ohfM;
      const dXZ = Math.hypot((sP.x || 0) - (cP.x || 0), (sP.z || 0) - (cP.z || 0));
      const dY = Math.abs((sP.y || 0) - expectedSprY);
      const drift = Math.hypot(dXZ, dY);
      if (drift > DEMO_PHYSICS_THRESHOLDS.maxLockedRelativeDriftM) {
        const v = makeViolation('DEMO_P2', f, tSec, `drift=${(drift * 1000).toFixed(2)}mm (dXZ=${(dXZ * 1000).toFixed(1)}mm, dY=${(dY * 1000).toFixed(1)}mm)`, 'STS locked drift');
        push(v); frameOut.push(v);
      }
    }

    // DEMO-P3 (kinematic v/a) & DEMO-P6 (spreader anti-teleport > 0.15 m/frame)
    if (sP && prevSpreaderPos) {
      const dx = (sP.x || 0) - prevSpreaderPos.x;
      const dy = (sP.y || 0) - prevSpreaderPos.y;
      const dz = (sP.z || 0) - prevSpreaderPos.z;
      const stepDist = Math.hypot(dx, dy, dz);
      const vx = dx / stepDt, vy = dy / stepDt, vz = dz / stepDt;
      const speed = Math.hypot(vx, vy, vz);
      const accel = prevSpreaderVel ? Math.hypot((vx - prevSpreaderVel.x) / stepDt, (vy - prevSpreaderVel.y) / stepDt, (vz - prevSpreaderVel.z) / stepDt) : 0;

      if (!fault && stepDist > DEMO_PHYSICS_THRESHOLDS.maxSpreaderStepM) {
        const v = makeViolation('DEMO_P6', f, tSec, `stepDist=${stepDist.toFixed(3)}m/frame`, 'Spreader teleport');
        push(v); frameOut.push(v);
      }
      if (!fault && (speed > DEMO_PHYSICS_THRESHOLDS.maxNormalSpreaderSpeedMps || accel > DEMO_PHYSICS_THRESHOLDS.maxNormalSpreaderAccelMps2)) {
        const v = makeViolation('DEMO_P3', f, tSec, `v=${speed.toFixed(3)}m/s, a=${accel.toFixed(2)}m/s^2`, 'Kinematic limit exceeded');
        push(v); frameOut.push(v);
      }
      prevSpreaderVel = { x: vx, y: vy, z: vz };
    }
    if (sP) prevSpreaderPos = { x: sP.x || 0, y: sP.y || 0, z: sP.z || 0 };

    // DEMO-P4: All physical (non-virtual) cables <= 1.012*L0 when taut & T === 0 when slack
    if (Array.isArray(snap.cables) && !fault) {
      for (let i = 0; i < snap.cables.length; i++) {
        const c = snap.cables[i];
        if (!c || c.broken || c.virtualConstraint) continue;
        const L0 = Number(c.L0) || 0;
        if (L0 <= 0.05) continue;
        const len = Math.max(Number(c.chord) || 0, Number(c.arc) || 0);
        const ratio = len / L0;
        const tensionT = Number(c.tensionT) || 0;
        if (ratio > DEMO_PHYSICS_THRESHOLDS.maxTautCableStretchRatio) {
          const v = makeViolation('DEMO_P4', f, tSec, `${c.id || i}: ratio=${ratio.toFixed(4)} (${len.toFixed(3)}/${L0.toFixed(3)}m)`, 'Cable overstretch');
          push(v); frameOut.push(v);
        } else if (len < 0.992 * L0 && tensionT > DEMO_PHYSICS_THRESHOLDS.maxSlackTensionT) {
          const v = makeViolation('DEMO_P4', f, tSec, `${c.id || i}: slackT=${tensionT.toFixed(2)}t at ratio=${ratio.toFixed(3)}`, 'Slack cable has tension');
          push(v); frameOut.push(v);
        }
      }
    }

    // DEMO-P5: Sequence guard (never lock while unseated; never raise empty spreader while locked on a locked trailer)
    if (isStsDirect && !fault) {
      const hAbove = Number(snap.heightAboveRoofM) || 0;
      const pinErr = Number(snap.pinErrorM) || 0;
      if (prevStsLocked === false && snap.stsLocked === true) {
        if (hAbove > DEMO_PHYSICS_THRESHOLDS.maxLockSeatGapM || pinErr > DEMO_PHYSICS_THRESHOLDS.maxLockPinErrM) {
          const v = makeViolation('DEMO_P5', f, tSec, `locked while unseated (h=${(hAbove * 1000).toFixed(1)}mm, pin=${(pinErr * 1000).toFixed(1)}mm)`, 'Lock-before-seat');
          push(v); frameOut.push(v);
        }
      }
      if (snap.stsLocked === true && snap.trailerLockedUnderLoad === true && hAbove > prevEmptyClearM + 0.05 && hAbove > 0.10) {
        const v = makeViolation('DEMO_P5', f, tSec, `raised while locked on locked trailer (h=${hAbove.toFixed(3)}m)`, 'Raise-while-locked');
        push(v); frameOut.push(v);
      }
      prevStsLocked = Boolean(snap.stsLocked);
      prevEmptyClearM = hAbove;
    }

    return frameOut;
  };

  return {
    evaluateFrame,
    reset,
    getSummary: () => ({ total: violations.length, counts: { ...counts }, sample: violations.slice(0, 15) }),
    getViolations: () => violations.slice()
  };
}
