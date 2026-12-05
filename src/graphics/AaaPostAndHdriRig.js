// @purpose: Điều phối Đồ họa Siêu thực Thích ứng GPU nối thật với SceneRenderer EffectComposer (Chính sách 3A: iGPU mặc định High 60 FPS tắt SSAO/Bloom; bật EffectComposer GTAO/SSAO + Bloom ở Ultra & Demo; tự hạ bậc nếu FPS < 45 quá 2s)

const IGPU_REGEX = /(intel|arc|iris|uhd|hd graphics|swiftshader|llvmpipe|mesa|apple gpu|radeon\(tm\) graphics)/i;

const TIER_PROFILES = Object.freeze({
  performance: { tier: 'performance', hdriPort: false, contactShadow: false, sheen: false, ssao: false, bloom: false, detailedDenting: false, shadowMapSize: 1024, maxDpr: 1.0 },
  studio: { tier: 'studio', hdriPort: true, contactShadow: true, sheen: true, ssao: false, bloom: false, detailedDenting: false, shadowMapSize: 2048, maxDpr: 1.5 },
  high: { tier: 'high', hdriPort: true, contactShadow: true, sheen: true, ssao: false, bloom: false, detailedDenting: false, shadowMapSize: 2048, maxDpr: 1.25 },
  ultra: { tier: 'ultra', hdriPort: true, contactShadow: true, sheen: true, ssao: true, bloom: true, detailedDenting: true, shadowMapSize: 4096, maxDpr: 2.0 }
});

export function detectIntegratedGpu(rendererStr = '') {
  if (!rendererStr) return true;
  return IGPU_REGEX.test(String(rendererStr));
}

export function createAdaptiveGraphicsRig(options = {}) {
  const isIntegrated = options.isIntegratedGpu ?? detectIntegratedGpu(options.gpuRenderer || '');
  const getSceneRenderer = options.getSceneRenderer || (() => (typeof window !== 'undefined' ? window.sceneRenderer : null));
  let currentTier = TIER_PROFILES[options.initialTier] ? options.initialTier : (isIntegrated ? 'high' : 'ultra');
  let demoOverride = false;
  let lowFpsAccumSec = 0;

  const syncRendererTier = (targetTier) => {
    const sr = getSceneRenderer();
    if (sr && typeof sr.setQuality === 'function' && sr.currentQuality !== targetTier) {
      sr.setQuality(targetTier);
    }
  };

  const getQualityProfile = () => {
    const effectiveTier = demoOverride ? 'ultra' : currentTier;
    const base = TIER_PROFILES[effectiveTier] || TIER_PROFILES.high;
    const sr = getSceneRenderer();
    const composerActive = Boolean(sr?.composer && sr.currentQuality === 'ultra');
    return {
      ...base,
      isIntegratedGpu: isIntegrated,
      demoOverride,
      composerActive,
      aoActive: Boolean(composerActive && sr?.aoPass),
      bloomActive: Boolean(composerActive && sr?.bloomPass),
      autoDowngradeThresholdFps: 45,
      autoDowngradeWindowSec: 2.0
    };
  };

  const setQualityTier = (tier, { fromRenderer = false } = {}) => {
    if (!TIER_PROFILES[tier]) return getQualityProfile();
    currentTier = tier;
    lowFpsAccumSec = 0;
    if (!fromRenderer) syncRendererTier(demoOverride ? 'ultra' : currentTier);
    return getQualityProfile();
  };

  const setDemoOverride = (enabled) => {
    demoOverride = Boolean(enabled);
    syncRendererTier(demoOverride ? 'ultra' : currentTier);
    return getQualityProfile();
  };

  const reportFrameFps = (fps, dtSec = 1 / 60) => {
    if (!Number.isFinite(fps) || !Number.isFinite(dtSec) || dtSec <= 0) return { downgraded: false, tier: currentTier };
    if (fps < 45) {
      lowFpsAccumSec += dtSec;
      if (lowFpsAccumSec >= 2.0) {
        lowFpsAccumSec = 0;
        if (currentTier === 'ultra') {
          currentTier = 'high';
          syncRendererTier(currentTier);
          return { downgraded: true, tier: currentTier };
        }
        if (currentTier === 'high') {
          currentTier = 'performance';
          syncRendererTier(currentTier);
          return { downgraded: true, tier: currentTier };
        }
      }
    } else {
      lowFpsAccumSec = 0;
    }
    return { downgraded: false, tier: currentTier };
  };

  return { getQualityProfile, setQualityTier, setDemoOverride, reportFrameFps };
}

export function initAaaPostAndHdriRig(win = window, doc = document) {
  let gpuRenderer = '';
  try {
    const canvas = doc?.createElement?.('canvas');
    const gl = canvas?.getContext?.('webgl2') || canvas?.getContext?.('webgl');
    const dbg = gl?.getExtension?.('WEBGL_debug_renderer_info');
    if (dbg) gpuRenderer = String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '');
  } catch {
    gpuRenderer = '';
  }

  const rig = createAdaptiveGraphicsRig({
    gpuRenderer,
    getSceneRenderer: () => win?.sceneRenderer || null
  });
  const selQuality = doc?.getElementById?.('sel-gfx-quality');
  if (selQuality) {
    selQuality.addEventListener('change', () => rig.setQualityTier(selQuality.value));
  }

  if (win) {
    win.SafeLiftGraphics = rig;
  }
  return rig;
}
