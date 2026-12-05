// @purpose: Xuất sức căng cáp XPBD, kiểm tra ứng suất ma ní và kích hoạt đứt cáp Zone-3 tách từ cables_break.js
import { relieveCableOverstretch } from './GearAutoSizingAndOverstretch.js';
import { legSwl, upperSwl } from './CableSwlAndStaticShares.js';
import { noteCableSnap } from './CableSnapImpulseAndNotice.js';
import { syncCableForceFlowTriggers } from './SnapSparksAndForceFlow.js';
import { computeSharpEdgeDerating } from '../../../core/MaterialFrictionMatrix.js';

export function publishXpbdLoads(deps) {
  const { THREE, phy, state, CAE, RIG, attachWorld, cableIsBroken } = deps;
  for (let i = 0; i < 8; i++) {
    phy.legTensions[i] = 0;
    phy.legSlacks[i] = true;
    phy.legForceN[i] = 0;
    if (i < 8) phy.upperTensions[i] = 0;
  }
  // During take-up, never allow L0 < live span (prevents false Zone-3 snaps)
  if ((phy.hoistSpeed || 0) > 0.01 || phy.autoHoistActive || phy._trialLiftActive) {
    relieveCableOverstretch({ rising: true, margin: 0.01 }, deps);
  }
  const grossLoadT = phy.massBreakdown ? phy.massBreakdown.grossCraneLoadT : (state.weight + (phy.gearWeight || 1.0));
  const evalHwFn = (CAE && CAE.evaluateShackleComponentLoad)
    ? CAE.evaluateShackleComponentLoad
    : (typeof window !== 'undefined' && window.CAE && window.CAE.evaluateShackleComponentLoad);
  (phy.cables || []).forEach(c => {
    const n = c.n || new THREE.Vector3(0, 1, 0);
    const endA = c.a && attachWorld ? attachWorld(c.a) : null;
    const endB = c.b && attachWorld ? attachWorld(c.b) : null;
    const horiz = (endA && endB && RIG && RIG.computeHorizontalSlingAngleDeg)
      ? RIG.computeHorizontalSlingAngleDeg(endA, endB)
      : Math.max(0, Math.min(90, Math.asin(THREE.MathUtils.clamp(Math.abs(n.y), 0, 1)) * 180 / Math.PI));
    c.angleDeg = horiz;
    const slack = !(c.tensionT > 0.02) || cableIsBroken(c);
    if (c.role === 'leg' && c.index < 8 && state.gear.legs[c.index]) {
      const leg = state.gear.legs[c.index];
      phy.legAngleDeg[c.index] = horiz;
      phy.legFactor[c.index] = 1 / Math.max(0.5, Math.abs(n.y));
      phy.legSlacks[c.index] = slack;
      const shock = (phy.shockFrames || 0) > 0 ? Math.min(1.35, Math.max(1.05, phy.shock || 1.18)) : 1;
      // Clamp numerical solver impulse chatter to maximum physical dynamic load
      const maxPhysicalLegT = grossLoadT * 2.0 * (phy.legFactor[c.index] || 1.0);
      const physicalT = Math.min(c.tensionT, maxPhysicalLegT);
      const seen = slack ? 0 : physicalT * shock;
      phy.legTensions[c.index] = seen;
      // Hitch + Sharp-Edge D/d derated SWL — directly reduces effective SWL/MBL when corner protectors are off
      const hitchF = (RIG && RIG.getHitchFactor)
        ? RIG.getHitchFactor(state)
        : 1.0;
      const edgeDerate = computeSharpEdgeDerating({
        bendRatioDd: state.sharpEdgeDd ?? (state.hitchMode && state.hitchMode !== 'direct' ? 2.0 : 6.0),
        cornerProtector: state.cornerProtectors !== false,
        slingType: state.slingType || 'wire'
      });
      c._sharpEdgeDerate = edgeDerate;
      const swlEff = legSwl(c.index, state) * hitchF * edgeDerate.eta;
      const shackleItem = state.gear && state.gear.shackles ? state.gear.shackles[c.index] : null;
      if (evalHwFn) {
        const hwWll = (shackleItem && shackleItem.wllT) || state.shackleWll || Math.max(12, legSwl(c.index, state) * 1.1);
        c._hardwareStress = evalHwFn({
          wllT: hwWll, pinMm: shackleItem && shackleItem.pinDiaMm, jawMm: shackleItem && shackleItem.jawMm,
          loadT: slack ? 0 : seen, bearingOn: c._bearingOn || 'bow', sideAngleDeg: c._sideAngleDeg || 0, hwType: state.hwType || 'bow_shackle'
        });
      }
      const mbl = swlEff * Math.max(1.5, leg.sf || 5);
      c._alarmZone = (!slack && seen > swlEff)
        ? (seen >= mbl ? 3 : 2)
        : 1;
      c._elasticStretchVisual = (c._alarmZone === 2)
        ? Math.min(1, (seen - swlEff) / Math.max(1e-3, mbl - swlEff))
        : 0;
      // Zone 3 only (T ≥ MBL). STS cable first-pick suppresses snaps —
      // take-up impulse spikes were cutting healthy legs mid-hoist.
      const stsCableTakeUp = state.beamType === 'container_spreader'
        && (state.stsAttachMode || 'direct') === 'cable'
        && ((phy.groundClearance || 0) < 0.50 || !!phy._stsCableTakeUp);
      const liftClear = (phy.groundClearance || 0) >= 0.12;
      if (stsCableTakeUp) {
        phy.breakHold[c.index] = 0;
      } else if (!slack && seen >= mbl && liftClear) {
        phy.breakHold[c.index] = (phy.breakHold[c.index] || 0) + 1;
      } else {
        phy.breakHold[c.index] = 0;
      }
      if (phy.breakHold[c.index] >= 36) {
        phy.shock = Math.max(phy.shock || 1, 2.0);
        const legName = (RIG && RIG.resolveCableLabel) ? RIG.resolveCableLabel(c, c.index, state, phy) : `LP${c.index + 1}`;
        noteCableSnap(c, `Cáp ${legName} đứt Zone-3: T=${seen.toFixed(1)} t ≥ MBL ${mbl.toFixed(1)} t (SWL_eff ${swlEff.toFixed(1)} t × SF ${leg.sf || 5}, α≈${horiz.toFixed(0)}°). Cascade shock ≥2.`, undefined, deps);
        phy.legTensions[c.index] = 0;
        phy.legSlacks[c.index] = true;
      }
    }
    if (c.role === 'upper' && c.index < 8 && state.gear.uppers[c.index]) {
      const upper = state.gear.uppers[c.index];
      if (!phy.upperAngleDeg) phy.upperAngleDeg = [];
      phy.upperAngleDeg[c.index] = horiz;
      const shockU = (phy.shockFrames || 0) > 0 ? Math.min(1.35, Math.max(1.05, phy.shock || 1.18)) : 1;
      const maxPhysicalUpperT = grossLoadT * 2.0 * (1 / Math.max(0.4, Math.abs(n.y)));
      const physicalUT = Math.min(c.tensionT, maxPhysicalUpperT);
      const seenU = slack ? 0 : physicalUT * shockU;
      phy.upperTensions[c.index] = seenU;
      if (evalHwFn) {
        const hwWllU = state.shackleWll || Math.max(15, upperSwl(c.index, state) * 1.1);
        c._hardwareStress = evalHwFn({ wllT: hwWllU, loadT: slack ? 0 : seenU, bearingOn: c._bearingOn || 'bow', sideAngleDeg: c._sideAngleDeg || 0, hwType: state.hwType || 'bow_shackle' });
      }
      const mbl = upperSwl(c.index, state) * Math.max(1.5, upper.sf || 5);
      const liftClearU = (phy.groundClearance || 0) >= 0.12;
      if (!slack && !upper.broken && seenU > mbl && liftClearU) phy.upperBreakHold[c.index] += 1;
      else phy.upperBreakHold[c.index] = 0;
      if (phy.upperBreakHold[c.index] >= 36) {
        const upName = (RIG && RIG.resolveCableLabel) ? RIG.resolveCableLabel(c, c.index, state, phy) : `LP${c.index + 1}`;
        noteCableSnap(c, `Cáp ${upName} đứt: sức căng ${seenU.toFixed(1)} t vượt MBL ${mbl.toFixed(1)} t.`, undefined, deps);
        phy.upperTensions[c.index] = 0;
      }
    }
    if (c.role === 'hanger' && state.gear.hangers && state.gear.hangers[c.index]) {
      const hItem = state.gear.hangers[c.index];
      const shockH = (phy.shockFrames || 0) > 0 ? Math.min(1.35, Math.max(1.05, phy.shock || 1.18)) : 1;
      const maxPhysicalHangerT = grossLoadT * 2.0;
      const physicalHT = Math.min(c.tensionT, maxPhysicalHangerT);
      const seenH = slack ? 0 : physicalHT * shockH;
      if (!phy.hangerTensions) phy.hangerTensions = [];
      if (!phy.hangerAngleDeg) phy.hangerAngleDeg = [];
      phy.hangerAngleDeg[c.index] = horiz;
      phy.hangerTensions[c.index] = seenH;
      if (evalHwFn) {
        const hwWllH = state.shackleWll || Math.max(15, (hItem.swlT || 25) * 1.1);
        c._hardwareStress = evalHwFn({ wllT: hwWllH, loadT: slack ? 0 : seenH, bearingOn: c._bearingOn || 'bow', sideAngleDeg: c._sideAngleDeg || 0, hwType: state.hwType || 'bow_shackle' });
      }
      if (!phy.hangerBreakHold) phy.hangerBreakHold = [];
      const mbl = (hItem.swlT || 25) * Math.max(1.5, hItem.sf || 5);
      const liftClearH = (phy.groundClearance || 0) >= 0.12;
      if (!slack && !hItem.broken && seenH > mbl && liftClearH) {
        phy.hangerBreakHold[c.index] = (phy.hangerBreakHold[c.index] || 0) + 1;
      } else {
        phy.hangerBreakHold[c.index] = 0;
      }
      if (phy.hangerBreakHold[c.index] >= 36) {
        const hName = (RIG && RIG.resolveCableLabel) ? RIG.resolveCableLabel(c, c.index, state, phy) : `LP${c.index + 1}`;
        noteCableSnap(c, `Cáp ${hName} đứt: sức căng ${seenH.toFixed(1)} t vượt MBL ${mbl.toFixed(1)} t.`, undefined, deps);
        phy.hangerTensions[c.index] = 0;
      }
    }
  });
  const taut = [];
  for (let i = 0; i < state.lugs.length; i++) if (!phy.legSlacks[i]) taut.push(Math.max(0, Math.min(90, phy.legAngleDeg[i])));
  if (state.beamType && state.beamType !== 'none' && state.beamType !== 'container_spreader' && Array.isArray(phy.upperAngleDeg)) {
    for (let i = 0; i < phy.upperAngleDeg.length; i++) {
      const up = state.gear?.uppers?.[i];
      if (up && !up.broken && (phy.upperTensions?.[i] || 0) > 0.02 && Number.isFinite(phy.upperAngleDeg[i])) {
        taut.push(Math.max(0, Math.min(90, phy.upperAngleDeg[i])));
      }
    }
  }
  if (taut.length) phy.maxAngleVert = Math.max(0, Math.min(90, 90 - Math.min.apply(null, taut)));
  // Slack → taut: spawn red force-flow along the load path
  syncCableForceFlowTriggers(deps);
}
