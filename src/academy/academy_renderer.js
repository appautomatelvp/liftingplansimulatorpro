// @purpose: Bộ dựng giao diện tương tác cho Cẩm Nang Học Thuật 2D Công Khai (chuyển 3 tab, tìm kiếm tức thì, sơ đồ SVG & nút vào Xưởng 3D)
import { GEAR_ANATOMY_ITEMS } from './gear_anatomy_data.js';
import { CARGO_STANDARDS_ITEMS } from './cargo_standards_data.js';
import { GLOSSARY_ITEMS } from './glossary_data.js';
import { renderAcademyDiagramSvg } from './academy_svg_diagrams.js';
import { buildLaunch3dUrl } from '../seo/mini_tools_engine.js';
import { renderDisclaimerHtml } from '../core/EngineeringDisclaimer.js';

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
  return `<article class="academy-card" data-academy-id="${esc(item.id)}">
    <div class="academy-card-head">
      <span class="academy-badge">${esc(item.badge)}</span>
    </div>
    <h3>${esc(item.title[lang])}</h3>
    <div class="academy-svg">${renderAcademyDiagramSvg(item.diagramId)}</div>
    <div class="academy-formula">${esc(item.dims)} · ${esc(item.tareMax)}</div>
    <p class="academy-block"><b>${isEn ? 'Rigging Principle:' : 'Nguyên lý cẩu:'}</b> ${esc(item.liftingRule[lang])}</p>
    <p class="academy-inspect"><b>${isEn ? 'Dunnage & Support:' : 'Đà kê & Chằng buộc:'}</b> ${esc(item.dunnageRule[lang])}</p>
    <div class="academy-card-foot">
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

export function filterAcademyItems(tab, query, lang = 'vi') {
  const q = String(query || '').trim().toLowerCase();
  const list = tab === 'cargo'
    ? CARGO_STANDARDS_ITEMS
    : (tab === 'glossary' ? GLOSSARY_ITEMS : GEAR_ANATOMY_ITEMS);
  if (!q) return list;
  return list.filter((item) => JSON.stringify(item).toLowerCase().includes(q));
}

export function mountAcademyHub(rootEl, lang = 'vi') {
  if (!rootEl) return;
  const isEn = lang === 'en';
  let activeTab = 'gear';
  let searchQuery = '';

  const gridEl = rootEl.querySelector('[data-academy-grid]');
  const countEl = rootEl.querySelector('[data-academy-count]');
  const searchEl = rootEl.querySelector('[data-academy-search]');
  const disclaimerEl = rootEl.querySelector('[data-academy-disclaimer]');
  const tabBtns = Array.from(rootEl.querySelectorAll('[data-academy-tab]'));

  if (disclaimerEl) disclaimerEl.innerHTML = renderDisclaimerHtml(lang);

  const render = () => {
    const items = filterAcademyItems(activeTab, searchQuery, lang);
    if (countEl) {
      countEl.textContent = isEn
        ? `Showing ${items.length} reference modules`
        : `Đang hiển thị ${items.length} bài học tham chiếu`;
    }
    if (!gridEl) return;
    if (!items.length) {
      gridEl.innerHTML = `<div class="academy-empty">${
        isEn
          ? 'No matching rigging topic found. Try searching "spreader", "CoG", "shackle", or "container".'
          : 'Không tìm thấy mục phù hợp. Hãy thử tìm "spreader", "CoG", "ma ní", "xích" hoặc "container".'
      }</div>`;
      return;
    }
    const renderer = activeTab === 'cargo'
      ? renderCargoCardHtml
      : (activeTab === 'glossary' ? renderGlossaryCardHtml : renderGearCardHtml);
    gridEl.innerHTML = items.map((it) => renderer(it, lang)).join('');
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

  render();
}

if (typeof document !== 'undefined') {
  const root = document.querySelector('[data-academy-root]');
  if (root) {
    const lang = root.dataset.academyLang === 'en' ? 'en' : 'vi';
    mountAcademyHub(root, lang);
  }
}
