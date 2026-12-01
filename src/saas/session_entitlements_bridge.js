// @purpose: Cầu nối đồng bộ Ma trận Gói Dịch vụ realtime (system_config/tier_entitlements) vào phiên làm việc 3D và xử lý tuyến xem trước chỉ đọc /share/:id không cần đăng nhập
import { evaluateUserEntitlements, normalizeTierEntitlementsDoc, subscribeTierEntitlements } from './tier_entitlements.js';
import { mountReadOnlyShareBanner, parseShareIdFromPath, readSharedPlanById } from './shared_plan_service.js';
import { syncViewportWatermark } from './viewport_watermark.js';
import { clearAppSplash } from './session_ui_bindings.js';

export function createSessionEntitlementsController({ featureAccess }) {
  let tierMatrix = normalizeTierEntitlementsDoc({});
  let latestProfile = null;
  let unsubscribe = null;

  const apply = (profile = latestProfile) => {
    latestProfile = profile;
    const entitlements = evaluateUserEntitlements({ profile, tierMatrix });
    if (typeof window !== 'undefined' && window.SafeLift?.saas) {
      window.SafeLift.saas.tierMatrix = tierMatrix;
      window.SafeLift.saas.entitlements = entitlements;
    }
    featureAccess?.setEntitlements?.(entitlements);
    syncViewportWatermark(profile, { entitlements });
    return entitlements;
  };

  return {
    connect(db) {
      if (unsubscribe || !db) return;
      unsubscribe = subscribeTierEntitlements(db, (freshDoc) => {
        tierMatrix = freshDoc;
        if (latestProfile) apply(latestProfile);
      });
    },
    syncProfile(profile) {
      return apply(profile);
    },
    reset() {
      unsubscribe?.();
      unsubscribe = null;
      latestProfile = null;
      if (typeof window !== 'undefined' && window.SafeLift?.saas) {
        window.SafeLift.saas.entitlements = null;
      }
      featureAccess?.setEntitlements?.(null);
    },
    dispose() {
      unsubscribe?.();
      unsubscribe = null;
    }
  };
}

function applySharedSnapshotToRuntime(plan) {
  const tryApply = (attempt = 0) => {
    const runtime = window.__LIFTING_RUNTIME__;
    const state = runtime?.api?.getState?.();
    if (!state) {
      if (attempt < 40) window.setTimeout(() => tryApply(attempt + 1), 150);
      return;
    }
    if (plan.customCargoDef && typeof window.applyCustomComposedCargoTo3D === 'function') {
      window.applyCustomComposedCargoTo3D(plan.customCargoDef);
    }
    const inputs = plan.snapshot?.inputs;
    if (inputs && typeof inputs === 'object') {
      for (const [k, v] of Object.entries(inputs)) {
        if (k !== 'lugs') state[k] = v;
      }
      if (Array.isArray(inputs.lugs) && runtime.deps?.THREE?.Vector3) {
        state.lugs = inputs.lugs.map((l) => new runtime.deps.THREE.Vector3(l.x, l.y, l.z));
      }
      state.pendingConform = 'skip';
      runtime.api.rebuildCargoAndRig?.(false);
    }
  };
  tryApply(0);
}

export function tryBootSharedPlanPreview({ db, root, featureAccess, onWorkspaceAuthorized }) {
  if (typeof window === 'undefined') return null;
  const shareId = parseShareIdFromPath(window.location.pathname);
  if (!shareId) return null;

  let banner = null;
  (async () => {
    try {
      const plan = await readSharedPlanById(db, shareId);
      if (!plan) {
        clearAppSplash();
        return;
      }
      if (root) root.hidden = true;
      document.body.classList.remove('saas-locked');
      const guestProfile = { uid: 'shared-viewer', role: 'user', tier: 'free', status: 'active', readOnlyShare: true };
      onWorkspaceAuthorized?.({ profile: guestProfile, authUser: null, db, auth: null, featureAccess });
      banner = mountReadOnlyShareBanner({
        plan,
        onCloneToWorkspace: () => { window.location.href = '/app/'; }
      });
      applySharedSnapshotToRuntime(plan);
      clearAppSplash();
    } catch (err) {
      console.error('❌ [SHARE - tryBootSharedPlanPreview]: Không mở được link chia sẻ 3D', err);
      clearAppSplash();
    }
  })();

  return { dispose() { banner?.dispose?.(); } };
}
