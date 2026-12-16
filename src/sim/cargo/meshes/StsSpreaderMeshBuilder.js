// @purpose: Thay thế 100% Ngáng STS trong /app/ bằng StsSuiteAssembler 6 dòng chuẩn STS.html (0 mesh cũ, tích hợp Headblock + 8 cáp + Tandem 2 làn container + OHF #E66E00 + khóa Ma ní Pad-Eyes)
import { isStsOhfActive } from '../../../core/OhfSpecs.js';
import {
  STS_SUITE_ISO, STS_SUITE_MODES,
  computeStsTargets, normalizeStsFleet, normalizeStsSizeMode
} from '../../../core/sts/StsSuiteSpecs.js';
import { createIsoStsSpreader } from '../../../graphics/StsSpreaderIsoBuilder.js';

const CORNER_SIGNS = [[1, 1], [-1, 1], [-1, -1], [1, -1]];

function resolveActiveFleet(state) {
  if (state?.stsFleetFamily) return normalizeStsFleet(state.stsFleetFamily);
  if (isStsOhfActive(state)) return 'ohf';
  return 'twin_sts';
}

function resolveActiveMode(state, ft) {
  const onTrailer = Boolean(state?.transportMode && state.transportMode !== 'none');
  const raw = state?.stsIsoMode
    ? normalizeStsSizeMode(state.stsIsoMode)
    : (state?.stsTwinLift ? '2x20ft_cell' : normalizeStsSizeMode(ft || state?.stsSizeFt || 40));
  // ISO 668 / ISO 1161: Twin-Lift 2x20ft seated on a 40ft/45ft chassis MUST lock 76mm cell gap (12.192m outer envelope)
  if (onTrailer && (raw === '2x20ft_sep' || state?.stsTwinLift)) return '2x20ft_cell';
  return raw;
}

function buildTandemCompanionLane(THREE, targets, cargoH) {
  const grp = new THREE.Group();
  grp.name = 'Tandem_Lane2_Companion_Cargo';
  const matBody = new THREE.MeshStandardMaterial({ color: 0x135d47, metalness: 0.34, roughness: 0.56 });
  const matCast = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.72, roughness: 0.36 });
  const H = Math.max(1.2, Number(cargoH) || 2.591);
  const W = STS_SUITE_ISO.WIDTH_EXT;
  const laneZ = targets.tandemZ;

  const addBox = (len, cx) => {
    const b = new THREE.Mesh(new THREE.BoxGeometry(len, H, W), matBody);
    b.position.set(cx, -H * 0.5, laneZ);
    b.castShadow = true; b.receiveShadow = true;
    grp.add(b);
    const xOff = len * 0.5 - STS_SUITE_ISO.END_OFFSET_X;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const cc = new THREE.Mesh(new THREE.BoxGeometry(0.178, 0.118, 0.162), matCast);
      cc.position.set(cx + sx * xOff, -0.059, laneZ + sz * STS_SUITE_ISO.Z_TWISTLOCK);
      grp.add(cc);
    }
  };

  if (targets.isTwin) {
    const len20 = STS_SUITE_MODES['20ft'].extL;
    const cx = targets.gap * 0.5 + len20 * 0.5;
    addBox(len20, -cx); addBox(len20, cx);
  } else {
    addBox(STS_SUITE_MODES[targets.effMode]?.extL || 12.192, 0);
  }
  return grp;
}

function syncTandemCompanionLane(THREE, suiteGroup, fleet, targets, cargoH) {
  const prev = suiteGroup.getObjectByName('Tandem_Lane2_Companion_Cargo');
  if (prev) {
    prev.traverse((o) => {
      if (o.geometry?.dispose) o.geometry.dispose();
      if (o.material?.dispose) o.material.dispose();
    });
    suiteGroup.remove(prev);
  }
  if (fleet === 'tandem_sts') {
    suiteGroup.add(buildTandemCompanionLane(THREE, targets, cargoH));
  }
}

export function buildStsSpreaderMeshes(deps) {
  const {
    THREE, state, spreaderRootGroup,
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
    suite.setState(cfg, true);
  } else {
    const handle = createIsoStsSpreader({ ...cfg, seated: !cableHang, withHeadblock: true });
    suite = handle.suite;
  }

  const seatOffsetY = fleet === 'ohf'
    ? (STS_SUITE_ISO.APP_SEATING_OFFSET_Y - STS_SUITE_ISO.OHF_CLEAR_H)
    : STS_SUITE_ISO.APP_SEATING_OFFSET_Y;
  suite.group.position.set(0, seatOffsetY, fleet === 'tandem_sts' ? targets.tandemZ : 0);
  syncTandemCompanionLane(THREE, suite.group, fleet, targets, state?.H);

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
