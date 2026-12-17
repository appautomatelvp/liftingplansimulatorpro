// @purpose: Bộ dựng HTML báo cáo PDF kỹ thuật song ngữ khổ A4 đa góc nhìn (3D + 3 mặt cắt 2D + bảng chuyên biệt, 0 DOM/Three)
import { buildPdfBrandingChrome, renderRiskAssessmentSectionHTML } from './RiskAssessmentReport.js';
import { renderDisclaimerHtml } from './EngineeringDisclaimer.js';
import { renderSpecializedSchedulesHTML } from './LiftPlanSpecScheduleBuilder.js';

function normalizeViews(screenshotInput) {
  if (!screenshotInput) return { persp3dUrl: null, side2dUrl: null, end2dUrl: null, top2dUrl: null };
  if (typeof screenshotInput === 'string') return { persp3dUrl: screenshotInput, side2dUrl: null, end2dUrl: null, top2dUrl: null };
  return {
    persp3dUrl: screenshotInput.persp3dUrl || null,
    side2dUrl: screenshotInput.side2dUrl || null,
    end2dUrl: screenshotInput.end2dUrl || null,
    top2dUrl: screenshotInput.top2dUrl || null
  };
}

function renderVisualGallery(planModel, views, vi) {
  const cards = [];
  if (views.persp3dUrl) cards.push({ title: vi ? 'Ảnh 3D Phối Cảnh Hiện Trường (Isometric)' : '3D Digital Twin Isometric View', src: views.persp3dUrl, wide: true });
  if (views.side2dUrl) cards.push({ title: vi ? 'Mặt Cắt 2D Bên Dọc (X-Y)' : '2D Side Elevation (X-Y)', src: views.side2dUrl });
  if (views.end2dUrl) cards.push({ title: vi ? 'Mặt Cắt 2D Đứng Ngang (Z-Y)' : '2D End Elevation (Z-Y)', src: views.end2dUrl });
  if (views.top2dUrl) cards.push({ title: vi ? 'Mặt Bằng 2D Từ Trên (X-Z)' : '2D Top Plan View (X-Z)', src: views.top2dUrl });
  if (!cards.length) return '';

  const lead = cards[0];
  const rest = cards.slice(1);
  return `
    <div class="box-card">
      <h3>${vi ? '0. HÌNH CHỤP 3D HIỆN TRƯỜNG & 3 BẢN VẼ MẶT CẮT TRỰC GIAO 2D' : '0. LIVE 3D DIGITAL TWIN & ORTHOGRAPHIC 2D CROSS-SECTIONS'}</h3>
      <div style="margin-bottom:10px;text-align:center;">
        <div style="font-size:10.5px;font-weight:700;color:#94a3b8;text-align:left;margin-bottom:4px;">${lead.title}</div>
        <img src="${lead.src}" alt="${lead.title}" style="width:100%;max-height:360px;object-fit:contain;border-radius:6px;border:1px solid #475569;background:#070b12;" />
      </div>
      ${rest.length ? `<div class="grid-3" style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;">${rest.map((c) => `
        <div style="text-align:center;">
          <div style="font-size:10px;font-weight:700;color:#94a3b8;text-align:left;margin-bottom:4px;">${c.title}</div>
          <img src="${c.src}" alt="${c.title}" style="width:100%;max-height:200px;object-fit:contain;border-radius:6px;border:1px solid #475569;background:#070b12;" />
        </div>`).join('')}</div>` : ''}
    </div>`;
}

export function renderComprehensiveLiftPlanHTML(planModel, screenshotInput = null, options = {}) {
  const inlinePreview = Boolean(options.inlinePreview);
  const lang = options.lang || planModel.lang || 'vi';
  const vi = lang === 'vi';
  const audit = planModel.evaluateCompliance();
  const norm = typeof planModel.getNormalizedData === 'function' ? planModel.getNormalizedData() : null;
  const branding = buildPdfBrandingChrome({ ...options, lang });
  const jsaRiskPageHtml = renderRiskAssessmentSectionHTML(planModel, branding);
  const views = normalizeViews(screenshotInput);
  const overallBadge = audit.isCompliant
    ? '<span style="background:#065f46;color:#34d399;padding:4px 10px;border-radius:6px;font-weight:bold;font-size:12px;border:1px solid #059669;">WITHIN REFERENCE LIMITS</span>'
    : '<span style="background:#881337;color:#f87171;padding:4px 10px;border-radius:6px;font-weight:bold;font-size:12px;border:1px solid #dc2626;">EXCEEDS REFERENCE LIMITS</span>';

  const checkRows = audit.checks.map((c) => {
    const color = c.status === 'PASS' ? '#10b981' : (c.status === 'WARNING' ? '#f59e0b' : '#ef4444');
    const icon = c.status === 'PASS' ? '🟢 PASS' : (c.status === 'WARNING' ? '🟡 WARN' : '🔴 FAIL');
    return `<tr style="border-bottom:1px solid #334155;"><td style="padding:7px 10px;font-weight:600;">${c.name}</td><td style="padding:7px 10px;font-family:'JetBrains Mono','Be Vietnam Pro',monospace;">${c.value}</td><td style="padding:7px 10px;font-family:'JetBrains Mono','Be Vietnam Pro',monospace;">${c.limit}</td><td style="padding:7px 10px;font-weight:bold;color:${color};">${icon}</td><td style="padding:7px 10px;font-size:11px;color:#94a3b8;">${c.standard}</td></tr>`;
  }).join('');

  const risks = norm?.riskAssessment?.length ? norm.riskAssessment : planModel.riskAssessment;
  const riskRows = risks.map((r) => `<tr style="border-bottom:1px solid #334155;"><td style="padding:7px 10px;">${r.hazard}</td><td style="padding:7px 10px;font-weight:bold;color:${r.probability === 'HIGH' ? '#ef4444' : '#f59e0b'}">${r.probability}</td><td style="padding:7px 10px;font-weight:bold;color:${r.severity === 'CRITICAL' ? '#ef4444' : '#f59e0b'}">${r.severity}</td><td style="padding:7px 10px;">${r.mitigation}</td></tr>`).join('');
  const steps = norm?.sequenceSteps?.length ? norm.sequenceSteps : planModel.sequenceSteps;
  const stepRows = steps.map((s) => `<tr style="border-bottom:1px solid #334155;"><td style="padding:7px 10px;font-weight:bold;text-align:center;">${s.stepNumber}</td><td style="padding:7px 10px;font-weight:600;">${s.name}</td><td style="padding:7px 10px;">${s.description}</td></tr>`).join('');

  return `<!DOCTYPE html>
<html lang="${vi ? 'vi' : 'en'}">
<head>
  <meta charset="UTF-8">
  <title>Below-the-Hook Lift Plan Reference Document - ${planModel.metadata.planId}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@400;500;600;700;800&family=JetBrains+Mono:wght@500;700&display=swap" rel="stylesheet">
  <style>
    @page { size: A4; margin: 10mm 12mm; }
    body { font-family: 'Be Vietnam Pro', 'Segoe UI', Roboto, Arial, sans-serif; background: #0f172a; color: #f8fafc; margin: 0; padding: 20px; font-size: 11px; line-height: 1.45; }
    @media print {
      body { background: #fff !important; color: #0f172a !important; padding: 0 !important; font-size: 10px !important; }
      .no-print { display: none !important; }
      .box-card { border: 1px solid #cbd5e1 !important; background: #fff !important; color: #0f172a !important; page-break-inside: avoid !important; }
      table, th, td { color: #0f172a !important; }
      th { background: #f1f5f9 !important; border-bottom: 2px solid #94a3b8 !important; }
      td { border-bottom: 1px solid #e2e8f0 !important; }
      svg, img { max-width: 100% !important; page-break-inside: avoid !important; }
    }
    .box-card { background: #1e293b; border: 1px solid #334155; border-radius: 8px; padding: 14px; margin-bottom: 14px; }
    h1, h2, h3 { margin: 0 0 8px; color: #f8fafc; font-family: 'Be Vietnam Pro', sans-serif; }
    @media print { h1, h2, h3 { color: #0f172a !important; } }
    table { width: 100%; border-collapse: collapse; text-align: left; }
    th { background: #090d16; padding: 7px 10px; font-size: 10px; text-transform: uppercase; color: #94a3b8; }
    .grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
    .grid-3 { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; }
    .grid-4 { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; }
    .data-label { font-size: 9.5px; text-transform: uppercase; color: #94a3b8; font-weight: 700; margin-bottom: 2px; }
    .data-val { font-size: 12.5px; font-weight: 700; color: #38bdf8; font-family: 'JetBrains Mono', 'Be Vietnam Pro', monospace; }
    .print-btn { background: #0284c7; color: #fff; border: 0; padding: 8px 16px; border-radius: 6px; font-weight: 700; cursor: pointer; font-size: 12px; }
    ${branding.css}
  </style>
</head>
<body>
  ${inlinePreview ? '' : branding.watermarkHtml}
  ${branding.headerStripHtml}
  ${inlinePreview ? '' : `<div class="no-print" style="margin-bottom:16px;display:flex;justify-content:space-between;align-items:center;">
    <span style="font-size:13px;font-weight:800;color:#38bdf8;">SafeLift3D ${planModel.appVersion || 'V9.9'} · ${vi ? 'Báo Cáo Kỹ Thuật Đa Góc Nhìn' : 'Multi-View Engineering Export'}</span>
    <div style="display:flex;gap:8px;">
      <button class="print-btn" onclick="window.print()">🖨️ ${vi ? 'In Báo Cáo / Lưu PDF' : 'Print / Save PDF'}</button>
      <button class="print-btn" style="background:#334155;" onclick="window.close()">${vi ? 'Đóng Cửa Sổ' : 'Close'}</button>
    </div>
  </div>`}
  <div class="box-card" style="display:flex;justify-content:space-between;align-items:flex-start;border-left:6px solid #f59e0b;">
    <div>
      <h1 style="font-size:17px;font-weight:900;">BELOW-THE-HOOK LIFT PLAN &amp; ${vi ? 'PHƯƠNG ÁN NÂNG HẠ KỸ THUẬT' : 'ENGINEERING METHOD STATEMENT'}</h1>
      <div style="font-size:11px;color:#94a3b8;">SafeLift3D ${planModel.appVersion || 'V9.9'} · Engineering Mechanics Reference Calculation</div>
      <div style="margin-top:8px;font-size:11.5px;">
        <div>${vi ? 'Dự án' : 'Project'}: <b>${planModel.metadata.projectName}</b></div>
        <div>${vi ? 'Hiện trường' : 'Location'}: <b>${planModel.metadata.location}</b></div>
      </div>
    </div>
    <div style="text-align:right;">
      <div style="margin-bottom:6px;">${overallBadge}</div>
      <div style="font-family:'JetBrains Mono',monospace;font-size:11.5px;">Plan ID: <b>${planModel.metadata.planId}</b></div>
      <div style="font-size:10.5px;color:#94a3b8;">Rev: <b>${planModel.metadata.revision}</b> | ${planModel.metadata.datePrepared}</div>
    </div>
  </div>
  ${renderVisualGallery(planModel, views, vi)}
  <div class="box-card">
    <h3>1. ${vi ? 'BẢN VẼ MẶT CẮT KỸ THUẬT 2D VECTOR & MẶT BẰNG TAI CẨU' : '2D VECTOR CAD CROSS-SECTIONS & PAD-EYE PLAN'}</h3>
    <div style="margin-bottom:10px;">${planModel.generateSideElevationSVG()}</div>
    <div class="grid-2"><div>${planModel.generateEndElevationSVG()}</div><div>${planModel.generateTopPlanSVG()}</div></div>
  </div>
  <div class="grid-2">
    <div class="box-card">
      <h3>2. ${vi ? 'THIẾT BỊ CẨU & GIỚI HẠN MÓC' : 'CRANE & HOOK ENVELOPE'}</h3>
      <div class="grid-2" style="margin-top:8px;">
        <div><div class="data-label">${vi ? 'Mô hình / Ngưỡng móc' : 'Crane / Envelope'}</div><div style="font-weight:700;">${planModel.crane.model}</div></div>
        <div><div class="data-label">${vi ? 'Cấu hình' : 'Type'}</div><div style="font-weight:700;">${planModel.crane.type}</div></div>
        <div><div class="data-label">${vi ? 'Bán kính / Cần' : 'Radius / Boom'}</div><div class="data-val">${(norm?.workingRadiusM ?? planModel.crane.workingRadiusM).toFixed(1)} m / ${planModel.crane.boomLengthM.toFixed(1)} m</div></div>
        <div><div class="data-label">${vi ? 'Sức nâng / Móc' : 'Rated Cap / Hook'}</div><div class="data-val">${planModel.crane.maxRatedCapacityT.toFixed(1)} T / ${(planModel.crane.hookBlockMassKg / 1000).toFixed(2)} T</div></div>
      </div>
    </div>
    <div class="box-card">
      <h3>3. ${vi ? 'THÔNG SỐ KIỆN HÀNG (VGM)' : 'CARGO VGM SPECIFICATIONS'}</h3>
      <div class="grid-2" style="margin-top:8px;">
        <div><div class="data-label">${vi ? 'Tên kiện hàng' : 'Cargo Description'}</div><div style="font-weight:700;">${planModel.cargo.description}</div></div>
        <div><div class="data-label">${vi ? 'Kích thước L×W×H' : 'Dimensions L×W×H'}</div><div class="data-val">${planModel.cargo.dimensionsM.length} × ${planModel.cargo.dimensionsM.width} × ${planModel.cargo.dimensionsM.height} m</div></div>
        <div><div class="data-label">${vi ? 'Tổng trọng lượng' : 'Gross Mass'}</div><div class="data-val">${(planModel.cargo.grossWeightKg / 1000).toFixed(2)} T</div></div>
        <div><div class="data-label">${vi ? 'Lệch tâm CoG (X,Y,Z)' : 'CoG Offset (X,Y,Z)'}</div><div class="data-val">[${planModel.cargo.cogOffsetM.x}, ${planModel.cargo.cogOffsetM.y}, ${planModel.cargo.cogOffsetM.z}] m</div></div>
      </div>
    </div>
  </div>
  ${renderSpecializedSchedulesHTML(planModel, lang)}
  <div class="box-card"><h3>4. ${vi ? 'PHÂN TÍCH TỪNG NHÁNH CÁP & HỆ SỐ LAF' : 'PER-CABLE TENSION & LAF ANALYSIS'}</h3>${planModel.generatePerCableAnalysisTableHTML()}</div>
  <div class="box-card"><h3>5. ${vi ? 'BẢNG THIẾT BỊ RÁP BỘ (RIGGING BOM)' : 'RIGGING HARDWARE BILL OF MATERIALS (BOM)'}</h3>${planModel.generateRiggingBOMTableHTML()}</div>
  <div class="box-card"><h3>6. ${vi ? 'SO SÁNH PHƯƠNG ÁN AN TOÀN' : 'SAFETY PRESETS COMPARISON'}</h3>${planModel.generateSafetyComparisonTableHTML()}</div>
  <div class="box-card"><h3>7. ${vi ? 'KIỂM ĐỊNH THAM CHIẾU TỔNG THỂ' : 'OVERALL REFERENCE AUDIT MATRIX'}</h3><table><thead><tr><th>${vi ? 'Hạng mục' : 'Criterion'}</th><th>${vi ? 'Giá trị' : 'Value'}</th><th>${vi ? 'Ngưỡng' : 'Limit'}</th><th>${vi ? 'Trạng thái' : 'Status'}</th><th>${vi ? 'Tham chiếu' : 'Basis'}</th></tr></thead><tbody>${checkRows}</tbody></table></div>
  <div class="box-card"><h3>8. ${vi ? 'MA TRẬN ĐÁNH GIÁ RỦI RO' : 'RISK ASSESSMENT MATRIX'}</h3><table><thead><tr><th>${vi ? 'Mối nguy' : 'Hazard'}</th><th>P</th><th>S</th><th>${vi ? 'Biện pháp kiểm soát' : 'Mitigation'}</th></tr></thead><tbody>${riskRows}</tbody></table></div>
  <div class="box-card"><h3>9. ${vi ? 'TRÌNH TỰ THAO TÁC NÂNG HẠ' : 'STEP-BY-STEP OPERATION SEQUENCE'}</h3><table><thead><tr><th style="width:44px;text-align:center;">#</th><th style="width:200px;">${vi ? 'Giai đoạn' : 'Phase'}</th><th>${vi ? 'Chi tiết thao tác' : 'Execution Details'}</th></tr></thead><tbody>${stepRows}</tbody></table></div>
  <div class="box-card"><h3>10. ${vi ? 'PHÊ DUYỆT & CHỮ KÝ KỸ THUẬT' : 'AUTHORIZATION & SIGN-OFF BLOCKS'}</h3>${planModel.generateSignOffBoxHTML()}</div>
  ${jsaRiskPageHtml}
  ${renderDisclaimerHtml(lang)}
  ${branding.footerHtml}
</body>
</html>`;
}
