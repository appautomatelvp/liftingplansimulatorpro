// @purpose: Khóa chặt tọa độ mọi ma ní (jointLinks & hwMeshes) vào đúng lỗ tai cẩu Lifting Points (Pad-Eyes) chuẩn ISO của Ngáng STS mới & Cargo, triệt tiêu 100% ma ní bay
import * as THREE from 'three';
import { STS_ISO, computeStsLiftingPointsLocal } from '../core/StsSpreaderIsoSpecs.js';
import { solveShackle1DofHingeBasis } from './ShackleHingeKinematicsSolver.js';
import { updateModularDropLinkAngles } from '../graphics/rigging/ModularBeamAndMarineCradleBuilder.js';

const _vLocal = new THREE.Vector3();
const _fastMat4 = new THREE.Matrix4();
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
export function resolveBeamLugHoleAxisLocal(THREE, beamType = 'spreader', link = null, localPos = null) {
  if (beamType === 'container_spreader' || beamType === 'sts_spreader') {
    return new THREE.Vector3(1, 0, 0);
  }
  if (beamType === 'frame' && link?.role === 'upper' && localPos) {
    const lx = Number(localPos.x) || 0, lz = Number(localPos.z) || 0;
    const v = new THREE.Vector3(-lz, 0, lx);
    if (v.lengthSq() > 1e-6) return v.normalize();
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
export function computeCoplanarShackleBasis(THREE_REF, dirWorld, holeAxisWorld, hingeOpts = null) {
  const T = THREE_REF || THREE;
  if (hingeOpts && typeof hingeOpts === 'object') {
    return solveShackle1DofHingeBasis(T, { slingPullDirWorld: dirWorld, holeAxisWorld, ...hingeOpts });
  }
  const pinAxis = new T.Vector3(holeAxisWorld ? holeAxisWorld.x : 0, holeAxisWorld ? holeAxisWorld.y : 0, holeAxisWorld ? holeAxisWorld.z : 1);
  if (pinAxis.lengthSq() < 1e-8) pinAxis.set(0, 0, 1); else pinAxis.normalize();
  const bowAxis = new T.Vector3(dirWorld ? dirWorld.x : 0, dirWorld ? dirWorld.y : 1, dirWorld ? dirWorld.z : 0);
  bowAxis.addScaledVector(pinAxis, -bowAxis.dot(pinAxis));
  if (bowAxis.lengthSq() < 1e-6) bowAxis.set(Math.abs(pinAxis.y) < 0.9 ? 0 : 1, Math.abs(pinAxis.y) < 0.9 ? 1 : 0, 0).cross(pinAxis);
  bowAxis.normalize();
  const planeNormal = new T.Vector3().crossVectors(pinAxis, bowAxis).normalize();
  const quat = new T.Quaternion().setFromRotationMatrix(_fastMat4.makeBasis(pinAxis, bowAxis, planeNormal));
  return { quat, pinAxis, bowAxis, planeNormal };
}

export function computeCoplanarShackleQuaternion(THREE_REF, dirWorld, holeAxisWorld, hingeOpts = null) {
  return computeCoplanarShackleBasis(THREE_REF, dirWorld, holeAxisWorld, hingeOpts).quat;
}

export function syncShacklesToLiveAnchors({ phy, state, hwMeshes = [], jointLinks = [], attachWorld = null, cargoRootGroup = null } = {}) {
  const isSts = state?.beamType === 'container_spreader' || state?.beamType === 'sts_spreader';

  (jointLinks || []).forEach((g) => {
    if (!g) return;
    if (!g.parent) { g.visible = false; return; }
    const link = g.userData?.jointLink;
    if (!link) return;

    const qcSpecialCustomLegs = (state?.stsFleetFamily === 'hook_beam' && state?.stsSubRigMode !== 'aux_4lug')
      || ((state?.stsFleetFamily === 'hook_beam' || state?.stsFleetFamily === 'headblock')
        && (state?.stsSubRigMode === 'ramshorn_spreader' || state?.stsSubRigMode === 'ramshorn_basket'));
    if (isSts && link.role === 'leg' && !qcSpecialCustomLegs) {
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
        if (g.parent.updateWorldMatrix) g.parent.updateWorldMatrix(true, false); else g.parent.updateMatrixWorld?.(true);
        const loc = g.parent.worldToLocal(wPt.clone());
        g.position.copy(loc);
        g.visible = true;
      } else if (c?.broken) {
        g.visible = false;
      }
    }
  });

  if (typeof window !== 'undefined' && window.SafeLiftDestructionFx?.isCrateShattered?.()) return;
  let beamHost = null;
  (jointLinks || []).forEach((g) => { if (!beamHost && g?.parent) beamHost = g.parent; });
  if (beamHost) updateModularDropLinkAngles(beamHost);

  (hwMeshes || []).forEach((sh, i) => {
    if (!sh) return;
    const lug = Array.isArray(state?.lugs) ? state.lugs[i] : null;
    if (!sh.parent || !lug) { sh.visible = false; return; }
    const dist = Math.hypot(sh.position.x - lug.x, sh.position.y - lug.y, sh.position.z - lug.z);
    if (dist > 0.35 && cargoRootGroup) {
      const nLoc = state.lugNormals?.[i];
      _vLocal.set(nLoc?.x || 0, nLoc?.y !== undefined ? nLoc.y : 1, nLoc?.z || 0);
      if (_vLocal.lengthSq() < 0.25) _vLocal.set(0, 1, 0); else _vLocal.normalize();
      const sagY = Number(phy?.cornerSag?.[i]) || 0;
      sh.position.set(lug.x + _vLocal.x * 0.12, lug.y + _vLocal.y * 0.12 - sagY, lug.z + _vLocal.z * 0.12);
    }
  });
}
