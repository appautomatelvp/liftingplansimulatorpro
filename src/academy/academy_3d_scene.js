// @purpose: Hàm phụ trợ quản lý cảnh Three.js, giải phóng VRAM triệt để & dựng khung đo L×W×H cho Trình xem 3D Cẩm nang
export function defaultVariantForSpec(spec) {
  if (!spec) return 'default';
  if (spec.variantType === 'tarp') return 'withTarp';
  if (spec.variantType === 'roof') return 'closedRoof';
  if (spec.variantType === 'wall') return 'erected';
  return 'default';
}

export function disposeSceneTree(root) {
  if (!root) return;
  root.traverse((obj) => {
    if (!obj.isMesh && !obj.isLine && !obj.isLineSegments) return;
    obj.geometry?.dispose?.();
    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
    mats.forEach((m) => {
      if (!m) return;
      for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap']) {
        m[k]?.dispose?.();
      }
      m.dispose?.();
    });
  });
}

export function setupAcademyThreeScene(THREE, OrbitControls, canvasHost) {
  const scene = new THREE.Scene();
  const w = Math.max(320, canvasHost.clientWidth || 560);
  const h = Math.max(300, canvasHost.clientHeight || 420);
  const camera = new THREE.PerspectiveCamera(40, w / h, 0.1, 120);
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(w, h);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  canvasHost.appendChild(renderer.domElement);

  const key = new THREE.DirectionalLight(0xfffdf5, 2.2);
  key.position.set(12, 18, 10);
  const fill = new THREE.DirectionalLight(0x93c5fd, 0.9);
  fill.position.set(-10, 8, -10);
  scene.add(
    new THREE.HemisphereLight(0xf8fafc, 0x1e293b, 1.35),
    key,
    fill,
    new THREE.GridHelper(24, 24, 0x334155, 0x1e293b)
  );

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  return { scene, camera, renderer, controls };
}

export function mountCenteredGlbWithCage(THREE, scene, camera, controls, modelRoot, showCage, { keepCamera = false } = {}) {
  const box = new THREE.Box3().setFromObject(modelRoot);
  const center = box.getCenter(new THREE.Vector3());
  const sz = box.getSize(new THREE.Vector3());
  modelRoot.position.set(-center.x, -box.min.y, -center.z);
  scene.add(modelRoot);

  const cageObj = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.BoxGeometry(sz.x + 0.04, sz.y + 0.04, sz.z + 0.04)),
    new THREE.LineBasicMaterial({ color: 0xf5c518 })
  );
  cageObj.position.set(0, sz.y * 0.5, 0);
  cageObj.visible = showCage;
  scene.add(cageObj);

  if (!keepCamera) {
    camera.position.set(Math.max(4.6, sz.x * 0.72), Math.max(2.9, sz.y * 1.25 + 1.45), Math.max(4.6, sz.x * 0.72));
    controls.target.set(0, sz.y * 0.44, 0);
    controls.update();
  }
  return cageObj;
}

export function bindAcademyIsoModalControls(backdrop, {
  ISO_FAMILIES, getSpec, getVariant, setVariant, setShowRoofBows, getOogEnabled,
  getModelRoot, isDestroyed, switchIsoCode, onColorPick, onVariantSettled, onWallBlocked,
  updateLaunchAndMeta, loadIsoModel,
  animateFlatRackEndWalls, animateFlatRackWallBlockedBounce, syncOpenTopRoofBows
}) {
  const once = (el, fn) => {
    if (!el || el.dataset.ac3dBound === '1') return;
    el.dataset.ac3dBound = '1';
    el.addEventListener('click', fn);
  };
  backdrop.querySelectorAll('[data-ac3d-fam]').forEach((btn) => once(btn, () => {
    const fam = ISO_FAMILIES.find((f) => f.id === btn.dataset.ac3dFam);
    if (fam?.codes?.length) switchIsoCode(fam.id === 'dry' ? '22G1' : (fam.id === 'flatrack' ? '42P3' : fam.codes[0]));
  }));
  backdrop.querySelectorAll('[data-ac3d-code]').forEach((btn) => once(btn, () => switchIsoCode(btn.dataset.ac3dCode)));
  backdrop.querySelectorAll('[data-ac3d-var]').forEach((btn) => once(btn, () => {
    const spec = getSpec();
    const nextVar = btn.dataset.ac3dVar;
    if (!spec || nextVar === getVariant()) return;
    const root = getModelRoot();
    if (spec.variantType === 'wall' && nextVar === 'collapsed' && root) {
      // Blocked bounce-back when cargo is loaded on deck!
      if (getOogEnabled?.()) {
        animateFlatRackWallBlockedBounce?.(root, { hitProgress: 0.24, durationMs: 700 });
        onWallBlocked?.();
        return;
      }
      backdrop.querySelectorAll('[data-ac3d-var]').forEach((b) => b.classList.toggle('is-active', b === btn));
      setVariant('collapsed');
      onVariantSettled?.();
      updateLaunchAndMeta();
      // Fold real hinges in-place on the authentic Erected .glb (0% deck thickness jump, 0 reload!)
      animateFlatRackEndWalls(root, { fromProgress: 0, toProgress: 1, durationMs: 840, staggerMs: 85 });
      return;
    }
    if (spec.variantType === 'wall' && nextVar === 'erected' && root) {
      backdrop.querySelectorAll('[data-ac3d-var]').forEach((b) => b.classList.toggle('is-active', b === btn));
      setVariant('erected');
      onVariantSettled?.();
      updateLaunchAndMeta();
      animateFlatRackEndWalls(root, { fromProgress: 1, toProgress: 0, durationMs: 840, staggerMs: 85 });
      return;
    }
    backdrop.querySelectorAll('[data-ac3d-var]').forEach((b) => b.classList.toggle('is-active', b === btn));
    setVariant(nextVar);
    onVariantSettled?.();
    updateLaunchAndMeta();
    loadIsoModel({ keepCamera: true });
  }));
  backdrop.querySelectorAll('[data-ac3d-bows]').forEach((btn) => once(btn, () => {
    if (btn.disabled) return;
    const wantOn = btn.dataset.ac3dBows === 'on';
    setShowRoofBows(wantOn);
    backdrop.querySelectorAll('[data-ac3d-bows]').forEach((b) => b.classList.toggle('is-active', b === btn));
    if (!wantOn && getVariant() !== 'noTarp') {
      setVariant('noTarp');
      backdrop.querySelectorAll('[data-ac3d-var]').forEach((b) => b.classList.toggle('is-active', b.dataset.ac3dVar === 'noTarp'));
      updateLaunchAndMeta();
      loadIsoModel({ keepCamera: true });
      return;
    }
    const root = getModelRoot();
    if (root) syncOpenTopRoofBows(root, { showRoofBows: wantOn, overHeight: false });
  }));
  backdrop.querySelectorAll('[data-ac3d-color]').forEach((btn) => once(btn, () => {
    if (btn.disabled) return;
    backdrop.querySelectorAll('.ac3d-swatch').forEach((b) => b.classList.toggle('is-active', b === btn));
    onColorPick(btn.dataset.ac3dColor || null);
  }));
}
