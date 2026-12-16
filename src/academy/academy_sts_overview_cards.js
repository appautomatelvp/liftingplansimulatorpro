// @purpose: Hiển thị trực quan 6 dòng Ngáng Cẩu Bờ QC/STS 3D ngay màn hình đầu Cẩm nang + thanh chọn nhanh 6 ảnh trong Tab 3 STS Lab
import { STS_SUITE_SPECS } from '../core/sts/StsSuiteSpecs.js';

export const STS_OVERVIEW_CARDS = Object.freeze([
  { id: 'twin_sts', thumb: '/images/sts-thumbs/twin_sts.png', sizeVi: '20/30/40/45ft · 2×20ft', sizeEn: '20/30/40/45ft · 2×20ft', shortVi: 'Twin-Lift', shortEn: 'Twin-Lift' },
  { id: 'single_sts', thumb: '/images/sts-thumbs/single_sts.png', sizeVi: '20/30/40/45ft Đơn', sizeEn: '20/30/40/45ft Single', shortVi: 'Single-Lift', shortEn: 'Single-Lift' },
  { id: 'tandem_sts', thumb: '/images/sts-thumbs/tandem_sts.png', sizeVi: '2×40ft · 4×20ft', sizeEn: '2×40ft · 4×20ft', shortVi: 'Tandem', shortEn: 'Tandem' },
  { id: 'ohf', thumb: '/images/sts-thumbs/ohf.png', sizeVi: '20/40/45ft · +2.0m', sizeEn: '20/40/45ft · +2.0m', shortVi: 'OHF +2.0m', shortEn: 'OHF +2.0m' },
  { id: 'hook_beam', thumb: '/images/sts-thumbs/hook_beam.png', sizeVi: 'Móc đôi Ramshorn', sizeEn: 'Ramshorn Double Hook', shortVi: 'Dầm Móc', shortEn: 'Hook Beam' },
  { id: 'headblock', thumb: '/images/sts-thumbs/headblock.png', sizeVi: 'Cụm puly 8 cáp', sizeEn: '8-Fall Sheave Block', shortVi: 'Headblock', shortEn: 'Headblock' }
]);

function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function renderStsOverviewSectionHtml(lang = 'vi') {
  const isEn = lang === 'en';
  const cardsHtml = STS_OVERVIEW_CARDS.map((item) => {
    const spec = STS_SUITE_SPECS[item.id];
    const title = isEn ? spec.nameEn : spec.nameVi;
    const sizeTxt = isEn ? item.sizeEn : item.sizeVi;
    return `<button type="button" class="sts-overview-card" data-open-sts-fleet="${esc(item.id)}" aria-label="${esc(title)}">
      <div class="sts-overview-thumb">
        <img src="${esc(item.thumb)}" alt="${esc(title)}" loading="eager" width="640" height="400">
        <span class="sts-overview-pill">${isEn ? '🧊 Open 3D Lab' : '🧊 Mở Lab 3D'}</span>
      </div>
      <h3>${esc(title)}</h3>
      <div class="sts-overview-badges">
        <span>SWL ${spec.swlT}T</span>
        <span>${isEn ? 'Tare' : 'Tự trọng'} ${spec.tareT}T</span>
        <span>${esc(sizeTxt)}</span>
      </div>
    </button>`;
  }).join('');

  return `<div class="sts-overview-band" data-sts-overview-band>
    <div class="sts-overview-head">
      <div>
        <h2>🏗️ ${isEn ? '6 Quay Crane (QC / STS) Spreader Families — Click Any Model to Inspect in 3D' : '6 Dòng Ngáng Cẩu Bờ QC / STS — Bấm Vào Từng Mẫu Để Mở Lab 3D Ngay'}</h2>
        <p>${isEn ? 'Compare SWL, tare weight, and ISO sizing at a glance, then launch the interactive 3D lab pre-loaded with that exact spreader.' : 'Xem trực quan SWL, tự trọng và khổ container ngay từ đầu, bấm vào mẫu bất kỳ để xoay và thao tác 3D tức thì.'}</p>
      </div>
      <button type="button" class="btn btn-primary btn-sm" data-open-sts-fleet="twin_sts">${isEn ? 'Open Full STS 3D Lab →' : 'Mở Phòng Lab STS 3D →'}</button>
    </div>
    <div class="sts-overview-grid">${cardsHtml}</div>
  </div>`;
}

export function renderStsVisualStripHtml(isEn = false) {
  return `<div class="sts-visual-strip" data-sts-visual-strip aria-label="${isEn ? 'Switch 6 STS equipment families' : 'Chuyển nhanh 6 dòng thiết bị STS'}">
    ${STS_OVERVIEW_CARDS.map((item) => {
      const label = isEn ? item.shortEn : item.shortVi;
      return `<button type="button" class="sts-strip-btn" data-sts-fleet="${esc(item.id)}">
        <img src="${esc(item.thumb)}" alt="${esc(label)}" width="76" height="48">
        <span>${esc(label)}</span>
      </button>`;
    }).join('')}
  </div>`;
}

export function renderCargoFamilyFilterBar(ISO_FAMILIES, activeFamily, isEn) {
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
