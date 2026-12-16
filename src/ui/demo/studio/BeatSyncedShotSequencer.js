// @purpose: Bộ điều phối cảnh quay Studio khớp Beat nhạc thời gian thực (tự đổi DNA, giải 360° Raycast chống khuất, tránh rung/che mid-shot & cho phép bấm đổi 6 phong cách ngay khi đang phát)
import { scanDemoSceneDna } from '../../../core/demo/DemoSceneDnaScanner.js';
import {
  STUDIO_ARCHETYPE_IDS,
  selectRandomStudioArchetype,
  compileStudioShotPlan
} from '../../../core/demo/StudioDirectorArchetypes.js';
import { getMusicalClockState, MEASURED_TRACK_SPEC } from '../../../core/demo/DemoBeatGridSpec.js';
import { computeCombinedEnvelope, solveMasterWidePose } from '../../../core/demo/DemoMasterEnvelopeSolver.js';
import { createLiveMechanicalAnchorResolver } from './LiveMechanicalAnchorResolver.js';
import { computeMotivatedShotDistance, createStudioSightlineSolver } from './StudioSightlineAndOcclusionSolver.js';
import { createStudioCameraRigMover } from './StudioCameraRigMovements.js';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const wrapAngle = (a) => Math.atan2(Math.sin(a), Math.cos(a));

export function createBeatSyncedShotSequencer() {
  const anchorResolver = createLiveMechanicalAnchorResolver();
  const sightlineSolver = createStudioSightlineSolver();
  const rigMover = createStudioCameraRigMover();

  const archetypeHistory = [];
  let dna = scanDemoSceneDna({});
  let archetype = selectRandomStudioArchetype({ dna, historyIds: archetypeHistory });
  let shotPlan = compileStudioShotPlan({ archetypeId: archetype.id, dna, durationSec: MEASURED_TRACK_SPEC.durationSec });

  let currentShotIdx = -1;
  let activeAzimuthRad = 0.65;
  let activeElevRad = 0.24;
  let activeDistM = 12.0;
  let prevAzimuthRad = null;
  let quadrantCounts = [0, 0, 0, 0];
  let midProbeCounter = 0;
  let lastVis = { visible: true, centerRayClear: true, visibilityRatio: 1.0 };
  let lastEnvelope = null;
  let pendingImpactAtSec = -1;
  let lastTimeSec = -1;
  const cutLog = [];

  const recordHistory = (id) => {
    if (!id) return;
    if (archetypeHistory[archetypeHistory.length - 1] !== id) archetypeHistory.push(id);
    if (archetypeHistory.length > 5) archetypeHistory.shift();
  };

  const reset = (snapshot = {}, { scene = null, win = null, durationSec = MEASURED_TRACK_SPEC.durationSec, forcedStyleId = null } = {}) => {
    dna = scanDemoSceneDna(snapshot);
    archetype = selectRandomStudioArchetype({ dna, historyIds: archetypeHistory, forcedStyleId });
    recordHistory(archetype.id);
    shotPlan = compileStudioShotPlan({ archetypeId: archetype.id, dna, durationSec });
    anchorResolver.indexScene({ scene, win });
    sightlineSolver.indexOccluders(scene);
    rigMover.reset(44);
    currentShotIdx = -1; prevAzimuthRad = null; midProbeCounter = 0; pendingImpactAtSec = -1; lastTimeSec = -1;
    quadrantCounts = [0, 0, 0, 0]; cutLog.length = 0;
    lastVis = { visible: true, centerRayClear: true, visibilityRatio: 1.0 };
    return { dna, archetype, shotPlan };
  };

  const setArchetype = (styleId, { durationSec = shotPlan?.durationSec || MEASURED_TRACK_SPEC.durationSec, scene = null, win = null } = {}) => {
    const nextArch = selectRandomStudioArchetype({ dna, historyIds: [archetype?.id], forcedStyleId: styleId || null });
    archetype = nextArch;
    recordHistory(archetype.id);
    shotPlan = compileStudioShotPlan({ archetypeId: archetype.id, dna, durationSec });
    if (scene) { anchorResolver.indexScene({ scene, win }); sightlineSolver.indexOccluders(scene); }
    currentShotIdx = -1; lastTimeSec = -1;
    return { archetype, shotPlan };
  };

  const cycleArchetype = (opts = {}) => {
    const idx = STUDIO_ARCHETYPE_IDS.indexOf(archetype?.id);
    const nextId = STUDIO_ARCHETYPE_IDS[(idx + 1) % STUDIO_ARCHETYPE_IDS.length];
    return setArchetype(nextId, opts);
  };

  const syncFromCamera = (camera, controls) => {
    rigMover.syncFromCamera(camera);
    if (camera?.position && controls?.target) {
      const dx = camera.position.x - controls.target.x, dz = camera.position.z - controls.target.z;
      prevAzimuthRad = Math.atan2(dx, dz); activeAzimuthRad = prevAzimuthRad;
    }
    return true;
  };

  const triggerImpactShake = (amp = 0.22, durSec = 0.65) => {
    rigMover.triggerImpactShake(amp, durSec);
    pendingImpactAtSec = 0.01;
  };

  const findShotAtTime = (tSec) => {
    const list = shotPlan?.shots || [];
    for (let i = 0; i < list.length; i++) {
      if (tSec < list[i].tEndSec || i === list.length - 1) return i;
    }
    return 0;
  };

  const applyCameraFrame = ({
    dt = 1 / 60, paused = false, camera = null, controls = null, state = null, phy = null, layout = null,
    beat = null, durationSec = MEASURED_TRACK_SPEC.durationSec, actIndex = 0, userOverriding = false, scene = null, win = null
  } = {}) => {
    if (userOverriding) {
      const sh = shotPlan.shots[Math.max(0, currentShotIdx)] || shotPlan.shots[0];
      return { overridden: true, archetypeId: archetype.id, shotId: sh?.anchorId, mode: sh?.movement };
    }
    const dur = Math.max(45, Number(durationSec) || shotPlan.durationSec || MEASURED_TRACK_SPEC.durationSec);
    if (Math.abs(dur - shotPlan.durationSec) > 2.0) {
      shotPlan = compileStudioShotPlan({ archetypeId: archetype.id, dna, durationSec: dur });
    }
    const tSec = clamp(Number(beat?.timeSec) || 0, 0, dur);
    const clk = getMusicalClockState(tSec, dur);
    const sc = scene || win?.sceneRenderer?.scene || null;
    if (sc && !sightlineSolver.getOccluderCount()) {
      anchorResolver.indexScene({ scene: sc, win });
      sightlineSolver.indexOccluders(sc);
    }

    const isTimelineSeek = lastTimeSec >= 0 && Math.abs(tSec - lastTimeSec) > 0.25;
    lastTimeSec = tSec;
    const nextIdx = findShotAtTime(Math.min(dur, tSec + 0.022));
    const shot = shotPlan.shots[nextIdx] || shotPlan.shots[0];
    const isInitial = currentShotIdx === -1;
    const onBeatWindow = clk.strongBeatErrorSec <= 0.025;
    const stallFallback = (nextIdx > currentShotIdx) && (tSec - shot.tStartSec >= 2.60);
    const wantCut = !isInitial && !isTimelineSeek && (nextIdx !== currentShotIdx) && (onBeatWindow || stallFallback);
    const isNewShot = isInitial || isTimelineSeek || wantCut || (pendingImpactAtSec > 0 && onBeatWindow);
    if (pendingImpactAtSec > 0 && (isNewShot || isInitial)) pendingImpactAtSec = -1;
    const activeShot = isNewShot ? shot : (shotPlan.shots[Math.max(0, currentShotIdx)] || shot);

    const aspect = clamp(Number(camera?.aspect) || (16 / 9), 0.75, 2.5);
    const camPosHint = camera?.position ? { x: camera.position.x, y: camera.position.y, z: camera.position.z } : null;
    const anchor = anchorResolver.resolveAnchor(activeShot.anchorId, {
      state, phy, layout, cameraPos: camPosHint, targetRadiusM: activeShot.targetRadiusM, scene: sc, win
    });

    const env = computeCombinedEnvelope({ state, phy, layout, includeTransferArc: actIndex === 2 || actIndex === 5 || actIndex === 6 });
    lastEnvelope = env;
    const widePose = activeShot.movement === 'HERO_WIDE_ESTABLISHING'
      ? solveMasterWidePose({ envelope: env, yawRad: activeAzimuthRad, pitchRad: actIndex === 7 ? 0.30 : 0.22, fovDeg: activeShot.fovDeg, aspect, safetyMargin: 1.24 })
      : null;

    if (isNewShot) {
      currentShotIdx = nextIdx;
      midProbeCounter = 0;
      const desiredDist = widePose
        ? widePose.dist
        : computeMotivatedShotDistance({ targetRadiusM: anchor.radiusM, fovDeg: activeShot.fovDeg, aspect, fillFactor: 1.48 });
      const moveElev = activeShot.movement === 'OVERHEAD_TROLLEY_POV'
        ? 0.85
        : (activeShot.movement === 'LOW_SLIDER_PARALLAX' ? 0.14 : activeShot.preferredElevRad);

      const solved = sightlineSolver.solveBestSightline({
        targetPoint: widePose ? widePose.target : anchor.point,
        targetRadiusM: anchor.radiusM,
        targetObject: activeShot.movement === 'HERO_WIDE_ESTABLISHING' ? null : anchor.targetObject,
        attachedObject: activeShot.movement === 'HERO_WIDE_ESTABLISHING' ? null : anchor.attachedObject,
        allowSelfTarget: activeShot.movement === 'HERO_WIDE_ESTABLISHING' ? true : anchor.allowSelfTarget,
        preferredElevRad: moveElev,
        distanceM: desiredDist,
        prevAzimuthRad,
        quadrantCounts,
        azimuthSeedRad: activeShot.azimuthSeedRad,
        scene: sc
      });

      activeAzimuthRad = solved?.azimuthRad ?? activeShot.azimuthSeedRad;
      activeElevRad = solved?.elevationRad ?? moveElev;
      activeDistM = desiredDist;
      const q = solved?.quadrant ?? 0;
      quadrantCounts[q] = (quadrantCounts[q] || 0) + 1;
      prevAzimuthRad = activeAzimuthRad;
      lastVis = { visible: solved?.visible ?? true, centerRayClear: solved?.centerRayClear ?? true, visibilityRatio: solved?.visibilityRatio ?? 1.0 };

      if (cutLog.length < 120 && wantCut) {
        cutLog.push({
          timeSec: clk.timeSec, nearestBeatSec: clk.nearestStrongBeatSec,
          errorMs: Math.round(clk.strongBeatErrorSec * 1000),
          mode: activeShot.movement, shotId: activeShot.anchorId, quadrant: q, archetypeId: archetype.id
        });
      }
    }

    const span = Math.max(0.5, activeShot.tEndSec - activeShot.tStartSec);
    const progress01 = clamp((tSec - activeShot.tStartSec) / span, 0, 1);
    const hardCutNow = isInitial || isTimelineSeek || (isNewShot && archetype.cutMode !== 'CONTINUOUS');
    let pose = rigMover.applyPoseToCamera({
      dt, paused, camera, controls,
      movement: activeShot.movement, progress01,
      azimuthRad: activeAzimuthRad, elevationRad: activeElevRad, distanceM: activeDistM,
      fovDeg: activeShot.fovDeg, orbitDir: activeShot.orbitDir, focusPoint: anchor.point, widePose,
      hardCut: hardCutNow, continuousOneShot: archetype.cutMode === 'CONTINUOUS'
    });

    midProbeCounter += 1;
    if ((isNewShot || midProbeCounter >= 12) && activeShot.movement !== 'HERO_WIDE_ESTABLISHING') {
      midProbeCounter = 0;
      lastVis = sightlineSolver.probeSightlineVisibility({
        cameraPos: camera?.position || pose.position, targetPoint: anchor.point,
        targetRadiusM: anchor.radiusM, targetObject: anchor.targetObject, attachedObject: anchor.attachedObject, allowSelfTarget: anchor.allowSelfTarget, scene: sc
      });
      if (!lastVis.centerRayClear || lastVis.visibilityRatio < 0.8) {
        const rec = sightlineSolver.solveBestSightline({
          targetPoint: anchor.point, targetRadiusM: anchor.radiusM, targetObject: anchor.targetObject,
          attachedObject: anchor.attachedObject, allowSelfTarget: anchor.allowSelfTarget,
          preferredElevRad: activeElevRad, distanceM: activeDistM, prevAzimuthRad: activeAzimuthRad,
          quadrantCounts, azimuthSeedRad: wrapAngle(activeAzimuthRad + 0.65 * activeShot.orbitDir), scene: sc
        });
        if (rec && (rec.centerRayClear || rec.visibilityRatio > lastVis.visibilityRatio)) {
          const azOff = wrapAngle(pose.azimuthRad - activeAzimuthRad);
          activeAzimuthRad = wrapAngle(rec.azimuthRad - azOff); activeElevRad = rec.elevationRad;
          lastVis = { visible: rec.visible, centerRayClear: rec.centerRayClear, visibilityRatio: rec.visibilityRatio };
          pose = rigMover.applyPoseToCamera({
            dt, paused, camera, controls, movement: activeShot.movement, progress01,
            azimuthRad: activeAzimuthRad, elevationRad: activeElevRad, distanceM: activeDistM,
            fovDeg: activeShot.fovDeg, orbitDir: activeShot.orbitDir, focusPoint: anchor.point, widePose,
            hardCut: true, continuousOneShot: false
          });
        }
      }
    }

    return {
      mode: activeShot.movement, shotId: activeShot.anchorId, anchorId: activeShot.anchorId, reasonWhy: activeShot.reasonWhy,
      archetypeId: archetype.id, archetypeLabelVi: archetype.labelVi, archetypeLabelEn: archetype.labelEn,
      didCut: isNewShot && !isInitial, fovDeg: pose.fovDeg, dist: pose.distanceM, azimuthRad: pose.azimuthRad,
      surfaceClearanceM: +(pose.distanceM - anchor.radiusM).toFixed(3),
      visibilityRatio: lastVis.visibilityRatio, centerRayClear: lastVis.centerRayClear, envelope: env, clock: clk
    };
  };

  return {
    reset, setArchetype, cycleArchetype, syncFromCamera, triggerImpactShake, applyCameraFrame,
    getSceneDna: () => dna, getActiveArchetype: () => archetype, getShotPlan: () => shotPlan,
    getCutLog: () => cutLog.slice(), getLastEnvelope: () => lastEnvelope, getQuadrantCounts: () => quadrantCounts.slice(),
    getState: () => ({
      activeShotId: shotPlan.shots[Math.max(0, currentShotIdx)]?.anchorId || 'FULL_RIG_HERO_CONTEXT',
      activeMode: shotPlan.shots[Math.max(0, currentShotIdx)]?.movement || 'HERO_WIDE_ESTABLISHING',
      archetypeId: archetype.id, archetypeLabelVi: archetype.labelVi, archetypeLabelEn: archetype.labelEn,
      totalCuts: cutLog.length, wideRatio: shotPlan.wideRatio,
      quadrantsCovered: quadrantCounts.filter((c) => c > 0).length, visibilityRatio: lastVis.visibilityRatio
    })
  };
}
