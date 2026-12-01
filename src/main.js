import './styles/app.css';
import './styles/tablet.css';
import './saas/saas.css';
import { applyDocumentBrand, BRAND, COPYRIGHT } from './saas/branding.js';
import { createI18nApi, getLang, setLang } from './i18n/index.js';
import { bootApp } from './app/boot.js';
import { installUiControllers } from './ui/controllers/index.js';
import { createUiServices } from './ui/services/index.js';
import { installSaasSession } from './saas/session.js';
import { applyUrlLaunchParamsToSim } from './seo/url_launch_apply.js';
import { openVisualCadStudioModal } from './ui/cad_studio_modal.js';
import { saveCustomCargo } from './saas/custom_cargo_data.js';
import { installStructuralDamageRuntimeBridge } from './ui/structural_damage_hud.js';
import { installUnifiedPhysicsRuntime } from './rigging/UnifiedPhysicsRuntime.js';

installStructuralDamageRuntimeBridge();
installUnifiedPhysicsRuntime();

window.__applySafeLiftUrlLaunch = applyUrlLaunchParamsToSim;
window.openSafeLiftCadStudio = (opts = {}) => {
  const saas = window.SafeLift?.saas || {};
  const maxSlots = saas.entitlements?.quotas?.maxCustomCargos || 20;
  return openVisualCadStudioModal({
    lang: getLang(),
    onApplyTo3D: (def) => {
      if (typeof window.applyCustomComposedCargoTo3D === 'function') window.applyCustomComposedCargoTo3D(def);
      document.getElementById('modal-3d-library')?.classList?.add('hidden');
      opts.onApplyTo3D?.(def);
    },
    onSaveToCloud: saas.db && saas.profile?.uid
      ? async (def, existingId) => saveCustomCargo(saas.db, saas.profile, def, { existingId, maxSlots })
      : null,
    ...opts
  });
};
document.addEventListener('click', (e) => {
  const trigger = e.target instanceof Element ? e.target.closest('#btn-open-visual-cad-studio, #tab-mode-assembly') : null;
  if (!trigger) return;
  e.preventDefault();
  e.stopImmediatePropagation();
  window.openSafeLiftCadStudio();
}, true);

const i18n = createI18nApi();
const syncHomeLogoLink = (lang) => {
  const link = document.getElementById('top-brand-home-link');
  if (link) link.setAttribute('href', lang === 'vi' ? '/vi/' : '/');
};
syncHomeLogoLink(getLang());
window.addEventListener('safelift:language-changed', () => syncHomeLogoLink(getLang()));
applyDocumentBrand(getLang());
window.SafeLift = {
  brand: BRAND,
  copyright: COPYRIGHT,
  i18n,
  saas: { profile: null, authUser: null, db: null, canAccessFeature: () => false }
};

// Align sim state.lang with persisted preference before the authenticated workspace boots.
window.__SAFELIFT_BOOT_LANG__ = getLang();

let runtime = null;
let services = null;
let controllers = null;
let saasSession = null;

function startAuthorizedWorkspace({ profile }) {
  if (runtime) return;
  document.body.classList.add('saas-workspace-authorized');
  document.body.classList.remove('saas-locked');
  runtime = bootApp();
  services = createUiServices(runtime);
  controllers = installUiControllers(runtime, services);
  const state = runtime?.state || runtime?.api?.getState?.();
  if (state && typeof state === 'object') state.lang = getLang();
  console.info(`[${BRAND.name}] Authenticated workspace boot complete`, {
    uid: profile.uid,
    tier: profile.tier,
    role: profile.role,
    lang: getLang(),
    CAE: Object.keys(runtime.deps.CAE || {}),
    GFX: Object.keys(runtime.deps.GFX || {}),
    experimentalPhysicsWorld: runtime.flags.experimentalPhysicsWorld,
    scenarios: runtime.scenarios?.list?.()?.map((scenario) => scenario.id),
    physicsPort: !!runtime.physicsPort
  });
}

function onProfileChange(profile) {
  if (!profile) return;
  document.body.classList.add('saas-workspace-authorized');
  document.body.classList.remove('saas-locked');
  setLang(getLang());
}

function onSignedOut() {
  document.body.classList.add('saas-locked');
}

saasSession = installSaasSession({
  onWorkspaceAuthorized: startAuthorizedWorkspace,
  onProfileChange,
  onSignedOut
});

export { setLang, getLang, i18n, saasSession };
