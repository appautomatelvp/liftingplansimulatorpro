// @purpose: Khóa chặt tọa độ mọi ma ní (jointLinks & hwMeshes) vào đúng lỗ tai cẩu Lifting Points (Pad-Eyes) chuẩn ISO của Ngáng STS mới & Cargo, triệt tiêu 100% ma ní bay
import * as THREE from 'three';
import { STS_ISO, computeStsLiftingPointsLocal } from '../core/StsSpreaderIsoSpecs.js';

const _vLocal = new THREE.Vector3();
const STS_CORNER_SIGNS = [[1, 1], [-1, 1], [-1, -1], [1, -1]];

export function getLiveStsCornerLocal(state, index) {
  const [sx, sz] = STS_CORNER_SIGNS[Math.abs(Number(index) || 0) % 4];
  const rawPts = Array.isArray(state?.stsLiftingPointsLocal) && state.stsLiftingPointsLocal.length >= 4
    ? state.stsLiftingPointsLocal
    : computeStsLiftingPointsLocal(
      {
        fleet: state?.stsFleetFamily || (state?.stsAttachMode === 'ohf' ? 'ohf' : 'twin_sts'),
        mode: state?.stsIsoMode || (state?.stsTwinLift ? '2x20ft_cell' : (state?.stsSizeFt || 40)),
        tandemGap: state?.stsTandemGapM,
        hasTwinLift: true
      },
      STS_ISO.APP_SEATING_OFFSET_Y
    );
  const pts = rawPts.filter((p) => p.role !== 'ramshorn');
  const hit = pts.find((p) => p.xSide === sx && p.zSide === sz) || pts[0];
  return _vLocal.set(hit.x, hit.y, hit.z);
}

/**
 * Guarantees ZERO floating shackles (jointLinks & hwMeshes) after cable cuts or Spreader resize (40ft <-> 20ft):
 * pins every shackle directly to its live Spreader/Cargo lug anchor or drops/hides detached free shackles.
 */
/** Resolves the local lug-hole axis (perpendicular to steel lug plate) in spreaderRootGroup coordinates. */
export function resolveBeamLugHoleAxisLocal(THREE, beamType = 'spreader', link = null) {
  if (beamType === 'container_spreader' || beamType === 'sts_spreader') {
    return new THREE.Vector3(1, 0, 0);
  }
  if ((beamType === 'spreader' || beamType === 'lifting_beam' || beamType === 'frame') && link?.role === 'leg') {
    return new THREE.Vector3(1, 0, 0);
  }
  return new THREE.Vector3(0, 0, 1);
}

/**
 * Aligns a Bow/Dee shackle (pin along local +X, bow crown along local +Y, bow normal along local +Z)
 * COPLANAR with a steel lug plate so the U-bow faces the pull line cleanly (0 deg lug skew).
 */
export function computeCoplanarShackleBasis(THREE, dirWorld, holeAxisWorld) {
  const xAxis = holeAxisWorld.clone();
  if (xAxis.lengthSq() < 1e-8) xAxis.set(0, 0, 1);
  else xAxis.normalize();

  const d = dirWorld.clone();
  if (d.lengthSq() < 1e-8) d.set(0, 1, 0);
  else d.normalize();

  const yAxis = d.sub(xAxis.clone().multiplyScalar(d.dot(xAxis)));
  if (yAxis.lengthSq() < 1e-6) {
    const fb = Math.abs(xAxis.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0);
    yAxis.crossVectors(fb, xAxis);
  }
  yAxis.normalize();
  const zAxis = new THREE.Vector3().crossVectors(xAxis, yAxis).normalize();
  const quat = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(xAxis, yAxis, zAxis));
  return { quat, pinAxis: xAxis, bowAxis: yAxis, planeNormal: zAxis };
}

export function computeCoplanarShackleQuaternion(THREE, dirWorld, holeAxisWorld) {
  return computeCoplanarShackleBasis(THREE, dirWorld, holeAxisWorld).quat;
}

export function syncShacklesToLiveAnchors({ phy, state, hwMeshes = [], jointLinks = [], attachWorld = null, cargoRootGroup = null } = {}) {
  const isSts = state?.beamType === 'container_spreader' || state?.beamType === 'sts_spreader';
  const beamHalfLimitX = isSts
    ? (Math.abs(getLiveStsCornerLocal(state, 0).x) + 0.08)
    : (Number(state?.gear?.beam?.lengthM) > 0.5 ? Number(state.gear.beam.lengthM) * 0.5 + 0.15 : null);

  (jointLinks || []).forEach((g) => {
    if (!g) return;
    if (!g.parent) { g.visible = false; return; }
    const link = g.userData?.jointLink;
    if (!link) return;

    if (isSts && link.role === 'leg') {
      const loc = getLiveStsCornerLocal(state, link.index);
      g.position.set(loc.x, loc.y, loc.z);
      g.visible = true;
      const c = (phy?.cables || []).find((k) => k?.role === 'leg' && k.index === link.index);
      if (c?.a?.local && (Math.abs(c.a.local.x - loc.x) > 0.004 || Math.abs(c.a.local.y - loc.y) > 0.004 || Math.abs(c.a.local.z - loc.z) > 0.004)) {
        c.a.local.set(loc.x, loc.y, loc.z);
      }
      return;
    }

    if (typeof attachWorld === 'function' && Array.isArray(phy?.cables)) {
      const c = phy.cables.find((k) => k && k.role === link.role && k.index === link.index);
      const end = c ? (link.role === 'upper' ? c.b : c.a) : null;
      const wPt = end ? attachWorld(end) : null;
      if (wPt && Number.isFinite(wPt.x)) {
        g.parent.updateMatrixWorld?.(true);
        const loc = g.parent.worldToLocal(wPt.clone());
        if (beamHalfLimitX && Math.abs(loc.x) > beamHalfLimitX) loc.x = Math.sign(loc.x) * beamHalfLimitX;
        g.position.copy(loc);
        g.visible = true;
      } else if (c?.broken) {
        g.visible = false;
      }
    }
  });

  if (typeof window !== 'undefined' && window.SafeLiftDestructionFx?.isCrateShattered?.()) return;
  (hwMeshes || []).forEach((sh, i) => {
    if (!sh) return;
    const lug = Array.isArray(state?.lugs) ? state.lugs[i] : null;
    if (!sh.parent || !lug) { sh.visible = false; return; }
    const dist = Math.hypot(sh.position.x - lug.x, sh.position.y - lug.y, sh.position.z - lug.z);
    if (dist > 0.35 && cargoRootGroup) sh.position.set(lug.x, lug.y + 0.10, lug.z);
  });
}
