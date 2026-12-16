// @purpose: Helper thuần SI (0 Three.js / 0 DOM) dựng hộp collider đà kê (oog_base_skid) và khóa bảo toàn động lượng 0mm lún sàn khi đai chằng joint_oog_lashing còn nguyên vẹn trên Platform / Flat Rack
function rotateVecByQuatSI(v, q = { x: 0, y: 0, z: 0, w: 1 }) {
  const qx = q.x || 0, qy = q.y || 0, qz = q.z || 0, qw = q.w !== undefined ? q.w : 1;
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

/**
 * Builds a solid base-skid collider attached to `oog_payload` spanning the vertical dunnage/lashing gap
 * between `oog_crate_box` bottom (`-H/2`) and `deckTopLocalY + clearanceM`, eliminating the 120mm collider void.
 */
export function buildOogBaseSkidCollider({
  oogPayload,
  deckTopLocalY,
  clearanceM = 0.0015,
  friction = 0.68,
  restitution = 0.04
} = {}) {
  if (!oogPayload || !Number.isFinite(deckTopLocalY)) return null;
  const cL = Math.max(0.5, Number(oogPayload.L) || 4.0);
  const cW = Math.max(0.4, Number(oogPayload.W) || 2.0);
  const cH = Math.max(0.3, Number(oogPayload.H) || 1.8);
  const centerY = Number(oogPayload.localCenter?.y);
  if (!Number.isFinite(centerY)) return null;

  const crateBottomLocalY = centerY - cH * 0.5;
  const gapToDeckM = crateBottomLocalY - Number(deckTopLocalY);
  const safeClearM = Math.max(0.001, Number(clearanceM) || 0.0015);
  const skidH = gapToDeckM - safeClearM;
  if (!(skidH > 0.004 && skidH <= 0.45)) return null;

  return {
    name: 'oog_base_skid',
    type: 'box',
    hx: +(cL * 0.49).toFixed(4),
    hy: +(skidH * 0.5).toFixed(4),
    hz: +(Math.max(cW * 0.49, 1.12)).toFixed(4),
    offset: {
      x: 0,
      y: +(-(cH * 0.5 + skidH * 0.5)).toFixed(4),
      z: 0
    },
    friction,
    restitution
  };
}

/**
 * Eliminates PGS FixedJoint mass-ratio compliance sag (> 60mm on 18.3t OOG / 5.7t 42P0 Platform)
 * while `joint_oog_lashing` is intact, strictly conserving system Center of Mass and Linear/Angular Momentum.
 * Immediately disengages the instant `joint_oog_lashing` ruptures (`meta.broken === true`).
 */
export function enforceIntactOogDeckConstraint(bridge) {
  if (!bridge?.ready || !bridge.bodyIds?.has('cargo') || !bridge.bodyIds?.has('oog_payload')) return false;
  const jMeta = bridge.jointMeta?.get?.('joint_oog_lashing');
  if (!jMeta || jMeta.broken || !jMeta.anchorA) return false;

  const cTf = bridge.getTransform('cargo');
  const oTf = bridge.getTransform('oog_payload');
  if (!cTf?.position || !oTf?.position) return false;

  const desiredOffsetW = rotateVecByQuatSI(jMeta.anchorA, cTf.quaternion);
  const targetOx = cTf.position.x + desiredOffsetW.x;
  const targetOy = cTf.position.y + desiredOffsetW.y;
  const targetOz = cTf.position.z + desiredOffsetW.z;
  const errX = targetOx - oTf.position.x;
  const errY = targetOy - oTf.position.y;
  const errZ = targetOz - oTf.position.z;
  const qDot = Math.abs(
    (cTf.quaternion.x || 0) * (oTf.quaternion.x || 0)
    + (cTf.quaternion.y || 0) * (oTf.quaternion.y || 0)
    + (cTf.quaternion.z || 0) * (oTf.quaternion.z || 0)
    + (cTf.quaternion.w ?? 1) * (oTf.quaternion.w ?? 1)
  );
  if (errX * errX + errY * errY + errZ * errZ <= 4e-6 && qDot >= 0.99995) return false;

  const mC = Math.max(100, Number(bridge.bodyMeta?.get?.('cargo')?.massKg) || 5000);
  const mO = Math.max(100, Number(bridge.bodyMeta?.get?.('oog_payload')?.massKg) || 12000);
  const invTot = 1 / (mC + mO);
  const wC = mO * invTot, wO = mC * invTot;

  bridge.backend.setBodyTranslation?.('cargo', {
    x: cTf.position.x - errX * wC,
    y: cTf.position.y - errY * wC,
    z: cTf.position.z - errZ * wC
  });
  bridge.backend.setBodyTranslation?.('oog_payload', {
    x: oTf.position.x + errX * wO,
    y: oTf.position.y + errY * wO,
    z: oTf.position.z + errZ * wO
  });
  bridge.backend.bodies?.get?.('oog_payload')?.setRotation?.(cTf.quaternion, true);

  const vcm = {
    x: (mC * (cTf.linvel?.x || 0) + mO * (oTf.linvel?.x || 0)) * invTot,
    y: (mC * (cTf.linvel?.y || 0) + mO * (oTf.linvel?.y || 0)) * invTot,
    z: (mC * (cTf.linvel?.z || 0) + mO * (oTf.linvel?.z || 0)) * invTot
  };
  const wcm = {
    x: (mC * (cTf.angvel?.x || 0) + mO * (oTf.angvel?.x || 0)) * invTot,
    y: (mC * (cTf.angvel?.y || 0) + mO * (oTf.angvel?.y || 0)) * invTot,
    z: (mC * (cTf.angvel?.z || 0) + mO * (oTf.angvel?.z || 0)) * invTot
  };
  const rx = desiredOffsetW.x, ry = desiredOffsetW.y, rz = desiredOffsetW.z;
  const cross = {
    x: wcm.y * rz - wcm.z * ry,
    y: wcm.z * rx - wcm.x * rz,
    z: wcm.x * ry - wcm.y * rx
  };
  bridge.backend.setBodyVelocity?.('cargo', { x: vcm.x - cross.x * wC, y: vcm.y - cross.y * wC, z: vcm.z - cross.z * wC }, wcm);
  bridge.backend.setBodyVelocity?.('oog_payload', { x: vcm.x + cross.x * wO, y: vcm.y + cross.y * wO, z: vcm.z + cross.z * wO }, wcm);
  return true;
}
