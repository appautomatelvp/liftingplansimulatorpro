// @purpose: Điều phối phân cấp Sub-Card 6 Tab, Accordion đóng gọn Tab 1/4/6, chấm LED 6px & vạch Telemetry HUD v9.0 (< 180 dòng)
import '../styles/tactical_panels_v9.css';

const BOUND_KEY = '__safeLiftTabPolishV9__';

function createAccordion(doc, id, titleVi, titleEn) {
  const existing = doc.getElementById(id);
  if (existing) return existing;
  const details = doc.createElement('details');
  details.id = id;
  details.className = 'v9-acc';
  const summary = doc.createElement('summary');
  summary.dataset.titleVi = titleVi;
  summary.dataset.titleEn = titleEn;
  summary.textContent = titleVi;
  const body = doc.createElement('div');
  body.className = 'v9-acc-body';
  details.append(summary, body);
  return details;
}

function insertTopSeparators(doc) {
  const row = doc.getElementById('btn-start-demo')?.parentElement;
  if (!row || row.querySelector('.v9-top-sep')) return;
  ['btn-top-lab-menu', 'btn-menu-system', 'btn-start-demo'].forEach((id) => {
    const el = doc.getElementById(id);
    if (!el || !el.parentElement) return;
    const sep = doc.createElement('span');
    sep.className = 'v9-top-sep';
    sep.setAttribute('aria-hidden', 'true');
    el.parentElement.insertBefore(sep, el);
  });
}

function attachDockLed(btn) {
  if (!btn || btn.querySelector('.v9-led')) return btn?.querySelector('.v9-led') || null;
  const led = btn.ownerDocument.createElement('span');
  led.className = 'v9-led';
  led.setAttribute('aria-hidden', 'true');
  btn.prepend(led);
  return led;
}

export function initTabVisualPolishV9(
  doc = typeof document !== 'undefined' ? document : null,
  win = typeof window !== 'undefined' ? window : null
) {
  if (!doc || !doc.body) return null;
  if (doc[BOUND_KEY]) return doc[BOUND_KEY];

  const isEn = () => win?.__LIFTING_RUNTIME__?.state?.lang === 'en';

  const setupCargoHierarchy = () => {
    const cargoPage = doc.getElementById('drawer-page-cargo');
    if (!cargoPage) return;
    doc.getElementById('iso-container-31-mount')?.classList.add('v9-subcard');
    doc.getElementById('cargo-library')?.parentElement?.classList.add('v9-subcard');
    doc.getElementById('num-L')?.closest('.grid')?.parentElement?.classList.add('v9-subcard');

    const acc = createAccordion(
      doc,
      'v9-cargo-advanced-acc',
      '🎚️ Tinh chỉnh nâng cao: Trọng tâm (CoG) & Góc xoay',
      '🎚️ Advanced: Center of Gravity (CoG) & Orientation'
    );
    const body = acc.querySelector('.v9-acc-body');
    const yawBlock = doc.getElementById('btn-reset-ground-yaw')?.closest('.bg-slate-900\\/90, .rounded-lg');
    const cogBlock = cargoPage.querySelector('.gear-cog-block');
    const orientBlock = doc.getElementById('btn-reset-orient')?.closest('.bg-slate-900\\/80, .rounded-lg');
    [cogBlock, yawBlock, orientBlock].forEach((el) => {
      if (el && el.parentElement !== body) body.appendChild(el);
    });
    if (!acc.parentElement && body.children.length) cargoPage.appendChild(acc);
  };

  const setupCraneAndSiteHierarchy = () => {
    const cranePage = doc.getElementById('drawer-page-crane');
    const dualMount = doc.getElementById('dual-hook-mount');
    if (cranePage && dualMount) {
      cranePage.firstElementChild?.classList.add('v9-subcard');
      const acc = createAccordion(
        doc,
        'v9-crane-dual-acc',
        '🪝 Tinh chỉnh nâng cao: Chế độ 2 móc (Dual-Hook)',
        '🪝 Advanced: Dual-Hook / Tandem & Upending'
      );
      const body = acc.querySelector('.v9-acc-body');
      if (dualMount.parentElement !== body) body.appendChild(dualMount);
      if (!acc.parentElement) cranePage.appendChild(acc);
    }

    const sitePage = doc.getElementById('drawer-page-site');
    if (sitePage) {
      doc.getElementById('transport-scenario-mount')?.classList.add('v9-subcard');
      const acc61 = doc.getElementById('site-acc-61');
      if (acc61 && !acc61.dataset.v9Init) {
        acc61.dataset.v9Init = '1';
        acc61.open = false;
      }
    }
    doc.getElementById('drawer-page-rig')?.querySelector('#beam-store')?.parentElement?.classList.add('v9-subcard');
    doc.getElementById('rigging-store-sections')?.classList.add('v9-subcard');
  };

  const syncLabels = () => {
    const en = isEn();
    doc.querySelectorAll('details.v9-acc > summary[data-title-vi]').forEach((s) => {
      s.textContent = en ? s.dataset.titleEn : s.dataset.titleVi;
    });
  };

  const syncLedAndTelemetryStates = () => {
    const ledMap = [
      ['#btn-toggle-drawer', doc.body.classList.contains('drawer-open') ? 'cyan' : 'safe'],
      ['[data-smart-toggle="flippers"]', doc.querySelector('[data-smart-toggle="flippers"]')?.getAttribute('data-state') === 'deployed' ? 'warn' : 'cyan'],
      ['[data-smart-toggle="twistlock"]', doc.querySelector('[data-smart-toggle="twistlock"]')?.getAttribute('data-state') === 'locked' ? 'danger' : 'safe'],
      ['[data-trailer-lock-btn="A"]', doc.querySelector('[data-trailer-lock-btn="A"]')?.getAttribute('data-state') === 'unlocked' ? 'safe' : 'danger'],
      ['[data-trailer-lock-btn="B"]', doc.querySelector('[data-trailer-lock-btn="B"]')?.getAttribute('data-state') === 'unlocked' ? 'safe' : 'danger'],
      ['#btn-cut-tool', doc.getElementById('btn-cut-tool')?.classList.contains('active') ? 'danger' : 'muted'],
      ['#btn-pretension', 'cyan']
    ];
    ledMap.forEach(([sel, state]) => {
      const btn = doc.querySelector(sel);
      if (btn) attachDockLed(btn)?.setAttribute('data-v9-led', state);
    });

    const riskEl = doc.getElementById('hud-risk');
    const riskState = riskEl?.classList.contains('text-red-400') ? 'danger' : (riskEl?.classList.contains('text-amber-300') ? 'warn' : 'safe');
    const parseNum = (id) => parseFloat((doc.getElementById(id)?.textContent || '0').replace(/[^\d.-]/g, '')) || 0;
    const utilState = (pct) => (pct >= 100 ? 'danger' : (pct >= 80 ? 'warn' : 'safe'));
    const cardState = {
      'hud-load': riskState,
      'hud-hook-util': utilState(parseNum('hud-hook-util')),
      'hud-leg-util': utilState(parseNum('hud-leg-util')),
      'hud-beta': parseNum('hud-beta') < 30 ? 'danger' : (parseNum('hud-beta') < 45 ? 'warn' : 'safe'),
      'hud-tilt': Math.abs(parseNum('hud-tilt')) > 6 ? 'danger' : (Math.abs(parseNum('hud-tilt')) > 2 ? 'warn' : 'safe'),
      'hud-clear': 'info'
    };
    Object.entries(cardState).forEach(([id, st]) => {
      doc.getElementById(id)?.closest('.hud-card')?.setAttribute('data-v9-state', st);
    });
  };

  insertTopSeparators(doc);
  setupCargoHierarchy();
  setupCraneAndSiteHierarchy();
  syncLabels();
  syncLedAndTelemetryStates();

  win?.addEventListener?.('safelift:language-changed', syncLabels);
  let moTimer = 0;
  const scheduleSync = () => {
    if (moTimer || doc.body?.classList?.contains('demo-cinema-active')) return;
    moTimer = win?.requestAnimationFrame ? win.requestAnimationFrame(() => { moTimer = 0; syncLedAndTelemetryStates(); }) : 0;
  };
  if (typeof win?.MutationObserver === 'function') {
    const mo = new win.MutationObserver(scheduleSync);
    ['dock-hud', 'sl-smart-rigging-dock', 'bottom-dock-bar'].forEach((id) => {
      const el = doc.getElementById(id);
      if (el) mo.observe(el, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['class', 'data-state'] });
    });
  }

  const api = { syncLabels, syncLedAndTelemetryStates };
  doc[BOUND_KEY] = api;
  return api;
}
