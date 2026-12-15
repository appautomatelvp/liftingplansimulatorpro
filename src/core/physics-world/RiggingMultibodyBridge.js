// @purpose: Cầu nối đa vật thể Rapier3D WASM (CCD + FixedStepLoop substeps=6 + Compound Colliders + Hard RopeJoint) xây dựng chuỗi Dynamic Rigid Body (Hook, Shackles, Spreader, Flat Rack U-frame, OOG Payload, Cargo, Sàn/Đà kê) — thuần SI, không DOM/Three.js
import { RapierBackend } from './RapierBackend.js';
import { FixedStepLoop } from './FixedStepLoop.js';
import { G_ACCEL } from './Units.js';
import { rotateVecByQuatSI, buildCargoColliders, buildSpreaderColliders, buildOogPayloadBodySpec } from './RiggingCompoundColliders.js';

export class RiggingMultibodyBridge {
  constructor({ fixedDt = 1 / 60, substeps = 8, gravityY = -G_ACCEL } = {}) {
    this.backend = new RapierBackend({ gravityY, allowSleep: false });
    this.fixedDt = fixedDt; this.substeps = Math.max(1, substeps); this.simTime = 0;
    this.bodyIds = new Set(); this.beamBodyIds = []; this.bodyMeta = new Map(); this.jointMeta = new Map();
    this.substepCallbacks = []; this.floorY = 0; this.ready = false;
    this._hoistCurrentPos = null; this._hoistGoalPos = null; this._hoistMaxSpeedMps = 2.4; this._minHoistY = -Infinity;
    this._hoistVel = { x: 0, y: 0, z: 0 }; this._hoistMaxAccelMps2 = 0; this._activeAntiSway = true;
    this._swayDampingScale = 1.0; this._upwardClamp = new Map();
    this.loop = new FixedStepLoop({ fixedDt: this.fixedDt, substeps: this.substeps, onSubstep: (h, idx) => this._stepSubstep(h, idx) });
  }

  async init() { await this.backend.init(); this.ready = true; return this; }
  addSubstepListener(fn) { if (typeof fn === 'function') this.substepCallbacks.push(fn); }
  clearSubstepListeners() { this.substepCallbacks = []; }

  _registerBody(desc, colliderOrList, comLocal = null, dims = null) {
    this.backend.createBody(desc);
    const list = Array.isArray(colliderOrList) ? colliderOrList : (colliderOrList ? [colliderOrList] : []);
    for (let i = 0; i < list.length; i++) this.backend.addCollider(desc.id, list[i]);
    if (desc.type === 'dynamic' && desc.mass) {
      this.backend.setBodyMassAndCoG(desc.id, desc.mass, comLocal || { x: 0, y: 0, z: 0 }, dims || { l: 1, h: 1, w: 1 });
    }
    this.bodyIds.add(desc.id);
    this.bodyMeta.set(desc.id, { massKg: desc.mass || 0, type: desc.type || 'dynamic', dims: dims || null, comLocal: comLocal || { x: 0, y: 0, z: 0 }, colliders: list });
    return desc.id;
  }

  /** Builds full heavy-rigging multibody chain with solid Compound Colliders in SI units (m, kg, s, N). */
  buildRiggingChain({
    hookPos = { x: 0, y: 8, z: 0 },
    cargo = { massKg: 20000, L: 6.0, W: 2.4, H: 2.4, pos: { x: 0, y: 1.2, z: 0 }, cogLocal: { x: 0, y: 0, z: 0 } },
    oogPayload = null, beam = null, beams = null, shackles = [], floorY = 0, dunnage = [], skipHookCollider = false
  } = {}) {
    if (!this.ready) throw new Error('RiggingMultibodyBridge.init() must be awaited first.');
    this.floorY = floorY; this.beamBodyIds = [];

    this._registerBody({ id: 'floor', type: 'fixed', position: { x: 0, y: floorY - 0.5, z: 0 } }, { type: 'box', hx: 40, hy: 0.5, hz: 40, friction: 0.65, restitution: 0.04 });
    dunnage.forEach((d, i) => this._registerBody({ id: `dunnage_${i}`, type: 'fixed', position: d.pos, rotation: d.rotation || { x: 0, y: 0, z: 0, w: 1 } }, { type: 'box', hx: (d.L || 2.4) * 0.5, hy: (d.H || 0.2) * 0.5, hz: (d.W || 0.25) * 0.5, friction: 0.55, restitution: 0.08 }));
    this._hoistCurrentPos = { x: hookPos.x, y: hookPos.y, z: hookPos.z }; this._hoistGoalPos = { x: hookPos.x, y: hookPos.y, z: hookPos.z };
    this._registerBody({ id: 'hoist_anchor', type: 'kinematicPosition', position: { x: hookPos.x, y: hookPos.y + 0.45, z: hookPos.z } }, null);
    this._registerBody({ id: 'hook_block', type: 'kinematicPosition', position: { ...hookPos } }, skipHookCollider ? null : { type: 'box', hx: 0.22, hy: 0.28, hz: 0.18, friction: 0.4, restitution: 0.04 }, { x: 0, y: 0, z: 0 }, { l: 0.44, h: 0.56, w: 0.36 });

    // 3. Optional 1 or N Dynamic Spreader / H-Beam / Basket Bars with solid Compound Colliders (linearDamping <= 0.05!)
    const beamList = Array.isArray(beams) && beams.length ? beams : (beam && beam.type !== 'none' ? [beam] : []);
    beamList.forEach((bm, idx) => {
      const id = bm.id || (beamList.length === 1 ? 'spreader_beam' : `spreader_beam_${idx}`);
      const axis = bm.axis === 'z' ? 'z' : 'x';
      const bL = Math.max(1.0, bm.L || cargo.L || 6.0), bW = Math.max(0.36, bm.W || 0.45), bH = Math.max(0.36, bm.H || 0.45);
      const bPos = bm.pos || { x: hookPos.x, y: Math.max((cargo.pos?.y || 1.2) + (cargo.H || 2.4) * 0.5 + 1.4, hookPos.y - 2.6), z: hookPos.z };
      const dims = axis === 'z' ? { l: bW, h: bH, w: bL } : { l: bL, h: bH, w: bW };
      this._registerBody(
        { id, type: 'dynamic', mass: Math.max(80, bm.massKg || 1400), position: bPos, rotation: bm.rotation, ccdEnabled: true, linearDamping: 0.04, angularDamping: 2.2 },
        buildSpreaderColliders({ type: bm.type, L: bL, W: bW, H: bH, axis }), { x: 0, y: 0, z: 0 }, dims
      );
      this.beamBodyIds.push(id);
    });

    // 4. Dynamic Cargo (U-shaped 3-collider Flat Rack OR solid box) with TRUE eccentric CoG & zero vertical drag
    const cL = Math.max(0.5, cargo.L || 6.0), cW = Math.max(0.4, cargo.W || 2.4), cH = Math.max(0.4, cargo.H || 2.4);
    const cPos = cargo.pos || { x: 0, y: floorY + cH * 0.5 + 0.01, z: 0 };
    this._registerBody(
      { id: 'cargo', type: 'dynamic', mass: Math.max(50, cargo.massKg || 20000), position: cPos, rotation: cargo.rotation, ccdEnabled: true, linearDamping: 0.04, angularDamping: 1.2 },
      buildCargoColliders({ ...cargo, L: cL, W: cW, H: cH }), cargo.cogLocal || { x: 0, y: 0, z: 0 }, { l: cL, h: cH, w: cW }
    );

    if (oogPayload) {
      const spec = buildOogPayloadBodySpec({ cargo: { ...cargo, L: cL, W: cW, H: cH, pos: cPos }, oog: oogPayload });
      this._registerBody({ id: spec.id, type: 'dynamic', mass: spec.massKg, position: spec.worldPos, rotation: spec.rotation, ccdEnabled: true, linearDamping: 0.2, angularDamping: 0.32 }, spec.collider, { x: 0, y: 0, z: 0 }, spec.dims);
      if (spec.lashSecured) this.createJoint({ id: 'joint_oog_lashing', type: 'fixed', bodyA: 'cargo', bodyB: spec.id, anchorA: spec.localCenter, anchorB: { x: 0, y: 0, z: 0 }, breakForceN: spec.lashingBreakForceN });
    }
    shackles.forEach((sh, i) => {
      const shId = sh.id || `shackle_${i}`, lug = sh.localLug || { x: 0, y: cH * 0.5, z: 0 };
      this._registerBody({ id: shId, type: 'dynamic', mass: Math.max(4, sh.massKg || 18), position: { x: cPos.x + lug.x, y: cPos.y + lug.y + 0.12, z: cPos.z + lug.z }, ccdEnabled: true, linearDamping: 1.4, angularDamping: 2.0 }, { type: 'sphere', radius: 0.09, friction: 0.4, restitution: 0.08 }, { x: 0, y: 0, z: 0 }, { l: 0.18, h: 0.22, w: 0.14 });
      this.createJoint({ id: `joint_${shId}`, type: sh.jointType || 'revolute', bodyA: 'cargo', bodyB: shId, anchorA: lug, anchorB: { x: 0, y: -0.12, z: 0 }, axis: { x: 1, y: 0, z: 0 } });
    });
    this.backend.step(0); return this;
  }

  createJoint(desc) { const id = this.backend.createImpulseJoint(desc); if (id) this.jointMeta.set(id, { ...desc, broken: false }); return id; }
  createRopeJoint({ id, bodyA, bodyB, anchorA = { x: 0, y: 0, z: 0 }, anchorB = { x: 0, y: 0, z: 0 }, maxLength = 1.0 }) { return this.createJoint({ id, type: 'rope', bodyA, bodyB, anchorA, anchorB, maxLength }); }
  removeJoint(jointId) { const ok = this.backend.removeImpulseJoint(jointId); const m = this.jointMeta.get(jointId); if (m) m.broken = true; return ok; }
  setBodyDamping(bodyId, linearDamping, angularDamping) { this.backend.setBodyDamping(bodyId, linearDamping, angularDamping); }
  setSwayDampingScale(scale = 1.0) { this._swayDampingScale = Math.max(0, Math.min(2, Number(scale) || 0)); }
  setActiveAntiSway(enabled = true) { this._activeAntiSway = Boolean(enabled); this.setSwayDampingScale(this._activeAntiSway ? 1.0 : 0.08); }
  setHoistAccelLimit(maxAccelMps2 = 0) { this._hoistMaxAccelMps2 = Math.max(0, Number(maxAccelMps2) || 0); }
  refreshMassProperties() { if (this.ready) this.backend.step(0); }
  registerDynamicEntity(desc, colliders, comLocal = null, dims = null) { const id = this._registerBody({ type: 'dynamic', ccdEnabled: true, ...desc }, colliders, comLocal, dims); this.refreshMassProperties(); return id; }
  collectBodyContactPairs(bodyId) {
    const out = [];
    if (!this.ready || !this.bodyIds.has(bodyId)) return out;
    const bTf = this.backend.getTransform(bodyId);
    for (const otherId of this.bodyIds) {
      if (otherId === bodyId) continue;
      const manifolds = this.backend.getContactManifolds?.(bodyId, otherId) || [];
      if (!manifolds.length) continue;
      const oTf = this.backend.getTransform(otherId);
      const rvx = (bTf?.linvel?.x || 0) - (oTf?.linvel?.x || 0), rvy = (bTf?.linvel?.y || 0) - (oTf?.linvel?.y || 0), rvz = (bTf?.linvel?.z || 0) - (oTf?.linvel?.z || 0);
      for (let i = 0; i < manifolds.length; i++) {
        const m = manifolds[i], n = m.normal || { x: 0, y: 1, z: 0 };
        const closing = Math.max(0, -(rvx * n.x + rvy * n.y + rvz * n.z));
        out.push({ bodyA: bodyId, bodyB: otherId, otherBodyId: otherId, normalForceN: m.normalForceN, impulseNs: m.impulseNs, depthM: m.depthM, normal: n, worldPoint: m.worldPoint, closingSpeedMps: closing });
      }
    }
    return out;
  }
  armUpwardClamp(bodyId = 'cargo', substeps = 24, maxUpMps = 0) { this._upwardClamp.set(bodyId, { rem: Math.max(1, substeps), maxUpMps }); }

  clampUpwardVelocity(bodyId = 'cargo', maxUpMps = 0) {
    const meta = this.bodyMeta.get(bodyId);
    if (!meta || meta.type !== 'dynamic' || !meta.massKg) return false;
    const tf = this.backend.getTransform(bodyId);
    if (tf.linvel.y <= maxUpMps) return false;
    const c = rotateVecByQuatSI(meta.comLocal || { x: 0, y: 0, z: 0 }, tf.quaternion);
    this.backend.applyImpulseAtPoint(bodyId, { x: 0, y: -meta.massKg * (tf.linvel.y - maxUpMps), z: 0 }, { x: tf.position.x + c.x, y: tf.position.y + c.y, z: tf.position.z + c.z });
    return true;
  }

  clampLinearVelocity(bodyId, maxSpeedMps = 15) {
    const meta = this.bodyMeta.get(bodyId);
    if (!meta || meta.type !== 'dynamic' || !meta.massKg) return false;
    const tf = this.backend.getTransform(bodyId), v = tf.linvel, spd = Math.hypot(v.x, v.y, v.z);
    if (spd <= maxSpeedMps || spd < 1e-6) return false;
    const s = ((maxSpeedMps - spd) / spd) * meta.massKg, c = rotateVecByQuatSI(meta.comLocal || { x: 0, y: 0, z: 0 }, tf.quaternion);
    this.backend.applyImpulseAtPoint(bodyId, { x: v.x * s, y: v.y * s, z: v.z * s }, { x: tf.position.x + c.x, y: tf.position.y + c.y, z: tf.position.z + c.z });
    return true;
  }

  attachBreakablePart({ id, parentBodyId = 'cargo', massKg = 4, localPos, halfExtents = { x: 0.08, y: 0.06, z: 0.1 }, breakForceN = 785 }) {
    const pTf = this.backend.getTransform(parentBodyId), off = rotateVecByQuatSI(localPos, pTf.quaternion);
    this._registerBody(
      { id, type: 'dynamic', mass: Math.max(0.5, massKg), position: { x: pTf.position.x + off.x, y: pTf.position.y + off.y, z: pTf.position.z + off.z }, rotation: pTf.quaternion, ccdEnabled: true, linearDamping: 0.25, angularDamping: 0.35 },
      { type: 'box', hx: halfExtents.x, hy: halfExtents.y, hz: halfExtents.z, friction: 0.5, restitution: 0.28 },
      { x: 0, y: 0, z: 0 }, { l: halfExtents.x * 2, h: halfExtents.y * 2, w: halfExtents.z * 2 }
    );
    const jointId = `fragile_joint_${id}`;
    this.createJoint({ id: jointId, type: 'fixed', bodyA: parentBodyId, bodyB: id, anchorA: localPos, anchorB: { x: 0, y: 0, z: 0 }, breakForceN });
    return { bodyId: id, jointId };
  }

  breakJoint(jointId, ejectionImpulse = null) {
    const meta = this.jointMeta.get(jointId);
    if (!meta || meta.broken) return false;
    this.backend.removeImpulseJoint(jointId); meta.broken = true;
    if (ejectionImpulse && meta.bodyB) this.backend.applyImpulseAtPoint(meta.bodyB, ejectionImpulse, this.backend.getTransform(meta.bodyB).position);
    return true;
  }

  setMinHoistY(minY = -Infinity) { this._minHoistY = Number.isFinite(minY) ? minY : -Infinity; }

  setHoistTarget(pos, { maxStepM = 0.08, instant = false } = {}) {
    const safeY = Math.max(this._minHoistY, pos.y);
    this._hoistGoalPos = { x: pos.x, y: safeY, z: pos.z };
    this._hoistMaxSpeedMps = Math.max(0.2, (maxStepM || 0.08) / Math.max(1e-4, this.fixedDt));
    if (!this._hoistCurrentPos || instant) { this._hoistCurrentPos = { x: pos.x, y: safeY, z: pos.z }; this._syncKinematicHook(this._hoistCurrentPos); }
  }

  _syncKinematicHook(p) {
    const idQ = { x: 0, y: 0, z: 0, w: 1 };
    this.backend.setKinematicTarget('hoist_anchor', { x: p.x, y: p.y + 0.45, z: p.z }, idQ);
    this.backend.setKinematicTarget('hook_block', { x: p.x, y: p.y, z: p.z }, idQ);
  }

  _advanceHoistSubstep(h, subIdx) {
    if (!this._hoistCurrentPos || !this._hoistGoalPos) return;
    const remSteps = Math.max(1, this.substeps - subIdx);
    const dx = this._hoistGoalPos.x - this._hoistCurrentPos.x, dy = this._hoistGoalPos.y - this._hoistCurrentPos.y, dz = this._hoistGoalPos.z - this._hoistCurrentPos.z;
    const dist = Math.hypot(dx, dy, dz);
    if (dist > 1e-7) {
      const targetSpd = Math.min(dist / (remSteps * Math.max(1e-5, h)), this._hoistMaxSpeedMps);
      const ux = dx / dist, uy = dy / dist, uz = dz / dist;
      let vx = ux * targetSpd, vy = uy * targetSpd, vz = uz * targetSpd;
      if (this._hoistMaxAccelMps2 > 0.05) {
        const dvMax = this._hoistMaxAccelMps2 * h;
        const dvx = vx - this._hoistVel.x, dvy = vy - this._hoistVel.y, dvz = vz - this._hoistVel.z;
        const dv = Math.hypot(dvx, dvy, dvz);
        if (dv > dvMax) { const k = dvMax / dv; vx = this._hoistVel.x + dvx * k; vy = this._hoistVel.y + dvy * k; vz = this._hoistVel.z + dvz * k; }
      }
      this._hoistVel = { x: vx, y: vy, z: vz };
      this._hoistCurrentPos = { x: this._hoistCurrentPos.x + vx * h, y: this._hoistCurrentPos.y + vy * h, z: this._hoistCurrentPos.z + vz * h };
    } else { this._hoistVel = { x: 0, y: 0, z: 0 }; }
    this._syncKinematicHook(this._hoistCurrentPos);
  }

  _applyHorizontalSwayDamping() {
    const entries = [...this.beamBodyIds.map((id) => [id, 1.4]), ['cargo', 0.65]];
    if (this._swayDampingScale > 0.001) {
      for (const [id, rate] of entries) {
        const meta = this.bodyMeta.get(id);
        if (!meta || meta.type !== 'dynamic' || !meta.massKg) continue;
        const tf = this.backend.getTransform(id);
        const eff = rate * this._swayDampingScale;
        const fx = -meta.massKg * eff * tf.linvel.x, fz = -meta.massKg * eff * tf.linvel.z;
        if (Math.abs(fx) > 1e-3 || Math.abs(fz) > 1e-3) this.backend.addForceAtPoint(id, { x: fx, y: 0, z: fz }, tf.position);
      }
    }
    // Anti-helicopter angular limiter on beams (pure zero-net-force counter-torque couple, keeps |angvel.y| <= 2.5 rad/s)
    for (const id of this.beamBodyIds) {
      const meta = this.bodyMeta.get(id);
      if (!meta || !meta.massKg) continue;
      const tf = this.backend.getTransform(id), av = tf.angvel, p = tf.position;
      if (Math.abs(av.y) > 0.9) {
        const fz = meta.massKg * 1.4 * av.y;
        this.backend.addForceAtPoint(id, { x: 0, y: 0, z: fz }, { x: p.x + 1, y: p.y, z: p.z });
        this.backend.addForceAtPoint(id, { x: 0, y: 0, z: -fz }, { x: p.x - 1, y: p.y, z: p.z });
      }
      if (Math.abs(av.x) > 2.4) {
        const fy = meta.massKg * 0.9 * av.x;
        this.backend.addForceAtPoint(id, { x: 0, y: fy, z: 0 }, { x: p.x, y: p.y, z: p.z + 1 });
        this.backend.addForceAtPoint(id, { x: 0, y: -fy, z: 0 }, { x: p.x, y: p.y, z: p.z - 1 });
      }
    }
  }

  localToWorld(bodyId, localPt) {
    const tf = this.backend.getTransform(bodyId), rot = rotateVecByQuatSI(localPt, tf.quaternion);
    return { x: tf.position.x + rot.x, y: tf.position.y + rot.y, z: tf.position.z + rot.z };
  }

  _stepSubstep(h, subIdx) {
    this.simTime += h;
    this._advanceHoistSubstep(h, subIdx);
    for (const id of this.bodyIds) if (this.bodyMeta.get(id)?.type === 'dynamic') this.backend.resetForces(id);
    this._applyHorizontalSwayDamping();
    for (let i = 0; i < this.substepCallbacks.length; i++) this.substepCallbacks[i](h, subIdx, this);
    this.backend.step(h);
    for (const id of this.beamBodyIds) this.clampLinearVelocity(id, 15);
    this.clampLinearVelocity('cargo', 15);
    for (const [id, cfg] of this._upwardClamp.entries()) {
      this.clampUpwardVelocity(id, cfg.maxUpMps);
      if (--cfg.rem <= 0) this._upwardClamp.delete(id);
    }
  }

  stepFrame(frameDt = this.fixedDt) { return this.loop.advance(frameDt); }
  createSecondaryHookBody(pos = { x: 2, y: 12, z: 0 }, massKg = 600) { if (!this.ready || this.bodyIds.has('hook_block_2')) return null; this.backend.createBody({ id: 'hook_block_2', type: 'kinematic', position: pos, mass: massKg }); this.bodyIds.add('hook_block_2'); this.bodyMeta.set('hook_block_2', { type: 'kinematic', massKg }); return 'hook_block_2'; }
  getTransform(bodyId) { return this.backend.getTransform(bodyId); }
  getSnapshot() { const bodies = {}; for (const id of this.bodyIds) bodies[id] = this.backend.getTransform(id); return { simTime: this.simTime, bodies }; }
  dispose() { this.backend.dispose(); this.bodyIds.clear(); this.beamBodyIds = []; this.bodyMeta.clear(); this.jointMeta.clear(); this._upwardClamp.clear(); this.substepCallbacks = []; this.ready = false; }
}
