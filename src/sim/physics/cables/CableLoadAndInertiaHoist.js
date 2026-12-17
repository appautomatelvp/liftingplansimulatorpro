// @purpose: Xuất tải cáp dự phòng, ten-xơ quán tính quanh trọng tâm và bộ tính tốc độ tời nâng/hạ tách từ cables_break.js
import { lugEyeWorld, slingAnchorWorld } from './LiftPointAnchorsAndSpecs.js';
import { legRestLength } from './GearAutoSizingAndOverstretch.js';
import { legSwl, upperSwl, activeUpperIndexes, verticalShares, upperAnchorWorld } from './CableSwlAndStaticShares.js';
import { publishXpbdLoads } from './XpbdLoadPublisher.js';
import { computePendantBrakeArrestShock } from '../../../core/AerodynamicDragAndHoistInertiaSolver.js';

export function publishCableLoads(deps) {
  const { THREE, phy, state, RIG, computeRigPose, upperRestLength } = deps;
  if (phy.cables && phy.cables.length) {
    publishXpbdLoads(deps);
    return;
  }
  const rig = computeRigPose();
  const weightT = state.weight;
  const rCog = new THREE.Vector3(state.cogX, state.cogY, state.cogZ).applyQuaternion(phy.cargoQuat);
  const com = phy.cargoPos.clone().add(rCog);
  const geos = [];
  for (let i = 0; i < 4; i++) {
    const eye = lugEyeWorld(i, deps);
    const anchor = slingAnchorWorld(i, rig, deps);
    const delta = anchor.clone().sub(eye);
    const dist = delta.length();
    const L0 = legRestLength(i, rig.spec, deps);
    const n = dist > 1e-4 ? delta.multiplyScalar(1 / dist) : new THREE.Vector3(0, 1, 0);
    const horiz = Math.max(0, Math.min(90, Math.asin(THREE.MathUtils.clamp(Math.abs(n.y), 0, 1)) * 180 / Math.PI));
    phy.legAngleDeg[i] = horiz;
    phy.legFactor[i] = 1 / Math.max(0.5, n.y);
    const broken = !!state.gear.legs[i].broken;
    geos.push({ eye, n, dist, slack: broken || dist < L0 - 0.02, ny: n.y, rx: eye.x - com.x, rz: eye.z - com.z });
  }
  const tautIdx = geos.map((g, i) => (!g.slack ? i : -1)).filter(i => i >= 0);
  const targets = [0, 0, 0, 0];
  if (tautIdx.length) {
    const groundFactor = phy.groundClearance > 0.02
      ? 1.0
      : Math.max(0.1, Math.min(1.0, (phy.groundClearance + 0.01) / 0.03));
    const effectiveWeight = weightT * groundFactor;
    const shares = verticalShares(tautIdx.map(i => geos[i]), effectiveWeight);
    const maxAllowedShare = (weightT / Math.max(2, geos.length)) * 1.5;
    tautIdx.forEach((i, k) => {
      const ny = Math.max(0.5, geos[i].ny);
      const snatch = Math.max(0, -phy.cargoVel.y) * 0.1 + Math.abs(phy.hookVel.y) * 0.06;
      const brakeDyn = Number(phy._brakeDynamicFactor) > 1.0 ? phy._brakeDynamicFactor : 1.0;
      const dyn = Math.min(1.55, (1 + Math.min(0.25, snatch)) * brakeDyn);
      const rawShare = (phy.groundClearance < 0.02) ? Math.min(shares[k], maxAllowedShare) : shares[k];
      targets[i] = rawShare / ny * dyn;
      phy.legFactor[i] = (1 / ny) * dyn;
    });
  }
  for (let i = 0; i < 4; i++) {
    const leg = state.gear.legs[i];
    phy.legSlacks[i] = geos[i].slack;
    if (leg.broken) {
      phy.legTensions[i] = 0;
      phy.breakHold[i] = 0;
      continue;
    }
    phy.legTensions[i] = THREE.MathUtils.lerp(phy.legTensions[i] || 0, targets[i], 0.65);
    if (phy.legSlacks[i] && phy.legTensions[i] < 0.05) phy.legTensions[i] = 0;
    const mbl = legSwl(i, state) * Math.max(1.5, leg.sf || 5);
    if (!phy.legSlacks[i] && targets[i] > mbl && phy.groundClearance >= 0.02) phy.breakHold[i] += 1;
    else phy.breakHold[i] = 0;
    if (phy.breakHold[i] >= 8) {
      leg.broken = true;
      phy.legTensions[i] = 0;
      phy.legSlacks[i] = true;
      const status = typeof document !== 'undefined' ? document.getElementById('sim-status-text') : null;
      const legLbl = (RIG && RIG.resolveCableLabel) ? RIG.resolveCableLabel('leg', i, state, phy) : `LP${i + 1}`;
      if (status) status.textContent = `Cáp ${legLbl} đứt: sức căng ${targets[i].toFixed(1)} t vượt MBL ${mbl.toFixed(1)} t (SWL ${legSwl(i, state).toFixed(1)} t × ${leg.sf || 5}, góc ngang ${phy.legAngleDeg[i].toFixed(0)}°, hệ số ${phy.legFactor[i].toFixed(2)}).`;
    }
  }

  const uppers = activeUpperIndexes(deps);
  phy.upperTensions = [0, 0, 0, 0, 0, 0, 0, 0];
  const carried = tautIdx.length ? weightT : Math.max(0.2, phy.gearWeight);
  const upperLegs = [];
  uppers.forEach(i => {
    if (state.gear.uppers[i].broken) return;
    const end = upperAnchorWorld(i, rig, deps);
    const delta = rig.master.clone().sub(end);
    const dist = delta.length();
    const L0 = upperRestLength(i, rig.spec);
    if (dist < L0 - 0.02 || dist < 1e-4) return;
    const n = delta.multiplyScalar(1 / dist);
    upperLegs.push({ i, ny: n.y, rx: end.x - rig.master.x, rz: end.z - rig.master.z });
  });
  if (upperLegs.length) {
    const shares = verticalShares(upperLegs, carried);
    upperLegs.forEach((leg, k) => {
      const ny = Math.max(0.5, leg.ny);
      phy.upperTensions[leg.i] = shares[k] / ny;
    });
  }
  uppers.forEach(i => {
    const upper = state.gear.uppers[i];
    const mbl = upperSwl(i, state) * Math.max(1.5, upper.sf || 5);
    const tension = phy.upperTensions[i] || 0;
    if (!upper.broken && tension > mbl && phy.groundClearance >= 0.02) phy.upperBreakHold[i] += 1;
    else phy.upperBreakHold[i] = 0;
    if (phy.upperBreakHold[i] >= 8) {
      upper.broken = true;
      phy.upperTensions[i] = 0;
      const status = typeof document !== 'undefined' ? document.getElementById('sim-status-text') : null;
      const upLbl = (RIG && RIG.resolveCableLabel) ? RIG.resolveCableLabel('upper', i, state, phy) : `LP${i + 1}`;
      if (status) status.textContent = `Cáp ${upLbl} đứt: sức căng vượt MBL ${mbl.toFixed(1)} t sau khi nhân hệ số góc.`;
    }
  });
  const tautHoriz = tautIdx.map(i => Math.max(0, Math.min(90, phy.legAngleDeg[i])));
  if (tautHoriz.length) phy.maxAngleVert = Math.max(0, Math.min(90, 90 - Math.min(...tautHoriz)));
}

export function inertiaInverseAboutCog(mass, L, W, H, cx, cy, cz) {
  const Ixx = Math.max(10, mass * (W * W + H * H) / 12);
  const Iyy = Math.max(10, mass * (L * L + W * W) / 12);
  const Izz = Math.max(10, mass * (L * L + H * H) / 12);
  return {
    Ixx: 1 / Ixx,
    Iyy: 1 / Iyy,
    Izz: 1 / Izz,
    Ixy: 0,
    Ixz: 0,
    Iyz: 0
  };
}

export function applyInertiaInverse(invM, v, THREE) {
  return new THREE.Vector3(
    invM.Ixx * v.x + invM.Ixy * v.y + invM.Ixz * v.z,
    invM.Ixy * v.x + invM.Iyy * v.y + invM.Iyz * v.z,
    invM.Ixz * v.x + invM.Iyz * v.y + invM.Izz * v.z
  );
}

export function alphaFromTorque(torqueWorld, quat, invM, THREE) {
  const invQ = quat.clone().invert();
  const local = torqueWorld.clone().applyQuaternion(invQ);
  return applyInertiaInverse(invM, local, THREE).applyQuaternion(quat);
}

export function hoistSpeedScaleFactor(state, THREE) {
  return THREE.MathUtils.clamp(state.hoistSpeedScale != null ? state.hoistSpeedScale : 1, 0.25, 2.0);
}

export function cargoHoistRates(deps) {
  const { state, THREE, RIG } = deps;
  const scale = hoistSpeedScaleFactor(state, THREE);
  if (RIG && RIG.computeUnifiedHoistRates) {
    const massKg = ((Number(state?.weight) || 22) + (Number(deps?.phy?.gearWeight) || 0)) * 1000;
    return RIG.computeUnifiedHoistRates(scale, { suspendedMassKg: massKg, demoActive: Boolean(state?.demoActive) });
  }
  const v = 0.85 * scale;
  return { up: v, down: v };
}

export function winchSpeedForLoad(deps) {
  return cargoHoistRates(deps).up;
}

/** Alias — identical to cargoHoistRates (no STS-only boost). */
export function stsSpreaderHoistRates(deps) {
  return cargoHoistRates(deps);
}

/** Hold-button hoistSpeed (±). Identical for spreader and hook. */
export function hoistHoldSpeed(direction, deps) {
  const r = cargoHoistRates(deps);
  return direction >= 0 ? r.up : -r.down;
}

/** True when the winch / auto target is commanding a raise (not every autoHoist). */
export function isHoistRising(phy) {
  if (phy._trialLiftActive) return true;
  if ((phy.hoistSpeed || 0) > 0.01) return true;
  if (phy.hookVel && phy.hookVel.y > 0.025) return true;
  if (phy.autoHoistActive && phy.hookTarget && phy.hookPos
    && phy.hookTarget.y > phy.hookPos.y + 0.02) return true;
  return false;
}

/** True when paying out / auto-lowering toward a lower target (incl. Hạ đất). */
export function isHoistLowering(phy) {
  if (phy._setDownActive) return true;
  if ((phy.hoistSpeed || 0) < -0.01) return true;
  if (phy.hookVel && phy.hookVel.y < -0.025) return true;
  if (phy.autoHoistActive && phy.hookTarget && phy.hookPos
    && phy.hookTarget.y < phy.hookPos.y - 0.02) return true;
  return false;
}
