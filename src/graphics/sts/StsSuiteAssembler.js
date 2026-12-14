// @purpose: Bộ lắp ráp hợp nhất 1:1 toàn bộ 6 dòng thiết bị QC/STS từ STS.html (twin_sts, single_sts, tandem_sts, ohf, hook_beam, headblock) kèm animation mượt & dọn sạch VRAM
import * as THREE from 'three';
import {
  STS_SUITE_ISO, STS_SUITE_SPECS, STS_FLIPPER_KEYS,
  computeStsTargets, computeStsLiftingPointsLocal, computeStsTwistlockPointsLocal,
  normalizeStsFleet, normalizeStsSizeMode, resolveOhfSizeKey
} from '../../core/sts/StsSuiteSpecs.js';
import { computeStsForceChain } from '../../core/sts/StsForceChainEngine.js';
import { createStsPbrMaterialSet, setStsWeatheringIntensity, disposeStsPbrMaterialSet } from './StsPbrMaterials.js';
import { buildHeadblockAssembly } from './StsHeadblockBuilder.js';
import { buildTandemSeparatorBridge } from './StsTandemBridgeBuilder.js';
import { buildSTSSpreaderRig, applySpreaderPose } from './StsSpreaderRigBuilder.js';
import { createOhfManager } from './StsOhfBuilder.js';
import { buildCargoHookBeam } from './StsHookBeamBuilder.js';
import { disposeObject3D } from '../PerformanceOptimizer.js';

function normalizeFlippers(val) {
  if (typeof val === 'number') return { FL: val, FR: val, RL: val, RR: val };
  const src = val || {};
  return { FL: src.FL ?? 180, FR: src.FR ?? 180, RL: src.RL ?? 180, RR: src.RR ?? 180 };
}

export function createStsFleetSuite(initialConfig = {}) {
  const mats = createStsPbrMaterialSet();
  const group = new THREE.Group();
  group.name = 'SafeLift3D_STS_Fleet_Root';

  const twinSpreader = buildSTSSpreaderRig(mats, { hasTwinLift: true, tandemSide: 0, name: '01_STS_TwinLift_Spreader' });
  const singleSpreader = buildSTSSpreaderRig(mats, { hasTwinLift: false, tandemSide: 0, name: '01_STS_SingleLift_Spreader' });
  const tandemLeft = buildSTSSpreaderRig(mats, { hasTwinLift: true, tandemSide: -1, name: '01A_STS_Tandem_Spreader_Left' });
  const tandemRight = buildSTSSpreaderRig(mats, { hasTwinLift: true, tandemSide: 1, name: '01B_STS_Tandem_Spreader_Right' });
  const ohfManager = createOhfManager(mats, initialConfig.mode || '40ft');
  const cargoBeam = buildCargoHookBeam(mats);

  const headblockSingle = buildHeadblockAssembly(mats, false, { name: '00_STS_Headblock_Single', ladderSide: 1, spec: STS_SUITE_SPECS.headblock });
  const headblockTandemGroup = new THREE.Group();
  headblockTandemGroup.name = '00_STS_Tandem_Dual_Headblock_System';
  const headblockTandemLeft = buildHeadblockAssembly(mats, false, { name: '00A_STS_Tandem_Headblock_Left', ladderSide: -1, spec: STS_SUITE_SPECS.tandem_headblock });
  const headblockTandemRight = buildHeadblockAssembly(mats, false, { name: '00B_STS_Tandem_Headblock_Right', ladderSide: 1, spec: STS_SUITE_SPECS.tandem_headblock });
  const tandemBridge = buildTandemSeparatorBridge(mats);
  headblockTandemGroup.add(headblockTandemLeft, headblockTandemRight, tandemBridge.group);

  group.add(twinSpreader.root, singleSpreader.root, tandemLeft.root, tandemRight.root, ohfManager.group, cargoBeam.group, headblockSingle, headblockTandemGroup);

  const targetState = {
    fleet: normalizeStsFleet(initialConfig.fleet || 'twin_sts'),
    mode: normalizeStsSizeMode(initialConfig.mode || initialConfig.sizeFt || '40ft'),
    twinGap: Math.max(0.076, Math.min(1.600, Number(initialConfig.twinGap) || 0.400)),
    tandemGap: Math.max(0.120, Math.min(1.600, Number(initialConfig.tandemGap) || 0.400)),
    flippers: normalizeFlippers(initialConfig.flippers ?? 180),
    locked: initialConfig.locked !== false,
    landed: initialConfig.landed !== false,
    showHeadblock: initialConfig.showHeadblock !== false,
    showRopes: initialConfig.showRopes !== false,
    hookSwivel: Number(initialConfig.hookSwivel) || 0,
    hoistY: Number(initialConfig.hoistY) || 0,
    weatheringPct: Number(initialConfig.weatheringPct ?? 65)
  };

  const t0 = computeStsTargets(targetState.fleet, targetState.mode, targetState.twinGap, targetState.tandemGap);
  const live = {
    xOuter: t0.xOuter, xInner: t0.xInner, twinDropY: t0.twinDropY,
    tandemGap: targetState.tandemGap, hoistY: targetState.hoistY,
    flippers: { ...targetState.flippers },
    lockRad: targetState.locked ? Math.PI / 2 : 0,
    pinY: targetState.landed ? 0.012 : -0.018,
    hookSwivel: targetState.hookSwivel
  };

  function syncSceneFromLive() {
    const f = targetState.fleet;
    const t = computeStsTargets(f, targetState.mode, targetState.twinGap, live.tandemGap);

    twinSpreader.root.visible = (f === 'twin_sts' || f === 'ohf');
    singleSpreader.root.visible = (f === 'single_sts');
    tandemLeft.root.visible = (f === 'tandem_sts');
    tandemRight.root.visible = (f === 'tandem_sts');
    ohfManager.group.visible = (f === 'ohf');
    cargoBeam.group.visible = (f === 'hook_beam');
    headblockSingle.visible = (f === 'headblock') || (targetState.showHeadblock && f !== 'tandem_sts');
    headblockTandemGroup.visible = (f === 'tandem_sts' && targetState.showHeadblock);

    if (f === 'ohf') ohfManager.setSize(resolveOhfSizeKey(targetState.mode));
    twinSpreader.root.position.y = (f === 'ohf') ? STS_SUITE_ISO.OHF_CLEAR_H : 0.000;
    singleSpreader.root.position.y = 0.000;

    if (f === 'hook_beam') headblockSingle.position.y = STS_SUITE_ISO.HOOK_BEAM_TOP_Y - STS_SUITE_ISO.HEADBLOCK_BASE_Y;
    else if (f === 'ohf') headblockSingle.position.y = STS_SUITE_ISO.OHF_CLEAR_H;
    else headblockSingle.position.y = 0.000;
    headblockTandemGroup.position.y = 0.000;

    const sheaveAngle = live.hoistY / STS_SUITE_ISO.SHEAVE_PITCH_RADIUS;
    headblockSingle.userData.sheaves.forEach((s) => { s.rotation.z = sheaveAngle; });
    headblockTandemLeft.userData.sheaves.forEach((s) => { s.rotation.z = sheaveAngle; });
    headblockTandemRight.userData.sheaves.forEach((s) => { s.rotation.z = sheaveAngle; });

    const tandemZ = STS_SUITE_ISO.HALF_WIDTH_EXT + live.tandemGap * 0.5;
    tandemLeft.root.position.z = -tandemZ;
    tandemRight.root.position.z = tandemZ;
    headblockTandemLeft.position.z = -tandemZ;
    headblockTandemRight.position.z = tandemZ;
    tandemBridge.update(tandemZ);

    headblockSingle.userData.hoistRopesGroup.visible = targetState.showRopes;
    headblockTandemLeft.userData.hoistRopesGroup.visible = targetState.showRopes;
    headblockTandemRight.userData.hoistRopesGroup.visible = targetState.showRopes;

    const activeFlippers = f === 'ohf' ? { FL: 180, FR: 180, RL: 180, RR: 180 } : live.flippers;
    if (twinSpreader.root.visible) applySpreaderPose(twinSpreader, mats, live.xOuter, live.xInner, live.twinDropY, activeFlippers, live.lockRad, live.pinY, targetState.locked);
    if (singleSpreader.root.visible) applySpreaderPose(singleSpreader, mats, live.xOuter, live.xInner, 0.29, activeFlippers, live.lockRad, live.pinY, targetState.locked);
    if (tandemLeft.root.visible) {
      applySpreaderPose(tandemLeft, mats, live.xOuter, live.xInner, live.twinDropY, activeFlippers, live.lockRad, live.pinY, targetState.locked);
      applySpreaderPose(tandemRight, mats, live.xOuter, live.xInner, live.twinDropY, activeFlippers, live.lockRad, live.pinY, targetState.locked);
    }
    if (ohfManager.group.visible) {
      ohfManager.getTwistlocks().forEach((tl) => {
        tl.rotaryPivot.rotation.y = live.lockRad;
        if (tl.lockFlag) tl.lockFlag.material = targetState.locked ? mats.flagGreen : mats.flagRed;
      });
    }
    if (cargoBeam.group.visible) cargoBeam.hookPivot.rotation.y = THREE.MathUtils.degToRad(live.hookSwivel);

    const hbLocked = (f !== 'headblock') ? Math.PI / 2 : live.lockRad;
    headblockSingle.userData.twistlocks.forEach((tl) => { tl.rotaryPivot.rotation.y = hbLocked; });
    headblockTandemLeft.userData.twistlocks.forEach((tl) => { tl.rotaryPivot.rotation.y = Math.PI / 2; });
    headblockTandemRight.userData.twistlocks.forEach((tl) => { tl.rotaryPivot.rotation.y = Math.PI / 2; });

    const isTwinActive = t.isTwin && (f === 'twin_sts' || f === 'tandem_sts');
    mats.ledGreen.emissiveIntensity = targetState.locked ? 2.80 : 0.25;
    mats.ledRed.emissiveIntensity = !targetState.locked ? 2.80 : 0.25;
    mats.ledAmber.emissiveIntensity = targetState.landed ? 2.80 : 0.25;
    mats.ledBlue.emissiveIntensity = isTwinActive ? 2.80 : 0.25;
  }

  function applyPoseInstant() {
    const t = computeStsTargets(targetState.fleet, targetState.mode, targetState.twinGap, targetState.tandemGap);
    live.xOuter = t.xOuter; live.xInner = t.xInner; live.twinDropY = t.twinDropY;
    live.tandemGap = targetState.tandemGap; live.hoistY = targetState.hoistY;
    live.lockRad = targetState.locked ? Math.PI / 2 : 0;
    live.pinY = targetState.landed ? 0.012 : -0.018;
    live.hookSwivel = targetState.hookSwivel;
    STS_FLIPPER_KEYS.forEach((k) => { live.flippers[k] = targetState.fleet === 'ohf' ? 180 : targetState.flippers[k]; });
    syncSceneFromLive();
  }

  function setState(patch = {}, instant = false) {
    if (patch.fleet !== undefined) targetState.fleet = normalizeStsFleet(patch.fleet);
    if (patch.mode !== undefined || patch.sizeFt !== undefined) targetState.mode = normalizeStsSizeMode(patch.mode ?? patch.sizeFt);
    if (patch.twinGap !== undefined) targetState.twinGap = Math.max(0.076, Math.min(1.600, Number(patch.twinGap) || 0.400));
    if (patch.tandemGap !== undefined) targetState.tandemGap = Math.max(0.120, Math.min(1.600, Number(patch.tandemGap) || 0.400));
    if (patch.flippers !== undefined) targetState.flippers = normalizeFlippers(patch.flippers);
    if (patch.locked !== undefined) targetState.locked = Boolean(patch.locked);
    if (patch.landed !== undefined) targetState.landed = Boolean(patch.landed);
    if (patch.showHeadblock !== undefined) targetState.showHeadblock = Boolean(patch.showHeadblock);
    if (patch.showRopes !== undefined) targetState.showRopes = Boolean(patch.showRopes);
    if (patch.hookSwivel !== undefined) targetState.hookSwivel = ((Number(patch.hookSwivel) % 360) + 360) % 360;
    if (patch.hoistY !== undefined) targetState.hoistY = Math.max(0, Number(patch.hoistY) || 0);
    if (patch.weatheringPct !== undefined) {
      targetState.weatheringPct = Math.max(0, Math.min(100, Number(patch.weatheringPct) || 0));
      setStsWeatheringIntensity(mats, targetState.weatheringPct);
    }
    if (instant) applyPoseInstant();
  }

  function step(dt = 0.016) {
    const s = Math.min(1, Math.max(0.01, dt * 7.5));
    const t = computeStsTargets(targetState.fleet, targetState.mode, targetState.twinGap, targetState.tandemGap);
    live.xOuter = THREE.MathUtils.lerp(live.xOuter, t.xOuter, s);
    live.xInner = THREE.MathUtils.lerp(live.xInner, t.xInner, s);
    live.twinDropY = THREE.MathUtils.lerp(live.twinDropY, t.twinDropY, s);
    live.tandemGap = THREE.MathUtils.lerp(live.tandemGap, targetState.tandemGap, s);
    live.hoistY = THREE.MathUtils.lerp(live.hoistY, targetState.hoistY, s);
    live.lockRad = THREE.MathUtils.lerp(live.lockRad, targetState.locked ? Math.PI / 2 : 0, Math.min(1, dt * 11));
    live.pinY = THREE.MathUtils.lerp(live.pinY, targetState.landed ? 0.012 : -0.018, Math.min(1, dt * 12));
    live.hookSwivel = THREE.MathUtils.lerp(live.hookSwivel, targetState.hookSwivel, s);
    STS_FLIPPER_KEYS.forEach((k) => {
      const want = targetState.fleet === 'ohf' ? 180 : targetState.flippers[k];
      live.flippers[k] = THREE.MathUtils.lerp(live.flippers[k], want, s);
    });
    syncSceneFromLive();
  }

  function syncHoistMotion(hoistY) {
    targetState.hoistY = Math.max(0, Number(hoistY) || 0);
    live.hoistY = targetState.hoistY;
    const sheaveAngle = live.hoistY / STS_SUITE_ISO.SHEAVE_PITCH_RADIUS;
    headblockSingle.userData.sheaves.forEach((s) => { s.rotation.z = sheaveAngle; });
    headblockTandemLeft.userData.sheaves.forEach((s) => { s.rotation.z = sheaveAngle; });
    headblockTandemRight.userData.sheaves.forEach((s) => { s.rotation.z = sheaveAngle; });
  }

  function getActiveObject() {
    const f = targetState.fleet;
    if (f === 'single_sts') return singleSpreader.root;
    if (f === 'ohf') return ohfManager.group;
    if (f === 'tandem_sts') return tandemLeft.root;
    if (f === 'hook_beam') return cargoBeam.group;
    if (f === 'headblock') return headblockSingle;
    return twinSpreader.root;
  }

  function getEnvelopeMetrics() {
    const active = getActiveObject();
    group.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(active);
    const size = new THREE.Vector3();
    box.getSize(size);
    const t = computeStsTargets(targetState.fleet, targetState.mode, targetState.twinGap, live.tandemGap);
    const isoLimitL = t.isTwin ? (12.116 + t.gap) : t.extLenM;
    const cellPass = (size.z <= STS_SUITE_ISO.WIDTH_EXT + 0.003) && (size.x <= isoLimitL + 0.005);
    return { widthM: +size.z.toFixed(3), lengthM: +size.x.toFixed(3), heightM: +size.y.toFixed(3), cellPass, targets: t };
  }

  function getActiveLiftingPointsLocal(offsetY = 0) {
    return computeStsLiftingPointsLocal(targetState.fleet, live.xOuter, live.tandemGap, offsetY);
  }

  function getActiveLiftingPointsWorld() {
    group.updateMatrixWorld(true);
    return getActiveLiftingPointsLocal(0).map((p) => {
      const v = new THREE.Vector3(p.x, p.y, p.z).applyMatrix4(group.matrixWorld);
      return { ...p, world: v };
    });
  }

  function getActiveTwistlocksWorld() {
    group.updateMatrixWorld(true);
    const t = computeStsTargets(targetState.fleet, targetState.mode, targetState.twinGap, live.tandemGap);
    return computeStsTwistlockPointsLocal(targetState.fleet, t, live.tandemGap, 0).map((p) => {
      const v = new THREE.Vector3(p.x, p.y, p.z).applyMatrix4(group.matrixWorld);
      return { ...p, world: v };
    });
  }

  function getForceChainReport(cargoOpts = {}) {
    return computeStsForceChain({
      fleet: targetState.fleet, mode: targetState.mode, twinGap: targetState.twinGap,
      tandemGap: live.tandemGap, ohfSize: ohfManager.getActiveSize(),
      showHeadblock: targetState.showHeadblock, ...cargoOpts
    });
  }

  function dispose() {
    disposeObject3D(group);
    disposeStsPbrMaterialSet(mats);
  }

  setStsWeatheringIntensity(mats, targetState.weatheringPct);
  applyPoseInstant();

  return {
    group, mats, state: targetState, live,
    setState, step, applyPoseInstant, syncHoistMotion,
    setWeathering: (pct) => setState({ weatheringPct: pct }),
    getActiveTwistlocksWorld, getActiveLiftingPointsLocal, getActiveLiftingPointsWorld,
    getEnvelopeMetrics, getForceChainReport, dispose,
    parts: { twinSpreader, singleSpreader, tandemLeft, tandemRight, ohfManager, cargoBeam, headblockSingle, headblockTandemGroup, tandemBridge }
  };
}
