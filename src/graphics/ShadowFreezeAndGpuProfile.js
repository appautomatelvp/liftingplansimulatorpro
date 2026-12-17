// @purpose: Nhận diện iGPU laptop (Intel Arc/Iris/UHD, SwiftShader) để tối ưu shadow/DPR và đóng băng Shadow Map khi vật thể đứng yên (Shadow Freeze)

/**
 * Probes WebGL renderer string safely to distinguish laptop integrated/software GPUs
 * (e.g. Intel Arc 130V/140V iGPU, Iris Xe, UHD, SwiftShader) from discrete desktop GPUs.
 */
export function detectGpuHardwareProfile(renderer) {
  let rendererName = '';
  try {
    const gl = renderer?.getContext?.();
    if (gl) {
      const dbg = gl.getExtension('WEBGL_debug_renderer_info');
      rendererName = dbg
        ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '')
        : String(gl.getParameter(gl.RENDERER) || '');
    }
  } catch (_) { /* headless / mocked GL */ }

  const lower = rendererName.toLowerCase();
  const isSoftware = /swiftshader|llvmpipe|software|microsoft basic render/.test(lower);
  const isDiscrete = /nvidia|geforce|rtx|gtx|quadro|radeon rx|arc a\d{3}|arc b\d{3}/.test(lower);
  const isIntegrated = !isDiscrete && (
    isSoftware
    || /intel|iris|uhd|hd graphics|arc\(tm\)|apple|mali|adreno|radeon\(tm\) graphics|vega/.test(lower)
  );

  return {
    rendererName,
    isSoftware,
    isIntegrated,
    recommendedShadowSize: isSoftware ? 1024 : (isIntegrated ? 2048 : 4096),
    recommendedMaxDpr: isSoftware ? 1.0 : (isIntegrated ? 1.25 : 1.5)
  };
}

/**
 * Shadow Map Freeze controller: disables redundant per-frame shadow map re-renders
 * when cargo, hook, beams, crane and sun light are stationary (e.g. while orbiting
 * the camera or resting on the quay), re-enabling in 0 frames on any motion.
 */
export function createShadowFreezeController({ renderer = null, envManager = null, isIntegrated = false } = {}) {
  let prevSig = '';
  let dirtyFrames = 4; // render first few frames after boot to bake initial shadows
  let frozen = false;
  let skippedPasses = 0;
  let swThrottleTick = 0;
  let igpuMoveTick = 0;
  let pendingSettleBake = false;

  const invalidate = (frames = 2) => {
    dirtyFrames = Math.max(dirtyFrames, frames);
    frozen = false;
    if (renderer?.shadowMap && renderer.shadowMap.enabled) {
      renderer.shadowMap.needsUpdate = true;
    }
  };

  const buildSignature = (ctx) => {
    const phy = ctx?.phy;
    const state = ctx?.state;
    const sun = envManager?.sunLight;
    const q = (n) => (Number.isFinite(n) ? Math.round(n / 0.0015) : 0);
    const cp = phy?.cargoPos;
    const cq = phy?.cargoQuat;
    const hp = phy?.hookPos;
    const sp = sun?.position;
    const broken = Array.isArray(phy?.cables) ? phy.cables.reduce((a, c) => a + (c?.broken ? 1 : 0), 0) : 0;
    const beamsLen = Array.isArray(phy?.beams) ? phy.beams.length : 0;
    const b0y = beamsLen > 0 ? q(phy.beams[0]?.x?.y) : 0;
    const b0qy = beamsLen > 0 ? q(phy.beams[0]?.q?.y) : 0;
    const isSw = (sun?.shadow?.mapSize?.width || 0) > 0 && sun.shadow.mapSize.width <= 512;
    const qs = (n) => (Number.isFinite(n) ? (isSw ? Math.round(n) : Math.round(n * 1000)) : 0);
    return [
      q(cp?.x), q(cp?.y), q(cp?.z),
      q(cq?.x), q(cq?.y), q(cq?.z), q(cq?.w),
      q(hp?.x), q(hp?.y), q(hp?.z),
      qs(sp?.x), qs(sp?.y), qs(sp?.z),
      b0y, b0qy, beamsLen, broken,
      state?.cargoType || '', state?.beamType || '', state?.craneType || '',
      state?.sceneId || '', state?.groundId || '',
      envManager?.currentPresetId || '', sun?.shadow?.mapSize?.width || 0,
      q(state?.cargoYawDeg), q(state?.L), q(state?.W), q(state?.H),
      state?.poseLock ? 1 : 0
    ].join('|');
  };

  const onBeforeRender = (ctx = null) => {
    if (!renderer?.shadowMap || !renderer.shadowMap.enabled) return false;
    if (!ctx) {
      // Legacy render() caller without sim state: keep shadow autoUpdate alive
      renderer.shadowMap.autoUpdate = true;
      renderer._shadowBakedThisFrame = true;
      frozen = false;
      return true;
    }

    // Never freeze while directional shadow map texture is missing/disposed (prevents blank depth=0 gray frustum square!)
    const sun = envManager?.sunLight;
    if (sun?.castShadow && !sun.shadow?.map) {
      dirtyFrames = Math.max(dirtyFrames, 3);
    }

    const isSoftwareShadow = (sun?.shadow?.mapSize?.width || 0) > 0 && sun.shadow.mapSize.width <= 512;
    const sig = buildSignature(ctx);
    const moved = sig !== prevSig;
    if (moved) {
      prevSig = sig;
      if (isSoftwareShadow) {
        swThrottleTick = (swThrottleTick + 1) % 12;
        if (swThrottleTick === 1) dirtyFrames = Math.max(dirtyFrames, 1);
      } else if (isIntegrated) {
        // Interleave iGPU 2048 shadow updates onto odd ticks so ShadowMap never spikes on the same frame as even GTAO bake
        igpuMoveTick += 1;
        const mod = ctx?.state?.demoActive ? 6 : Math.max(2, Number(ctx?.shadowStride) || 2);
        if ((igpuMoveTick % mod) === 1) { dirtyFrames = Math.max(dirtyFrames, 1); pendingSettleBake = false; }
        else pendingSettleBake = true;
      } else {
        dirtyFrames = Math.max(dirtyFrames, 2);
      }
    } else if (pendingSettleBake) {
      dirtyFrames = Math.max(dirtyFrames, 1);
      pendingSettleBake = false;
    }

    renderer.shadowMap.autoUpdate = false;
    if (dirtyFrames > 0) {
      dirtyFrames -= 1;
      renderer.shadowMap.needsUpdate = true;
      renderer._shadowBakedThisFrame = true;
      frozen = false;
      return true;
    }

    renderer.shadowMap.needsUpdate = false;
    renderer._shadowBakedThisFrame = false;
    frozen = true;
    skippedPasses += 1;
    return false;
  };

  return {
    invalidate,
    onBeforeRender,
    getState: () => ({ frozen, dirtyFrames, skippedPasses })
  };
}
