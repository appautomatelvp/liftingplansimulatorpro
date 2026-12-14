// @purpose: Phòng thí nghiệm 3D độc lập cho Tab 3 Ngáng QC/STS trên /academy/ & /vi/cam-nang/ (Lazy-Load 0 KB khi chưa bấm, dọn sạch VRAM khi rời tab)
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { STS_ISO, STS_FLIPPER_KEYS, resolveStsIsoTargets } from '../core/StsSpreaderIsoSpecs.js';
import { createIsoStsSpreader } from '../graphics/StsSpreaderIsoBuilder.js';
import { buildSampleContainerGroup, disposeGroupMeshes, buildStsLabToAppUrl, renderStsLabHtml } from './academy_sts_lab_ui.js';

export { buildStsLabToAppUrl };

export function mountAcademyStsLab(hostEl, lang = 'vi') {
  if (!hostEl || typeof document === 'undefined') return { destroy: () => {} };
  const isEn = lang === 'en';
  const state = {
    mode: '40ft',
    locked: true,
    showCargo: true,
    highlightLiftingPoints: false,
    flippers: { FL: 0, FR: 0, RL: 0, RR: 0 }
  };

  hostEl.innerHTML = renderStsLabHtml(isEn);
  const canvasHost = hostEl.querySelector('[data-sts-canvas]');
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0b1220);

  const w0 = Math.max(320, canvasHost.clientWidth || 720);
  const h0 = Math.max(260, canvasHost.clientHeight || 450);
  const camera = new THREE.PerspectiveCamera(40, w0 / h0, 0.1, 140);
  camera.position.set(9.8, 5.2, 10.6);

  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(w0, h0);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  canvasHost.appendChild(renderer.domElement);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.target.set(0, 0.3, 0);

  scene.add(new THREE.HemisphereLight(0xdbeafe, 0x1e293b, 0.95));
  const dir = new THREE.DirectionalLight(0xffffff, 1.45);
  dir.position.set(10, 16, 11);
  dir.castShadow = true;
  dir.shadow.mapSize.set(1024, 1024);
  scene.add(dir);
  const fill = new THREE.DirectionalLight(0x93c5fd, 0.55);
  fill.position.set(-9, 6, -8);
  scene.add(fill);

  const grid = new THREE.GridHelper(24, 24, 0x475569, 0x1e293b);
  grid.position.y = -2.60;
  scene.add(grid);

  const sts = createIsoStsSpreader({ ...state, withHeadblock: true, seated: true });
  scene.add(sts.group);

  let sampleCargo = null;
  const rebuildSampleCargo = () => {
    if (sampleCargo) {
      scene.remove(sampleCargo);
      disposeGroupMeshes(sampleCargo);
      sampleCargo = null;
    }
    if (state.showCargo) {
      sampleCargo = buildSampleContainerGroup(state.mode);
      scene.add(sampleCargo);
    }
  };

  const syncUi = () => {
    const m = sts.getBoundsMetrics(0);
    const lugs = sts.getLiftingPointsLocal(0);
    hostEl.querySelectorAll('[data-sts-mode]').forEach((b) => {
      b.classList.toggle('is-on', b.getAttribute('data-sts-mode') === state.mode);
    });
    const lockBtn = hostEl.querySelector('[data-sts-lock-toggle]');
    if (lockBtn) {
      lockBtn.classList.toggle('is-ok', state.locked);
      lockBtn.textContent = state.locked
        ? (isEn ? '🔒 Twistlocks: 90° LOCKED' : '🔒 Gù Twistlock: KHÓA 90°')
        : (isEn ? '🔓 Twistlocks: 0° UNLOCKED' : '🔓 Gù Twistlock: MỞ 0°');
    }
    const allDown = STS_FLIPPER_KEYS.every((k) => state.flippers[k] < 90);
    const flipAllBtn = hostEl.querySelector('[data-sts-flippers-all]');
    if (flipAllBtn) {
      flipAllBtn.classList.toggle('is-on', allDown);
      flipAllBtn.textContent = allDown
        ? (isEn ? '🛡️ Flippers: DOWN (0°)' : '🛡️ Flippers: ĐANG MỞ (0°)')
        : (isEn ? '🛡️ Flippers: STOWED (180°)' : '🛡️ Flippers: GẬP GỌN (180°)');
    }
    hostEl.querySelectorAll('[data-sts-flip]').forEach((b) => {
      const k = b.getAttribute('data-sts-flip');
      const down = state.flippers[k] < 90;
      b.classList.toggle('is-on', down);
      b.textContent = `${k} ${down ? '0°' : '180°'}`;
    });
    const cargoBtn = hostEl.querySelector('[data-sts-cargo-toggle]');
    if (cargoBtn) {
      cargoBtn.classList.toggle('is-on', state.showCargo);
      cargoBtn.textContent = isEn
        ? (state.showCargo ? '📦 Sample Container: ON' : '📦 Sample Container: OFF')
        : (state.showCargo ? '📦 Container mẫu: HIỆN' : '📦 Container mẫu: ẨN');
    }
    const lugBtn = hostEl.querySelector('[data-sts-lugs-toggle]');
    if (lugBtn) {
      lugBtn.classList.toggle('is-on', state.highlightLiftingPoints);
      lugBtn.textContent = isEn
        ? (state.highlightLiftingPoints ? '🪝 OOG Pad-Eyes: ON' : '🪝 Highlight Pad-Eyes')
        : (state.highlightLiftingPoints ? '🪝 Tai cẩu 40T: BẬT' : '🪝 Soi Tai cẩu 40T');
    }
    const pill = hostEl.querySelector('[data-sts-status-pill]');
    if (pill) pill.textContent = `${m.effMode.toUpperCase()} · SWL ${m.swlT}T · TARE ${m.tareT}T`;
    const met = hostEl.querySelector('[data-sts-metrics]');
    if (met) {
      met.innerHTML = `
        <div>${isEn ? 'Ext. Span (L×W)' : 'Phủ bì (D×R)'}<b>${m.extLenM.toFixed(3)} × ${m.extWidthM.toFixed(3)} m</b></div>
        <div>${isEn ? 'Twistlock Pitch' : 'Tâm 4 Gù ISO'}<b>${m.twistlockSpanX.toFixed(3)} × ${m.twistlockSpanZ.toFixed(3)} m</b></div>
        <div>${isEn ? 'SWL / Self-Weight' : 'Tải SWL / Tự trọng'}<b>${m.swlT} t / ${m.tareT} t</b></div>
        <div>${isEn ? '4× Pad-Eye Bore' : '4× Tai cẩu OOG'}<b>X=±${Math.abs(lugs[0].x).toFixed(3)}m · Z=±${STS_ISO.PADEYE_Z}m</b></div>`;
    }
    const launch = hostEl.querySelector('[data-sts-launch]');
    if (launch) launch.setAttribute('href', buildStsLabToAppUrl(state, lang));
  };

  const applyCamera = (preset) => {
    const t = resolveStsIsoTargets({ mode: state.mode, hasTwinLift: true });
    if (preset === 'top') { camera.position.set(0.01, 16.5, 0.01); controls.target.set(0, 0.4, 0); }
    else if (preset === 'end') { camera.position.set(t.xOuter + 2.8, 1.35, 2.7); controls.target.set(t.xOuter, 0.25, 0.7); }
    else if (preset === 'lug') { camera.position.set(t.xOuter - 1.4, -0.35, 2.35); controls.target.set(t.xOuter - 0.04, 0.18, 0.875); }
    else { camera.position.set(t.xOuter * 1.35 + 2.6, 4.8, 9.6); controls.target.set(0, 0.25, 0); }
    controls.update();
  };

  const onClick = (e) => {
    const modeBtn = e.target?.closest?.('[data-sts-mode]');
    if (modeBtn) {
      state.mode = modeBtn.getAttribute('data-sts-mode') || '40ft';
      sts.updateConfig({ mode: state.mode });
      rebuildSampleCargo();
      syncUi();
      return;
    }
    if (e.target?.closest?.('[data-sts-lock-toggle]')) {
      state.locked = !state.locked;
      sts.updateConfig({ locked: state.locked });
      syncUi();
      return;
    }
    if (e.target?.closest?.('[data-sts-flippers-all]')) {
      const next = STS_FLIPPER_KEYS.every((k) => state.flippers[k] < 90) ? 180 : 0;
      STS_FLIPPER_KEYS.forEach((k) => { state.flippers[k] = next; });
      sts.updateConfig({ flippers: state.flippers });
      syncUi();
      return;
    }
    const flipBtn = e.target?.closest?.('[data-sts-flip]');
    if (flipBtn) {
      const k = flipBtn.getAttribute('data-sts-flip');
      state.flippers[k] = state.flippers[k] < 90 ? 180 : 0;
      sts.updateConfig({ flippers: state.flippers });
      syncUi();
      return;
    }
    if (e.target?.closest?.('[data-sts-cargo-toggle]')) {
      state.showCargo = !state.showCargo;
      sts.updateConfig({ seated: state.showCargo });
      rebuildSampleCargo();
      syncUi();
      return;
    }
    if (e.target?.closest?.('[data-sts-lugs-toggle]')) {
      state.highlightLiftingPoints = !state.highlightLiftingPoints;
      sts.updateConfig({ highlightLiftingPoints: state.highlightLiftingPoints });
      if (state.highlightLiftingPoints) applyCamera('lug');
      syncUi();
      return;
    }
    const camBtn = e.target?.closest?.('[data-sts-cam]');
    if (camBtn) applyCamera(camBtn.getAttribute('data-sts-cam'));
  };
  hostEl.addEventListener('click', onClick);

  const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => {
    const nw = Math.max(300, canvasHost.clientWidth || 720);
    const nh = Math.max(240, canvasHost.clientHeight || 450);
    camera.aspect = nw / nh;
    camera.updateProjectionMatrix();
    renderer.setSize(nw, nh);
  }) : null;
  ro?.observe(canvasHost);

  rebuildSampleCargo();
  syncUi();

  let rafId = null, lastT = performance.now(), disposed = false;
  const animate = (now) => {
    if (disposed) return;
    rafId = requestAnimationFrame(animate);
    const dt = Math.min(0.05, Math.max(0.001, (now - lastT) / 1000));
    lastT = now;
    sts.stepAnimation(dt);
    controls.update();
    renderer.render(scene, camera);
  };
  rafId = requestAnimationFrame(animate);

  return {
    sts,
    destroy: () => {
      if (disposed) return;
      disposed = true;
      hostEl.removeEventListener('click', onClick);
      if (rafId != null) cancelAnimationFrame(rafId);
      ro?.disconnect();
      sts.dispose();
      if (sampleCargo) disposeGroupMeshes(sampleCargo);
      grid.geometry?.dispose?.();
      grid.material?.dispose?.();
      controls.dispose();
      renderer.dispose();
      renderer.domElement?.remove();
    }
  };
}
