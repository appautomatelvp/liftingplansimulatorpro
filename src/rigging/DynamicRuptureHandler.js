// @purpose: Xử lý đứt cáp quá tải (T >= MBL) hoặc cắt cáp thủ công trong chế độ Unified Physics: ngắt ràng buộc lực khỏi TwoWayCableCoupler để Rigid Body rơi/lật 6-DOF thật và kích hoạt sóng quật BrokenCableWhipXPBD kèm va chạm CCD
import * as THREE from 'three';
import { BrokenCableWhipSimulator } from './BrokenCableWhipXPBD.js';
import { buildCargoCompoundSubParts } from './CargoPhysicsProfileRegistry.js';
import { shouldForceOverstretchSnap } from './InextensibleCableGuard.js';

const _a = new THREE.Vector3();
const _b = new THREE.Vector3();

function buildSolidObbs(bridge) {
  const out = [];
  const st = typeof window !== 'undefined' ? window.__LIFTING_RUNTIME__?.state : null;
  const bodyList = ['cargo', 'oog_payload', ...(bridge.beamBodyIds || [])];
  for (const id of bridge.bodyIds || []) if (String(id).startsWith('dunnage_')) bodyList.push(id);
  for (const bodyId of bodyList) {
    const meta = bridge.bodyMeta.get(bodyId);
    if (!meta) continue;
    const tf = bridge.getTransform(bodyId);
    const q = new THREE.Quaternion(tf.quaternion.x, tf.quaternion.y, tf.quaternion.z, tf.quaternion.w);
    if (bodyId === 'cargo' && meta.dims) {
      const parts = buildCargoCompoundSubParts(st?.cargoType || meta.cargoType || 'box', { ...(st || {}), L: meta.dims.l, W: meta.dims.w, H: meta.dims.h });
      for (let i = 0; i < parts.length; i++) {
        const p = parts[i], half = new THREE.Vector3(p.hx, p.hy, p.hz);
        const ctr = new THREE.Vector3(p.cx, p.cy, p.cz).applyQuaternion(q).add(new THREE.Vector3(tf.position.x, tf.position.y, tf.position.z));
        out.push({ shapeType: p.kind, center: ctr, half, halfExtents: half, quat: q, radius: p.radius, halfLen: p.halfLen });
      }
      continue;
    }
    const cols = meta.colliders?.length ? meta.colliders : (meta.dims ? [{ hx: meta.dims.l * 0.5, hy: meta.dims.h * 0.5, hz: meta.dims.w * 0.5 }] : []);
    for (let c = 0; c < cols.length; c++) {
      const col = cols[c], off = col.offset ? new THREE.Vector3(col.offset.x || 0, col.offset.y || 0, col.offset.z || 0).applyQuaternion(q) : new THREE.Vector3();
      const half = new THREE.Vector3(col.hx || 0.25, col.hy || 0.2, col.hz || 0.25);
      out.push({ shapeType: 'box', center: new THREE.Vector3(tf.position.x + off.x, tf.position.y + off.y, tf.position.z + off.z), half, halfExtents: half, quat: q });
    }
  }
  return out;
}

export class DynamicRuptureHandler {
  constructor({ bridge, coupler }) {
    this.bridge = bridge; this.coupler = coupler; this.manualCutQueue = new Set();
    this.whipSimulators = new Map(); this.events = []; this.preRuptureBaselineN = new Map();
    this.peakDafAfterRupture = 1.0; this.prevCargoVelY = 0; this.peakFloorImpactMps = 0;
  }
  queueManualCut(linkId) { if (linkId) this.manualCutQueue.add(String(linkId)); }

  _recordBaseline() {
    for (const l of this.coupler.getActiveLinks()) {
      if (!this.preRuptureBaselineN.has(l.id) && l.tensionN > 100) {
        this.preRuptureBaselineN.set(l.id, l.tensionN);
      }
    }
  }

  _triggerLinkBreak(link, reason, simTime, onRupture) {
    // Capture surviving leg baselines right before rupture for accurate DAF tracking
    this.preRuptureBaselineN.clear();
    for (const other of this.coupler.getActiveLinks()) {
      if (other.id !== link.id && other.tensionN > 50) {
        this.preRuptureBaselineN.set(other.id, other.tensionN);
      }
    }

    const detached = this.coupler.detachCableLink(link.id);
    if (!detached) return null;
    const snapTensionN = Math.max(detached.snapTensionN, reason === 'overload' ? link.mblN : 5000);

    // Wake up connected & stacked bodies and drop damping immediately on ANY cut (all beams including 2-bar Basket)
    const isUpperCut = link.id.startsWith('upper_');
    this.bridge.backend.wakeUp(link.bodyA);
    this.bridge.backend.wakeUp(link.bodyB);
    this.bridge.setBodyDamping?.('cargo', 0.04, 0.08);
    this.bridge.setSwayDampingScale?.(0.15);
    const beamIds = Array.isArray(this.bridge.beamBodyIds) && this.bridge.beamBodyIds.length
      ? this.bridge.beamBodyIds
      : (this.bridge.bodyIds.has('spreader_beam') ? ['spreader_beam'] : []);
    const isMultiFallSts = !isUpperCut
      && this.coupler.getAllLinks().filter((l) => l.id.startsWith('upper_') && !l.broken).length >= 4;
    beamIds.forEach((bId) => {
      if (!this.bridge.bodyIds.has(bId)) return;
      this.bridge.backend.wakeUp(bId);
      // Free pendulum drop on upper cut (0.05); 8-fall STS stays damped (1.6); H-Beam controlled anti-spin (0.45)
      this.bridge.setBodyDamping?.(bId, 0.04, isUpperCut ? 0.05 : (isMultiFallSts ? 1.6 : 0.45));
    });
    if (this.bridge.bodyIds.has('oog_payload')) this.bridge.backend.wakeUp('oog_payload');
    this.bridge.armUpwardClamp?.('cargo', 180, 0.0);

    // On upper-sling cut: immediate downward release at the severed beam end so H-Beam dips within < 0.5s
    if (isUpperCut && link.bodyB.startsWith('spreader_beam') && this.bridge.bodyIds.has(link.bodyB)) {
      const beamMass = this.bridge.bodyMeta.get(link.bodyB)?.massKg || 1400;
      const effUpN = Math.max(snapTensionN, beamMass * 9.81 * 0.5);
      const beamDropImp = Math.min(beamMass * 1.6, effUpN * 0.04);
      this.bridge.backend.applyImpulseAtPoint(link.bodyB, { x: 0, y: -beamDropImp, z: 0 }, link.worldB);
    }

    // On lower-leg cut: strictly DOWNWARD (+ outward on direct 4-Leg Bridle) tension-release at the severed corner
    if (!isUpperCut && link.bodyB === 'cargo') {
      const cargoMass = this.bridge.bodyMeta.get('cargo')?.massKg || 20000;
      const effTensionN = Math.max(snapTensionN, cargoMass * 9.81 * 0.25);
      const isDirectBridle = link.bodyA === 'hook_block';
      const dropImpulse = isDirectBridle
        ? Math.min(cargoMass * 1.15, effTensionN * 0.14)
        : (isMultiFallSts
          ? Math.min(cargoMass * 1.35, effTensionN * 0.18)
          : Math.min(cargoMass * 1.15, effTensionN * 0.09));
      this.bridge.backend.applyImpulseAtPoint('cargo', { x: 0, y: -dropImpulse, z: 0 }, link.worldB);
      if (link.bodyA.startsWith('spreader_beam') && this.bridge.bodyIds.has(link.bodyA)) {
        const beamMass = this.bridge.bodyMeta.get(link.bodyA)?.massKg || 1400;
        const beamTf = this.bridge.getTransform(link.bodyA);
        const stsScale = isMultiFallSts ? 0.22 : 1.0;
        const beamCouple = Math.min(beamMass * 0.28, effTensionN * 0.007) * stsScale;
        const beamShift = Math.min(beamMass * 1.05, effTensionN * 0.022) * stsScale;
        const dx = link.worldA.x - beamTf.position.x, dz = link.worldA.z - beamTf.position.z;
        const oppPt = { x: beamTf.position.x - dx, y: beamTf.position.y, z: beamTf.position.z - dz };
        // Pure X pendulum shift (shiftDirZ = 0 avoids yaw helicopter spin) + pure tilt couple
        const shiftDirX = Math.abs(dx) > 0.05 ? Math.sign(dx) : 0;
        if (shiftDirX !== 0) {
          this.bridge.backend.applyImpulseAtPoint(link.bodyA, { x: shiftDirX * beamShift, y: 0, z: 0 }, beamTf.position);
        }
        this.bridge.backend.applyImpulseAtPoint(link.bodyA, { x: 0, y: -beamCouple, z: 0 }, oppPt);
        this.bridge.backend.applyImpulseAtPoint(link.bodyA, { x: 0, y: beamCouple * 0.65, z: 0 }, link.worldA);
      }
    }

    const isChainMat = String(link.material || '').toLowerCase() === 'chain';
    const pitchDeduct = isChainMat ? Math.max(0.04, ((link.diameterMm || 20) / 1000) * 3.0) : 0;
    const sim = new BrokenCableWhipSimulator({
      totalLengthM: Math.max(0.25, link.restLengthM - pitchDeduct),
      breakFraction: 0.5,
      diameterMm: link.diameterMm || 24,
      material: link.material || 'wire',
      segmentsPerHalf: 20
    });
    _a.set(link.worldA.x, link.worldA.y, link.worldA.z);
    _b.set(link.worldB.x, link.worldB.y, link.worldB.z);
    sim.triggerSnap(_a, _b, Math.min(snapTensionN, 12000), { existingTipU: link.existingTipU || null, existingTipL: link.existingTipL || null });
    if (typeof window !== 'undefined') {
      const midPt = { x: 0.5 * (_a.x + _b.x), y: 0.5 * (_a.y + _b.y), z: 0.5 * (_a.z + _b.z) };
      window.SafeLiftDestructionFx?.onSlingRupture?.({ linkId: link.id, material: link.material, breakPos: midPt, tangentDir: { x: _b.x - _a.x, y: _b.y - _a.y, z: _b.z - _a.z }, snapTensionN, diameterMm: link.diameterMm || 20 });
    }

    this.whipSimulators.set(link.id, { link, sim, latest: null });
    const evt = {
      id: link.id, reason, simTime: +simTime.toFixed(4), snapTensionN: +snapTensionN.toFixed(1),
      mblN: link.mblN, recoilSpeedMps: +sim.recoilSpeedMps.toFixed(2), storedElasticEnergyJ: +sim.storedElasticEnergyJ.toFixed(1)
    };
    this.events.push(evt);
    onRupture?.(evt);
    return evt;
  }

  /** Immediately detaches queued manual cuts before bridge.stepFrame so substep 0 sees the exact post-cut state. */
  flushQueuedCuts(onRupture = null) {
    if (!this.manualCutQueue.size) return 0;
    const simTime = this.bridge.simTime;
    let count = 0;
    for (const link of this.coupler.getActiveLinks()) {
      if (!this.manualCutQueue.has(link.id)) continue;
      this.manualCutQueue.delete(link.id);
      this._triggerLinkBreak(link, 'manual_cut', simTime, onRupture);
      count++;
    }
    return count;
  }

  /**
   * Evaluates cable MBL overload & queued manual cuts, steps active whip simulators with CCD,
   * and measures surviving-cable DAF & cargo floor impact deceleration.
   */
  stepFrame(frameDt = 1 / 60, { onRupture = null } = {}) {
    this._recordBaseline();
    const simTime = this.bridge.simTime;

    for (const link of this.coupler.getActiveLinks()) {
      const manual = this.manualCutQueue.has(link.id);
      const overstretched = shouldForceOverstretchSnap({
        dist: link.currentDistM, restLengthM: link.restLengthM, tensionN: link.tensionN,
        mblN: link.mblN, material: link.material, overstretchSubsteps: link._overstretchSubsteps || 0
      });
      const overloaded = link.tensionN >= link.mblN || overstretched;
      if (manual || overloaded) {
        this.manualCutQueue.delete(link.id);
        this._triggerLinkBreak(link, manual ? 'manual_cut' : 'overload', simTime, onRupture);
      }
    }

    // Track dynamic amplification factor (DAF) on surviving cables after any rupture
    if (this.events.length > 0) {
      for (const link of this.coupler.getActiveLinks()) {
        const base = this.preRuptureBaselineN.get(link.id);
        if (base && base > 100 && link.tensionN > 0) {
          const daf = link.tensionN / base;
          if (daf > this.peakDafAfterRupture) this.peakDafAfterRupture = daf;
        }
      }
    }

    // Step broken cable halves with swept-sphere CCD against cargo, OOG crate & floor
    if (this.whipSimulators.size > 0) {
      const obbBoxes = buildSolidObbs(this.bridge);
      for (const entry of this.whipSimulators.values()) {
        const wA = this.bridge.localToWorld(entry.link.bodyA, entry.link.localAnchorA);
        const wB = this.bridge.localToWorld(entry.link.bodyB, entry.link.localAnchorB);
        _a.set(wA.x, wA.y, wA.z);
        _b.set(wB.x, wB.y, wB.z);
        entry.latest = entry.sim.step(frameDt, _a, _b, { obbBoxes, groundY: this.bridge.floorY });
      }
    }

    // Track sudden downward velocity arrest on floor, dunnage, or trailer impact
    const cargoTf = this.bridge.getTransform('cargo');
    const curVy = cargoTf.linvel.y;
    const onFloor = this.bridge.backend.hasContactBetween('cargo', 'floor')
      || Array.from(this.bridge.bodyIds || []).some((id) => (id.startsWith('dunnage_') || id.startsWith('trailer_')) && this.bridge.backend.hasContactBetween('cargo', id));
    const speedDrop = (onFloor || (curVy - this.prevCargoVelY) > 2.2) && this.prevCargoVelY < -0.5 ? Math.max(0, curVy - this.prevCargoVelY) : 0;
    if (speedDrop > this.peakFloorImpactMps) this.peakFloorImpactMps = speedDrop;
    this.prevCargoVelY = curVy;

    const beamIds = Array.isArray(this.bridge.beamBodyIds) && this.bridge.beamBodyIds.length
      ? this.bridge.beamBodyIds
      : (this.bridge.bodyIds.has('spreader_beam') ? ['spreader_beam'] : []);
    const spreaderResting = beamIds.some((bId) => this.bridge.bodyIds.has(bId) && (
      this.bridge.backend.hasContactBetween(bId, 'cargo')
      || this.bridge.backend.hasContactBetween(bId, 'oog_payload')
      || this.bridge.backend.hasContactBetween(bId, 'floor')
    ));

    return { speedDrop, onFloor, spreaderResting, activeWhipCount: this.whipSimulators.size };
  }

  getWhipPoints(linkId) {
    return this.whipSimulators.get(linkId)?.latest || null;
  }

  getSummary() {
    return {
      ruptureCount: this.events.length,
      peakDaf: +this.peakDafAfterRupture.toFixed(3),
      peakFloorImpactMps: +this.peakFloorImpactMps.toFixed(2),
      events: [...this.events]
    };
  }
}
