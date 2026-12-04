// @purpose: Giao diện xuất Báo cáo Kế hoạch Kiểm định Kho Dụng cụ B2B (PDF A4 & CSV/Excel) và tóm tắt tỷ lệ tuân thủ thiết bị trong Workspace
import {
  analyzeGearFleetInspection,
  generateInspectionPlanCsv,
  generateInspectionPlanReportHtml
} from '../core/EnterpriseInspectionPlanner.js';

export function buildEquipmentFleetBannerHtml(items = [], lang = 'vi') {
  const isEn = lang === 'en';
  const report = analyzeGearFleetInspection(items);
  if (!report.totalCount) return '';
  const expiredBadge = report.expiredCount > 0
    ? `<span style="color:#f87171;font-weight:700;">⛔ ${report.expiredCount} ${isEn ? 'Expired (Locked)' : 'Quá hạn (Khóa)'}</span>`
    : `<span style="color:#34d399;font-weight:700;">✅ 0 ${isEn ? 'Expired' : 'Quá hạn'}</span>`;
  return `<div class="saas-fleet-summary" style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;padding:8px 12px;margin-bottom:10px;border-radius:8px;background:rgba(15,23,42,0.85);border:1px solid rgba(56,189,248,0.3);font-size:12px;">
    <span>🛡️ <b>${isEn ? 'Fleet Compliance' : 'Tình trạng Kiểm định Kho'}:</b> ${report.validCount}/${report.totalCount} (${report.compliancePct}%) · ⚠️ ${report.dueSoonCount} ${isEn ? 'Due ≤30d' : 'Sắp hạn'} · ${expiredBadge}</span>
  </div>`;
}

export function exportEquipmentInspectionCsv(items = [], { lang = 'vi', doc = typeof document !== 'undefined' ? document : null } = {}) {
  if (!doc) return false;
  const report = analyzeGearFleetInspection(items);
  const csv = generateInspectionPlanCsv(report, lang);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = doc.createElement('a');
  a.href = url;
  a.download = `safelift3d-inspection-plan-${new Date().toISOString().slice(0, 10)}.csv`;
  doc.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return true;
}

export function openEquipmentInspectionPdfWindow(items = [], {
  companyName = 'SafeLift3D Enterprise Fleet',
  preparedBy = 'Appointed Person',
  lang = 'vi',
  win = typeof window !== 'undefined' ? window : null
} = {}) {
  if (!win) return false;
  const report = analyzeGearFleetInspection(items);
  const html = generateInspectionPlanReportHtml(report, { companyName, preparedBy, lang });
  const popup = win.open('', '_blank');
  if (!popup) return false;
  popup.document.open();
  popup.document.write(html);
  popup.document.close();
  return true;
}

export function handleEquipmentInspectionAction(actionName, { items, profile, lang }) {
  if (actionName === 'export-inspection-pdf') {
    openEquipmentInspectionPdfWindow(items, { companyName: profile?.displayName || profile?.email || 'SafeLift3D Enterprise', lang });
    return true;
  }
  if (actionName === 'export-inspection-csv') {
    exportEquipmentInspectionCsv(items, { lang });
    return true;
  }
  return false;
}
