// @purpose: Thay thế 100% Ngáng STS trong /app/ bằng StsSuiteAssembler 6 dòng chuẩn STS.html (0 mesh cũ, tích hợp Headblock + 8 cáp + Tandem 2 làn container + OHF #E66E00 + khóa Ma ní Pad-Eyes)
import { isStsOhfActive } from '../../../core/OhfSpecs.js';
import {
  STS_SUITE_ISO,
  computeStsTargets, normalizeStsFleet, normalizeStsSizeMode
} from '../../../core/sts/StsSuiteSpecs.js';
import { createIsoStsSpreader } from '../../../graphics/StsSpreaderIsoBuilder.js';
import { syncTandemCompanionCargo } from '../../../graphics/sts/TandemCompanionContainerHelper.js';

const CORNER_SIGNS = [[1, 1], [-1, 1], [-1, -1], [1, -1]];

function resolveActiveFleet(state) {
  if (state?.stsFleetFamily) return normalizeStsFleet(state.stsFleetFamily);
  if (isStsOhfActive(state)) return 'ohf';
  return 'twin_sts';
}

function inferCargoSizeFt(state, ft) {
  const len = Number(state?.L);
  if (Number.isFinite(len) && len > 1.0) {
    if (len < 7.8) return 20;
    if (len > 13.0) return 45;
    if (len > 8.5 && len < 10.5) return 30;
    return 40;
  }
  return Number(ft) || Number(state?.stsSizeFt) || 40;
}

function resolveActiveMode(state, ft) {
  const onTrailer = Boolean(state?.transportMode && state.transportMode !== 'none');
  const cargoFt = inferCargoSizeFt(state, ft);
  const explicitIso = typeof state?.stsIsoMode === 'string' ? state.stsIsoMode : '';
  const lockedTwinMode = state?.stsTwinLift || explicitIso.startsWith('2x20ft');
  let raw;
  if (lockedTwinMode) {
    raw = normalizeStsSizeMode(explicitIso || '2x20ft_cell');
  } else if (state?.isoCode || Number.isFinite(Number(state?.L))) {
    raw = normalizeStsSizeMode(cargoFt);
  } else {
    raw = explicitIso ? normalizeStsSizeMode(explicitIso) : normalizeStsSizeMode(ft || state?.stsSizeFt || 40);
  }
  // ISO 668 / ISO 1161: Twin-Lift 2x20ft seated on a 40ft/45ft chassis MUST lock 76mm cell gap (12.192m outer envelope)
  if (onTrailer && (raw === '2x20ft_sep' || state?.stsTwinLift)) return '2x20ft_cell';
  return raw;
}

export function buildStsSpreaderMeshes(deps) {
  const {
    THREE, state, spreaderRootGroup, cargoRootGroup = null,
    resolveStsFitToCargo, isStsDirectAttach,
    addPickMark, addJointShackle
  } = deps;

  const fit = resolveStsFitToCargo();
  const { halfX, halfZ, ft } = fit;
  const fleet = resolveActiveFleet(state);
  const isoMode = resolveActiveMode(state, ft);
  const onTrailer = Boolean(state?.transportMode && state.transportMode !== 'none');
  const twinGap = onTrailer ? 0.076 : Math.max(0.076, Math.min(1.600, Number(state?.stsTwinGapM) || 0.400));
  const tandemGap = Math.max(0.120, Math.min(1.600, Number(state?.stsTandemGapM) || 0.400));
  const targets = computeStsTargets(fleet, isoMode, twinGap, tandemGap);

  const cableHang = fleet === 'hook_beam' || fleet === 'headblock'
    || (typeof isStsDirectAttach === 'function' ? !isStsDirectAttach() : (state.stsAttachMode || 'direct') === 'cable');
  const flippersDown = state.stsFlippersDown === true;
  const locked = state.stsTwistlocksLocked !== false;
  const cfg = {
    fleet,
    mode: targets.effMode,
    twinGap,
    tandemGap,
    locked,
    landed: !cableHang,
    showHeadblock: true,
    showRopes: !cableHang,
    hookSwivel: Number(state?.stsHookSwivelDeg) || 0,
    weatheringPct: Number(state?.stsWeatheringPct ?? 65),
    flippers: flippersDown ? 0 : 180
  };

  let suite = spreaderRootGroup.userData?.stsSuiteHandle || null;
  if (suite && suite.group && !suite._disposed) {
    const structureChanged = suite.state.fleet !== cfg.fleet || suite.state.mode !== cfg.mode;
    suite.setState(cfg, structureChanged);
    if (!structureChanged && typeof window !== 'undefined') window.sceneRenderer?.requestWakeRender?.(65);
  } else {
    const handle = createIsoStsSpreader({ ...cfg, seated: !cableHang, withHeadblock: true });
    suite = handle.suite;
  }

  const seatOffsetY = fleet === 'ohf'
    ? (STS_SUITE_ISO.APP_SEATING_OFFSET_Y - STS_SUITE_ISO.OHF_CLEAR_H)
    : STS_SUITE_ISO.APP_SEATING_OFFSET_Y;
  suite.group.position.set(0, seatOffsetY, fleet === 'tandem_sts' ? targets.tandemZ : 0);
  const resolvedCargoRoot = cargoRootGroup || (typeof window !== 'undefined' ? window.cargoRootGroup : null);
  syncTandemCompanionCargo({ THREE, state, suiteGroup: suite.group, cargoRootGroup: resolvedCargoRoot, fleet, targets });

  suite.group.traverse((o) => {
    if (!o.isMesh) return;
    o.frustumCulled = false;
    if (o.userData.memberId === 'spreader_main') return;
    o.userData.gearKind = 'member';
    o.userData.memberId = 'spreader_main';
    o.userData.memberBody = true;
  });
  if (suite.group.parent !== spreaderRootGroup) spreaderRootGroup.add(suite.group);

  const rawLugs = suite.getActiveLiftingPointsLocal(seatOffsetY);
  const cornerLugs = fleet === 'hook_beam'
    ? rawLugs.filter((p) => p.role === 'aux_lug')
    : (fleet === 'tandem_sts' ? rawLugs.filter((p) => p.lane === 0) : rawLugs);
  const lugsLocal = cornerLugs.map((p) => (fleet === 'tandem_sts' ? { ...p, z: +(p.z + targets.tandemZ).toFixed(4) } : p));

  if (state.gear?.beam) {
    state.gear.beam.lengthM = +(targets.xOuter * 2).toFixed(4);
    state.gear.beam.widthM = +(STS_SUITE_ISO.Z_TWISTLOCK * 2).toFixed(4);
    state.gear.beam.weightT = targets.tareT;
    state.gear.beam.swlT = targets.swlT;
  }
  state.stsFleetFamily = fleet;
  state.stsIsoMode = targets.effMode;
  state.stsFleetTareT = targets.tareT;
  state.stsFleetSwlT = targets.swlT;
  state.stsLiftingPointsLocal = lugsLocal;

  spreaderRootGroup.userData.stsSuiteHandle = suite;
  spreaderRootGroup.userData.isoStsHandle = suite;
  spreaderRootGroup.userData.stsFleetFamily = fleet;
  spreaderRootGroup.userData.stsIsoMode = targets.effMode;
  spreaderRootGroup.userData.stsTareT = targets.tareT;
  spreaderRootGroup.userData.stsSwlT = targets.swlT;
  spreaderRootGroup.userData.liftingPointsLocal = lugsLocal;

  const hangX = cableHang ? (fit.cargoHalfX != null ? fit.cargoHalfX : halfX) : targets.xOuter;
  const hangZ = cableHang ? (fit.cargoHalfZ != null ? fit.cargoHalfZ : halfZ) : STS_SUITE_ISO.Z_TWISTLOCK;
  addPickMark(hangX, 0, hangZ, 'corner0');
  addPickMark(-hangX, 0, hangZ, 'corner1');
  addPickMark(-hangX, 0, -hangZ, 'corner2');
  addPickMark(hangX, 0, -hangZ, 'corner3');

  if (cableHang && lugsLocal.length >= 4) {
    CORNER_SIGNS.forEach(([sx, sz], idx) => {
      const pt = lugsLocal.find((p) => p.xSide === sx && p.zSide === sz) || lugsLocal[idx];
      addJointShackle(pt.x, pt.y, pt.z, 'spreader_main', { role: 'leg', index: idx });
    });
  }
  if (typeof window !== 'undefined' && state?.transportMode && state.transportMode !== 'none') {
    window.__SAFELIFT_TWISTLOCK_INTERLOCK__?.visuals?.refreshForCargoMode?.({ THREE, scene: window.sceneRenderer?.scene, state });
  }
}
