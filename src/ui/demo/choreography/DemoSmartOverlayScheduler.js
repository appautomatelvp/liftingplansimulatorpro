// @purpose: Kỷ luật Overlay "Show-One, Clear-One" (Exclusive Channel TTL 2.2-3.5s, 0% Overlay ở Hồi 7-8, tự đóng mọi popover v8.5 & phục hồi 100% ngữ cảnh khi Esc)
const V85_POPOVER_IDS = [
  'display-options-popover', 'dock-more-popover', 'sl-lab-popover',
  'sl-trailer-corners-popover', 'sl-visual-contrast-popover',
  'sl-random-sandbox-popover', 'gfx-menu-popover',
  'dropdown-panel-camera', 'dropdown-panel-docs', 'dropdown-panel-system'
];

export const OVERLAY_TTL_BOUNDS_SEC = Object.freeze({ min: 2.2, max: 3.5 });

/** Trims any technical subtitle to <= 7 words for clean non-intrusive cinema HUD display. */
export function formatConciseCaption(text = '', maxWords = 7) {
  const words = String(text || '').replace(/\s+/g, ' ').trim().split(' ').filter(Boolean);
  if (words.length <= maxWords) return words.join(' ');
  return words.slice(0, maxWords).join(' ');
}

/** Maps each Demo phase/action to at most ONE exclusive technical overlay layer + hard TTL [2.2..3.5s] (0 = pure clean 3D). */
export function resolveOverlayRuleForAction(actionName = '', actIndex = -1) {
  // Hard lock: 0% overlay in Act 7 (7-Phase Touchdown) & Act 8 (Outro)
  if (Number.isFinite(actIndex) && actIndex >= 6) {
    return { layer: 'none', ttlSec: 0, overlays: null };
  }
  const act = String(actionName || '');
  if (/TARGET_APPROACH|PRECISION_TOUCHDOWN|transportPrecisionSetDown|TARGET_LOCK|APPROACH_WITH_FLIPPERS|MICRO_JOG|STS_LOCK|ESTABLISH|SLACK_DRAPE|outro|demoSts/i.test(act)) {
    return { layer: 'none', ttlSec: 0, overlays: null };
  }
  if (/CHECK_LIFT|PRETENSION|DUAL_PRETENSION|trialLift|pretension/i.test(act)) {
    return { layer: 'forces', ttlSec: 3.0, overlays: { clearFirst: true, vectors: true, cog: false, angleGizmo: false, ruler: false } };
  }
  if (/PARABOLIC_TRANSFER|OHF_CLEARANCE|TIPPER_LOWER/i.test(act)) {
    return { layer: 'ruler', ttlSec: 3.0, overlays: { clearFirst: true, vectors: false, cog: false, angleGizmo: false, ruler: true } };
  }
  if (/WIND_GUST|WIND_AND_CABLE|demoEccentricCogTilt|setWeatherAndSway|COG_SHIFT/i.test(act)) {
    return { layer: 'cog', ttlSec: 3.4, overlays: { clearFirst: true, vectors: false, cog: true, angleGizmo: true, ruler: false } };
  }
  if (/JAMMED_CORNER|cutDynamicCable/i.test(act)) {
    return { layer: 'incident', ttlSec: 3.5, overlays: { clearFirst: true, vectors: true, cog: false, angleGizmo: false, ruler: false } };
  }
  return { layer: 'none', ttlSec: 0, overlays: null };
}

export function createDemoSmartOverlayScheduler({
  doc = typeof document !== 'undefined' ? document : null,
  win = typeof window !== 'undefined' ? window : null,
  sceneActions = null
} = {}) {
  let activeLayer = 'none';
  let ttlRemainingSec = 0;
  let cinemaActive = false;
  let activeChannelCount = 0;

  const closeAllV85Popovers = () => {
    win?.UI?.layout?.closeAllMenus?.();
    win?.__SAFELIFT_CONTRAST_UI__?.close?.();
    if (!doc) return 0;
    let closed = 0;
    for (let i = 0; i < V85_POPOVER_IDS.length; i++) {
      const el = doc.getElementById(V85_POPOVER_IDS[i]);
      if (!el) continue;
      if (el.classList.contains('is-open') || el.classList.contains('open') || !el.classList.contains('hidden')) {
        el.classList.remove('is-open', 'open');
        if (V85_POPOVER_IDS[i].includes('popover') && !V85_POPOVER_IDS[i].startsWith('sl-') && V85_POPOVER_IDS[i] !== 'dock-more-popover') {
          el.classList.add('hidden');
        }
        closed += 1;
      }
    }
    const labBtn = doc.getElementById('btn-top-lab-menu');
    if (labBtn) labBtn.setAttribute('aria-expanded', 'false');
    return closed;
  };

  const setCinemaChromeHidden = (hidden) => {
    if (!doc) return;
    const cl = doc.body?.classList;
    if (hidden) cl?.add?.('demo-cinema-active');
    else cl?.remove?.('demo-cinema-active');
    doc.querySelectorAll?.('[data-sl-cinema-hide="1"]')?.forEach?.((el) => {
      el.setAttribute('data-demo-hidden-by-scheduler', hidden ? '1' : '0');
    });
  };

  const hideActiveLayerNow = () => {
    activeLayer = 'none';
    ttlRemainingSec = 0;
    activeChannelCount = 0;
    sceneActions?.clearAllTechOverlays?.();
  };

  const onDemoEnter = () => {
    cinemaActive = true;
    const closedCount = closeAllV85Popovers();
    setCinemaChromeHidden(true);
    hideActiveLayerNow();
    return { closedCount, activeLayer };
  };

  /** Exclusive Show-One, Clear-One channel scheduler (0% overlay enforced in Acts 7-8). */
  const scheduleForAction = (actionName, customParams = null, actIndex = -1) => {
    if (!cinemaActive) return { layer: 'none', ttlSec: 0 };
    const rule = resolveOverlayRuleForAction(actionName, actIndex);
    // Clear previous exclusive channel before activating any new overlay
    sceneActions?.clearAllTechOverlays?.();
    if (rule.layer === 'none' || !rule.overlays) {
      activeLayer = 'none';
      ttlRemainingSec = 0;
      activeChannelCount = 0;
      return { layer: 'none', ttlSec: 0 };
    }
    const rawTtl = Number(customParams?.overlayTtlSec) || rule.ttlSec;
    const clampedTtl = Math.max(OVERLAY_TTL_BOUNDS_SEC.min, Math.min(OVERLAY_TTL_BOUNDS_SEC.max, rawTtl));
    activeLayer = rule.layer;
    ttlRemainingSec = clampedTtl;
    activeChannelCount = 1;
    sceneActions?.execute?.('setVisualOverlays', rule.overlays);
    return { layer: activeLayer, ttlSec: ttlRemainingSec };
  };

  const step = (dt = 1 / 60) => {
    if (!cinemaActive || activeLayer === 'none') return false;
    ttlRemainingSec -= Math.max(0.001, Math.min(0.1, Number(dt) || (1 / 60)));
    if (ttlRemainingSec <= 0) {
      hideActiveLayerNow();
      return true;
    }
    return false;
  };

  const onDemoExit = () => {
    cinemaActive = false;
    activeLayer = 'none';
    ttlRemainingSec = 0;
    activeChannelCount = 0;
    setCinemaChromeHidden(false);
    win?.__SAFELIFT_SMART_DOCK__?.sync?.();
    win?.__SAFELIFT_UI_CONSOLIDATOR__?.sync?.();
    return true;
  };

  return {
    onDemoEnter,
    scheduleForAction,
    step,
    onDemoExit,
    closeAllV85Popovers,
    getState: () => ({
      cinemaActive, activeLayer, activeChannelCount,
      ttlRemainingSec: +Math.max(0, ttlRemainingSec).toFixed(3)
    })
  };
}
