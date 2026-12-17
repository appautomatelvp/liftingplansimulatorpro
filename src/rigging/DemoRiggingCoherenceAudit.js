// @purpose: Bộ đo định lượng sai số tách khớp không gian thế giới (mm) của chuỗi Tai cẩu -> Ma ní -> Bẹn/Xích -> Cáp (tách giữ DemoRiggingCoherenceSync <= 210L)
import * as THREE_MOD from 'three';
import { getLiveStsCornerLocal } from './UnifiedShackleSync.js';
import { clamp, crownOff, cargoShScale, isDirectSts } from './DemoRiggingCoherenceSync.js';

let _ms = null;
const ms = (T) => _ms || (_ms = { v0: new T.Vector3(), v1: new T.Vector3(), seat: new T.Vector3(), dir: new T.Vector3() });

/** Measures world-space separation (mm) along Padeye -> Shackle Pin -> Shackle Crown -> Eye/Termination -> Rope. */
export function measureRiggingChainCoherence({
  THREE = THREE_MOD, state, phy, cargoRootGroup, spreaderRootGroup, hookAssemblyGroup,
  padEyeMeshes = [], hwMeshes = [], jointLinks = [], sling3DPool = [], attachWorld = null
} = {}) {
  const s = ms(THREE);
  hookAssemblyGroup?.updateMatrixWorld?.(true); cargoRootGroup?.updateMatrixWorld?.(true); spreaderRootGroup?.updateMatrixWorld?.(true);
  (phy?.beams || []).forEach((b) => b?.group?.updateMatrixWorld?.(true));
  let checkedCargoShackles = 0, checkedBeamShackles = 0, checkedSlings = 0;
  let maxPadeyeToPinMm = 0, maxBeamLugToPinMm = 0, maxCrownToEyeMm = 0, maxEyeToRopeMm = 0;

  if (!isDirectSts(state)) {
    for (let i = 0; i < (state?.lugs?.length || 0); i++) {
      const pe = padEyeMeshes[i], hw = hwMeshes[i];
      if (!pe?.visible || !hw?.visible) continue;
      pe.localToWorld(s.v0.set(0, Number(pe.userData?.pinCenterLocalY) || 0.120, 0));
      hw.getWorldPosition(s.v1);
      maxPadeyeToPinMm = Math.max(maxPadeyeToPinMm, s.v0.distanceTo(s.v1) * 1000);
      checkedCargoShackles++;
    }
  }
  for (const g of jointLinks || []) {
    const link = g?.userData?.jointLink;
    if (!g?.visible || !link || !attachWorld) continue;
    const cb = (phy?.cables || []).find((c) => c && c.role === link.role && c.index === link.index);
    const isStsLeg = (state?.beamType === 'container_spreader' || state?.beamType === 'sts_spreader') && link.role === 'leg';
    if (!isStsLeg && !cb) continue;
    if (isStsLeg && g.parent) g.parent.localToWorld(s.v0.copy(getLiveStsCornerLocal(state, link.index)));
    else s.v0.copy(attachWorld(link.role === 'upper' ? cb.b : cb.a));
    g.getWorldPosition(s.v1);
    maxBeamLugToPinMm = Math.max(maxBeamLugToPinMm, s.v0.distanceTo(s.v1) * 1000);
    checkedBeamShackles++;
  }
  for (const sl of sling3DPool || []) {
    const meta = sl?.drawMeta, pts = sl?.pathPoints;
    if (!sl?.group?.visible || !meta || meta.broken || !Array.isArray(pts) || pts.length < 2) continue;
    checkedSlings++;
    const cb = (phy?.cables || []).find((c) => c && c.role === meta.role && c.index === meta.index);
    const look = sl._lastLook || meta.slingType || state?.slingType || 'wire';
    const checkEnd = (eye, pin, bow, crOff, ropePt, nextPt, isHookA) => {
      if (!eye || !pin || !bow) return;
      eye.getWorldPosition(s.v0);
      if (look === 'chain') {
        const endSc = clamp(((meta.diaMm || 16) / 16) * 0.82, 0.72, 1.12), childR = 0.014 * endSc;
        s.seat.copy(isHookA && sl.masterSeatDirect ? pin : s.v1.copy(pin).addScaledVector(bow, Math.max(0, crOff - childR * 0.15)));
        maxCrownToEyeMm = Math.max(maxCrownToEyeMm, s.seat.distanceTo(s.v0) * 1000);
        if (!(isHookA && sl.masterSeatDirect)) {
          s.dir.subVectors(nextPt, s.v0).normalize();
          const tLen = Math.max(0.02, 0.087 * endSc - ((isHookA ? 0.022 : 0.0185) * endSc + childR));
          maxEyeToRopeMm = Math.max(maxEyeToRopeMm, s.v1.copy(s.v0).addScaledVector(s.dir, tLen).distanceTo(ropePt) * 1000);
        }
      } else {
        s.seat.copy(pin).addScaledVector(bow, crOff);
        maxCrownToEyeMm = Math.max(maxCrownToEyeMm, s.seat.distanceTo(s.v0) * 1000);
        maxEyeToRopeMm = Math.max(maxEyeToRopeMm, s.v0.distanceTo(ropePt) * 1000);
      }
    };
    const hwType = state?.hwType || 'bow_shackle';
    checkEnd([sl.endEyeA, sl.webEyeA, sl.grommetEyeA, sl.chainTopA].find((m) => m?.visible), sl.pinA, sl.bowAxisA, cb?.a?.kind === 'hook' ? 0 : crownOff(hwType, 1.0), pts[0], pts[Math.min(2, pts.length - 1)], cb?.a?.kind === 'hook');
    checkEnd([sl.endEyeB, sl.webEyeB, sl.grommetEyeB, sl.chainBotB].find((m) => m?.visible), sl.pinB, sl.bowAxisB, cb?.b?.kind === 'cargo' ? crownOff(hwType, cargoShScale(state, cb.b.index || 0)) : crownOff(hwType, 1.0), pts[pts.length - 1], pts[Math.max(0, pts.length - 3)], false);
  }
  return {
    checkedCargoShackles, checkedBeamShackles, checkedSlings,
    maxPadeyeToPinMm: +maxPadeyeToPinMm.toFixed(3), maxBeamLugToPinMm: +maxBeamLugToPinMm.toFixed(3),
    maxCrownToEyeMm: +maxCrownToEyeMm.toFixed(3), maxEyeToRopeMm: +maxEyeToRopeMm.toFixed(3)
  };
}
