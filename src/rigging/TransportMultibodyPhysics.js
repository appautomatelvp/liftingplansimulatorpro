// @purpose: Cầu nối Vật lý Đa vật thể AAA 1 Thế giới Rapier3D CCD (Khớp Kingpin 0mm tách rời, Hard Floor Guard minY>=0, Bứt gãy Kingpin 125kN & Móp hư hỏng khi rơi)
import * as THREE from 'three';
import {
  buildTrailerPhysicsProfile, buildTractorPhysicsProfile, buildTwistlockCornerJointSpecs,
  evaluateTransportArticulation, computeLowestCompoundWorldY, rotateVecByQuat,
  KINGPIN_LIMITS_DEG, KINGPIN_BREAK_FORCE_N
} from '../core/TransportPhysicsProfile.js';
import { getLockedCornerIds } from '../core/TrailerTwistlockInterlock.js';
import { evaluatePerTrailerContact } from '../core/PerTrailerContactForceSolver.js';
import { getCachedTransferLayout, applyTipperAngleInScene } from '../graphics/TransportRigBuilder.js';
import { clampVehicleNodeAboveFloor } from '../graphics/MeshPenetrationGuard.js';
import { createTransportImpactDestructionController, MIN_VEHICLE_IMPACT_SPEED_MPS } from './TransportImpactDestruction.js';
import { playTransportHazardAlarm, renderTransportHazardBanner, syncKingpinStressUi } from '../ui/TransportHazardHud.js';

const _qYawInv = new THREE.Quaternion(), _qYaw = new THREE.Quaternion(), _qLive = new THREE.Quaternion(), _qRig = new THREE.Quaternion();
const _vRig = new THREE.Vector3(), _vCog = new THREE.Vector3(), _vRotCog = new THREE.Vector3(), _yAxis = new THREE.Vector3(0, 1, 0);

function addCompoundBoxes(backend, bodyId, boxes) {
  for (const b of boxes) backend.addCollider(bodyId, { type: 'box', hx: b.halfExtents.x, hy: b.halfExtents.y, hz: b.halfExtents.z, offset: b.offset, friction: b.friction, restitution: b.restitution });
}

function enforceHardFloorGuard(backend, bodyId, compoundBoxes) {
  const tf = backend.getTransform(bodyId);
  if (!tf) return { minY: 0, impactSpeedMps: 0 };
  const minY = computeLowestCompoundWorldY(compoundBoxes, tf);
  if (minY < -0.003) {
    backend.setBodyTranslation?.(bodyId, { x: tf.position.x, y: tf.position.y - minY + 0.0005, z: tf.position.z });
    const vy = tf.linvel?.y || 0;
    if (vy < 0) backend.setBodyVelocity?.(bodyId, { x: tf.linvel.x * 0.85, y: Math.min(0.6, -vy * 0.12), z: tf.linvel.z * 0.85 });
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
  clampVehicleNodeAboveFloor(THREE, node, 0);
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
    const cargoTf = bridge.bodyIds?.has('cargo') ? bridge.getTransform('cargo') : { position: { x: 0, y: (layout.supportYAtOrigin || 1.45) + (state.H || 2.59) * 0.5, z: 0 } };

    for (const rig of layout.rigs) {
      const rid = rig.rigId, trProf = buildTrailerPhysicsProfile(rig), tcProf = buildTractorPhysicsProfile(rig, trProf);
      const trailerId = `trailer_${rid}`, tractorId = `tractor_${rid}`, kingpinJointId = `kingpin_${rid}`;

      const tipSign = trProf.dirX ?? 1;
      const tipRad = (rig.trailer?.id === 'CONTAINER_TIPPER_40FT' ? (Number(state.transportTipperAngleDeg) || 0) : 0) * (Math.PI / 180);
      const trQuat = tipRad > 0.005 ? { x: 0, y: 0, z: Math.sin(tipSign * tipRad * 0.5), w: Math.cos(tipRad * 0.5) } : { x: 0, y: 0, z: 0, w: 1 };
      bridge.backend.createBody({ id: trailerId, type: 'dynamic', mass: trProf.massKg, position: trProf.bodyOrigin, rotation: trQuat, linearDamping: 0.35, angularDamping: 1.6, ccdEnabled: true });
      addCompoundBoxes(bridge.backend, trailerId, trProf.compoundBoxes); bridge.backend.setBodyMassAndCoG(trailerId, trProf.massKg, trProf.comLocal, trProf.dims);
      bridge.backend.createBody({ id: tractorId, type: 'dynamic', mass: tcProf.massKg, position: tcProf.bodyOrigin, rotation: { x: 0, y: 0, z: 0, w: 1 }, linearDamping: 0.30, angularDamping: 1.4, ccdEnabled: true });
      addCompoundBoxes(bridge.backend, tractorId, tcProf.compoundBoxes); bridge.backend.setBodyMassAndCoG(tractorId, tcProf.massKg, tcProf.comLocal, tcProf.dims);

      bridge.backend.createImpulseJoint({ id: kingpinJointId, type: 'generic', bodyA: tractorId, bodyB: trailerId, anchorA: tcProf.kingpinLocal, anchorB: trProf.kingpinLocal, contactsEnabled: false });

      const lockedCorners = interlock ? getLockedCornerIds(interlock, rid) : [];
      const twistlockJointIds = [];
      if (lockedCorners.length > 0 && bridge.bodyIds?.has('cargo') && rig.role === 'source') {
        const specs = buildTwistlockCornerJointSpecs({ cargoPos: cargoTf.position, cargoL: Number(state.L) || 6.058, trailerProfile: trProf, lockedCornerIds: lockedCorners });
        for (const sp of specs) {
          const jid = `tw_${rid}_${sp.cornerId}`;
          bridge.backend.createImpulseJoint({ id: jid, type: 'generic', bodyA: 'cargo', bodyB: trailerId, anchorA: sp.anchorCargo, anchorB: sp.anchorTrailer, contactsEnabled: false });
          twistlockJointIds.push(jid);
        }
      }
      mountedRigs.set(rid, { rig, rid, trailerId, tractorId, kingpinJointId, twistlockJointIds, trProf, tcProf, lockedCount: twistlockJointIds.length, kingpinSheared: false, hangFatigue: 0, kingpinStressPct: 0, prevTractorVy: 0, impactProcessed: false });
    }
    return [...mountedRigs.values()];
  };

  const syncTwistlockJoints = (bridge, interlock) => {
    if (!bridge?.backend || !interlock) return;
    for (const entry of mountedRigs.values()) {
      const lockedNow = getLockedCornerIds(interlock, entry.rid);
      for (let i = entry.twistlockJointIds.length - 1; i >= 0; i--) {
        if (!lockedNow.includes(entry.twistlockJointIds[i].split('_').pop())) {
          bridge.backend.removeImpulseJoint(entry.twistlockJointIds[i]);
          entry.twistlockJointIds.splice(i, 1);
        }
      }
      entry.lockedCount = entry.twistlockJointIds.length;
    }
  };

  const stepAndSync = ({ bridge, state, phy, scene = null, dt = 1 / 60, interlockOverride = null } = {}) => {
    if (!bridge?.backend || !mountedRigs.size) return null;
    syncTwistlockJoints(bridge, interlockOverride || win?.__SAFELIFT_TWISTLOCK_INTERLOCK__?.getState?.() || null);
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
        // Mechanical Fifth-Wheel Pitch Stop ([-18°, +18°] relative angle -> transmits controlled bending lever without launching load)
        if (rawTel.kingpinPitchDeg < -16.0) {
          const ex = (-16.0 - rawTel.kingpinPitchDeg) * (Math.PI / 180);
          const leverImp = Math.min(4500, ex * 28000) * dt;
          bridge.backend.applyImpulseAtPoint(entry.tractorId, { x: 0, y: leverImp, z: 0 }, { x: tcTf.position.x - 1.9, y: tcTf.position.y, z: tcTf.position.z });
          bridge.backend.applyImpulseAtPoint(entry.trailerId, { x: 0, y: leverImp * 0.35, z: 0 }, { x: trTf.position.x + 2.4, y: trTf.position.y, z: trTf.position.z });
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
      if (suspRig && phy?.cargoPos) {
        const cH = Number(state?.H) || 2.591, fp = entry.rig.transform?.deckFootprintWorld || suspRig.deckFootprintWorld;
        const trCx = fp ? (fp.minX + fp.maxX) * 0.5 : (entry.rig.transform?.rigPos?.[0] || 0), trCz = fp ? (fp.minZ + fp.maxZ) * 0.5 : (entry.rig.transform?.rigPos?.[2] || 0);
        const ct = evaluatePerTrailerContact({ trailer: { centerX: trCx, centerZ: trCz, deckFootprint: fp, baseSupportY: (Number(entry.rig.transform?.deckY) || 1.45) + 0.04, heaveY: suspRig.state.heaveY, lengthM: entry.rig.trailer?.dimsM?.L || 12.2, widthM: entry.rig.trailer?.dimsM?.W || 2.438 }, cargo: { cargoX: phy.cargoPos.x, cargoZ: phy.cargoPos.z, cargoBottomY: Number(phy.cargoPos.y) - cH * 0.5, cargoL: Number(state?.L) || 6.058, cargoW: Number(state?.W) || 2.438, massT: Number(state?.weight) || 24, cogOffsetXM: Number(state?.cogX) || 0, cogOffsetZM: Number(state?.cogZ) || 0 } });
        if (Math.abs(ct.effectiveLoadT - suspRig.state.targetLoadT) > 0.25 || Math.abs(ct.leverX - suspRig.state.cogOffsetXM) > 0.05) suspRig.setLoadT(ct.effectiveLoadT, { leverX: ct.leverX, leverZ: ct.leverZ });
        suspRig.step(dt);
      }

      const tcDropSpeed = Math.max(tcFloor.impactSpeedMps, (tcAirY <= 0.04 && entry.prevTractorVy < -MIN_VEHICLE_IMPACT_SPEED_MPS) ? -entry.prevTractorVy : 0);
      if (tcDropSpeed >= MIN_VEHICLE_IMPACT_SPEED_MPS && !entry.impactProcessed) {
        entry.impactProcessed = true;
        destruction.evaluateVehicleImpact({ vehicleNode: tcNode, scene, worldImpactPoint: { x: tcTf.position.x + 1.0, y: 0.12, z: tcTf.position.z }, impactSpeedMps: tcDropSpeed, massKg: entry.tcProf.massKg });
      } else if (tcAirY > 0.35) {
        entry.impactProcessed = false;
      }
      entry.prevTractorVy = tcTf.linvel?.y || 0;

      const liftedRatio = Math.min(1, Math.max(0, (trTf.position.y - entry.trProf.bodyOrigin.y) / 0.25));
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
  const stepFleetSuspensions = ({ scene = null, state = null, phy = null, dt = 1 / 60 } = {}) => {
    const rigs = (scene || win?.sceneRenderer?.scene)?.getObjectByName?.('SafeLiftTransportFleetGroup')?.userData?.suspensionRigs;
    if (!rigs || !phy?.cargoPos) return;
    const cH = Number(state?.H) || 2.591, cargo = { cargoX: phy.cargoPos.x, cargoZ: phy.cargoPos.z, cargoBottomY: Number(phy.cargoPos.y) - cH * 0.5, cargoL: Number(state?.L) || 6.058, cargoW: Number(state?.W) || 2.438, massT: Number(state?.weight) || 24, cogOffsetXM: Number(state?.cogX) || 0, cogOffsetZM: Number(state?.cogZ) || 0 };
    for (const r of Object.values(rigs)) {
      if (!r?.step) continue;
      const fp = r.deckFootprintWorld, cx = fp ? (fp.minX + fp.maxX) * 0.5 : 0, cz = fp ? (fp.minZ + fp.maxZ) * 0.5 : 0;
      const ct = evaluatePerTrailerContact({ trailer: { centerX: cx, centerZ: cz, deckFootprint: fp, baseSupportY: r.baseSupportY + 0.04, heaveY: r.state.heaveY, lengthM: r.state.trailerLengthM, widthM: r.state.trailerWidthM }, cargo });
      if (Math.abs(ct.effectiveLoadT - r.state.targetLoadT) > 0.25 || Math.abs(ct.leverX - r.state.cogOffsetXM) > 0.05) r.setLoadT(ct.effectiveLoadT, { leverX: ct.leverX, leverZ: ct.leverZ });
      r.step(dt);
    }
  };
  const api = {
    mountIntoBridge, syncTwistlockJoints, stepAndSync, stepFleetSuspensions, reset,
    setTipperAngle: (deg, rigId = 'A', stateOverride = null, phyOverride = null) => applyTipperAngleInScene({ scene: win?.sceneRenderer?.scene || null, state: stateOverride || win?.__LIFTING_RUNTIME__?.state, phy: phyOverride || win?.__LIFTING_RUNTIME__?.phy, layout: getCachedTransferLayout(stateOverride || win?.__LIFTING_RUNTIME__?.state), angleDeg: deg, rigId }),
    healAll: (sc) => destruction.healAll(sc || win?.sceneRenderer?.scene || null),
    setKingpinBreakable: (on) => { kingpinBreakable = Boolean(on); }, isKingpinBreakable: () => kingpinBreakable,
    notifyCargoLoadChange: (rigId = 'A', loadT = 0, impactVyMps = 0) => { const r = win?.sceneRenderer?.scene?.getObjectByName?.('SafeLiftTransportFleetGroup')?.userData?.suspensionRigs?.[rigId]; if (r) r.setLoadT(loadT, { impactVyMps }); return r?.state || null; },
    notifyTwistlockGraze: (rigId = 'B', grazeLoadT = 6, leverX = 2.6, leverZ = 1.0) => { const r = win?.sceneRenderer?.scene?.getObjectByName?.('SafeLiftTransportFleetGroup')?.userData?.suspensionRigs?.[rigId]; if (r) r.setLoadT(grazeLoadT, { leverX, leverZ, impactVyMps: -0.08 }); return r?.state || null; },
    getSuspensionState: (rigId = 'A') => win?.sceneRenderer?.scene?.getObjectByName?.('SafeLiftTransportFleetGroup')?.userData?.suspensionRigs?.[rigId]?.state || null,
    getTelemetry: () => lastTelemetry, getTrailerMinY: () => lastTelemetry?.trailerMinY ?? 0
  };
  if (win) win.__SAFELIFT_TRANSPORT_PHYSICS__ = api;
  return api;
}
