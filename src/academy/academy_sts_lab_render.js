// @purpose: Helper tạo URL mở Xưởng 3D (/app/) kèm mã ISO & màu sơn và render HTML Chuỗi Truyền Lực sống (Force Chain) cho Tab 3 /academy/
import { STS_SUITE_MODES, computeStsTargets } from '../core/sts/StsSuiteSpecs.js';
import { getIsoContainerSpec } from '../core/IsoContainerCatalog.js';

export function buildStsLabToAppUrl(state, lang = 'vi') {
  const t = computeStsTargets(state.fleet || 'twin_sts', state.mode || '40ft', state.twinGap, state.tandemGap);
  const spec = getIsoContainerSpec(state.isoCode || '');
  const iso = spec?.isoCode || STS_SUITE_MODES[t.effMode]?.defaultIsoCode || '42G1';
  const cargo = spec?.legacyType || (t.sizeFt >= 45 ? 'iso45' : (t.sizeFt <= 20 ? 'iso20' : 'iso40'));
  const attach = t.fleet === 'ohf' ? 'ohf' : ((t.fleet === 'hook_beam' || t.fleet === 'headblock' || state.highlightLiftingPoints) ? 'cable' : 'direct');
  const qs = new URLSearchParams({
    lang: lang === 'en' ? 'en' : 'vi',
    cargo,
    iso,
    beam: 'container_spreader',
    stsFleet: t.fleet,
    stsMode: t.effMode,
    stsAttach: attach,
    twinGap: t.gap.toFixed(3),
    tandemGap: t.tandemGap.toFixed(3),
    hookSwivel: String(Math.round(state.hookSwivel || 0)),
    stsLocks: state.locked ? '1' : '0',
    stsFlippers: Object.values(state.flippers || {}).some((d) => d < 90) ? 'down' : 'up'
  });
  if (state.paintHex) qs.set('color', state.paintHex);
  if (t.fleet === 'ohf') qs.set('oog', '1');
  return `/app/?${qs.toString()}`;
}

export function renderForceChainHtml(report, isEn) {
  const gCls = !report.cargoGross ? 'is-muted' : (report.cargoAirborne ? 'is-ok' : 'is-warn');
  const gLabel = !report.cargoGross
    ? (isEn ? 'EMPTY GEAR (0.0 t)' : 'KHÔNG HÀNG (0.0 t)')
    : (report.cargoAirborne
      ? (isEn ? 'AIRBORNE • Yard R = 0.0 t' : 'ĐANG NHẤC • Phản lực bãi = 0.0 t')
      : (isEn ? `ON YARD • Yard R = ${report.groundReaction.toFixed(1)} t` : `NẰM BÃI • Phản lực bãi = ${report.groundReaction.toFixed(1)} t`));
  const stCls = report.status === 'OVERLOAD' ? 'is-over' : (report.status === 'WARN' ? 'is-warn' : 'is-ok');

  const rows = report.topDownChain.map((n, idx) => {
    const rCls = n.state === 'OVERLOAD' ? 'is-over' : (n.state === 'WARN' ? 'is-warn' : 'is-ok');
    return `<div class="sts-fc-row">
      <div class="sts-fc-name"><b>${idx === 0 ? '▲' : '↳'} ${n.label}</b><span>${n.tare > 0 ? `Tare ${n.tare.toFixed(1)}t · ` : ''}${n.note}</span></div>
      <div class="sts-fc-val"><b>${n.loadBelow.toFixed(1)}/${n.swl.toFixed(0)}t</b><em class="sts-fc-pill ${rCls}">${Math.round(n.utilPct)}%</em></div>
    </div>`;
  }).join('');

  return `<div class="sts-fc-banner ${gCls}">${gLabel} <strong class="sts-fc-pill ${stCls}">${report.status}</strong></div>
    <div class="sts-fc-list">${rows}</div>
    <div class="sts-fc-foot">
      <span>${isEn ? 'Gear Tare' : 'Tự trọng Gear'}: <b>${report.totalGearTare.toFixed(1)}t</b></span>
      <span>${isEn ? 'Net Cargo SWL' : 'SWL Hàng'}: <b>${report.netCargoSWL.toFixed(1)}t</b></span>
      <span>${isEn ? 'Gross Hook' : 'Tổng Móc'}: <b>${report.totalHookLoad.toFixed(1)}t</b></span>
    </div>`;
}
