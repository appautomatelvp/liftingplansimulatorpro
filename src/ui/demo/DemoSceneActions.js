// @purpose: Thực thi các lệnh biến đổi cảnh 3D cho chế độ Demo (đổi hàng/dầm/cáp, thời tiết gió mưa, ánh sáng ngày/đêm, 2D/3D, cắt cáp 6-DOF và khôi phục sạch — luôn giữ hook_only không dùng cẩu 3D)

function clickEl(selector) {
  const el = typeof document !== 'undefined' ? document.querySelector(selector) : null;
  if (el && typeof el.click === 'function') { el.click(); return true; }
  return false;
}

function setInputVal(id, value, eventName = 'input') {
  const el = typeof document !== 'undefined' ? document.getElementById(id) : null;
  if (!el) return false;
  el.value = String(value);
  el.dispatchEvent(new Event(eventName, { bubbles: true }));
  if (eventName !== 'change') el.dispatchEvent(new Event('change', { bubbles: true }));
  return true;
}

function setCheckbox(id, checked) {
  const el = typeof document !== 'undefined' ? document.getElementById(id) : null;
  if (!el) return false;
  if (Boolean(el.checked) !== Boolean(checked)) {
    el.checked = Boolean(checked);
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }
  return true;
}

function setToggleButton(id, wantActive) {
  const el = typeof document !== 'undefined' ? document.getElementById(id) : null;
  if (!el) return false;
  const isAct = el.classList.contains('active');
  if (isAct !== Boolean(wantActive)) el.click();
  return true;
}

/**
 * Creates a clean action executor wired to the existing SafeLift3D UI & runtime
 * without touching any [LOCKED] files or 3D cranes (strictly `hook_only`).
 */
export function createDemoSceneActions(runtime = null) {
  const getState = () => runtime?.state || window.__LIFTING_RUNTIME__?.state || null;
  const getPhy = () => runtime?.phy || window.__LIFTING_RUNTIME__?.phy || null;

  const ensureHookOnly = () => {
    const st = getState();
    if (st && st.craneType && st.craneType !== 'hook_only') {
      clickEl('[data-crane="hook_only"]');
    }
  };

  const closeDrawer = () => {
    const drawer = document.getElementById('right-side-drawer');
    if (drawer && drawer.classList.contains('drawer-open')) {
      clickEl('#btn-close-drawer');
    }
  };

  const setAtmosphere = ({ preset, vectors, cad, xray, ruler } = {}) => {
    if (preset) setInputVal('sel-gfx-preset', preset, 'change');
    if (vectors !== undefined) setToggleButton('btn-toggle-vectors', vectors);
    if (cad !== undefined) setToggleButton('btn-toggle-cad-edges', cad);
    if (xray !== undefined) setToggleButton('btn-xray', xray);
    if (ruler !== undefined) setCheckbox('chk-disp-ruler', ruler);
  };

  const setWeather = ({ windMs, gust, rainMmH, fractureOn } = {}) => {
    if (windMs !== undefined) setInputVal('rng-wind-speed', windMs, 'input');
    if (gust !== undefined) setCheckbox('chk-wind-gust', gust);
    if (rainMmH !== undefined) setInputVal('rng-rain-mmh', rainMmH, 'input');
    if (fractureOn !== undefined && window.SafeLiftStructuralDamage) {
      window.SafeLiftStructuralDamage.setEnabled(Boolean(fractureOn));
    }
  };

  const setProjection = (mode2D) => {
    clickEl(mode2D ? '#btn-proj-2d' : '#btn-proj-3d');
  };

  const selectCargo = (cargo) => {
    if (!cargo) return;
    clickEl(`#cargo-library .card-btn[data-cargo="${cargo}"]`);
  };

  const selectBeam = (beam) => {
    if (!beam) return;
    clickEl(`.card-btn[data-beam="${beam}"]`);
  };

  const selectSling = (sling) => {
    if (!sling) return;
    clickEl(`.card-btn[data-sling="${sling}"]`);
  };

  const performCut = (role = 'leg', index = 0, shake = 0.35) => {
    const st = getState();
    const phy = getPhy();
    if (!st || !phy) return false;
    const gearArr = role === 'upper' ? st.gear?.uppers : st.gear?.legs;
    if (Array.isArray(gearArr) && gearArr[index]) gearArr[index].broken = true;
    const simCable = (phy.cables || []).find((c) => c && c.role === role && c.index === index);
    if (simCable) simCable.broken = true;
    window.SafeLiftUnifiedPhysics?.cutCable?.(index, role);
    if (shake > 0) phy.shakeAmp = Math.max(phy.shakeAmp || 0, shake);
    return true;
  };

  const execute = (action, params = {}) => {
    closeDrawer();
    ensureHookOnly();

    switch (action) {
      case 'setupScene':
        clickEl('#btn-hard-reset');
        setProjection(false);
        selectCargo(params.cargo);
        selectBeam(params.beam);
        selectSling(params.sling);
        setAtmosphere(params);
        setWeather(params);
        break;

      case 'swapRig':
        selectCargo(params.cargo);
        selectBeam(params.beam);
        selectSling(params.sling);
        setAtmosphere(params);
        break;

      case 'setAtmosphere':
        setAtmosphere(params);
        break;

      case 'morphParams':
        if (params.beamL !== undefined) setInputVal('inp-beamL', params.beamL, 'input');
        if (params.sling) selectSling(params.sling);
        if (params.cogX !== undefined) setInputVal('inp-cogX', params.cogX, 'input');
        if (params.cogZ !== undefined) setInputVal('inp-cogZ', params.cogZ, 'input');
        break;

      case 'setProjectionAndTheme':
        if (params.sling) selectSling(params.sling);
        if (params.cogX !== undefined) setInputVal('inp-cogX', params.cogX, 'input');
        if (params.preset) setInputVal('sel-gfx-preset', params.preset, 'change');
        if (params.mode2D !== undefined) setProjection(params.mode2D);
        break;

      case 'pretensionAndPrep':
        if (params.mode2D !== undefined) setProjection(params.mode2D);
        if (params.preset) setInputVal('sel-gfx-preset', params.preset, 'change');
        if (params.beamL !== undefined) setInputVal('inp-beamL', params.beamL, 'input');
        clickEl('#btn-pretension');
        break;

      case 'trialLift':
        clickEl('#btn-test-lift');
        break;

      case 'setWeatherStorm':
        setAtmosphere(params);
        setWeather(params);
        break;

      case 'triggerSwing':
        clickEl('#btn-swing-test');
        break;

      case 'cutCable':
        performCut(params.role || 'leg', params.index ?? 0, params.shake ?? 0.35);
        break;

      case 'cutUpperBoth':
        performCut('upper', 0, params.shake ?? 0.5);
        performCut('upper', 1, params.shake ?? 0.5);
        break;

      case 'resetAndLift':
        clickEl('#btn-hard-reset');
        setProjection(false);
        selectCargo(params.cargo);
        selectBeam(params.beam);
        selectSling(params.sling);
        if (params.cogX !== undefined) setInputVal('inp-cogX', params.cogX, 'input');
        setAtmosphere(params);
        setWeather(params);
        clickEl('#btn-test-lift');
        break;

      case 'outroGlide':
        setAtmosphere({ vectors: false, cad: false, xray: false });
        break;

      default:
        break;
    }
  };

  const restoreCleanWorkspace = () => {
    setProjection(false);
    setWeather({ windMs: 3.5, gust: false, rainMmH: 0 });
    setAtmosphere({ preset: 'liebherr_studio', vectors: false, cad: false, xray: false, ruler: false });
    clickEl('#btn-hard-reset');
    clickEl('#btn-cam-cinema');
  };

  return { execute, restoreCleanWorkspace, ensureHookOnly, closeDrawer };
}
