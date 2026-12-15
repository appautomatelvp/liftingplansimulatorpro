// @purpose: Điều phối luồng 6 Tab (3×2) ngăn kéo phải: giữ cụm thao tác Container ở Tab 4 và gom Tab 6 thành 3 mục Accordion 6.1/6.2/6.3 sạch song ngữ

function makeAccordion(doc, id, titleVi, titleEn, open = false) {
  const details = doc.createElement('details');
  details.id = id;
  details.className = 'up-accordion';
  if (open) details.open = true;
  const summary = doc.createElement('summary');
  summary.dataset.titleVi = titleVi;
  summary.dataset.titleEn = titleEn;
  summary.textContent = titleVi;
  const body = doc.createElement('div');
  body.className = 'up-accordion-body space-y-2.5';
  details.append(summary, body);
  return { details, summary, body };
}

export function initFiveTabFlowEnhancer(doc = document, win = window) {
  if (!doc) return null;

  // 1. Organize Tab 6 (#drawer-page-site) into 3 clean Accordions (6.1, 6.2, 6.3) — NO merge into Tab 1
  const sitePage = doc.getElementById('drawer-page-site');
  if (sitePage && !doc.getElementById('site-acc-wrap')) {
    const missionEl = doc.getElementById('mission-tagline-mount');
    const sceneBlock = doc.getElementById('scene-store')?.parentElement || null;
    const dunnageBlock = doc.getElementById('ground-store')?.closest('.rounded-xl') || null;
    const soilBlock = doc.getElementById('sel-cargo-soil')?.closest('.rounded-xl') || null;
    const windBlock = doc.getElementById('rng-wind-speed')?.closest('.rounded-xl') || null;

    const wrap = doc.createElement('div');
    wrap.id = 'site-acc-wrap';
    wrap.className = 'space-y-2';

    const a1 = makeAccordion(doc, 'site-acc-61', '🌤️ 6.1 Sàn thử & Thời tiết', '🌤️ 6.1 Testbed & Weather', true);
    if (sceneBlock) a1.body.appendChild(sceneBlock);
    if (windBlock) a1.body.appendChild(windBlock);
    wrap.appendChild(a1.details);

    const a2 = makeAccordion(doc, 'site-acc-62', '🪵 6.2 Đà kê gỗ & Độ dốc nền', '🪵 6.2 Timber Dunnage & Slope', false);
    if (dunnageBlock) a2.body.appendChild(dunnageBlock);
    if (soilBlock) a2.body.appendChild(soilBlock);
    wrap.appendChild(a2.details);

    const a3 = makeAccordion(doc, 'site-acc-63', '🧭 6.3 Hành trình A→B · Dây mồi & Vật cản', '🧭 6.3 Lift Mission A→B · Tagline & Obstacles', false);
    if (missionEl) a3.body.appendChild(missionEl);
    wrap.appendChild(a3.details);

    sitePage.prepend(wrap);
    const transEl = doc.getElementById('transport-scenario-mount');
    if (transEl) sitePage.prepend(transEl);

    const syncAccLang = () => {
      const isEn = win.__LIFTING_RUNTIME__?.api?.getState?.()?.lang === 'en';
      wrap.querySelectorAll('summary[data-title-vi]').forEach((s) => {
        s.textContent = isEn ? s.dataset.titleEn : s.dataset.titleVi;
      });
    };
    win?.addEventListener?.('safelift:language-changed', syncAccLang);
    syncAccLang();
  }

  // 2. Keep Tab 4 Container quick toggles ([Dựng/Gập vách], [Có hàng/Cont rỗng], [Phủ bạt/Kèo nóc]) tightly clustered
  let lastIsoRoot = null;
  const syncTab4Cluster = () => {
    const isoMount = doc.getElementById('iso-container-31-mount');
    const oogPanel = doc.getElementById('oog-cargo-panel');
    const btnCargo = doc.getElementById('btn-oog-has-cargo');
    const btnTarp = doc.getElementById('btn-oog-tarp');
    if (!isoMount || !oogPanel || !btnCargo) return;

    let cluster = doc.getElementById('tab1-container-quick-cluster');
    if (!cluster) {
      cluster = doc.createElement('div');
      cluster.id = 'tab1-container-quick-cluster';
      cluster.className = 'flex flex-wrap items-center gap-1.5 mt-1.5';
      isoMount.insertAdjacentElement('afterend', cluster);
    }

    const isoRoot = isoMount.firstElementChild;
    const isoRerendered = isoRoot && isoRoot !== lastIsoRoot;
    if (isoRerendered) {
      lastIsoRoot = isoRoot;
      cluster.querySelectorAll('[data-iso-variant-group]').forEach((oldEl) => oldEl.remove());
    }
    const variantGroup = isoMount.querySelector('[data-iso-variant-group]');
    if (variantGroup && variantGroup.parentElement !== cluster) {
      cluster.querySelectorAll('[data-iso-variant-group]').forEach((oldEl) => oldEl.remove());
      cluster.prepend(variantGroup);
    }
    const activeVariant = cluster.querySelector('[data-iso-variant-group]');
    if (!oogPanel.classList.contains('hidden')) {
      cluster.classList.remove('hidden');
      if (btnCargo.parentElement !== cluster) cluster.appendChild(btnCargo);
      if (btnTarp && btnTarp.parentElement !== cluster) cluster.appendChild(btnTarp);
    } else if (activeVariant) {
      cluster.classList.remove('hidden');
    } else {
      cluster.classList.add('hidden');
    }
  };

  const isoMount = doc.getElementById('iso-container-31-mount');
  const oogPanel = doc.getElementById('oog-cargo-panel');
  if (typeof win?.MutationObserver === 'function') {
    const mo = new win.MutationObserver(syncTab4Cluster);
    if (isoMount) mo.observe(isoMount, { childList: true, subtree: true });
    if (oogPanel) mo.observe(oogPanel, { attributes: true, attributeFilter: ['class'] });
  }
  syncTab4Cluster();

  return { syncTab1Cluster: syncTab4Cluster, syncTab4Cluster };
}
