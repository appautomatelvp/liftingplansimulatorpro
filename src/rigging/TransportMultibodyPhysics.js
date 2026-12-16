// @purpose: Cầu nối Vật lý Đa vật thể AAA 1 Thế giới Rapier3D CCD (Khớp Kingpin 0mm tách rời, Hard Floor Guard minY>=0, Bứt gãy Kingpin 125kN & Móp hư hỏng khi rơi)
import * as THREE from 'three';
import {
  buildTrailerPhysicsProfile, buildTractorPhysicsProfile,
  evaluateTransportArticulation, computeLowestCompoundWorldY, rotateVecByQuat,
  KINGPIN_LIMITS_DEG, KINGPIN_BREAK_FORCE_N
} from '../core/TransportPhysicsProfile.js';
import { getLockedCornerIds } from '../core/TrailerTwistlockInterlock.js';
import { mountRigBodiesAndTwistlocks, syncLiveTwistlockConstraint } from './TwistlockJointConstraintBuilder.js';
import { evaluatePerTrailerContact } from '../core/PerTrailerContactForceSolver.js';
import { getCachedTransferLayout, applyTipperAngleInScene } from '../graphics/TransportRigBuilder.js';
import { createTransportImpactDestructionController, MIN_VEHICLE_IMPACT_SPEED_MPS } from './TransportImpactDestruction.js';
import { playTransportHazardAlarm, renderTransportHazardBanner, syncKingpinStressUi } from '../ui/TransportHazardHud.js';

const _qYawInv = new THREE.Quaternion(), _qYaw = new THREE.Quaternion(), _qLive = new THREE.Quaternion(), _qRig = new THREE.Quaternion();
const _vRig = new THREE.Vector3(), _vCog = new THREE.Vector3(), _vRotCog = new THREE.Vector3(), _yAxis = new THREE.Vector3(0, 1, 0);

function enforceHardFloorGuard(backend, bodyId, compoundBoxes) {
  const tf = backend.getTransform(bodyId);
  if (!tf) return { minY: 0, impactSpeedMps: 0 };
  const minY = computeLowestCompoundWorldY(compoundBoxes, tf);
  if (minY < -0.08) {
    backend.setBodyTranslation?.(bodyId, { x: tf.position.x, y: tf.position.y - minY + 0.002, z: tf.position.z });
    const vy = tf.linvel?.y || 0;
    if (vy < 0) backend.setBodyVelocity?.(bodyId, { x: tf.linvel.x * 0.85, y: 0, z: tf.linvel.z * 0.85 });
    return { minY: 0, impactSpeedMps: vy < -0.2 ? -vy : 0 };
  }
  return { minY, impactSpeedMps: 0 };
}

function syncRigMeshPivotExact(node, tf, profile, rigPos, yawRad) {
  if (!node || !tf) return;
  _qYawInv.setFromAxisAngle(_yAxis, -yawRad); _qYaw.setFromAxisAngle(_yAxis, yawRad);
  _qLive.set(tf.quaternion.x, tf.quaternion.y, tf.quaternion.z, tf.quaternion.w);
  _qRig.copy(_qYawInv).multiply(_qLive).multiply(_qYaw);
  _vCog.set(profile.bodyOrigin.x - rigPos[0], profile.bodyOrigin.y - rigPos[1], profile.bodyOrigin.z - rigPos[2]).applyQuaternion(_qYawInv);
  _vRig.set(tf.position.x - rigPos[0], tf.position.y - rigPos[1], tf.position.z - rigPos[2]).applyQuaternion(_qYawInv);
  _vRotCog.copy(_vCog).applyQuaternion(_qRig);
  node.position.copy(_vRig).sub(_vRotCog); node.quaternion.copy(_qRig);
}

export function createTransportMultibodyController(win = typeof window !== 'undefined' ? window : null) {
  const mountedRigs = new Map();
  const destruction = createTransportImpactDestructionController(win);
  let lastTelemetry = null, lastAlarmMs = 0, kingpinBreakable = true;

  const mountIntoBridge = (bridge, state, layoutOverride = null, interlockOverride = null) => {
    mountedRigs.clear(); lastTelemetry = null;
    if (!bridge?.backend || !state) return [];
    const layout = layoutOverride || getCachedTransferLayout(state);
    if (!layout || layout.mode === 'none' || !layout.rigs?.length) return [];

    const interlock = interlockOverride || win?.__SAFELIFT_TWISTLOCK_INTERLOCK__?.getState?.() || null;

    for (const rig of layout.rigs) {
      const rid = rig.rigId, trProf = buildTrailerPhysicsProfile(rig), tcProf = buildTractorPhysicsProfile(rig, trProf);
      const tipSign = trProf.dirX ?? 1;
      const tipRad = (rig.trailer?.id === 'CONTAINER_TIPPER_40FT' ? (Number(state.transportTipperAngleDeg) || 0) : 0) * (Math.PI / 180);
      const trQuat = tipRad > 0.005 ? { x: 0, y: 0, z: Math.sin(tipSign * tipRad * 0.5), w: Math.cos(tipRad * 0.5) } : { x: 0, y: 0, z: 0, w: 1 };
      const lockedCorners = interlock ? getLockedCornerIds(interlock, rid) : [];
      const m = mountRigBodiesAndTwistlocks({ bridge, rig, rid, state, trProf, tcProf, trQuat, lockedCorners });
      mountedRigs.set(rid, { rig, rid, trailerId: m.trailerId, tractorId: m.tractorId, kingpinJointId: m.kingpinJointId, twistlockJointIds: m.twistlockJointIds, appliedCorners: m.appliedCorners, trProf, tcProf, lockedCount: m.appliedCorners.length, kingpinSheared: false, hangFatigue: 0, kingpinStressPct: 0, prevTractorVy: 0, impactProcessed: false });
    }
    return [...mountedRigs.values()];
  };

  const syncTwistlockJoints = (bridge, interlock, state = null) => {
    if (!bridge?.backend || !interlock) return;
    for (const entry of mountedRigs.values()) syncLiveTwistlockConstraint({ bridge, entry, state, lockedNow: getLockedCornerIds(interlock, entry.rid) });
  };

  const stepAndSync = ({ bridge, state, phy, scene = null, dt = 1 / 60, interlockOverride = null } = {}) => {
    if (!bridge?.backend || !mountedRigs.size) return null;
    syncTwistlockJoints(bridge, interlockOverride || win?.__SAFELIFT_TWISTLOCK_INTERLOCK__?.getState?.() || null, state);
    destruction.stepFx(dt);

    let primaryTelemetry = null;
    for (const entry of mountedRigs.values()) {
      enforceHardFloorGuard(bridge.backend, entry.trailerId, entry.trProf.compoundBoxes);
      const tcFloor = enforceHardFloorGuard(bridge.backend, entry.tractorId, entry.tcProf.compoundBoxes);
      const trTf = bridge.backend.getTransform(entry.trailerId);
      const tcTf = bridge.backend.getTransform(entry.tractorId);
      if (!trTf || !tcTf) continue;

      const ay = Math.max(0, ((tcTf.linvel?.y || 0) - entry.prevTractorVy) / Math.max(1 / 120, dt));
      const trAir = computeLowestCompoundWorldY(entry.trProf.compoundBoxes, trTf) > 0.04;
      const tcAirY = computeLowestCompoundWorldY(entry.tcProf.compoundBoxes, tcTf);
      const rawTel = evaluateTransportArticulation({ trailerTf: trTf, tractorTf: tcTf, trailerProfile: entry.trProf, tractorProfile: entry.tcProf, lockedCount: entry.lockedCount, kingpinSheared: entry.kingpinSheared });

      if (!entry.kingpinSheared) {
        if (rawTel.tractorPitchDeg < KINGPIN_LIMITS_DEG.pitchMin) {
          const ex = (KINGPIN_LIMITS_DEG.pitchMin - rawTel.tractorPitchDeg) * (Math.PI / 180);
          bridge.backend.applyImpulseAtPoint(entry.tractorId, { x: 0, y: Math.min(8500, ex * 42000) * dt, z: 0 }, { x: tcTf.position.x + 2.2, y: tcTf.position.y, z: tcTf.position.z });
        }
        // Mechanical Fifth-Wheel Pitch Stop (prevents trailer nose from dipping into tractor rear fenders while coupled)
        if (rawTel.kingpinPitchDeg < -1.2) {
          const ex = (-1.2 - rawTel.kingpinPitchDeg) * (Math.PI / 180);
          const leverImp = Math.min(18000, ex * 95000) * dt;
          bridge.backend.applyImpulseAtPoint(entry.tractorId, { x: 0, y: leverImp, z: 0 }, { x: tcTf.position.x - 1.9, y: tcTf.position.y, z: tcTf.position.z });
          bridge.backend.applyImpulseAtPoint(entry.trailerId, { x: 0, y: leverImp * 0.6, z: 0 }, { x: trTf.position.x + 2.4, y: trTf.position.y, z: trTf.position.z });
        }
        const fKingpinN = (tcAirY > 0.06 || trAir) ? entry.tcProf.massKg * (9.81 + Math.min(12, ay)) * (1 + 0.025 * Math.abs(rawTel.tractorPitchDeg)) : 0;
        const instantRatio = fKingpinN / KINGPIN_BREAK_FORCE_N;
        entry.hangFatigue = (tcAirY > 0.35 && (instantRatio > 0.65 || Math.abs(rawTel.tractorPitchDeg) > 22))
          ? Math.min(1, entry.hangFatigue + dt * (0.38 + Math.max(0, instantRatio - 0.65) * 0.8))
          : Math.max(0, entry.hangFatigue - dt * 0.25);
        entry.kingpinStressPct = Math.min(100, Math.max(instantRatio * 100, entry.hangFatigue * 100));

        if (kingpinBreakable && (instantRatio >= 1.0 || entry.hangFatigue >= 1.0)) {
          entry.kingpinSheared = true; entry.kingpinStressPct = 100;
          bridge.backend.removeImpulseJoint(entry.kingpinJointId);
          const kpW = rotateVecByQuat(entry.trProf.kingpinLocal, trTf.quaternion);
          const worldKp = { x: trTf.position.x + kpW.x, y: trTf.position.y + kpW.y, z: trTf.position.z + kpW.z };
          bridge.backend.applyImpulseAtPoint(entry.trailerId, { x: 0, y: entry.tcProf.massKg * 0.05, z: 0 }, worldKp);
          bridge.backend.applyImpulseAtPoint(entry.tractorId, { x: 0, y: -entry.tcProf.massKg * 0.18, z: 0 }, worldKp);
          bridge.clampUpwardVelocity?.('cargo', 1.0); bridge.clampUpwardVelocity?.(entry.trailerId, 1.0);
          destruction.triggerKingpinShearFx({ scene, worldPoint: worldKp });
        }
      }

      const rigGroup = scene?.getObjectByName?.(`TransportRig_${entry.rid}`);
      const trNode = rigGroup?.getObjectByName?.(`TransportTrailerBody_${entry.rid}`);
      const tcNode = rigGroup?.getObjectByName?.(`TransportTractorBody_${entry.rid}`);
      if (rigGroup) {
        const yaw = entry.rig.transform.rigYawRad ?? -Math.PI * 0.5;
        syncRigMeshPivotExact(trNode, trTf, entry.trProf, entry.rig.transform.rigPos, yaw);
        syncRigMeshPivotExact(tcNode, tcTf, entry.tcProf, entry.rig.transform.rigPos, yaw);
      }
      const suspRig = scene?.getObjectByName?.('SafeLiftTransportFleetGroup')?.userData?.suspensionRigs?.[entry.rid];
      const trailerGrounded = (trTf.position.y - entry.trProf.bodyOrigin.y) < 0.08;
      if (suspRig && trailerGrounded && phy?.cargoPos) {
        driveSingleTrailerSuspension(suspRig, state, phy, dt);
      }

      const tcDropSpeed = Math.max(tcFloor.impactSpeedMps, (tcAirY <= 0.04 && entry.prevTractorVy < -MIN_VEHICLE_IMPACT_SPEED_MPS) ? -entry.prevTractorVy : 0);
      if (tcDropSpeed >= MIN_VEHICLE_IMPACT_SPEED_MPS && !entry.impactProcessed) {
        entry.impactProcessed = true;
        destruction.evaluateVehicleImpact({ vehicleNode: tcNode, scene, worldImpactPoint: { x: tcTf.position.x + 1.0, y: 0.12, z: tcTf.position.z }, impactSpeedMps: tcDropSpeed, massKg: entry.tcProf.massKg });
      } else if (tcAirY > 0.35) {
        entry.impactProcessed = false;
      }
      entry.prevTractorVy = tcTf.linvel?.y || 0;

      const cTfLive = bridge.bodyIds?.has('cargo') ? bridge.getTransform('cargo') : null;
      const cargoSeatY = entry.trProf.deckTopY + (Number(state?.H) || 2.591) * 0.5;
      const cargoLiftRatio = (entry.lockedCount > 0 && cTfLive) ? Math.min(1, Math.max(0, (cTfLive.position.y - cargoSeatY - 0.06) / 0.35)) : 0;
      const liftedRatio = Math.max(Math.min(1, Math.max(0, (trTf.position.y - entry.trProf.bodyOrigin.y) / 0.25)), cargoLiftRatio * 0.55);
      const addedHookLoadT = entry.lockedCount > 0 && liftedRatio > 0.04
        ? ((entry.trProf.massKg + (entry.kingpinSheared ? 0 : entry.tcProf.massKg * (tcAirY > 0.2 ? 1.0 : 0.45))) / 1000) * Math.min(1, liftedRatio * 1.4) : 0;
      const tel = {
        ...evaluateTransportArticulation({ trailerTf: trTf, tractorTf: tcTf, trailerProfile: entry.trProf, tractorProfile: entry.tcProf, lockedCount: entry.lockedCount, addedHookLoadT, kingpinSheared: entry.kingpinSheared, kingpinStressPct: entry.kingpinStressPct }),
        ...destruction.getSummary(),
        trailerMassT: +(entry.trProf.massKg / 1000).toFixed(2), tractorMassT: +(entry.tcProf.massKg / 1000).toFixed(2)
      };
      if (!primaryTelemetry || entry.rid === 'A') primaryTelemetry = tel;
    }

    lastTelemetry = primaryTelemetry;
    if (phy && primaryTelemetry) {
      phy.transportTelemetry = primaryTelemetry;
      if (primaryTelemetry.hazardActive) {
        phy.hookLoadT = (Number(phy.hookLoadT) || Number(state?.weight) || 22) + primaryTelemetry.addedHookLoadT;
        const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
        if (now - lastAlarmMs > 1800) { lastAlarmMs = now; playTransportHazardAlarm(); }
      }
    }
    if (typeof document !== 'undefined' && primaryTelemetry) {
      syncKingpinStressUi(document, primaryTelemetry);
      renderTransportHazardBanner(document, {
        active: primaryTelemetry.hazardActive, isEn: state?.lang === 'en', telemetry: primaryTelemetry,
        onQuickLowerUnlock: () => {
          win?.beginSmoothSetDown?.();
          const poll = setInterval(() => {
            if ((lastTelemetry?.trailerMinY ?? 0) <= 0.06) { clearInterval(poll); win?.__SAFELIFT_TWISTLOCK_INTERLOCK__?.toggleRigLock?.('A', false, { trailerMinY: 0 }); win?.SafeLiftUnifiedPhysics?.reset?.(); renderTransportHazardBanner(document, { active: false }); }
          }, 180);
          setTimeout(() => clearInterval(poll), 9000);
        },
        onResetRig: () => { win?.resetToInitialPreLiftState?.(); win?.SafeLiftUnifiedPhysics?.reset?.(); }
      });
    }
    return primaryTelemetry;
  };

  const reset = (scene = null) => {
    mountedRigs.clear(); lastTelemetry = null;
    const sc = scene || win?.sceneRenderer?.scene || null;
    destruction.healAll(sc);
    sc?.getObjectByName?.('SafeLiftTransportFleetGroup')?.traverse?.((o) => { if (/^Transport(Trailer|Tractor)Body_/.test(o.name || '')) { o.position.set(0, 0, 0); o.quaternion.identity(); } });
    if (typeof document !== 'undefined') renderTransportHazardBanner(document, { active: false });
  };
  const driveSingleTrailerSuspension = (r, state, phy, dt) => {
    if (!r?.step || !phy?.cargoPos) return;
    const cH = Number(state?.H) || 2.591, cL = Number(state?.L) || 6.058, cW = Number(state?.W) || 2.438;
    const massT = Math.max(0.5, Number(state?.weight) || 24);
    const rigTareT = Math.max(0, Number(state?.stsFleetTareT || state?.gear?.beam?.weightT) || 0);
    const hookLoadT = Math.max(0, Number(phy.hookLoadT) || 0);
    const cargoBottomY = Number(phy.cargoPos.y) - cH * 0.5;
    const rawGapY = cargoBottomY - r.baseSupportY;
    const deckGapY = ((Number(phy.groundClearance) || 0) <= 0.02 && Math.abs(rawGapY) <= 0.08) ? 0 : (rawGapY - (Number(r.state.heaveY) || 0));
    const liftingUp = Boolean(phy.autoHoistActive || (Number(phy.hoistSpeed) || 0) > 0.02 || (Number(phy.cargoVel?.y) || 0) > 0.04);
    const craneFrac = Math.max(0, Math.min(1, (hookLoadT - rigTareT) / massT));
    const rawHoistFrac = deckGapY > 0.08 ? 1 : (liftingUp ? craneFrac : Math.min(craneFrac, deckGapY <= 0.02 ? 0 : 0.25));
    const q = phy.cargoQuat;
    const pitchBiasX = q ? Math.max(-1.8, Math.min(1.8, (2 * (q.w * q.z + q.x * q.y)) * cL * 0.45)) : 0;
    const rollBiasZ = q ? Math.max(-0.9, Math.min(0.9, (2 * (q.w * q.x - q.y * q.z)) * cW * 0.45)) : 0;
    const cargo = {
      cargoX: phy.cargoPos.x, cargoZ: phy.cargoPos.z, cargoBottomY,
      cargoL: cL, cargoW: cW, massT, hoistTensionFrac: rawHoistFrac,
      cogOffsetXM: (Number(state?.cogX) || 0) + pitchBiasX, cogOffsetZM: (Number(state?.cogZ) || 0) + rollBiasZ
    };
    const fp = r.deckFootprintWorld;
    const cx = r.bolsterCenterWorld?.[0] ?? (fp ? (fp.minX + fp.maxX) * 0.5 : 0);
    const cz = r.bolsterCenterWorld?.[1] ?? (fp ? (fp.minZ + fp.maxZ) * 0.5 : 0);
    const ct = evaluatePerTrailerContact({ trailer: { centerX: cx, centerZ: cz, deckFootprint: fp, baseSupportY: r.baseSupportY, heaveY: deckGapY === 0 ? 0 : r.state.heaveY, lengthM: r.state.trailerLengthM, widthM: r.state.trailerWidthM }, cargo });
    const prevT = r.state.targetLoadT || 0;
    const vyNow = Math.min(Number(phy.cargoVel?.y) || 0, Number(phy.hoistSpeed) || 0);
    const isFreshTouch = prevT < 1.5 && ct.effectiveLoadT > 2.0;
    const impactVyMps = isFreshTouch ? Math.max(-0.65, Math.min(-0.22, vyNow * 1.4 - 0.18)) : (ct.effectiveLoadT > 2 && vyNow < -0.15 ? Math.max(-0.45, vyNow) : 0);
    const stsSeatedKg = (state?.beamType === 'container_spreader' && ct.effectiveLoadT > 1.0 && rawHoistFrac < 0.25) ? Math.max(0, (Number(state?.stsFleetTareT) || 10.5) * 1000) : 0;
    const needsUpdate = Math.abs(ct.effectiveLoadT - prevT) > 0.15 || Math.abs(ct.leverX - r.state.cogOffsetXM) > 0.04 || Math.abs(ct.leverZ - r.state.cogOffsetZM) > 0.04 || Math.abs(stsSeatedKg - (r.state.spreaderSeatedMassKg || 0)) > 400 || impactVyMps < -0.05;
    if (needsUpdate) {
      if (stsSeatedKg > 0 && r.setCombinedLoad) r.setCombinedLoad({ cargoMassKg: ct.effectiveLoadT * 1000, spreaderSeatedMassKg: stsSeatedKg, leverX: ct.leverX, leverZ: ct.leverZ, impactVyMps });
      else r.setLoadT(ct.effectiveLoadT, { leverX: ct.leverX, leverZ: ct.leverZ, impactVyMps });
    }
    r.step(dt);
  };
  const stepFleetSuspensions = ({ scene = null, state = null, phy = null, dt = 1 / 60 } = {}) => {
    const rigs = (scene || win?.sceneRenderer?.scene)?.getObjectByName?.('SafeLiftTransportFleetGroup')?.userData?.suspensionRigs;
    if (!rigs || !phy?.cargoPos) return;
    for (const r of Object.values(rigs)) driveSingleTrailerSuspension(r, state, phy, dt);
  };
  const api = {
    mountIntoBridge, syncTwistlockJoints, stepAndSync, stepFleetSuspensions, reset,
    setTipperAngle: (deg, rigId = 'A', stateOverride = null, phyOverride = null) => applyTipperAngleInScene({ scene: win?.sceneRenderer?.scene || null, state: stateOverride || win?.__LIFTING_RUNTIME__?.state, phy: phyOverride || win?.__LIFTING_RUNTIME__?.phy, layout: getCachedTransferLayout(stateOverride || win?.__LIFTING_RUNTIME__?.state), angleDeg: deg, rigId }),
    healAll: (sc) => destruction.healAll(sc || win?.sceneRenderer?.scene || null),
    setKingpinBreakable: (on) => { kingpinBreakable = Boolean(on); }, isKingpinBreakable: () => kingpinBreakable,
    notifyCargoLoadChange: (rigId = 'A', loadT = 0, impactVyMps = 0) => { const r = win?.sceneRenderer?.scene?.getObjectByName?.('SafeLiftTransportFleetGroup')?.userData?.suspensionRigs?.[rigId]; if (r) r.setLoadT(loadT, { impactVyMps }); return r?.state || null; },
    notifyCombinedLoadChange: (rigId = 'A', opts = {}) => { const r = win?.sceneRenderer?.scene?.getObjectByName?.('SafeLiftTransportFleetGroup')?.userData?.suspensionRigs?.[rigId]; if (r?.setCombinedLoad) r.setCombinedLoad(opts); return r?.state || null; },
    notifyTwistlockGraze: (rigId = 'B', grazeLoadT = 6, leverX = 2.6, leverZ = 1.0) => { const r = win?.sceneRenderer?.scene?.getObjectByName?.('SafeLiftTransportFleetGroup')?.userData?.suspensionRigs?.[rigId]; if (r) r.setLoadT(grazeLoadT, { leverX, leverZ, impactVyMps: -0.08 }); return r?.state || null; },
    getSuspensionState: (rigId = 'A') => win?.sceneRenderer?.scene?.getObjectByName?.('SafeLiftTransportFleetGroup')?.userData?.suspensionRigs?.[rigId]?.state || null,
    getTelemetry: () => lastTelemetry, getTrailerMinY: () => lastTelemetry?.trailerMinY ?? 0
  };
  if (win) win.__SAFELIFT_TRANSPORT_PHYSICS__ = api;
  return api;
}
