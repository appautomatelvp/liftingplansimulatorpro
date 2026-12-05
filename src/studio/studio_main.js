// @purpose: Bộ khởi chạy độc lập cho Xưởng Hiệu Chỉnh Tài Sản 3D (/studio/) — tách chunk riêng khỏi /app/, điều phối 5 trạm hiệu chỉnh & giải phóng VRAM sạch sẽ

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

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x060a12);
  const camera = new THREE.PerspectiveCamera(42, Math.max(1, host.clientWidth) / Math.max(1, host.clientHeight), 0.02, 200);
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
  scene.add(new THREE.AmbientLight(0xffffff, 0.72));
  const keyLight = new THREE.DirectionalLight(0xfffbeb, 1.45);
  keyLight.position.set(10, 14, 10);
  scene.add(keyLight);
  scene.add(new THREE.GridHelper(16, 32, 0xf59e0b, 0x1e293b));

  const assetHolder = new THREE.Group();
  const colliderGroup = new THREE.Group();
  const portGroup = new THREE.Group();
  const cogMarker = new THREE.Mesh(
    new THREE.SphereGeometry(0.14, 16, 16),
    new THREE.MeshBasicMaterial({ color: 0xf59e0b })
  );
  scene.add(assetHolder, colliderGroup, portGroup, cogMarker);

  const manifest = createDefaultManifest({
    assetId: 'power_transformer_66t',
    role: 'cargo',
    labelVi: 'Máy Biến Áp Công Nghiệp 66T',
    labelEn: 'Industrial Power Transformer 66T',
    dimensionsSI: { L: 5.4, W: 2.9, H: 3.85 },
    massKg: 66000
  });

  let activeStation = 1;
  let assetRoot = null;
  let rafId = 0;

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
      `• CoG local: <b>[${manifest.cogLocal.map((v) => Number(v).toFixed(2)).join(', ')}] m</b>`,
      `• Colliders: <b>${manifest.colliders.length}</b> · Ports: <b>${manifest.ports.length}</b>`
    ].join('<br/>');

    const check = validateAssetManifest(manifest);
    validEl.innerHTML = check.valid
      ? '<span class="studio-ok">✅ Manifest v1.0.0 hợp lệ 100%</span>'
      : `<span class="studio-err">❌ ${check.errors.join('<br/>')}</span>`;
  };

  const syncAssetMetrics = () => {
    if (!assetRoot) return;
    const box = new THREE.Box3().setFromObject(assetRoot);
    const sz = new THREE.Vector3();
    box.getSize(sz);
    manifest.dimensionsSI.L = Math.max(0.01, Number(sz.x.toFixed(3)));
    manifest.dimensionsSI.H = Math.max(0.01, Number(sz.y.toFixed(3)));
    manifest.dimensionsSI.W = Math.max(0.01, Number(sz.z.toFixed(3)));

    let tris = 0;
    let calls = 0;
    assetRoot.traverse((o) => {
      if (!o.isMesh) return;
      calls++;
      const g = o.geometry;
      tris += g.index ? g.index.count / 3 : (g.attributes.position?.count || 0) / 3;
    });
    metricsEl.textContent = `${Math.round(tris).toLocaleString()} tris · ${calls} draw calls`;
    syncCogMarker();
    syncRightPanel();
  };

  const setAssetRoot = (obj) => {
    while (assetHolder.children.length) assetHolder.remove(assetHolder.children[0]);
    assetRoot = obj;
    assetHolder.add(assetRoot);
    applyAutoOrigin(assetRoot, manifest.datum.originRule);
    syncAssetMetrics();
    renderColliderVisuals(colliderGroup, manifest);
    renderPortVisuals(portGroup, manifest);
  };

  const ctx = {
    manifest,
    colliderGroup,
    portGroup,
    transformControls,
    attachTransform: (obj, mode = 'translate', onChange = null) => {
      transformControls.setMode(mode);
      transformControls.attach(obj);
      transformControls._onChangeCb = onChange;
    },
    detachTransform: () => { transformControls.detach(); transformControls._onChangeCb = null; },
    setRaycastPortCallback: (cb) => { raycastPortCb = cb; },
    getAssetRoot: () => assetRoot,
    setAssetRoot,
    syncAssetMetrics,
    syncCogMarker,
    syncRightPanel,
    resetAssetPose: () => { if (assetRoot) applyAutoOrigin(assetRoot, manifest.datum.originRule); },
    setStatus: (msg) => { if (statusPill) statusPill.textContent = msg; }
  };
  transformControls.addEventListener('objectChange', () => { transformControls._onChangeCb?.(); });

  const renderActiveStation = () => {
    ctx.detachTransform();
    ctx.setRaycastPortCallback(null);
    document.querySelectorAll('[data-studio-station]').forEach((b) => {
      b.classList.toggle('is-active', Number(b.dataset.studioStation) === activeStation);
    });
    if (activeStation === 1) renderStation1Datum(stationBody, ctx);
    else if (activeStation === 2) renderStation2Materials(stationBody, ctx);
    else if (activeStation === 3) renderStation3Colliders(stationBody, ctx);
    else if (activeStation === 4) renderStation4Ports(stationBody, ctx);
    else renderStation5Publish(stationBody, ctx);
  };

  document.querySelectorAll('[data-studio-station]').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeStation = Number(btn.dataset.studioStation);
      renderActiveStation();
    });
  });

  ['st-asset-id', 'st-role', 'st-label-vi', 'st-label-en'].forEach((id) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener('input', () => {
      if (id === 'st-asset-id') {
        manifest.assetId = el.value.trim().toLowerCase().replace(/[^a-z0-9_-]+/g, '_') || 'custom_asset';
        manifest.glbFile = `${manifest.assetId}.glb`;
      } else if (id === 'st-role') manifest.role = el.value;
      else if (id === 'st-label-vi') manifest.labelVi = el.value;
      else if (id === 'st-label-en') manifest.labelEn = el.value;
      syncRightPanel();
    });
  });

  setAssetRoot(buildReferenceBaseMesh('transformer'));
  renderActiveStation();

  const onResize = () => {
    const w = Math.max(1, host.clientWidth);
    const h = Math.max(1, host.clientHeight);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  };
  window.addEventListener('resize', onResize);

  const animate = () => {
    rafId = requestAnimationFrame(animate);
    controls.update();
    renderer.render(scene, camera);
  };
  animate();

  window.addEventListener('beforeunload', () => {
    cancelAnimationFrame(rafId);
    window.removeEventListener('resize', onResize);
    renderer.dispose();
  });
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bootStudio);
else bootStudio();
