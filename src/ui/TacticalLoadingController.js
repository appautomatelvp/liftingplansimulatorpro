// @purpose: Industrial Maritime Command & Steel loading overlay controller (Full-Stage & Compact Bar, 0-freeze GPU compositor)
export const LOADING_PHASES = Object.freeze([
  { key: 'decode', pct: 22, vi: '1. Giải mã Hình học 3D', en: '1. Decoding 3D Geometry', shortVi: 'Giải mã', shortEn: 'Decode' },
  { key: 'mesh', pct: 54, vi: '2. Tối ưu Lưới & Khớp Vật lý SI', en: '2. Mesh Optimization & SI Fit', shortVi: 'Lưới & SI', shortEn: 'Mesh/SI' },
  { key: 'pbr', pct: 84, vi: '3. Nạp Vật liệu PBR & Đổ bóng', en: '3. PBR Materials & Shadows', shortVi: 'PBR Shader', shortEn: 'PBR' },
  { key: 'ready', pct: 100, vi: '4. Khởi chạy 60 FPS', en: '4. Launching 60 FPS', shortVi: '60 FPS', shortEn: '60 FPS' }
]);

const RING_CIRC = 150.8;
const STS_WIREFRAME_SVG = '<svg viewBox="0 0 32 32" aria-hidden="true"><rect x="4" y="11" width="24" height="5" rx="1"/><path d="M9 11L13 5h6l4 6M8 16v6M24 16v6M12 24h8"/></svg>';

function resolveLang(lang, doc) {
  if (lang === 'en' || lang === 'vi') return lang;
  const htmlLang = doc?.documentElement?.lang || 'vi';
  return String(htmlLang).toLowerCase().startsWith('en') ? 'en' : 'vi';
}

function createNoopController() {
  return {
    begin() {}, setPhase() {}, finish() {}, isVisible: () => false, destroy() {}, el: null
  };
}

function buildFullStageMarkup(isEn, title) {
  const steps = LOADING_PHASES.map((p, idx) =>
    `<div class="sl-loader-step" data-sl-step="${idx}">${isEn ? p.shortEn : p.shortVi}</div>`
  ).join('');
  return `
    <div class="sl-loader-card" role="status" aria-live="polite">
      <div class="sl-loader-head">
        <div class="sl-loader-ring-wrap">
          <svg class="sl-loader-ring-svg" viewBox="0 0 56 56">
            <circle class="sl-loader-ring-track" cx="28" cy="28" r="24"/>
            <circle class="sl-loader-ring-fill" data-sl-ring cx="28" cy="28" r="24"/>
          </svg>
          <div class="sl-loader-reticle">${STS_WIREFRAME_SVG}</div>
        </div>
        <div>
          <div class="sl-loader-title" data-sl-title>${title}</div>
          <div class="sl-loader-phase" data-sl-phase>${isEn ? LOADING_PHASES[0].en : LOADING_PHASES[0].vi}</div>
        </div>
        <div class="sl-loader-pct" data-sl-pct>0%</div>
      </div>
      <div class="sl-loader-bar-track"><div class="sl-loader-bar-fill" data-sl-bar></div></div>
      <div class="sl-loader-steps">${steps}</div>
    </div>`;
}

function buildCompactMarkup(isEn) {
  return `
    <div class="sl-loader-compact-ribbon"><div class="sl-loader-bar-fill" data-sl-bar></div></div>
    <div class="sl-loader-compact-pill" role="status" aria-live="polite">
      <span class="sl-loader-compact-dot" aria-hidden="true"></span>
      <span data-sl-phase>${isEn ? LOADING_PHASES[0].en : LOADING_PHASES[0].vi}</span>
      <span data-sl-pct>0%</span>
    </div>`;
}

export function createTacticalLoadingController({ hostEl = null, doc = typeof document !== 'undefined' ? document : null, mode = 'full', lang = null, title = '' } = {}) {
  if (!doc) return createNoopController();
  const isCompact = mode === 'compact';
  const targetHost = hostEl || doc.body;
  if (!targetHost) return createNoopController();
  const isEnNow = () => resolveLang(lang, doc) === 'en';
  const heading = (enFlag) => title || (enFlag ? 'SAFELIFT3D // SYSTEM BOOT' : 'SAFELIFT3D // KHỞI TẠO HỆ THỐNG');
  const isEn = isEnNow();

  if (!isCompact && targetHost !== doc.body && targetHost.style && (!targetHost.style.position || targetHost.style.position === 'static')) {
    targetHost.style.position = 'relative';
  }
  const el = doc.createElement('div');
  el.className = isCompact ? 'sl-loader-compact' : 'sl-loader-stage';
  el.setAttribute('aria-hidden', 'true');
  el.style.visibility = 'hidden';
  el.dataset.loaderMode = mode;
  el.innerHTML = isCompact ? buildCompactMarkup(isEn) : buildFullStageMarkup(isEn, heading(isEn));
  targetHost.appendChild(el);

  const ringEl = el.querySelector('[data-sl-ring]');
  const barEl = el.querySelector('[data-sl-bar]');
  const phaseEl = el.querySelector('[data-sl-phase]');
  const pctEl = el.querySelector('[data-sl-pct]');
  const titleEl = el.querySelector('[data-sl-title]');
  const stepEls = Array.from(el.querySelectorAll('[data-sl-step]'));

  let activeJobs = 0;
  let delayTimer = null;
  let hideTimer = null;
  let currentPct = 0;
  let currentPhaseIdx = 0;
  let visible = false;

  const applyVisual = (pct, label, phaseIdx) => {
    const safePct = Math.max(0, Math.min(100, Math.round(pct)));
    currentPct = safePct;
    if (pctEl) pctEl.textContent = `${safePct}%`;
    if (phaseEl && label) phaseEl.textContent = label;
    if (barEl) barEl.style.transform = `scaleX(${Math.max(0.03, safePct / 100)})`;
    if (ringEl) ringEl.style.strokeDashoffset = `${(RING_CIRC * (1 - safePct / 100)).toFixed(2)}`;
    if (stepEls.length > 0) {
      stepEls.forEach((s, idx) => {
        s.classList.toggle('is-done', idx < phaseIdx);
        s.classList.toggle('is-active', idx === phaseIdx);
      });
    }
  };

  const showNow = () => {
    visible = true;
    el.style.visibility = 'visible';
    el.classList.add('is-visible');
    el.setAttribute('aria-hidden', 'false');
  };

  const setPhase = (phaseKey, pctOverride = null, customLabel = '') => {
    const idx = Math.max(0, LOADING_PHASES.findIndex((p) => p.key === phaseKey));
    currentPhaseIdx = idx;
    const phase = LOADING_PHASES[idx] || LOADING_PHASES[0];
    const nextPct = pctOverride != null ? Number(pctOverride) : Math.max(currentPct, phase.pct);
    const label = customLabel || (isEnNow() ? phase.en : phase.vi);
    applyVisual(nextPct, label, idx);
  };

  const syncLocale = () => {
    const enFlag = isEnNow();
    if (titleEl && !title) titleEl.textContent = heading(enFlag);
    const phase = LOADING_PHASES[currentPhaseIdx] || LOADING_PHASES[0];
    if (phaseEl) phaseEl.textContent = enFlag ? phase.en : phase.vi;
    if (stepEls.length > 0) {
      stepEls.forEach((s, idx) => { if (LOADING_PHASES[idx]) s.textContent = enFlag ? LOADING_PHASES[idx].shortEn : LOADING_PHASES[idx].shortVi; });
    }
  };
  doc.defaultView?.addEventListener?.('safelift:language-changed', syncLocale);

  const begin = ({ delayMs = isCompact ? 120 : 0, immediate = false, phaseKey = 'decode', titleText = '', customLabel = '' } = {}) => {
    activeJobs += 1;
    if (hideTimer) { clearTimeout(hideTimer); hideTimer = null; }
    if (titleEl && titleText) titleEl.textContent = titleText;
    currentPct = 0;
    setPhase(phaseKey, phaseKey === 'decode' ? 12 : null, customLabel);
    if (immediate || delayMs <= 0) {
      if (delayTimer) { clearTimeout(delayTimer); delayTimer = null; }
      showNow();
    } else if (!visible && !delayTimer) {
      delayTimer = setTimeout(() => { delayTimer = null; if (activeJobs > 0) showNow(); }, delayMs);
    }
  };

  const finish = () => {
    activeJobs = Math.max(0, activeJobs - 1);
    if (activeJobs > 0) return;
    if (delayTimer) { clearTimeout(delayTimer); delayTimer = null; }
    setPhase('ready', 100);
    if (!visible) {
      el.setAttribute('aria-hidden', 'true');
      el.style.visibility = 'hidden';
      return;
    }
    hideTimer = setTimeout(() => {
      hideTimer = null;
      visible = false;
      el.classList.remove('is-visible');
      el.setAttribute('aria-hidden', 'true');
      el.style.visibility = 'hidden';
    }, 180);
  };

  const destroy = () => {
    if (delayTimer) { clearTimeout(delayTimer); delayTimer = null; }
    if (hideTimer) { clearTimeout(hideTimer); hideTimer = null; }
    activeJobs = 0;
    visible = false;
    if (el.parentNode) el.parentNode.removeChild(el);
  };

  return { begin, setPhase, finish, isVisible: () => visible, destroy, el };
}

const _compactByDoc = new WeakMap();

export function getGlobalCompactLoader(doc = typeof document !== 'undefined' ? document : null, lang = null) {
  if (!doc) return createNoopController();
  let ctrl = _compactByDoc.get(doc);
  if (ctrl && ctrl.el?.isConnected) return ctrl;
  ctrl = createTacticalLoadingController({ doc, hostEl: doc.body, mode: 'compact', lang });
  _compactByDoc.set(doc, ctrl);
  const win = doc.defaultView || (typeof window !== 'undefined' ? window : null);
  if (win && !win.__SL_LOADER_BRIDGE_BOUND__) {
    win.__SL_LOADER_BRIDGE_BOUND__ = true;
    win.addEventListener('safelift:loader', (ev) => {
      const d = ev?.detail || {};
      const active = getGlobalCompactLoader(doc, lang);
      if (d.action === 'begin') active.begin(d);
      else if (d.action === 'phase') active.setPhase(d.phaseKey || 'mesh', d.pct, d.customLabel);
      else if (d.action === 'finish') active.finish();
    });
  }
  return ctrl;
}
