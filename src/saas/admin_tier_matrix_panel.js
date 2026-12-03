// @purpose: Giao diện tab "Plan & Entitlement Matrix" chuẩn Enterprise trong /admin cho phép Admin chỉnh trực tiếp hạn mức số lượng, quyền tính năng của 4 gói (Free / Trial 24h / Pro / Enterprise) và ngoại lệ riêng từng user
import {
  ENTITLEMENT_FEATURE_META,
  ENTITLEMENT_QUOTA_META,
  ENTITLEMENT_TIERS,
  createDefaultTierMatrix,
  evaluateUserEntitlements,
  normalizeTierEntitlementsDoc,
  saveTierEntitlements,
  saveUserEntitlementOverrides
} from './tier_entitlements.js';
import { escapeHtml } from './session_ui_bindings.js';

const TIER_LABELS = {
  free: { vi: 'Free', en: 'Free' },
  trial: { vi: 'Trial 24h', en: 'Trial 24h' },
  pro: { vi: 'Pro', en: 'Pro' },
  enterprise: { vi: 'Enterprise', en: 'Enterprise' }
};

const FEATURE_STATE_OPTIONS = [
  { id: 'active', vi: 'Mở (Active)', en: 'Active' },
  { id: 'tier_locked', vi: 'Khóa gói', en: 'Tier Locked' },
  { id: 'upgrading', vi: 'Đang nâng cấp', en: 'Upgrading' }
];

const OVERRIDE_FEATURE_KEYS = ['customCargoComposer', 'oneClickRiggingWarehouse', 'readOnlyShareLink', 'windSimulation', 'hideWatermark'];

export function renderTierMatrixSection({
  tr, lang = 'vi', canEditUsers = false, tierEntitlements = null,
  tierBusy = false, tierReason = '', previewTier = 'free'
}) {
  const doc = normalizeTierEntitlementsDoc(tierEntitlements);
  const safePreview = ENTITLEMENT_TIERS.includes(previewTier) ? previewTier : 'free';
  const previewEval = evaluateUserEntitlements({
    profile: safePreview === 'trial'
      ? { tier: 'free', trialEndsAt: Date.now() + 86400000 }
      : { tier: safePreview },
    tierMatrix: doc
  });
  const activeFeatCount = Object.values(previewEval.features).filter((s) => s === 'active').length;
  const dis = !canEditUsers || tierBusy ? 'disabled' : '';

  const quotaRows = ENTITLEMENT_QUOTA_META.map((qm) => {
    const label = lang === 'vi' ? qm.labelVi : qm.labelEn;
    const cells = ENTITLEMENT_TIERS.map((tier) => {
      const val = doc.tiers[tier].quotas[qm.key];
      return `<td><input type="number" class="saas-cms-matrix-num" min="${qm.min}" max="${qm.max}" step="1" data-tier-quota="${tier}:${qm.key}" value="${val}" ${dis} style="width:82px;padding:6px 8px"></td>`;
    }).join('');
    return `<tr><td><strong>${escapeHtml(label)}</strong><small style="display:block;opacity:.7">${escapeHtml(qm.key)}</small></td>${cells}</tr>`;
  }).join('');

  const featureRows = ENTITLEMENT_FEATURE_META.map((fm) => {
    const label = lang === 'vi' ? fm.labelVi : fm.labelEn;
    const cells = ENTITLEMENT_TIERS.map((tier) => {
      const cur = doc.tiers[tier].features[fm.key];
      const opts = FEATURE_STATE_OPTIONS.map((o) =>
        `<option value="${o.id}" ${cur === o.id ? 'selected' : ''}>${escapeHtml(lang === 'vi' ? o.vi : o.en)}</option>`
      ).join('');
      return `<td><select data-tier-feature="${tier}:${fm.key}" ${dis} style="padding:6px 8px;min-width:118px">${opts}</select></td>`;
    }).join('');
    return `<tr><td><strong>${escapeHtml(label)}</strong><small style="display:block;opacity:.7">${escapeHtml(fm.key)}</small></td>${cells}</tr>`;
  }).join('');

  const previewChips = ENTITLEMENT_TIERS.map((t) =>
    `<button type="button" class="saas-cms-chip ${safePreview === t ? 'saas-cms-primary-btn' : ''}" data-tier-preview="${t}">${escapeHtml(TIER_LABELS[t][lang] || t)}</button>`
  ).join('');

  return `<section class="saas-admin-card" data-section="plans">
    <div class="saas-admin-title-row">
      <div>
        <div class="saas-auth-kicker">${tr('cmsPlansKicker')}</div>
        <h2>${tr('cmsPlansTitle')}</h2>
        <p>${tr('cmsPlansSubtitle')}</p>
      </div>
      <div class="saas-cms-header-actions">
        <button type="button" class="saas-secondary-button" data-action="reset-tier-matrix" ${dis}>${tr('cmsPlansResetBtn')}</button>
        <button type="button" class="saas-secondary-button saas-cms-primary-btn" data-action="save-tier-matrix" ${dis}>${tierBusy ? tr('adminLoading') : tr('cmsPlansSaveBtn')}</button>
      </div>
    </div>
    ${canEditUsers ? '' : `<div class="saas-admin-notice" role="note">${tr('adminReadOnlyHint')}</div>`}
    <div class="saas-admin-search">
      <div class="saas-cms-toolbar">
        <label class="saas-cms-field saas-cms-span-2">${tr('cmsPlansReasonLabel')}<input id="admin-tier-reason" type="text" maxlength="200" placeholder="${escapeHtml(tr('cmsPlansReasonPlaceholder'))}" value="${escapeHtml(tierReason)}" ${dis}></label>
      </div>
      <div class="saas-cms-chips" style="margin-top:8px">
        <span>${tr('cmsPlansPreviewLabel')}</span>${previewChips}
        <span class="saas-pill status-active">${escapeHtml(tr('cmsPlansPreviewSummary', { tier: safePreview.toUpperCase(), plans: previewEval.quotas.maxLiftPlans, cargos: previewEval.quotas.maxCustomCargos, active: activeFeatCount, total: ENTITLEMENT_FEATURE_META.length }))}</span>
      </div>
    </div>
    <h3 style="margin:14px 0 8px">${tr('cmsPlansQuotasHeading')}</h3>
    <div class="saas-table-wrap"><table class="saas-users-table">
      <thead><tr><th>${tr('cmsPlansColQuota')}</th>${ENTITLEMENT_TIERS.map((t) => `<th>${escapeHtml(TIER_LABELS[t][lang] || t)}</th>`).join('')}</tr></thead>
      <tbody>${quotaRows}</tbody>
    </table></div>
    <h3 style="margin:18px 0 8px">${tr('cmsPlansFeaturesHeading')}</h3>
    <div class="saas-table-wrap"><table class="saas-users-table">
      <thead><tr><th>${tr('cmsPlansColFeature')}</th>${ENTITLEMENT_TIERS.map((t) => `<th>${escapeHtml(TIER_LABELS[t][lang] || t)}</th>`).join('')}</tr></thead>
      <tbody>${featureRows}</tbody>
    </table></div>
  </section>`;
}

export function readTierMatrixFormPayload(root) {
  const tiers = {};
  for (const t of ENTITLEMENT_TIERS) tiers[t] = { quotas: {}, features: {} };
  root?.querySelectorAll?.('[data-tier-quota]')?.forEach((el) => {
    const [tier, key] = String(el.dataset.tierQuota || '').split(':');
    if (tiers[tier] && key) tiers[tier].quotas[key] = Number(el.value);
  });
  root?.querySelectorAll?.('[data-tier-feature]')?.forEach((el) => {
    const [tier, key] = String(el.dataset.tierFeature || '').split(':');
    if (tiers[tier] && key) tiers[tier].features[key] = String(el.value || 'active');
  });
  const reason = String(root?.querySelector?.('#admin-tier-reason')?.value || '').trim();
  return { doc: normalizeTierEntitlementsDoc({ tiers }), reason };
}

export function renderUserOverrideFieldsHtml({ tr, lang = 'vi', user, canEditUsers = false }) {
  if (!user) return '';
  const uid = user.uid || user.id || '';
  const ov = user.entitlementOverrides && typeof user.entitlementOverrides === 'object' ? user.entitlementOverrides : {};
  const dis = canEditUsers ? '' : 'disabled';

  const quotaInputs = ENTITLEMENT_QUOTA_META.map((qm) => {
    const val = ov.quotas?.[qm.key] ?? '';
    return `<label class="saas-cms-field">${escapeHtml(lang === 'vi' ? qm.labelVi : qm.labelEn)}<input type="number" min="${qm.min}" max="${qm.max}" placeholder="—" data-user-ov-quota="${qm.key}" value="${escapeHtml(val)}" ${dis}></label>`;
  }).join('');

  const featSelects = ENTITLEMENT_FEATURE_META.filter((f) => OVERRIDE_FEATURE_KEYS.includes(f.key)).map((fm) => {
    const cur = ov.features?.[fm.key] || '';
    const opts = [
      `<option value="" ${cur === '' ? 'selected' : ''}>${escapeHtml(tr('cmsOverrideInherit'))}</option>`,
      ...FEATURE_STATE_OPTIONS.map((o) => `<option value="${o.id}" ${cur === o.id ? 'selected' : ''}>${escapeHtml(lang === 'vi' ? o.vi : o.en)}</option>`)
    ].join('');
    return `<label class="saas-cms-field">${escapeHtml(lang === 'vi' ? fm.labelVi : fm.labelEn)}<select data-user-ov-feature="${fm.key}" ${dis}>${opts}</select></label>`;
  }).join('');

  return `<div class="saas-admin-search" style="margin-top:14px;border-top:1px solid rgba(255,255,255,.12);padding-top:12px">
    <div class="saas-auth-kicker">${tr('cmsOverrideTitle')}</div>
    <small style="display:block;margin-bottom:8px;opacity:.8">${tr('cmsOverrideHint')}</small>
    <div class="saas-cms-form-grid">${quotaInputs}${featSelects}
      <label class="saas-cms-field saas-cms-span-2">${tr('cmsPlansReasonLabel')}<input id="admin-user-override-reason" type="text" maxlength="200" placeholder="${escapeHtml(tr('cmsOverrideReasonPlaceholder'))}" ${dis}></label>
    </div>
    ${canEditUsers ? `<div class="saas-cms-btn-row" style="margin-top:10px">
      <button type="button" class="saas-secondary-button saas-cms-primary-btn" data-action="save-user-override" data-override-uid="${escapeHtml(uid)}">${tr('cmsOverrideSaveBtn')}</button>
      <button type="button" class="saas-secondary-button" data-action="clear-user-override" data-override-uid="${escapeHtml(uid)}">${tr('cmsOverrideClearBtn')}</button>
    </div>` : ''}
  </div>`;
}

export function readUserOverridePayload(root) {
  const quotas = {};
  const features = {};
  root?.querySelectorAll?.('[data-user-ov-quota]')?.forEach((el) => {
    const raw = String(el.value ?? '').trim();
    if (raw !== '' && Number.isFinite(Number(raw))) quotas[el.dataset.userOvQuota] = Number(raw);
  });
  root?.querySelectorAll?.('[data-user-ov-feature]')?.forEach((el) => {
    const val = String(el.value || '').trim();
    if (val) features[el.dataset.userOvFeature] = val;
  });
  const reason = String(root?.querySelector?.('#admin-user-override-reason')?.value || '').trim();
  const hasAny = Object.keys(quotas).length > 0 || Object.keys(features).length > 0;
  return { overrides: hasAny ? { quotas, features } : null, reason };
}

export function bindTierMatrixEvents(root, {
  db, authUser, canEditUsers, tr, getBusy, setBusy, setDoc, setReason, setPreview, setStatus, onReloadUsers, onReloadAudit, render
}) {
  root.querySelector('#admin-tier-reason')?.addEventListener('input', (e) => setReason(e.currentTarget.value));
  root.querySelectorAll('[data-tier-preview]').forEach((btn) => {
    btn.addEventListener('click', () => { setPreview(btn.dataset.tierPreview || 'free'); render(); });
  });
  root.querySelector('[data-action="reset-tier-matrix"]')?.addEventListener('click', () => {
    if (!canEditUsers || getBusy()) return;
    setDoc(normalizeTierEntitlementsDoc({ tiers: createDefaultTierMatrix() }));
    setStatus(tr('cmsPlansResetNotice'), false);
    render();
  });
  root.querySelector('[data-action="save-tier-matrix"]')?.addEventListener('click', async () => {
    if (!canEditUsers || getBusy()) return;
    const { doc, reason } = readTierMatrixFormPayload(root);
    setBusy(true); render();
    try {
      const saved = await saveTierEntitlements(db, authUser.uid, doc, { reason: reason || 'CMS tier matrix save' });
      setDoc(saved); setReason('');
      setStatus(tr('cmsPlansSaved'), false);
      onReloadAudit?.();
    } catch (err) {
      console.error('❌ [CMS - saveTierMatrix]: Không lưu được ma trận gói', err);
      setStatus(tr('adminFlagsError'), true);
    } finally { setBusy(false); render(); }
  });
  const saveOv = async (uid, overrides, reason) => {
    if (!canEditUsers || !uid) return;
    try {
      await saveUserEntitlementOverrides(db, authUser.uid, uid, overrides, reason || 'CMS user override');
      setStatus(tr('cmsOverrideSaved'), false);
      await onReloadUsers?.(false); onReloadAudit?.();
    } catch (err) {
      console.error('❌ [CMS - saveUserOverride]: Lỗi lưu ngoại lệ user', err);
      setStatus(tr('adminUpdateFailed'), true); render();
    }
  };
  root.querySelector('[data-action="save-user-override"]')?.addEventListener('click', (e) => {
    const { overrides, reason } = readUserOverridePayload(root);
    saveOv(e.currentTarget.dataset.overrideUid, overrides, reason);
  });
  root.querySelector('[data-action="clear-user-override"]')?.addEventListener('click', (e) => {
    saveOv(e.currentTarget.dataset.overrideUid, null, 'Clear per-user entitlement override');
  });
}
