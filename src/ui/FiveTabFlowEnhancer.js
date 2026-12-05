// @purpose: Tinh gọn Ngăn kéo phải thành 5 Tab chuẩn kỹ sư (gom Site/Mission/Dunnage thành Accordion trong Tab 5 và gộp cụm nút Vách + Có hàng + Bạt sát nhau trong Tab 1)

export function initFiveTabFlowEnhancer(doc = document, win = window) {
  if (!doc) return null;

  // 1. Merge Tab 6 (#drawer-page-site) into Tab 5 (#drawer-page-crane) as clean Accordions
  const cranePage = doc.getElementById('drawer-page-crane');
  const sitePage = doc.getElementById('drawer-page-site');
  if (cranePage && sitePage && !doc.getElementById('tab5-site-accordion')) {
    const accWrap = doc.createElement('div');
    accWrap.id = 'tab5-site-accordion';
    accWrap.className = 'space-y-2 mt-2';

    const missionEl = doc.getElementById('mission-tagline-mount');
    if (missionEl) {
      const dMission = doc.createElement('details');
      dMission.className = 'up-accordion';
      dMission.innerHTML = '<summary>🧭 Hành trình A→B · Dây mồi Tagline &amp; Vật cản</summary>';
      const body = doc.createElement('div');
      body.className = 'up-accordion-body';
      body.appendChild(missionEl);
      dMission.appendChild(body);
      accWrap.appendChild(dMission);
    }

    const dSite = doc.createElement('details');
    dSite.className = 'up-accordion';
    dSite.innerHTML = '<summary>🌍 Đà kê gỗ · Độ dốc nền · Thời tiết &amp; Sàn thử</summary>';
    const siteBody = doc.createElement('div');
    siteBody.className = 'up-accordion-body space-y-2.5';
    while (sitePage.firstChild) siteBody.appendChild(sitePage.firstChild);
    dSite.appendChild(siteBody);
    accWrap.appendChild(dSite);

    cranePage.appendChild(accWrap);
  }

  // 2. Keep Container quick toggles ([Dựng/Gập vách], [Có hàng/Cont rỗng], [Phủ bạt/Kèo nóc]) tightly clustered
  const syncTab1Cluster = () => {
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

    const variantGroup = isoMount.querySelector('[data-iso-variant-group]');
    if (variantGroup && variantGroup.parentElement !== cluster) {
      cluster.prepend(variantGroup);
    }
    if (!oogPanel.classList.contains('hidden')) {
      cluster.classList.remove('hidden');
      if (btnCargo.parentElement !== cluster) cluster.appendChild(btnCargo);
      if (btnTarp && btnTarp.parentElement !== cluster) cluster.appendChild(btnTarp);
    } else if (!variantGroup) {
      cluster.classList.add('hidden');
    }
  };

  const isoMount = doc.getElementById('iso-container-31-mount');
  const oogPanel = doc.getElementById('oog-cargo-panel');
  if (typeof win.MutationObserver === 'function') {
    const mo = new win.MutationObserver(syncTab1Cluster);
    if (isoMount) mo.observe(isoMount, { childList: true, subtree: true });
    if (oogPanel) mo.observe(oogPanel, { attributes: true, attributeFilter: ['class'] });
  }
  syncTab1Cluster();

  return { syncTab1Cluster };
}
