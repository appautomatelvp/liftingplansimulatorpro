// @purpose: Bộ giải va chạm OBB chống lún sàn (extY = |R10|hx+|R11|hy+|R12|hz), tách xuyên cặp đôi 3 lượt/frame, khóa va chạm khối tĩnh (Flat Rack/Container), lật mặt 90° tự nhiên & Hard Sleep Zero-Jitter (SafeLift3D v7.5.2)
import * as THREE from 'three';

const GRAVITY = -9.81, SLEEP_LIN_SPEED = 0.05, SLEEP_ANG_SPEED = 0.09, SLEEP_HOLD_SEC = 0.25, FORCE_SLEEP_AGE_SEC = 3.2, FLOOR_SKIN_M = 0.002;
const _m4 = new THREE.Matrix4(), _qTmp = new THREE.Quaternion(), _eTmp = new THREE.Euler(), _vA = new THREE.Vector3();

/** Exact vertical half-extent of a rotated 3D box: extY = |R10|*hx + |R11|*hy + |R12|*hz. */
export function computeRotatedBoxExtY(objOrQuat, hx = 0.2, hy = 0.2, hz = 0.2) {
  if (objOrQuat?.isQuaternion) _qTmp.copy(objOrQuat);
  else if (objOrQuat?.quaternion) _qTmp.copy(objOrQuat.quaternion);
  else if (objOrQuat?.rotation) {
    const r = objOrQuat.rotation;
    _eTmp.set(r.x || 0, r.y || 0, r.z || 0, r.order || 'XYZ');
    _qTmp.setFromEuler(_eTmp);
  } else _qTmp.identity();
  _m4.makeRotationFromQuaternion(_qTmp);
  const e = _m4.elements;
  return Math.abs(e[1]) * hx + Math.abs(e[5]) * hy + Math.abs(e[9]) * hz;
}

/** World-space OBB half-extents projected onto X, Y, Z axes. */
export function computeWorldAabbHalf(obj, hx, hy, hz, out = { ex: hx, ey: hy, ez: hz }) {
  _m4.makeRotationFromQuaternion(obj.quaternion);
  const e = _m4.elements;
  out.ex = Math.abs(e[0]) * hx + Math.abs(e[4]) * hy + Math.abs(e[8]) * hz;
  out.ey = Math.abs(e[1]) * hx + Math.abs(e[5]) * hy + Math.abs(e[9]) * hz;
  out.ez = Math.abs(e[2]) * hx + Math.abs(e[6]) * hy + Math.abs(e[10]) * hz;
  return out;
}

/** Steps one rigid debris body with exact OBB floor guard, natural upright/90-deg face settling & Hard Sleep. */
export function stepRigidDebrisBody(b, h, { floorY = 0, restitution = 0.24, friction = 0.58, isWorldNode = false, flattenTilt = false, snapToTargetFace = false } = {}) {
  if (!b || b.sleeping || b.resting) return;
  const target = isWorldNode ? b.node : b.mesh;
  const pos = isWorldNode ? b.worldPos : b.mesh.position;
  if (!target || !pos) return;

  b.age = (b.age || 0) + h;
  b.stillTime = b.stillTime || 0;
  const hx = b.hx ?? b.halfX ?? b.halfY ?? 0.08, hy = b.hy ?? b.halfY ?? 0.08, hz = b.hz ?? b.halfZ ?? b.halfY ?? 0.08;

  b.vel.y += GRAVITY * h;
  pos.addScaledVector(b.vel, h);
  target.rotation.x += b.omega.x * h;
  target.rotation.y += b.omega.y * h;
  target.rotation.z += b.omega.z * h;
  target.quaternion.setFromEuler(target.rotation);

  const extY = computeRotatedBoxExtY(target, hx, hy, hz);
  const minY = floorY + extY + FLOOR_SKIN_M;
  let onFloor = false;

  if (pos.y <= minY) {
    pos.y = minY; onFloor = true;
    if (b.vel.y < -0.35) {
      b.vel.y = -b.vel.y * restitution;
      b.vel.x *= Math.max(0, 1 - friction * 0.45);
      b.vel.z *= Math.max(0, 1 - friction * 0.45);
      b.omega.multiplyScalar(0.56);
    } else {
      b.vel.y = 0;
      const damp = Math.max(0, 1 - friction * 6.0 * h);
      b.vel.x *= damp; b.vel.z *= damp;
      b.omega.multiplyScalar(Math.max(0, 1 - 8.5 * h));
      if (snapToTargetFace && b.targetFaceRot) {
        const k = Math.min(1, 10.5 * h);
        target.rotation.x += (b.targetFaceRot.rx - target.rotation.x) * k;
        target.rotation.z += (b.targetFaceRot.rz - target.rotation.z) * k;
        target.quaternion.setFromEuler(target.rotation);
        const nextMinY = floorY + computeRotatedBoxExtY(target, hx, hy, hz) + FLOOR_SKIN_M;
        if (pos.y < nextMinY) pos.y = nextMinY;
      } else if (flattenTilt) {
        target.rotation.x *= Math.max(0, 1 - 6.0 * h);
        target.rotation.z *= Math.max(0, 1 - 6.0 * h);
        target.quaternion.setFromEuler(target.rotation);
        const nextMinY = floorY + computeRotatedBoxExtY(target, hx, hy, hz) + FLOOR_SKIN_M;
        if (pos.y < nextMinY) pos.y = nextMinY;
      }
    }
  }

  const linSpd = b.vel.length(), angSpd = b.omega.length();
  b.stillTime = (onFloor && linSpd < SLEEP_LIN_SPEED && angSpd < SLEEP_ANG_SPEED) ? (b.stillTime + h) : 0;

  if (onFloor && (b.stillTime >= SLEEP_HOLD_SEC || (b.age >= FORCE_SLEEP_AGE_SEC && linSpd < 0.25))) {
    b.vel.set(0, 0, 0); b.omega.set(0, 0, 0); b.sleeping = true; b.resting = true;
    const lockMinY = floorY + computeRotatedBoxExtY(target, hx, hy, hz) + FLOOR_SKIN_M;
    if (pos.y < lockMinY) pos.y = lockMinY;
  }

  if (isWorldNode && b.parent) {
    b.parent.updateMatrixWorld(true);
    b.node.position.copy(b.parent.worldToLocal(_vA.copy(pos)));
  }
}

/** Multi-pass pairwise AABB depenetration (default 3 passes, >= 4mm gap) to eliminate overlap & z-fighting. */
export function separateDynamicPairs(bodies, { passes = 3, gapM = 0.004, floorY = 0 } = {}) {
  const n = bodies.length; if (n < 2) return;
  const hA = { ex: 0, ey: 0, ez: 0 }, hB = { ex: 0, ey: 0, ez: 0 };
  for (let pass = 0; pass < passes; pass++) {
    let anyMoved = false;
    for (let i = 0; i < n; i++) {
      const a = bodies[i]; if (!a?.mesh) continue;
      computeWorldAabbHalf(a.mesh, a.hx ?? a.halfY, a.hy ?? a.halfY, a.hz ?? a.halfY, hA);
      for (let j = i + 1; j < n; j++) {
        const b = bodies[j]; if (!b?.mesh || (a.sleeping && b.sleeping && pass > 0)) continue;
        computeWorldAabbHalf(b.mesh, b.hx ?? b.halfY, b.hy ?? b.halfY, b.hz ?? b.halfY, hB);
        const dx = b.mesh.position.x - a.mesh.position.x, dy = b.mesh.position.y - a.mesh.position.y, dz = b.mesh.position.z - a.mesh.position.z;
        const ox = (hA.ex + hB.ex + gapM) - Math.abs(dx); if (ox <= 0) continue;
        const oy = (hA.ey + hB.ey + gapM) - Math.abs(dy); if (oy <= 0) continue;
        const oz = (hA.ez + hB.ez + gapM) - Math.abs(dz); if (oz <= 0) continue;
        anyMoved = true;
        const wA = a.sleeping ? 0.15 : (b.sleeping ? 0.85 : 0.5), wB = 1 - wA;
        if (ox <= oz && ox <= oy) { const s = dx >= 0 ? 1 : -1; a.mesh.position.x -= s * ox * wA; b.mesh.position.x += s * ox * wB; }
        else if (oz <= ox && oz <= oy) { const s = dz >= 0 ? 1 : -1; a.mesh.position.z -= s * oz * wA; b.mesh.position.z += s * oz * wB; }
        else { if (dy >= 0) b.mesh.position.y += oy; else a.mesh.position.y += oy; }
        const minYA = floorY + hA.ey + FLOOR_SKIN_M, minYB = floorY + hB.ey + FLOOR_SKIN_M;
        if (a.mesh.position.y < minYA) a.mesh.position.y = minYA;
        if (b.mesh.position.y < minYB) b.mesh.position.y = minYB;
      }
    }
    if (!anyMoved) break;
  }
}

/** Pushes a dynamic debris body cleanly out of static world AABBs (Flat Rack deck/bulkheads or Container hull). */
export function pushBodyOutOfStaticBoxes(b, staticBoxes, { floorY = 0, gapM = 0.004 } = {}) {
  if (!b?.mesh || !Array.isArray(staticBoxes) || !staticBoxes.length) return false;
  const hB = computeWorldAabbHalf(b.mesh, b.hx ?? b.halfY, b.hy ?? b.halfY, b.hz ?? b.halfY);
  let moved = false;
  for (let i = 0; i < staticBoxes.length; i++) {
    const sb = staticBoxes[i];
    const dx = b.mesh.position.x - sb.cx, dy = b.mesh.position.y - sb.cy, dz = b.mesh.position.z - sb.cz;
    const ox = (hB.ex + sb.hx + gapM) - Math.abs(dx); if (ox <= 0) continue;
    const oy = (hB.ey + sb.hy + gapM) - Math.abs(dy); if (oy <= 0) continue;
    const oz = (hB.ez + sb.hz + gapM) - Math.abs(dz); if (oz <= 0) continue;
    moved = true;
    if (oz <= ox && oz <= oy * 1.35) { const s = dz >= 0 ? 1 : -1; b.mesh.position.z += s * oz; if (b.vel && b.vel.z * s < 0) b.vel.z = -b.vel.z * 0.25; }
    else if (ox <= oy * 1.35) { const s = dx >= 0 ? 1 : -1; b.mesh.position.x += s * ox; if (b.vel && b.vel.x * s < 0) b.vel.x = -b.vel.x * 0.25; }
    else { b.mesh.position.y += oy; if (b.vel && b.vel.y < 0) b.vel.y = 0; }
    const minY = floorY + hB.ey + FLOOR_SKIN_M;
    if (b.mesh.position.y < minY) b.mesh.position.y = minY;
  }
  return moved;
}

/** Builds world-space static AABBs for a Flat Rack steel deck + twin end bulkheads. */
export function buildFlatRackStaticBoxes(cargoPos, state = {}) {
  if (!cargoPos) return [];
  const L = Number(state?.L) || 12.192, W = Number(state?.W) || 2.438, H = Number(state?.H) || 2.591;
  const deckH = Math.max(0.32, Number(state?.measuredDeckTopY) || 0.42);
  const botY = Math.max(0, cargoPos.y - H * 0.5);
  return [
    { cx: cargoPos.x, cy: botY + deckH * 0.5, cz: cargoPos.z, hx: L * 0.5 + 0.04, hy: deckH * 0.5, hz: W * 0.5 + 0.04 },
    { cx: cargoPos.x + L * 0.5 - 0.14, cy: botY + H * 0.5, cz: cargoPos.z, hx: 0.16, hy: H * 0.5, hz: W * 0.5 + 0.04 },
    { cx: cargoPos.x - L * 0.5 + 0.14, cy: botY + H * 0.5, cz: cargoPos.z, hx: 0.16, hy: H * 0.5, hz: W * 0.5 + 0.04 }
  ];
}

/** Measures maximum pairwise AABB overlap (mm) across a list of dynamic bodies. */
export function measureMaxPairwiseOverlapMm(bodies) {
  let maxMm = 0; const hA = { ex: 0, ey: 0, ez: 0 }, hB = { ex: 0, ey: 0, ez: 0 };
  for (let i = 0; i < bodies.length; i++) {
    const a = bodies[i]; if (!a?.mesh) continue;
    computeWorldAabbHalf(a.mesh, a.hx ?? a.halfY, a.hy ?? a.halfY, a.hz ?? a.halfY, hA);
    for (let j = i + 1; j < bodies.length; j++) {
      const b = bodies[j]; if (!b?.mesh) continue;
      computeWorldAabbHalf(b.mesh, b.hx ?? b.halfY, b.hy ?? b.halfY, b.hz ?? b.halfY, hB);
      const ox = (hA.ex + hB.ex) - Math.abs(b.mesh.position.x - a.mesh.position.x); if (ox <= 0) continue;
      const oy = (hA.ey + hB.ey) - Math.abs(b.mesh.position.y - a.mesh.position.y); if (oy <= 0) continue;
      const oz = (hA.ez + hB.ez) - Math.abs(b.mesh.position.z - a.mesh.position.z); if (oz <= 0) continue;
      const penMm = Math.min(ox, oy, oz) * 1000; if (penMm > maxMm) maxMm = penMm;
    }
  }
  return +maxMm.toFixed(2);
}

/** Measures maximum AABB penetration (mm) between dynamic debris bodies and static solid boxes (Flat Rack frame). */
export function measureMaxOverlapWithStaticBoxesMm(bodies, staticBoxes) {
  if (!Array.isArray(bodies) || !Array.isArray(staticBoxes) || !staticBoxes.length) return 0;
  let maxMm = 0; const hB = { ex: 0, ey: 0, ez: 0 };
  for (let i = 0; i < bodies.length; i++) {
    const b = bodies[i]; if (!b?.mesh) continue;
    computeWorldAabbHalf(b.mesh, b.hx ?? b.halfY, b.hy ?? b.halfY, b.hz ?? b.halfY, hB);
    for (let j = 0; j < staticBoxes.length; j++) {
      const sb = staticBoxes[j];
      const ox = (hB.ex + sb.hx) - Math.abs(b.mesh.position.x - sb.cx); if (ox <= 0) continue;
      const oy = (hB.ey + sb.hy) - Math.abs(b.mesh.position.y - sb.cy); if (oy <= 0) continue;
      const oz = (hB.ez + sb.hz) - Math.abs(b.mesh.position.z - sb.cz); if (oz <= 0) continue;
      const penMm = Math.min(ox, oy, oz) * 1000; if (penMm > maxMm) maxMm = penMm;
    }
  }
  return +maxMm.toFixed(2);
}
