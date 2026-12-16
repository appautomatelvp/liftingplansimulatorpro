// @purpose: Native 1080p (<= 2.16 MP) pixel-budget DPR clamp, smart surface anisotropy, and 58 FPS pacing governor
export const NATIVE_1080P_MAX_MEGAPIXELS = 2.16;
export const NATIVE_1080P_TARGET_PIXELS = 1920 * 1080;

const HIGH_DETAIL_ANISO_RX = /PortQuay|decal|stencil|placard|csc|tag_|mark|grid|label/i;

export function resolveNative1080pPixelBudgetDpr({
  width = 1920,
  height = 1080,
  requestedDpr = 1,
  isSoftware = false
} = {}) {
  if (isSoftware) return 0.5;
  const w = Math.max(1, Number(width) || 1920);
  const h = Math.max(1, Number(height) || 1080);
  const px = w * h;
  const req = Math.max(1.0, Number(requestedDpr) || 1.0);
  // 1920x1080 yields exact 1.000 DPR (2.0736 MP <= 2.16 MP); sub-1080p viewports allow up to budget.
  const budgetCap = Math.sqrt(NATIVE_1080P_TARGET_PIXELS / px);
  const hardCeiling = Math.sqrt((NATIVE_1080P_MAX_MEGAPIXELS * 1e6) / px);
  const dprCap = Math.max(1.0, Math.min(budgetCap, hardCeiling));
  return Number(Math.max(1.0, Math.min(req, dprCap)).toFixed(3));
}

export function resolveSmartMaterialAnisotropy(matOrTexName = '', maxAniso = 16) {
  const cap = Math.max(1, Math.min(16, Number(maxAniso) || 16));
  if (HIGH_DETAIL_ANISO_RX.test(String(matOrTexName || ''))) {
    return cap;
  }
  return Math.min(4, cap);
}

export function createNative1080p58FpsPacer({
  targetFrameMs = 17.2,
  interveneSec = 0.28,
  recoverFrameMs = 16.95,
  recoverSec = 1.6
} = {}) {
  let avgFrameMs = 16.67;
  let badSec = 0;
  let goodSec = 0;
  let pacingActive = false;

  const sampleFrame = (dtSec = 0.016) => {
    const dt = Number(dtSec);
    if (!Number.isFinite(dt) || dt <= 0.0005 || dt >= 0.25) {
      return getState();
    }
    const frameMs = dt * 1000;
    avgFrameMs = avgFrameMs * 0.85 + frameMs * 0.15;

    if (avgFrameMs > targetFrameMs) {
      badSec += dt;
      goodSec = 0;
      if (!pacingActive && badSec >= interveneSec) {
        pacingActive = true;
      }
    } else if (avgFrameMs <= recoverFrameMs) {
      goodSec += dt;
      badSec = 0;
      if (pacingActive && goodSec >= recoverSec) {
        pacingActive = false;
      }
    } else {
      badSec = Math.max(0, badSec - dt * 0.5);
    }
    return getState();
  };

  const getState = () => ({
    pacingActive,
    avgFrameMs: Number(avgFrameMs.toFixed(2)),
    shadowStride: pacingActive ? (avgFrameMs > 25.0 ? 3 : 2) : 1,
    aoScaleCap: 0.50,
    aoSamples: pacingActive ? 8 : 12,
    ecoBypassAo: Boolean(pacingActive && avgFrameMs > 20.5),
    ecoBypassComposer: Boolean(pacingActive && avgFrameMs > 23.5)
  });

  const reset = () => {
    avgFrameMs = 16.67;
    badSec = 0;
    goodSec = 0;
    pacingActive = false;
  };

  return { sampleFrame, getState, reset };
}
