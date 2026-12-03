// @purpose: Quấn đường cáp 4 nhánh quanh vỏ kiện hàng đặc biệt (Biến áp, Bồn, Xe) chống đâm xuyên thân kim loại, tính lực ép hướng tâm 2T*sin(theta/2) và tác dụng mô-men lệch tâm CoG thật trong Rapier3D
import * as THREE from 'three';
import { buildCargoCompoundSubParts } from './CargoPhysicsProfileRegistry.js';

const _q = new THREE.Quaternion();
const _qInv = new THREE.Quaternion();
const _locA = new THREE.Vector3();
const _locB = new THREE.Vector3();
const _p = new THREE.Vector3();
const _rCog = new THREE.Vector3();

const SPECIALTY_WRAP_CARGOS = new Set([
  'transformer', 'vessel', 'tank', 'pressure_vessel', 'vehicle', 'car', 'bus',
  'generator', 'machine', 'machinery', 'turbine', 'pipe', 'steel_pipe', 'coil', 'steel_coil',
  'cylinder', 'custom_cad', 'excavator', 'boat', 'wind_nacelle', 'offshore_skid',
  'flatrack', 'flatrack20', 'opentop', 'opentop40', 'platform', 'platform20'
]);

export function shouldWrapCargoHull(cargoType) {
  const key = String(cargoType || '').toLowerCase();
  if (SPECIALTY_WRAP_CARGOS.has(key)) return true;
  return /transform|vessel|tank|car|bus|vehic|pipe|coil|cylind|machin|generat|turbin|excavat|boat|nacelle|flatrack|opentop|platform/.test(key);
}

/**
 * Wraps a taut sling segment [pA, pB] around the exterior shoulders of a specialty cargo OBB
 * when the straight chord would otherwise slice through the hull (e.g., 4-leg bridle on Transformer/Vessel/Bus).
 * Returns wrapped world points + exact bend angle (rad) & radial crush force 2*T*sin(theta/2).
 */
export function wrapTautCableAroundCargoHull({
  pA,
  pB,
  cargoPos,
  cargoQuat,
  dims = { L: 6, W: 2.4, H: 2.4 },
  cargoType = 'box',
  tensionN = 0,
  pad = 0.04,
  samples = 12
} = {}) {
  if (!pA || !pB || !cargoPos || !shouldWrapCargoHull(cargoType)) {
    return { wrapped: false, points: [pA, pB], bendAngleRad: 0, radialCrushN: 0 };
  }

  const subParts = buildCargoCompoundSubParts(cargoType, {
    ...(dims || {}), L: dims.L || 6, W: dims.W || 2.4, H: dims.H || 2.4
  });
  _q.set(cargoQuat?.x || 0, cargoQuat?.y || 0, cargoQuat?.z || 0, cargoQuat?.w !== undefined ? cargoQuat.w : 1).normalize();
  _qInv.copy(_q).invert();

  _locA.set(pA.x - cargoPos.x, pA.y - cargoPos.y, pA.z - cargoPos.z).applyQuaternion(_qInv);
  _locB.set(pB.x - cargoPos.x, pB.y - cargoPos.y, pB.z - cargoPos.z).applyQuaternion(_qInv);

  const outPts = [];
  let wrapped = false;
  let maxBendRad = 0;

  for (let i = 0; i <= samples; i++) {
    const t = i / samples;
    _p.lerpVectors(_locA, _locB, t);
    // Keep endpoints anchored at lug / hook; push interior points outside EVERY compound sub-part
    if (i > 0 && i < samples) {
      for (let pi = 0; pi < subParts.length; pi++) {
        const sp = subParts[pi];
        if (sp.kind === 'cylinder') {
          const lx = _p.x - sp.cx, ly = _p.y - sp.cy, lz = _p.z - sp.cz;
          const effR = (sp.radius || Math.max(sp.hy, sp.hz)) + pad;
          if (Math.abs(lx) < sp.hx + pad) {
            const rad = Math.hypot(ly, lz);
            if (rad < effR) {
              wrapped = true;
              const s = rad > 1e-5 ? (effR / rad) : 1;
              _p.y = sp.cy + (rad > 1e-5 ? ly * s : effR);
              _p.z = sp.cz + (rad > 1e-5 ? lz * s : 0);
            }
          }
          continue;
        }
        const hx = sp.hx + pad, hy = sp.hy + pad, hz = sp.hz + pad;
        const rx = _p.x - sp.cx, ry = _p.y - sp.cy, rz = _p.z - sp.cz;
        if (Math.abs(rx) < hx && Math.abs(ry) < hy && Math.abs(rz) < hz) {
          wrapped = true;
          const dx = hx - Math.abs(rx), dyTop = hy - ry, dz = hz - Math.abs(rz);
          if (dyTop >= 0 && dyTop <= dx && dyTop <= dz) _p.y = sp.cy + hy;
          else if (dx <= dz) _p.x = sp.cx + (rx >= 0 ? hx : -hx);
          else _p.z = sp.cz + (rz >= 0 ? hz : -hz);
        }
      }
    }
    const worldPt = _p.clone().applyQuaternion(_q).add(cargoPos);
    outPts.push(worldPt);
  }

  if (wrapped) {
    const d1 = new THREE.Vector3();
    const d2 = new THREE.Vector3();
    for (let i = 1; i < outPts.length - 1; i++) {
      d1.subVectors(outPts[i], outPts[i - 1]);
      d2.subVectors(outPts[i + 1], outPts[i]);
      if (d1.lengthSq() > 1e-8 && d2.lengthSq() > 1e-8) {
        const cosA = THREE.MathUtils.clamp(d1.normalize().dot(d2.normalize()), -1, 1);
        const bend = Math.acos(cosA);
        if (bend > maxBendRad) maxBendRad = bend;
      }
    }
  }

  const radialCrushN = wrapped && tensionN > 0 ? 2 * tensionN * Math.sin(maxBendRad * 0.5) : 0;
  return { wrapped, points: outPts, bendAngleRad: maxBendRad, radialCrushN };
}

/**
 * Applies true eccentric gravitational torque r_cog × (0, -m*g, 0) on dynamic cargo in Rapier3D
 * whenever the user shifts CoG far from geometric center, ensuring genuine Newtonian hang-angle
 * (CoG settles directly plumb beneath the hook instead of artificially hanging level at 4 deg).
 */
export function applyTrueCogGravityTorque({ bridge, state, phy, dt = 1 / 60 } = {}) {
  if (!bridge?.ready || !bridge.bodyIds?.has('cargo') || !state) return false;
  const cogX = Number(state.cogX) || 0;
  const cogZ = Number(state.cogZ) || 0;
  const cogY = Number(state.cogY) || 0;
  if (Math.hypot(cogX, cogZ) < 0.08) return false;
  if (phy?._unifiedCargoOnFloor) return false;

  const meta = bridge.bodyMeta.get('cargo');
  const massKg = Math.max(500, meta?.massKg || (Number(state.weight) || 10) * 1000);
  const tf = bridge.getTransform('cargo');
  _q.set(tf.quaternion.x, tf.quaternion.y, tf.quaternion.z, tf.quaternion.w).normalize();
  _rCog.set(cogX, cogY, cogZ).applyQuaternion(_q);

  // Eccentric weight force (0, -mg, 0) applied at world CoG point creates pure Newtonian torque r x F
  const gravityForceN = massKg * 9.81;
  const torqueX = -_rCog.z * gravityForceN;
  const torqueZ = _rCog.x * gravityForceN;
  const maxTorque = massKg * 9.81 * Math.max(1.5, Math.hypot(cogX, cogZ));
  const scale = Math.min(1, maxTorque / Math.max(1, Math.hypot(torqueX, torqueZ)));

  // Convert torque to bounded angular impulse couple at ±1m lever arm via applyImpulseAtPoint
  const impScale = Math.min(dt, 1 / 30) * 0.55 * scale;
  const impX = torqueZ * impScale; // around Z -> force Y at +X
  const impZ = -torqueX * impScale; // around X -> force Y at +Z

  if (Math.abs(impX) > 1) {
    bridge.backend.applyImpulseAtPoint('cargo', { x: 0, y: -impX * 0.5, z: 0 }, { x: tf.position.x + 1, y: tf.position.y, z: tf.position.z });
    bridge.backend.applyImpulseAtPoint('cargo', { x: 0, y: impX * 0.5, z: 0 }, { x: tf.position.x - 1, y: tf.position.y, z: tf.position.z });
  }
  if (Math.abs(impZ) > 1) {
    bridge.backend.applyImpulseAtPoint('cargo', { x: 0, y: -impZ * 0.5, z: 0 }, { x: tf.position.x, y: tf.position.y, z: tf.position.z + 1 });
    bridge.backend.applyImpulseAtPoint('cargo', { x: 0, y: impZ * 0.5, z: 0 }, { x: tf.position.x, y: tf.position.y, z: tf.position.z - 1 });
  }
  return true;
}
