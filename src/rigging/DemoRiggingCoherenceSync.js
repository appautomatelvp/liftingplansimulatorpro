// @purpose: Đồng bộ khóa khít 0.0mm cuối khung hình chuỗi [Tai cẩu -> Ma ní 1-DOF -> Bẹn/Mắt cáp -> Thân Cáp -> Móc/Dầm] trước render (0 cấp phát rác)
import * as THREE_MOD from 'three';
import { solveShackle1DofHingeBasis } from './ShackleHingeKinematicsSolver.js';
import { stabilizePadeyePinAxis } from './MechanicalBearingAndJitterGuard.js';
import { getLiveStsCornerLocal, resolveBeamLugHoleAxisLocal } from './UnifiedShackleSync.js';
import { updateModularDropLinkAngles } from '../graphics/rigging/ModularBeamAndMarineCradleBuilder.js';
import { applySlingSegmentTransform, computeWebSlingVisualSize, writeChainLinkInstanceMatrix } from './SlingPerfHelper.js';
import { computeParallelTransportChainFrames } from '../sim/rigging/pool/ChainLinkInterlockMath.js';
import { updateWebRibbonMesh } from './WebbingSlingMeshBuilder.js';
export { measureRiggingChainCoherence } from './DemoRiggingCoherenceAudit.js';

let _s = null;
const sc = (T) => _s || (_s = {
  v0: new T.Vector3(), v1: new T.Vector3(), v2: new T.Vector3(), v3: new T.Vector3(), v4: new T.Vector3(),
  v6: new T.Vector3(), pA: new T.Vector3(), pB: new T.Vector3(), dA: new T.Vector3(), dB: new T.Vector3(),
  lA: new T.Vector3(), lB: new T.Vector3(), bowA: new T.Vector3(), bowB: new T.Vector3(), nA: new T.Vector3(),
  nB: new T.Vector3(), cA: new T.Vector3(), cB: new T.Vector3(), seatA: new T.Vector3(), seatB: new T.Vector3(),
  x: new T.Vector3(), y: new T.Vector3(), z: new T.Vector3(), off: new T.Vector3(), sag: new T.Vector3(),
  upY: new T.Vector3(0, 1, 0), fbZ: new T.Vector3(0, 0, 1), fbX: new T.Vector3(1, 0, 0),
  q0: new T.Quaternion(), q1: new T.Quaternion(), q2: new T.Quaternion(), invQ: new T.Quaternion(), m4: new T.Matrix4()
});
export const clamp = (x, lo, hi) => (x < lo ? lo : (x > hi ? hi : x));
export const crownOff = (hwType = 'bow_shackle', scale = 1) => (hwType === 'wide_shackle' ? 0.174 : (hwType === 'd_shackle' ? 0.136 : 0.142)) * scale;
export const cargoShScale = (st, idx) => clamp((Number(st?.gear?.shackles?.[idx]?.jawMm) || 44) / 44, 0.45, 2.4);
export const isDirectSts = (st) => (st?.beamType === 'container_spreader' || st?.beamType === 'sts_spreader') && (st?.stsAttachMode || 'direct') !== 'cable';
const copyOrClone = (dst, src) => (dst ? dst.copy(src) : src.clone());
const updSelf = (o) => (o?.updateWorldMatrix ? o.updateWorldMatrix(true, false) : o?.updateMatrixWorld?.(true));

function orientEye(T, mesh, seat, leave, parentN, scaleXYZ, flipMat = false) {
  const s = sc(T);
  if (s.y.copy(leave).lengthSq() < 1e-8) s.y.copy(s.upY); else s.y.normalize();
  if (flipMat) {
    if (s.x.crossVectors(s.y, s.upY).lengthSq() < 1e-8) s.x.set(1, 0, 0); else s.x.normalize();
    s.z.crossVectors(s.x, s.y).normalize();
  } else {
    s.v6.copy(parentN && parentN.lengthSq() > 1e-8 ? parentN : s.fbZ).normalize();
    if (s.z.crossVectors(s.v6, s.y).lengthSq() < 1e-8) s.z.crossVectors(Math.abs(s.y.y) < 0.92 ? s.upY : s.fbX, s.y);
    s.z.normalize(); s.x.crossVectors(s.y, s.z).normalize(); s.z.crossVectors(s.x, s.y).normalize();
  }
  mesh.position.copy(seat); mesh.quaternion.setFromRotationMatrix(s.m4.makeBasis(s.x, s.y, s.z));
  if (Array.isArray(scaleXYZ)) mesh.scale.set(scaleXYZ[0], scaleXYZ[1], scaleXYZ[2]); else mesh.scale.setScalar(scaleXYZ);
  updSelf(mesh);
}

function readShackleWorld(shNode, off, pOut, bowOut, nOut, fbPin, fbBow, fbN, s) {
  if (shNode?.visible) {
    shNode.getWorldPosition(pOut).add(off); shNode.getWorldQuaternion(s.q0);
    bowOut.copy(s.upY).applyQuaternion(s.q0); nOut.copy(s.fbZ).applyQuaternion(s.q0); return true;
  }
  if (!fbPin) return false;
  pOut.copy(fbPin); bowOut.copy(fbBow || s.upY); nOut.copy(fbN || s.fbZ); return true;
}

/** Computes a continuous non-zero load-path floor (N) while cargo/beam is airborne or Demo-pretensioned. */
export function computeSustainedSlingTensionN({ cable = null, state = null, phy = null, chordM = 1, restLengthM = 1 } = {}) {
  if (!cable || cable.broken) return 0;
  const ratio = (Number(chordM) || 0) / Math.max(0.05, Number(restLengthM ?? cable.L0) || 1);
  const rawN = Math.max(0, (Number(cable.tensionT) || 0) * 9810), clr = Number(phy?.groundClearance) || 0, role = cable.role || 'leg';
  const cargoKg = Math.max(500, (Number(phy?.massBreakdown?.cargoMassT) || Number(state?.weight) || 12) * 1000);
  const beamKg = Math.max(200, (Number(phy?.massBreakdown?.beamMassT) || Number(state?.gear?.beam?.massT) || 1.2) * 1000);
  const nIntact = Math.max(1, (phy?.cables || []).filter((c) => c && !c.broken && c.role === role).length);
  let floorN = 0;
  if (role === 'upper') {
    const beamAir = clr > 0.02 || Boolean(phy?.beams?.some((b) => b && !b.isRestingOnCargo));
    if (beamAir && ratio >= 0.982) floorN = (clr > 0.025 ? cargoKg + beamKg : beamKg) * 9.81 / nIntact;
    else if ((state?.demoActive || phy?.autoHoistActive || phy?._nhomFreezeSpreader) && ratio >= 0.990) floorN = Math.max(450, (beamKg * 9.81) / nIntact);
  } else if (clr > 0.025 && ratio >= 0.982) floorN = (cargoKg * 9.81) / nIntact;
  else if ((state?.demoActive || phy?.autoHoistActive || phy?._nhomFreezeSpreader) && ratio >= 0.990) floorN = 750;
  return Math.max(rawN, floorN);
}

/** Locks the full 3D hardware chain [Padeye -> 1-DOF Shackle -> Eye/Chain End -> Rope] to 0.0mm before render. */
export function syncRiggingChainCoherence({ THREE = THREE_MOD, state, phy, cargoRootGroup = null, spreaderRootGroup = null, hookAssemblyGroup = null, padEyeMeshes = [], hwMeshes = [], jointLinks = [], sling3DPool = [], attachWorld = null } = {}) {
  if (!THREE || !state?.demoActive || !phy) return null;
  const s = sc(THREE), clr = Number(phy.groundClearance) || 0, cables = Array.isArray(phy.cables) ? phy.cables : [];
  updSelf(hookAssemblyGroup);
  if (typeof window !== 'undefined') updSelf(window._hookAssemblyB);
  updSelf(cargoRootGroup); updSelf(spreaderRootGroup);
  (phy.beams || []).forEach((b) => updSelf(b?.group));
  const stsDir = isDirectSts(state), shattered = typeof window !== 'undefined' && Boolean(window.SafeLiftDestructionFx?.isCrateShattered?.());
  const findCable = (r, i) => cables.find((c) => c && c.role === r && c.index === i) || null;
  const findSling = (r, i) => sling3DPool.find((sl) => sl?.group?.visible && sl.drawMeta && !sl.drawMeta.broken && sl.drawMeta.role === r && sl.drawMeta.index === i && (sl.drawMeta.partIndex || 0) === 0) || null;
  const solveAndMount = (sh, pinW, pullDir, holeAxis, padUp, cb, key) => {
    const chordM = pullDir.length(); if (chordM > 1e-6) pullDir.multiplyScalar(1 / chordM); else pullDir.copy(s.upY);
    const tenN = computeSustainedSlingTensionN({ cable: cb, state, phy, chordM, restLengthM: cb?.L0 || 1 });
    const isSusp = clr > 0.025 || Boolean(state.demoActive && phy.autoHoistActive && chordM >= (cb?.L0 || 1) * 0.990);
    const bas = solveShackle1DofHingeBasis(THREE, { slingPullDirWorld: pullDir, holeAxisWorld: holeAxis, padeyeUpWorld: padUp, tensionN: tenN, chordM, restLengthM: cb?.L0 || 1, clearanceM: clr, shackleKey: key, isSuspendedLoad: isSusp });
    updSelf(sh.parent); sh.parent.getWorldQuaternion(s.q1);
    sh.position.copy(sh.parent.worldToLocal(s.v4.copy(pinW)));
    sh.quaternion.copy(s.q1.invert()).multiply(bas.quat);
    if (sh.updateWorldMatrix) sh.updateWorldMatrix(false, true); else sh.updateMatrixWorld?.(true);
  };
  if (cargoRootGroup && !stsDir && !shattered && Array.isArray(state.lugs)) {
    const cQuat = phy.cargoQuat || s.q2.set(0, 0, 0, 1); s.invQ.copy(cQuat).invert();
    for (let i = 0; i < state.lugs.length; i++) {
      const pe = padEyeMeshes[i], hw = hwMeshes[i];
      if (!state.lugs[i] || !pe?.visible || !hw?.visible || !hw.parent) continue;
      pe.position.copy(state.lugs[i]).add(s.sag.set(0, -(phy.cornerSag?.[i] || 0), 0).applyQuaternion(s.invQ));
      updSelf(pe); pe.localToWorld(s.v0.set(0, Number(pe.userData?.pinCenterLocalY) || 0.120, 0));
      pe.getWorldQuaternion(s.q0); s.v1.copy(s.fbZ).applyQuaternion(s.q0).normalize();
      const nLoc = state.lugNormals?.[i]; s.v2.set(nLoc?.x || 0, nLoc?.y !== undefined ? nLoc.y : 1, nLoc?.z || 0).normalize().applyQuaternion(cQuat);
      const cbLeg = findCable('leg', i), pts = findSling('leg', i)?.pathPoints;
      if ((cbLeg?.slack || cbLeg?._kinked) && pts?.length >= 2) s.v3.subVectors(pts[pts.length - 2], s.v0);
      else if (cbLeg && attachWorld) s.v3.subVectors(attachWorld(cbLeg.a), s.v0);
      else if (pts?.length >= 2) s.v3.subVectors(pts[pts.length - 2], s.v0);
      else s.v3.copy(s.upY);
      solveAndMount(hw, s.v0, s.v3, stabilizePadeyePinAxis(THREE, `padeye_${i}`, s.v1, { clearanceM: clr, tautAlpha: Math.min(1, (cbLeg?.tensionT || 0) * 9.81) }), s.v2, cbLeg, `cargo_shackle_${i}`);
    }
  }
  let beamHost = null;
  for (let k = 0; k < jointLinks.length; k++) {
    const g = jointLinks[k], link = g?.userData?.jointLink;
    if (!g || !link || !g.parent || !g.visible) continue;
    beamHost = beamHost || g.parent;
    const isStsLeg = (state.beamType === 'container_spreader' || state.beamType === 'sts_spreader') && link.role === 'leg', cbJ = findCable(link.role, link.index);
    if (isStsLeg) g.parent.localToWorld(s.v0.copy(getLiveStsCornerLocal(state, link.index)));
    else if (cbJ && attachWorld) s.v0.copy(attachWorld(link.role === 'upper' ? cbJ.b : cbJ.a)); else continue;
    const pts = findSling(link.role, link.index)?.pathPoints;
    if ((cbJ?.slack || cbJ?._kinked) && pts?.length >= 2) s.v3.subVectors(link.role === 'upper' ? pts[pts.length - 2] : pts[1], s.v0);
    else if (cbJ && attachWorld) s.v3.subVectors(attachWorld(link.role === 'upper' ? cbJ.a : cbJ.b), s.v0);
    else if (pts?.length >= 2) s.v3.subVectors(link.role === 'upper' ? pts[pts.length - 2] : pts[1], s.v0);
    else s.v3.set(0, link.role === 'upper' ? 1 : -1, 0);
    updSelf(g.parent); g.parent.getWorldQuaternion(s.q0);
    solveAndMount(g, s.v0, s.v3, s.v1.copy(resolveBeamLugHoleAxisLocal(THREE, state.beamType, link)).applyQuaternion(s.q0).normalize(), null, cbJ, `joint_${link.role}_${link.index}`);
  }
  if (beamHost) updateModularDropLinkAngles(beamHost);
  const hwType = state.hwType || 'bow_shackle';
  for (let i = 0; i < sling3DPool.length; i++) {
    const sl = sling3DPool[i], meta = sl?.drawMeta, pts = sl?.pathPoints;
    if (!sl?.group?.visible || !meta || meta.broken || !Array.isArray(pts) || pts.length < 2) continue;
    const cb = findCable(meta.role, meta.index), look = sl._lastLook || meta.slingType || state.slingType || 'wire', N = pts.length - 1;
    const parts = Math.max(1, meta.parts || 1), diaMm = Math.max(6, meta.diaMm || (look === 'web' ? 50 : (look === 'chain' ? 16 : 20)));
    s.off.set(0, 0, 0);
    if (parts > 1 && cb && attachWorld && s.v2.subVectors(s.v1.copy(attachWorld(cb.b)), s.v0.copy(attachWorld(cb.a))).lengthSq() > 1e-6) {
      s.v2.normalize(); s.v3.crossVectors(s.v2, Math.abs(s.v2.y) < 0.94 ? s.upY : s.fbX).normalize();
      s.off.copy(s.v3).multiplyScalar(((meta.partIndex || 0) - (parts - 1) * 0.5) * Math.max(0.045, (diaMm / 1000) * 1.6));
    }
    const jA = cb?.a?.kind === 'body' ? jointLinks.find((g) => g?.visible && g.userData?.jointLink?.role === meta.role && g.userData?.jointLink?.index === meta.index) : null;
    const hwB = cb?.b?.kind === 'cargo' && !stsDir ? hwMeshes[cb.b.index || 0] : null;
    const jB = cb?.b?.kind === 'body' ? jointLinks.find((g) => g?.visible && g.userData?.jointLink?.role === 'upper' && g.userData?.jointLink?.index === meta.index) : null;
    if (!readShackleWorld(jA, s.off, s.pA, s.bowA, s.nA, sl.pinA, sl.bowAxisA, sl.parentNormalA, s)) continue;
    if (!readShackleWorld(hwB || jB, s.off, s.pB, s.bowB, s.nB, sl.pinB, sl.bowAxisB, sl.parentNormalB, s)) continue;
    const endSc = clamp((diaMm / 16) * 0.82, 0.72, 1.12), childR = 0.014 * endSc;
    const crOffA = cb?.a?.kind === 'hook' ? 0 : crownOff(hwType, 1.0);
    const crOffB = hwB?.visible ? crownOff(hwType, cargoShScale(state, cb.b.index || 0)) : (jB?.visible ? crownOff(hwType, 1.0) : 0);
    s.cA.copy(s.pA).addScaledVector(s.bowA, crOffA); s.cB.copy(s.pB).addScaledVector(s.bowB, crOffB);
    if (look === 'chain') {
      s.seatA.copy(sl.masterSeatDirect ? s.pA : s.v0.copy(s.pA).addScaledVector(s.bowA, Math.max(0, crOffA - childR * 0.15)));
      s.seatB.copy(s.pB).addScaledVector(s.bowB, Math.max(0, crOffB - childR * 0.15));
    } else { s.seatA.copy(s.cA); s.seatB.copy(s.cB); }
    const taut = !cb?.slack && !meta._kinked;
    if (taut && s.lA.subVectors(s.seatB, s.seatA).lengthSq() >= 1e-8) {
      s.lA.normalize(); s.lB.copy(s.lA).negate();
    } else {
      if (s.lA.subVectors(pts[Math.min(2, N)], s.seatA).lengthSq() < 1e-8) s.lA.subVectors(s.seatB, s.seatA);
      if (s.lA.lengthSq() < 1e-8) s.lA.set(0, -1, 0); else s.lA.normalize();
      if (s.lB.subVectors(pts[Math.max(0, N - 2)], s.seatB).lengthSq() < 1e-8) s.lB.subVectors(s.seatA, s.seatB);
      if (s.lB.lengthSq() < 1e-8) s.lB.set(0, 1, 0); else s.lB.normalize();
    }
    if (look === 'chain') {
      const pRA = cb?.a?.kind === 'hook' ? 0.022 * endSc : 0.0185 * endSc, pRB = 0.0185 * endSc;
      if (sl.masterSeatDirect) s.v2.copy(pts[0]).add(s.dA.subVectors(s.pA, sl.pinA || s.pA));
      else s.v2.copy(s.seatA).addScaledVector(s.lA, Math.max(0.02, 0.087 * endSc - (pRA + childR)));
      s.v3.copy(s.seatB).addScaledVector(s.lB, Math.max(0.02, 0.087 * endSc - (pRB + childR)));
    } else { s.v2.copy(s.cA); s.v3.copy(s.cB); }
    s.dA.subVectors(s.v2, pts[0]); s.dB.subVectors(s.v3, pts[N]);
    for (let k = 0; k <= N; k++) pts[k].addScaledVector(s.dA, 1 - k / N).addScaledVector(s.dB, k / N);
    sl.visA = copyOrClone(sl.visA, pts[0]); sl.visB = copyOrClone(sl.visB, pts[N]); sl.pinA = copyOrClone(sl.pinA, s.pA); sl.pinB = copyOrClone(sl.pinB, s.pB);
    sl.bowAxisA = copyOrClone(sl.bowAxisA, s.bowA); sl.bowAxisB = copyOrClone(sl.bowAxisB, s.bowB); sl.parentNormalA = copyOrClone(sl.parentNormalA, s.nA); sl.parentNormalB = copyOrClone(sl.parentNormalB, s.nB);
    sl.shackleDirA = copyOrClone(sl.shackleDirA, s.bowA); sl.shackleDirB = copyOrClone(sl.shackleDirB, s.bowB);
    const moved = s.dA.lengthSq() > 2.5e-9 || s.dB.lengthSq() > 2.5e-9;
    const eyeSc = clamp((diaMm / (look === 'web' ? 50 : 18)) * (meta.selected ? 1.35 : 1), 0.72, 1.45), bodyK = (Math.max(diaMm, 10) / 36) * (meta.selected ? 1.15 : 1);
    if (sl.endEyeA?.visible) orientEye(THREE, sl.endEyeA, pts[0], s.lA, s.nA, eyeSc);
    if (sl.endEyeB?.visible) orientEye(THREE, sl.endEyeB, pts[N], s.lB, s.nB, eyeSc);
    if (sl.grommetEyeA?.visible) orientEye(THREE, sl.grommetEyeA, pts[0], s.lA, s.nA, eyeSc);
    if (sl.grommetEyeB?.visible) orientEye(THREE, sl.grommetEyeB, pts[N], s.lB, s.nB, eyeSc);
    if (sl.webEyeA?.visible || sl.webEyeB?.visible) {
      const ws = computeWebSlingVisualSize(diaMm), webSc = [ws.eyeScaleX, ws.eyeScaleY, ws.eyeScaleZ];
      if (sl.webEyeA?.visible) orientEye(THREE, sl.webEyeA, pts[0], s.lA, s.nA, webSc, true);
      if (sl.webEyeB?.visible) orientEye(THREE, sl.webEyeB, pts[N], s.lB, s.nB, webSc, true);
      if (moved && sl.webRibbon?.visible) updateWebRibbonMesh(THREE, sl.webRibbon, pts, diaMm, { hasEyeA: true, hasEyeB: true, eyeInsetM: 0.128 * ws.eyeScaleY });
    }
    if (look === 'chain') {
      if (sl.chainTopA?.visible) orientEye(THREE, sl.chainTopA, s.seatA, s.lA, s.nA, endSc);
      if (sl.chainBotB?.visible) orientEye(THREE, sl.chainBotB, s.seatB, s.lB, s.nB, endSc);
      if (moved && sl.linkInstances?.count > 0) {
        const nomP = 0.048 * clamp(diaMm / 16, 0.5, 3.5), acc = [0];
        for (let k = 1; k <= N; k++) acc.push(acc[k - 1] + pts[k].distanceTo(pts[k - 1]));
        const tot = acc[N] || 1, cnt = sl.linkInstances.count, frames = computeParallelTransportChainFrames(THREE, pts, acc, tot, cnt, sl.masterCouplingNormal || s.nA, s.upY);
        for (let k = 0; k < cnt; k++) if (frames[k]) writeChainLinkInstanceMatrix(THREE, sl.linkInstances, k, frames[k].p0, frames[k].p1, frames[k].t, frames[k].normal, clamp(diaMm / 16, 0.5, 3.5), (tot / cnt) / nomP, s.upY);
        sl.linkInstances.instanceMatrix.needsUpdate = true;
      }
    } else if (moved && !sl.webRibbon?.visible) {
      for (let k = 0; k < N; k++) {
        const seg = sl.segments?.[k]; if (!seg?.visible) continue;
        const tip = ((k === 0 || k === N - 1) && (sl.endEyeA?.visible || sl.grommetEyeA?.visible)) ? 0.022 * Math.max(1, bodyK) : 0;
        applySlingSegmentTransform(THREE, seg, pts[k], pts[k + 1], s.upY, look, Math.max(0.001, pts[k].distanceTo(pts[k + 1])) + tip + (k > 0 && k < N - 1 ? 0.018 * bodyK : 0.004), diaMm, cb?.tensionT || 0, cb?.swlT || 15, k, N, bodyK, null);
      }
    }
  }
  return { synced: true };
}
