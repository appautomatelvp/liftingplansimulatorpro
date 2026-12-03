// @purpose: Bộ giáp chống xuyên vật rắn 6-DOF (cấm kiện hàng/dầm cắm xuống dưới sàn y=0, cấm dầm H-Beam/Spreader xuyên vỏ container khi hạ tời gấp và tạo độ nảy bê tông thực tế)
import * as THREE from 'three';

const _q = new THREE.Quaternion();
const _qInv = new THREE.Quaternion();
const _v = new THREE.Vector3();
const _cPos = new THREE.Vector3();
const _bPos = new THREE.Vector3();

function computeLowestBoxCornerY(pos, quat, L, W, H) {
  _q.set(quat.x || 0, quat.y || 0, quat.z || 0, quat.w !== undefined ? quat.w : 1);
  const hx = Math.max(0.1, L * 0.5), hy = Math.max(0.1, H * 0.5), hz = Math.max(0.1, W * 0.5);
  let minY = Infinity;
  for (let sx = -1; sx <= 1; sx += 2) {
    for (let sy = -1; sy <= 1; sy += 2) {
      for (let sz = -1; sz <= 1; sz += 2) {
        _v.set(sx * hx, sy * hy, sz * hz).applyQuaternion(_q);
        const wy = pos.y + _v.y;
        if (wy < minY) minY = wy;
      }
    }
  }
  return minY;
}

/**
 * Computes surface height of tilted floor/ramp at world (x, z) matching groundSlopeDeg.
 */
export function getSlopedFloorY(x = 0, z = 0, state = null, baseFloorY = 0) {
  const slopeDeg = Number(state?.groundSlopeDeg) || 0;
  if (Math.abs(slopeDeg) < 0.01) return baseFloorY;
  const rad = (slopeDeg * Math.PI) / 180;
  const dir = state?.groundSlopeDir === 'z' ? z : x;
  const liftY = Math.max(0.02, Math.abs(Math.sin(rad)) * ((Number(state?.L) || 6) * 0.5 + 1.6));
  return baseFloorY + liftY + dir * Math.tan(rad);
}

/**
 * Guarantees NO rotated corner of cargo, OOG crate, or spreader beams can EVER dip below the floor,
 * and applies authentic concrete restitution bounce on high-speed drops instead of flat-snapping.
 */
export function enforceSolidFloorContainment({ bridge, state, floorY = 0, restitution = 0.11 } = {}) {
  if (!bridge?.ready) return { corrected: false, impactSpeedMps: 0 };
  let corrected = false;
  let maxImpactMps = 0;

  const bodyIds = ['cargo', 'oog_payload', ...(bridge.beamBodyIds || [])];
  if (bridge.bodyIds.has('spreader_beam') && !bodyIds.includes('spreader_beam')) bodyIds.push('spreader_beam');

  for (const id of bodyIds) {
    if (!bridge.bodyIds.has(id)) continue;
    const meta = bridge.bodyMeta.get(id);
    if (!meta || meta.type !== 'dynamic' || !meta.dims) continue;
    const tf = bridge.getTransform(id);
    const localFloor = getSlopedFloorY(tf.position.x, tf.position.z, state, floorY);
    const minY = computeLowestBoxCornerY(tf.position, tf.quaternion, meta.dims.l, meta.dims.w, meta.dims.h);
    const pen = localFloor - minY;
    if (pen > 0.004) {
      corrected = true;
      const vy = tf.linvel?.y || 0;
      const impact = vy < -0.6 ? Math.abs(vy) : 0;
      if (impact > maxImpactMps) maxImpactMps = impact;
      const nextPos = { x: tf.position.x, y: tf.position.y + pen + 0.002, z: tf.position.z };
      bridge.backend.setTranslation?.(id, nextPos, true);
      const bounceVy = impact > 1.4 ? Math.min(2.2, impact * restitution) : 0;
      if (vy < 0 && bridge.backend.setLinvel) {
        bridge.backend.setLinvel(id, {
          x: (tf.linvel?.x || 0) * 0.82,
          y: bounceVy,
          z: (tf.linvel?.z || 0) * 0.82
        }, true);
      }
    }
  }

  return { corrected, impactSpeedMps: maxImpactMps };
}

/**
 * Prevents H-Beam, Modular Spreader, Lifting Beam, or Basket bars from slicing through the cargo
 * hull during rapid hoist slam-down (-1m spam) or post-rupture falls.
 */
export function enforceBeamCargoNonPenetration({ bridge, phy } = {}) {
  if (!bridge?.ready || !bridge.bodyIds.has('cargo')) return false;
  const cMeta = bridge.bodyMeta.get('cargo');
  if (!cMeta?.dims) return false;
  const cTf = bridge.getTransform('cargo');
  _cPos.set(cTf.position.x, cTf.position.y, cTf.position.z);
  _q.set(cTf.quaternion.x, cTf.quaternion.y, cTf.quaternion.z, cTf.quaternion.w);
  _qInv.copy(_q).invert();

  const chx = cMeta.dims.l * 0.5, chy = cMeta.dims.h * 0.5, chz = cMeta.dims.w * 0.5;
  const beamIds = Array.isArray(bridge.beamBodyIds) && bridge.beamBodyIds.length
    ? bridge.beamBodyIds
    : (bridge.bodyIds.has('spreader_beam') ? ['spreader_beam'] : []);

  let pushedAny = false;
  for (const bId of beamIds) {
    if (!bridge.bodyIds.has(bId)) continue;
    const bMeta = bridge.bodyMeta.get(bId);
    if (!bMeta || bMeta.type !== 'dynamic' || !bMeta.dims) continue;
    const bTf = bridge.getTransform(bId);
    _bPos.set(bTf.position.x, bTf.position.y, bTf.position.z);

    // Transform beam center into cargo local OBB frame
    const loc = _v.copy(_bPos).sub(_cPos).applyQuaternion(_qInv);
    const bHalfY = Math.max(0.16, bMeta.dims.h * 0.5);
    const bHalfX = Math.max(0.2, (bMeta.axis === 'z' ? bMeta.dims.w : bMeta.dims.l) * 0.5);
    const bHalfZ = Math.max(0.2, (bMeta.axis === 'z' ? bMeta.dims.l : bMeta.dims.w) * 0.5);

    const overlapX = (chx + bHalfX * 0.45) - Math.abs(loc.x);
    const overlapZ = (chz + bHalfZ * 0.45) - Math.abs(loc.z);
    const minTopY = chy + bHalfY + 0.02;
    const overlapY = minTopY - loc.y;

    if (overlapX > 0 && overlapZ > 0 && overlapY > 0 && loc.y > -chy * 0.4) {
      pushedAny = true;
      loc.y = minTopY;
      loc.applyQuaternion(_q).add(_cPos);
      bridge.backend.setTranslation?.(bId, { x: loc.x, y: loc.y, z: loc.z }, true);
      if (bTf.linvel && bTf.linvel.y < 0 && bridge.backend.setLinvel) {
        const bounce = Math.abs(bTf.linvel.y) > 1.2 ? Math.min(1.1, Math.abs(bTf.linvel.y) * 0.1) : 0;
        bridge.backend.setLinvel(bId, { x: bTf.linvel.x * 0.75, y: bounce, z: bTf.linvel.z * 0.75 }, true);
      }
      // Brake hoist target if user is spamming downward while beam sits on cargo roof
      if (phy?.hookTarget && phy.hoistSpeed < 0 && phy.hookPos && phy.hookTarget.y < phy.hookPos.y) {
        phy.hookTarget.y = phy.hookPos.y;
        phy.hoistSpeed = 0;
      }
    }
  }
  return pushedAny;
}
