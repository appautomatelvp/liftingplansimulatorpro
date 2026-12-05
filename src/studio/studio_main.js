// @purpose: Bộ khởi chạy SafeLift3D Studio v4.6 (3 Bước Meshy-CAD, ánh sáng RoomEnvironment IBL CAD sáng, kéo thả điểm nâng 3D & đồng bộ tuyệt đối Collider/CoG/Port)

import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { TransformControls } from 'three/examples/jsm/controls/TransformControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { createDefaultManifest, validateAssetManifest } from '../core/AssetManifestSchema.js';
import { buildReferenceBaseMesh, applyAutoOrigin, renderStation1Datum } from './StudioDatumAndMeshStation.js';
import { renderStation2Materials } from './StudioMaterialStrengthStation.js';
import { renderStation3Colliders, renderColliderVisuals } from './StudioColliderCogStation.js';
import { renderStation4Ports, renderPortVisuals } from './StudioPortProtocolStation.js';
import { renderStation5Publish } from './StudioLiveTestAndPublish.js';

function bootStudio() {
  const host = document.getElementById('studio-canvas-host');
  const stationBody = document.getElementById('studio-station-body');
  const statusPill = document.getElementById('studio-status-pill');
  const metricsEl = document.getElementById('studio-mesh-metrics');
  const summaryEl = document.getElementById('studio-summary-box');
  const validEl = document.getElementById('studio-validation-box');
  if (!host || !stationBody) return;

  let isCadLight = true;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xe5e9ef);
  const camera = new THREE.PerspectiveCamera(40, Math.max(1, host.clientWidth) / Math.max(1, host.clientHeight), 0.02, 200);
  camera.position.set(6.5, 4.5, 7.5);

  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(Math.max(1, host.clientWidth), Math.max(1, host.clientHeight));
  host.appendChild(renderer.domElement);

  // RoomEnvironment IBL + 3-point CAD studio lighting so dark steel vessels stay bright & metallic
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  scene.environmentIntensity = 1.15;
  const hemiLight = new THREE.HemisphereLight(0xf8fafc, 0x94a3b8, 0.95);
  const keyLight = new THREE.DirectionalLight(0xffffff, 1.45);
  keyLight.position.set(10, 15, 11);
  const fillLight = new THREE.DirectionalLight(0xe0f2fe, 0.7);
  fillLight.position.set(-10, 8, -9);
  const rimLight = new THREE.DirectionalLight(0xfef3c7, 0.45);
  rimLight.position.set(4, 6, -12);
  scene.add(hemiLight, keyLight, fillLight, rimLight);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  const transformControls = new TransformControls(camera, renderer.domElement);
  transformControls.addEventListener('dragging-changed', (ev) => { controls.enabled = !ev.value; });
  scene.add(transformControls.getHelper ? transformControls.getHelper() : transformControls);

  let gridHelper = new THREE.GridHelper(16, 32, 0x94a3b8, 0xcbd5e1);
  scene.add(gridHelper);

  const assetHolder = new THREE.Group();
  const colliderGroup = new THREE.Group();
  const portGroup = new THREE.Group();
  const cogMarker = new THREE.Mesh(
    new THREE.SphereGeometry(0.14, 16, 16),
    new THREE.MeshBasicMaterial({ color: 0xf59e0b })
  );
  scene.add(assetHolder, colliderGroup, portGroup, cogMarker);

  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  let raycastPortCb = null, stepCleanup = null, activeStep = 1, assetRoot = null, rafId = 0;

  const setNdcFromClient = (x, y) => {
    const r = renderer.domElement.getBoundingClientRect();
    ndc.set(((x - r.left) / Math.max(1, r.width)) * 2 - 1, -((y - r.top) / Math.max(1, r.height)) * 2 + 1);
    raycaster.setFromCamera(ndc, camera);
  };
  const raycastSurface = (x, y) => { if (!assetRoot) return null; setNdcFromClient(x, y); const h = raycaster.intersectObject(assetRoot, true); return h.length ? h[0] : null; };
  const raycastPorts = (x, y) => { setNdcFromClient(x, y); const h = raycaster.intersectObjects(portGroup.children, true); return h.length ? (h[0].object?.userData?.portId || null) : null; };
  renderer.domElement.addEventListener('pointerdown', (ev) => {
    if (!raycastPortCb || ev.button !== 0 || transformControls.dragging) return;
    raycastPortCb(ev);
  });

  const manifest = createDefaultManifest({
    assetId: 'power_transformer_66t',
    role: 'cargo',
    labelVi: 'Máy Biến Áp Công Nghiệp 66T',
    labelEn: 'Industrial Power Transformer 66T',
    dimensionsSI: { L: 5.4, W: 2.9, H: 3.85 },
    massKg: 66000
  });

  const fitCameraToAsset = () => {
    if (!assetRoot) return;
    const box = new THREE.Box3().setFromObject(assetRoot);
    if (box.isEmpty()) return;
    const ctr = new THREE.Vector3(), sz = new THREE.Vector3();
    box.getCenter(ctr); box.getSize(sz);
    const radius = Math.max(sz.length() * 0.5, 0.15);
    const dist = Math.max(0.6, (radius / Math.sin((camera.fov * Math.PI) / 360)) * 1.25);
    controls.target.copy(ctr);
    camera.position.copy(ctr).add(new THREE.Vector3(0.7, 0.45, 0.85).normalize().multiplyScalar(dist));
    camera.near = Math.max(0.005, dist / 120);
    camera.far = Math.max(250, dist * 25);
    camera.updateProjectionMatrix();
    controls.update();
  };

  const syncCogMarker = () => {
    cogMarker.position.set(manifest.cogLocal[0] || 0, manifest.cogLocal[1] || 0, manifest.cogLocal[2] || 0);
  };

  const syncRightPanel = () => {
    const bindVal = (id, v) => { const el = document.getElementById(id); if (el && document.activeElement !== el) el.value = v; };
    bindVal('st-asset-id', manifest.assetId);
    bindVal('st-role', manifest.role);
    bindVal('st-label-vi', manifest.labelVi);
    bindVal('st-label-en', manifest.labelEn);
    summaryEl.innerHTML = [
      `• Kích thước SI: <b>${manifest.dimensionsSI.L.toFixed(2)} × ${manifest.dimensionsSI.W.toFixed(2)} × ${manifest.dimensionsSI.H.toFixed(2)} m</b>`,
      `• Khối lượng: <b>${manifest.massKg.toLocaleString()} kg</b> (${(manifest.massKg / 1000).toFixed(2)} T)`,
      `• Gốc: <b>${manifest.datum.originRule}</b>`,
      `• CoG: <b>[${manifest.cogLocal.map((v) => Number(v).toFixed(2)).join(', ')}] m</b>`,
      `• Colliders: <b>${manifest.colliders.length}</b> · Ports: <b>${manifest.ports.length}</b>`
    ].join('<br/>');
    const check = validateAssetManifest(manifest);
    validEl.innerHTML = check.valid
      ? '<span class="studio-ok">✅ Manifest v1.0.0 hợp lệ 100%</span>'
      : `<span class="studio-err">❌ ${check.errors.join('<br/>')}</span>`;
  };

  const syncGeometryAndOverlays = ({ refitColliders = false } = {}) => {
    if (!assetRoot) return;
    applyAutoOrigin(assetRoot, manifest.datum.originRule);
    const box = new THREE.Box3().setFromObject(assetRoot);
    const sz = new THREE.Vector3(), ctr = new THREE.Vector3();
    box.getSize(sz); box.getCenter(ctr);
    manifest.dimensionsSI.L = Math.max(0.01, Number(sz.x.toFixed(3)));
    manifest.dimensionsSI.H = Math.max(0.01, Number(sz.y.toFixed(3)));
    manifest.dimensionsSI.W = Math.max(0.01, Number(sz.z.toFixed(3)));
    if (refitColliders) {
      manifest.cogLocal = [Number(ctr.x.toFixed(3)), Number(ctr.y.toFixed(3)), Number(ctr.z.toFixed(3))];
      manifest.colliders = [{
        id: 'COLLIDER_AUTO_MAIN', shape: 'box', center: [...manifest.cogLocal],
        rotationEuler: [0, 0, 0], size: [manifest.dimensionsSI.L, manifest.dimensionsSI.H, manifest.dimensionsSI.W],
        materialClass: 'forged_steel'
      }];
      if (manifest.ports[0]) {
        manifest.ports[0].position = [Number(ctr.x.toFixed(3)), Number(box.max.y.toFixed(3)), Number(ctr.z.toFixed(3))];
      }
    }
    let tris = 0, calls = 0;
    assetRoot.traverse((o) => {
      if (!o.isMesh) return;
      calls++;
      const g = o.geometry;
      tris += g.index ? g.index.count / 3 : (g.attributes.position?.count || 0) / 3;
    });
    metricsEl.textContent = `${Math.round(tris).toLocaleString()} tris · ${calls} draw calls`;
    syncCogMarker();
    renderColliderVisuals(colliderGroup, manifest);
    renderPortVisuals(portGroup, manifest);
    fitCameraToAsset();
    syncRightPanel();
  };

  const setAssetRoot = (obj, opts = { refitColliders: true }) => {
    while (assetHolder.children.length) assetHolder.remove(assetHolder.children[0]);
    assetRoot = obj;
    assetHolder.add(assetRoot);
    syncGeometryAndOverlays(opts);
  };

  const ctx = {
    manifest, colliderGroup, portGroup, transformControls, rendererDomElement: renderer.domElement,
    raycastSurface, raycastPorts,
    registerStepCleanup: (fn) => { stepCleanup = fn; },
    attachTransform: (obj, mode = 'translate', onChange = null) => {
      transformControls.setMode(mode); transformControls.attach(obj); transformControls._onChangeCb = onChange;
    },
    detachTransform: () => { transformControls.detach(); transformControls._onChangeCb = null; },
    setRaycastPortCallback: (cb) => { raycastPortCb = cb; },
    getAssetRoot: () => assetRoot, setAssetRoot,
    syncAssetMetrics: () => syncGeometryAndOverlays({ refitColliders: false }),
    syncGeometryAndOverlays, syncCogMarker, syncRightPanel,
    resetAssetPose: () => syncGeometryAndOverlays({ refitColliders: false }),
    setStatus: (msg) => { if (statusPill) statusPill.textContent = msg; }
  };
  transformControls.addEventListener('objectChange', () => { transformControls._onChangeCb?.(); });

  const renderActiveStep = () => {
    stepCleanup?.(); stepCleanup = null;
    ctx.detachTransform(); ctx.setRaycastPortCallback(null);
    document.querySelectorAll('[data-studio-step]').forEach((b) => {
      b.classList.toggle('is-active', Number(b.dataset.studioStep) === activeStep);
    });
    if (activeStep === 1) renderStation1Datum(stationBody, ctx);
    else if (activeStep === 2) {
      stationBody.innerHTML = '<div id="st-s2-port"></div><div id="st-s2-col"></div><div id="st-s2-mat"></div>';
      renderStation4Ports(stationBody.querySelector('#st-s2-port'), ctx);
      renderStation3Colliders(stationBody.querySelector('#st-s2-col'), ctx);
      renderStation2Materials(stationBody.querySelector('#st-s2-mat'), ctx);
    } else renderStation5Publish(stationBody, ctx);
  };

  document.querySelectorAll('[data-studio-step]').forEach((btn) => {
    btn.addEventListener('click', () => { activeStep = Number(btn.dataset.studioStep); renderActiveStep(); });
  });
  document.getElementById('st-theme-toggle')?.addEventListener('click', (e) => {
    isCadLight = !isCadLight;
    document.body.classList.toggle('studio-theme-dark', !isCadLight);
    scene.background = new THREE.Color(isCadLight ? 0xe5e9ef : 0x060a12);
    scene.environmentIntensity = isCadLight ? 1.15 : 0.72;
    scene.remove(gridHelper); gridHelper.dispose?.();
    gridHelper = new THREE.GridHelper(16, 32, isCadLight ? 0x94a3b8 : 0xf59e0b, isCadLight ? 0xcbd5e1 : 0x1e293b);
    scene.add(gridHelper);
    e.currentTarget.textContent = isCadLight ? '☀️ Sáng CAD' : '🌙 Tối Studio';
  });
  document.getElementById('st-cam-fit')?.addEventListener('click', fitCameraToAsset);
  const onResize = () => {
    const w = Math.max(1, host.clientWidth), h = Math.max(1, host.clientHeight);
    camera.aspect = w / h; camera.updateProjectionMatrix(); renderer.setSize(w, h);
  };
  document.getElementById('st-toggle-right')?.addEventListener('click', () => {
    document.getElementById('studio-layout')?.classList.toggle('right-collapsed'); onResize();
  });

  setAssetRoot(buildReferenceBaseMesh('transformer'), { refitColliders: true });
  renderActiveStep();
  window.__STUDIO_API__ = { manifest, portGroup, colliderGroup, scene, getAssetRoot: () => assetRoot, raycastSurface };
  window.addEventListener('resize', onResize);
  const animate = () => { rafId = requestAnimationFrame(animate); controls.update(); renderer.render(scene, camera); };
  animate();
  window.addEventListener('beforeunload', () => {
    cancelAnimationFrame(rafId); window.removeEventListener('resize', onResize); envTex.dispose(); pmrem.dispose(); renderer.dispose();
  });
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bootStudio);
else bootStudio();
