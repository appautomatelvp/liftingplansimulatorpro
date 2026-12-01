// @purpose: Quản lý vật lý phá hủy chi tiết 3D thực tế: gãy rời rơi nảy trọng trường 6-DOF, móp biến dạng vỏ mỏng, điểm nóng ứng suất 3D, giải phóng vỏ va chạm & phục hồi khi Reset
import * as THREE from 'three';
import {
  buildStructuralFixRecommendation,
  stepFracturedDebrisBody
} from '../core/StructuralContactEngine.js';

const _wPos = new THREE.Vector3();
const _wQuat = new THREE.Quaternion();
const _wScale = new THREE.Vector3();
const _box = new THREE.Box3();
const _size = new THREE.Vector3();

function clonePartVisual(obj) {
  const savedUd = obj.userData;
  obj.userData = {};
  const clone = obj.clone(true);
  obj.userData = savedUd;
  clone.traverse((child) => {
    if (child.isMesh && child.material) {
      child.material = Array.isArray(child.material)
        ? child.material.map((m) => m.clone())
        : child.material.clone();
      child.castShadow = true;
      child.receiveShadow = true;
    }
  });
  return clone;
}

export function createFractureDebrisManager({ scene }) {
  const debrisGroup = new THREE.Group();
  debrisGroup.name = 'FracturedDebrisWorldGroup';
  const hotspotGroup = new THREE.Group();
  hotspotGroup.name = 'StructuralHotspotGroup';
  if (scene) {
    scene.add(debrisGroup);
    scene.add(hotspotGroup);
  }

  // Pre-allocate 8 lightweight contact hotspot markers (zero allocations in frame loop)
  const hotspotPool = Array.from({ length: 8 }, () => {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.08, 0.15, 20),
      new THREE.MeshBasicMaterial({ color: 0xef4444, side: THREE.DoubleSide, transparent: true, opacity: 0.9, depthTest: false })
    );
    const core = new THREE.Mesh(
      new THREE.SphereGeometry(0.055, 12, 10),
      new THREE.MeshBasicMaterial({ color: 0xfacc15, depthTest: false })
    );
    const g = new THREE.Group();
    g.visible = false;
    g.renderOrder = 995;
    g.add(ring, core);
    hotspotGroup.add(g);
    return g;
  });

  let activeDebris = [];
  let damageLog = [];
  let pulsePhase = 0;

  const detachPartUnderGravity = (contact) => {
    const { part, spec, forceDir } = contact;
    part.updateMatrixWorld(true);
    part.getWorldPosition(_wPos);
    part.getWorldQuaternion(_wQuat);
    part.getWorldScale(_wScale);
    _box.setFromObject(part);
    _box.getSize(_size);

    // Hide & remove original part from active collision shell immediately!
    part.userData.structuralBroken = true;
    part.visible = false;

    const mesh = clonePartVisual(part);
    mesh.visible = true;
    mesh.position.copy(_wPos);
    mesh.quaternion.copy(_wQuat);
    mesh.scale.copy(_wScale);
    debrisGroup.add(mesh);

    const dir = forceDir ? forceDir.clone().normalize() : new THREE.Vector3(0.4, -0.5, 0.6).normalize();
    const speed = Math.min(3.2, 0.85 + (contact.eval.contactForceT / Math.max(0.05, spec.breakForceT)) * 0.28);
    const body = {
      id: spec.partId,
      mesh,
      pos: { x: _wPos.x, y: _wPos.y, z: _wPos.z },
      vel: { x: dir.x * speed, y: Math.max(0.35, dir.y * speed + 0.55), z: dir.z * speed },
      rot: { x: mesh.rotation.x, y: mesh.rotation.y, z: mesh.rotation.z },
      omega: { x: (Math.random() - 0.5) * 9 + 3, y: (Math.random() - 0.5) * 6, z: (Math.random() - 0.5) * 9 - 2 },
      halfExtentY: Math.max(0.04, Math.min(0.45, _size.y * 0.5)),
      resting: false
    };
    activeDebris.push(body);
    return body;
  };

  const crushPartInPlace = (contact) => {
    const { part, forceDir } = contact;
    part.userData.structuralBroken = true;
    part.userData.structuralCrushed = 1;
    const orig = part.userData.origTransform;
    if (orig) {
      const ax = Math.abs(forceDir?.x || 0);
      const ay = Math.abs(forceDir?.y || 1);
      const az = Math.abs(forceDir?.z || 0);
      part.scale.set(
        orig.scale.x * (ax > 0.55 ? 0.76 : 1.04),
        orig.scale.y * (ay > 0.55 ? 0.72 : 1.03),
        orig.scale.z * (az > 0.55 ? 0.76 : 1.04)
      );
      part.rotation.z += 0.14 * (forceDir?.z >= 0 ? -1 : 1);
    }
    part.traverse((child) => {
      if (child.isMesh && child.material && !child.userData.origMat) {
        child.userData.origMat = child.material;
        const m = Array.isArray(child.material) ? child.material[0].clone() : child.material.clone();
        if (m.color) m.color.lerp(new THREE.Color('#7f1d1d'), 0.45);
        child.material = m;
      }
    });
  };

  const processContacts = ({ contacts = [], camera = null, onPartBroken = null } = {}) => {
    pulsePhase += 0.14;
    for (let i = 0; i < hotspotPool.length; i++) hotspotPool[i].visible = false;

    const liveWarnings = [];
    for (let i = 0; i < contacts.length; i++) {
      const c = contacts[i];
      if (i < hotspotPool.length && (c.eval.state === 'warning' || c.eval.state === 'fractured')) {
        const hs = hotspotPool[i];
        hs.visible = true;
        hs.position.copy(c.worldPoint);
        const s = 0.85 + Math.sin(pulsePhase) * 0.2;
        hs.scale.setScalar(s);
        if (camera) hs.quaternion.copy(camera.quaternion);
      }

      if (c.eval.state === 'warning') {
        // Elastic pre-failure bend cue
        const orig = c.part.userData.origTransform;
        if (orig) {
          c.part.quaternion.copy(orig.quat);
          c.part.rotateZ((c.forceDir?.z >= 0 ? -1 : 1) * c.eval.bendRatio * 0.16);
        }
        liveWarnings.push(c);
      } else if (c.eval.state === 'fractured' && !c.part.userData.structuralBroken) {
        if (c.spec.mode === 'detach') detachPartUnderGravity(c);
        else crushPartInPlace(c);

        const event = {
          id: `${c.spec.partId}_${Date.now()}`,
          partId: c.spec.partId,
          labelVi: c.spec.labelVi,
          labelEn: c.spec.labelEn,
          grade: c.spec.grade,
          mode: c.spec.mode,
          contactForceT: c.eval.contactForceT,
          contactForceKN: c.eval.contactForceKN,
          breakForceT: c.spec.breakForceT,
          utilizationPct: c.eval.utilizationPct,
          sourceType: c.sourceType,
          sourceLabel: c.sourceLabel,
          fixVi: buildStructuralFixRecommendation({ part: c.spec, sourceType: c.sourceType, lang: 'vi' }),
          fixEn: buildStructuralFixRecommendation({ part: c.spec, sourceType: c.sourceType, lang: 'en' }),
          worldPoint: { x: +c.worldPoint.x.toFixed(2), y: +c.worldPoint.y.toFixed(2), z: +c.worldPoint.z.toFixed(2) },
          atMs: Date.now()
        };
        damageLog.push(event);
        onPartBroken?.(event);
      }
    }
    return liveWarnings;
  };

  const stepDebris = (dt = 1 / 60, floorY = 0) => {
    for (let i = 0; i < activeDebris.length; i++) {
      const b = activeDebris[i];
      if (b.resting) continue;
      const next = stepFracturedDebrisBody(b, dt, floorY);
      b.pos = next.pos; b.vel = next.vel; b.rot = next.rot; b.omega = next.omega; b.resting = next.resting;
      b.mesh.position.set(b.pos.x, b.pos.y, b.pos.z);
      b.mesh.rotation.set(b.rot.x, b.rot.y, b.rot.z);
    }
  };

  const resetAll = (cargoVisual) => {
    for (const d of activeDebris) {
      debrisGroup.remove(d.mesh);
      d.mesh.traverse((n) => {
        if (n.isMesh && n.material) {
          if (Array.isArray(n.material)) n.material.forEach((m) => m.dispose?.());
          else n.material.dispose?.();
        }
      });
    }
    activeDebris = [];
    damageLog = [];
    for (const hs of hotspotPool) hs.visible = false;

    if (cargoVisual && typeof cargoVisual.traverse === 'function') {
      cargoVisual.traverse((obj) => {
        if (!obj.userData?.structuralPart) return;
        obj.userData.structuralBroken = false;
        obj.userData.structuralCrushed = 0;
        obj.visible = true;
        const orig = obj.userData.origTransform;
        if (orig) {
          obj.position.copy(orig.pos);
          obj.quaternion.copy(orig.quat);
          obj.scale.copy(orig.scale);
        }
        obj.traverse((child) => {
          if (child.isMesh && child.userData.origMat) {
            child.material = child.userData.origMat;
            delete child.userData.origMat;
          }
        });
      });
    }
  };

  const getDamageSummary = () => ({
    hasDamage: damageLog.length > 0,
    brokenCount: damageLog.filter((e) => e.mode === 'detach').length,
    crushedCount: damageLog.filter((e) => e.mode === 'crush').length,
    totalEvents: damageLog.length,
    activeDebrisCount: activeDebris.length,
    events: [...damageLog]
  });

  return { processContacts, stepDebris, resetAll, getDamageSummary, getActiveDebris: () => activeDebris };
}
