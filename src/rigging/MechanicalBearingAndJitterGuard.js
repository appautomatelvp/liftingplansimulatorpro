// @purpose: Vòng trễ Hysteresis & giảm chấn tới hạn khớp bản lề ma ní 1-DOF, nội suy trơn Slack-Taut, Khung Bishop chống lật 180° & ngủ vi mô <0.8mm
const _bearingStates = new Map();
const _padeyeAxes = new Map();
const _bishopSeeds = new Map();
const _bishopFramePools = new Map();
const _polylineCaches = new Map();
let _bScratch = null;

function smoothstep(e0, e1, x) {
  const t = Math.max(0, Math.min(1, (x - e0) / Math.max(1e-6, e1 - e0)));
  return t * t * (3 - 2 * t);
}

function wrapAngleDelta(target, current) {
  let d = target - current;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

/** Clears all stateful bearing, Bishop seed & deadzone caches cleanly on Reset / Cargo switch. */
export function resetMechanicalBearingStates() {
  _bearingStates.clear();
  _padeyeAxes.clear();
  _bishopSeeds.clear();
  _bishopFramePools.clear();
  _polylineCaches.clear();
}

/**
 * Evaluates two-way tension hysteresis [T_release, T_engage] + critically-damped 1-DOF angular integrator
 * with Coulomb pin friction and hard sleep (< 0.004 rad/s) so shackles seat dead-still at CLEARANCE = 0.00 m.
 */
export function stepDampedShackleBearing1Dof({
  shackleKey = null,
  tensionN = 0,
  chordM = 1,
  restLengthM = 1,
  clearanceM = 0,
  shackleMassKg = 6.5,
  slingMassKg = 22.0,
  targetAngleRad = 0,
  droopAngleRad = 1.32645,
  isSuspendedLoad = false,
  dt = 1 / 60
} = {}) {
  const T = Math.max(0, Number(tensionN) || 0);
  const L0 = Math.max(0.05, Number(restLengthM) || 1);
  const chordRatio = Math.max(0, Number(chordM) || L0) / L0;
  const clr = Math.max(0, Number(clearanceM) || 0);
  const suspendedActive = Boolean(isSuspendedLoad || (clr > 0.025 && chordRatio >= 0.982));
  const selfWeightN = Math.max(10, (Math.max(1, shackleMassKg) + 0.5 * Math.max(0, slingMassKg)) * 9.81);
  const tEngage = Math.max(260, 1.45 * selfWeightN);
  const tRelease = Math.max(95, 0.65 * selfWeightN);

  const key = shackleKey ? String(shackleKey) : null;
  let st = key ? _bearingStates.get(key) : null;
  if (!st) {
    const initEngaged = suspendedActive || T >= tEngage || (chordRatio >= 1.0005 && T >= tRelease);
    const initAlpha = initEngaged ? smoothstep(tRelease, tEngage * 1.05, Math.max(T, suspendedActive ? tEngage * 1.6 : (chordRatio >= 0.999 ? tEngage * 1.4 : T))) : 0;
    const initAngle = droopAngleRad + wrapAngleDelta(targetAngleRad, droopAngleRad) * initAlpha;
    st = { engaged: initEngaged, angle: initAngle, omega: 0, alpha: initAlpha, sleeping: true, droopLatched: droopAngleRad, slackHold: 0 };
    if (key) _bearingStates.set(key, st);
    return { angleRad: st.angle, omegaRadS: 0, engaged: st.engaged, tautAlpha: initAlpha, sleeping: true, tEngage, tRelease };
  }

  if (!st.engaged) {
    if (suspendedActive || T >= tEngage || (chordRatio >= 1.0005 && T >= tRelease)) { st.engaged = true; st.slackHold = 0; }
  } else if (!suspendedActive && T <= tRelease && chordRatio <= 0.994 && clr <= 0.02) {
    st.slackHold = (st.slackHold || 0) + 1;
    if (st.slackHold >= 4) st.engaged = false;
  } else {
    st.slackHold = 0;
  }
  if (Math.abs(wrapAngleDelta(droopAngleRad, st.droopLatched)) < 0.35) {
    st.droopLatched = droopAngleRad;
  }

  const effT = st.engaged ? Math.max(T, suspendedActive ? tEngage * 1.6 : (chordRatio >= 0.999 ? tEngage * 1.4 : 0)) : 0;
  const targetAlpha = st.engaged ? smoothstep(tRelease, tEngage * 1.05, effT) : 0;
  const effDroop = st.droopLatched ?? droopAngleRad;
  const thetaGoal = effDroop + wrapAngleDelta(targetAngleRad, effDroop) * targetAlpha;

  const h = Math.min(0.05, Math.max(0.001, Number(dt) || 1 / 60));
  const err0 = wrapAngleDelta(thetaGoal, st.angle);
  const stictionHoldRad = clr <= 0.015 ? 0.005 : 0.0008;
  const stictionWakeRad = clr <= 0.015 ? 0.022 : 0.0025;
  if (st.sleeping && st.engaged === (targetAlpha > 0.01) && Math.abs(err0) <= stictionWakeRad) {
    st.omega = 0;
    st.alpha = targetAlpha;
    return { angleRad: st.angle, omegaRadS: 0, engaged: st.engaged, tautAlpha: st.alpha, sleeping: true, tEngage, tRelease };
  }
  if (!st.sleeping && Math.abs(err0) <= stictionHoldRad && Math.abs(st.omega) < 0.025) {
    st.omega = 0;
    st.alpha = targetAlpha;
    st.sleeping = true;
    return { angleRad: st.angle, omegaRadS: 0, engaged: st.engaged, tautAlpha: st.alpha, sleeping: true, tEngage, tRelease };
  }

  const omegaN = 20 + 22 * targetAlpha;
  const zeta = 1.08;
  const subDt = h * 0.5;
  for (let s = 0; s < 2; s++) {
    const err = wrapAngleDelta(thetaGoal, st.angle);
    const acc = (omegaN * omegaN) * err - 2 * zeta * omegaN * st.omega;
    st.omega = Math.max(-12, Math.min(12, st.omega + acc * subDt));
    st.angle += st.omega * subDt;
  }

  const remErr = wrapAngleDelta(thetaGoal, st.angle);
  if (Math.abs(st.omega) < 0.004 && Math.abs(remErr) < 0.002) {
    st.omega = 0;
    st.sleeping = true;
  } else {
    st.sleeping = false;
  }
  st.alpha = targetAlpha;
  return { angleRad: st.angle, omegaRadS: st.omega, engaged: st.engaged, tautAlpha: st.alpha, sleeping: st.sleeping, tEngage, tRelease };
}

/** Stabilizes Padeye swivel pin axis with Coulomb seat friction when cargo rests grounded at low tension. */
export function stabilizePadeyePinAxis(THREE, key, rawPinAxis, { clearanceM = 0, tautAlpha = 0 } = {}) {
  if (!key || !rawPinAxis) return rawPinAxis;
  const n = rawPinAxis.clone().normalize();
  const prev = _padeyeAxes.get(key);
  if (!prev) {
    _padeyeAxes.set(key, n.clone());
    return n;
  }
  const dot = Math.max(-1, Math.min(1, prev.dot(n)));
  if (clearanceM <= 0.015 && (tautAlpha < 0.15 || dot > 0.9945)) {
    return prev.clone();
  }
  prev.lerp(n, tautAlpha >= 0.4 ? 0.45 : 0.16).normalize();
  return prev.clone();
}

/** C1-continuous blend across chord/L0 in [0.990, 1.003] to eliminate slack-taut geometry pop. */
export function computeSeamlessSlackTautBlend(THREE, { chordM = 1, restLengthM = 1, slackPts = null, tautPts = null } = {}) {
  const L0 = Math.max(0.05, Number(restLengthM) || 1);
  const ratio = Math.max(0, Number(chordM) || 0) / L0;
  const weight = smoothstep(0.990, 1.003, ratio);
  if (!Array.isArray(slackPts) || !Array.isArray(tautPts) || slackPts.length < 2 || tautPts.length < 2) {
    return { weight, points: tautPts || slackPts || [] };
  }
  if (weight <= 0.001) return { weight: 0, points: slackPts };
  if (weight >= 0.999) return { weight: 1, points: tautPts };

  const count = Math.max(slackPts.length, tautPts.length);
  const sampleAt = (arr, u) => {
    const f = Math.max(0, Math.min(1, u)) * (arr.length - 1);
    const i0 = Math.floor(f), i1 = Math.min(arr.length - 1, i0 + 1);
    return arr[i0].clone().lerp(arr[i1], f - i0);
  };
  const out = new Array(count);
  for (let i = 0; i < count; i++) {
    const u = i / (count - 1);
    out[i] = sampleAt(slackPts, u).lerp(sampleAt(tautPts, u), weight);
  }
  return { weight, points: out };
}

/** Torsion-free Parallel-Transport (Bishop) frames per segment — zero-alloc steady-state, 0 180-deg flip near vertical. */
export function computeBishopParallelTransportFrames(THREE, pts, initNormal = null, cacheKey = null) {
  const nSeg = Array.isArray(pts) ? pts.length - 1 : 0;
  if (nSeg <= 0) return [];
  if (!_bScratch) {
    _bScratch = {
      t0: new THREE.Vector3(), ref: new THREE.Vector3(), prevT: new THREE.Vector3(), currN: new THREE.Vector3(),
      t: new THREE.Vector3(), fbX: new THREE.Vector3(1, 0, 0), fbZ: new THREE.Vector3(0, 0, 1), rotQ: new THREE.Quaternion()
    };
  }
  const { t0, ref, prevT, currN, t, fbX, fbZ, rotQ } = _bScratch;
  t0.subVectors(pts[1], pts[0]);
  if (t0.lengthSq() < 1e-10) t0.set(0, -1, 0);
  else t0.normalize();

  const cachedSeed = cacheKey ? _bishopSeeds.get(cacheKey) : null;
  if (cachedSeed) ref.copy(cachedSeed);
  else if (initNormal?.lengthSq?.() > 1e-8) ref.copy(initNormal).normalize();
  else ref.set(0, 0, 1);
  ref.addScaledVector(t0, -ref.dot(t0));
  if (ref.lengthSq() < 1e-7) ref.crossVectors(Math.abs(t0.x) < 0.85 ? fbX : fbZ, t0);
  ref.normalize();
  if (cacheKey) {
    if (cachedSeed) cachedSeed.copy(ref);
    else _bishopSeeds.set(cacheKey, ref.clone());
  }

  let frames = cacheKey ? _bishopFramePools.get(cacheKey) : null;
  if (!frames || frames.length !== nSeg) {
    frames = Array.from({ length: nSeg }, () => ({ tangent: new THREE.Vector3(), normal: new THREE.Vector3(), binormal: new THREE.Vector3() }));
    if (cacheKey) _bishopFramePools.set(cacheKey, frames);
  }
  prevT.copy(t0);
  currN.copy(ref);
  for (let i = 0; i < nSeg; i++) {
    t.subVectors(pts[i + 1], pts[i]);
    if (t.lengthSq() < 1e-10) t.copy(prevT);
    else t.normalize();
    if (i > 0) {
      const dot = Math.max(-1, Math.min(1, prevT.dot(t)));
      if (dot < 0.999999 && dot > -0.9999) { rotQ.setFromUnitVectors(prevT, t); currN.applyQuaternion(rotQ); }
      currN.addScaledVector(t, -currN.dot(t));
      if (currN.lengthSq() < 1e-8) currN.crossVectors(Math.abs(t.x) < 0.85 ? fbX : fbZ, t);
      currN.normalize();
      prevT.copy(t);
    }
    const fr = frames[i];
    fr.tangent.copy(t);
    fr.normal.copy(currN);
    fr.binormal.crossVectors(currN, t).normalize();
  }
  return frames;
}

/** Suppresses sub-0.8mm XPBD numerical micro-tremor on stationary slings (zero-alloc when moving). */
export function stabilizeSlingPolylineMicroJitter(pts, { cacheKey = null, cargoVel = null, deadzoneM = 0.0008 } = {}) {
  if (!cacheKey || !Array.isArray(pts) || pts.length < 2) return pts;
  const spd = cargoVel ? Math.hypot(cargoVel.x || 0, cargoVel.y || 0, cargoVel.z || 0) : 0;
  if (spd >= 0.025) {
    if (_polylineCaches.has(cacheKey)) _polylineCaches.delete(cacheKey);
    return pts;
  }
  const prev = _polylineCaches.get(cacheKey);
  if (!prev || prev.length !== pts.length) {
    _polylineCaches.set(cacheKey, pts.map((p) => p.clone()));
    return pts;
  }
  const endMove = Math.max(pts[0].distanceTo(prev[0]), pts[pts.length - 1].distanceTo(prev[prev.length - 1]));
  if (endMove >= 0.0005) {
    for (let i = 0; i < pts.length; i++) prev[i].copy(pts[i]);
    return pts;
  }
  const dzSq = deadzoneM * deadzoneM;
  for (let i = 0; i < pts.length; i++) {
    if (pts[i].distanceToSquared(prev[i]) < dzSq) pts[i].copy(prev[i]);
    else prev[i].copy(pts[i]);
  }
  return pts;
}
