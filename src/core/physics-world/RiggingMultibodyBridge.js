// @purpose: Cầu nối đa vật thể Rapier3D WASM (CCD + FixedStepLoop substeps=6) xây dựng chuỗi Dynamic Rigid Body (Hook, Shackles, Spreader, Cargo có CoG lệch tâm, Sàn/Đà kê) và Impulse Joints dễ gãy — thuần SI, không DOM/Three.js
import { RapierBackend } from './RapierBackend.js';
import { FixedStepLoop } from './FixedStepLoop.js';
import { G_ACCEL } from './Units.js';

function rotateVecByQuat(v, q) {
  const qx = q.x, qy = q.y, qz = q.z, qw = q.w;
  const ix = qw * v.x + qy * v.z - qz * v.y;
  const iy = qw * v.y + qz * v.x - qx * v.z;
  const iz = qw * v.z + qx * v.y - qy * v.x;
  const iw = -qx * v.x - qy * v.y - qz * v.z;
  return {
    x: ix * qw + iw * -qx + iy * -qz - iz * -qy,
    y: iy * qw + iw * -qy + iz * -qx - ix * -qz,
    z: iz * qw + iw * -qz + ix * -qy - iy * -qx
  };
}

export class RiggingMultibodyBridge {
  constructor({ fixedDt = 1 / 60, substeps = 6, gravityY = -G_ACCEL } = {}) {
    this.backend = new RapierBackend({ gravityY, allowSleep: false });
    this.fixedDt = fixedDt;
    this.substeps = Math.max(1, substeps);
    this.simTime = 0;
    this.bodyIds = new Set();
    this.bodyMeta = new Map();
    this.jointMeta = new Map();
    this.substepCallbacks = [];
    this.floorY = 0;
    this.ready = false;

    this.loop = new FixedStepLoop({
      fixedDt: this.fixedDt,
      substeps: this.substeps,
      onSubstep: (h, idx) => this._stepSubstep(h, idx)
    });
  }

  async init() {
    await this.backend.init();
    this.ready = true;
    return this;
  }

  addSubstepListener(fn) {
    if (typeof fn === 'function') this.substepCallbacks.push(fn);
  }

  clearSubstepListeners() {
    this.substepCallbacks = [];
  }

  _registerBody(desc, colliderDesc, comLocal = null, dims = null) {
    this.backend.createBody(desc);
    if (colliderDesc) this.backend.addCollider(desc.id, colliderDesc);
    if (desc.type === 'dynamic' && desc.mass) {
      this.backend.setBodyMassAndCoG(desc.id, desc.mass, comLocal || { x: 0, y: 0, z: 0 }, dims || { l: 1, h: 1, w: 1 });
    }
    this.bodyIds.add(desc.id);
    this.bodyMeta.set(desc.id, { massKg: desc.mass || 0, type: desc.type || 'dynamic', dims: dims || null });
    return desc.id;
  }

  /**
   * Builds full heavy-rigging multibody chain in SI units (m, kg, s, N).
   */
  buildRiggingChain({
    hookPos = { x: 0, y: 8, z: 0 },
    cargo = { massKg: 20000, L: 6.0, W: 2.4, H: 2.4, pos: { x: 0, y: 1.2, z: 0 }, cogLocal: { x: 0, y: 0, z: 0 } },
    beam = null,
    shackles = [],
    floorY = 0,
    dunnage = []
  } = {}) {
    if (!this.ready) throw new Error('RiggingMultibodyBridge.init() must be awaited first.');
    this.floorY = floorY;

    // 1. Static ground deck (y = floorY)
    this._registerBody(
      { id: 'floor', type: 'fixed', position: { x: 0, y: floorY - 0.5, z: 0 } },
      { type: 'box', hx: 40, hy: 0.5, hz: 40, friction: 0.65, restitution: 0.12 }
    );

    // Optional timber/steel dunnage sleepers on deck
    dunnage.forEach((d, i) => {
      this._registerBody(
        { id: `dunnage_${i}`, type: 'fixed', position: d.pos },
        { type: 'box', hx: (d.L || 2.4) * 0.5, hy: (d.H || 0.2) * 0.5, hz: (d.W || 0.25) * 0.5, friction: 0.55, restitution: 0.08 }
      );
    });

    // 2. Kinematic Hoist Anchor + Dynamic Hook Block linked via SphericalJoint
    this._registerBody(
      { id: 'hoist_anchor', type: 'kinematicPosition', position: { x: hookPos.x, y: hookPos.y + 0.45, z: hookPos.z } },
      null
    );
    this._registerBody(
      { id: 'hook_block', type: 'dynamic', mass: 450, position: { ...hookPos }, ccdEnabled: true, linearDamping: 0.8, angularDamping: 1.2 },
      { type: 'box', hx: 0.22, hy: 0.28, hz: 0.18, friction: 0.4, restitution: 0.1 },
      { x: 0, y: 0, z: 0 },
      { l: 0.44, h: 0.56, w: 0.36 }
    );
    this.createJoint({
      id: 'joint_hoist_hook', type: 'spherical',
      bodyA: 'hoist_anchor', bodyB: 'hook_block',
      anchorA: { x: 0, y: -0.45, z: 0 }, anchorB: { x: 0, y: 0.28, z: 0 }
    });

    // 3. Optional Dynamic Spreader / Lifting Beam
    if (beam && beam.type !== 'none') {
      const bL = Math.max(1.0, beam.L || cargo.L || 6.0);
      const bW = Math.max(0.25, beam.W || 0.45);
      const bH = Math.max(0.25, beam.H || 0.45);
      const bPos = beam.pos || { x: hookPos.x, y: Math.max(cargo.pos.y + cargo.H * 0.5 + 1.4, hookPos.y - 2.6), z: hookPos.z };
      this._registerBody(
        { id: 'spreader_beam', type: 'dynamic', mass: Math.max(80, beam.massKg || 850), position: bPos, ccdEnabled: true, linearDamping: 0.65, angularDamping: 0.9 },
        { type: 'box', hx: bL * 0.5, hy: bH * 0.5, hz: bW * 0.5, friction: 0.45, restitution: 0.1 },
        { x: 0, y: 0, z: 0 },
        { l: bL, h: bH, w: bW }
      );
    }

    // 4. Dynamic Cargo with TRUE eccentric CoG & CCD
    const cL = Math.max(0.5, cargo.L || 6.0);
    const cW = Math.max(0.4, cargo.W || 2.4);
    const cH = Math.max(0.4, cargo.H || 2.4);
    const cPos = cargo.pos || { x: 0, y: floorY + cH * 0.5 + 0.01, z: 0 };
    this._registerBody(
      { id: 'cargo', type: 'dynamic', mass: Math.max(50, cargo.massKg || 20000), position: cPos, ccdEnabled: true, linearDamping: 0.35, angularDamping: 0.55 },
      { type: 'box', hx: cL * 0.5, hy: cH * 0.5, hz: cW * 0.5, friction: 0.55, restitution: 0.14 },
      cargo.cogLocal || { x: 0, y: 0, z: 0 },
      { l: cL, h: cH, w: cW }
    );

    // 5. Optional Dynamic Shackles connected to Cargo padeyes via Revolute/Spherical Joints
    shackles.forEach((sh, i) => {
      const shId = sh.id || `shackle_${i}`;
      const lug = sh.localLug || { x: 0, y: cH * 0.5, z: 0 };
      const worldPos = { x: cPos.x + lug.x, y: cPos.y + lug.y + 0.12, z: cPos.z + lug.z };
      this._registerBody(
        { id: shId, type: 'dynamic', mass: Math.max(4, sh.massKg || 18), position: worldPos, ccdEnabled: true, linearDamping: 1.4, angularDamping: 2.0 },
        { type: 'sphere', radius: 0.09, friction: 0.4, restitution: 0.08 },
        { x: 0, y: 0, z: 0 },
        { l: 0.18, h: 0.22, w: 0.14 }
      );
      this.createJoint({
        id: `joint_${shId}`, type: sh.jointType || 'revolute',
        bodyA: 'cargo', bodyB: shId,
        anchorA: lug, anchorB: { x: 0, y: -0.12, z: 0 },
        axis: { x: 1, y: 0, z: 0 }
      });
    });

    return this;
  }

  createJoint(desc) {
    const id = this.backend.createImpulseJoint(desc);
    if (id) this.jointMeta.set(id, { ...desc, broken: false });
    return id;
  }

  /**
   * Attaches a breakable fragile part (e.g. car mirror, HV bushing) onto cargo via FixedJoint.
   */
  attachBreakablePart({ id, parentBodyId = 'cargo', massKg = 4, localPos, halfExtents = { x: 0.08, y: 0.06, z: 0.1 }, breakForceN = 785 }) {
    const parentTf = this.backend.getTransform(parentBodyId);
    const offsetW = rotateVecByQuat(localPos, parentTf.quaternion);
    const worldPos = {
      x: parentTf.position.x + offsetW.x,
      y: parentTf.position.y + offsetW.y,
      z: parentTf.position.z + offsetW.z
    };
    this._registerBody(
      { id, type: 'dynamic', mass: Math.max(0.5, massKg), position: worldPos, rotation: parentTf.quaternion, ccdEnabled: true, linearDamping: 0.25, angularDamping: 0.35 },
      { type: 'box', hx: halfExtents.x, hy: halfExtents.y, hz: halfExtents.z, friction: 0.5, restitution: 0.28 },
      { x: 0, y: 0, z: 0 },
      { l: halfExtents.x * 2, h: halfExtents.y * 2, w: halfExtents.z * 2 }
    );
    const jointId = `fragile_joint_${id}`;
    this.createJoint({
      id: jointId, type: 'fixed', bodyA: parentBodyId, bodyB: id,
      anchorA: localPos, anchorB: { x: 0, y: 0, z: 0 }, breakForceN
    });
    return { bodyId: id, jointId };
  }

  breakJoint(jointId, ejectionImpulse = null) {
    const meta = this.jointMeta.get(jointId);
    if (!meta || meta.broken) return false;
    this.backend.removeImpulseJoint(jointId);
    meta.broken = true;
    if (ejectionImpulse && meta.bodyB) {
      const tf = this.backend.getTransform(meta.bodyB);
      this.backend.applyImpulseAtPoint(meta.bodyB, ejectionImpulse, tf.position);
    }
    return true;
  }

  setHoistTarget(pos) {
    this.backend.setKinematicTarget('hoist_anchor', { x: pos.x, y: pos.y + 0.45, z: pos.z }, { x: 0, y: 0, z: 0, w: 1 });
  }

  localToWorld(bodyId, localPt) {
    const tf = this.backend.getTransform(bodyId);
    const rot = rotateVecByQuat(localPt, tf.quaternion);
    return { x: tf.position.x + rot.x, y: tf.position.y + rot.y, z: tf.position.z + rot.z };
  }

  _stepSubstep(h, subIdx) {
    this.simTime += h;
    for (const id of this.bodyIds) {
      if (this.bodyMeta.get(id)?.type === 'dynamic') this.backend.resetForces(id);
    }
    for (let i = 0; i < this.substepCallbacks.length; i++) {
      this.substepCallbacks[i](h, subIdx, this);
    }
    this.backend.step(h);
  }

  stepFrame(frameDt = this.fixedDt) {
    return this.loop.advance(frameDt);
  }

  getTransform(bodyId) {
    return this.backend.getTransform(bodyId);
  }

  getSnapshot() {
    const bodies = {};
    for (const id of this.bodyIds) bodies[id] = this.backend.getTransform(id);
    return { simTime: this.simTime, bodies };
  }

  dispose() {
    this.backend.dispose();
    this.bodyIds.clear();
    this.bodyMeta.clear();
    this.jointMeta.clear();
    this.substepCallbacks = [];
    this.ready = false;
  }
}
