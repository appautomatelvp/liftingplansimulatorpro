// @purpose: Tạo bản đồ phản chiếu IBL phòng đèn hộp Softbox (RoomEnvironment) và bộ điều chỉnh độ nét Dynamic DPR thích ứng giữ 60 FPS

export const STUDIO_DARK_PRESET = {
  id: 'dark_studio',
  name: 'Dark Studio (Nền Than Chì & Đèn Hộp Công Nghiệp)',
  skyColor: 0x111317,
  horizonColor: 0x181b21,
  sunColor: 0xfff8eb,
  sunIntensity: 2.35,
  sunPosition: [22, 34, -18],
  fillColor: 0x9ec5f0,
  fillIntensity: 0.40,
  fogNear: 78,
  fogFar: 225,
  fogDensity: 0.0001,
  exposure: 1.06,
  envIntensity: 0.78,
  backgroundBlur: 0.0,
  solidBackground: 0x181b21,
  useSoftboxIBL: true
};

const _envCacheByRenderer = new WeakMap();

function makeEmitterMaterial(THREE, colorHex, intensity) {
  return new THREE.MeshStandardMaterial({
    color: 0x000000,
    emissive: colorHex,
    emissiveIntensity: intensity,
    roughness: 1.0,
    metalness: 0.0
  });
}

/**
 * Builds a procedural studio softbox room (overhead key strip, twin rim lightformers,
 * front fill ring, and neutral matte enclosure) for high-contrast metallic reflections.
 */
export function buildStudioSoftboxScene(THREE, variant = 'dark') {
  const isLight = variant === 'light';
  const envScene = new THREE.Scene();
  envScene.name = `StudioSoftboxRoom_${variant}`;
  envScene.position.y = -3.2;

  const boxGeo = new THREE.BoxGeometry(1, 1, 1);
  const ringGeo = new THREE.RingGeometry(0.62, 1.0, 32);

  // Neutral studio shell to prevent washed-out diffuse bounce while keeping metallic curves readable
  const shellMat = new THREE.MeshStandardMaterial({
    color: isLight ? 0xb8bec7 : 0x2a2e35,
    roughness: 0.92,
    metalness: 0.0,
    side: THREE.BackSide
  });
  const shell = new THREE.Mesh(boxGeo, shellMat);
  shell.position.set(0, 11.5, 0);
  shell.scale.set(32, 26, 30);
  envScene.add(shell);

  // Studio softbox panels calibrated for crisp metallic catchlights without blowing out diffuse/shadows
  const specs = isLight
    ? [
        { pos: [0, 19.5, 0], scale: [12, 0.18, 4.6], color: 0xffffff, intensity: 4.5 },
        { pos: [-14.5, 11.5, 4.0], scale: [0.18, 4.8, 10.0], color: 0xf4f8ff, intensity: 2.6 },
        { pos: [14.5, 10.5, -3.0], scale: [0.18, 4.2, 9.0], color: 0xfff8ee, intensity: 2.2 },
        { pos: [0, 9.5, -13.5], scale: [8.5, 2.8, 0.18], color: 0xeaf2ff, intensity: 2.0 }
      ]
    : [
        { pos: [0, 19.5, 0], scale: [13.5, 0.18, 4.2], color: 0xffffff, intensity: 5.5 },
        { pos: [-14.8, 12.0, 5.0], scale: [0.18, 3.6, 10.5], color: 0xeaf3ff, intensity: 3.4 },
        { pos: [14.8, 10.5, -4.0], scale: [0.18, 3.2, 9.5], color: 0xfff3e0, intensity: 2.8 },
        { pos: [1.5, 8.8, 13.8], scale: [7.2, 3.4, 0.18], color: 0xf5f9ff, intensity: 2.4 },
        { pos: [-2.0, 12.8, -13.2], scale: [5.5, 2.4, 0.18], color: 0xdbeafe, intensity: 2.0 }
      ];

  const disposables = new Set([boxGeo, ringGeo, shellMat]);
  specs.forEach((s) => {
    const mat = makeEmitterMaterial(THREE, s.color, s.intensity);
    const panel = new THREE.Mesh(boxGeo, mat);
    panel.position.set(s.pos[0], s.pos[1], s.pos[2]);
    panel.scale.set(s.scale[0], s.scale[1], s.scale[2]);
    envScene.add(panel);
    disposables.add(mat);
  });

  // Subtle front ring lightformer for crisp circular catchlights on forged shackles & hooks
  const ringMat = makeEmitterMaterial(THREE, 0xffffff, isLight ? 2.4 : 3.6);
  ringMat.side = THREE.DoubleSide;
  const ring = new THREE.Mesh(ringGeo, ringMat);
  ring.position.set(0, 12.2, 12.6);
  ring.scale.setScalar(3.2);
  envScene.add(ring);
  disposables.add(ringMat);

  // Overhead point fill inside the studio box for natural gradient on walls
  const roomPoint = new THREE.PointLight(0xffffff, isLight ? 52 : 42, 34, 2);
  roomPoint.position.set(0.5, 16.5, 0.5);
  envScene.add(roomPoint);

  return {
    envScene,
    dispose() {
      disposables.forEach((d) => {
        if (d && typeof d.dispose === 'function') d.dispose();
      });
    }
  };
}

/**
 * Generates and caches a PMREM environment map from the procedural Studio Softbox Room.
 */
export function createStudioSoftboxEnvMap(THREE, renderer, pmremGenerator = null, variant = 'dark') {
  if (!THREE || !renderer) return null;
  let byVariant = _envCacheByRenderer.get(renderer);
  if (!byVariant) {
    byVariant = new Map();
    _envCacheByRenderer.set(renderer, byVariant);
  }
  if (byVariant.has(variant)) return byVariant.get(variant);

  const ownPmrem = !pmremGenerator;
  const pmrem = pmremGenerator || (typeof THREE.PMREMGenerator === 'function' ? new THREE.PMREMGenerator(renderer) : null);
  if (!pmrem || typeof pmrem.fromScene !== 'function') return null;

  const { envScene, dispose } = buildStudioSoftboxScene(THREE, variant);
  try {
    const rt = pmrem.fromScene(envScene, 0.04);
    const tex = rt?.texture || null;
    if (tex) byVariant.set(variant, tex);
    return tex;
  } catch (err) {
    console.warn('[StudioLightingRig] PMREM softbox generation fallback:', err?.message || err);
    return null;
  } finally {
    dispose();
    if (ownPmrem && typeof pmrem.dispose === 'function') pmrem.dispose();
  }
}

/**
 * Overlays crisp softbox reflection bands on procedural sky canvases so metallic
 * hooks/shackles/beams retain studio depth even in outdoor port presets.
 */
export function drawStudioSoftboxHighlightsOnCanvas(ctx, width, height, intensity = 0.36) {
  if (!ctx || !width || !height) return;
  const alpha = Math.max(0.05, Math.min(0.8, Number(intensity) || 0.36));
  ctx.save();
  // Overhead softbox band near zenith
  const topBand = ctx.createLinearGradient(0, height * 0.04, 0, height * 0.24);
  topBand.addColorStop(0.0, 'rgba(255,255,255,0)');
  topBand.addColorStop(0.5, `rgba(255,255,255,${(alpha * 0.85).toFixed(3)})`);
  topBand.addColorStop(1.0, 'rgba(255,255,255,0)');
  ctx.fillStyle = topBand;
  ctx.fillRect(width * 0.12, height * 0.04, width * 0.76, height * 0.20);

  // Two side specular rim strips for cylindrical cables/hooks/pipes
  [0.18, 0.76].forEach((u) => {
    const cx = width * u;
    const grad = ctx.createRadialGradient(cx, height * 0.34, 4, cx, height * 0.34, width * 0.11);
    grad.addColorStop(0.0, `rgba(240,247,255,${(alpha * 0.72).toFixed(3)})`);
    grad.addColorStop(1.0, 'rgba(240,247,255,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(cx - width * 0.12, height * 0.18, width * 0.24, height * 0.32);
  });
  ctx.restore();
}

const snapQuarter = (v) => Math.max(1.0, Math.round(v * 4) / 4);

/**
 * Adaptive DPR controller (inspired by Backsweep's stepped DPR scaler):
 * delivers crisp 1.5x-2.0x rendering on capable GPUs while stepping down cleanly under load.
 */
export function createAdaptiveDprController({
  minDpr = 1.0,
  maxDpr = 1.5,
  devicePixelRatio = 1.0,
  isTablet = false,
  targetFps = 44,
  recoverFps = 56,
  windowFrames = 45
} = {}) {
  const computeCeiling = (cfg) => {
    const rawCap = cfg.isTablet ? Math.min(cfg.maxDpr || 1.5, 1.5) : (cfg.maxDpr || 1.5);
    const hwDpr = Math.max(1.0, Number(cfg.devicePixelRatio) || 1.0);
    return snapQuarter(Math.max(cfg.minDpr || 1.0, Math.min(hwDpr, rawCap)));
  };

  let state = {
    minDpr: Math.max(0.75, Number(minDpr) || 1.0),
    maxDpr: Math.max(1.0, Number(maxDpr) || 1.5),
    devicePixelRatio: Math.max(1.0, Number(devicePixelRatio) || 1.0),
    isTablet: Boolean(isTablet),
    ceiling: 1.0,
    currentDpr: 1.0,
    frames: 0,
    elapsed: 0,
    healthyWindows: 0
  };
  state.ceiling = computeCeiling(state);
  state.currentDpr = state.ceiling;

  return {
    getCurrentDpr: () => state.currentDpr,
    getCeilingDpr: () => state.ceiling,
    setBounds(next = {}) {
      state = { ...state, ...next };
      state.ceiling = computeCeiling(state);
      state.currentDpr = Math.min(state.ceiling, Math.max(state.minDpr, state.ceiling));
      state.frames = 0;
      state.elapsed = 0;
      state.healthyWindows = 0;
      return state.currentDpr;
    },
    sampleFrame(dtSeconds) {
      if (!Number.isFinite(dtSeconds) || dtSeconds <= 0 || dtSeconds > 0.25) {
        return { changed: false, dpr: state.currentDpr, avgFps: null };
      }
      state.frames += 1;
      state.elapsed += dtSeconds;
      if (state.frames < windowFrames) {
        return { changed: false, dpr: state.currentDpr, avgFps: null };
      }
      const avgFps = state.frames / state.elapsed;
      state.frames = 0;
      state.elapsed = 0;

      let nextDpr = state.currentDpr;
      if (avgFps < targetFps && state.currentDpr > state.minDpr) {
        nextDpr = Math.max(state.minDpr, snapQuarter(state.currentDpr - 0.25));
        state.healthyWindows = 0;
      } else if (avgFps >= recoverFps && state.currentDpr < state.ceiling) {
        state.healthyWindows += 1;
        if (state.healthyWindows >= 2) {
          nextDpr = Math.min(state.ceiling, snapQuarter(state.currentDpr + 0.25));
          state.healthyWindows = 0;
        }
      } else {
        state.healthyWindows = 0;
      }

      const changed = Math.abs(nextDpr - state.currentDpr) > 0.001;
      state.currentDpr = nextDpr;
      return { changed, dpr: state.currentDpr, avgFps };
    }
  };
}
