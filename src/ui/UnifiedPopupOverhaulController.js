// @purpose: Điều phối giao diện thống nhất cho Modal Thư viện 3D (Split-Pane <=840px, góc xoay nhanh Preview 4:3, ResizeObserver và gợi ý phân loại Kiện hàng vs Phụ kiện treo)

const HARDWARE_RE = /(shackle|ma[_\s-]?n[ií]|hook|m[oó]c|sling|chain|x[ií]ch|hoist|pa[_\s-]?l[aă]ng|turnbuckle|t[aă]ng\s*[dđ][oơ]|master[_\s-]?link|thimble|clamp|padeye)/i;
const BEAM_RE = /(spreader|lifting[_\s-]?beam|h[_\s-]?beam|ohf|over[_\s-]?height|ng[aá]ng|d[aầ]m)/i;

export function detectSuggestedAssetRole(nameOrFile = '') {
  const s = String(nameOrFile || '').trim();
  if (!s) return null;
  if (HARDWARE_RE.test(s)) {
    return {
      category: 'hardware',
      vi: '💡 Gợi ý: Tên file giống Phụ kiện treo (Ma ní / Móc / Pa-lăng) — nên để nhóm Dụng cụ nâng hạ thay vì Kiện hàng lớn.',
      en: '💡 Tip: File looks like Rigging Hardware (Shackle / Hook / Hoist) — classify under Rigging Hardware instead of large Cargo.'
    };
  }
  if (BEAM_RE.test(s)) {
    return {
      category: 'beam',
      vi: '💡 Gợi ý: Tên file giống Dầm ngáng / Khung nâng — đã chọn nhóm Spreaders & Lifting Beams.',
      en: '💡 Tip: File looks like a Spreader / Lifting Beam — classified under Spreaders & Lifting Beams.'
    };
  }
  return null;
}

function isEnglish(win) {
  try {
    const lang = win?.SafeLift?.i18n?.getLang?.() || win?.localStorage?.getItem?.('safelift_lang') || 'vi';
    return String(lang).toLowerCase().startsWith('en');
  } catch {
    return false;
  }
}

export function initUnifiedPopupOverhaulController(doc = document, win = window) {
  const modal = doc.getElementById('library-studio-modal');
  if (!modal) return null;

  const panel = modal.querySelector(':scope > .cad-panel');
  if (panel) panel.classList.add('unified-popup-dialog');

  const bodyGrid = panel?.querySelector('.grid.grid-cols-1.lg\\:grid-cols-12');
  if (bodyGrid) bodyGrid.classList.add('unified-lib-body');

  const previewContainer = doc.getElementById('studio-preview-container');
  const previewStage = previewContainer?.parentElement;
  if (previewStage) previewStage.classList.add('unified-preview-stage');

  const modeFileBtn = doc.getElementById('tab-mode-file3d');
  if (modeFileBtn?.parentElement) modeFileBtn.parentElement.classList.add('unified-mode-pills');

  // Inject quick camera angle toolbar into 3D preview stage
  let anglesBar = previewStage?.querySelector('.unified-preview-angles');
  if (previewStage && !anglesBar) {
    anglesBar = doc.createElement('div');
    anglesBar.className = 'unified-preview-angles';
    anglesBar.setAttribute('data-testid', 'studio-preview-angles');
    const views = [
      { id: 'iso', vi: '3/4', en: '3/4' },
      { id: 'front', vi: 'Trước', en: 'Front' },
      { id: 'side', vi: 'Bên', en: 'Side' },
      { id: 'top', vi: 'Trên', en: 'Top' }
    ];
    views.forEach((v, idx) => {
      const btn = doc.createElement('button');
      btn.type = 'button';
      btn.dataset.previewView = v.id;
      btn.dataset.labelVi = v.vi;
      btn.dataset.labelEn = v.en;
      if (idx === 0) btn.classList.add('is-active');
      btn.textContent = isEnglish(win) ? v.en : v.vi;
      btn.addEventListener('click', () => {
        anglesBar.querySelectorAll('button').forEach((b) => b.classList.remove('is-active'));
        btn.classList.add('is-active');
        win.__studioPreviewApi?.setViewAngle?.(v.id);
      });
      anglesBar.appendChild(btn);
    });
    previewStage.appendChild(anglesBar);
  }

  // Inject smart role hint below asset category select
  const catSel = doc.getElementById('inp-asset-category');
  let roleHintEl = doc.getElementById('unified-asset-role-hint');
  if (catSel && !roleHintEl) {
    roleHintEl = doc.createElement('div');
    roleHintEl.id = 'unified-asset-role-hint';
    roleHintEl.className = 'unified-role-hint';
    const metaBox = catSel.closest('.grid.grid-cols-2');
    if (metaBox?.parentElement) metaBox.parentElement.insertBefore(roleHintEl, metaBox.nextSibling);
  }

  let lastDetectedHint = null;
  const syncRoleHintText = () => {
    if (!roleHintEl) return;
    if (!lastDetectedHint) {
      roleHintEl.classList.remove('is-visible');
      roleHintEl.textContent = '';
      return;
    }
    roleHintEl.textContent = isEnglish(win) ? lastDetectedHint.en : lastDetectedHint.vi;
    roleHintEl.classList.add('is-visible');
  };

  const applySmartRoleCheck = (text, autoSelect = false) => {
    lastDetectedHint = detectSuggestedAssetRole(text);
    if (lastDetectedHint && autoSelect && catSel) {
      catSel.value = lastDetectedHint.category;
    }
    syncRoleHintText();
  };

  const inpFile3d = doc.getElementById('inp-file-3d');
  if (inpFile3d) {
    inpFile3d.addEventListener('change', () => {
      const f = inpFile3d.files?.[0];
      if (f?.name) applySmartRoleCheck(f.name, true);
    });
  }
  const inpAssetName = doc.getElementById('inp-asset-name');
  if (inpAssetName) {
    inpAssetName.addEventListener('input', () => applySmartRoleCheck(inpAssetName.value, false));
  }

  // Keep studio WebGL preview aspect ratio 1:1 with the 4:3 stage
  let ro = null;
  if (previewContainer && typeof win.ResizeObserver === 'function') {
    ro = new win.ResizeObserver(() => {
      const rect = previewContainer.getBoundingClientRect();
      if (rect.width > 40 && rect.height > 40) {
        win.__studioPreviewApi?.resize?.(rect.width, rect.height);
      }
    });
    ro.observe(previewContainer);
  }

  const syncLanguage = () => {
    const en = isEnglish(win);
    anglesBar?.querySelectorAll('button').forEach((btn) => {
      btn.textContent = en ? btn.dataset.labelEn : btn.dataset.labelVi;
    });
    syncRoleHintText();
  };
  win.addEventListener('safelift:language-changed', syncLanguage);
  syncLanguage();

  return {
    syncLanguage,
    destroy() {
      ro?.disconnect();
      win.removeEventListener('safelift:language-changed', syncLanguage);
    }
  };
}
