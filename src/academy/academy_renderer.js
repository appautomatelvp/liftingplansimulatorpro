// @purpose: Bộ dựng giao diện tương tác cho Cẩm Nang Học Thuật 2D/3D Công Khai (4 tab gồm Tab 3 Ngáng QC/STS 3D Lazy-Load, 10 Họ Container ISO + Hàng Dự Án, tìm kiếm tức thì & mở /app/)
import { ISO_FAMILIES, ISO_CONTAINER_CATALOG } from '../core/IsoContainerCatalog.js';
import { GEAR_ANATOMY_ITEMS } from './gear_anatomy_data.js';
import { CARGO_STANDARDS_ITEMS } from './cargo_standards_data.js';
import { GLOSSARY_ITEMS } from './glossary_data.js';
import { renderAcademyDiagramSvg } from './academy_svg_diagrams.js';
import { buildLaunch3dUrl } from '../seo/mini_tools_engine.js';
import { renderDisclaimerHtml } from '../core/EngineeringDisclaimer.js';

export function resolveCargoFamilyId(item) {
  if (!item?.isoCode) return 'project';
  return ISO_CONTAINER_CATALOG[item.isoCode]?.category || 'dry';
}

function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function renderGearCardHtml(item, lang = 'vi') {
  const isEn = lang === 'en';
  const url = buildLaunch3dUrl(item.launchParams);
  return `<article class="academy-card" data-academy-id="${esc(item.id)}">
    <div class="academy-card-head">
      <span class="academy-badge">${esc(item.category[lang])}</span>
      <span class="academy-sf">SF ${esc(item.sf)}</span>
    </div>
    <h3>${esc(item.title[lang])}</h3>
    <div class="academy-svg">${renderAcademyDiagramSvg(item.diagramId)}</div>
    <p class="academy-block"><b>${isEn ? 'Anatomy:' : 'Cấu tạo:'}</b> ${esc(item.anatomy[lang])}</p>
    <p class="academy-block"><b>${isEn ? 'Mechanics:' : 'Nguyên lý chịu lực:'}</b> ${esc(item.mechanics[lang])}</p>
    <p class="academy-inspect"><b>${isEn ? 'Inspection & Rejection:' : 'Kiểm định & Loại bỏ:'}</b> ${esc(item.inspection[lang])}</p>
    <div class="academy-card-foot">
      <a class="btn btn-primary btn-sm" href="${esc(url)}">${isEn ? 'Practice in 3D Studio →' : 'Thực hành trong Xưởng 3D →'}</a>
    </div>
  </article>`;
}

export function renderCargoCardHtml(item, lang = 'vi') {
  const isEn = lang === 'en';
  const url = buildLaunch3dUrl(item.launchParams);
  const projectCargoId = !item.isoCode ? (item.launchParams?.cargo || item.id) : null;
  const triggerAttr = item.isoCode
    ? `data-open-academy-3d="${esc(item.isoCode)}"`
    : `data-open-project-3d="${esc(projectCargoId)}"`;
  const thumbSrc = item.thumb ? `/images/cargo-thumbs/${item.thumb}` : '';
  const visualHtml = thumbSrc
    ? `<div class="academy-thumb-wrap" ${triggerAttr} title="${isEn ? 'Click to orbit & configure 3D model' : 'Bấm vào hình để xoay 3D & chỉnh thông số'}">
        <img class="academy-thumb-img" src="${esc(thumbSrc)}" alt="${esc(item.title[lang])}" loading="lazy" width="480" height="300">
        <span class="academy-thumb-pill">${isEn ? '🧊 Click to Orbit 3D' : '🧊 Bấm để xoay 3D'}</span>
      </div>`
    : `<div class="academy-svg" ${triggerAttr} style="cursor:pointer;">${renderAcademyDiagramSvg(item.diagramId)}</div>`;
  const inspectBtn = `<button type="button" class="btn btn-sm" ${triggerAttr} style="background:#1e293b;color:#f5c518;border:1px solid rgba(245,197,24,.45);cursor:pointer;">🧊 ${isEn ? 'Orbit 3D & Specs' : 'Xoay 3D & Thông số'}</button>`;
  return `<article class="academy-card" data-academy-id="${esc(item.id)}">
    <div class="academy-card-head">
      <span class="academy-badge">${esc(item.badge)}</span>
    </div>
    <h3>${esc(item.title[lang])}</h3>
    ${visualHtml}
    <div class="academy-formula">${esc(item.dims)} · ${esc(item.tareMax)}</div>
    <p class="academy-block"><b>${isEn ? 'Rigging Principle:' : 'Nguyên lý cẩu:'}</b> ${esc(item.liftingRule[lang])}</p>
    <p class="academy-inspect"><b>${isEn ? 'Dunnage & Support:' : 'Đà kê & Chằng buộc:'}</b> ${esc(item.dunnageRule[lang])}</p>
    <div class="academy-card-foot" style="display:flex;gap:8px;flex-wrap:wrap;">
      ${inspectBtn}
      <a class="btn btn-primary btn-sm" href="${esc(url)}">${isEn ? 'Simulate Cargo in 3D →' : 'Mô phỏng kiện này trên 3D →'}</a>
    </div>
  </article>`;
}

export function renderGlossaryCardHtml(item, lang = 'vi') {
  const isEn = lang === 'en';
  const url = buildLaunch3dUrl(item.launchParams);
  return `<article class="academy-card" data-academy-id="${esc(item.id)}">
    <div class="academy-card-head">
      <span class="academy-badge">${isEn ? 'VISUAL GLOSSARY' : 'TỪ ĐIỂN TRỰC QUAN'}</span>
    </div>
    <h3>${esc(item.term[lang])}</h3>
    <div class="academy-svg">${renderAcademyDiagramSvg(item.diagramId)}</div>
    <div class="academy-formula">${esc(item.formula)}</div>
    <p class="academy-block">${esc(item.summary[lang])}</p>
    <div class="academy-card-foot">
      <a class="btn btn-primary btn-sm" href="${esc(url)}">${isEn ? 'Open Related 3D Scene →' : 'Mở tình huống 3D minh họa →'}</a>
    </div>
  </article>`;
}

export function filterAcademyItems(tab, query, lang = 'vi', cargoFamily = 'all') {
  const q = String(query || '').trim().toLowerCase();
  let list = tab === 'cargo'
    ? CARGO_STANDARDS_ITEMS
    : (tab === 'glossary' ? GLOSSARY_ITEMS : GEAR_ANATOMY_ITEMS);
  if (tab === 'cargo' && cargoFamily && cargoFamily !== 'all') {
    list = list.filter((it) => resolveCargoFamilyId(it) === cargoFamily);
  }
  if (!q) return list;
  return list.filter((item) => JSON.stringify(item).toLowerCase().includes(q));
}

function renderCargoFamilyFilterBar(activeFamily, isEn) {
  const pills = [
    { id: 'all', icon: '🗂️', label: isEn ? 'All (23)' : 'Tất cả (23)' },
    ...ISO_FAMILIES.map((f) => ({
      id: f.id, icon: f.icon, label: `${isEn ? f.labelEn : f.labelVi} (${f.codes.length})`
    })),
    { id: 'project', icon: '⚡', label: isEn ? 'Project Cargo (8)' : 'Hàng Dự Án (8)' }
  ];
  const btns = pills.map((p) => {
    const on = p.id === activeFamily;
    const style = on
      ? 'padding:6px 10px;border-radius:8px;font-size:12px;font-weight:700;cursor:pointer;background:#f5c518;color:#0f172a;border:1px solid #fde047;'
      : 'padding:6px 10px;border-radius:8px;font-size:12px;font-weight:600;cursor:pointer;background:#0f172a;color:#cbd5e1;border:1px solid #334155;';
    return `<button type="button" data-academy-cargo-family="${p.id}" style="${style}">${p.icon} ${esc(p.label)}</button>`;
  }).join('');
  return `<div data-academy-cargo-filter style="grid-column:1/-1;display:flex;flex-wrap:wrap;gap:6px;margin-bottom:4px;padding:10px;border-radius:12px;background:rgba(15,23,42,.75);border:1px solid rgba(148,163,184,.2);">${btns}</div>`;
}

export function mountAcademyHub(rootEl, lang = 'vi') {
  if (!rootEl) return;
  const isEn = lang === 'en';
  let activeTab = 'gear';
  let searchQuery = '';
  let activeCargoFamily = 'all';
  let stsLabHandle = null;
  let stsLabToken = 0;

  const gridEl = rootEl.querySelector('[data-academy-grid]');
  const countEl = rootEl.querySelector('[data-academy-count]');
  const searchEl = rootEl.querySelector('[data-academy-search]');
  const disclaimerEl = rootEl.querySelector('[data-academy-disclaimer]');
  const tabBtns = Array.from(rootEl.querySelectorAll('[data-academy-tab]'));

  if (disclaimerEl) disclaimerEl.innerHTML = renderDisclaimerHtml(lang);

  const destroyStsLab = () => {
    stsLabToken += 1;
    if (!stsLabHandle) return;
    try { stsLabHandle.destroy?.(); } catch (err) { console.error('❌ [ACADEMY - destroyStsLab]:', err); }
    stsLabHandle = null;
  };
  const render = () => {
    if (activeTab === 'sts') {
      if (countEl) countEl.textContent = isEn ? 'Interactive 3D QC/STS Spreader Lab (ISO 668 / 1161)' : 'Phòng thí nghiệm Ngáng QC/STS 3D (ISO 668 / 1161)';
      if (!gridEl) return;
      destroyStsLab();
      const myToken = stsLabToken;
      gridEl.innerHTML = `<div class="academy-empty">${isEn ? 'Loading 3D STS Spreader Lab...' : 'Đang nạp mô phỏng 3D Ngáng QC/STS...'}</div>`;
      import('./academy_sts_lab.js').then(({ mountAcademyStsLab }) => {
        if (myToken === stsLabToken && activeTab === 'sts') stsLabHandle = mountAcademyStsLab(gridEl, lang);
      }).catch((err) => {
        console.error('❌ [ACADEMY - mountAcademyStsLab]:', err);
        if (myToken === stsLabToken) gridEl.innerHTML = `<div class="academy-empty">${isEn ? 'Could not initialize 3D STS Lab.' : 'Không thể khởi tạo 3D Ngáng STS.'}</div>`;
      });
      return;
    }
    destroyStsLab();
    const items = filterAcademyItems(activeTab, searchQuery, lang, activeCargoFamily);
    if (countEl) {
      countEl.textContent = isEn
        ? `Showing ${items.length} reference modules`
        : `Đang hiển thị ${items.length} bài học tham chiếu`;
    }
    if (!gridEl) return;
    const filterBar = activeTab === 'cargo' ? renderCargoFamilyFilterBar(activeCargoFamily, isEn) : '';
    if (!items.length) {
      gridEl.innerHTML = `${filterBar}<div class="academy-empty">${
        isEn
          ? 'No matching rigging topic found. Try searching "spreader", "CoG", "shackle", or "container".'
          : 'Không tìm thấy mục phù hợp. Hãy thử tìm "spreader", "CoG", "ma ní", "xích" hoặc "container".'
      }</div>`;
      return;
    }
    if (activeTab === 'cargo' && activeCargoFamily === 'all' && !searchQuery.trim()) {
      const isoItems = items.filter((it) => Boolean(it.isoCode));
      const projItems = items.filter((it) => !it.isoCode);
      const secStyle = 'grid-column:1/-1;font-size:14px;font-weight:800;color:#fbbf24;padding:8px 12px;border-radius:10px;background:rgba(245,197,24,.08);border:1px solid rgba(245,197,24,.3);margin-top:4px;';
      gridEl.innerHTML = `${filterBar}
        <div style="${secStyle}">📦 ${isEn ? '1.1A ISO 668 Containers — 10 Families · 35 Codes · 46 GLB Models' : '1.1A Hệ Container ISO — 10 Họ · 35 Mã ISO · 46 Mẫu 3D'}</div>
        ${isoItems.map((it) => renderCargoCardHtml(it, lang)).join('')}
        <div style="${secStyle}margin-top:14px;">⚡ ${isEn ? '1.1B Project Cargo & Heavy Machinery (8 Interactive 3D Models)' : '1.1B Hàng Dự Án & Cơ Giới (8 Khối 3D Tương Tác)'}</div>
        ${projItems.map((it) => renderCargoCardHtml(it, lang)).join('')}`;
      return;
    }
    const renderer = activeTab === 'cargo'
      ? renderCargoCardHtml
      : (activeTab === 'glossary' ? renderGlossaryCardHtml : renderGearCardHtml);
    gridEl.innerHTML = `${filterBar}${items.map((it) => renderer(it, lang)).join('')}`;
  };

  tabBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      activeTab = btn.dataset.academyTab || 'gear';
      tabBtns.forEach((b) => {
        const on = b === btn;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-selected', on ? 'true' : 'false');
      });
      render();
    });
  });

  if (searchEl) {
    searchEl.addEventListener('input', (e) => {
      searchQuery = e.target.value || '';
      render();
    });
  }

  if (gridEl) {
    gridEl.addEventListener('click', async (e) => {
      const famBtn = e.target?.closest?.('[data-academy-cargo-family]');
      if (famBtn) {
        activeCargoFamily = famBtn.getAttribute('data-academy-cargo-family') || 'all';
        render();
        return;
      }
      const isoTrigger = e.target?.closest?.('[data-open-academy-3d]');
      const projTrigger = e.target?.closest?.('[data-open-project-3d]');
      if (!isoTrigger && !projTrigger) return;
      const isoCode = isoTrigger?.getAttribute('data-open-academy-3d') || null;
      const projectCargoId = projTrigger?.getAttribute('data-open-project-3d') || null;
      try {
        // On-Demand lazy dynamic import: 0 KB WebGL/Three.js loaded until user clicks!
        const { openAcademy3dViewer } = await import('./academy_3d_viewer.js');
        await openAcademy3dViewer({ isoCode, projectCargoId, lang });
      } catch (err) {
        console.error('❌ [ACADEMY - openAcademy3dViewer]: không mở được trình xem 3D', err);
      }
    });
  }

  render();
}

if (typeof document !== 'undefined') {
  const root = document.querySelector('[data-academy-root]');
  if (root) {
    const lang = root.dataset.academyLang === 'en' ? 'en' : 'vi';
    mountAcademyHub(root, lang);
  }
}
