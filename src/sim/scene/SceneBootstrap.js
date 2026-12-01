// @purpose: Khởi tạo Scene, PerspectiveCamera, WebGLRenderer/SceneRenderer, OrbitControls, sàn bê tông, lưới kỹ thuật và sự kiện chuột tách từ scene.js
import { createStudioEnvironmentMap } from './CadEdgesAndStudioEnv.js';
import { createCircularGroundGeometry } from './TerrainGeometryAndSupport.js';

export function initScene(deps) {
  const { THREE, GFX, state, MATS } = deps;
  const scene = new THREE.Scene();
  deps.scene = scene;
  const camera = new THREE.PerspectiveCamera(40, window.innerWidth / window.innerHeight, 0.15, 1200);
  // Perspective framing on Flat Rack Container + Spreader Beam + Hook (1/3 left offset for open right drawer)
  // High-angle 1/3 composition (cargo left of free stage when right drawer opens)
  camera.position.set(-13.5, 9.2, 19.5);
  deps.camera = camera;

  const container = document.getElementById('canvas-container');
  const GfxRendererClass = window.GFX?.SceneRenderer || GFX?.SceneRenderer;
  let renderer;
  if (GfxRendererClass) {
    // Default 'high' = 1080p-tuned (DPR≤1, 2048 PCF shadows, no post FX)
    const sceneRenderer = new GfxRendererClass(container, scene, camera, { quality: 'high' });
    deps.sceneRenderer = sceneRenderer;
    renderer = sceneRenderer.renderer;
    deps.renderer = renderer;
    deps.envManager = sceneRenderer.envManager;
    deps.pbrFactory = sceneRenderer.pbrFactory;
    deps.keyLight = sceneRenderer.envManager.sunLight;
    deps.fillLight = sceneRenderer.envManager.fillLight;
  } else {
    renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setSize(window.innerWidth, window.innerHeight);
    // Cap DPR at 1 for 1080p smoothness without jagged edges from upscale
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    container.appendChild(renderer.domElement);
    scene.environment = createStudioEnvironmentMap(renderer, THREE);
    deps.renderer = renderer;

    const keyLight = new THREE.DirectionalLight(0xfff6dc, 2.75);
    keyLight.position.set(28, 44, 24);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.width = 2048;
    keyLight.shadow.mapSize.height = 2048;
    keyLight.shadow.camera.left = -30;
    keyLight.shadow.camera.right = 30;
    keyLight.shadow.camera.top = 30;
    keyLight.shadow.camera.bottom = -30;
    keyLight.shadow.bias = -0.0002;
    scene.add(keyLight);
    deps.keyLight = keyLight;

    const fillLight = new THREE.DirectionalLight(0x9ec8f5, 0.85);
    fillLight.position.set(-24, 22, -18);
    scene.add(fillLight);
    deps.fillLight = fillLight;
    scene.add(new THREE.AmbientLight(0xfffcf2, 0.70));
  }

  window.sceneRenderer = deps.sceneRenderer;
  window.envManager = deps.envManager;
  window.pbrFactory = deps.pbrFactory;

  const controls = new THREE.OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  // Slightly higher damping = smoother hand-orbit, less micro-jitter
  controls.dampingFactor = 0.12;
  controls.rotateSpeed = 0.88;
  controls.panSpeed = 1.0;
  controls.zoomSpeed = 1.0;
  controls.minDistance = 1.2;
  controls.maxDistance = 120.0;
  controls.maxPolarAngle = Math.PI / 2 - 0.004;
  controls.target.set(3.2, 3.2, -0.6);
  // Default THREE OrbitControls:
  //   LMB = orbit, Shift+LMB = pan (left/right + up/down), wheel = zoom.
  // Ctrl is reserved for pick/marquee — do not remap Shift away from pan.
  controls.mouseButtons.LEFT = THREE.MOUSE.ROTATE;
  controls.mouseButtons.MIDDLE = THREE.MOUSE.DOLLY;
  controls.mouseButtons.RIGHT = THREE.MOUSE.PAN;
  controls.enablePan = true;
  controls.screenSpacePanning = true;
  controls.update();
  deps.controls = controls;

  // Bake initial pose so Auto/Fly never snap from an unseeded orbit
  if (state.cameraFollow) {
    state.cameraFollow.behavior = 'cinema';
    state.cameraFollow.enabled = true;
    state.cameraFollow.stableView = true;
    state.cameraFollow.suppressUiReframe = true;
    state.cameraFollow.flycamSeeded = false;
    state.cameraFollow.lockedOffset = camera.position.clone().sub(controls.target);
  }
  // Mouse drag: kill ALL auto modes — user owns the view until a cam button is pressed
  controls.addEventListener('start', () => {
    if (typeof window.takeManualCameraControl === 'function') {
      window.takeManualCameraControl({ orbiting: true });
    } else if (state.cameraFollow) {
      state.cameraFollow.userManual = true;
      state.cameraFollow.orbiting = true;
      state.cameraFollow.behavior = 'lock';
      state.cameraFollow.enabled = false;
      state.cameraFollow.smart = false;
      state.cameraFollow.suppressUiReframe = true;
      state.cameraFollow.stableView = true;
    }
  });
  controls.addEventListener('end', () => {
    if (state.cameraFollow) {
      state.cameraFollow.orbiting = false;
      // Stay in user lock after release — do not revive Auto/Fly
      state.cameraFollow.userManual = true;
      state.cameraFollow.behavior = 'lock';
      state.cameraFollow.enabled = false;
      state.cameraFollow.smart = false;
      state.cameraFollow.suppressUiReframe = true;
      state.cameraFollow.stableView = true;
      if (deps.camera && deps.controls) {
        state.cameraFollow.lockedOffset = deps.camera.position.clone().sub(deps.controls.target);
      }
      deps.prevFollowWorldPos = null;
      if (typeof window.syncCameraFollowUI === 'function') window.syncCameraFollowUI();
    }
  });

  // Camera Follow Target 3D Reticle Marker
  const cameraFollowMarker = new THREE.Group();
  cameraFollowMarker.name = 'CameraFollowMarker';
  const ringGeo = new THREE.RingGeometry(0.18, 0.23, 32);
  const ringMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide, transparent: true, opacity: 0.85 });
  const ringMesh = new THREE.Mesh(ringGeo, ringMat);
  ringMesh.rotation.x = Math.PI / 2;
  const coreMesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.08), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
  cameraFollowMarker.add(ringMesh, coreMesh);
  cameraFollowMarker.visible = false;
  scene.add(cameraFollowMarker);
  deps.cameraFollowMarker = cameraFollowMarker;

  // Wide Circular Engineered Concrete Testbed Slab (radius 460m, zero square corners)
  const floorMesh = new THREE.Mesh(
    createCircularGroundGeometry(460, 'flat', deps),
    MATS.quayConcrete || new THREE.MeshStandardMaterial({ color: 0x263244, roughness: 0.88, metalness: 0.06 })
  );
  floorMesh.receiveShadow = true;
  scene.add(floorMesh);
  deps.floorMesh = floorMesh;

  // Dual-Scale Engineering Metric Grid (fwidth anti-aliased shader grid + soft contact shadow)
  let gridHelper;
  if (GFX && GFX.createTechGridFloor) {
    window._techGridFloor = GFX.createTechGridFloor(THREE, { size: 180, cellSize: 1.0, sectionSize: 5.0, theme: 'quay' });
    gridHelper = window._techGridFloor.group;
    scene.add(gridHelper);
    window._cargoContactShadow = GFX.createSoftContactShadowPlane(THREE);
    scene.add(window._cargoContactShadow.mesh);
  } else {
    gridHelper = new THREE.Group();
    const minorGrid = new THREE.GridHelper(140, 140, 0x334155, 0x1e293b);
    const majorGrid = new THREE.GridHelper(140, 28, 0x475569, 0x334155);
    majorGrid.position.y = 0.002;
    gridHelper.add(minorGrid, majorGrid);
    gridHelper.position.y = 0.006;
    scene.add(gridHelper);
  }
  deps.gridHelper = gridHelper;

  const envDressing = new THREE.Group();
  scene.add(envDressing);
  deps.envDressing = envDressing;
  deps.waterMesh = null; // No maritime water plane in Rigging Testbed

  // Timber Dunnage Cribbing Blocks (Đà gỗ kê tải chuẩn kỹ thuật trên sàn phẳng)
  const dunnageGroup = new THREE.Group();
  scene.add(dunnageGroup);
  deps.dunnageGroup = dunnageGroup;

  // Crane / Overhead Hoist Root Group
  const craneVehicleGroup = new THREE.Group();
  scene.add(craneVehicleGroup);
  deps.craneVehicleGroup = craneVehicleGroup;

  // 3D Pulling Direction Compass Rose & Vector Indicator on Floor
  deps.buildPullDirectionCompass3D();

  // 3D Ground Cargo Heading Angle Indicator & Floor Protractor
  deps.buildCargoGroundAngleIndicator3D();

  deps.raycaster = new THREE.Raycaster();
  deps.mouse = new THREE.Vector2();
  deps.dragPlane = new THREE.Plane();

  renderer.domElement.addEventListener('pointerdown', deps.onPointerDown, true);
  window.addEventListener('pointermove', deps.onPointerMove);
  window.addEventListener('pointerup', deps.onPointerUp);
  window.addEventListener('resize', deps.onWindowResize);
  deps.buildWorld();
}
