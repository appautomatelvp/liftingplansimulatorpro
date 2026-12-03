// @purpose: Phát hiện va chạm 3D thực thời giữa từng sợi dây cáp đang căng, dầm ngáng và mặt sàn lên từng bộ phận nhô ra dễ tổn thương của kiện hàng (tính lực ép tiếp xúc thật)
import * as THREE from 'three';
import {
  computeCableRadialContactForce,
  computeRigidImpactForce,
  evaluatePartStructuralStress
} from '../core/StructuralContactEngine.js';

const _partBox = new THREE.Box3();
const _beamBox = new THREE.Box3();
const _partCenter = new THREE.Vector3();
const _partSize = new THREE.Vector3();
const _segDir = new THREE.Vector3();
const _closest = new THREE.Vector3();
const _dirIn = new THREE.Vector3();
const _dirOut = new THREE.Vector3();
const _forceDir = new THREE.Vector3();

/**
 * Computes closest point on line segment AB to box center, then clamps to box to measure
 * clearance or penetration distance cleanly without allocations.
 */
function testSegmentAgainstBox(a, b, box, padM = 0.04) {
  const minX = box.min.x - padM, maxX = box.max.x + padM;
  const minY = box.min.y - padM, maxY = box.max.y + padM;
  const minZ = box.min.z - padM, maxZ = box.max.z + padM;

  // Quick segment AABB reject
  if (Math.max(a.x, b.x) < minX || Math.min(a.x, b.x) > maxX) return null;
  if (Math.max(a.y, b.y) < minY || Math.min(a.y, b.y) > maxY) return null;
  if (Math.max(a.z, b.z) < minZ || Math.min(a.z, b.z) > maxZ) return null;

  box.getCenter(_partCenter);
  _segDir.subVectors(b, a);
  const lenSq = _segDir.lengthSq();
  if (lenSq < 1e-8) return null;

  // Parametric slab intersection (Kay-Kajiya) for exact segment-vs-expanded-AABB test
  let tMin = 0;
  let tMax = 1;
  const axes = [
    [a.x, _segDir.x, minX, maxX],
    [a.y, _segDir.y, minY, maxY],
    [a.z, _segDir.z, minZ, maxZ]
  ];
  for (let i = 0; i < 3; i++) {
    const [o, d, lo, hi] = axes[i];
    if (Math.abs(d) < 1e-8) {
      if (o < lo || o > hi) return null;
    } else {
      let t1 = (lo - o) / d;
      let t2 = (hi - o) / d;
      if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; }
      tMin = Math.max(tMin, t1);
      tMax = Math.min(tMax, t2);
      if (tMin > tMax) return null;
    }
  }

  const tHit = (tMin + tMax) * 0.5;
  _closest.copy(a).addScaledVector(_segDir, tHit);
  const dx = Math.min(_closest.x - minX, maxX - _closest.x);
  const dy = Math.min(_closest.y - minY, maxY - _closest.y);
  const dz = Math.min(_closest.z - minZ, maxZ - _closest.z);
  const penetrationM = Math.max(0.01, Math.min(dx, dy, dz));
  return {
    point: _closest.clone(),
    penetrationM,
    tHit
  };
}

/**
 * Evaluates all active cable, beam, and floor contacts against every unbroken breakable part.
 */
export function detectStructuralPartContacts({
  parts = [],
  cables = [],
  beams = [],
  cargoVelY = 0,
  cargoMassT = 10,
  floorY = 0
} = {}) {
  if (!Array.isArray(parts) || !parts.length) return [];
  const results = [];

  for (let pi = 0; pi < parts.length; pi++) {
    const part = parts[pi];
    const spec = part?.userData?.structuralPart;
    if (!spec || spec.mode === 'none' || part.userData.structuralBroken || part.visible === false) continue;

    part.updateMatrixWorld(true);
    _partBox.setFromObject(part);
    if (_partBox.isEmpty()) continue;
    _partBox.getCenter(_partCenter);
    _partBox.getSize(_partSize);

    let bestForceT = 0;
    let bestSourceType = 'cable';
    let bestSourceLabel = '';
    let bestPoint = _partCenter.clone();
    let bestDir = new THREE.Vector3(0, -1, 0);

    // 1. Check tensioned cables & slings pressing against the protruding part
    for (let ci = 0; ci < cables.length; ci++) {
      const c = cables[ci];
      if (!c || c.broken || c.slack) continue;
      const tensionT = Number(c.tensionT) || 0;
      if (tensionT < 0.03) continue;
      const pts = Array.isArray(c.worldPts) && c.worldPts.length >= 2 ? c.worldPts : null;
      if (!pts) continue;

      for (let si = 0; si < pts.length - 1; si++) {
        const hit = testSegmentAgainstBox(pts[si], pts[si + 1], _partBox, 0.045);
        if (!hit) continue;
        let bendRad = 0;
        if (si > 0) {
          _dirIn.subVectors(pts[si], pts[si - 1]).normalize();
          _dirOut.subVectors(pts[si + 1], pts[si]).normalize();
          bendRad = Math.max(bendRad, _dirIn.angleTo(_dirOut));
        }
        if (si + 2 < pts.length) {
          _dirIn.subVectors(pts[si + 1], pts[si]).normalize();
          _dirOut.subVectors(pts[si + 2], pts[si + 1]).normalize();
          bendRad = Math.max(bendRad, _dirIn.angleTo(_dirOut));
        }
        const calc = computeCableRadialContactForce({
          tensionT,
          bendAngleRad: bendRad,
          penetrationM: hit.penetrationM
        });
        if (calc.forceT > bestForceT) {
          bestForceT = calc.forceT;
          bestSourceType = 'cable';
          bestSourceLabel = c.label || c.name || `LP${(c.index ?? ci) + 1}`;
          bestPoint = hit.point;
          _forceDir.subVectors(_partCenter, hit.point);
          if (_forceDir.lengthSq() < 1e-5) _forceDir.set(_partCenter.x >= 0 ? 0.5 : -0.5, -0.7, _partCenter.z >= 0 ? 0.7 : -0.7);
          bestDir = _forceDir.normalize().clone();
        }
      }
    }

    // 2. Check protruding part striking or bearing load on the floor FIRST (prevents misattributing floor drops to Spreader Beam)
    if (_partBox.min.y <= floorY + 0.025 && cargoVelY < -0.25) {
      const groundImpact = computeRigidImpactForce({
        massT: Math.max(0.5, cargoMassT * 0.25),
        closingSpeedMps: Math.abs(cargoVelY)
      });
      if (groundImpact.forceT > bestForceT) {
        bestForceT = groundImpact.forceT;
        bestSourceType = 'ground';
        bestSourceLabel = 'Floor Impact';
        bestPoint = new THREE.Vector3(_partCenter.x, floorY + 0.02, _partCenter.z);
        bestDir = new THREE.Vector3(0, 1, 0);
      }
    }

    // 3. Check rigid spreader beams / lifting beams actively striking the part (require real closing velocity >= 0.18 m/s — zero static false alarms!)
    for (let bi = 0; bi < beams.length; bi++) {
      const b = beams[bi];
      if (!b || !b.group || b.group.visible === false || b.isRestingOnCargo) continue;
      const closingV = Math.max(0, -(b.v?.y || 0)) + Math.hypot(b.v?.x || 0, b.v?.z || 0) * 0.5;
      if (closingV < 0.18) continue;
      b.group.updateMatrixWorld(true);
      _beamBox.setFromObject(b.group);
      if (_beamBox.isEmpty() || !_beamBox.intersectsBox(_partBox)) continue;
      const impact = computeRigidImpactForce({ massT: Math.max(0.25, Number(b.massT) || 0.8), closingSpeedMps: closingV });
      if (impact.forceT > bestForceT) {
        bestForceT = impact.forceT;
        bestSourceType = 'beam';
        bestSourceLabel = b.name || 'Spreader Beam';
        bestPoint = _partCenter.clone();
        bestDir = new THREE.Vector3(0, -1, 0);
      }
    }

    if (bestForceT > 0.005) {
      const evalRes = evaluatePartStructuralStress({ spec, contactForceT: bestForceT });
      results.push({
        part,
        spec,
        eval: evalRes,
        worldPoint: bestPoint,
        forceDir: bestDir,
        sourceType: bestSourceType,
        sourceLabel: bestSourceLabel
      });
    }
  }

  results.sort((a, b) => b.eval.utilizationPct - a.eval.utilizationPct);
  return results;
}
