// @purpose: Sân khấu thiết kế 3D tương tác chuột trực tiếp kiểu Paint 3D / SolidCraft (OrbitControls + TransformControls Move/Rotate/Scale + Raycast gắn khối dính mặt & bấm hàn Tai Cẩu + 5 góc máy nhanh)
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { TransformControls } from 'three/examples/jsm/controls/TransformControls.js';
import { buildCadSolidGroup, buildCogIndicatorMesh } from '../graphics/CadViewportBuilder.js';

export function createCadStudioViewport(hostEl, {
  onSelect, onBlockTransformCommit, onSurfaceClick
}) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#14171f');

  const width = Math.max(320, hostEl.clientWidth || 800);
  const height = Math.max(260, hostEl.clientHeight || 520);
  const camera = new THREE.PerspectiveCamera(42, width / height, 0.05, 250);
  camera.position.set(7.5, 5.5, 8.2);

  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(width, height);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  hostEl.replaceChildren(renderer.domElement);

  // Clean studio lighting rig
  scene.add(new THREE.HemisphereLight(0xf8fafc, 0x1e293b, 0.95));
  const keyLight = new THREE.DirectionalLight(0xffffff, 1.55);
  keyLight.position.set(9, 14, 10);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1024, 1024);
  keyLight.shadow.camera.near = 1; keyLight.shadow.camera.far = 45;
  const d = 12;
  keyLight.shadow.camera.left = -d; keyLight.shadow.camera.right = d;
  keyLight.shadow.camera.top = d; keyLight.shadow.camera.bottom = -d;
  scene.add(keyLight);
  const rimLight = new THREE.DirectionalLight(0x93c5fd, 0.65);
  rimLight.position.set(-10, 6, -8);
  scene.add(rimLight);

  // CAD measurement grid & shadow floor
  const grid = new THREE.GridHelper(24, 48, 0x475569, 0x263042);
  scene.add(grid);
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(36, 36),
    new THREE.ShadowMaterial({ opacity: 0.32 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  floor.name = 'CadFloorPlane';
  scene.add(floor);

  const axes = new THREE.AxesHelper(1.5);
  axes.position.set(-5.8, 0.01, -5.8);
  scene.add(axes);

  const orbit = new OrbitControls(camera, renderer.domElement);
  orbit.enableDamping = false;
  orbit.target.set(0, 1.2, 0);

  const gizmo = new TransformControls(camera, renderer.domElement);
  gizmo.setSpace('world');
  gizmo.setSize(0.85);
  const gizmoHelper = typeof gizmo.getHelper === 'function' ? gizmo.getHelper() : gizmo;
  scene.add(gizmoHelper);

  const cogIndicator = buildCogIndicatorMesh(THREE);
  scene.add(cogIndicator);

  let assemblyGroup = null;
  let blockObjects = new Map();
  let currentDef = null;
  let selectedId = null;
  let xray = false;
  let snapStep = 0.1;
  let toolMode = 'select'; // 'select' | 'padeye' | 'attach'
  let isDraggingGizmo = false;
  let pointerDownPos = null;
  let rafId = 0;

  const scheduleRender = () => {
    if (rafId) return;
    rafId = requestAnimationFrame(() => {
      rafId = 0;
      renderer.render(scene, camera);
    });
  };
  orbit.addEventListener('change', scheduleRender);
  gizmo.addEventListener('change', scheduleRender);

  const applySnapSettings = () => {
    gizmo.setTranslationSnap(snapStep > 0 ? snapStep : null);
    gizmo.setRotationSnap(snapStep > 0 ? THREE.MathUtils.degToRad(15) : null);
    gizmo.setScaleSnap(snapStep > 0 ? 0.05 : null);
  };
  applySnapSettings();

  gizmo.addEventListener('dragging-changed', (ev) => {
    isDraggingGizmo = Boolean(ev.value);
    orbit.enabled = !isDraggingGizmo;
    if (!isDraggingGizmo && selectedId && blockObjects.has(selectedId)) {
      const obj = blockObjects.get(selectedId);
      const src = currentDef?.blocks?.find((b) => b.id === selectedId);
      if (obj && src) {
        const nextPatch = {
          pos: { x: +obj.position.x.toFixed(3), y: +Math.max(0.05, obj.position.y).toFixed(3), z: +obj.position.z.toFixed(3) },
          rotDeg: {
            x: +THREE.MathUtils.radToDeg(obj.rotation.x).toFixed(1),
            y: +THREE.MathUtils.radToDeg(obj.rotation.y).toFixed(1),
            z: +THREE.MathUtils.radToDeg(obj.rotation.z).toFixed(1)
          },
          dims: {
            l: +Math.max(0.1, src.dims.l * obj.scale.x).toFixed(3),
            h: +Math.max(0.1, src.dims.h * obj.scale.y).toFixed(3),
            w: +Math.max(0.1, src.dims.w * obj.scale.z).toFixed(3)
          }
        };
        obj.scale.set(1, 1, 1);
        onBlockTransformCommit?.(selectedId, nextPatch);
      }
    }
  });

  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const handlePointerDown = (e) => { pointerDownPos = { x: e.clientX, y: e.clientY }; };
  const handlePointerUp = (e) => {
    if (!pointerDownPos || isDraggingGizmo) return;
    const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
    pointerDownPos = null;
    if (dist > 5) return;
    const rect = renderer.domElement.getBoundingClientRect();
    ndc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    ndc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(ndc, camera);

    const targets = [];
    if (assemblyGroup) {
      assemblyGroup.traverse((child) => {
        if (child.isMesh && child.visible && !child.userData.isCADEdge) targets.push(child);
      });
    }
    const hits = raycaster.intersectObjects(targets, false);
    if (toolMode === 'padeye' || toolMode === 'attach') {
      const hit = hits[0] || raycaster.intersectObject(floor, false)[0];
      if (hit) {
        const normal = hit.face
          ? hit.face.normal.clone().transformDirection(hit.object.matrixWorld).normalize()
          : new THREE.Vector3(0, 1, 0);
        onSurfaceClick?.({
          mode: toolMode,
          point: { x: +hit.point.x.toFixed(3), y: +Math.max(0, hit.point.y).toFixed(3), z: +hit.point.z.toFixed(3) },
          normal: { x: +normal.x.toFixed(3), y: +normal.y.toFixed(3), z: +normal.z.toFixed(3) }
        });
      }
      return;
    }
    const meshHit = hits[0]?.object;
    const hitId = meshHit?.userData?.cadBlockId || meshHit?.userData?.cadPadeyeId || null;
    onSelect?.(hitId);
  };
  renderer.domElement.addEventListener('pointerdown', handlePointerDown);
  renderer.domElement.addEventListener('pointerup', handlePointerUp);

  const disposeObjectTree = (obj) => {
    if (!obj) return;
    obj.traverse((n) => {
      if (n.geometry) n.geometry.dispose?.();
      if (n.material) {
        if (Array.isArray(n.material)) n.material.forEach((m) => m.dispose?.());
        else n.material.dispose?.();
      }
    });
  };

  const syncDef = (def, nextSelectedId = selectedId) => {
    currentDef = def;
    selectedId = nextSelectedId;
    gizmo.detach();
    if (assemblyGroup) {
      scene.remove(assemblyGroup);
      disposeObjectTree(assemblyGroup);
    }
    const built = buildCadSolidGroup(THREE, def, { centered: false, selectedId, xray, showEdges: true });
    assemblyGroup = built.group;
    blockObjects = built.blockObjects;
    scene.add(assemblyGroup);
    cogIndicator.position.set(built.stats.cogWorld.x, built.stats.cogWorld.y, built.stats.cogWorld.z);
    if (selectedId && blockObjects.has(selectedId) && toolMode === 'select') {
      gizmo.attach(blockObjects.get(selectedId));
    }
    scheduleRender();
    return built.stats;
  };

  const setViewPreset = (preset) => {
    const t = new THREE.Vector3(0, 1.2, 0);
    if (preset === 'top') camera.position.set(0.01, 13, 0.01);
    else if (preset === 'front') camera.position.set(0, 2.0, 11.5);
    else if (preset === 'right') camera.position.set(11.5, 2.0, 0);
    else if (preset === 'iso') camera.position.set(8.5, 7.5, 8.5);
    else camera.position.set(7.5, 5.5, 8.2);
    orbit.target.copy(t);
    orbit.update();
    scheduleRender();
  };

  const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => {
    const w = Math.max(240, hostEl.clientWidth || 640);
    const h = Math.max(220, hostEl.clientHeight || 420);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
    scheduleRender();
  }) : null;
  ro?.observe(hostEl);
  scheduleRender();

  return {
    syncDef,
    setGizmoMode(mode) { if (['translate', 'rotate', 'scale'].includes(mode)) { gizmo.setMode(mode); scheduleRender(); } },
    setToolMode(mode) {
      toolMode = mode;
      renderer.domElement.style.cursor = mode === 'select' ? 'grab' : 'crosshair';
      if (mode !== 'select') gizmo.detach();
      else if (selectedId && blockObjects.has(selectedId)) gizmo.attach(blockObjects.get(selectedId));
      scheduleRender();
    },
    setSnap(step) { snapStep = Number(step) || 0; applySnapSettings(); },
    setXray(flag) { xray = Boolean(flag); if (currentDef) syncDef(currentDef, selectedId); },
    setViewPreset,
    dispose() {
      cancelAnimationFrame(rafId);
      ro?.disconnect();
      renderer.domElement.removeEventListener('pointerdown', handlePointerDown);
      renderer.domElement.removeEventListener('pointerup', handlePointerUp);
      gizmo.detach();
      gizmo.dispose?.();
      orbit.dispose();
      disposeObjectTree(assemblyGroup);
      renderer.dispose();
    }
  };
}
