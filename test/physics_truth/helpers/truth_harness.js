// @purpose: Bộ khung chạy vật lý Headless Node tất định (KHÔNG WebGL) và hàm đo OBB/AABB xuyên khối chuẩn SI cho Kim tự tháp kiểm thử SafeLift3D v8.1
import { RapierBackend } from '../../../src/core/physics-world/RapierBackend.js';
import { RiggingMultibodyBridge } from '../../../src/core/physics-world/RiggingMultibodyBridge.js';
import { rotateVecByQuatSI } from '../../../src/core/physics-world/RiggingCompoundColliders.js';
import { createTwistlockInterlockState, TWISTLOCK_CORNER_IDS } from '../../../src/core/TrailerTwistlockInterlock.js';
import {
  buildProductionCargoColliders,
  buildProductionTrailerRigColliders,
  buildHBeamCrossColliders,
  buildProjectContractRigSpec,
  applyProjectContractToBridgeCargo,
  configureIndustrialRigidContactSolver
} from '../../../src/core/ProductionColliderBuilder.js';
import { getIsoContainerContract, getTransportContract, getProjectCargoContractLoaded } from '../../../src/rigging/PhysicsContractLoader.js';

export {
  buildProductionCargoColliders,
  buildProductionTrailerRigColliders,
  buildHBeamCrossColliders,
  buildProjectContractRigSpec,
  applyProjectContractToBridgeCargo,
  getIsoContainerContract,
  getTransportContract,
  getProjectCargoContractLoaded
};

export const FIXED_DT = 1 / 60;

export function makeInterlock(layout, mode = 'trailer_to_ground', lockedCorners = TWISTLOCK_CORNER_IDS) {
  const il = createTwistlockInterlockState({ mode, isIsoContainer: true, layout });
  const rig = il.rigs?.A;
  if (rig?.locks) {
    for (const cid of TWISTLOCK_CORNER_IDS) {
      const lockOn = lockedCorners.includes(cid);
      rig.locks[cid].status = lockOn ? 'LOCKED' : 'UNLOCKED';
      rig.locks[cid].progress = lockOn ? 0 : 1;
      rig.locks[cid].angleRad = lockOn ? Math.PI * 0.5 : 0;
    }
    rig.status = lockedCorners.length === 4 ? 'LOCKED' : (lockedCorners.length === 0 ? 'UNLOCKED' : 'PARTIAL_LOCK');
  }
  return il;
}

export async function createHeadlessBackend(opts = {}) {
  const backend = new RapierBackend({ gravityY: -9.81, allowSleep: false, ...opts });
  await backend.init();
  return backend;
}

export async function createHeadlessBridge(opts = {}) {
  const bridge = new RiggingMultibodyBridge({ fixedDt: FIXED_DT, substeps: 8, gravityY: -9.81, ...opts });
  await bridge.init();
  configureIndustrialRigidContactSolver(bridge);
  return bridge;
}

export function stepFrames(bridge, count, dt = FIXED_DT, onAfterFrame = null) {
  const frames = Math.max(0, count | 0);
  for (let i = 0; i < frames; i++) {
    bridge.stepFrame(dt);
    if (onAfterFrame) onAfterFrame(i, bridge);
  }
}

export function quatFromAxisAngle(ax, ay, az, rad) {
  const len = Math.hypot(ax, ay, az) || 1;
  const s = Math.sin(rad * 0.5) / len;
  return { x: ax * s, y: ay * s, z: az * s, w: Math.cos(rad * 0.5) };
}

export function quatConjugate(q) {
  return { x: -(q.x || 0), y: -(q.y || 0), z: -(q.z || 0), w: q.w !== undefined ? q.w : 1 };
}

function getBoxSpec(col) {
  const hx = col.halfExtents ? col.halfExtents.x : (col.hx ?? (col.width || 1) * 0.5);
  const hy = col.halfExtents ? col.halfExtents.y : (col.hy ?? (col.height || 1) * 0.5);
  const hz = col.halfExtents ? col.halfExtents.z : (col.hz ?? (col.depth || 1) * 0.5);
  const ox = col.offset?.x || 0;
  const oy = col.offset?.y || 0;
  const oz = col.offset?.z || 0;
  return { hx, hy, hz, ox, oy, oz };
}

export function computeCompoundWorldAabb(colliders, tf) {
  let minX = Infinity, minY = Infinity, minZ = Infinity;
  let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
  const p = tf.position, q = tf.quaternion;
  for (const col of colliders) {
    const { hx, hy, hz, ox, oy, oz } = getBoxSpec(col);
    for (const sx of [-1, 1]) {
      for (const sy of [-1, 1]) {
        for (const sz of [-1, 1]) {
          const r = rotateVecByQuatSI({ x: ox + sx * hx, y: oy + sy * hy, z: oz + sz * hz }, q);
          const wx = p.x + r.x, wy = p.y + r.y, wz = p.z + r.z;
          if (wx < minX) minX = wx; if (wx > maxX) maxX = wx;
          if (wy < minY) minY = wy; if (wy > maxY) maxY = wy;
          if (wz < minZ) minZ = wz; if (wz > maxZ) maxZ = wz;
        }
      }
    }
  }
  return { minX, minY, minZ, maxX, maxY, maxZ };
}

/** Exact SAT 3D OBB overlap depth in meters between two oriented boxes. */
export function computeObbOverlapDepthM(boxA, tfA, boxB, tfB) {
  const a = getBoxSpec(boxA), b = getBoxSpec(boxB);
  const rotOffA = rotateVecByQuatSI({ x: a.ox, y: a.oy, z: a.oz }, tfA.quaternion);
  const rotOffB = rotateVecByQuatSI({ x: b.ox, y: b.oy, z: b.oz }, tfB.quaternion);
  const cA = { x: tfA.position.x + rotOffA.x, y: tfA.position.y + rotOffA.y, z: tfA.position.z + rotOffA.z };
  const cB = { x: tfB.position.x + rotOffB.x, y: tfB.position.y + rotOffB.y, z: tfB.position.z + rotOffB.z };
  const d = { x: cB.x - cA.x, y: cB.y - cA.y, z: cB.z - cA.z };

  const axA = [
    rotateVecByQuatSI({ x: 1, y: 0, z: 0 }, tfA.quaternion),
    rotateVecByQuatSI({ x: 0, y: 1, z: 0 }, tfA.quaternion),
    rotateVecByQuatSI({ x: 0, y: 0, z: 1 }, tfA.quaternion)
  ];
  const axB = [
    rotateVecByQuatSI({ x: 1, y: 0, z: 0 }, tfB.quaternion),
    rotateVecByQuatSI({ x: 0, y: 1, z: 0 }, tfB.quaternion),
    rotateVecByQuatSI({ x: 0, y: 0, z: 1 }, tfB.quaternion)
  ];
  const eA = [a.hx, a.hy, a.hz], eB = [b.hx, b.hy, b.hz];
  const dot = (u, v) => u.x * v.x + u.y * v.y + u.z * v.z;
  const cross = (u, v) => ({ x: u.y * v.z - u.z * v.y, y: u.z * v.x - u.x * v.z, z: u.x * v.y - u.y * v.x });

  let minOverlap = Infinity;
  const axes = [...axA, ...axB];
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 3; j++) {
      const c = cross(axA[i], axB[j]);
      const l = Math.hypot(c.x, c.y, c.z);
      if (l > 1e-5) axes.push({ x: c.x / l, y: c.y / l, z: c.z / l });
    }
  }
  for (const axis of axes) {
    const rA = eA[0] * Math.abs(dot(axis, axA[0])) + eA[1] * Math.abs(dot(axis, axA[1])) + eA[2] * Math.abs(dot(axis, axA[2]));
    const rB = eB[0] * Math.abs(dot(axis, axB[0])) + eB[1] * Math.abs(dot(axis, axB[1])) + eB[2] * Math.abs(dot(axis, axB[2]));
    const dist = Math.abs(dot(d, axis));
    const pen = (rA + rB) - dist;
    if (pen <= 0) return 0;
    if (pen < minOverlap) minOverlap = pen;
  }
  return Number.isFinite(minOverlap) ? minOverlap : 0;
}

export function computeCompoundPairMaxPenMm(colsA, tfA, colsB, tfB) {
  let maxM = 0;
  for (const ca of colsA) {
    for (const cb of colsB) {
      const pen = computeObbOverlapDepthM(ca, tfA, cb, tfB);
      if (pen > maxM) maxM = pen;
    }
  }
  return +(maxM * 1000).toFixed(2);
}

export function buildStandard4LegRig({
  bridge, coupler, hookPos = { x: 0, y: 11, z: 0 },
  cargo = { L: 6.058, W: 2.438, H: 2.591, massKg: 20000, pos: { x: 0, y: 5.0, z: 0 } },
  legLenM = null, diameterMm = 24, material = 'wire', mblN = 350000
}) {
  bridge.buildRiggingChain({ hookPos, cargo, floorY: 0 });
  const hx = cargo.L * 0.48, hz = cargo.W * 0.46, hy = cargo.H * 0.5;
  const corners = [
    { id: 'leg_0', x: hx, z: hz }, { id: 'leg_1', x: hx, z: -hz },
    { id: 'leg_2', x: -hx, z: hz }, { id: 'leg_3', x: -hx, z: -hz }
  ];
  const links = [];
  for (const c of corners) {
    const wA = bridge.localToWorld('hook_block', { x: 0, y: -0.25, z: 0 });
    const wB = bridge.localToWorld('cargo', { x: c.x, y: hy, z: c.z });
    const dist = Math.hypot(wB.x - wA.x, wB.y - wA.y, wB.z - wA.z);
    const L0 = legLenM != null ? legLenM : dist;
    links.push(coupler.registerCableLink({
      id: c.id, bodyA: 'hook_block', localAnchorA: { x: 0, y: -0.25, z: 0 },
      bodyB: 'cargo', localAnchorB: { x: c.x, y: hy, z: c.z },
      restLengthM: L0, diameterMm, material, mblN
    }));
  }
  return links;
}
