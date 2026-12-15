// @purpose: Gắn các chi tiết dễ gãy (fragile) vào kiện hàng bằng Breakable FixedJoint trong Rapier3D để tự ngắt văng nảy va chạm lẫn nhau khi vượt F_break, kèm móp lưới cục bộ (local vertex denting) cho bề mặt thin_shell
import * as THREE from 'three';
import { GRAVITY_MPS2, normalizeStructuralSpec } from '../core/StructuralContactEngine.js';

const _localHit = new THREE.Vector3();
const _localDir = new THREE.Vector3();
const _vPos = new THREE.Vector3();
const _invMat = new THREE.Matrix4();

/**
 * Permanently dents vertices of a thin_shell Three.js Mesh around `worldImpactPoint`
 * (storing pristine vertex buffer in userData.origVertexPositions for 100% clean Reset).
 */
export function applyLocalVertexDenting(mesh, worldImpactPoint, worldForceDir, { dentDepthM = 0.09, radiusM = 0.45 } = {}) {
  if (!mesh || !mesh.isMesh || !mesh.geometry?.attributes?.position) return false;
  const posAttr = mesh.geometry.attributes.position;
  if (!mesh.userData.origVertexPositions) {
    mesh.userData.origVertexPositions = new Float32Array(posAttr.array);
  }
  mesh.updateMatrixWorld(true);
  _invMat.copy(mesh.matrixWorld).invert();
  _localHit.copy(worldImpactPoint).applyMatrix4(_invMat);
  _localDir.copy(worldForceDir).transformDirection(_invMat).normalize();

  const rad = Math.max(0.08, radiusM);
  const depth = Math.max(0.01, Math.min(0.35, dentDepthM));
  let moved = 0;

  for (let i = 0; i < posAttr.count; i++) {
    _vPos.fromBufferAttribute(posAttr, i);
    const d = _vPos.distanceTo(_localHit);
    if (d >= rad) continue;
    const falloff = Math.cos((d / rad) * (Math.PI * 0.5));
    const push = depth * falloff * falloff;
    _vPos.addScaledVector(_localDir, push);
    posAttr.setXYZ(i, _vPos.x, _vPos.y, _vPos.z);
    moved++;
  }
  if (moved > 0) {
    posAttr.needsUpdate = true;
    mesh.geometry.computeVertexNormals();
  }
  return moved > 0;
}

export function restoreDentedMesh(mesh) {
  if (!mesh || !mesh.isMesh || !mesh.geometry?.attributes?.position || !mesh.userData?.origVertexPositions) return false;
  const posAttr = mesh.geometry.attributes.position;
  posAttr.array.set(mesh.userData.origVertexPositions);
  posAttr.needsUpdate = true;
  mesh.geometry.computeVertexNormals();
  return true;
}

export class BreakableJointFracture {
  constructor({ bridge }) {
    this.bridge = bridge;
    /** @type {Map<string, any>} */
    this.parts = new Map();
    this.fracturedEvents = [];
  }

  /**
   * Registers fragile sub-parts as independent Rapier3D dynamic bodies welded to `parentBodyId`
   * via breakable FixedJoints.
   */
  attachFragileParts({ parentBodyId = 'cargo', parts = [] }) {
    for (const raw of parts) {
      const spec = normalizeStructuralSpec(raw.spec || raw);
      if (spec.mode !== 'detach') continue;
      const bodyId = `fragile_${spec.partId}`;
      const breakForceN = spec.breakForceT * GRAVITY_MPS2 * 1000;
      const attached = this.bridge.attachBreakablePart({
        id: bodyId,
        parentBodyId,
        massKg: spec.massKg,
        localPos: raw.localPos || { x: 0, y: 0.5, z: 0.9 },
        halfExtents: raw.halfExtents || { x: 0.08, y: 0.06, z: 0.1 },
        breakForceN
      });
      this.parts.set(spec.partId, {
        partId: spec.partId,
        spec,
        bodyId: attached.bodyId,
        jointId: attached.jointId,
        breakForceN,
        broken: false,
        meshRef: raw.meshRef || null
      });
    }
    return this.parts.size;
  }

  /**
   * Evaluates both cable radial crush forces and floor-impact shock deceleration against
   * every active breakable FixedJoint.
   */
  evaluateFrame({ cableContacts = [], contactImpacts = [], cargoFloorImpactMps = 0, onFracture = null } = {}) {
    const newlyBroken = [];
    const cargoMeta = this.bridge.bodyMeta.get('cargo');
    const cargoMassKg = Math.max(50, cargoMeta?.massKg || 10000);
    // Floor impact inertial load transferred to protruding fragile appendages (g-load factor)
    const impactG = cargoFloorImpactMps > 0.6 ? cargoFloorImpactMps / 0.055 : 0;

    for (const entry of this.parts.values()) {
      if (entry.broken) continue;
      let loadN = 0;
      let reason = '';
      let impulseDir = { x: 0.35, y: 0.45, z: 0.8 };

      // 1. Direct cable/beam crush force from PartContactDetector / StructuralContactEngine
      const hit = cableContacts.find((c) => c.spec?.partId === entry.partId);
      if (hit && hit.eval?.contactForceKN > 0) {
        const contactN = hit.eval.contactForceKN * 1000;
        if (contactN > loadN) {
          loadN = contactN;
          reason = hit.sourceType || 'cable';
          if (hit.forceDir) impulseDir = { x: hit.forceDir.x, y: hit.forceDir.y, z: hit.forceDir.z };
        }
      }

      // 1b. Direct multibody contact impulse from collectBodyContactPairs (beams, trailers, obstacles)
      for (let ci = 0; ci < contactImpacts.length; ci++) {
        const cImp = contactImpacts[ci];
        if ((cImp?.normalForceN || 0) > loadN) {
          loadN = cImp.normalForceN;
          reason = `contact_${cImp.otherBodyId || 'solid'}`;
          if (cImp.contactNormal) impulseDir = { x: cImp.contactNormal.x, y: Math.max(0.25, cImp.contactNormal.y), z: cImp.contactNormal.z };
        }
      }

      // 2. Hard floor impact shock (high deceleration G-load + direct floor contact)
      const partHitFloor = this.bridge.backend.hasContactBetween(entry.bodyId, 'floor');
      if (impactG > 0 || partHitFloor) {
        const shockN = partHitFloor
          ? (cargoMassKg * 0.12) * Math.max(GRAVITY_MPS2, impactG)
          : entry.spec.massKg * impactG * 14.0;
        if (shockN > loadN) {
          loadN = shockN;
          reason = 'ground_impact';
          const tf = this.bridge.getTransform(entry.bodyId);
          impulseDir = { x: tf.position.x >= 0 ? 0.6 : -0.6, y: 0.55, z: tf.position.z >= 0 ? 0.7 : -0.7 };
        }
      }

      if (loadN >= entry.breakForceN) {
        const mag = Math.min(entry.spec.massKg * 4.5, Math.max(entry.spec.massKg * 1.4, (loadN / Math.max(100, entry.breakForceN)) * entry.spec.massKg));
        const len = Math.hypot(impulseDir.x, impulseDir.y, impulseDir.z) || 1;
        const ejectionImpulse = { x: (impulseDir.x / len) * mag, y: (impulseDir.y / len) * mag, z: (impulseDir.z / len) * mag };

        this.bridge.breakJoint(entry.jointId, ejectionImpulse);
        entry.broken = true;
        const evt = {
          partId: entry.partId,
          bodyId: entry.bodyId,
          labelVi: entry.spec.labelVi,
          labelEn: entry.spec.labelEn,
          loadN: +loadN.toFixed(1),
          breakForceN: +entry.breakForceN.toFixed(1),
          reason
        };
        this.fracturedEvents.push(evt);
        newlyBroken.push(evt);
        onFracture?.(evt);
      }
    }
    return newlyBroken;
  }

  getDetachedTransforms() {
    const out = [];
    for (const entry of this.parts.values()) {
      if (!entry.broken) continue;
      out.push({ partId: entry.partId, bodyId: entry.bodyId, meshRef: entry.meshRef, transform: this.bridge.getTransform(entry.bodyId) });
    }
    return out;
  }

  getSummary() {
    return {
      totalTracked: this.parts.size,
      fracturedCount: this.fracturedEvents.length,
      events: [...this.fracturedEvents]
    };
  }
}
