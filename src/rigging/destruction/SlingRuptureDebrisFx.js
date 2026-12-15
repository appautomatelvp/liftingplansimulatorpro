// @purpose: Vật lý văng 2 nửa mắt xích hàn gãy (6-DOF nảy sàn e=0.35, mu=0.50), chùm tia lửa, đầu cáp thép 6 tao tòe hoa & tưa sợi cáp vải khi đứt cáp (SafeLift3D v7.3B)
import * as THREE from 'three';
import { playPhysicsImpactSound } from '../../sim/PhysicsImpactAudio.js';

const GRAVITY = -9.81, STEEL_RESTITUTION = 0.35, STEEL_FRICTION = 0.50;
const _up = new THREE.Vector3(0, 1, 0), _qTmp = new THREE.Quaternion(), _vDir = new THREE.Vector3();

function disposeTree(obj) {
  if (!obj) return;
  obj.traverse((o) => {
    o.geometry?.dispose?.();
    if (Array.isArray(o.material)) o.material.forEach((m) => m?.dispose?.());
    else o.material?.dispose?.();
  });
}

function buildBrokenChainHalfLink(diaM = 0.018) {
  const g = new THREE.Group(); g.name = 'BrokenChainHalfLink';
  // True 1:1 EN 818 chain link proportions (wireR = 0.5*d, pitch = 3.0*d, outerW = 3.35*d)
  const wireR = Math.max(0.008, Math.min(0.018, diaM * 0.52));
  const halfLen = diaM * 1.50, halfW = diaM * 1.15;
  const pts = [
    new THREE.Vector3(-halfW, -halfLen * 0.25, 0), new THREE.Vector3(-halfW, halfLen * 0.55, 0),
    new THREE.Vector3(0, halfLen * 0.98, 0), new THREE.Vector3(halfW, halfLen * 0.55, 0), new THREE.Vector3(halfW, -halfLen * 0.25, 0)
  ];
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.34, metalness: 0.88 });
  const arc = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'centripetal', 0.45), 16, wireR, 10, false), bodyMat);
  arc.castShadow = true; g.add(arc);
  const shearMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, emissive: 0x94a3b8, emissiveIntensity: 0.45, roughness: 0.14, metalness: 0.96 });
  const tipGeo = new THREE.CylinderGeometry(wireR * 1.06, wireR * 0.88, wireR * 0.95, 10);
  [-halfW, halfW].forEach((sx) => { const tip = new THREE.Mesh(tipGeo, shearMat); tip.position.set(sx, -halfLen * 0.30, 0); g.add(tip); });
  return g;
}

function buildWireFrayedBlossom(diaM = 0.024) {
  const g = new THREE.Group(); g.name = 'WireFrayedBlossom';
  const strandR = Math.max(0.0032, diaM * 0.16), strandLen = Math.max(0.14, diaM * 6.5);
  const mat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.35, metalness: 0.88 });
  for (let i = 0; i < 6; i++) {
    const az = (i / 6) * Math.PI * 2, flare = 0.42 + (i % 2) * 0.20;
    const pts = [
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(Math.cos(az) * strandLen * 0.35 * flare, strandLen * 0.48, Math.sin(az) * strandLen * 0.35 * flare),
      new THREE.Vector3(Math.cos(az) * strandLen * 0.82 * flare, strandLen * 0.92, Math.sin(az) * strandLen * 0.82 * flare)
    ];
    g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 8, strandR, 6, false), mat));
  }
  return g;
}

function buildWebbingFrayTassel(widthM = 0.065) {
  const g = new THREE.Group(); g.name = 'WebbingFrayTassel';
  const mat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.82, metalness: 0.05, side: THREE.DoubleSide });
  const w = Math.max(0.04, widthM);
  for (let i = 0; i < 5; i++) {
    const len = 0.14 + (i % 3) * 0.045;
    const strip = new THREE.Mesh(new THREE.BoxGeometry(w * 0.22, len, 0.008), mat);
    strip.position.set(((i - 2) / 4) * w, len * 0.48, (i % 2 === 0 ? 1 : -1) * 0.012);
    strip.rotation.set(i % 2 === 0 ? 0.18 : -0.18, 0, (i - 2) * 0.16);
    g.add(strip);
  }
  return g;
}

export function createSlingRuptureDebrisController({ scene } = {}) {
  const root = new THREE.Group(); root.name = 'SafeLiftSlingRuptureDebrisGroup';
  if (scene) scene.add(root);
  const halfLinks = [], sparks = [], frayedTips = new Map();
  let eventsCount = 0;

  const spawnSparkBurst = (origin, count = 18) => {
    const geo = new THREE.BoxGeometry(0.022, 0.022, 0.085);
    const mat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(geo, mat); m.position.set(origin.x, origin.y, origin.z);
      const az = (i / count) * Math.PI * 2 + (i % 3) * 0.27, spd = 2.2 + (i % 5) * 0.95;
      root.add(m);
      sparks.push({ mesh: m, vel: new THREE.Vector3(Math.cos(az) * spd, 1.2 + (i % 4) * 0.85, Math.sin(az) * spd), life: 0.58 + (i % 3) * 0.16 });
    }
  };

  const onRupture = ({
    linkId = 'leg_0', material = 'chain', breakPos = { x: 0, y: 2, z: 0 }, tangentDir = { x: 0, y: 1, z: 0 },
    snapTensionN = 45000, diameterMm = 20, tipU = null, tipL = null, targetScene = null
  } = {}) => {
    if (!root.parent && (targetScene || scene)) (targetScene || scene).add(root);
    eventsCount += 1;
    const matKey = String(material || 'wire').toLowerCase();
    const diaM = Math.max(0.012, (Number(diameterMm) || 20) / 1000);
    const tScale = Math.min(2.2, Math.max(0.75, Math.sqrt(Math.max(4000, snapTensionN) / 35000)));
    spawnSparkBurst(breakPos, matKey === 'chain' ? 22 : 14);
    playPhysicsImpactSound({ materialClass: 'cable_snap', velocityMps: 4.0 * tScale, kineticEnergyJ: Math.max(1200, snapTensionN * 0.15) });

    if (matKey === 'chain') {
      playPhysicsImpactSound({ materialClass: 'chain', velocityMps: 3.5 * tScale, kineticEnergyJ: Math.max(900, snapTensionN * 0.12) });
      const tVec = new THREE.Vector3(tangentDir.x || 0, tangentDir.y || 1, tangentDir.z || 0).normalize();
      const perp = new THREE.Vector3().crossVectors(tVec, _up);
      if (perp.lengthSq() < 1e-4) perp.set(1, 0, 0); else perp.normalize();
      const perp2 = new THREE.Vector3().crossVectors(tVec, perp).normalize();
      [-1, 1].forEach((side, idx) => {
        const mesh = buildBrokenChainHalfLink(diaM);
        mesh.position.set(breakPos.x + perp.x * side * 0.04, Math.max(0.08, breakPos.y + side * 0.03), breakPos.z + perp.z * side * 0.04);
        mesh.rotation.set(idx * 1.1, idx * 2.0, side * 0.6);
        root.add(mesh);
        const speed = (2.6 + idx * 0.7) * tScale;
        halfLinks.push({
          linkId, mesh, halfY: Math.max(0.025, diaM * 1.4), resting: false,
          vel: new THREE.Vector3(perp.x * side * speed + perp2.x * (idx === 0 ? 0.9 : -0.8), 1.45 * tScale + idx * 0.55, perp.z * side * speed + perp2.z * (idx === 0 ? 0.9 : -0.8)),
          omega: new THREE.Vector3(side * 14.5, idx === 0 ? 11.2 : -13.4, -side * 16.0)
        });
      });
    } else if (!frayedTips.has(linkId)) {
      const isWeb = matKey.includes('web') || matKey.includes('round');
      const upperMesh = isWeb ? buildWebbingFrayTassel(diaM * 2.5) : buildWireFrayedBlossom(diaM);
      const lowerMesh = isWeb ? buildWebbingFrayTassel(diaM * 2.5) : buildWireFrayedBlossom(diaM);
      upperMesh.position.set(tipU?.x ?? breakPos.x, tipU?.y ?? breakPos.y, tipU?.z ?? breakPos.z);
      lowerMesh.position.set(tipL?.x ?? breakPos.x, tipL?.y ?? breakPos.y, tipL?.z ?? breakPos.z);
      root.add(upperMesh, lowerMesh);
      frayedTips.set(linkId, { upperMesh, lowerMesh, isWeb });
    }
  };

  const trackTip = (mesh, pts, fallbackTip, floorY) => {
    if (pts && pts.length >= 2) {
      const tip = pts[pts.length - 1], prev = pts[pts.length - 2];
      mesh.position.set(tip.x, Math.max(floorY + 0.02, tip.y), tip.z);
      _vDir.set(tip.x - prev.x, tip.y - prev.y, tip.z - prev.z);
      if (_vDir.lengthSq() > 1e-6) { _qTmp.setFromUnitVectors(_up, _vDir.normalize()); mesh.quaternion.copy(_qTmp); }
    } else if (fallbackTip) {
      mesh.position.set(fallbackTip.x, Math.max(floorY + 0.02, fallbackTip.y), fallbackTip.z);
    }
  };

  const step = (dt = 1 / 60, { phy = null, floorY = 0 } = {}) => {
    const h = Math.max(0.001, Math.min(0.05, dt));
    for (let i = 0; i < halfLinks.length; i++) {
      const b = halfLinks[i]; if (b.resting) continue;
      b.vel.y += GRAVITY * h;
      b.mesh.position.addScaledVector(b.vel, h);
      b.mesh.rotation.x += b.omega.x * h; b.mesh.rotation.y += b.omega.y * h; b.mesh.rotation.z += b.omega.z * h;
      const minY = floorY + b.halfY;
      if (b.mesh.position.y <= minY) {
        b.mesh.position.y = minY;
        if (b.vel.y < -0.35) {
          b.vel.y = -b.vel.y * STEEL_RESTITUTION;
          b.vel.x *= (1 - STEEL_FRICTION * 0.45); b.vel.z *= (1 - STEEL_FRICTION * 0.45); b.omega.multiplyScalar(0.68);
        } else {
          b.vel.y = 0; b.vel.x *= Math.max(0, 1 - STEEL_FRICTION * 6.0 * h); b.vel.z *= Math.max(0, 1 - STEEL_FRICTION * 6.0 * h);
          b.omega.multiplyScalar(Math.max(0, 1 - 7.5 * h));
          if (b.vel.lengthSq() < 0.002 && b.omega.lengthSq() < 0.04) b.resting = true;
        }
      }
    }
    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i]; s.life -= h; s.vel.y += GRAVITY * 0.7 * h; s.mesh.position.addScaledVector(s.vel, h);
      if (s.mesh.position.y < floorY + 0.01) { s.mesh.position.y = floorY + 0.01; s.vel.y = Math.abs(s.vel.y) * 0.4; }
      if (s.life <= 0) { root.remove(s.mesh); sparks.splice(i, 1); }
    }
    if (frayedTips.size && Array.isArray(phy?.cables)) {
      frayedTips.forEach((entry, linkId) => {
        const [role, idxStr] = String(linkId).split('_');
        const c = phy.cables.find((k) => k && k.role === role && (k.index ?? 0) === Number(idxStr || 0));
        if (!c || !c.broken) return;
        trackTip(entry.upperMesh, c.unifiedWhipUpperPts, c.break?.tipU, floorY);
        trackTip(entry.lowerMesh, c.unifiedWhipLowerPts, c.break?.tipL, floorY);
      });
    }
  };

  const reset = () => {
    while (root.children.length) { const ch = root.children[root.children.length - 1]; root.remove(ch); disposeTree(ch); }
    halfLinks.length = 0; sparks.length = 0; frayedTips.clear(); eventsCount = 0;
  };

  const getDiagnostics = () => {
    const ys = halfLinks.map((b) => +b.mesh.position.y.toFixed(4));
    return { chainHalfLinksCount: halfLinks.length, frayedTipsCount: frayedTips.size * 2, activeSparksCount: sparks.length, eventsCount, minDebrisY: ys.length ? Math.min(...ys) : null };
  };

  return { root, onRupture, step, reset, getDiagnostics };
}
