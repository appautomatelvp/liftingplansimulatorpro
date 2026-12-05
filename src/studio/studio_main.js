// @purpose: Bộ khởi chạy SafeLift3D Studio v4.5 (3 Bước kiểu Meshy AI, nền Xám sáng AutoCAD #E5E9EF, đồng bộ tuyệt đối Collider/CoG/Port/Camera khi đổi originRule/xoay/scale)

import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { TransformControls } from 'three/examples/jsm/controls/TransformControls.js';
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
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(Math.max(1, host.clientWidth), Math.max(1, host.clientHeight));
  host.appendChild(renderer.domElement);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  const transformControls = new TransformControls(camera, renderer.domElement);
  transformControls.addEventListener('dragging-changed', (ev) => { controls.enabled = !ev.value; });
  scene.add(transformControls.getHelper ? transformControls.getHelper() : transformControls);

  // Balanced 3-point CAD studio lighting
  scene.add(new THREE.AmbientLight(0xffffff, 0.85));
  const keyLight = new THREE.DirectionalLight(0xffffff, 1.35);
  keyLight.position.set(10, 14, 10);
  const rimLight = new THREE.DirectionalLight(0xbae6fd, 0.55);
  rimLight.position.set(-10, 8, -9);
  scene.add(keyLight, rimLight);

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
  let raycastPortCb = null;
  renderer.domElement.addEventListener('pointerdown', (ev) => {
    if (!raycastPortCb || !assetRoot || ev.button !== 0) return;
    const rect = renderer.domElement.getBoundingClientRect();
    ndc.set(((ev.clientX - rect.left) / rect.width) * 2 - 1, -((ev.clientY - rect.top) / rect.height) * 2 + 1);
    raycaster.setFromCamera(ndc, camera);
    const hits = raycaster.intersectObject(assetRoot, true);
    if (hits.length) raycastPortCb(hits[0]);
  });

  const manifest = createDefaultManifest({
    assetId: 'power_transformer_66t',
    role: 'cargo',
    labelVi: 'Máy Biến Áp Công Nghiệp 66T',
    labelEn: 'Industrial Power Transformer 66T',
    dimensionsSI: { L: 5.4, W: 2.9, H: 3.85 },
    massKg: 66000
  });

  let activeStep = 1;
  let assetRoot = null;
  let rafId = 0;

  const fitCameraToAsset = () => {
    if (!assetRoot) return;
    const box = new THREE.Box3().setFromObject(assetRoot);
    if (box.isEmpty()) return;
    const ctr = new THREE.Vector3(), sz = new THREE.Vector3();
    box.getCenter(ctr); box.getSize(sz);
    const radius = Math.max(sz.length() * 0.5, 0.15);
    const vFov = camera.fov * (Math.PI / 180);
    const dist = Math.max(0.6, (radius / Math.sin(vFov / 2)) * 1.25);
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
    const idInp = document.getElementById('st-asset-id');
    const roleSel = document.getElementById('st-role');
    const viInp = document.getElementById('st-label-vi');
    const enInp = document.getElementById('st-label-en');
    if (idInp && document.activeElement !== idInp) idInp.value = manifest.assetId;
    if (roleSel && document.activeElement !== roleSel) roleSel.value = manifest.role;
    if (viInp && document.activeElement !== viInp) viInp.value = manifest.labelVi;
    if (enInp && document.activeElement !== enInp) enInp.value = manifest.labelEn;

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
        id: 'COLLIDER_AUTO_MAIN',
        shape: 'box',
        center: [...manifest.cogLocal],
        rotationEuler: [0, 0, 0],
        size: [manifest.dimensionsSI.L, manifest.dimensionsSI.H, manifest.dimensionsSI.W],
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
    manifest, colliderGroup, portGroup, transformControls,
    attachTransform: (obj, mode = 'translate', onChange = null) => {
      transformControls.setMode(mode); transformControls.attach(obj); transformControls._onChangeCb = onChange;
    },
    detachTransform: () => { transformControls.detach(); transformControls._onChangeCb = null; },
    setRaycastPortCallback: (cb) => { raycastPortCb = cb; },
    getAssetRoot: () => assetRoot,
    setAssetRoot,
    syncAssetMetrics: () => syncGeometryAndOverlays({ refitColliders: false }),
    syncGeometryAndOverlays,
    syncCogMarker, syncRightPanel,
    resetAssetPose: () => syncGeometryAndOverlays({ refitColliders: false }),
    setStatus: (msg) => { if (statusPill) statusPill.textContent = msg; }
  };
  transformControls.addEventListener('objectChange', () => { transformControls._onChangeCb?.(); });

  const renderActiveStep = () => {
    ctx.detachTransform();
    ctx.setRaycastPortCallback(null);
    document.querySelectorAll('[data-studio-step]').forEach((b) => {
      b.classList.toggle('is-active', Number(b.dataset.studioStep) === activeStep);
    });
    if (activeStep === 1) {
      renderStation1Datum(stationBody, ctx);
    } else if (activeStep === 2) {
      stationBody.innerHTML = '<div id="st-s2-mat"></div><div id="st-s2-col"></div><div id="st-s2-port"></div>';
      renderStation2Materials(stationBody.querySelector('#st-s2-mat'), ctx);
      renderStation3Colliders(stationBody.querySelector('#st-s2-col'), ctx);
      renderStation4Ports(stationBody.querySelector('#st-s2-port'), ctx);
    } else {
      renderStation5Publish(stationBody, ctx);
    }
  };

  document.querySelectorAll('[data-studio-step]').forEach((btn) => {
    btn.addEventListener('click', () => { activeStep = Number(btn.dataset.studioStep); renderActiveStep(); });
  });

  document.getElementById('st-theme-toggle')?.addEventListener('click', (e) => {
    isCadLight = !isCadLight;
    document.body.classList.toggle('studio-theme-dark', !isCadLight);
    scene.background = new THREE.Color(isCadLight ? 0xe5e9ef : 0x060a12);
    scene.remove(gridHelper);
    gridHelper.dispose?.();
    gridHelper = new THREE.GridHelper(16, 32, isCadLight ? 0x94a3b8 : 0xf59e0b, isCadLight ? 0xcbd5e1 : 0x1e293b);
    scene.add(gridHelper);
    e.currentTarget.textContent = isCadLight ? '☀️ Sáng CAD' : '🌙 Tối Studio';
  });

  document.getElementById('st-cam-fit')?.addEventListener('click', fitCameraToAsset);
  document.getElementById('st-toggle-right')?.addEventListener('click', () => {
    document.getElementById('studio-layout')?.classList.toggle('right-collapsed');
    onResize();
  });

  setAssetRoot(buildReferenceBaseMesh('transformer'), { refitColliders: true });
  renderActiveStep();

  const onResize = () => {
    const w = Math.max(1, host.clientWidth), h = Math.max(1, host.clientHeight);
    camera.aspect = w / h; camera.updateProjectionMatrix(); renderer.setSize(w, h);
  };
  window.addEventListener('resize', onResize);

  const animate = () => { rafId = requestAnimationFrame(animate); controls.update(); renderer.render(scene, camera); };
  animate();

  window.addEventListener('beforeunload', () => {
    cancelAnimationFrame(rafId); window.removeEventListener('resize', onResize); renderer.dispose();
  });
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bootStudio);
else bootStudio();
