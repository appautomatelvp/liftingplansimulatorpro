// @purpose: Thay thế 100% Ngáng STS Spreader trong /app/ bằng lõi createIsoStsSpreader() port từ STS.html (khớp gù <=3mm, OHF +2.0m & khóa Ma ní đúng 4 tai cẩu Pad-Eyes)
import { isStsOhfActive } from '../../../core/OhfSpecs.js';
import { STS_ISO, normalizeStsIsoMode, resolveStsIsoTargets } from '../../../core/StsSpreaderIsoSpecs.js';
import { mountOhfFrameUnderSts } from '../../../graphics/OhfFrameLoader.js';
import { createIsoStsSpreader } from '../../../graphics/StsSpreaderIsoBuilder.js';

const CORNER_SIGNS = [[1, 1], [-1, 1], [-1, -1], [1, -1]];

function resolveActiveIsoMode(state, ft) {
  if (state?.stsIsoMode) return normalizeStsIsoMode(state.stsIsoMode);
  if (state?.stsTwinLift) return '2x20ft_cell';
  return normalizeStsIsoMode(ft || state?.stsSizeFt || 40);
}

export function buildStsSpreaderMeshes(deps) {
  const {
    THREE, state, spreaderRootGroup,
    resolveStsFitToCargo, isStsDirectAttach,
    addPickMark, addJointShackle
  } = deps;

  const fit = resolveStsFitToCargo();
  const { halfX, halfZ, ft } = fit;
  const isoMode = resolveActiveIsoMode(state, ft);
  const targets = resolveStsIsoTargets({ mode: isoMode, hasTwinLift: true });

  if (spreaderRootGroup.userData?.isoStsHandle) {
    try { spreaderRootGroup.userData.isoStsHandle.dispose(); } catch (_) {}
    spreaderRootGroup.userData.isoStsHandle = null;
  }

  const flippersDown = state.stsFlippersDown === true;
  const locked = state.stsTwistlocksLocked !== false;
  const stsHandle = createIsoStsSpreader({
    mode: isoMode,
    hasTwinLift: true,
    locked,
    seated: (state.stsAttachMode || 'direct') !== 'cable',
    withHeadblock: false,
    highlightLiftingPoints: (state.stsAttachMode || 'direct') === 'cable',
    flippers: flippersDown ? 0 : 180
  });
  stsHandle.group.position.y = STS_ISO.APP_SEATING_OFFSET_Y;
  stsHandle.group.traverse((o) => {
    if (!o.isMesh) return;
    o.userData.gearKind = 'member';
    o.userData.memberId = 'spreader_main';
    o.userData.memberBody = true;
  });
  spreaderRootGroup.add(stsHandle.group);

  const lugsLocal = stsHandle.getLiftingPointsLocal(STS_ISO.APP_SEATING_OFFSET_Y);
  const targetSpanX = +(targets.xOuter * 2).toFixed(4);
  const targetSpanZ = +(STS_ISO.Z_TWISTLOCK * 2).toFixed(4);

  if (state.gear && state.gear.beam) {
    state.gear.beam.lengthM = targetSpanX;
    state.gear.beam.widthM = targetSpanZ;
    state.gear.beam.weightT = targets.tareT;
    state.gear.beam.swlT = targets.swlT;
  }
  state.stsIsoMode = targets.effMode;
  state.stsFleetTareT = targets.tareT;
  state.stsFleetSwlT = targets.swlT;
  state.stsLiftingPointsLocal = lugsLocal;

  spreaderRootGroup.userData.isoStsHandle = stsHandle;
  spreaderRootGroup.userData.stsIsoMode = targets.effMode;
  spreaderRootGroup.userData.stsTareT = targets.tareT;
  spreaderRootGroup.userData.stsSwlT = targets.swlT;
  spreaderRootGroup.userData.liftingPointsLocal = lugsLocal;

  if (isStsOhfActive(state)) {
    mountOhfFrameUnderSts({ THREE, spreaderRootGroup, ft: targets.sizeFt, stsUndersideY: STS_ISO.APP_SEATING_OFFSET_Y });
  }

  const cableHang = typeof isStsDirectAttach === 'function'
    ? !isStsDirectAttach()
    : (state.stsAttachMode || 'direct') === 'cable';
  const useHalfX = targets.xOuter;
  const useHalfZ = STS_ISO.Z_TWISTLOCK;
  const hangX = cableHang ? (fit.cargoHalfX != null ? fit.cargoHalfX : halfX) : useHalfX;
  const hangZ = cableHang ? (fit.cargoHalfZ != null ? fit.cargoHalfZ : halfZ) : useHalfZ;

  addPickMark(hangX, 0, hangZ, 'corner0');
  addPickMark(-hangX, 0, hangZ, 'corner1');
  addPickMark(-hangX, 0, -hangZ, 'corner2');
  addPickMark(hangX, 0, -hangZ, 'corner3');

  if (cableHang) {
    CORNER_SIGNS.forEach(([sx, sz], idx) => {
      const pt = lugsLocal.find((p) => p.xSide === sx && p.zSide === sz) || lugsLocal[idx];
      addJointShackle(pt.x, pt.y, pt.z, 'spreader_main', { role: 'leg', index: idx });
    });
  }
}
