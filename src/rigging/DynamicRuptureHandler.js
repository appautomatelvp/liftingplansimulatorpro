// @purpose: Xử lý đứt cáp quá tải (T >= MBL) hoặc cắt cáp thủ công trong chế độ Unified Physics: ngắt ràng buộc lực khỏi TwoWayCableCoupler để Rigid Body rơi/lật 6-DOF thật và kích hoạt sóng quật BrokenCableWhipXPBD kèm va chạm CCD
import * as THREE from 'three';
import { BrokenCableWhipSimulator } from './BrokenCableWhipXPBD.js';

const _a = new THREE.Vector3();
const _b = new THREE.Vector3();

function buildSolidObbs(bridge) {
  const out = [];
  for (const bodyId of ['cargo', 'oog_payload']) {
    const meta = bridge.bodyMeta.get(bodyId);
    if (!meta?.dims) continue;
    const tf = bridge.getTransform(bodyId);
    out.push({
      center: new THREE.Vector3(tf.position.x, tf.position.y, tf.position.z),
      halfExtents: new THREE.Vector3(meta.dims.l * 0.5, meta.dims.h * 0.5, meta.dims.w * 0.5),
      quat: new THREE.Quaternion(tf.quaternion.x, tf.quaternion.y, tf.quaternion.z, tf.quaternion.w)
    });
  }
  return out;
}

export class DynamicRuptureHandler {
  constructor({ bridge, coupler }) {
    this.bridge = bridge;
    this.coupler = coupler;
    this.manualCutQueue = new Set();
    /** @type {Map<string, { link: any, sim: BrokenCableWhipSimulator, latest: any }>} */
    this.whipSimulators = new Map();
    this.events = [];
    this.preRuptureBaselineN = new Map();
    this.peakDafAfterRupture = 1.0;
    this.prevCargoVelY = 0;
    this.peakFloorImpactMps = 0;
  }

  queueManualCut(linkId) {
    if (linkId) this.manualCutQueue.add(String(linkId));
  }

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

    // Wake up connected & stacked bodies and restore low free-fall/pendulum damping immediately on rupture
    const isUpperCut = link.id.startsWith('upper_');
    this.bridge.backend.wakeUp(link.bodyA);
    this.bridge.backend.wakeUp(link.bodyB);
    this.bridge.setBodyDamping?.('cargo', isUpperCut ? 0.10 : 0.15, isUpperCut ? 0.15 : 0.25);
    if (this.bridge.bodyIds.has('spreader_beam')) {
      this.bridge.backend.wakeUp('spreader_beam');
      this.bridge.setBodyDamping?.('spreader_beam', isUpperCut ? 0.05 : 0.25, isUpperCut ? 0.05 : 0.45);
    }
    if (this.bridge.bodyIds.has('oog_payload')) this.bridge.backend.wakeUp('oog_payload');

    const sim = new BrokenCableWhipSimulator({
      totalLengthM: link.restLengthM,
      breakFraction: 0.5,
      diameterMm: link.diameterMm || 24,
      material: link.material || 'wire',
      segmentsPerHalf: 10
    });
    _a.set(link.worldA.x, link.worldA.y, link.worldA.z);
    _b.set(link.worldB.x, link.worldB.y, link.worldB.z);
    sim.triggerSnap(_a, _b, snapTensionN);

    this.whipSimulators.set(link.id, { link, sim, latest: null });
    const evt = {
      id: link.id,
      reason,
      simTime: +simTime.toFixed(4),
      snapTensionN: +snapTensionN.toFixed(1),
      mblN: link.mblN,
      recoilSpeedMps: +sim.recoilSpeedMps.toFixed(2),
      storedElasticEnergyJ: +sim.storedElasticEnergyJ.toFixed(1)
    };
    this.events.push(evt);
    onRupture?.(evt);
    return evt;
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
      const overloaded = link.tensionN >= link.mblN;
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

    // Track sudden downward velocity arrest on floor impact
    const cargoTf = this.bridge.getTransform('cargo');
    const curVy = cargoTf.linvel.y;
    const onFloor = this.bridge.backend.hasContactBetween('cargo', 'floor');
    const speedDrop = onFloor && this.prevCargoVelY < -0.5 ? Math.max(0, curVy - this.prevCargoVelY) : 0;
    if (speedDrop > this.peakFloorImpactMps) this.peakFloorImpactMps = speedDrop;
    this.prevCargoVelY = curVy;

    const spreaderResting = this.bridge.bodyIds.has('spreader_beam') && (
      this.bridge.backend.hasContactBetween('spreader_beam', 'cargo')
      || this.bridge.backend.hasContactBetween('spreader_beam', 'oog_payload')
      || this.bridge.backend.hasContactBetween('spreader_beam', 'floor')
    );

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
