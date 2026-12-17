// @purpose: Khóa chặn xuyên 0.0mm giữa Ngáng/Dầm (Modular/Spreader/H-Beam), Cụm Móc cẩu & Ma ní với nóc hàng OOG / Container / Thành xe khi hạ thấp hoặc va lắc
import * as THREE from 'three';
import { collectActiveSolidObstaclesSI } from '../core/ConvexEdgeCableDeflectionSolver.js';
import { resolveBeamBottomHardwarePadM } from '../core/CargoTarpAndBeamObstacleHelper.js';

const _bPos = new THREE.Vector3();
const _bQuat = new THREE.Quaternion();
const _invQ = new THREE.Quaternion();
const _loc = new THREE.Vector3();
const _wPt = new THREE.Vector3();
const _normal = new THREE.Vector3();

function collectCargoAndTrailerObstacles(state, phy) {
  const all = collectActiveSolidObstaclesSI({ state, phy });
  return all.filter((o) => o && o.role !== 'beam');
}

function solvePointOutsideObb(pt, obb, rad) {
  _invQ.set(-obb.quat.x, -obb.quat.y, -obb.quat.z, obb.quat.w);
  _loc.set(pt.x - obb.center.x, pt.y - obb.center.y, pt.z - obb.center.z).applyQuaternion(_invQ);
  const hx = obb.halfExtents.x + rad, hy = obb.halfExtents.y + rad, hz = obb.halfExtents.z + rad;
  const dx = hx - Math.abs(_loc.x), dy = hy - Math.abs(_loc.y), dz = hz - Math.abs(_loc.z);
  if (dx <= 0 || dy <= 0 || dz <= 0) return null;
  let pen = dy;
  _normal.set(0, _loc.y >= 0 ? 1 : -1, 0);
  if (_loc.y >= -obb.halfExtents.y * 0.25 && dy <= Math.min(dx, dz) + 0.14) {
    pen = hy - _loc.y;
    _normal.set(0, 1, 0);
  } else if (dx <= dz) {
    pen = dx; _normal.set(_loc.x >= 0 ? 1 : -1, 0, 0);
  } else {
    pen = dz; _normal.set(0, 0, _loc.z >= 0 ? 1 : -1);
  }
  if (pen <= 0) return null;
  _invQ.set(obb.quat.x, obb.quat.y, obb.quat.z, obb.quat.w);
  _normal.applyQuaternion(_invQ).normalize();
  return { pen, nx: _normal.x, ny: _normal.y, nz: _normal.z };
}

/**
 * Enforces 0.0mm solid depenetration for a Spreader / H-Beam / Modular beam against ALL cargo OBBs
 * (including OOG wooden crates on Flat Rack / Platform) and returns roof ceiling + resting contact flag.
 */
export function enforceBeamZeroCargoPenetration(beam, { state, phy, beamPadM = 0.18, beamHalfSpanM = null } = {}) {
  if (!beam?.x || !state) return { clamped: false, roofTopY: -Infinity, resting: false };
  if (state.beamType === 'container_spreader' && (state.stsAttachMode || 'direct') !== 'cable') {
    return { clamped: false, roofTopY: -Infinity, resting: false };
  }
  const obstacles = collectCargoAndTrailerObstacles(state, phy);
  if (!obstacles.length) return { clamped: false, roofTopY: -Infinity, resting: false };

  const pad = resolveBeamBottomHardwarePadM(state, Math.max(0.08, Number(beamPadM) || 0.18));
  const span = Math.max(0.4, Number(beamHalfSpanM) || ((beam.len || beam.length || state.beamLength || state.L || 4) * 0.5));
  const isZ = beam.axis === 'z', isFrm = beam.axis === 'frame';
  _bQuat.copy(beam.q || new THREE.Quaternion());
  const axX = new THREE.Vector3(1, 0, 0).applyQuaternion(_bQuat);
  const axZ = new THREE.Vector3(0, 0, 1).applyQuaternion(_bQuat);
  const sampleOffsets = isFrm
    ? [[-span, -(state.W || 2.4) * 0.5], [span, -(state.W || 2.4) * 0.5], [span, (state.W || 2.4) * 0.5], [-span, (state.W || 2.4) * 0.5], [0, 0]]
    : (isZ ? [[0, -span], [0, -span * 0.5], [0, 0], [0, span * 0.5], [0, span]] : [[-span, 0], [-span * 0.5, 0], [0, 0], [span * 0.5, 0], [span, 0]]);

  let clamped = false;
  let maxRoofY = -Infinity;
  for (let pass = 0; pass < 2; pass++) {
    for (const [ox, oz] of sampleOffsets) {
      _wPt.copy(beam.x).addScaledVector(axX, ox).addScaledVector(axZ, oz);
      for (const obb of obstacles) {
        if (Math.abs(_wPt.x - obb.center.x) <= obb.halfExtents.x + pad && Math.abs(_wPt.z - obb.center.z) <= obb.halfExtents.z + pad) {
          maxRoofY = Math.max(maxRoofY, obb.center.y + obb.halfExtents.y + pad);
        }
        const hit = solvePointOutsideObb(_wPt, obb, pad);
        if (!hit || hit.pen <= 1e-4) continue;
        beam.x.x += hit.nx * hit.pen;
        beam.x.y += hit.ny * hit.pen;
        beam.x.z += hit.nz * hit.pen;
        if (beam.v) {
          const vn = beam.v.x * hit.nx + beam.v.y * hit.ny + beam.v.z * hit.nz;
          if (vn < 0) {
            beam.v.x -= vn * hit.nx;
            beam.v.y -= vn * hit.ny;
            beam.v.z -= vn * hit.nz;
          }
        }
        clamped = true;
      }
    }
  }
  if (Number.isFinite(maxRoofY) && beam.x.y < maxRoofY) {
    beam.x.y = maxRoofY;
    if (beam.v && beam.v.y < 0) beam.v.y = 0;
    clamped = true;
  }
  const resting = Number.isFinite(maxRoofY) && beam.x.y <= maxRoofY + 0.025;
  if (resting) beam.isRestingOnCargo = true;
  return { clamped, roofTopY: maxRoofY, resting };
}

/**
 * Computes highest obstacle surface under HookBlock + MasterLink assembly and prevents hook from sinking
 * into OOG payload roofs, container shells, or resting spreader beams (0.0mm penetration).
 */
export function enforceHookZeroCargoAndBeamPenetration({ phy, state, hookCenter, masterBottomOffset = 0.58 } = {}) {
  const hp = hookCenter || phy?.hookPos;
  if (!hp || !state || state.beamType === 'container_spreader') return { clamped: false, minHookY: -Infinity };
  const obstacles = collectCargoAndTrailerObstacles(state, phy);
  let minHookY = -Infinity;
  let clamped = false;
  const spheres = [{ dy: -0.50, r: 0.14 }, { dy: -0.24, r: 0.20 }, { dy: 0.28, r: 0.28 }];

  for (const obb of obstacles) {
    if (Math.abs(hp.x - obb.center.x) <= obb.halfExtents.x + 0.28 && Math.abs(hp.z - obb.center.z) <= obb.halfExtents.z + 0.28) {
      minHookY = Math.max(minHookY, obb.center.y + obb.halfExtents.y + masterBottomOffset + 0.02);
    }
    for (const s of spheres) {
      const hit = solvePointOutsideObb({ x: hp.x, y: hp.y + s.dy, z: hp.z }, obb, s.r);
      if (hit && hit.pen > 1e-4) {
        if (hit.ny >= 0.4) minHookY = Math.max(minHookY, hp.y + hit.pen);
        else { hp.x += hit.nx * hit.pen; hp.z += hit.nz * hit.pen; clamped = true; }
      }
    }
  }
  for (const b of phy?.beams || []) {
    if (!b?.x || b.axis === 'frame') continue;
    const halfX = (b.len || b.length || state.beamLength || state.L || 4) * 0.5 + 0.25;
    if (Math.abs(hp.x - b.x.x) <= halfX && Math.abs(hp.z - b.x.z) <= 0.45) {
      minHookY = Math.max(minHookY, b.x.y + Math.max(0.12, b.radius || 0.16) + masterBottomOffset + 0.02);
    }
  }
  if (Number.isFinite(minHookY) && hp.y < minHookY) {
    hp.y = minHookY;
    if (phy?.hookVel && phy.hookVel.y < 0) phy.hookVel.y = 0;
    clamped = true;
  }
  return { clamped, minHookY };
}

/** Ensures cargo_oog / cargo_shell OBB top elevation is accurately surfaced to cargoShellTopRaw. */
export function computeSolidCargoTopAtXZ({ x, z, state, phy } = {}) {
  const obstacles = collectCargoAndTrailerObstacles(state, phy);
  let topY = -Infinity;
  for (const obb of obstacles) {
    if (Math.abs(x - obb.center.x) <= obb.halfExtents.x + 0.04 && Math.abs(z - obb.center.z) <= obb.halfExtents.z + 0.04) {
      topY = Math.max(topY, obb.center.y + obb.halfExtents.y);
    }
  }
  return topY;
}
