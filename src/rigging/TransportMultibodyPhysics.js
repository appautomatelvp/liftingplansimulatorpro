// @purpose: Cầu nối Vật lý Đa vật thể 6-DOF (Rapier3D Compound Colliders Đầu kéo+Moóc, Khớp Kingpin SphericalJoint & 4 Gù Twistlock FL/FR/RL/RR, 0 chạm LOCK-01)
import * as THREE from 'three';
import {
  buildTrailerPhysicsProfile,
  buildTractorPhysicsProfile,
  buildTwistlockCornerJointSpecs,
  evaluateTransportArticulation,
  KINGPIN_LIMITS_DEG
} from '../core/TransportPhysicsProfile.js';
import { getLockedCornerIds } from '../core/TrailerTwistlockInterlock.js';
import { getCachedTransferLayout } from '../graphics/TransportRigBuilder.js';
import { playTransportHazardAlarm, renderTransportHazardBanner } from '../ui/TransportHazardHud.js';

const _qOrig = new THREE.Quaternion();
const _qLive = new THREE.Quaternion();
const _vOff = new THREE.Vector3();
const _vWorld = new THREE.Vector3();

function addCompoundBoxes(backend, bodyId, boxes) {
  for (const box of boxes) {
    backend.addCollider(bodyId, {
      type: 'box',
      hx: box.halfExtents.x,
      hy: box.halfExtents.y,
      hz: box.halfExtents.z,
      offset: box.offset,
      friction: box.friction,
      restitution: box.restitution
    });
  }
}

export function createTransportMultibodyController(win = typeof window !== 'undefined' ? window : null) {
  const mountedRigs = new Map();
  let lastTelemetry = null;
  let lastAlarmMs = 0;

  const mountIntoBridge = (bridge, state, layoutOverride = null, interlockOverride = null) => {
    mountedRigs.clear();
    lastTelemetry = null;
    if (!bridge?.backend || !state) return [];
    const layout = layoutOverride || getCachedTransferLayout(state);
    if (!layout || layout.mode === 'none' || !layout.rigs?.length) return [];

    const interlock = interlockOverride || win?.__SAFELIFT_TWISTLOCK_INTERLOCK__?.getState?.() || null;
    const cargoTf = bridge.bodyIds?.has('cargo')
      ? bridge.getTransform('cargo')
      : { position: { x: 0, y: (layout.supportYAtOrigin || 1.45) + (state.H || 2.59) * 0.5, z: 0 } };

    for (const rig of layout.rigs) {
      const rid = rig.rigId;
      const trProf = buildTrailerPhysicsProfile(rig);
      const tcProf = buildTractorPhysicsProfile(rig, trProf);
      const trailerId = `trailer_${rid}`;
      const tractorId = `tractor_${rid}`;

      bridge.backend.createBody({
        id: trailerId, type: 'dynamic', mass: trProf.massKg,
        position: trProf.bodyOrigin, rotation: { x: 0, y: 0, z: 0, w: 1 },
        linearDamping: 0.45, angularDamping: 1.8, ccdEnabled: true
      });
      addCompoundBoxes(bridge.backend, trailerId, trProf.compoundBoxes);
      bridge.backend.setBodyMassAndCoG(trailerId, trProf.massKg, trProf.comLocal, trProf.dims);

      bridge.backend.createBody({
        id: tractorId, type: 'dynamic', mass: tcProf.massKg,
        position: tcProf.bodyOrigin, rotation: { x: 0, y: 0, z: 0, w: 1 },
        linearDamping: 0.5, angularDamping: 2.0, ccdEnabled: true
      });
      addCompoundBoxes(bridge.backend, tractorId, tcProf.compoundBoxes);
      bridge.backend.setBodyMassAndCoG(tractorId, tcProf.massKg, tcProf.comLocal, tcProf.dims);

      // Real 6-DOF Kingpin SphericalJoint coupling Tractor <-> Trailer
      const kingpinJointId = `kingpin_${rid}`;
      bridge.backend.createImpulseJoint({
        id: kingpinJointId,
        type: 'spherical',
        bodyA: tractorId,
        bodyB: trailerId,
        anchorA: tcProf.kingpinLocal,
        anchorB: trProf.kingpinLocal
      });

      // Individual corner twistlock joints (FL, FR, RL, RR) when cargo sits on locked rig
      const lockedCorners = interlock ? getLockedCornerIds(interlock, rid) : [];
      const twistlockJointIds = [];
      if (lockedCorners.length > 0 && bridge.bodyIds?.has('cargo') && rig.role === 'source') {
        const specs = buildTwistlockCornerJointSpecs({
          cargoPos: cargoTf.position,
          cargoL: Number(state.L) || 6.058,
          trailerProfile: trProf,
          lockedCornerIds: lockedCorners
        });
        for (const sp of specs) {
          const jid = `tw_${rid}_${sp.cornerId}`;
          bridge.backend.createImpulseJoint({
            id: jid,
            type: 'spherical',
            bodyA: 'cargo',
            bodyB: trailerId,
            anchorA: sp.anchorCargo,
            anchorB: sp.anchorTrailer
          });
          twistlockJointIds.push(jid);
        }
      }

      mountedRigs.set(rid, {
        rig, rid, trailerId, tractorId, kingpinJointId,
        twistlockJointIds, trProf, tcProf,
        lockedCount: twistlockJointIds.length
      });
    }
    return [...mountedRigs.values()];
  };

  const syncTwistlockJoints = (bridge, interlock) => {
    if (!bridge?.backend || !interlock) return;
    for (const entry of mountedRigs.values()) {
      const lockedNow = getLockedCornerIds(interlock, entry.rid);
      for (let i = entry.twistlockJointIds.length - 1; i >= 0; i--) {
        const jid = entry.twistlockJointIds[i];
        const cid = jid.split('_').pop();
        if (!lockedNow.includes(cid)) {
          bridge.backend.removeImpulseJoint(jid);
          entry.twistlockJointIds.splice(i, 1);
        }
      }
      entry.lockedCount = entry.twistlockJointIds.length;
    }
  };

  const stepAndSync = ({ bridge, state, phy, scene, interlockOverride = null } = {}) => {
    if (!bridge?.backend || !mountedRigs.size) return null;
    const interlock = interlockOverride || win?.__SAFELIFT_TWISTLOCK_INTERLOCK__?.getState?.() || null;
    syncTwistlockJoints(bridge, interlock);

    let primaryTelemetry = null;
    for (const entry of mountedRigs.values()) {
      const trTf = bridge.backend.getTransform(entry.trailerId);
      const tcTf = bridge.backend.getTransform(entry.tractorId);
      if (!trTf || !tcTf) continue;

      const liftedRatio = Math.min(1, Math.max(0, (trTf.position.y - entry.trProf.bodyOrigin.y) / 0.35));
      const addedHookLoadT = entry.lockedCount > 0 && liftedRatio > 0.05
        ? ((entry.trProf.massKg + entry.tcProf.massKg * 0.35) / 1000) * Math.min(1, liftedRatio * 1.4)
        : 0;

      const tel = evaluateTransportArticulation({
        trailerTf: trTf, tractorTf: tcTf,
        trailerProfile: entry.trProf, tractorProfile: entry.tcProf,
        lockedCount: entry.lockedCount, addedHookLoadT
      });

      // Soft mechanical stop when Kingpin reaches ±18° pitch or ±12° roll limit
      if (Math.abs(tel.kingpinPitchDeg) > KINGPIN_LIMITS_DEG.pitchMax || Math.abs(tel.kingpinRollDeg) > KINGPIN_LIMITS_DEG.rollMax) {
        const excessRad = (Math.abs(tel.kingpinPitchDeg) - KINGPIN_LIMITS_DEG.pitchMax) * (Math.PI / 180);
        if (excessRad > 0) {
          const liftImp = Math.min(6000, excessRad * 24000) * (1 / 60);
          const frontPt = {
            x: tcTf.position.x + entry.tcProf.frontAxleProbeLocal.x,
            y: tcTf.position.y,
            z: tcTf.position.z
          };
          bridge.backend.applyImpulseAtPoint?.(entry.tractorId, { x: 0, y: liftImp, z: 0 }, frontPt);
        }
      }

      if (!primaryTelemetry || entry.rid === 'A') primaryTelemetry = tel;

      if (scene) {
        const rigGroup = scene.getObjectByName?.(`TransportRig_${entry.rid}`);
        const trNode = rigGroup?.getObjectByName?.(`TransportTrailerBody_${entry.rid}`);
        const tcNode = rigGroup?.getObjectByName?.(`TransportTractorBody_${entry.rid}`);
        const yawInv = -(entry.rig.transform.rigYawRad || Math.PI * 0.5);
        _qOrig.setFromAxisAngle(new THREE.Vector3(0, 1, 0), yawInv);
        const qOrigInv = _qOrig.clone().invert();

        if (trNode) {
          _vWorld.set(trTf.position.x - entry.trProf.bodyOrigin.x, trTf.position.y - entry.trProf.bodyOrigin.y, trTf.position.z - entry.trProf.bodyOrigin.z);
          _vWorld.applyQuaternion(_qOrig);
          trNode.position.copy(_vWorld);
          _qLive.set(trTf.quaternion.x, trTf.quaternion.y, trTf.quaternion.z, trTf.quaternion.w);
          trNode.quaternion.copy(_qOrig).multiply(_qLive).multiply(qOrigInv);
        }
        if (tcNode) {
          _vOff.set(tcTf.position.x - entry.tcProf.bodyOrigin.x, tcTf.position.y - entry.tcProf.bodyOrigin.y, tcTf.position.z - entry.tcProf.bodyOrigin.z);
          _vOff.applyQuaternion(_qOrig);
          tcNode.position.copy(_vOff);
          _qLive.set(tcTf.quaternion.x, tcTf.quaternion.y, tcTf.quaternion.z, tcTf.quaternion.w);
          tcNode.quaternion.copy(_qOrig).multiply(_qLive).multiply(qOrigInv);
        }
      }
    }

    lastTelemetry = primaryTelemetry;
    if (phy && primaryTelemetry) {
      phy.transportTelemetry = primaryTelemetry;
      if (primaryTelemetry.hazardActive) {
        phy.hookLoadT = (Number(phy.hookLoadT) || Number(state?.weight) || 22) + primaryTelemetry.addedHookLoadT;
        const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
        if (now - lastAlarmMs > 1800) {
          lastAlarmMs = now;
          playTransportHazardAlarm();
        }
      }
    }

    if (typeof document !== 'undefined' && primaryTelemetry) {
      renderTransportHazardBanner(document, {
        active: primaryTelemetry.hazardActive,
        isEn: state?.lang === 'en',
        telemetry: primaryTelemetry,
        onQuickLowerUnlock: () => {
          win?.beginSmoothSetDown?.();
          const poll = setInterval(() => {
            if ((lastTelemetry?.trailerMinY ?? 0) <= 0.06) {
              clearInterval(poll);
              win?.__SAFELIFT_TWISTLOCK_INTERLOCK__?.toggleRigLock?.('A', false, { trailerMinY: 0 });
              win?.SafeLiftUnifiedPhysics?.reset?.();
              renderTransportHazardBanner(document, { active: false });
            }
          }, 180);
          setTimeout(() => clearInterval(poll), 9000);
        }
      });
    }
    return primaryTelemetry;
  };

  const reset = () => {
    mountedRigs.clear();
    lastTelemetry = null;
    if (typeof document !== 'undefined') renderTransportHazardBanner(document, { active: false });
  };

  const api = {
    mountIntoBridge, syncTwistlockJoints, stepAndSync, reset,
    getTelemetry: () => lastTelemetry,
    getTrailerMinY: () => lastTelemetry?.trailerMinY ?? 0
  };
  if (win) win.__SAFELIFT_TRANSPORT_PHYSICS__ = api;
  return api;
}
