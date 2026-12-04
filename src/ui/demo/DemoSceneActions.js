// @purpose: Thực thi lệnh Zero-Rebuild 60 FPS cho Demo (khóa cứng kiện hàng gốc không reset về flatrack, S-Curve nâng hạ, nội suy gió/mưa, Show-Then-Hide & cắt cáp động)
import { healAllBrokenCablesAndResetFlags } from '../../sim/session/modules/FullResetHealHelper.js';
import { LIGHTING_PRESETS } from '../../graphics/HorizonSkyDome.js';
import { sampleTimeLapseAtmosphere, applyTimeLapseAtmosphere, prewarmDemoEnvironments } from './DemoTimeLapseSky.js';
import { createDemoSmoothTransitions } from './DemoSmoothTransitions.js';

export { sampleTimeLapseAtmosphere };

function clickEl(sel) { const el = typeof document !== 'undefined' ? document.querySelector(sel) : null; if (el?.click) { el.click(); return true; } return false; }
function setInputVal(id, value, ev = 'input') {
  const el = typeof document !== 'undefined' ? document.getElementById(id) : null;
  if (!el) return false;
  el.value = String(value);
  el.dispatchEvent(new Event(ev, { bubbles: true }));
  if (ev !== 'change') el.dispatchEvent(new Event('change', { bubbles: true }));
  return true;
}
function setCheckbox(id, checked) {
  const el = typeof document !== 'undefined' ? document.getElementById(id) : null;
  if (!el) return false;
  if (Boolean(el.checked) !== Boolean(checked)) { el.checked = Boolean(checked); el.dispatchEvent(new Event('change', { bubbles: true })); }
  return true;
}
function setToggleButton(id, wantActive) {
  const el = typeof document !== 'undefined' ? document.getElementById(id) : null;
  if (!el) return false;
  if (el.classList.contains('active') !== Boolean(wantActive)) el.click();
  return true;
}

/** Dynamically picks unbroken cables on ANY rigging topology (2-leg, 4-leg, H-Beam, STS, Basket). */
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
  const primary = preferTier === 'upper'
    ? live.filter((c) => c.role === 'upper')
    : live.filter((c) => c.role === 'leg' || c.role === 'hanger');
  const pool = primary.length > 0 ? primary : live;
  return cutAllTier ? pool : [pool[0]];
}

export function createDemoSceneActions(runtime = null) {
  const getState = () => runtime?.state || (typeof window !== 'undefined' ? window.__LIFTING_RUNTIME__?.state : null);
  const getPhy = () => runtime?.phy || (typeof window !== 'undefined' ? window.__LIFTING_RUNTIME__?.phy : null);
  const transitions = createDemoSmoothTransitions({ getState, getPhy });
  let snapshot = null;

  const closeUiPanels = () => {
    if (typeof window !== 'undefined') window.UI?.layout?.closeAllMenus?.();
    const drawer = typeof document !== 'undefined' ? document.getElementById('right-side-drawer') : null;
    if (drawer?.classList.contains('drawer-open')) clickEl('#btn-close-drawer');
  };

  /** Turns off all overlapping technical visual overlays in 1 single batched pass (zero DOM event cascade). */
  const clearAllTechOverlays = () => {
    const st = getState();
    if (st?.xrayCargo) setToggleButton('btn-xray', false);
    if (st?.displayOptions) {
      const hadCad = Boolean(st.displayOptions.showCADEdges);
      const hadVec = Boolean(st.displayOptions.showVectors);
      Object.assign(st.displayOptions, {
        showCADEdges: false, showCoG: false, showSlingAngleGizmo: 'off',
        showVectors: false, showForces: false, showRuler: false
      });
      if (hadCad) setToggleButton('btn-toggle-cad-edges', false);
      if (hadVec) setToggleButton('btn-toggle-vectors', false);
      if (typeof document !== 'undefined') {
        ['chk-disp-cog', 'chk-disp-angle-gizmo', 'chk-disp-ruler'].forEach((id) => {
          const el = document.getElementById(id);
          if (el) el.checked = false;
        });
      }
      if (typeof window !== 'undefined') window.syncDisplayOptionsUI?.();
    }
    if (st) st.xrayCargo = false;
  };

  const applySkyTime = (skyTime, smooth = true) => {
    if (smooth && transitions.startAtmosphereTransition({ skyTime, durSec: 0.42 })) return;
    setInputVal('sel-gfx-preset', 'industrial_daylight', 'change');
    const em = typeof window !== 'undefined' ? window.envManager : null;
    if (em?.applyVietnamHorizonAtmosphere) {
      const isoMap = { '09:00': '2026-06-15T02:00:00Z', '17:00': '2026-06-15T10:00:00Z', '22:00': '2026-06-15T15:00:00Z' };
      em.applyVietnamHorizonAtmosphere(LIGHTING_PRESETS.industrial_daylight, new Date(isoMap[skyTime] || isoMap['09:00']));
    }
  };

  const setOverlays = ({ clearFirst, preset, skyTime, cad, xray, cog, angleGizmo, vectors, ruler, instantAtmo = false } = {}) => {
    if (clearFirst) clearAllTechOverlays();
    if (skyTime) applySkyTime(skyTime, !instantAtmo);
    else if (preset) {
      if (!instantAtmo && transitions.startAtmosphereTransition({ presetKey: preset, durSec: 0.38 })) {
        // Fast 0.38s cross-fade via pre-warmed PMREM cache
      } else {
        setInputVal('sel-gfx-preset', preset, 'change');
      }
    }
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
      else {
        if (windMs !== undefined) setInputVal('rng-wind-speed', windMs, 'input');
        if (rainMmH !== undefined) setInputVal('rng-rain-mmh', rainMmH, 'input');
      }
    }
    if (fractureOn !== undefined && typeof window !== 'undefined') window.SafeLiftStructuralDamage?.setEnabled?.(Boolean(fractureOn));
  };

  const setSiteControls = ({ dunnageQty, dunnageSection, cargoSoil, slopeDeg, rampSec = 0 } = {}) => {
    if (dunnageQty !== undefined) setInputVal('sel-dunnage-qty', dunnageQty, 'change');
    if (dunnageSection !== undefined) setInputVal('sel-dunnage-section', dunnageSection, 'change');
    if (cargoSoil !== undefined) setInputVal('sel-cargo-soil', cargoSoil, 'change');
    if (slopeDeg !== undefined) {
      if (rampSec > 0) transitions.startSlopeRamp(slopeDeg, rampSec);
      else if (typeof window !== 'undefined' && window.setGroundSlopeVisualSmooth) window.setGroundSlopeVisualSmooth(slopeDeg, { syncUi: true });
      else setInputVal('rng-ground-slope', slopeDeg, 'input');
    }
  };

  const setProjection = (mode2D) => clickEl(mode2D ? '#btn-proj-2d' : '#btn-proj-3d');

  const cutNextLiveCable = (preferTier = 'lower', { cutAllTier = false, shake = 0.32, fractureOn, clearFirst } = {}) => {
    if (clearFirst) clearAllTechOverlays();
    const st = getState(), phy = getPhy();
    if (!st && !phy) return { cut: false, cutList: [] };
    if (fractureOn !== undefined) setWeather({ fractureOn });
    const targets = selectLiveCablesForCut({ phy, state: st, preferTier, cutAllTier });
    if (!targets.length) return { cut: false, cutList: [] };
    const cutList = [];
    for (const item of targets) {
      const gearArr = item.role === 'upper' ? st?.gear?.uppers : (item.role === 'hanger' ? st?.gear?.hangers : st?.gear?.legs);
      if (Array.isArray(gearArr) && gearArr[item.index]) gearArr[item.index].broken = true;
      if (item.simCable) item.simCable.broken = true;
      if (typeof window !== 'undefined') window.SafeLiftUnifiedPhysics?.cutCable?.(item.index, item.role);
      cutList.push({ role: item.role, index: item.index });
    }
    if (phy && shake > 0) phy.shakeAmp = Math.max(phy.shakeAmp || 0, shake);
    return { cut: true, cutList };
  };

  /**
   * STRICT ZERO CARGO RESET: heals broken cables & seats the user's CURRENT cargo/beam/sling cleanly.
   * NEVER clicks `#btn-hard-reset` (which could invoke `resetToUserInitialBaselineState` and revert to flatrack!).
   */
  const healAndResetRigPreservingCargo = () => {
    transitions.cancelAll();
    const st = getState(), phy = getPhy();
    healAllBrokenCablesAndResetFlags({ state: st, phy });
    if (phy) phy.damagePct = 0;
    if (typeof window !== 'undefined') {
      window.SafeLiftStructuralDamage?.reset?.();
      window.SafeLiftUnifiedPhysics?.reset?.();
      if (typeof window.resetToInitialPreLiftState === 'function') window.resetToInitialPreLiftState();
    }
  };

  const captureWorkspaceSnapshot = ({ camera = null, controls = null } = {}) => {
    const st = getState(), phy = getPhy(), doc = typeof document !== 'undefined' ? document : null;
    const val = (id, fb) => doc?.getElementById(id)?.value ?? fb;
    const chk = (id, fb) => (doc?.getElementById(id) ? Boolean(doc.getElementById(id).checked) : fb);
    snapshot = {
      preset: val('sel-gfx-preset', 'industrial_daylight'),
      mode2D: Boolean(doc?.getElementById('btn-proj-2d')?.classList?.contains('active')),
      displayOptions: st?.displayOptions ? { ...st.displayOptions } : null,
      xrayCargo: Boolean(st?.xrayCargo),
      windMs: Number(st?.wind?.baseSpeedMps ?? parseFloat(val('rng-wind-speed', 3.5))),
      gust: chk('chk-wind-gust', false),
      rainMmH: Number(st?.weather?.rainBaseMmH ?? parseFloat(val('rng-rain-mmh', 0))),
      fractureOn: typeof window !== 'undefined' ? window.SafeLiftStructuralDamage?.enabled : undefined,
      dunnageQty: val('sel-dunnage-qty', '2'), dunnageSection: val('sel-dunnage-section', '200x200'),
      cargoSoil: val('sel-cargo-soil', 'concrete'), slopeDeg: Number(st?.groundSlopeDeg ?? parseFloat(val('rng-ground-slope', 0))),
      hookPosY: Number.isFinite(phy?.hookPos?.y) ? phy.hookPos.y : null,
      drawerOpen: Boolean(doc?.getElementById('right-side-drawer')?.classList?.contains('drawer-open')),
      cameraPos: camera?.position ? { x: camera.position.x, y: camera.position.y, z: camera.position.z } : null,
      controlsTarget: controls?.target ? { x: controls.target.x, y: controls.target.y, z: controls.target.z } : null,
      camFollow: st?.cameraFollow ? {
        behavior: st.cameraFollow.behavior, enabled: st.cameraFollow.enabled,
        smart: st.cameraFollow.smart, userManual: st.cameraFollow.userManual
      } : null
    };
    return snapshot;
  };

  const captureCameraPoseIfMissing = ({ camera = null, controls = null } = {}) => {
    if (!snapshot) return;
    if (!snapshot.cameraPos && camera?.position) snapshot.cameraPos = { x: camera.position.x, y: camera.position.y, z: camera.position.z };
    if (!snapshot.controlsTarget && controls?.target) snapshot.controlsTarget = { x: controls.target.x, y: controls.target.y, z: controls.target.z };
  };

  const restoreWorkspaceSnapshot = ({ camera = null, controls = null } = {}) => {
    const snap = snapshot, st = getState(), phy = getPhy();
    setProjection(false); healAndResetRigPreservingCargo();
    if (snap) {
      setSiteControls({ dunnageQty: snap.dunnageQty, dunnageSection: snap.dunnageSection, cargoSoil: snap.cargoSoil, slopeDeg: snap.slopeDeg, rampSec: 0 });
      setWeather({ windMs: snap.windMs, gust: snap.gust, rainMmH: snap.rainMmH, fractureOn: snap.fractureOn, rampSec: 0 });
      if (st?.wind) { st.wind.baseSpeedMps = snap.windMs; st.wind.speedMps = snap.windMs; st.wind.enabled = snap.windMs > 0.01; }
      if (st?.weather) { st.weather.rainBaseMmH = snap.rainMmH; st.weather.rainMmH = snap.rainMmH; }
      if (phy && snap.hookPosY != null && phy.hookPos && phy.hookTarget) { phy.hookPos.y = snap.hookPosY; phy.hookTarget.y = snap.hookPosY; }
      setInputVal('sel-gfx-preset', snap.preset, 'change'); setToggleButton('btn-xray', snap.xrayCargo);
      if (snap.displayOptions && st?.displayOptions) { Object.assign(st.displayOptions, snap.displayOptions); if (typeof window !== 'undefined') window.syncDisplayOptionsUI?.(); }
      if (snap.mode2D) setProjection(true);
      if (camera?.position && snap.cameraPos) camera.position.set(snap.cameraPos.x, snap.cameraPos.y, snap.cameraPos.z);
      if (controls?.target && snap.controlsTarget) controls.target.set(snap.controlsTarget.x, snap.controlsTarget.y, snap.controlsTarget.z);
      if (controls) controls.enabled = true;
      if (st?.cameraFollow && snap.camFollow) { Object.assign(st.cameraFollow, snap.camFollow); if (typeof window !== 'undefined') window.syncCameraFollowUI?.(); }
      if (snap.drawerOpen) clickEl('#btn-toggle-drawer');
    }
    snapshot = null;
  };

  const execute = (action, params = {}) => {
    closeUiPanels();
    switch (action) {
      case 'cinemaReveal': prewarmDemoEnvironments(); setProjection(false); setOverlays({ ...params, instantAtmo: true }); setWeather(params); break;
      case 'setVisualOverlays':
      case 'setAtmosphere':
      case 'setFocusInspect': setOverlays(params); break;
      case 'setProjectionAndTheme': setOverlays(params); if (params.mode2D !== undefined) setProjection(params.mode2D); break;
      case 'setSkyAndSite': setOverlays(params); setSiteControls(params); break;
      case 'pretension':
      case 'pretensionSmooth': transitions.startHoistSCurve('pretension'); break;
      case 'trialLift':
      case 'trialLiftSmooth': transitions.startHoistSCurve('trialLift'); break;
      case 'setWeatherAndSway': setWeather(params); if (params.sway) clickEl('#btn-swing-test'); break;
      case 'cutDynamicCable': cutNextLiveCable(params.preferTier || 'lower', params); break;
      case 'safeRecoveryLift':
        setProjection(false); healAndResetRigPreservingCargo();
        setSiteControls({ ...params, rampSec: 0 }); setWeather(params); setOverlays(params);
        transitions.startHoistSCurve('trialLift'); break;
      case 'outroCraneOut': setOverlays(params); break;
      default: break;
    }
  };

  return {
    execute, clearAllTechOverlays, applyTimeLapseAt: applyTimeLapseAtmosphere, cutNextLiveCable,
    stepTransitions: (dt) => transitions.step(dt),
    captureWorkspaceSnapshot, captureCameraPoseIfMissing, restoreWorkspaceSnapshot,
    restoreCleanWorkspace: restoreWorkspaceSnapshot, closeUiPanels
  };
}
