// @purpose: Thực thi lệnh Zero-Rebuild 60 FPS cho Demo v5.5 (nền phẳng 0°, tách nhánh Xe/Moóc không cắt cáp đè xe, S-Curve nâng/chuyển làn & Snapshot/Restore 100%)
import { healAllBrokenCablesAndResetFlags } from '../../sim/session/modules/FullResetHealHelper.js';
import { LIGHTING_PRESETS } from '../../graphics/HorizonSkyDome.js';
import { sampleTimeLapseAtmosphere, applyTimeLapseAtmosphere, prewarmDemoEnvironments } from './DemoTimeLapseSky.js';
import { createDemoSmoothTransitions } from './DemoSmoothTransitions.js';
import {
  isTransportScenarioActive, captureTransportDemoSnapshot,
  restoreTransportDemoSnapshot, executeTransportDemoAction
} from './DemoTransportActions.js';
import { snapshotAndSizeDemoGear } from './choreography/FlexibleRigDemoStabilizer.js';

export { sampleTimeLapseAtmosphere };

function clickEl(sel) { const el = typeof document !== 'undefined' ? document.querySelector(sel) : null; if (el?.click) { el.click(); return true; } return false; }
function setInputVal(id, value, ev = 'input') {
  const el = typeof document !== 'undefined' ? document.getElementById(id) : null;
  if (!el) return false;
  el.value = String(value); el.dispatchEvent(new Event(ev, { bubbles: true }));
  if (ev !== 'change') el.dispatchEvent(new Event('change', { bubbles: true }));
  return true;
}
function setCheckbox(id, checked) { const el = typeof document !== 'undefined' ? document.getElementById(id) : null; if (!el) return false; if (Boolean(el.checked) !== Boolean(checked)) { el.checked = Boolean(checked); el.dispatchEvent(new Event('change', { bubbles: true })); } return true; }
function setToggleButton(id, wantActive) { const el = typeof document !== 'undefined' ? document.getElementById(id) : null; if (!el) return false; if (el.classList.contains('active') !== Boolean(wantActive)) el.click(); return true; }

export function selectLiveCablesForCut({ phy, state, preferTier = 'lower', cutAllTier = false } = {}) {
  const live = [];
  if (Array.isArray(phy?.cables) && phy.cables.length > 0) {
    for (let i = 0; i < phy.cables.length; i++) {
      const c = phy.cables[i];
      if (c && !c.broken) live.push({ role: c.role || 'leg', index: c.index ?? i, simCable: c });
    }
  } else if (state?.gear) {
    (state.gear.legs || []).forEach((g, idx) => { if (g && !g.broken) live.push({ role: 'leg', index: idx, simCable: null }); });
    (state.gear.uppers || []).forEach((g, idx) => { if (g && !g.broken) live.push({ role: 'upper', index: idx, simCable: null }); });
  }
  if (!live.length) return [];
  const primary = preferTier === 'upper' ? live.filter((c) => c.role === 'upper') : live.filter((c) => c.role === 'leg' || c.role === 'hanger');
  const pool = primary.length > 0 ? primary : live;
  return cutAllTier ? pool : [pool[0]];
}

export function createDemoSceneActions(runtime = null) {
  const getState = () => runtime?.state || (typeof window !== 'undefined' ? window.__LIFTING_RUNTIME__?.state : null);
  const getPhy = () => runtime?.phy || (typeof window !== 'undefined' ? window.__LIFTING_RUNTIME__?.phy : null);
  const getWin = () => (typeof window !== 'undefined' ? window : runtime?.win || null);
  const transitions = createDemoSmoothTransitions({ getState, getPhy, getWin });
  let snapshot = null;

  const closeUiPanels = () => {
    getWin()?.UI?.layout?.closeAllMenus?.();
    const drawer = typeof document !== 'undefined' ? document.getElementById('right-side-drawer') : null;
    if (drawer?.classList.contains('drawer-open')) clickEl('#btn-close-drawer');
  };

  const enforceFlatGroundZero = () => {
    const st = getState(), w = getWin(); if (st) st.groundSlopeDeg = 0;
    if (w?.setGroundSlopeVisualSmooth) w.setGroundSlopeVisualSmooth(0, { syncUi: true }); else setInputVal('rng-ground-slope', 0, 'input');
  };

  const clearAllTechOverlays = () => {
    const st = getState();
    if (st?.xrayCargo) setToggleButton('btn-xray', false);
    if (st?.displayOptions) {
      const hadCad = Boolean(st.displayOptions.showCADEdges), hadVec = Boolean(st.displayOptions.showVectors);
      Object.assign(st.displayOptions, { showCADEdges: false, showCoG: false, showSlingAngleGizmo: 'off', showVectors: false, showForces: false, showRuler: false, showSlingAngles: false, showShackleLoads: false, showSlingLengths: false, showHookLoad: false, showGroundAngle: false });
      if (hadCad) setToggleButton('btn-toggle-cad-edges', false);
      if (hadVec) setToggleButton('btn-toggle-vectors', false);
      if (typeof document !== 'undefined') ['chk-disp-cog', 'chk-disp-angle-gizmo', 'chk-disp-ruler'].forEach((id) => { const el = document.getElementById(id); if (el) el.checked = false; });
      getWin()?.syncDisplayOptionsUI?.();
    }
    if (st) st.xrayCargo = false;
  };

  const applySkyTime = (skyTime, smooth = true) => {
    if (smooth && transitions.startAtmosphereTransition({ skyTime, durSec: 0.42 })) return;
    setInputVal('sel-gfx-preset', 'industrial_daylight', 'change');
    const em = getWin()?.envManager;
    if (em?.applyVietnamHorizonAtmosphere) {
      const isoMap = { '09:00': '2026-06-15T02:00:00Z', '17:00': '2026-06-15T10:00:00Z', '22:00': '2026-06-15T15:00:00Z' };
      em.applyVietnamHorizonAtmosphere(LIGHTING_PRESETS.industrial_daylight, new Date(isoMap[skyTime] || isoMap['09:00']));
    }
  };

  const setOverlays = ({ clearFirst, preset, skyTime, cad, xray, cog, angleGizmo, vectors, ruler, instantAtmo = false } = {}) => {
    if (clearFirst) clearAllTechOverlays();
    if (skyTime) applySkyTime(skyTime, !instantAtmo);
    else if (preset && !transitions.startAtmosphereTransition({ presetKey: preset, durSec: instantAtmo ? 0.05 : 0.38 })) setInputVal('sel-gfx-preset', preset, 'change');
    if (cad !== undefined) setToggleButton('btn-toggle-cad-edges', cad);
    if (xray !== undefined) setToggleButton('btn-xray', xray);
    if (cog !== undefined) setCheckbox('chk-disp-cog', cog);
    if (angleGizmo !== undefined) setCheckbox('chk-disp-angle-gizmo', angleGizmo);
    if (vectors !== undefined) setToggleButton('btn-toggle-vectors', vectors);
    if (ruler !== undefined) setCheckbox('chk-disp-ruler', ruler);
  };

  const setWeather = ({ windMs, gust, rainMmH, fractureOn, rampSec = 0 } = {}) => {
    if (gust !== undefined) setCheckbox('chk-wind-gust', gust);
    if (windMs !== undefined || rainMmH !== undefined) {
      if (rampSec > 0) transitions.startWeatherRamp({ windMs, rainMmH, durSec: rampSec });
      else { if (windMs !== undefined) setInputVal('rng-wind-speed', windMs, 'input'); if (rainMmH !== undefined) setInputVal('rng-rain-mmh', rainMmH, 'input'); }
    }
    if (fractureOn !== undefined) getWin()?.SafeLiftStructuralDamage?.setEnabled?.(Boolean(fractureOn));
  };

  const setProjection = (mode2D) => clickEl(mode2D ? '#btn-proj-2d' : '#btn-proj-3d');

  const cutNextLiveCable = (preferTier = 'lower', { cutAllTier = false, shake = 0.32, fractureOn, clearFirst, allowCutOnOpenPad = false } = {}) => {
    const st = getState(), phy = getPhy();
    if (st?.beamType === 'container_spreader' && (st.stsAttachMode || 'direct') !== 'cable') {
      getWin()?.__SAFELIFT_TWISTLOCK_INTERLOCK__?.triggerBlockedPulse?.('B', st?.lang === 'en');
      if (phy) phy._stsFaultDrillActive = true;
      return { cut: false, stsFamilyFault: 'jammed_twistlock_imbalance', cutList: [] };
    }
    if (isTransportScenarioActive(st) && !(allowCutOnOpenPad && phy?._demoOnSafeOpenPad)) return { cut: false, skippedTransportSafety: true, cutList: [] };
    if (clearFirst) clearAllTechOverlays();
    if (!st && !phy) return { cut: false, cutList: [] };
    if (fractureOn !== undefined) setWeather({ fractureOn });
    const targets = selectLiveCablesForCut({ phy, state: st, preferTier, cutAllTier });
    if (!targets.length) return { cut: false, cutList: [] };
    const cutList = [];
    for (const item of targets) {
      const gearArr = item.role === 'upper' ? st?.gear?.uppers : (item.role === 'hanger' ? st?.gear?.hangers : st?.gear?.legs);
      if (Array.isArray(gearArr) && gearArr[item.index]) gearArr[item.index].broken = true;
      if (item.simCable) item.simCable.broken = true;
      getWin()?.SafeLiftUnifiedPhysics?.cutCable?.(item.index, item.role);
      cutList.push({ role: item.role, index: item.index });
    }
    if (phy && shake > 0) phy.shakeAmp = Math.max(phy.shakeAmp || 0, shake);
    return { cut: true, cutList };
  };

  const healAndResetRigPreservingCargo = ({ preservePositions = false } = {}) => {
    transitions.cancelAll();
    const st = getState(), phy = getPhy(), w = getWin();
    healAllBrokenCablesAndResetFlags({ state: st, phy, preservePositions });
    if (phy) { phy.damagePct = 0; phy._stsFaultDrillActive = false; }
    w?.SafeLiftDestructionFx?.reset?.(); w?.SafeLiftStructuralDamage?.reset?.(); w?.SafeLiftUnifiedPhysics?.reset?.();
    if (!preservePositions && typeof w?.resetToInitialPreLiftState === 'function') w.resetToInitialPreLiftState();
  };

  const captureWorkspaceSnapshot = ({ camera = null, controls = null } = {}) => {
    const st = getState(), phy = getPhy(), w = getWin(), doc = typeof document !== 'undefined' ? document : null;
    const val = (id, fb) => doc?.getElementById(id)?.value ?? fb;
    const chk = (id, fb) => (doc?.getElementById(id) ? Boolean(doc.getElementById(id).checked) : fb);
    snapshot = {
      preset: val('sel-gfx-preset', 'industrial_daylight'), mode2D: Boolean(doc?.getElementById('btn-proj-2d')?.classList?.contains('active')),
      displayOptions: st?.displayOptions ? { ...st.displayOptions } : null, xrayCargo: Boolean(st?.xrayCargo),
      windMs: Number(st?.wind?.baseSpeedMps ?? parseFloat(val('rng-wind-speed', 3.5))), gust: chk('chk-wind-gust', false),
      rainMmH: Number(st?.weather?.rainBaseMmH ?? parseFloat(val('rng-rain-mmh', 0))), fractureOn: w?.SafeLiftStructuralDamage?.enabled,
      slopeDeg: Number(st?.groundSlopeDeg ?? parseFloat(val('rng-ground-slope', 0))),
      cogX: Number(st?.cogX) || 0, cogY: Number(st?.cogY) || 0, cogZ: Number(st?.cogZ) || 0, cargoYawDeg: Number(st?.cargoYawDeg) || 0,
      stsAttachMode: st?.stsAttachMode || 'direct', lowerSlingLength: st?.lowerSlingLength, upperSlingLength: st?.upperSlingLength,
      hookPos: phy?.hookPos ? { x: phy.hookPos.x, y: phy.hookPos.y, z: phy.hookPos.z } : null,
      drawerOpen: Boolean(doc?.getElementById('right-side-drawer')?.classList?.contains('drawer-open')),
      cameraPos: camera?.position ? { x: camera.position.x, y: camera.position.y, z: camera.position.z } : null,
      controlsTarget: controls?.target ? { x: controls.target.x, y: controls.target.y, z: controls.target.z } : null,
      camFollow: st?.cameraFollow ? { behavior: st.cameraFollow.behavior, enabled: st.cameraFollow.enabled, smart: st.cameraFollow.smart, userManual: st.cameraFollow.userManual } : null,
      transport: captureTransportDemoSnapshot(w, st)
    };
    enforceFlatGroundZero();
    return snapshot;
  };

  const captureCameraPoseIfMissing = ({ camera = null, controls = null } = {}) => {
    if (!snapshot) return;
    if (!snapshot.cameraPos && camera?.position) snapshot.cameraPos = { x: camera.position.x, y: camera.position.y, z: camera.position.z };
    if (!snapshot.controlsTarget && controls?.target) snapshot.controlsTarget = { x: controls.target.x, y: controls.target.y, z: controls.target.z };
  };

  const restoreWorkspaceSnapshot = ({ camera = null, controls = null } = {}) => {
    const snap = snapshot, st = getState(), phy = getPhy(), w = getWin();
    setProjection(false); healAndResetRigPreservingCargo();
    if (snap) {
      if (st) { st.groundSlopeDeg = snap.slopeDeg || 0; st.cogX = snap.cogX || 0; st.cogY = snap.cogY || 0; st.cogZ = snap.cogZ || 0; st.cargoYawDeg = snap.cargoYawDeg || 0; }
      if (phy) { phy._demoOnSafeOpenPad = false; phy._demoPreCogStsAttachMode = null; }
      if (st?.beamType === 'container_spreader' && snap.stsAttachMode && st.stsAttachMode !== snap.stsAttachMode) {
        if (typeof w?.applyStsAttachMode === 'function') w.applyStsAttachMode(snap.stsAttachMode);
        else st.stsAttachMode = snap.stsAttachMode;
      }
      w?.setGroundSlopeVisualSmooth?.(snap.slopeDeg || 0, { syncUi: true });
      setWeather({ windMs: snap.windMs, gust: snap.gust, rainMmH: snap.rainMmH, fractureOn: snap.fractureOn, rampSec: 0 });
      if (st?.wind) { st.wind.baseSpeedMps = snap.windMs; st.wind.speedMps = snap.windMs; st.wind.enabled = snap.windMs > 0.01; }
      if (st?.weather) { st.weather.rainBaseMmH = snap.rainMmH; st.weather.rainMmH = snap.rainMmH; }
      if (phy?.hookPos && phy?.hookTarget && snap.hookPos) { Object.assign(phy.hookPos, snap.hookPos); Object.assign(phy.hookTarget, snap.hookPos); }
      if (snap.transport?.active) restoreTransportDemoSnapshot(w, st, snap.transport);
      const curPreset = typeof document !== 'undefined' ? document.getElementById('sel-gfx-preset')?.value : null;
      if (snap.preset && curPreset !== snap.preset) transitions.startAtmosphereTransition({ presetKey: snap.preset, durSec: 0.05 });
      setToggleButton('btn-xray', snap.xrayCargo);
      if (snap.displayOptions && st?.displayOptions) { Object.assign(st.displayOptions, snap.displayOptions); w?.syncDisplayOptionsUI?.(); }
      if (snap.mode2D) setProjection(true);
      if (camera?.position && snap.cameraPos) camera.position.set(snap.cameraPos.x, snap.cameraPos.y, snap.cameraPos.z);
      if (controls?.target && snap.controlsTarget) controls.target.set(snap.controlsTarget.x, snap.controlsTarget.y, snap.controlsTarget.z);
      if (controls) controls.enabled = true;
      if (st?.cameraFollow && snap.camFollow) { Object.assign(st.cameraFollow, snap.camFollow); w?.syncCameraFollowUI?.(); }
      if (snap.drawerOpen) clickEl('#btn-toggle-drawer');
    }
    snapshot = null;
  };

  const execute = (action, params = {}) => {
    closeUiPanels();
    enforceFlatGroundZero();
    const act = String(action || '');
    if (act.startsWith('transport') || act === 'demoEccentricCogTilt' || act === 'demoYawShowcase' || act === 'demoStsDockContainer' || act === 'demoStsReleaseSpreader' || act === 'demoParabolicLiftAndSeat') {
      if (act === 'demoEccentricCogTilt' || act === 'demoStsDockContainer' || act === 'demoParabolicLiftAndSeat') setOverlays(params);
      return executeTransportDemoAction(act, params, { state: getState(), phy: getPhy(), transitions, win: getWin() });
    }
    switch (act) {
      case 'cinemaReveal': prewarmDemoEnvironments(); setProjection(false); setOverlays({ ...params, instantAtmo: true }); setWeather(params); break;
      case 'setVisualOverlays': case 'setAtmosphere': case 'setFocusInspect': case 'setSkyAndSite': setOverlays(params); break;
      case 'setProjectionAndTheme': setOverlays(params); if (params.mode2D !== undefined) setProjection(params.mode2D); break;
      case 'pretension': case 'pretensionSmooth': setOverlays(params); transitions.startHoistSCurve('pretension', params); break;
      case 'trialLift': case 'trialLiftSmooth': setOverlays(params); transitions.startHoistSCurve('trialLift', params); break;
      case 'setWeatherAndSway': setWeather(params); if (params.sway && !isTransportScenarioActive(getState())) clickEl('#btn-swing-test'); break;
      case 'cutDynamicCable': cutNextLiveCable(params.preferTier || 'lower', params); break;
      case 'safeRecoveryLift': {
        const stRec = getState(), isStsDirRec = stRec?.beamType === 'container_spreader' && (stRec.stsAttachMode || 'direct') !== 'cable';
        setProjection(false); healAndResetRigPreservingCargo({ preservePositions: isStsDirRec });
        if (!isStsDirRec && stRec?.demoActive) snapshotAndSizeDemoGear({ state: stRec, phy: getPhy(), captureBackup: false });
        if (stRec) { stRec.cogX = 0; stRec.cargoYawDeg = 0; stRec.poseLock = false; }
        if (getPhy()) getPhy()._demoOnSafeOpenPad = false;
        setWeather(params); setOverlays(params);
        if (isStsDirRec) {
          if (params.relockRigId && isTransportScenarioActive(stRec)) executeTransportDemoAction('transportRelockTwistlocks', { rigId: params.relockRigId }, { state: stRec, phy: getPhy(), transitions, win: getWin() });
          transitions.startStsSmoothRecovery?.({ durSec: 2.8 });
        } else if (params.relockRigId && isTransportScenarioActive(stRec)) executeTransportDemoAction('transportRelockTwistlocks', { rigId: params.relockRigId }, { state: stRec, phy: getPhy(), transitions, win: getWin() });
        else transitions.startHoistSCurve('trialLift');
        break;
      }
      case 'outroCraneOut': setOverlays(params); setWeather(params); break;
      default: break;
    }
    return true;
  };

  return {
    execute, clearAllTechOverlays, applyTimeLapseAt: applyTimeLapseAtmosphere, cutNextLiveCable,
    stepTransitions: (dt) => transitions.step(dt), cancelTransitions: () => transitions.cancelAll(),
    getActiveCameraPresetOverride: () => transitions.getCameraPresetOverride?.() || null,
    getActiveMotionPhase: () => transitions.getMotionPhase?.() || 'idle',
    captureWorkspaceSnapshot, captureCameraPoseIfMissing, restoreWorkspaceSnapshot,
    restoreCleanWorkspace: restoreWorkspaceSnapshot, closeUiPanels
  };
}
