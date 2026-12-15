// @purpose: Bộ lắp ráp hợp nhất 6 dòng QC/STS tối ưu 60 FPS (Lazy Per-Family Build, Dirty-Flag bounds, shadowCasters<=85, Singleton PBR an toàn VRAM)
import * as THREE from 'three';
import {
  STS_SUITE_ISO, STS_SUITE_MODES, STS_FLIPPER_KEYS,
  computeStsTargets, computeStsLiftingPointsLocal, computeStsTwistlockPointsLocal,
  normalizeStsFleet, normalizeStsSizeMode, resolveOhfSizeKey
} from '../../core/sts/StsSuiteSpecs.js';
import { computeStsForceChain } from '../../core/sts/StsForceChainEngine.js';
import { createStsPbrMaterialSet, setStsWeatheringIntensity, disposeStsPbrMaterialSet } from './StsPbrMaterials.js';
import { applySpreaderPose } from './StsSpreaderRigBuilder.js';
import {
  ensureStsFamilyBuilt, measureTrueWorldBounds,
  countVisibleShadowCasters, disposeStsGroupKeepSharedMats
} from './StsSuiteLazyFactory.js';

function normalizeFlippers(val) {
  if (typeof val === 'number') return { FL: val, FR: val, RL: val, RR: val };
  const s = val || {};
  return { FL: s.FL ?? 180, FR: s.FR ?? 180, RL: s.RL ?? 180, RR: s.RR ?? 180 };
}

export function createStsFleetSuite(initialConfig = {}) {
  const mats = createStsPbrMaterialSet();
  const group = new THREE.Group();
  group.name = 'SafeLift3D_STS_Fleet_Root';

  const parts = {
    twinSpreader: null, singleSpreader: null, tandemLeft: null, tandemRight: null,
    ohfManager: null, cargoBeam: null, headblockSingle: null,
    headblockTandemGroup: null, headblockTandemLeft: null, headblockTandemRight: null, tandemBridge: null
  };
  const builtFamilies = new Set();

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
  let envCache = { key: '', value: null };

  function syncSceneFromLive() {
    const f = targetState.fleet;
    ensureStsFamilyBuilt(parts, builtFamilies, group, mats, f, targetState.showHeadblock, targetState.mode);
    const t = computeStsTargets(f, targetState.mode, targetState.twinGap, live.tandemGap);

    if (parts.twinSpreader) parts.twinSpreader.root.visible = (f === 'twin_sts' || f === 'ohf');
    if (parts.singleSpreader) parts.singleSpreader.root.visible = (f === 'single_sts');
    if (parts.tandemLeft) parts.tandemLeft.root.visible = (f === 'tandem_sts');
    if (parts.tandemRight) parts.tandemRight.root.visible = (f === 'tandem_sts');
    if (parts.ohfManager) parts.ohfManager.group.visible = (f === 'ohf');
    if (parts.cargoBeam) parts.cargoBeam.group.visible = (f === 'hook_beam');
    if (parts.headblockSingle) parts.headblockSingle.visible = (f === 'headblock') || (targetState.showHeadblock && f !== 'tandem_sts');
    if (parts.headblockTandemGroup) parts.headblockTandemGroup.visible = (f === 'tandem_sts' && targetState.showHeadblock);

    if (f === 'ohf' && parts.ohfManager) parts.ohfManager.setSize(resolveOhfSizeKey(targetState.mode));
    if (parts.twinSpreader) parts.twinSpreader.root.position.y = (f === 'ohf') ? STS_SUITE_ISO.OHF_CLEAR_H : 0.000;
    if (parts.singleSpreader) parts.singleSpreader.root.position.y = 0.000;
    if (parts.headblockSingle) {
      parts.headblockSingle.position.y = f === 'hook_beam' ? (STS_SUITE_ISO.HOOK_BEAM_TOP_Y - STS_SUITE_ISO.HEADBLOCK_BASE_Y) : (f === 'ohf' ? STS_SUITE_ISO.OHF_CLEAR_H : 0.000);
    }

    const sheaveAngle = live.hoistY / STS_SUITE_ISO.SHEAVE_PITCH_RADIUS;
    [parts.headblockSingle, parts.headblockTandemLeft, parts.headblockTandemRight].forEach((hb) => {
      if (!hb) return;
      hb.userData.sheaves.forEach((s) => { s.rotation.z = sheaveAngle; });
      hb.userData.hoistRopesGroup.visible = targetState.showRopes;
    });

    if (f === 'tandem_sts' && parts.tandemLeft) {
      const tandemZ = STS_SUITE_ISO.HALF_WIDTH_EXT + live.tandemGap * 0.5;
      parts.tandemLeft.root.position.z = -tandemZ; parts.tandemRight.root.position.z = tandemZ;
      if (parts.headblockTandemLeft) {
        parts.headblockTandemLeft.position.z = -tandemZ; parts.headblockTandemRight.position.z = tandemZ;
        parts.tandemBridge.update(tandemZ);
      }
    }

    const activeFlippers = f === 'ohf' ? { FL: 180, FR: 180, RL: 180, RR: 180 } : live.flippers;
    if (parts.twinSpreader?.root.visible) applySpreaderPose(parts.twinSpreader, mats, live.xOuter, live.xInner, live.twinDropY, activeFlippers, live.lockRad, live.pinY, targetState.locked);
    if (parts.singleSpreader?.root.visible) applySpreaderPose(parts.singleSpreader, mats, live.xOuter, live.xInner, 0.29, activeFlippers, live.lockRad, live.pinY, targetState.locked);
    if (parts.tandemLeft?.root.visible) {
      applySpreaderPose(parts.tandemLeft, mats, live.xOuter, live.xInner, live.twinDropY, activeFlippers, live.lockRad, live.pinY, targetState.locked);
      applySpreaderPose(parts.tandemRight, mats, live.xOuter, live.xInner, live.twinDropY, activeFlippers, live.lockRad, live.pinY, targetState.locked);
    }
    if (parts.ohfManager?.group.visible) {
      parts.ohfManager.getTwistlocks().forEach((tl) => {
        tl.rotaryPivot.rotation.y = live.lockRad;
        if (tl.lockFlag) tl.lockFlag.material = targetState.locked ? mats.flagGreen : mats.flagRed;
      });
    }
    if (parts.cargoBeam?.group.visible) parts.cargoBeam.hookPivot.rotation.y = THREE.MathUtils.degToRad(live.hookSwivel);

    const hbLocked = (f !== 'headblock') ? Math.PI / 2 : live.lockRad;
    parts.headblockSingle?.userData.twistlocks.forEach((tl) => { tl.rotaryPivot.rotation.y = hbLocked; });
    parts.headblockTandemLeft?.userData.twistlocks.forEach((tl) => { tl.rotaryPivot.rotation.y = Math.PI / 2; });
    parts.headblockTandemRight?.userData.twistlocks.forEach((tl) => { tl.rotaryPivot.rotation.y = Math.PI / 2; });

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
    envCache.key = '';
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

  function poseSignature() {
    return `${live.xOuter.toFixed(4)}|${live.xInner.toFixed(4)}|${live.twinDropY.toFixed(4)}|${live.tandemGap.toFixed(4)}|${live.hoistY.toFixed(4)}|${live.lockRad.toFixed(4)}|${live.hookSwivel.toFixed(2)}|${STS_FLIPPER_KEYS.map((k) => live.flippers[k].toFixed(2)).join(',')}`;
  }

  function step(dt = 0.016) {
    const s = Math.min(1, Math.max(0.01, dt * 7.5));
    const t = computeStsTargets(targetState.fleet, targetState.mode, targetState.twinGap, targetState.tandemGap);
    const prev = poseSignature();
    live.xOuter = THREE.MathUtils.lerp(live.xOuter, t.xOuter, s);
    live.xInner = THREE.MathUtils.lerp(live.xInner, t.xInner, s);
    live.twinDropY = THREE.MathUtils.lerp(live.twinDropY, t.twinDropY, s);
    live.tandemGap = THREE.MathUtils.lerp(live.tandemGap, targetState.tandemGap, s);
    live.hoistY = THREE.MathUtils.lerp(live.hoistY, targetState.hoistY, s);
    live.lockRad = THREE.MathUtils.lerp(live.lockRad, targetState.locked ? Math.PI / 2 : 0, Math.min(1, dt * 11));
    live.pinY = THREE.MathUtils.lerp(live.pinY, targetState.landed ? 0.012 : -0.018, Math.min(1, dt * 12));
    live.hookSwivel = THREE.MathUtils.lerp(live.hookSwivel, targetState.hookSwivel, s);
    STS_FLIPPER_KEYS.forEach((k) => { live.flippers[k] = THREE.MathUtils.lerp(live.flippers[k], targetState.fleet === 'ohf' ? 180 : targetState.flippers[k], s); });
    syncSceneFromLive();
    return prev !== poseSignature();
  }

  function syncHoistMotion(hoistY) {
    targetState.hoistY = Math.max(0, Number(hoistY) || 0);
    live.hoistY = targetState.hoistY;
    const ang = live.hoistY / STS_SUITE_ISO.SHEAVE_PITCH_RADIUS;
    [parts.headblockSingle, parts.headblockTandemLeft, parts.headblockTandemRight].forEach((hb) => hb?.userData.sheaves.forEach((s) => { s.rotation.z = ang; }));
  }

  function getEnvelopeMetrics() {
    const f = targetState.fleet;
    const fKey = STS_FLIPPER_KEYS.map((k) => Math.round(live.flippers[k])).join(',');
    const key = `${f}|${targetState.mode}|${live.xOuter.toFixed(3)}|${live.tandemGap.toFixed(3)}|${fKey}`;
    if (envCache.key === key && envCache.value) return envCache.value;
    ensureStsFamilyBuilt(parts, builtFamilies, group, mats, f, targetState.showHeadblock, targetState.mode);
    const active = f === 'single_sts' ? parts.singleSpreader.root : (f === 'ohf' ? parts.ohfManager.group : (f === 'tandem_sts' ? parts.tandemLeft.root : (f === 'hook_beam' ? parts.cargoBeam.group : (f === 'headblock' ? parts.headblockSingle : parts.twinSpreader.root))));
    const size = new THREE.Vector3();
    measureTrueWorldBounds(active).getSize(size);
    const t = computeStsTargets(f, targetState.mode, targetState.twinGap, live.tandemGap);
    const isoLimitL = t.isTwin ? (12.116 + t.gap) : (STS_SUITE_MODES[t.effMode]?.extL || t.extLenM);
    const cellPass = (size.z <= STS_SUITE_ISO.WIDTH_EXT + 0.003) && (size.x <= isoLimitL + 0.005);
    envCache = { key, value: { widthM: +size.z.toFixed(3), lengthM: +size.x.toFixed(3), heightM: +size.y.toFixed(3), cellPass, targets: t } };
    return envCache.value;
  }

  function getActiveLiftingPointsLocal(offsetY = 0) {
    return computeStsLiftingPointsLocal(targetState.fleet, live.xOuter, live.tandemGap, offsetY);
  }
  function getActiveLiftingPointsWorld() {
    group.updateMatrixWorld(true);
    return getActiveLiftingPointsLocal(0).map((p) => ({ ...p, world: new THREE.Vector3(p.x, p.y, p.z).applyMatrix4(group.matrixWorld) }));
  }
  function getActiveTwistlocksWorld() {
    group.updateMatrixWorld(true);
    const t = computeStsTargets(targetState.fleet, targetState.mode, targetState.twinGap, live.tandemGap);
    return computeStsTwistlockPointsLocal(targetState.fleet, t, live.tandemGap, 0).map((p) => ({ ...p, world: new THREE.Vector3(p.x, p.y, p.z).applyMatrix4(group.matrixWorld) }));
  }
  function getForceChainReport(cargoOpts = {}) {
    return computeStsForceChain({ fleet: targetState.fleet, mode: targetState.mode, twinGap: targetState.twinGap, tandemGap: live.tandemGap, ohfSize: parts.ohfManager?.getActiveSize() || resolveOhfSizeKey(targetState.mode), showHeadblock: targetState.showHeadblock, ...cargoOpts });
  }
  function dispose(opts = {}) {
    disposeStsGroupKeepSharedMats(group, mats._matValues);
    disposeStsPbrMaterialSet(mats, opts);
  }

  setStsWeatheringIntensity(mats, targetState.weatheringPct);
  applyPoseInstant();
  return {
    group, mats, state: targetState, live, setState, step, applyPoseInstant, syncHoistMotion,
    setWeathering: (pct) => setState({ weatheringPct: pct }),
    getBuiltFamilies: () => Array.from(builtFamilies),
    getActiveShadowCasterCount: () => countVisibleShadowCasters(group),
    getActiveTwistlocksWorld, getActiveLiftingPointsLocal, getActiveLiftingPointsWorld,
    getEnvelopeMetrics, getForceChainReport, dispose, parts
  };
}
