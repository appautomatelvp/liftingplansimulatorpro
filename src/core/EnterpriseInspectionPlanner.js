// @purpose: Lõi quản trị Kho Dụng cụ Doanh nghiệp B2B (đánh giá hạn kiểm định, tự khóa thiết bị quá hạn, xuất Báo cáo Kế hoạch Kiểm định PDF/CSV & Header Method Statement)
import { renderDisclaimerHtml } from './EngineeringDisclaimer.js';

const DAY_MS = 24 * 60 * 60 * 1000;

function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Analyzes an enterprise rigging gear inventory for inspection compliance & lockout status.
 */
export function analyzeGearFleetInspection(items = [], { nowMs = Date.now(), warnWindowDays = 30 } = {}) {
  const list = Array.isArray(items) ? items : [];
  const rows = list.map((item, idx) => {
    const expiryRaw = String(item?.inspectionExpiry || '').trim();
    const ts = expiryRaw ? Date.parse(expiryRaw) : NaN;
    const daysLeft = Number.isFinite(ts) ? Math.ceil((ts - nowMs) / DAY_MS) : null;

    let status = 'UNSCHEDULED';
    let isLockedOut = false;
    let actionVi = 'Cập nhật ngày hết hạn kiểm định';
    let actionEn = 'Set inspection expiry date';

    if (daysLeft !== null) {
      if (daysLeft < 0) {
        status = 'EXPIRED';
        isLockedOut = true;
        actionVi = `KHÓA SỬ DỤNG NGAY — Quá hạn ${Math.abs(daysLeft)} ngày, cần kiểm định lại`;
        actionEn = `LOCK OUT IMMEDIATELY — Overdue by ${Math.abs(daysLeft)}d, re-certify`;
      } else if (daysLeft <= warnWindowDays) {
        status = 'DUE_SOON';
        actionVi = `Lập lịch kiểm định trong ${daysLeft} ngày tới`;
        actionEn = `Schedule re-inspection within ${daysLeft}d`;
      } else {
        status = 'VALID';
        actionVi = `Đạt chuẩn sử dụng (còn ${daysLeft} ngày)`;
        actionEn = `Cleared for service (${daysLeft}d remaining)`;
      }
    }

    return {
      index: idx + 1,
      id: item?.id || `gear-${idx + 1}`,
      serialNo: item?.serialNo || item?.model || `SN-${String(idx + 1).padStart(3, '0')}`,
      certNo: item?.certNo || '—',
      name: item?.name || 'Unnamed Gear',
      category: item?.category || 'sling',
      wllT: Number(item?.wllT) || 0,
      inspectionExpiry: expiryRaw || '—',
      daysLeft,
      status,
      isLockedOut,
      actionVi,
      actionEn
    };
  });

  const expiredCount = rows.filter((r) => r.status === 'EXPIRED').length;
  const dueSoonCount = rows.filter((r) => r.status === 'DUE_SOON').length;
  const validCount = rows.filter((r) => r.status === 'VALID').length;
  const unscheduledCount = rows.filter((r) => r.status === 'UNSCHEDULED').length;
  const compliancePct = rows.length ? Math.round((validCount / rows.length) * 1000) / 10 : 100;

  return {
    generatedAtIso: new Date(nowMs).toISOString(),
    totalCount: rows.length,
    validCount,
    dueSoonCount,
    expiredCount,
    unscheduledCount,
    compliancePct,
    rows
  };
}

/**
 * Exports a UTF-8 CSV Inspection Schedule suitable for Excel / HSE audits.
 */
export function generateInspectionPlanCsv(report, lang = 'vi') {
  const isEn = lang === 'en';
  const headers = isEn
    ? ['No', 'Serial No', 'Equipment Name', 'Category', 'WLL (t)', 'Certificate No', 'Expiry Date', 'Days Left', 'Status', 'Required Action']
    : ['STT', 'Mã Serial', 'Tên Dụng Cụ', 'Phân Loại', 'WLL (T)', 'Số Chứng Chỉ', 'Hạn Kiểm Định', 'Còn Lại (Ngày)', 'Trạng Thái', 'Hành Động Yêu Cầu'];

  const csvCell = (v) => `"${String(v ?? '—').replace(/"/g, '""')}"`;
  const lines = [headers.map(csvCell).join(',')];
  for (const r of (report?.rows || [])) {
    lines.push([
      r.index,
      r.serialNo,
      r.name,
      r.category,
      r.wllT > 0 ? r.wllT.toFixed(1) : '—',
      r.certNo,
      r.inspectionExpiry,
      r.daysLeft !== null ? r.daysLeft : '—',
      r.status,
      isEn ? r.actionEn : r.actionVi
    ].map(csvCell).join(','));
  }
  return `\uFEFF${lines.join('\r\n')}`;
}

/**
 * Generates a print-ready A4 Enterprise Equipment Inspection Schedule Report HTML (PDF).
 */
export function generateInspectionPlanReportHtml(report, {
  companyName = 'SafeLift3D Enterprise Fleet',
  projectCode = 'INSP-PLAN',
  preparedBy = 'Appointed Person / HSE Lead',
  lang = 'vi'
} = {}) {
  const isEn = lang === 'en';
  const rowsHtml = (report?.rows || []).map((r) => {
    const color = r.status === 'EXPIRED' ? '#dc2626' : (r.status === 'DUE_SOON' ? '#d97706' : (r.status === 'VALID' ? '#059669' : '#64748b'));
    return `<tr>
      <td style="text-align:center;">${r.index}</td>
      <td style="font-family:monospace;font-weight:700;">${esc(r.serialNo)}</td>
      <td>${esc(r.name)}</td>
      <td>${esc(r.category)}</td>
      <td style="font-family:monospace;text-align:right;">${r.wllT > 0 ? r.wllT.toFixed(1) + ' T' : '—'}</td>
      <td style="font-family:monospace;">${esc(r.certNo)}</td>
      <td style="font-family:monospace;">${esc(r.inspectionExpiry)}</td>
      <td style="font-weight:800;color:${color};">${esc(r.status)}</td>
      <td>${esc(isEn ? r.actionEn : r.actionVi)}</td>
    </tr>`;
  }).join('');

  return `<!DOCTYPE html>
<html lang="${isEn ? 'en' : 'vi'}">
<head>
  <meta charset="UTF-8">
  <title>${isEn ? 'Equipment Inspection Schedule Report' : 'Báo Cáo Kế Hoạch Kiểm Định Dụng Cụ Nâng Hạ'} — ${esc(companyName)}</title>
  <style>
    @page { size: A4 landscape; margin: 12mm; }
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif; color: #0f172a; margin: 0; padding: 20px; font-size: 11px; }
    .hdr { display:flex; justify-content:space-between; align-items:flex-start; border-bottom:3px solid #f59e0b; padding-bottom:10px; margin-bottom:14px; }
    .kpis { display:grid; grid-template-columns:repeat(4,1fr); gap:10px; margin-bottom:14px; }
    .kpi { border:1px solid #cbd5e1; border-radius:6px; padding:8px 10px; background:#f8fafc; }
    .kpi b { display:block; font-size:16px; }
    table { width:100%; border-collapse:collapse; }
    th, td { border:1px solid #cbd5e1; padding:6px 8px; text-align:left; }
    th { background:#f1f5f9; font-size:10px; text-transform:uppercase; }
    @media print { .no-print { display:none !important; } body { padding:0; } }
  </style>
</head>
<body>
  <div class="no-print" style="margin-bottom:12px;text-align:right;">
    <button onclick="window.print()" style="padding:8px 14px;background:#0284c7;color:#fff;border:none;border-radius:6px;font-weight:700;cursor:pointer;">🖨️ ${isEn ? 'Print / Save PDF' : 'In Báo Cáo / Lưu PDF'}</button>
  </div>
  <div class="hdr">
    <div>
      <h1 style="margin:0;font-size:17px;">${isEn ? 'RIGGING EQUIPMENT INSPECTION SCHEDULE REPORT' : 'BÁO CÁO KẾ HOẠCH KIỂM ĐỊNH DỤNG CỤ NÂNG HẠ'}</h1>
      <div style="color:#475569;margin-top:3px;">${esc(companyName)} · ${esc(projectCode)} · ${isEn ? 'Prepared by' : 'Người lập'}: ${esc(preparedBy)}</div>
    </div>
    <div style="text-align:right;font-family:monospace;">${esc(report?.generatedAtIso?.slice(0, 10) || '')}</div>
  </div>
  <div class="kpis">
    <div class="kpi"><span>${isEn ? 'Total Assets' : 'Tổng Dụng Cụ'}</span><b>${report?.totalCount || 0}</b></div>
    <div class="kpi"><span>${isEn ? 'Valid & Cleared' : 'Còn Hạn Hợp Lệ'}</span><b style="color:#059669;">${report?.validCount || 0} (${report?.compliancePct || 0}%)</b></div>
    <div class="kpi"><span>${isEn ? 'Due Within 30 Days' : 'Sắp Hết Hạn (≤30 ngày)'}</span><b style="color:#d97706;">${report?.dueSoonCount || 0}</b></div>
    <div class="kpi"><span>${isEn ? 'Expired (Locked Out)' : 'Quá Hạn (Cấm Dùng)'}</span><b style="color:#dc2626;">${report?.expiredCount || 0}</b></div>
  </div>
  <table>
    <thead>
      <tr>
        <th>#</th><th>Serial</th><th>${isEn ? 'Equipment' : 'Tên Dụng Cụ'}</th><th>${isEn ? 'Type' : 'Loại'}</th>
        <th>WLL</th><th>${isEn ? 'Cert No.' : 'Chứng Chỉ'}</th><th>${isEn ? 'Expiry' : 'Hạn KĐ'}</th>
        <th>${isEn ? 'Status' : 'Trạng Thái'}</th><th>${isEn ? 'Action' : 'Hành Động'}</th>
      </tr>
    </thead>
    <tbody>${rowsHtml || `<tr><td colspan="9" style="text-align:center;color:#64748b;">${isEn ? 'No equipment records yet.' : 'Chưa có thiết bị nào trong kho.'}</td></tr>`}</tbody>
  </table>
  ${renderDisclaimerHtml(lang, { compact: true })}
</body>
</html>`;
}
