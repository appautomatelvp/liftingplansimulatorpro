// @purpose: Giao diện Interactive Anatomy Inspector (Hover 30Hz né Bounding Box >=36px + SVG Leader Line + Giải mã Mod-11 + Đổi tem/Seal động + ISO Callout) cho /academy/ & /app/
import '../styles/iso_anatomy_inspector.css';
import { getAnatomyHotspotById } from '../core/ContainerAnatomyCatalog.js';
import { mountAnatomyHotspots } from '../graphics/ContainerAnatomyHotspots.js';

const IMDG_QUICK_SWAPS = [
  { id: 'imdg_3_flammable_liquid', vi: 'Class 3 (Cháy)', en: 'Class 3 Flammable' },
  { id: 'imdg_8_corrosive', vi: 'Class 8 (Ăn mòn)', en: 'Class 8 Corrosive' },
  { id: 'imdg_2_1_flammable_gas', vi: 'Class 2.1 (Khí cháy)', en: 'Class 2.1 Gas' },
  { id: 'imdg_5_2_organic_peroxide', vi: 'Class 5.2 (UN 3105)', en: 'Class 5.2 (UN 3105)' },
  { id: 'imdg_9_miscellaneous', vi: 'Class 9 (UN 3082)', en: 'Class 9 Misc' },
  { id: null, vi: 'Gỡ tem', en: 'Clear' }
];

const SEAL_QUICK_MODES = [
  { id: 'handle_hasp', vi: '#1 Tai tay cầm Rod #3', en: '#1 Rod #3 Hasp' },
  { id: 'cam_eyelet', vi: '#2 Lỗ cam đáy TIR', en: '#2 TIR Cam Eyelet' },
  { id: 'both', vi: 'Cả 2 vị trí', en: 'Both Points' },
  { id: 'none', vi: 'Tắt Seal', en: 'No Seal' }
];

/** Positions the Anatomy Hover Card strictly outside the highlighted 2D bounding box (>= 36 px gap, clamped in viewport). */
export function computeNonOverlappingCardPosition({
  anchorPt = { x: 400, y: 300 }, hotspotBox = null,
  viewportW = 1280, viewportH = 720, cardW = 330, cardH = 260, minGap = 36
} = {}) {
  const hb = hotspotBox || { left: anchorPt.x - 28, right: anchorPt.x + 28, top: anchorPt.y - 24, bottom: anchorPt.y + 24 };
  const clampX = (x) => Math.max(12, Math.min(viewportW - cardW - 12, x));
  const clampY = (y) => Math.max(56, Math.min(viewportH - cardH - 12, y));
  const preferLeft = anchorPt.x > viewportW * 0.52;

  const candLeft = hb.left - cardW - minGap;
  const candRight = hb.right + minGap;
  const candBelow = hb.bottom + minGap;
  const candAbove = hb.top - cardH - minGap;

  let left, top;
  if (preferLeft && candLeft >= 12) {
    left = candLeft; top = clampY(anchorPt.y - cardH * 0.35);
  } else if (!preferLeft && candRight + cardW <= viewportW - 12) {
    left = candRight; top = clampY(anchorPt.y - cardH * 0.35);
  } else if (candLeft >= 12) {
    left = candLeft; top = clampY(anchorPt.y - cardH * 0.35);
  } else if (candBelow + cardH <= viewportH - 12) {
    left = clampX(anchorPt.x - cardW * 0.5); top = candBelow;
  } else if (candAbove >= 56) {
    left = clampX(anchorPt.x - cardW * 0.5); top = candAbove;
  } else {
    left = clampX(preferLeft ? 16 : viewportW - cardW - 16);
    top = clampY(hb.bottom + minGap);
  }
  return { left: Math.round(left), top: Math.round(top) };
}

function buildLiveDecodeHtml(hotspotId, profile, isEn) {
  if (!profile) return '';
  const { id, sizeType, ratings } = profile;
  if (hotspotId === 'iso_owner_code' || hotspotId === 'iso_category_id' || hotspotId === 'iso_serial_number' || hotspotId === 'iso_check_digit') {
    const segs = `<span class="iso-anat-seg iso-anat-seg-owner">${id.ownerCode}</span><span class="iso-anat-seg iso-anat-seg-cat">${id.categoryId}</span><span class="iso-anat-seg iso-anat-seg-ser">${id.serialNumber}</span><span class="iso-anat-seg iso-anat-seg-chk">${id.checkDigit}</span>`;
    const modLine = isEn
      ? `Mod-11: Σ(vᵢ·2ⁱ) = ${id.mod11.sum} → ${id.mod11.sum} mod 11 = ${id.mod11.remainder} ⇒ [${id.checkDigit}]`
      : `Công thức Mod-11: Σ(vᵢ·2ⁱ) = ${id.mod11.sum} → chia 11 dư ${id.mod11.remainder} ⇒ [${id.checkDigit}]`;
    const sub = hotspotId === 'iso_category_id' ? (isEn ? id.categoryEn : id.categoryVi) : modLine;
    return `<div class="iso-anat-live"><div>${segs}</div><div style="margin-top:4px;opacity:0.9;">${sub}</div></div>`;
  }
  if (hotspotId === 'iso_size_type_code') {
    return `<div class="iso-anat-live"><strong>${sizeType.isoCode}</strong><br>• ${sizeType.lengthChar} = ${isEn ? sizeType.lengthEn : sizeType.lengthVi}<br>• ${sizeType.heightWidthChar} = ${isEn ? sizeType.heightWidthEn : sizeType.heightWidthVi}<br>• ${sizeType.typeGroupCode} = ${isEn ? sizeType.typeGroupEn : sizeType.typeGroupVi}</div>`;
  }
  if (hotspotId === 'weight_max_gross' || hotspotId === 'weight_tare' || hotspotId === 'weight_payload' || hotspotId === 'volume_cu_cap') {
    const map = {
      weight_max_gross: `MAX. GROSS: ${ratings.maxGrossKg.toLocaleString()} KG / ${ratings.maxGrossLb.toLocaleString()} LB`,
      weight_tare: `TARE: ${ratings.tareKg.toLocaleString()} KG / ${ratings.tareLb.toLocaleString()} LB`,
      weight_payload: `PAYLOAD: ${ratings.payloadKg.toLocaleString()} KG / ${ratings.payloadLb.toLocaleString()} LB (= ${ratings.maxGrossKg.toLocaleString()} - ${ratings.tareKg.toLocaleString()})`,
      volume_cu_cap: `CU. CAP.: ${ratings.cubeM3.toFixed(1)} m³ / ${ratings.cubeFt3.toLocaleString()} ft³`
    };
    return `<div class="iso-anat-live">${map[hotspotId]}</div>`;
  }
  return '';
}

export function createContainerAnatomyInspector({
  THREE, domElement, getCamera, getSurfaceRoot, getSpec, getDims,
  verticalOrigin = 'bottom', getIsEn = () => false, getIsBusy = () => false,
  defaultHoverEnabled = true, exposeGlobal = true
} = {}) {
  let hoverEnabled = defaultHoverEnabled, calloutEnabled = false, mounted = null;
  let activeId = null, pinnedId = null, lastRayMs = 0, lastAnchor = { x: 240, y: 240 };

  const layer = document.createElement('div');
  layer.className = 'iso-anat-layer';
  layer.innerHTML = '<svg class="iso-anat-svg"></svg><div class="iso-anat-callouts"></div><div class="iso-anat-card" style="display:none;"></div>';
  document.body.appendChild(layer);

  const svgEl = layer.querySelector('.iso-anat-svg');
  const calloutsEl = layer.querySelector('.iso-anat-callouts');
  const cardEl = layer.querySelector('.iso-anat-card');
  const raycaster = new THREE.Raycaster(), ndc = new THREE.Vector2();

  const rebuildHotspots = () => {
    const root = getSurfaceRoot?.(), spec = getSpec?.();
    if (!root || !spec) { mounted?.dispose?.(); mounted = null; return; }
    const d = getDims?.() || spec.ext || {};
    mounted = mountAnatomyHotspots({ THREE, surfaceRoot: root, spec, L: d.L, W: d.W, H: d.H, verticalOrigin });
    renderCallouts();
  };

  function buildSwapControlsHtml(hotspotId, isEn) {
    if (hotspotId === 'imdg_placard_and_marks') {
      const btns = IMDG_QUICK_SWAPS.map((s) => `<button type="button" class="iso-anat-btn" data-swap-imdg="${s.id ?? '__NONE__'}">${isEn ? s.en : s.vi}</button>`).join('');
      return `<div class="iso-anat-swaps"><div style="width:100%;font-size:10.5px;font-weight:700;opacity:0.85;">${isEn ? 'Swap 4-Side IMDG Placard:' : 'Đổi nhanh biển IMDG (đủ 4 mặt):'}</div>${btns}</div>`;
    }
    if (hotspotId === 'seal_points_iso17712') {
      const btns = SEAL_QUICK_MODES.map((s) => `<button type="button" class="iso-anat-btn" data-swap-seal="${s.id}">${isEn ? s.en : s.vi}</button>`).join('');
      return `<div class="iso-anat-swaps"><div style="width:100%;font-size:10.5px;font-weight:700;opacity:0.85;">${isEn ? 'ISO 17712 / TIR Seal Point:' : 'Chọn vị trí bấm Chì (Rod #3):'}</div>${btns}</div>`;
    }
    return '';
  }

  const renderCard = (hotspotId, anchorPt, pinned = false) => {
    const item = hotspotId ? getAnatomyHotspotById(hotspotId) : null;
    if (!item || (!hoverEnabled && !pinned && !calloutEnabled)) {
      cardEl.style.display = 'none'; svgEl.innerHTML = ''; return;
    }
    const isEn = Boolean(getIsEn?.());
    const liveHtml = buildLiveDecodeHtml(hotspotId, mounted?.profile, isEn);
    const swapHtml = pinned && item.swappable ? buildSwapControlsHtml(hotspotId, isEn) : '';
    const pinHint = pinned
      ? '<button type="button" class="iso-anat-btn" data-anat-close style="padding:2px 6px;">✕</button>'
      : `<span class="iso-anat-std">${item.standard}</span>`;

    cardEl.className = `iso-anat-card${pinned ? ' is-pinned' : ''}`;
    cardEl.innerHTML = `
      <div class="iso-anat-head"><div class="iso-anat-title">${isEn ? item.title_en : item.title_vi}</div>${pinHint}</div>
      ${pinned ? `<div style="margin-bottom:4px;"><span class="iso-anat-std">${item.standard}</span></div>` : ''}
      ${liveHtml}
      <div>${isEn ? item.meaning_en : item.meaning_vi}</div>
      <div class="iso-anat-meta"><strong>${isEn ? 'Spec:' : 'Quy cách:'}</strong> ${item.specSizeMm}<br><strong>${isEn ? 'Placement:' : 'Vị trí:'}</strong> ${isEn ? item.placementRule_en : item.placementRule_vi}</div>
      ${swapHtml}`;

    const cardW = 330, cardH = pinned ? 310 : 250;
    const pos = computeNonOverlappingCardPosition({
      anchorPt,
      hotspotBox: { left: anchorPt.x - 32, right: anchorPt.x + 32, top: anchorPt.y - 26, bottom: anchorPt.y + 26 },
      viewportW: window.innerWidth, viewportH: window.innerHeight, cardW, cardH, minGap: 36
    });
    cardEl.style.left = `${pos.left}px`;
    cardEl.style.top = `${pos.top}px`;
    cardEl.style.display = 'block';

    const lineX2 = pos.left > anchorPt.x ? pos.left : pos.left + cardW;
    const lineY2 = pos.top + 28;
    const stroke = pinned ? '#38bdf8' : '#f59e0b';
    svgEl.innerHTML = `<line x1="${anchorPt.x}" y1="${anchorPt.y}" x2="${lineX2}" y2="${lineY2}" stroke="${stroke}" stroke-width="2" stroke-dasharray="4 3"/><circle cx="${anchorPt.x}" cy="${anchorPt.y}" r="4.5" fill="${stroke}"/>`;

    if (pinned) {
      cardEl.querySelector('[data-anat-close]')?.addEventListener('click', () => { pinnedId = null; activeId = null; mounted?.setHighlight(null); renderCard(null); });
      cardEl.querySelectorAll('[data-swap-imdg]').forEach((b) => b.addEventListener('click', () => {
        const v = b.getAttribute('data-swap-imdg');
        getSurfaceRoot?.()?.userData?.maritimeSwapApi?.swapImdgPlacard?.(v === '__NONE__' ? null : v);
      }));
      cardEl.querySelectorAll('[data-swap-seal]').forEach((b) => b.addEventListener('click', () => {
        getSurfaceRoot?.()?.userData?.maritimeSwapApi?.setSealMode?.(b.getAttribute('data-swap-seal'));
      }));
    }
  };

  const renderCallouts = () => {
    calloutsEl.innerHTML = '';
    if (!calloutEnabled || !mounted?.hotspots?.length || !domElement) return;
    const cam = getCamera?.(); if (!cam) return;
    const rect = domElement.getBoundingClientRect(), isEn = Boolean(getIsEn?.()), seen = new Set();
    for (const h of mounted.hotspots) {
      if (seen.has(h.id)) continue;
      const proj = mounted.projectHotspotToScreen(h, cam, rect);
      if (!proj.visible) continue;
      seen.add(h.id);
      const tag = document.createElement('button');
      tag.type = 'button'; tag.className = 'iso-anat-callout-tag'; tag.setAttribute('data-callout-id', h.id);
      tag.style.left = `${Math.round(proj.x)}px`; tag.style.top = `${Math.round(proj.y)}px`;
      tag.textContent = isEn ? h.catalog.shortLabel_en : h.catalog.shortLabel_vi;
      tag.addEventListener('click', (ev) => {
        ev.stopPropagation(); pinnedId = h.id; activeId = h.id; lastAnchor = { x: proj.x, y: proj.y };
        mounted.setHighlight(h.id, true); renderCard(h.id, lastAnchor, true);
      });
      calloutsEl.appendChild(tag);
    }
  };

  const raycastHit = (ev) => {
    if (!domElement || !mounted?.hotspots?.length) return null;
    const cam = getCamera?.(); if (!cam) return null;
    const rect = domElement.getBoundingClientRect();
    if (rect.width < 10 || rect.height < 10) return null;
    ndc.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
    ndc.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(ndc, cam);
    const hits = raycaster.intersectObjects(mounted.hotspots.map((h) => h.mesh), false);
    return hits.length ? { hotspotId: hits[0].object.userData.hotspotId, x: ev.clientX, y: ev.clientY } : null;
  };

  const onPointerMove = (ev) => {
    if (!hoverEnabled || pinnedId || getIsBusy?.()) return;
    const now = performance.now(); if (now - lastRayMs < 33) return; lastRayMs = now;
    const hit = raycastHit(ev);
    if (!hit) { if (activeId) { activeId = null; mounted?.setHighlight(null); renderCard(null); } return; }
    activeId = hit.hotspotId; lastAnchor = { x: hit.x, y: hit.y };
    mounted?.setHighlight(activeId, false); renderCard(activeId, lastAnchor, false);
  };
  const onClick = (ev) => {
    if ((!hoverEnabled && !calloutEnabled) || getIsBusy?.()) return;
    const hit = raycastHit(ev);
    if (!hit) { if (pinnedId) { pinnedId = null; activeId = null; mounted?.setHighlight(null); renderCard(null); } return; }
    pinnedId = hit.hotspotId; activeId = hit.hotspotId; lastAnchor = { x: hit.x, y: hit.y };
    mounted?.setHighlight(pinnedId, true); renderCard(pinnedId, lastAnchor, true);
  };

  domElement?.addEventListener('pointermove', onPointerMove);
  domElement?.addEventListener('click', onClick);

  const api = {
    rebuildHotspots, renderCallouts,
    setHoverEnabled: (on) => { hoverEnabled = Boolean(on); if (!hoverEnabled && !pinnedId) { activeId = null; mounted?.setHighlight(null); renderCard(null); } },
    setCalloutEnabled: (on) => { calloutEnabled = Boolean(on); renderCallouts(); },
    isHoverEnabled: () => hoverEnabled, isCalloutEnabled: () => calloutEnabled,
    inspectHotspotById: (id, { pin = false } = {}) => {
      if (!mounted) rebuildHotspots();
      const entry = mounted?.hotspots?.find((h) => h.id === id);
      const rect = domElement?.getBoundingClientRect?.() || { left: 0, top: 0, width: 1280, height: 720 };
      const proj = entry ? mounted.projectHotspotToScreen(entry, getCamera?.(), rect) : { x: rect.left + rect.width * 0.45, y: rect.top + rect.height * 0.45 };
      lastAnchor = { x: proj.x || rect.left + 320, y: proj.y || rect.top + 260 };
      activeId = id; pinnedId = pin ? id : null;
      mounted?.setHighlight(id, pin); renderCard(id, lastAnchor, pin);
      return getAnatomyHotspotById(id);
    },
    getActiveHotspotId: () => activeId,
    dispose: () => { domElement?.removeEventListener('pointermove', onPointerMove); domElement?.removeEventListener('click', onClick); mounted?.dispose?.(); layer.remove(); }
  };
  if (exposeGlobal && typeof window !== 'undefined') window.__SAFELIFT_ANATOMY_INSPECTOR__ = api;
  return api;
}
