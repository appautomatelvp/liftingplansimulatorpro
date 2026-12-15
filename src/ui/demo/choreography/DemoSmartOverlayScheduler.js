// @purpose: Bộ lập lịch Show-Then-Hide có TTL cứng (2.5-4.0s) cho lớp thông số 3D trong Demo, tự đóng mọi popover v8.5 lúc vào & phục hồi đúng ngữ cảnh ContextualControlConsolidator khi Esc
const V85_POPOVER_IDS = [
  'display-options-popover', 'dock-more-popover', 'sl-lab-popover',
  'sl-trailer-corners-popover', 'sl-visual-contrast-popover',
  'sl-random-sandbox-popover', 'gfx-menu-popover',
  'dropdown-panel-camera', 'dropdown-panel-docs', 'dropdown-panel-system'
];

/** Maps each Demo phase/action to at most ONE brief technical overlay layer + hard TTL (0 = pure clean 3D). */
export function resolveOverlayRuleForAction(actionName = '') {
  const act = String(actionName || '');
  // Hạ đặt 7 pha, tiếp cận STS, khóa/mở gù, mở màn -> tắt sạch 100% thông số kỹ thuật
  if (/TARGET_APPROACH|PRECISION_TOUCHDOWN|transportPrecisionSetDown|TARGET_LOCK|APPROACH_WITH_FLIPPERS|MICRO_JOG|STS_LOCK|ESTABLISH|SLACK_DRAPE|outro|demoSts/i.test(act)) {
    return { layer: 'none', ttlSec: 0, overlays: null };
  }
  // Check-Lift / Pretension -> hiện ngắn mũi tên lực & sức căng cáp (3.0s) rồi tự tắt
  if (/CHECK_LIFT|PRETENSION|DUAL_PRETENSION|trialLift|pretension/i.test(act)) {
    return { layer: 'forces', ttlSec: 3.0, overlays: { clearFirst: true, vectors: true, cog: false, angleGizmo: false, ruler: false } };
  }
  // Gió bão / Lệch CoG -> hiện ngắn trục CoG & góc nghiêng (3.5s) rồi tự tắt
  if (/WIND_GUST|WIND_AND_CABLE|demoEccentricCogTilt|setWeatherAndSway/i.test(act)) {
    return { layer: 'cog', ttlSec: 3.5, overlays: { clearFirst: true, vectors: false, cog: true, angleGizmo: true, ruler: false } };
  }
  // Kiểm chứng tĩnh không OHF -> hiện ngắn thước đo cao độ (3.0s) rồi tự tắt
  if (/OHF_CLEARANCE|TIPPER_LOWER/i.test(act)) {
    return { layer: 'ruler', ttlSec: 3.0, overlays: { clearFirst: true, vectors: false, cog: false, angleGizmo: false, ruler: true } };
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
    sceneActions?.clearAllTechOverlays?.();
  };

  const onDemoEnter = () => {
    cinemaActive = true;
    const closedCount = closeAllV85Popovers();
    setCinemaChromeHidden(true);
    hideActiveLayerNow();
    return { closedCount, activeLayer };
  };

  const scheduleForAction = (actionName, customParams = null) => {
    if (!cinemaActive) return { layer: 'none', ttlSec: 0 };
    const rule = resolveOverlayRuleForAction(actionName);
    if (rule.layer === 'none' || !rule.overlays) {
      hideActiveLayerNow();
      return { layer: 'none', ttlSec: 0 };
    }
    const clampedTtl = Math.max(2.5, Math.min(4.0, Number(customParams?.overlayTtlSec) || rule.ttlSec));
    activeLayer = rule.layer;
    ttlRemainingSec = clampedTtl;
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
    setCinemaChromeHidden(false);
    // Phục hồi chính xác trạng thái ẩn/hiện theo ngữ cảnh của v8.5 (không ép hiện thanh trống)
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
    getState: () => ({ cinemaActive, activeLayer, ttlRemainingSec: +Math.max(0, ttlRemainingSec).toFixed(3) })
  };
}
