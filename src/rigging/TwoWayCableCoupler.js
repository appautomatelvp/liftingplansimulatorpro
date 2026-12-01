// @purpose: Khớp nối lực hai chiều (Two-Way Coupling) giữa CableDynamicsXPBD và RiggingMultibodyBridge trong từng sub-step: tính lực căng thực đơn phương từ độ giãn EA + giảm chấn vận tốc trục dây và truyền ngược addForceAtPoint vào 2 Rigid Body
import * as THREE from 'three';
import { CableDynamicsXPBD } from './CableDynamicsXPBD.js';

const _vA = new THREE.Vector3();
const _vB = new THREE.Vector3();
const _qInv = new THREE.Quaternion();
const _qBody = new THREE.Quaternion();
const _locP = new THREE.Vector3();

function cross(a, b) {
  return { x: a.y * b.z - a.z * b.y, y: a.z * b.x - a.x * b.z, z: a.x * b.y - a.y * b.x };
}

function anchorWorldVelocity(tf, worldAnchor) {
  const r = { x: worldAnchor.x - tf.position.x, y: worldAnchor.y - tf.position.y, z: worldAnchor.z - tf.position.z };
  const wxr = cross(tf.angvel, r);
  return { x: tf.linvel.x + wxr.x, y: tf.linvel.y + wxr.y, z: tf.linvel.z + wxr.z };
}

export class TwoWayCableCoupler {
  constructor(bridge, { dampingRatio = 0.72, maxForceFactor = 6.0 } = {}) {
    this.bridge = bridge;
    this.dampingRatio = dampingRatio;
    this.maxForceFactor = maxForceFactor;
    /** @type {Map<string, any>} */
    this.links = new Map();
    this._boundSubstep = (h) => this.solveSubstep(h);
    bridge.addSubstepListener(this._boundSubstep);
  }

  /**
   * Registers a physical tension-only cable connecting two Rapier3D rigid bodies.
   */
  registerCableLink({
    id,
    bodyA,
    localAnchorA = { x: 0, y: 0, z: 0 },
    bodyB,
    localAnchorB = { x: 0, y: 0, z: 0 },
    restLengthM = 5.0,
    diameterMm = 24,
    material = 'wire',
    mblN = 350000,
    segments = 16,
    createXpbd = true
  }) {
    const cableXpbd = createXpbd
      ? new CableDynamicsXPBD({ lengthM: restLengthM, diameterMm, material, segments })
      : null;
    const areaM2 = cableXpbd ? cableXpbd.areaM2 : Math.PI * ((diameterMm / 2000) ** 2);
    const youngsPa = cableXpbd ? cableXpbd.youngsModulusPa : (material === 'chain' ? 200e9 : (material === 'web' ? 5e9 : 100e9));
    const eaN = youngsPa * areaM2;

    const worldA = this.bridge.localToWorld(bodyA, localAnchorA);
    const worldB = this.bridge.localToWorld(bodyB, localAnchorB);
    if (cableXpbd) {
      cableXpbd.reset(_vA.set(worldA.x, worldA.y, worldA.z), _vB.set(worldB.x, worldB.y, worldB.z));
    }

    const link = {
      id,
      bodyA,
      localAnchorA: { ...localAnchorA },
      bodyB,
      localAnchorB: { ...localAnchorB },
      restLengthM: Math.max(0.1, restLengthM),
      diameterMm,
      material,
      eaN,
      mblN: Math.max(1000, mblN),
      cableXpbd,
      active: true,
      broken: false,
      slack: true,
      tensionN: 0,
      peakTensionN: 0,
      tensionT: 0,
      extensionM: 0,
      worldA,
      worldB,
      dirAB: { x: 0, y: -1, z: 0 },
      worldPts: [new THREE.Vector3(worldA.x, worldA.y, worldA.z), new THREE.Vector3(worldB.x, worldB.y, worldB.z)]
    };
    this.links.set(id, link);
    return link;
  }

  detachCableLink(id) {
    const link = this.links.get(id);
    if (!link) return null;
    link.active = false;
    link.broken = true;
    const snapTensionN = link.tensionN;
    link.tensionN = 0;
    link.tensionT = 0;
    link.slack = true;
    return { link, snapTensionN };
  }

  _effectiveMass(bodyA, bodyB) {
    const metaA = this.bridge.bodyMeta.get(bodyA);
    const metaB = this.bridge.bodyMeta.get(bodyB);
    const mA = metaA?.type === 'dynamic' ? Math.max(1, metaA.massKg || 100) : Infinity;
    const mB = metaB?.type === 'dynamic' ? Math.max(1, metaB.massKg || 100) : Infinity;
    if (!Number.isFinite(mA) && !Number.isFinite(mB)) return 100;
    if (!Number.isFinite(mA)) return mB;
    if (!Number.isFinite(mB)) return mA;
    return (mA * mB) / (mA + mB);
  }

  /**
   * Executes two-way tension-only force coupling inside every Rapier3D substep (h = 1/360 s).
   */
  solveSubstep(h) {
    const invH2 = 1 / Math.max(1e-8, h * h);
    for (const link of this.links.values()) {
      if (!link.active || link.broken) continue;
      const worldA = this.bridge.localToWorld(link.bodyA, link.localAnchorA);
      const worldB = this.bridge.localToWorld(link.bodyB, link.localAnchorB);
      link.worldA = worldA;
      link.worldB = worldB;

      const dx = worldB.x - worldA.x;
      const dy = worldB.y - worldA.y;
      const dz = worldB.z - worldA.z;
      const dist = Math.hypot(dx, dy, dz);
      if (dist < 1e-6) continue;

      const dir = { x: dx / dist, y: dy / dist, z: dz / dist };
      link.dirAB = dir;
      const ext = dist - link.restLengthM;
      // STRICT UNILATERAL TENSION-ONLY: cables/chains NEVER push or prop up a spreader when dist <= L0.
      if (ext <= 1e-6) {
        link.slack = true;
        link.extensionM = 0;
        link.tensionN = 0;
        link.tensionT = 0;
        continue;
      }

      const tfA = this.bridge.getTransform(link.bodyA);
      const tfB = this.bridge.getTransform(link.bodyB);
      const velA = anchorWorldVelocity(tfA, worldA);
      const velB = anchorWorldVelocity(tfB, worldB);
      const vRel = (velB.x - velA.x) * dir.x + (velB.y - velA.y) * dir.y + (velB.z - velA.z) * dir.z;

      // Exact EA/L0 stiffness bounded by unconditional explicit-substep stability ceiling
      const mEff = this._effectiveMass(link.bodyA, link.bodyB);
      const kGeom = link.eaN / link.restLengthM;
      const kStableCap = 0.08 * mEff * invH2;
      const kEff = Math.min(kGeom, kStableCap);
      const cDamp = 2 * this.dampingRatio * Math.sqrt(kEff * mEff);

      const rawTension = kEff * ext + cDamp * vRel;
      const maxCapN = Math.max(link.mblN * this.maxForceFactor, mEff * 9.81 * 25);
      const tensionN = Math.max(0, Math.min(maxCapN, rawTension));

      link.slack = tensionN <= 1e-2;
      link.extensionM = ext;
      link.tensionN = tensionN;
      link.tensionT = +(tensionN / 9810).toFixed(4);
      if (tensionN > link.peakTensionN) link.peakTensionN = tensionN;

      if (tensionN > 0) {
        const fA = { x: dir.x * tensionN, y: dir.y * tensionN, z: dir.z * tensionN };
        const fB = { x: -fA.x, y: -fA.y, z: -fA.z };
        this.bridge.backend.addForceAtPoint(link.bodyA, fA, worldA);
        this.bridge.backend.addForceAtPoint(link.bodyB, fB, worldB);
      }
    }
  }

  /**
   * Builds a solid OBB + floor collider for XPBD slack cable draping so slack chains fall
   * onto cargo/Flat Rack/floor under gravity and never stand upright or clip inside cargo.
   */
  buildGravityDrapeCollider(pad = 0.028) {
    const solidIds = ['cargo', 'oog_payload'].filter((id) => this.bridge.bodyIds.has(id));
    const floorMinY = (this.bridge.floorY || 0) + pad;
    return (p) => {
      if (p.y < floorMinY) p.y = floorMinY;
      for (let i = 0; i < solidIds.length; i++) {
        const id = solidIds[i];
        const meta = this.bridge.bodyMeta.get(id);
        const cols = meta?.colliders || [];
        if (!cols.length) continue;
        const tf = this.bridge.getTransform(id);
        _qBody.set(tf.quaternion.x, tf.quaternion.y, tf.quaternion.z, tf.quaternion.w);
        _qInv.copy(_qBody).invert();
        for (let c = 0; c < cols.length; c++) {
          const box = cols[c];
          if (box.type !== 'box') continue;
          const ox = box.offset?.x || 0, oy = box.offset?.y || 0, oz = box.offset?.z || 0;
          _locP.set(p.x - tf.position.x, p.y - tf.position.y, p.z - tf.position.z).applyQuaternion(_qInv);
          const dx = _locP.x - ox, dy = _locP.y - oy, dz = _locP.z - oz;
          const ex = (box.hx || 0.5) + pad, ey = (box.hy || 0.5) + pad, ez = (box.hz || 0.5) + pad;
          if (Math.abs(dx) < ex && Math.abs(dy) < ey && Math.abs(dz) < ez) {
            const px = ex - Math.abs(dx), py = ey - Math.abs(dy), pz = ez - Math.abs(dz);
            if (py <= px && py <= pz) _locP.y = oy + (dy >= 0 ? ey : -ey);
            else if (px <= pz) _locP.x = ox + (dx >= 0 ? ex : -ex);
            else _locP.z = oz + (dz >= 0 ? ez : -ez);
            _locP.applyQuaternion(_qBody);
            p.set(tf.position.x + _locP.x, Math.max(floorMinY, tf.position.y + _locP.y), tf.position.z + _locP.z);
          }
        }
      }
    };
  }

  /**
   * Advances XPBD visual cable geometry between the live Rapier3D anchor points.
   */
  syncXpbdVisuals(frameDt = 1 / 60, { windVelocity = null, collide = null, iterations = 8 } = {}) {
    const activeCollider = collide || this.buildGravityDrapeCollider();
    for (const link of this.links.values()) {
      if (!link.cableXpbd) continue;
      if (link.broken) {
        link.worldPts = link.cableXpbd.step(frameDt, _vA.set(link.worldA.x, link.worldA.y, link.worldA.z), _vB.set(link.worldB.x, link.worldB.y, link.worldB.z), { windVelocity, collide: activeCollider, iterations });
        continue;
      }
      const worldA = this.bridge.localToWorld(link.bodyA, link.localAnchorA);
      const worldB = this.bridge.localToWorld(link.bodyB, link.localAnchorB);
      link.worldA = worldA;
      link.worldB = worldB;
      link.worldPts = link.cableXpbd.step(
        frameDt,
        _vA.set(worldA.x, worldA.y, worldA.z),
        _vB.set(worldB.x, worldB.y, worldB.z),
        { windVelocity, collide: activeCollider, iterations }
      );
    }
  }

  getActiveLinks() {
    return Array.from(this.links.values()).filter((l) => l.active && !l.broken);
  }

  getAllLinks() {
    return Array.from(this.links.values());
  }
}
