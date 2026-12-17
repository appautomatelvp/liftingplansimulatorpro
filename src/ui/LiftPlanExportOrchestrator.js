// @purpose: Điều phối xuất PDF đa góc nhìn (3D + 3x 2D), đồng bộ modal Lift Plan và render HUD Kiểm Tra An Toàn song ngữ EN/VI
import { captureLiftPlanMultiViews } from '../graphics/LiftPlanMultiViewCapture.js';
import { evaluatePdfExportPolicy } from '../core/RiskAssessmentReport.js';

let latestViews = null;

function esc(val) {
  return String(val ?? '').replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
}

export function getLatestCapturedViews() {
  return latestViews;
}

export function captureLiveLiftPlanViews({ sceneRenderer, runtime, THREE } = {}) {
  const sr = sceneRenderer || (typeof window !== 'undefined' ? window.sceneRenderer : null);
  const rt = runtime || (typeof window !== 'undefined' ? window.__LIFTING_RUNTIME__ : null);
  const threeNs = THREE || (typeof window !== 'undefined' ? window.THREE : null);
  latestViews = captureLiftPlanMultiViews({ sceneRenderer: sr, runtime: rt, THREE: threeNs });
  return latestViews;
}

export function resolveEffectivePdfLicenseOptions(lang = 'vi') {
  const saas = typeof window !== 'undefined' ? window.SafeLift?.saas : null;
  if (saas && typeof saas.getPdfLicenseOptions === 'function') {
    const opts = saas.getPdfLicenseOptions() || {};
    return {
      isTrialActive: Boolean(opts.isTrialActive ?? !opts.isProUser),
      isProUser: Boolean(opts.isProUser),
      lang
    };
  }
  const tier = saas?.profile?.tier || 'free';
  const policy = evaluatePdfExportPolicy({ tier });
  return {
    isTrialActive: policy.showCommunityWatermark,
    isProUser: !policy.showCommunityWatermark,
    lang
  };
}

export function openMultiViewLiftPlanPdf({ model, sceneRenderer, runtime, THREE, lang = 'vi' } = {}) {
  if (!model || typeof model.generatePrintableHTML !== 'function') return null;
  const views = captureLiveLiftPlanViews({ sceneRenderer, runtime, THREE });
  const licenseOptions = resolveEffectivePdfLicenseOptions(lang);
  const printableHtml = model.generatePrintableHTML(views, licenseOptions);

  const printWindow = typeof window !== 'undefined' ? window.open('', '_blank') : null;
  if (printWindow) {
    printWindow.document.open();
    printWindow.document.write(printableHtml);
    printWindow.document.close();
    return { mode: 'window', views };
  }

  // Popup fallback: download standalone printable HTML engineering dossier without alert()
  if (typeof document !== 'undefined' && typeof Blob !== 'undefined') {
    const blob = new Blob([printableHtml], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${model.metadata?.planId || 'SafeLift3D'}_LiftPlan_V9.9.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    return { mode: 'download', views };
  }
  return { mode: 'memory', views, html: printableHtml };
}

export function renderBilingualComplianceHud({ panel, audit, safetyEval, lang = 'vi' } = {}) {
  if (!panel || !audit || !safetyEval) return;
  const vi = lang !== 'en';
  const badgeEl = panel.querySelector('#comp-hud-badge');
  if (badgeEl) {
    if (audit.overallStatus === 'PASS') {
      badgeEl.textContent = vi ? '🟢 ĐẠT NGƯỠNG THAM CHIẾU' : '🟢 PASSES REFERENCE THRESHOLD';
      badgeEl.className = 'px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/50';
    } else if (audit.overallStatus === 'WARNING') {
      badgeEl.textContent = vi ? '🟡 CẢNH BÁO AN TOÀN' : '🟡 SAFETY WARNING';
      badgeEl.className = 'px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-amber-500/20 text-amber-300 border border-amber-500/50';
    } else {
      badgeEl.textContent = vi ? '🔴 KHÔNG ĐẠT (VI PHẠM)' : '🔴 FAIL (VIOLATION)';
      badgeEl.className = 'px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-red-500/20 text-red-400 border border-red-500/50 animate-pulse';
    }
  }

  const isCrit = safetyEval.status === 'CRITICAL_VIOLATION';
  const isWarn = safetyEval.status === 'WARNING';
  const statusBg = isCrit ? 'bg-red-950/70 border-red-500/60 text-red-300' : (isWarn ? 'bg-amber-950/70 border-amber-500/60 text-amber-300' : 'bg-emerald-950/70 border-emerald-500/60 text-emerald-300');
  const statusBadge = isCrit ? 'bg-red-500/30 text-red-300 border-red-500' : (isWarn ? 'bg-amber-500/30 text-amber-300 border-amber-500' : 'bg-emerald-500/30 text-emerald-300 border-emerald-500');

  const recsHtml = safetyEval.recommendations?.length ? `
    <div class="mt-2 pt-1.5 border-t border-slate-700/60 flex flex-col gap-1 text-[10px]">
      <span class="font-bold text-amber-300 uppercase tracking-wider">💡 ${vi ? 'Khuyến nghị giảm tải kỹ thuật:' : 'Engineering Load-Reduction Tips:'}</span>
      ${safetyEval.recommendations.map((r) => `
        <div class="bg-slate-950/70 p-1.5 rounded border border-slate-800 text-[10px] leading-tight">
          <span class="font-bold text-sky-300">${esc(r.code)}:</span>
          <span class="text-slate-200"> ${esc(r.action)}</span>
          <div class="text-[9px] text-slate-400 italic mt-0.5">➔ ${esc(r.expectedGain)}</div>
        </div>`).join('')}
    </div>` : '';

  const angleCard = `
    <div class="p-2 rounded-lg border ${statusBg} mb-2 flex flex-col gap-1.5 shadow-md">
      <div class="flex items-center justify-between border-b border-slate-700/60 pb-1">
        <span class="font-black text-[11px] tracking-wide text-white">📐 ${vi ? 'GÓC CÁP & HỆ SỐ LAF (THAM CHIẾU)' : 'SLING ANGLE & LAF (REFERENCE)'}</span>
        <span class="px-2 py-0.5 rounded font-mono font-extrabold text-[10px] border ${statusBadge}">${esc(safetyEval.status)}</span>
      </div>
      <div class="grid grid-cols-2 gap-1.5 text-[10.5px] font-mono">
        <div>${vi ? 'Góc ngang α:' : 'Horiz. angle α:'} <b class="text-sky-300">${safetyEval.alphaDeg.toFixed(1)}°</b></div>
        <div>${vi ? 'Góc đỉnh β:' : 'Included β:'} <b class="text-sky-300">${safetyEval.topIncludedAngleDeg.toFixed(1)}°</b></div>
        <div>${vi ? 'Hệ số LAF:' : 'LAF factor:'} <b class="text-emerald-300">${safetyEval.laf.toFixed(3)}</b></div>
        <div>${vi ? 'Tăng lực ΔT:' : 'Tension +ΔT:'} <b class="text-amber-300">+${safetyEval.tensionIncreasePct.toFixed(1)}%</b></div>
        <div>${vi ? 'Lực căng T:' : 'Leg tension T:'} <b class="text-white">${safetyEval.slingTension.toFixed(2)} T</b></div>
        <div>${vi ? 'Hiệu suất WLL:' : 'WLL util.:'} <b class="${safetyEval.utilizationPct > 100 ? 'text-red-400 font-bold' : 'text-emerald-300'}">${safetyEval.utilizationPct}%</b></div>
      </div>
      ${safetyEval.errorMessage ? `<div class="text-[10px] font-bold text-red-400 bg-red-950/80 p-1 rounded border border-red-500/50">${esc(safetyEval.errorMessage)}</div>` : ''}
      ${safetyEval.warningMessage && !safetyEval.errorMessage ? `<div class="text-[10px] font-medium text-amber-300 bg-amber-950/80 p-1 rounded border border-amber-500/50">${esc(safetyEval.warningMessage)}</div>` : ''}
      ${recsHtml}
    </div>`;

  const listEl = panel.querySelector('#comp-hud-list');
  if (listEl) {
    const checksHtml = (audit.checks || []).map((c) => {
      const ok = c.status === 'PASS';
      const warn = c.status === 'WARNING';
      const icon = ok ? '✓' : (warn ? '⚠' : '✕');
      const color = ok ? 'text-emerald-400 border-emerald-500/40 bg-emerald-950/40' : (warn ? 'text-amber-400 border-amber-500/40 bg-amber-950/40' : 'text-red-400 border-red-500/50 bg-red-950/50');
      return `
        <div class="flex items-start justify-between gap-2 p-1.5 rounded bg-slate-900/80 border border-slate-800 text-[11px]">
          <div class="flex-1">
            <div class="font-bold text-slate-200 flex items-center gap-1.5"><span>${esc(c.name)}</span><span class="text-[9px] font-mono text-slate-400">(${esc(c.standard)})</span></div>
            <div class="text-[10px] text-slate-400 flex items-center gap-2 mt-0.5 font-mono">
              <span>${vi ? 'Hiện tại:' : 'Actual:'} <b class="text-sky-300">${esc(c.value)}</b></span><span>|</span><span>${vi ? 'Giới hạn:' : 'Limit:'} <b class="text-amber-300">${esc(c.limit)}</b></span>
            </div>
          </div>
          <div class="px-2 py-0.5 rounded font-mono font-bold text-xs border ${color}">${icon} ${esc(c.status)}</div>
        </div>`;
    }).join('');
    listEl.innerHTML = angleCard + checksHtml;
  }
}

export function installPdfExportOrchestrator(win = typeof window !== 'undefined' ? window : null) {
  if (!win) return null;
  const api = {
    captureLiveLiftPlanViews,
    getLatestCapturedViews,
    openMultiViewLiftPlanPdf,
    renderBilingualComplianceHud,
    resolveEffectivePdfLicenseOptions
  };
  win.__SAFELIFT_PDF_ORCHESTRATOR__ = api;
  return api;
}
