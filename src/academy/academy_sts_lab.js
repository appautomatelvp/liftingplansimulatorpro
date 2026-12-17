// @purpose: Phòng thí nghiệm 3D Tab 3 Ngáng QC/STS trên /academy/ & /vi/cam-nang/ đạt 100% tính năng STS.html (6 dòng, Force Chain sống, Lazy-Load 0 KB, dọn sạch VRAM)
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { STS_FLIPPER_KEYS, computeStsTargets } from '../core/sts/StsSuiteSpecs.js';
import { createStsFleetSuite } from '../graphics/sts/StsSuiteAssembler.js';
import { createStsLabCargoAndRig } from './academy_sts_lab_cargo.js';
import { buildStsLabToAppUrl, renderStsLabHtml, syncStsLabUi } from './academy_sts_lab_ui.js';
import '../styles/tactical_loading_overlay.css';
import { createTacticalLoadingController } from '../ui/TacticalLoadingController.js';
import { compileSceneShadersAsync } from '../graphics/AsyncTimeSlicedPrewarmer.js';

export { buildStsLabToAppUrl };

export function mountAcademyStsLab(hostEl, lang = 'vi', opts = {}) {
  if (!hostEl || typeof document === 'undefined') return { destroy: () => {} };
  const isEn = lang === 'en';
  const state = {
    fleet: opts?.initialFleet || 'twin_sts', mode: '40ft', isoCode: '42G1', paintHex: 'auto', autoContrast: true, multiColor: true,
    twinGap: 0.400, tandemGap: 0.400,
    locked: true, landed: true, showHeadblock: true, showRopes: true,
    showCargo: true, showGhostISO: false, showCellGuide: false,
    highlightLiftingPoints: false, hookSwivel: 0, autoSpin: false,
    hoistY: 0, autoCycle: false, cargoTonnes: 32, weatheringPct: 65,
    flippers: { FL: 180, FR: 180, RL: 180, RR: 180 }
  };

  hostEl.innerHTML = renderStsLabHtml(isEn);
  const canvasHost = hostEl.querySelector('[data-sts-canvas]');
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0b1220);

  const w0 = Math.max(320, canvasHost.clientWidth || 720);
  const h0 = Math.max(260, canvasHost.clientHeight || 480);
  const camera = new THREE.PerspectiveCamera(40, w0 / h0, 0.1, 180);
  camera.position.set(11.4, 5.8, 12.2);

  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.setSize(w0, h0);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.10;
  canvasHost.appendChild(renderer.domElement);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true; controls.dampingFactor = 0.08;
  controls.target.set(0, 0.8, 0);

  scene.add(new THREE.HemisphereLight(0xdbeafe, 0x1e293b, 0.95));
  const dir = new THREE.DirectionalLight(0xffffff, 1.48);
  dir.position.set(11, 18, 12); dir.castShadow = true; dir.shadow.mapSize.set(1024, 1024);
  scene.add(dir);
  const fill = new THREE.DirectionalLight(0x93c5fd, 0.58);
  fill.position.set(-10, 7, -9); scene.add(fill);
  const grid = new THREE.GridHelper(28, 28, 0x475569, 0x1e293b);
  grid.position.y = -2.60; scene.add(grid);

  const stsLoader = createTacticalLoadingController({ hostEl: canvasHost, mode: 'full', lang: isEn ? 'en' : 'vi', title: isEn ? 'STS LAB // PREWARMING 3D RIG' : 'PHÒNG LAB STS // KHỞI TẠO MÔ HÌNH 3D' });
  stsLoader.begin({ immediate: true, phaseKey: 'decode' });
  const suite = createStsFleetSuite(state);
  scene.add(suite.group);
  let idleSleeping = false;
  let lastActivityAt = performance.now();
  let renderCount = 0;
  const IDLE_SLEEP_MS = 1000;
  const wakeRender = () => {
    lastActivityAt = performance.now();
    idleSleeping = false;
  };
  const cargoRig = createStsLabCargoAndRig(suite.mats, { onAsyncReady: wakeRender });
  scene.add(cargoRig.group);

  const applyCamera = (preset) => {
    const t = computeStsTargets(state.fleet, state.mode, state.twinGap, state.tandemGap);
    const baseY = suite.group.position.y || 0;
    if (preset === 'top') { camera.position.set(0.01, baseY + 18.5, 0.01); controls.target.set(0, baseY + 0.6, 0); }
    else if (preset === 'end') { camera.position.set(t.xOuter + 3.0, baseY + 1.6, 3.2); controls.target.set(t.xOuter, baseY + 0.5, 0.8); }
    else if (preset === 'lug') { camera.position.set(t.xOuter - 2.4, baseY + 1.5, 4.0); controls.target.set(t.xOuter - 0.1, baseY + 0.4, 0.7); }
    else if (preset === 'hpu') { camera.position.set(-2.4, baseY + 2.9, -3.1); controls.target.set(-0.3, baseY + 1.2, -0.3); }
    else if (preset === 'hook') { camera.position.set(5.8, baseY + 1.8, 7.2); controls.target.set(0, Math.max(0.6, baseY - 0.3), 0); }
    else if (preset === 'cell') { camera.position.set(t.extLenM * 0.85, baseY + 2.6, 0.01); controls.target.set(0, baseY + 0.6, 0); }
    else { camera.position.set(Math.max(8.5, t.xOuter * 1.45 + 2.8), baseY + 5.4, Math.max(9.8, t.extWidthM * 2.4 + 4.2)); controls.target.set(0, baseY + 0.6, 0); }
    controls.update();
  };

  let liveCargoY = 0;
  const computeRigElevation = () => {
    const isSling = (state.fleet === 'hook_beam' || state.fleet === 'headblock') && state.showCargo;
    const slingOffsetY = isSling ? (state.fleet === 'hook_beam' ? 2.45 : 1.85) : 0;
    const hTaut = state.fleet === 'hook_beam' ? 0.35 : (state.fleet === 'headblock' ? 0.30 : 0);
    liveCargoY = isSling ? Math.max(0, suite.live.hoistY - hTaut) : (state.showCargo && state.locked ? suite.live.hoistY : 0);
    suite.group.position.y = suite.live.hoistY + slingOffsetY;
    return suite.group.position.y;
  };

  controls.addEventListener('change', wakeRender);
  renderer.domElement.addEventListener('pointerdown', wakeRender);
  renderer.domElement.addEventListener('wheel', wakeRender, { passive: true });

  const syncUi = () => syncStsLabUi(hostEl, state, suite, cargoRig, liveCargoY, isEn, lang);
  const pushSuite = (instant = false) => {
    wakeRender();
    suite.setState(state, instant);
    cargoRig.syncLayout(state);
    const rootY = computeRigElevation();
    cargoRig.updateSlingsAndCargoPose(state, rootY, liveCargoY, THREE.MathUtils.degToRad(suite.live.hookSwivel));
    syncUi();
  };

  const onClick = (e) => {
    const flBtn = e.target?.closest?.('[data-sts-fleet]');
    if (flBtn) { state.fleet = flBtn.getAttribute('data-sts-fleet'); state.autoCycle = false; pushSuite(false); applyCamera(state.fleet === 'hook_beam' || state.fleet === 'ohf' ? 'hook' : 'hero'); return; }
    const mBtn = e.target?.closest?.('[data-sts-mode]');
    if (mBtn && !mBtn.disabled) { state.mode = mBtn.getAttribute('data-sts-mode'); pushSuite(false); return; }
    if (e.target?.closest?.('[data-smart-cycle="sts-size"]')) {
      const order = ['20ft', '30ft', '40ft', '45ft', '2x20ft_sep'];
      const cur = state.mode === '2x20ft_cell' ? '2x20ft_sep' : state.mode;
      state.mode = order[(order.indexOf(cur) + 1) % order.length];
      pushSuite(false); return;
    }
    const tpBtn = e.target?.closest?.('[data-sts-tgap-preset]');
    if (tpBtn) {
      state.tandemGap = Number(tpBtn.getAttribute('data-sts-tgap-preset')) / 1000;
      const sl = hostEl.querySelector('[data-sts-tandem-gap]'); if (sl) sl.value = String(Math.round(state.tandemGap * 1000));
      pushSuite(false); return;
    }
    const paintBtn = e.target?.closest?.('[data-sts-paint]');
    if (paintBtn) { state.paintHex = paintBtn.getAttribute('data-sts-paint'); state.autoContrast = false; state.multiColor = false; pushSuite(false); return; }
    if (e.target?.closest?.('[data-sts-multicolor]')) { state.multiColor = !state.multiColor; if (state.multiColor) { state.autoContrast = true; state.paintHex = 'auto'; } pushSuite(false); return; }
    if (e.target?.closest?.('[data-sts-panel-collapse]')) { hostEl.querySelector('.sts-lab-shell')?.classList.toggle('is-panel-collapsed'); wakeRender(); return; }
    if (e.target?.closest?.('[data-sts-lock-toggle]')) { state.locked = !state.locked; pushSuite(false); return; }
    if (e.target?.closest?.('[data-sts-flippers-all]')) {
      const next = STS_FLIPPER_KEYS.every((k) => state.flippers[k] < 90) ? 180 : 0;
      STS_FLIPPER_KEYS.forEach((k) => { state.flippers[k] = next; }); pushSuite(false); return;
    }
    const fBtn = e.target?.closest?.('[data-sts-flip]');
    if (fBtn) { const k = fBtn.getAttribute('data-sts-flip'); state.flippers[k] = state.flippers[k] < 90 ? 180 : 0; pushSuite(false); return; }
    if (e.target?.closest?.('[data-sts-autospin]')) { state.autoSpin = !state.autoSpin; syncUi(); return; }
    const tog = e.target?.closest?.('[data-sts-toggle]');
    if (tog) { const key = tog.getAttribute('data-sts-toggle'); state[key] = !state[key]; pushSuite(false); return; }
    const act = e.target?.closest?.('[data-sts-action]');
    if (act) {
      const a = act.getAttribute('data-sts-action');
      if (a === 'lock_lift') { state.autoCycle = false; state.locked = true; state.hoistY = 2.6; }
      else if (a === 'land_release') { state.autoCycle = false; state.hoistY = 0; state.locked = false; }
      else if (a === 'auto_cycle') { state.autoCycle = !state.autoCycle; }
      const hsl = hostEl.querySelector('[data-sts-hoist]'); if (hsl) hsl.value = state.hoistY.toFixed(2);
      pushSuite(false); return;
    }
    const cBtn = e.target?.closest?.('[data-sts-cam]');
    if (cBtn) applyCamera(cBtn.getAttribute('data-sts-cam'));
  };

  const onInput = (e) => {
    const el = e.target;
    if (el.matches?.('[data-sts-twin-gap]')) { state.twinGap = Number(el.value) / 1000; pushSuite(false); }
    else if (el.matches?.('[data-sts-tandem-gap]')) { state.tandemGap = Number(el.value) / 1000; pushSuite(false); }
    else if (el.matches?.('[data-sts-swivel]')) { state.hookSwivel = Number(el.value); state.autoSpin = false; pushSuite(false); }
    else if (el.matches?.('[data-sts-hoist]')) { state.hoistY = Number(el.value); state.autoCycle = false; pushSuite(false); }
    else if (el.matches?.('[data-sts-weather]')) { state.weatheringPct = Number(el.value); pushSuite(false); }
    else if (el.matches?.('[data-sts-mass]')) { state.cargoTonnes = Number(el.value); syncUi(); }
  };

  const onChange = (e) => {
    const el = e.target;
    if (el.matches?.('[data-sts-iso-select]')) { state.isoCode = el.value; pushSuite(false); }
  };

  hostEl.addEventListener('click', onClick);
  hostEl.addEventListener('input', onInput);
  hostEl.addEventListener('change', onChange);
  const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => {
    const nw = Math.max(300, canvasHost.clientWidth || 720);
    const nh = Math.max(240, canvasHost.clientHeight || 480);
    camera.aspect = nw / nh; camera.updateProjectionMatrix(); renderer.setSize(nw, nh);
    wakeRender();
  }) : null;
  ro?.observe(canvasHost);
  pushSuite(true);
  let disposed = false;
  Promise.resolve().then(async () => {
    try {
      if (disposed) return;
      stsLoader.setPhase('mesh', 55);
      await compileSceneShadersAsync(renderer, scene, camera, ({ phase, pct }) => {
        if (!disposed) stsLoader.setPhase(phase, pct);
      });
    } finally {
      if (!disposed) { stsLoader.finish(); wakeRender(); }
    }
  });

  let rafId = null; let lastT = performance.now(); let cycT = 0; let uiAcc = 0;
  const animate = (now) => {
    if (disposed) return;
    rafId = requestAnimationFrame(animate);
    const dt = Math.min(0.05, Math.max(0.001, (now - lastT) / 1000));
    lastT = now;
    const isAnimating = state.autoSpin || state.autoCycle;
    if (state.autoSpin && state.fleet === 'hook_beam') {
      state.hookSwivel = (state.hookSwivel + dt * 42) % 360;
      suite.setState({ hookSwivel: state.hookSwivel }, false);
    }
    if (state.autoCycle) {
      cycT += dt;
      const p = (cycT % 8) / 8;
      state.locked = p > 0.12 && p < 0.88;
      state.hoistY = p < 0.2 ? 0 : (p < 0.5 ? ((p - 0.2) / 0.3) * 2.8 : (p < 0.8 ? (1 - (p - 0.5) / 0.3) * 2.8 : 0));
      suite.setState({ locked: state.locked, hoistY: state.hoistY }, false);
    }
    const poseChanged = suite.step(dt);
    const controlsMoved = controls.update();
    if (isAnimating || poseChanged || controlsMoved) {
      lastActivityAt = now;
      idleSleeping = false;
    } else if (now - lastActivityAt >= IDLE_SLEEP_MS) {
      idleSleeping = true;
      return;
    }
    const rootY = computeRigElevation();
    cargoRig.updateSlingsAndCargoPose(state, rootY, liveCargoY, THREE.MathUtils.degToRad(suite.live.hookSwivel));
    uiAcc += dt;
    if ((isAnimating || poseChanged) && uiAcc > 0.15) { uiAcc = 0; syncUi(); }
    renderer.render(scene, camera);
    renderCount += 1;
  };
  rafId = requestAnimationFrame(animate);

  return {
    sts: suite,
    wakeRender,
    getIdleSleepState: () => ({ sleeping: idleSleeping, renderCount, idleThresholdMs: IDLE_SLEEP_MS }),
    setFleet: (f, m) => { state.fleet = f; if (m) state.mode = m; pushSuite(true); },
    destroy: () => {
      if (disposed) return;
      disposed = true;
      controls.removeEventListener('change', wakeRender);
      renderer.domElement.removeEventListener('pointerdown', wakeRender);
      renderer.domElement.removeEventListener('wheel', wakeRender);
      hostEl.removeEventListener('click', onClick); hostEl.removeEventListener('input', onInput); hostEl.removeEventListener('change', onChange);
      if (rafId != null) cancelAnimationFrame(rafId);
      ro?.disconnect();
      suite.dispose(); cargoRig.dispose(); stsLoader.destroy();
      grid.geometry?.dispose?.(); grid.material?.dispose?.();
      controls.dispose(); renderer.dispose(); renderer.domElement?.remove();
    }
  };
}
