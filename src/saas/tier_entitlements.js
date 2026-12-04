// @purpose: Nguồn chân lý duy nhất định nghĩa, chuẩn hóa, đồng bộ realtime (system_config/tier_entitlements) và đánh giá chi tiết hạn mức + quyền tính năng cho 4 gói (Free / Trial 24h / Pro / Enterprise) kèm ngoại lệ riêng từng user
import { addDoc, collection, doc, getDoc, onSnapshot, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { prepareFirestorePayload } from '../utils/firestoreSanitize.js';
import { getTrialState } from './trial_access.js';
import { normalizeTier } from './access.js';

export const ENTITLEMENT_TIERS = Object.freeze(['free', 'trial', 'pro', 'enterprise']);
export const VALID_FEATURE_STATES = new Set(['active', 'tier_locked', 'upgrading']);

export const ENTITLEMENT_QUOTA_META = Object.freeze([
  { key: 'maxLiftPlans', labelVi: 'Số phương án nâng hạ tối đa', labelEn: 'Max Lift Plans', min: 0, max: 500 },
  { key: 'maxCustomCargos', labelVi: 'Số kiện hàng 3D tự lắp ghép', labelEn: 'Max Custom 3D Cargos', min: 0, max: 500 },
  { key: 'maxEquipmentItems', labelVi: 'Số dụng cụ trong Kho riêng', labelEn: 'Max Rigging Warehouse Items', min: 0, max: 500 },
  { key: 'maxSharedLinks', labelVi: 'Số link chia sẻ 3D công khai', labelEn: 'Max 3D Share Links', min: 0, max: 200 },
  { key: 'maxLocalCadFiles', labelVi: 'Số file CAD nội bộ (IndexedDB)', labelEn: 'Max Local CAD Files', min: 0, max: 100 },
  { key: 'maxPdfExportsPerDay', labelVi: 'Lượt xuất báo cáo PDF / ngày', labelEn: 'PDF Exports / Day', min: 0, max: 200 }
]);

export const ENTITLEMENT_FEATURE_META = Object.freeze([
  { key: 'customCargoComposer', labelVi: 'Trình lắp ghép Kiện hàng 3D', labelEn: '3D Cargo Composer' },
  { key: 'oneClickRiggingWarehouse', labelVi: 'Lắp dụng cụ kho riêng vào 3D (1 chạm)', labelEn: '1-Click Rigging Warehouse' },
  { key: 'readOnlyShareLink', labelVi: 'Tạo link chia sẻ xem trước 3D', labelEn: '3D Read-Only Share Links' },
  { key: 'cadUploadVault', labelVi: 'Upload & lưu file CAD (.GLB/.OBJ/.STL)', labelEn: 'Local CAD Upload Vault' },
  { key: 'darkStudioAnd2dOrtho', labelVi: 'Chế độ Dark Studio & Bản vẽ 2D', labelEn: 'Dark Studio & 2D Ortho Mode' },
  { key: 'windSimulation', labelVi: 'Mô phỏng gió & dao động động lực', labelEn: '3D Wind Aerodynamics' },
  { key: 'riskAssessmentPdf', labelVi: 'Báo cáo đánh giá rủi ro JSA / HSE PDF', labelEn: 'JSA / HSE Risk Assessment PDF' },
  { key: 'replay60s', labelVi: 'Ghi & xem lại mô phỏng 60 giây', labelEn: '60s Simulation Replay' },
  { key: 'cadBooleanPro', labelVi: 'Đục lỗ / Cắt khối 3D Boolean CSG (Enterprise)', labelEn: '3D CAD Boolean Cut / Hollow (Enterprise)' },
  { key: 'hideWatermark', labelVi: 'Màn hình 3D trong sạch (Không Watermark)', labelEn: 'Clean 3D Viewport (No Watermark)' },
  { key: 'b2bWarehouseInspection', labelVi: 'Kho Dụng cụ Doanh nghiệp & Kế hoạch Kiểm định (B2B)', labelEn: 'B2B Gear Registry & Inspection Schedule' },
  { key: 'b2bCustom3dAssets', labelVi: 'Tài sản 3D Custom cho Dự án Doanh nghiệp (B2B)', labelEn: 'B2B Custom 3D Project Assets' },
  { key: 'b2bBrandedMethodStatementPdf', labelVi: 'Hồ sơ Biện pháp Thi công PDF Thương hiệu Doanh nghiệp (B2B)', labelEn: 'B2B Branded Method Statement PDF' }
]);

export function createDefaultTierMatrix() {
  return {
    free: {
      quotas: { maxLiftPlans: 30, maxCustomCargos: 15, maxEquipmentItems: 30, maxSharedLinks: 10, maxLocalCadFiles: 15, maxPdfExportsPerDay: 20 },
      features: {
        customCargoComposer: 'active', oneClickRiggingWarehouse: 'active', readOnlyShareLink: 'active',
        cadUploadVault: 'active', darkStudioAnd2dOrtho: 'active', windSimulation: 'active',
        riskAssessmentPdf: 'active', replay60s: 'active', cadBooleanPro: 'tier_locked', hideWatermark: 'active',
        b2bWarehouseInspection: 'tier_locked', b2bCustom3dAssets: 'tier_locked', b2bBrandedMethodStatementPdf: 'tier_locked'
      }
    },
    trial: {
      quotas: { maxLiftPlans: 30, maxCustomCargos: 15, maxEquipmentItems: 50, maxSharedLinks: 10, maxLocalCadFiles: 15, maxPdfExportsPerDay: 20 },
      features: {
        customCargoComposer: 'active', oneClickRiggingWarehouse: 'active', readOnlyShareLink: 'active',
        cadUploadVault: 'active', darkStudioAnd2dOrtho: 'active', windSimulation: 'active',
        riskAssessmentPdf: 'active', replay60s: 'active', cadBooleanPro: 'tier_locked', hideWatermark: 'active',
        b2bWarehouseInspection: 'tier_locked', b2bCustom3dAssets: 'tier_locked', b2bBrandedMethodStatementPdf: 'tier_locked'
      }
    },
    pro: {
      quotas: { maxLiftPlans: 200, maxCustomCargos: 100, maxEquipmentItems: 200, maxSharedLinks: 50, maxLocalCadFiles: 40, maxPdfExportsPerDay: 100 },
      features: {
        customCargoComposer: 'active', oneClickRiggingWarehouse: 'active', readOnlyShareLink: 'active',
        cadUploadVault: 'active', darkStudioAnd2dOrtho: 'active', windSimulation: 'active',
        riskAssessmentPdf: 'active', replay60s: 'active', cadBooleanPro: 'active', hideWatermark: 'active',
        b2bWarehouseInspection: 'active', b2bCustom3dAssets: 'tier_locked', b2bBrandedMethodStatementPdf: 'active'
      }
    },
    enterprise: {
      quotas: { maxLiftPlans: 500, maxCustomCargos: 300, maxEquipmentItems: 500, maxSharedLinks: 200, maxLocalCadFiles: 100, maxPdfExportsPerDay: 200 },
      features: {
        customCargoComposer: 'active', oneClickRiggingWarehouse: 'active', readOnlyShareLink: 'active',
        cadUploadVault: 'active', darkStudioAnd2dOrtho: 'active', windSimulation: 'active',
        riskAssessmentPdf: 'active', replay60s: 'active', cadBooleanPro: 'active', hideWatermark: 'active',
        b2bWarehouseInspection: 'active', b2bCustom3dAssets: 'active', b2bBrandedMethodStatementPdf: 'active'
      }
    }
  };
}

export function normalizeTierEntitlementsDoc(raw) {
  const defaults = createDefaultTierMatrix();
  const srcTiers = raw && typeof raw === 'object' && raw.tiers && typeof raw.tiers === 'object' ? raw.tiers : {};
  const tiers = {};
  for (const t of ENTITLEMENT_TIERS) {
    const srcT = srcTiers[t] && typeof srcTiers[t] === 'object' ? srcTiers[t] : {};
    const quotas = {};
    for (const qm of ENTITLEMENT_QUOTA_META) {
      const n = Number(srcT.quotas?.[qm.key]);
      quotas[qm.key] = Number.isFinite(n) ? Math.max(qm.min, Math.min(qm.max, Math.round(n))) : defaults[t].quotas[qm.key];
    }
    const features = {};
    for (const fm of ENTITLEMENT_FEATURE_META) {
      const val = String(srcT.features?.[fm.key] || '').trim().toLowerCase();
      features[fm.key] = VALID_FEATURE_STATES.has(val) ? val : defaults[t].features[fm.key];
    }
    tiers[t] = { quotas, features };
  }
  return {
    schemaVersion: 1,
    tiers,
    updatedBy: String(raw?.updatedBy || ''),
    updatedAt: raw?.updatedAt || null
  };
}

/**
 * Single source of truth resolving effective quotas & feature states for any user.
 */
export function evaluateUserEntitlements({ profile = null, tierMatrix = null, nowMs = Date.now() } = {}) {
  const normalizedDoc = normalizeTierEntitlementsDoc(tierMatrix);
  const rawTier = normalizeTier(profile);

  if (rawTier === 'admin') {
    const quotas = {};
    for (const qm of ENTITLEMENT_QUOTA_META) quotas[qm.key] = qm.max;
    const features = {};
    for (const fm of ENTITLEMENT_FEATURE_META) features[fm.key] = 'active';
    return { effectiveTier: 'admin', quotas, features, hasOverride: false };
  }

  let effectiveTier = 'free';
  if (rawTier === 'enterprise') effectiveTier = 'enterprise';
  else if (rawTier === 'pro' || rawTier === 'premium') effectiveTier = 'pro';
  else if (getTrialState(profile, nowMs).inTrial) effectiveTier = 'trial';

  const base = normalizedDoc.tiers[effectiveTier] || normalizedDoc.tiers.free;
  const quotas = { ...base.quotas };
  const features = { ...base.features };

  const ov = profile?.entitlementOverrides && typeof profile.entitlementOverrides === 'object' ? profile.entitlementOverrides : null;
  let hasOverride = false;
  if (ov) {
    if (ov.quotas && typeof ov.quotas === 'object') {
      for (const qm of ENTITLEMENT_QUOTA_META) {
        const n = Number(ov.quotas[qm.key]);
        if (Number.isFinite(n)) {
          quotas[qm.key] = Math.max(qm.min, Math.min(qm.max, Math.round(n)));
          hasOverride = true;
        }
      }
    }
    if (ov.features && typeof ov.features === 'object') {
      for (const fm of ENTITLEMENT_FEATURE_META) {
        const st = String(ov.features[fm.key] || '').trim().toLowerCase();
        if (VALID_FEATURE_STATES.has(st)) {
          features[fm.key] = st;
          hasOverride = true;
        }
      }
    }
  }

  return { effectiveTier, quotas, features, hasOverride };
}

export function subscribeTierEntitlements(db, onChange, onError) {
  if (!db) {
    onChange?.(normalizeTierEntitlementsDoc({}));
    return () => {};
  }
  return onSnapshot(
    doc(db, 'system_config', 'tier_entitlements'),
    (snap) => onChange?.(normalizeTierEntitlementsDoc(snap.exists() ? snap.data() : {})),
    (err) => {
      if (err?.code === 'permission-denied') {
        onChange?.(normalizeTierEntitlementsDoc({}));
      } else {
        console.error('❌ [CMS - subscribeTierEntitlements]: Lỗi đồng bộ ma trận gói', err);
      }
      onError?.(err);
    }
  );
}

export async function readTierEntitlements(db) {
  if (!db) return normalizeTierEntitlementsDoc({});
  try {
    const snap = await getDoc(doc(db, 'system_config', 'tier_entitlements'));
    return normalizeTierEntitlementsDoc(snap.exists() ? snap.data() : {});
  } catch (err) {
    console.error('❌ [CMS - readTierEntitlements]: Không đọc được ma trận gói', err);
    return normalizeTierEntitlementsDoc({});
  }
}

export async function saveTierEntitlements(db, adminUid, nextDoc, { reason = 'Admin tier matrix update' } = {}) {
  const normalized = normalizeTierEntitlementsDoc(nextDoc);
  const payload = prepareFirestorePayload({
    schemaVersion: 1,
    tiers: normalized.tiers,
    updatedBy: String(adminUid || 'admin'),
    updatedAt: serverTimestamp()
  });
  await setDoc(doc(db, 'system_config', 'tier_entitlements'), payload);
  await addDoc(collection(db, 'adminAuditLogs'), prepareFirestorePayload({
    actorUid: String(adminUid || 'admin'),
    action: 'FLAGS_UPDATE',
    targetPath: 'system_config/tier_entitlements',
    reason: String(reason || 'Tier entitlement matrix update').slice(0, 200),
    createdAt: serverTimestamp()
  })).catch(() => {});
  return { ...normalized, updatedBy: payload.updatedBy };
}

export async function saveUserEntitlementOverrides(db, adminUid, targetUid, overrides, reason = 'Per-user quota override') {
  if (!db || !targetUid) throw new Error('Target user is required.');
  const clean = overrides ? prepareFirestorePayload(overrides) : null;
  await updateDoc(doc(db, 'users', String(targetUid)), { entitlementOverrides: clean });
  await addDoc(collection(db, 'adminAuditLogs'), prepareFirestorePayload({
    actorUid: String(adminUid || 'admin'),
    action: 'USER_ACCESS_UPDATE',
    targetPath: `users/${targetUid}`,
    reason: String(reason || 'Per-user override').slice(0, 200),
    createdAt: serverTimestamp()
  })).catch(() => {});
}
