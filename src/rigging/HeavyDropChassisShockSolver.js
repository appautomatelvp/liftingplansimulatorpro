// @purpose: Bộ giải xung chấn rơi nặng lên sàn rơ-moóc (chạm gối cao su bump-stop, rung đầu kéo, móp sàn & cắt chốt Kingpin 125 kN) và kéo bênh kẹt gù lệch góc theo khối lượng xe thật
import { KINGPIN_BREAK_FORCE_N, rotateVecByQuat } from '../core/TransportPhysicsProfile.js';
import { applyDirectionalPlasticImpact } from '../graphics/DirectionalImpactDentHelper.js';

export const HEAVY_DECK_DROP_MIN_SPEED_MPS = 1.15;

export function computeDeckDropKingpinShockN({
  cargoMassKg = 24000,
  closingVyMps = 0,
  leverXM = 0,
  crushDurationS = 0.085
} = {}) {
  const m = Math.max(0, Number(cargoMassKg) || 0);
  const v = Math.max(0, Math.abs(Number(closingVyMps) || 0));
  if (m < 2000 || v < 0.3) return 0;
  const dt = Math.max(0.04, Math.min(0.16, Number(crushDurationS) || 0.085));
  const impactForceN = (m * v) / dt;
  const eccGain = 0.28 + 0.18 * Math.min(1.5, Math.abs(Number(leverXM) || 0) / 3.0);
  return +(impactForceN * eccGain).toFixed(1);
}

export function evaluateHeavyDropOnTrailerChassis({
  bridge = null,
  entry = null,
  suspRig = null,
  trNode = null,
  tcNode = null,
  scene = null,
  state = null,
  closingVyMps = 0,
  cargoMassKg = 24000,
  cargoPos = null,
  kingpinBreakable = true,
  destruction = null
} = {}) {
  const v = Math.abs(Number(closingVyMps) || 0);
  if (cargoMassKg < 6000 || v < HEAVY_DECK_DROP_MIN_SPEED_MPS) {
    return { triggered: false, shockN: 0, kingpinShearedNow: false, deckDented: false, bumpStopHit: false };
  }

  const cx = Number(suspRig?.bolsterCenterWorld?.[0]) || entry?.trProf?.bodyOrigin?.x || 0;
  const cz = Number(suspRig?.bolsterCenterWorld?.[1]) || entry?.trProf?.bodyOrigin?.z || 0;
  const px = Number(cargoPos?.x ?? cx), pz = Number(cargoPos?.z ?? cz);
  const leverX = px - cx, leverZ = pz - cz;

  if (suspRig) {
    suspRig.setLoadT(cargoMassKg / 1000, { leverX, leverZ, impactVyMps: -Math.min(10.5, v) });
    suspRig.step(1 / 60);
  }

  let deckDented = false;
  if (trNode) {
    const res = applyDirectionalPlasticImpact({
      scene, targetRoot: trNode,
      contactWorldPt: { x: px, y: entry?.trProf?.deckTopY || 1.45, z: pz },
      impulseNormal: { x: 0, y: 1, z: 0 },
      massAKg: cargoMassKg, massBKg: entry?.trProf?.massKg || 8200,
      normalSpeedMps: v, materialA: 'sheet_steel', materialB: 'forged_steel'
    });
    deckDented = Boolean(res?.triggered && res.movedVertices > 0);
  }

  const shockN = computeDeckDropKingpinShockN({ cargoMassKg, closingVyMps: v, leverXM: leverX });
  let kingpinShearedNow = false;
  if (bridge?.backend && entry && !entry.kingpinSheared) {
    const ratioPct = Math.min(100, (shockN / KINGPIN_BREAK_FORCE_N) * 100);
    entry.kingpinStressPct = Math.max(entry.kingpinStressPct || 0, ratioPct);

    const tcTf = bridge.backend.getTransform?.(entry.tractorId);
    const trTf = bridge.backend.getTransform?.(entry.trailerId);
    if (tcTf && trTf) {
      const tcMass = entry.tcProf?.massKg || 8500;
      const rearJerk = Math.min(tcMass * 1.35, shockN * 0.018);
      bridge.backend.applyImpulseAtPoint?.(entry.tractorId, { x: 0, y: -rearJerk, z: 0 }, { x: tcTf.position.x - 1.6, y: tcTf.position.y, z: tcTf.position.z });
      bridge.backend.applyImpulseAtPoint?.(entry.tractorId, { x: 0, y: rearJerk * 0.55, z: 0 }, { x: tcTf.position.x + 1.8, y: tcTf.position.y, z: tcTf.position.z });
    }

    if (kingpinBreakable && shockN >= KINGPIN_BREAK_FORCE_N) {
      entry.kingpinSheared = true;
      entry.kingpinStressPct = 100;
      bridge.backend.removeImpulseJoint?.(entry.kingpinJointId);
      if (trTf) {
        const kpW = rotateVecByQuat(entry.trProf.kingpinLocal, trTf.quaternion);
        const worldKp = { x: trTf.position.x + kpW.x, y: trTf.position.y + kpW.y, z: trTf.position.z + kpW.z };
        bridge.backend.applyImpulseAtPoint?.(entry.trailerId, { x: 0, y: (entry.tcProf?.massKg || 8500) * 0.06, z: 0 }, worldKp);
        bridge.backend.applyImpulseAtPoint?.(entry.tractorId, { x: 0, y: -(entry.tcProf?.massKg || 8500) * 0.16, z: 0 }, worldKp);
        destruction?.triggerKingpinShearFx?.({ scene, worldPoint: worldKp });
      }
      kingpinShearedNow = true;
    }
    if (tcNode && v >= 2.2) {
      destruction?.evaluateVehicleImpact?.({ vehicleNode: tcNode, scene, worldImpactPoint: { x: px, y: 1.0, z: pz }, impactSpeedMps: v * 0.7, massKg: cargoMassKg * 0.45 });
    }
  }

  return {
    triggered: true, shockN, kingpinShearedNow, deckDented,
    bumpStopHit: Boolean(suspRig?.state?.bumpStopActive),
    offsetYM: suspRig?.state?.offsetY ?? 0
  };
}

export function applyJammedTwistlockSnagDynamics({
  bridge,
  entry,
  cTfLive,
  cargoSeatY,
  dt = 1 / 60
} = {}) {
  if (!bridge?.backend || !entry || !cTfLive || entry.lockedCount <= 0 || entry.lockedCount >= 4) return 0;
  const liftOverSeatM = cTfLive.position.y - cargoSeatY;
  if (liftOverSeatM <= 0.025) return 0;

  const trMass = entry.trProf?.massKg || 7800;
  const tcShareMass = entry.kingpinSheared ? 0 : (entry.tcProf?.massKg || 8200) * 0.45;
  const lockedFrac = entry.lockedCount / 4;
  const pullBackN = (trMass + tcShareMass) * 9.81 * Math.min(1, liftOverSeatM / 0.25) * (0.45 + 0.55 * lockedFrac);
  const trTf = bridge.backend.getTransform?.(entry.trailerId);
  if (trTf && entry.appliedCorners?.length) {
    const cornerId = entry.appliedCorners[0];
    const cornerOff = cornerId.includes('R') ? 1.1295 : -1.1295;
    bridge.backend.applyImpulseAtPoint?.(entry.trailerId, { x: 0, y: Math.min(trMass * 0.35, pullBackN * dt * 0.35), z: 0 }, { x: trTf.position.x, y: trTf.position.y, z: trTf.position.z + cornerOff });
    bridge.backend.applyImpulseAtPoint?.('cargo', { x: 0, y: -Math.min(18000, pullBackN * dt), z: 0 }, { x: cTfLive.position.x, y: cTfLive.position.y - 1.2, z: cTfLive.position.z + cornerOff });
  }
  return pullBackN;
}
