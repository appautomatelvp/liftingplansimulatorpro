// @purpose: Giao diện HTML song ngữ VI/EN Tab 3 STS 3D (6 dòng thiết bị, bộ chọn 35 mã Container ISO .glb v8.0 & màu sơn WCAG 2.1, Force Chain sống)
import { STS_FLIPPER_KEYS, computeStsTargets } from '../core/sts/StsSuiteSpecs.js';
import { getCompatibleIsoOptionsForSts } from '../core/sts/StsIsoCargoCatalogHelper.js';
import { CONTAINER_PAINT_SWATCHES } from '../graphics/ContainerPaintAndContrast.js';
import { buildStsLabToAppUrl, renderForceChainHtml } from './academy_sts_lab_render.js';
import { renderStsVisualStripHtml } from './academy_sts_overview_cards.js';

export { buildStsLabToAppUrl, renderForceChainHtml };

export function renderStsLabHtml(isEn) {
  const fleets = [
    ['twin_sts', 'Twin-Lift SL-TL65'],
    ['single_sts', 'Single SL-SL41'],
    ['tandem_sts', 'Tandem 2×40 / 4×20'],
    ['ohf', isEn ? 'OHF +2.0m Frame' : 'Khung OHF +2.0m'],
    ['hook_beam', isEn ? 'Hook Beam SL-CHB65' : 'Dầm Móc SL-CHB65'],
    ['headblock', 'Headblock SL-HB65']
  ];
  const cams = [
    ['hero', isEn ? '🎥 Hero 3/4' : '🎥 Góc 3/4'],
    ['top', isEn ? '⬇️ Top ISO' : '⬇️ Chiếu bằng'],
    ['end', isEn ? '🔍 Endbeam' : '🔍 Đầu Ngáng'],
    ['lug', isEn ? '🪝 Pad-Eyes' : '🪝 Tai Cẩu'],
    ['hpu', isEn ? '⚙️ HPU & Chain' : '⚙️ HPU & Xích'],
    ['hook', isEn ? '⚓ Ramshorn/OHF' : '⚓ Ramshorn/OHF'],
    ['cell', isEn ? '🚢 Cell-Guide' : '🚢 Hầm Tàu']
  ];

  return `<div class="sts-lab-shell" data-sts-lab-root>
    <div class="sts-lab-stage-wrap">
      <div class="sts-lab-canvas" data-sts-canvas></div>
      <div class="sts-lab-stage-hud">
        <span class="sts-lab-badge">🏗️ ISO 668 / 1161 · 6-FAMILY QC/STS 3D SUITE</span>
        <span class="sts-lab-badge" data-sts-status-pill></span>
        <button type="button" class="sts-lab-panel-toggle" data-sts-panel-collapse>${isEn ? '◫ Collapse Panel' : '◫ Thu Gọn Bảng'}</button>
      </div>
      ${renderStsVisualStripHtml(isEn)}
      <div class="sts-lab-cams">
        ${cams.map(([id, lbl]) => `<button type="button" class="sts-lab-cam-btn" data-sts-cam="${id}">${lbl}</button>`).join('')}
      </div>
      <div class="sts-corner-sig" aria-hidden="true">SafeLift3D.com · Le Viet Phuong</div>
    </div>
    <aside class="sts-lab-panel">
      <div>
        <h4 class="sts-lab-sec-title">${isEn ? '1. Equipment Family (6 ISO Systems)' : '1. 6 Dòng Thiết Bị QC / STS Chuẩn ISO'}</h4>
        <div class="sts-lab-grid-2">
          ${fleets.map(([id, lbl]) => `<button type="button" class="sts-lab-btn" data-sts-fleet="${id}">${lbl}</button>`).join('')}
        </div>
      </div>

      <div data-sts-size-block>
        <h4 class="sts-lab-sec-title">${isEn ? '2. Telescopic Size & Lateral Gap' : '2. Cỡ Ống Lồng & Khoảng Hở Twin / Tandem'}</h4>
        <div class="sts-lab-grid-3">
          <button type="button" class="sts-lab-btn" data-sts-mode="20ft">20ft</button>
          <button type="button" class="sts-lab-btn" data-sts-mode="30ft">30ft</button>
          <button type="button" class="sts-lab-btn" data-sts-mode="40ft">40ft</button>
          <button type="button" class="sts-lab-btn" data-sts-mode="45ft">45ft</button>
          <button type="button" class="sts-lab-btn" data-sts-mode="2x20ft_cell">Twin 76mm</button>
          <button type="button" class="sts-lab-btn" data-sts-mode="2x20ft_sep">Twin 400mm</button>
        </div>
        <button type="button" class="sts-lab-btn" data-smart-cycle="sts-size" style="width:100%;margin-top:5px;"></button>
        <div class="sts-lab-slider-row" data-sts-twin-gap-wrap>
          <label><span>Twin Gap</span><b data-sts-twin-gap-val>400 mm</b></label>
          <input type="range" min="76" max="1600" step="20" value="400" data-sts-twin-gap />
        </div>
        <div class="sts-lab-slider-row" data-sts-tandem-gap-wrap>
          <label><span>Tandem Gap (120–1600mm)</span><b data-sts-tandem-gap-val>400 mm</b></label>
          <input type="range" min="120" max="1600" step="20" value="400" data-sts-tandem-gap />
          <div class="sts-lab-grid-3" style="margin-top:4px;">
            <button type="button" class="sts-lab-btn" data-sts-tgap-preset="120">120mm</button>
            <button type="button" class="sts-lab-btn" data-sts-tgap-preset="400">400mm</button>
            <button type="button" class="sts-lab-btn" data-sts-tgap-preset="1600">1600mm</button>
          </div>
        </div>
      </div>

      <div>
        <h4 class="sts-lab-sec-title">${isEn ? '3. Real ISO Container (.glb v8.0) & Paint' : '3. Container ISO Thật (.glb v8.0) & Màu Sơn'}</h4>
        <select class="sts-lab-select" data-sts-iso-select></select>
        <div class="sts-lab-swatches">
          ${CONTAINER_PAINT_SWATCHES.map((sw) => `<button type="button" class="sts-lab-swatch" data-sts-paint="${sw.hex}" title="${isEn ? sw.labelEn : sw.labelVi}" style="background:${sw.hex};"></button>`).join('')}
          <button type="button" class="sts-lab-btn" data-sts-multicolor>${isEn ? '🎨 Multi' : '🎨 Đa màu'}</button>
        </div>
      </div>

      <div>
        <h4 class="sts-lab-sec-title">${isEn ? '4. Twistlocks, Flippers & Ramshorn Swivel' : '4. Gù Khóa, Flippers & Xoay Móc Ramshorn'}</h4>
        <div class="sts-lab-grid-2" style="margin-bottom:5px;">
          <button type="button" class="sts-lab-btn" data-sts-lock-toggle data-smart-toggle="twistlock" data-state="locked"></button>
          <button type="button" class="sts-lab-btn" data-sts-flippers-all data-smart-toggle="flippers" data-state="stowed"></button>
        </div>
        <div class="sts-lab-grid-4">
          ${STS_FLIPPER_KEYS.map((k) => `<button type="button" class="sts-lab-btn" data-sts-flip="${k}">${k}</button>`).join('')}
        </div>
        <div class="sts-lab-slider-row" data-sts-swivel-wrap>
          <label><span>${isEn ? 'Ramshorn 360° Swivel' : 'Xoay Móc Ramshorn 360°'}</span><b data-sts-swivel-val>0°</b></label>
          <div class="sts-lab-inline">
            <input type="range" min="0" max="360" step="5" value="0" data-sts-swivel />
            <button type="button" class="sts-lab-btn" data-sts-autospin>⟳ Auto</button>
          </div>
        </div>
      </div>

      <div>
        <h4 class="sts-lab-sec-title">${isEn ? '5. Hoist Cycle & Visual QA Layers' : '5. Nâng Hạ Cẩu & Lớp Kiểm Tra CAD'}</h4>
        <div class="sts-lab-slider-row">
          <label><span>${isEn ? 'Hoist Elevation Y' : 'Cao độ nâng tời Y'}</span><b data-sts-hoist-val>0.00 m</b></label>
          <input type="range" min="0" max="4.5" step="0.05" value="0" data-sts-hoist />
        </div>
        <div class="sts-lab-grid-3" style="margin:5px 0;">
          <button type="button" class="sts-lab-btn" data-sts-action="lock_lift">${isEn ? '⬆ Lock & Lift' : '⬆ Khóa & Nhấc'}</button>
          <button type="button" class="sts-lab-btn" data-sts-action="land_release">${isEn ? '⬇ Land' : '⬇ Hạ Bãi'}</button>
          <button type="button" class="sts-lab-btn" data-sts-action="auto_cycle">${isEn ? '▶ Cycle' : '▶ Tự Động'}</button>
        </div>
        <div class="sts-lab-grid-3">
          <button type="button" class="sts-lab-btn" data-sts-toggle="showHeadblock">Headblock</button>
          <button type="button" class="sts-lab-btn" data-sts-toggle="showRopes">${isEn ? '8-Fall Ropes' : 'Cáp 8 Nhánh'}</button>
          <button type="button" class="sts-lab-btn" data-sts-toggle="showCargo">${isEn ? 'Containers' : 'Container'}</button>
          <button type="button" class="sts-lab-btn" data-sts-toggle="showGhostISO">Ghost ISO</button>
          <button type="button" class="sts-lab-btn" data-sts-toggle="showCellGuide">Cell-Guide</button>
          <button type="button" class="sts-lab-btn" data-sts-toggle="highlightLiftingPoints">${isEn ? 'Pad-Eyes' : 'Tai Cẩu'}</button>
        </div>
        <div class="sts-lab-slider-row">
          <label><span>PBR Weathering & Grease</span><b data-sts-weather-val>65%</b></label>
          <input type="range" min="0" max="100" step="5" value="65" data-sts-weather />
        </div>
      </div>

      <div>
        <h4 class="sts-lab-sec-title">${isEn ? '6. Live Top-Down Structural Force Chain' : '6. Chuỗi Truyền Lực Sống Từ Đáy Lên Đỉnh'}</h4>
        <div class="sts-lab-slider-row">
          <label><span>${isEn ? 'Gross Cargo Mass' : 'Tổng tải trọng hàng'}</span><b data-sts-mass-val>32.0 t</b></label>
          <input type="range" min="0" max="100" step="1" value="32" data-sts-mass />
        </div>
        <div class="sts-fc-box" data-sts-force-chain></div>
      </div>

      <div class="sts-lab-metrics" data-sts-metrics></div>
      <a class="sts-lab-launch" data-sts-launch href="/app/?beam=container_spreader">${
        isEn ? '🚀 Open Exact STS Config in Simulation Space (/app/) →' : '🚀 Đưa Cấu Hình STS Vào Không Gian Giả Lập (/app/) →'
      }</a>
    </aside>
  </div>`;
}

export function syncStsLabUi(hostEl, state, suite, cargoRig, liveCargoY, isEn, lang) {
  const t = computeStsTargets(state.fleet, state.mode, state.twinGap, state.tandemGap);
  const isTandem = state.fleet === 'tandem_sts';
  const isSling = state.fleet === 'hook_beam' || state.fleet === 'headblock';
  hostEl.querySelectorAll('[data-sts-fleet]').forEach((b) => b.classList.toggle('is-on', b.getAttribute('data-sts-fleet') === state.fleet));
  hostEl.querySelectorAll('[data-sts-mode]').forEach((b) => {
    const mk = b.getAttribute('data-sts-mode');
    b.classList.toggle('is-on', mk === t.effMode);
    b.disabled = isSling || (state.fleet === 'single_sts' && mk.startsWith('2x20ft')) || (state.fleet === 'ohf' && (mk === '30ft' || mk.startsWith('2x20ft'))) || (isTandem && (mk === '30ft' || mk === '45ft'));
    b.textContent = isTandem
      ? (mk === '20ft' ? '2×20ft' : (mk === '40ft' ? '2×40ft' : (mk === '2x20ft_cell' ? '4×20 Cell' : (mk === '2x20ft_sep' ? '4×20 Sep' : mk))))
      : (mk === '2x20ft_cell' ? 'Twin 76mm' : (mk === '2x20ft_sep' ? 'Twin 400mm' : mk));
  });

  const isoSel = hostEl.querySelector('[data-sts-iso-select]');
  if (isoSel) {
    const opts = getCompatibleIsoOptionsForSts(state.fleet, isSling ? '20ft' : t.effMode);
    const optKey = `${opts.map((o) => o.isoCode).join(',')}|${isEn}`;
    if (isoSel.dataset.optKey !== optKey) {
      isoSel.dataset.optKey = optKey;
      isoSel.innerHTML = opts.map((o) => `<option value="${o.isoCode}">${isEn ? o.labelEn : o.labelVi}</option>`).join('');
    }
    if (state.isoCode && isoSel.value !== state.isoCode) isoSel.value = state.isoCode;
  }
  hostEl.querySelectorAll('[data-sts-paint]').forEach((b) => b.classList.toggle('is-on', !state.multiColor && b.getAttribute('data-sts-paint') === state.paintHex));
  hostEl.querySelector('[data-sts-multicolor]')?.classList.toggle('is-on', !!state.multiColor);

  const show = (sel, on) => { const e = hostEl.querySelector(sel); if (e) e.style.display = on ? 'block' : 'none'; };
  show('[data-sts-twin-gap-wrap]', t.effMode === '2x20ft_sep' && !isSling);
  show('[data-sts-tandem-gap-wrap]', isTandem);
  show('[data-sts-swivel-wrap]', state.fleet === 'hook_beam');

  const lockBtn = hostEl.querySelector('[data-sts-lock-toggle]');
  if (lockBtn) {
    lockBtn.dataset.state = state.locked ? 'locked' : 'unlocked';
    lockBtn.textContent = state.locked ? (isEn ? '🔒 Locked 90°' : '🔒 Đã Khóa 90°') : (isEn ? '🔓 Unlocked 0°' : '🔓 Mở Khóa 0°');
  }
  const allDown = STS_FLIPPER_KEYS.every((k) => state.flippers[k] < 90);
  const flipAllBtn = hostEl.querySelector('[data-sts-flippers-all]');
  if (flipAllBtn) {
    flipAllBtn.dataset.state = allDown ? 'deployed' : 'stowed';
    flipAllBtn.textContent = allDown ? (isEn ? '▼ Flippers: OPEN 0°' : '▼ Flipper: MỞ 0°') : (isEn ? '▲ Flippers: STOWED 180°' : '▲ Flipper: THU 180°');
  }
  const cycBtn = hostEl.querySelector('[data-smart-cycle="sts-size"]');
  if (cycBtn) {
    const order = ['20ft', '30ft', '40ft', '45ft', '2x20ft_sep'];
    const cur = t.effMode === '2x20ft_cell' ? '2x20ft_sep' : t.effMode;
    const nxt = order[(order.indexOf(cur) + 1) % order.length];
    cycBtn.disabled = isSling;
    cycBtn.textContent = isEn ? `⇄ Cycle Size: ${t.effMode} → ${nxt}` : `⇄ Đổi Nhanh Khổ: ${t.effMode} → ${nxt}`;
  }
  hostEl.querySelectorAll('[data-sts-flip]').forEach((b) => {
    const k = b.getAttribute('data-sts-flip'); const down = state.flippers[k] < 90;
    b.classList.toggle('is-on', down); b.textContent = `${k} ${down ? '0°' : '180°'}`;
  });
  hostEl.querySelectorAll('[data-sts-toggle]').forEach((b) => b.classList.toggle('is-on', !!state[b.getAttribute('data-sts-toggle')]));
  hostEl.querySelector('[data-sts-autospin]')?.classList.toggle('is-on', state.autoSpin);
  hostEl.querySelector('[data-sts-action="auto_cycle"]')?.classList.toggle('is-on', state.autoCycle);

  const setTxt = (sel, txt) => { const e = hostEl.querySelector(sel); if (e) e.textContent = txt; };
  setTxt('[data-sts-twin-gap-val]', `${Math.round(state.twinGap * 1000)} mm`);
  setTxt('[data-sts-tandem-gap-val]', `${Math.round(state.tandemGap * 1000)} mm`);
  setTxt('[data-sts-swivel-val]', `${Math.round(state.hookSwivel)}°`);
  setTxt('[data-sts-hoist-val]', `${state.hoistY.toFixed(2)} m`);
  setTxt('[data-sts-weather-val]', `${state.weatheringPct}%`);
  setTxt('[data-sts-mass-val]', `${state.cargoTonnes.toFixed(1)} t`);
  setTxt('[data-sts-status-pill]', `${t.equipmentSpec.code} · ${t.effMode.toUpperCase()} · ${state.isoCode || '42G1'} · SWL ${t.swlT}T`);

  const env = suite.getEnvelopeMetrics();
  const rigTel = cargoRig.getRigTelemetry();
  const fc = suite.getForceChainReport({ showCargo: state.showCargo, cargoTonnes: state.cargoTonnes, cargoY: liveCargoY, slingAngleDeg: rigTel.angleDeg, sinTheta: rigTel.sinTheta });
  const fcEl = hostEl.querySelector('[data-sts-force-chain]');
  const fcHash = `${fc.status}|${fc.cargoAirborne}|${fc.totalHookLoad.toFixed(2)}|${fc.totalGearTare.toFixed(2)}|${fc.topDownChain.length}|${isEn}`;
  if (fcEl && fcEl.dataset.fcHash !== fcHash) { fcEl.dataset.fcHash = fcHash; fcEl.innerHTML = renderForceChainHtml(fc, isEn); }
  const met = hostEl.querySelector('[data-sts-metrics]');
  const metHash = `${env.lengthM}|${env.widthM}|${env.cellPass}|${isEn}`;
  if (met && met.dataset.metHash !== metHash) {
    met.dataset.metHash = metHash;
    met.innerHTML = `<div>${isEn ? 'Envelope (L×W)' : 'Phủ bì (D×R)'}<b>${env.lengthM.toFixed(3)} × ${env.widthM.toFixed(3)} m</b></div><div>${isEn ? 'Cell-Guide Check' : 'Kiểm Cell-Guide'}<b>${env.cellPass ? '✅ PASS ≤ 2.438m' : '⚠ FLIPPERS OPEN'}</b></div>`;
  }
  hostEl.querySelector('[data-sts-launch]')?.setAttribute('href', buildStsLabToAppUrl(state, lang));
}
