// @purpose: Popover song ngữ VI/EN khi người dùng bấm chọn bất kỳ tem/biển/seal 3D nào trên container ở /app/ hoặc /academy/
let _popoverEl = null;

function esc(s) {
  return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

export function hideMaritimeTagPopover() {
  if (_popoverEl) _popoverEl.style.display = 'none';
}

function ensurePopoverEl(doc) {
  if (_popoverEl && doc.body.contains(_popoverEl)) return _popoverEl;
  const el = doc.createElement('div');
  el.id = 'maritime-tag-popover';
  el.style.cssText = 'position:fixed;z-index:9999;max-width:280px;display:none;background:rgba(15,23,42,0.96);color:#e2e8f0;border:1px solid #f59e0b;border-radius:10px;padding:10px 12px;font-size:11px;line-height:1.45;box-shadow:0 12px 28px rgba(0,0,0,0.45);backdrop-filter:blur(6px);';
  doc.body.appendChild(el);
  _popoverEl = el;
  return el;
}

export function showMaritimeTagPopover(doc, meta, clientX, clientY, isEn = false) {
  if (!doc || !meta) return;
  const el = ensurePopoverEl(doc);
  const title = isEn ? (meta.name_en || meta.tagId) : (meta.name_vi || meta.name_en || meta.tagId);
  const meaning = isEn ? (meta.meaning_en || '') : (meta.meaning_vi || '');
  const fnDesc = isEn ? (meta.function_en || '') : (meta.function_vi || '');
  const rule = isEn ? (meta.slotDescEn || meta.anchorRule || '') : (meta.slotDescVi || meta.anchorRule || '');
  const imdgBadge = meta.imdg_class
    ? `<span style="background:#b91c1c;color:#fff;padding:1px 6px;border-radius:4px;font-weight:700;font-size:10px;">IMDG ${esc(meta.imdg_class)}${meta.imdg_un ? ` · UN${esc(meta.imdg_un)}` : ''}</span>`
    : `<span style="background:#1e293b;color:#fbbf24;padding:1px 6px;border-radius:4px;font-family:monospace;font-size:10px;">${esc(meta.standard || 'ISO / CSC')}</span>`;

  el.innerHTML = `
    <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:6px;border-bottom:1px solid #334155;padding-bottom:4px;">
      <strong style="color:#fbbf24;font-size:11.5px;">🏷️ ${esc(title)}</strong>
      <button type="button" data-tag-pop-close style="background:none;border:none;color:#94a3b8;cursor:pointer;font-size:15px;line-height:1;">×</button>
    </div>
    <div style="margin-bottom:5px;">${imdgBadge}</div>
    ${meaning ? `<div style="margin-bottom:4px;"><b style="color:#38bdf8;">${isEn ? 'Meaning:' : 'Ý nghĩa:'}</b> ${esc(meaning)}</div>` : ''}
    ${fnDesc ? `<div style="margin-bottom:4px;"><b style="color:#34d399;">${isEn ? 'Safety role:' : 'Chức năng:'}</b> ${esc(fnDesc)}</div>` : ''}
    ${rule ? `<div style="color:#94a3b8;font-size:10px;"><b>${isEn ? 'Position:' : 'Vị trí chuẩn:'}</b> ${esc(rule)}</div>` : ''}
  `;
  const left = Math.min((window?.innerWidth || 1280) - 295, Math.max(12, clientX + 12));
  const top = Math.min((window?.innerHeight || 720) - 180, Math.max(12, clientY + 12));
  el.style.left = `${left}px`;
  el.style.top = `${top}px`;
  el.style.display = 'block';
  el.querySelector('[data-tag-pop-close]')?.addEventListener('click', hideMaritimeTagPopover);
}

export function bindMaritimeTagClickInspector({ THREE, domElement, getCamera, getScene, getIsEn } = {}) {
  if (!THREE || !domElement || domElement.dataset.tagInspectorBound === '1') return () => {};
  domElement.dataset.tagInspectorBound = '1';
  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  let downX = 0, downY = 0;

  const onDown = (e) => { downX = e.clientX; downY = e.clientY; };
  const onUp = (e) => {
    if (Math.hypot(e.clientX - downX, e.clientY - downY) > 6) return;
    const cam = getCamera?.();
    const scene = getScene?.();
    if (!cam || !scene) return;
    const rect = domElement.getBoundingClientRect();
    ndc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    ndc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(ndc, cam);
    const tagMeshes = [];
    scene.traverse((o) => { if (o.isMesh && o.visible && o.userData?.isMaritimeTag) tagMeshes.push(o); });
    if (!tagMeshes.length) return;
    const hits = raycaster.intersectObjects(tagMeshes, false);
    if (hits.length > 0 && hits[0].object?.userData?.tagMeta) {
      showMaritimeTagPopover(domElement.ownerDocument, hits[0].object.userData.tagMeta, e.clientX, e.clientY, Boolean(getIsEn?.()));
    } else {
      hideMaritimeTagPopover();
    }
  };
  domElement.addEventListener('pointerdown', onDown);
  domElement.addEventListener('pointerup', onUp);
  return () => {
    domElement.removeEventListener('pointerdown', onDown);
    domElement.removeEventListener('pointerup', onUp);
    hideMaritimeTagPopover();
  };
}
