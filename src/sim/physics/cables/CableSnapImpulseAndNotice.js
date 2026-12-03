// @purpose: Xung giật khi đứt cáp, mở khóa pose động, mô-men mất nhánh khung và thông báo sự cố đứt cáp tách từ cables_break.js
import { gearCableRecord } from './CableSwlAndStaticShares.js';
import { initCableBreak } from './CableBreakLifecycle.js';

export function releaseSnapImpulse(cable, deps) {
  if (!cable || !cable.b || cable.b.kind === 'hook') return;
  const { phy, state, attachWorld, G_EARTH, inertiaInverseAboutCog, kickEnd } = deps;
  const isGrounded = (phy.groundClearance || 0) <= 0.05 || state.poseLock;
  const seenT = Math.max(
    cable.tensionT || 0,
    cable.role === 'leg' ? (phy.legTensions[cable.index] || 0) : 0,
    cable.role === 'upper' ? (phy.upperTensions[cable.index] || 0) : 0,
    isGrounded ? 0 : 0.35
  );
  if (seenT <= 1e-4) return;
  const pA = attachWorld(cable.a);
  const pB = attachWorld(cable.b);
  const unload = pB.clone().sub(pA);
  if (unload.lengthSq() < 1e-8) unload.set(0, -1, 0);
  else unload.normalize();
  // Taut snap: stronger unload impulse so the load lists; slack cut: gentle.
  const mass = Math.max(80, state.weight * 1000);
  const tautFactor = (!cable.slack && seenT > 0.12) ? 0.028 : 0.008;
  const maxDv = (!cable.slack && seenT > 0.12) ? 1.15 : 0.35;
  const j = Math.min(seenT * 1000 * G_EARTH * tautFactor, mass * maxDv);
  const invMass = 1 / mass;
  const invI = inertiaInverseAboutCog(mass, state.L, state.W, state.H, state.cogX, state.cogY, state.cogZ);
  if (!isGrounded) {
    kickEnd(cable.b, unload, j, invMass, invI, phy.cargoVel, phy.cargoOmega);
  }
  if (cable.a && cable.a.kind === 'body' && cable.a.body) {
    kickEnd(cable.a, unload.clone().negate(), j * 0.4, invMass, invI, phy.cargoVel, phy.cargoOmega);
  }
  if (phy.cargoVel.length() > 2.5) phy.cargoVel.setLength(2.5);
  if (phy.cargoOmega.length() > 1.2) phy.cargoOmega.setLength(1.2);
}

// A cable can be cut while the scenario is still in the convenient
// "placed pose" preview mode. A broken load path is never a pose: it must
// immediately enter the dynamic solver so gravity and the remaining cables
// can create the resulting swing, tilt, or fall on the next substep.
export function releaseRigForCableFailure(deps) {
  const { state, phy, syncPoseLockUI } = deps;
  if (!state.poseLock) return;
  state.poseLock = false;
  phy.rigLive = true;
  // The locked pose has no accumulated dynamic velocity. Start the
  // failure from rest rather than inheriting stale values from a prior run.
  if (phy.cargoVel) phy.cargoVel.set(0, 0, 0);
  if (phy.cargoOmega) phy.cargoOmega.set(0, 0, 0);
  (phy.beams || []).forEach(b => {
    if (b.v) b.v.set(0, 0, 0);
    if (b.w) b.w.set(0, 0, 0);
  });
  if (syncPoseLockUI) syncPoseLockUI();
}

// A parted frame top bridle instantly removes the reaction at one
// corner of the load path. Preserve that real unbalanced moment as a
// small angular impulse rather than waiting for a perfectly symmetric
// constraint solver to discover it several frames later. Equal cuts
// at all four corners cancel naturally, while a single off-centre cut
// starts the expected heavy, smooth list.
export function applyLostFrameBranchMoment(cable, deps) {
  const { THREE, state, phy, cargoComNow, attachWorld, G_EARTH, inertiaInverseAboutCog, alphaFromTorque } = deps;
  if (!cable || cable._frameMomentApplied || cable.role !== 'upper'
    || state.beamType !== 'frame' || (phy.groundClearance || 0) <= 0.05) return;
  const lower = (phy.cables || []).find(c => c.role === 'leg' && c.index === cable.index);
  if (!lower || !lower.b || lower.b.kind !== 'cargo') return;
  const mass = Math.max(80, (phy.effectiveCargoWeightT != null ? phy.effectiveCargoWeightT : state.weight) * 1000);
  const com = cargoComNow();
  const r = attachWorld(lower.b).sub(com);
  // Approximate the lost share of vertical support over the short
  // shock-transfer interval. It is deliberately modest: gravity
  // and the remaining legs then govern the continuing motion.
  const lostReaction = new THREE.Vector3(0, -mass * G_EARTH * 0.30, 0);
  const torque = new THREE.Vector3().crossVectors(r, lostReaction);
  const invI = inertiaInverseAboutCog(mass, state.L, state.W, state.H, state.cogX, state.cogY, state.cogZ);
  const dOmega = alphaFromTorque(torque, phy.cargoQuat, invI).multiplyScalar(0.30);
  if (dOmega.length() > 0.22) dOmega.setLength(0.22);
  phy.cargoOmega.add(dOmega);
  cable._frameMomentApplied = true;
}

export function noteCableSnap(cable, message, frac, deps) {
  const {
    state, phy, RIG, attachWorld, simAudio,
    checkTwinHalfDetachment, cargoHasIntactLoadLegs,
    clearStsTwinCableFlareState, applyStsTwinCableFlareVisual, syncTwinCableLugsFromFlare,
    cargoAabbClearance, syncPoseLockUI, spawnSnapSparks
  } = deps;
  releaseRigForCableFailure(deps);
  const rec = gearCableRecord(cable, state);
  if (rec) rec.broken = true;
  releaseSnapImpulse(cable, deps);
  applyLostFrameBranchMoment(cable, deps);
  // frac = cut location along A→B (0..1); omit for mid-span default
  initCableBreak(cable, frac, deps);
  if (cable) {
    cable._failureProcessed = true;
    if (RIG && RIG.applySnapWhip) {
      const mbl = (rec && (rec.swlT || 20) * Math.max(1.5, rec.sf || 5)) * 1000 * 9.80665;
      RIG.applySnapWhip(cable, (cable.tensionT || 0) * 1000 * 9.80665, mbl, {
        material: (rec && rec.slingType) || state.slingType || 'wire', lengthM: cable.L0 || 4, diameterMm: (rec && rec.diaMm) || 24, tangent: cable.n
      });
    }
  }

  // Twin: if one 20ft lost both outer legs, that half free-falls on its own.
  if (checkTwinHalfDetachment) checkTwinHalfDetachment();

  // All lower legs gone → free fall under gravity (never freeze mid-air).
  if (!cargoHasIntactLoadLegs()) {
    state.poseLock = false;
    phy.rigLive = true;
    if (clearStsTwinCableFlareState) {
      // Keep residual sep for wreckage look, but drop the plant pitch
      // that was falsely seating toes on the quay while COM floated.
      if (phy.twinCableFlare) {
        phy.twinCableFlare.pitchA = 0;
        phy.twinCableFlare.pitchB = 0;
        phy.twinCableFlare.targetSmooth = 0;
        phy.twinCableFlare.planted = false;
        phy.twinCableFlare.active = (phy.twinCableFlare.sepExtra || 0) > 0.02;
      }
      if (applyStsTwinCableFlareVisual) applyStsTwinCableFlareVisual();
      if (syncTwinCableLugsFromFlare) syncTwinCableLugsFromFlare();
    }
    if (phy.cargoVel && cargoAabbClearance() > 0.08) {
      phy.cargoVel.y = Math.min(phy.cargoVel.y, -1.2);
    }
    if (syncPoseLockUI) syncPoseLockUI();
  }

  const isGrounded = cargoAabbClearance() <= 0.05;
  phy.shock = isGrounded ? 1.0 : 1.8;
  phy.shockFrames = isGrounded ? 0 : 14;
  const br = cable && cable.break;
  const pin = br ? br.tipU.clone().lerp(br.tipL, 0.5)
    : (cable.b ? attachWorld(cable.b) : phy.cargoPos.clone());
  spawnSnapSparks(pin);
  if (simAudio) {
    const snapType = (rec && (rec.slingType || (rec.grade === 'g80' || rec.grade === 'g100' ? 'chain' : (rec.grade === 'poly' ? 'web' : (rec.grade === 'hmpe' ? 'round_sling' : 'wire'))))) || state.slingType || 'wire';
    simAudio.playCableSnap({
      role: cable ? cable.role : 'leg',
      type: snapType
    });
  }
  const status = typeof document !== 'undefined' ? document.getElementById('sim-status-text') : null;
  if (status) {
    if (isGrounded) {
      status.textContent = message + ' Kiện hàng đang nằm trên mặt đất/đà kê — giữ nguyên trạng thái cân bằng trên sàn.';
    } else if (!cargoHasIntactLoadLegs()) {
      status.textContent = message + ' Mất toàn bộ đường tải — kiện rơi tự do theo trọng lực.';
    } else if (phy.twinFallen && (phy.twinFallen.A || phy.twinFallen.B)) {
      status.textContent = message + ' Một 20ft twin đã mất cáp — rơi tự do; nửa còn lại vẫn treo.';
    } else {
      status.textContent = message + ' Các nhánh còn lại nhận hệ số xung kích 1.8.';
    }
  }
}
