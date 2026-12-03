// @purpose: Cầu nối chuyển đổi mượt giữa PerspectiveCamera (3D) và OrthographicCamera (Bản vẽ 2D CAD), đồng bộ zoom/resize/raycast, nội suy camera êm và đổi nhanh Dark Studio / Light CAD

/**
 * Updates projection frustum on resize for both PerspectiveCamera and OrthographicCamera.
 */
export function syncCameraProjectionSize(camera, width, height) {
  if (!camera) return;
  const w = Math.max(1, Number(width) || 1);
  const h = Math.max(1, Number(height) || 1);
  const aspect = w / h;
  if (camera.isOrthographicCamera) {
    const halfH = Math.max(1.0, Number(camera.userData?.orthoHalfHeight) || 10.0);
    camera.left = -halfH * aspect;
    camera.right = halfH * aspect;
    camera.top = halfH;
    camera.bottom = -halfH;
    camera.updateProjectionMatrix();
  } else if (camera.isPerspectiveCamera || 'aspect' in camera) {
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
  }
}

/**
 * Manages lossless switching between Perspective (3D) and Orthographic (2D Technical Drawing)
 * while preserving framing scale, controls target, and SceneRenderer binding.
 */
export function createDualProjectionController({
  THREE,
  perspectiveCamera,
  controls,
  sceneRenderer = null,
  getViewportSize = null,
  onCameraSwap = null
}) {
  let mode = '3d';
  let activeCamera = perspectiveCamera;
  const orthoCamera = new THREE.OrthographicCamera(-10, 10, 10, -10, 0.1, 1200);
  orthoCamera.userData = { orthoHalfHeight: 10.0 };

  const readSize = () => {
    if (typeof getViewportSize === 'function') return getViewportSize();
    const dom = sceneRenderer?.renderer?.domElement;
    if (dom && dom.clientWidth > 0 && dom.clientHeight > 0) {
      return { width: dom.clientWidth, height: dom.clientHeight };
    }
    return {
      width: (typeof window !== 'undefined' && window.innerWidth) || 1280,
      height: (typeof window !== 'undefined' && window.innerHeight) || 720
    };
  };

  const applyCameraSwap = (nextCam, nextMode) => {
    activeCamera = nextCam;
    mode = nextMode;
    if (controls) {
      controls.object = nextCam;
      controls.update();
    }
    if (sceneRenderer && typeof sceneRenderer.setCamera === 'function') {
      sceneRenderer.setCamera(nextCam);
    } else if (sceneRenderer) {
      sceneRenderer.camera = nextCam;
    }
    if (typeof onCameraSwap === 'function') onCameraSwap(nextCam, nextMode);
    return nextCam;
  };

  const setMode = (nextMode) => {
    const targetMode = nextMode === '2d' ? '2d' : '3d';
    if (targetMode === mode) return activeCamera;
    const { width, height } = readSize();
    const target = controls?.target ? controls.target.clone() : new THREE.Vector3(0, 2, 0);

    if (targetMode === '2d') {
      const dist = Math.max(1.5, perspectiveCamera.position.distanceTo(target));
      const halfH = Math.max(1.5, dist * Math.tan(THREE.MathUtils.degToRad((perspectiveCamera.fov || 40) * 0.5)));
      orthoCamera.userData.orthoHalfHeight = halfH;
      orthoCamera.zoom = 1.0;
      orthoCamera.position.copy(perspectiveCamera.position);
      orthoCamera.up.copy(perspectiveCamera.up);
      orthoCamera.lookAt(target);
      syncCameraProjectionSize(orthoCamera, width, height);
      return applyCameraSwap(orthoCamera, '2d');
    }

    // 2D -> 3D: preserve current orthographic zoom scale as perspective distance
    const effHalfH = (orthoCamera.userData.orthoHalfHeight || 10) / Math.max(0.15, orthoCamera.zoom || 1);
    const fovRad = THREE.MathUtils.degToRad((perspectiveCamera.fov || 40) * 0.5);
    const equivDist = Math.max(1.5, Math.min(115, effHalfH / Math.max(0.05, Math.tan(fovRad))));
    const ray = orthoCamera.position.clone().sub(target);
    if (ray.lengthSq() < 1e-6) ray.set(0, 0, 1);
    ray.normalize().multiplyScalar(equivDist);

    perspectiveCamera.position.copy(target).add(ray);
    perspectiveCamera.up.copy(orthoCamera.up);
    perspectiveCamera.lookAt(target);
    syncCameraProjectionSize(perspectiveCamera, width, height);
    return applyCameraSwap(perspectiveCamera, '3d');
  };

  return {
    getMode: () => mode,
    getActiveCamera: () => activeCamera,
    getPerspectiveCamera: () => perspectiveCamera,
    getOrthographicCamera: () => orthoCamera,
    setMode,
    toggleMode: () => setMode(mode === '3d' ? '2d' : '3d'),
    resize(width, height) {
      syncCameraProjectionSize(perspectiveCamera, width, height);
      syncCameraProjectionSize(orthoCamera, width, height);
    }
  };
}

/**
 * Smoothly eases camera position and OrbitControls target (cubic ease-out).
 * Cancels cleanly if interrupted by another preset or manual user orbit.
 */
export function createSmoothCameraAnimator() {
  let rafId = 0;

  const cancel = () => {
    if (rafId && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(rafId);
    }
    rafId = 0;
  };

  const animateTo = ({ getCamera, controls, targetPos, targetLookAt, durationMs = 380, onDone = null }) => {
    cancel();
    const cam = typeof getCamera === 'function' ? getCamera() : null;
    if (!cam || !controls) return;

    const canRaf = typeof requestAnimationFrame === 'function' && typeof performance !== 'undefined' && durationMs > 0;
    if (!canRaf) {
      cam.position.copy(targetPos);
      controls.target.copy(targetLookAt);
      controls.update();
      if (typeof onDone === 'function') onDone();
      return;
    }

    const startPos = cam.position.clone();
    const startTarget = controls.target.clone();
    const endPos = targetPos.clone();
    const endTarget = targetLookAt.clone();
    const startTs = performance.now();

    const tick = (now) => {
      const liveCam = typeof getCamera === 'function' ? getCamera() : cam;
      const t = Math.min(1, Math.max(0, (now - startTs) / durationMs));
      const ease = 1 - Math.pow(1 - t, 3);
      liveCam.position.lerpVectors(startPos, endPos, ease);
      controls.target.lerpVectors(startTarget, endTarget, ease);
      controls.update();
      if (t < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        rafId = 0;
        if (typeof onDone === 'function') onDone();
      }
    };
    rafId = requestAnimationFrame(tick);
  };

  return { animateTo, cancel };
}

/**
 * One-tap theme controller switching between Dark Studio and Light CAD Sheet
 * while keeping floor grid, environment preset, and body CSS class in sync.
 */
export function createQuickStudioThemeController({
  getEnvManager,
  getTechGrid,
  getFloorMesh,
  getQuayMaterial,
  applyGroundFade = null,
  onModeChange = null
} = {}) {
  let activePreset = 'liebherr_studio';

  const syncFromPreset = (presetId) => {
    activePreset = presetId || 'liebherr_studio';
    const isLight = activePreset === 'print_plan';
    const isDarkStudio = activePreset === 'dark_studio';

    if (typeof document !== 'undefined' && document.body?.classList) {
      document.body.classList.toggle('theme-light-cad', isLight);
      document.body.classList.toggle('theme-dark-studio', isDarkStudio);
    }
    const grid = typeof getTechGrid === 'function' ? getTechGrid() : null;
    const floor = typeof getFloorMesh === 'function' ? getFloorMesh() : null;
    const quayMat = typeof getQuayMaterial === 'function' ? getQuayMaterial() : null;
    if (grid && typeof grid.syncWithPreset === 'function') {
      grid.syncWithPreset(activePreset, floor, quayMat, applyGroundFade);
    }
    if (typeof onModeChange === 'function') {
      onModeChange({ presetId: activePreset, isLight, isDarkStudio });
    }
    return { presetId: activePreset, isLight, isDarkStudio };
  };

  const toggleDarkLight = () => {
    const nextPreset = activePreset === 'print_plan' ? 'dark_studio' : 'print_plan';
    const em = typeof getEnvManager === 'function' ? getEnvManager() : null;
    if (em && typeof em.applyPreset === 'function') em.applyPreset(nextPreset);
    return syncFromPreset(nextPreset);
  };

  return {
    getPreset: () => activePreset,
    isLightCad: () => activePreset === 'print_plan',
    syncFromPreset,
    toggleDarkLight
  };
}
