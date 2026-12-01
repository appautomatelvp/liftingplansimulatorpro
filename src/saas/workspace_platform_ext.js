// @purpose: Mở rộng Workspace SaaS cho Tab Kiện Hàng 3D Tự Tạo (3D Cargo Composer), Lắp Dụng Cụ 1 Chạm, Kho CAD IndexedDB và Chia Sẻ Link 3D
import { deleteCustomCargo, listCustomCargos, parseCustomCargoRecord, saveCustomCargo } from './custom_cargo_data.js';
import { openCustomCargoComposerModal } from '../ui/custom_cargo_composer.js';
import { escapeHtml } from './workspace_views.js';

export function renderCustomCargoCard(item, { lang = 'vi' } = {}) {
  const vi = lang !== 'en';
  const dims = [item.L, item.W, item.H].every(Number.isFinite) ? `${item.L} × ${item.W} × ${item.H} m` : '';
  const meta = [
    item.totalMassT != null ? `${item.totalMassT} t` : '',
    dims,
    item.blockCount ? `${item.blockCount} ${vi ? 'khối' : 'blocks'}` : '',
    item.lugCount ? `${item.lugCount} ${vi ? 'tai cẩu' : 'lugs'}` : ''
  ].filter(Boolean).join(' · ');
  return `<article class="saas-workspace-card">
    <div class="saas-workspace-card-icon">🧱</div>
    <div class="saas-workspace-card-main">
      <div class="saas-workspace-card-title"><strong>${escapeHtml(item.name)}</strong><span class="saas-workspace-version">3D CUSTOM</span></div>
      <small>${escapeHtml(meta)}</small>
    </div>
    <div class="saas-workspace-card-actions">
      <button type="button" data-action="apply-cargo" data-id="${escapeHtml(item.id)}">⚡ ${vi ? 'Đưa vào 3D' : 'Mount 3D'}</button>
      <button type="button" data-action="edit-cargo" data-id="${escapeHtml(item.id)}">${vi ? 'Sửa khối' : 'Edit'}</button>
      <button type="button" class="is-danger" data-action="delete" data-id="${escapeHtml(item.id)}">${vi ? 'Xóa' : 'Delete'}</button>
    </div>
  </article>`;
}

export async function loadCustomCargoItems(db, uid, maxSlots = 20) {
  const list = await listCustomCargos(db, uid, maxSlots);
  return { items: list, cursor: null, hasMore: false };
}

export function launchCargoComposer({ db, profile, item = null, lang = 'vi', maxSlots = 20, onSaved, onApplied }) {
  const initialDef = item ? parseCustomCargoRecord(item) : null;
  return openCustomCargoComposerModal({
    initialDef,
    existingId: item?.id || null,
    lang,
    onApplyTo3D: (def) => {
      if (typeof window !== 'undefined' && typeof window.applyCustomComposedCargoTo3D === 'function') {
        window.applyCustomComposedCargoTo3D(def);
      }
      if (typeof onApplied === 'function') onApplied(def);
    },
    onSaveToCloud: db && profile?.uid
      ? async (def, existingId) => {
          await saveCustomCargo(db, profile, def, { existingId, maxSlots });
          if (typeof onSaved === 'function') await onSaved(def);
        }
      : null
  });
}

export function applyCustomCargoItem(item) {
  const def = parseCustomCargoRecord(item);
  if (!def) return false;
  if (typeof window !== 'undefined' && typeof window.applyCustomComposedCargoTo3D === 'function') {
    return window.applyCustomComposedCargoTo3D(def);
  }
  return false;
}

export async function removeCustomCargoItem(db, uid, id) {
  await deleteCustomCargo(db, uid, id);
}

export function resolveWorkspaceEntitlements(fallbackLimit = 20) {
  const ent = typeof window !== 'undefined' ? window.SafeLift?.saas?.entitlements : null;
  const q = ent?.quotas || {};
  return {
    entitlements: ent,
    maxLiftPlans: Number.isFinite(q.maxLiftPlans) ? q.maxLiftPlans : fallbackLimit,
    maxCustomCargos: Number.isFinite(q.maxCustomCargos) ? q.maxCustomCargos : fallbackLimit,
    maxEquipmentItems: Number.isFinite(q.maxEquipmentItems) ? q.maxEquipmentItems : fallbackLimit,
    maxSharedLinks: Number.isFinite(q.maxSharedLinks) ? q.maxSharedLinks : 3
  };
}

export function checkWorkspaceFeatureState(entitlements, featureKey, lang = 'vi') {
  const state = entitlements?.features?.[featureKey] || 'active';
  if (state === 'active') return { allowed: true, state, message: '' };
  const vi = lang !== 'en';
  if (state === 'upgrading') {
    return { allowed: false, state, message: vi ? '🛠️ Tính năng này đang được nâng cấp bởi quản trị viên.' : '🛠️ This feature is currently being upgraded by administrators.' };
  }
  return { allowed: false, state, message: vi ? '🔒 Tính năng này không khả dụng ở gói dịch vụ hiện tại của bạn.' : '🔒 This feature is locked on your current subscription tier.' };
}
