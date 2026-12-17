// @purpose: Tiền nạp ngầm & giữ khung 3D cố định có màn hình Loading công nghiệp cho cả Container 3D lẫn Phòng Lab STS 3D (0 nhảy kết cấu web)

let _prewarmed = false;

export function prewarmAcademy3dModules() {
  if (_prewarmed || typeof window === 'undefined') return;
  _prewarmed = true;
  const run = () => {
    import('./academy_3d_viewer.js').catch(() => {});
    import('./academy_sts_lab.js').catch(() => {});
  };
  if (typeof window.requestIdleCallback === 'function') window.requestIdleCallback(run, { timeout: 600 });
  else setTimeout(run, 80);
}

/** Dựng đồng bộ ngay khung 3D Ngáng STS chuẩn kích thước lớn có spinner GPU để không bao giờ sập về hộp 60px rồi giật phình ra 700px. */
export function mountInstantStsStageShell(hostEl, isEn = false) {
  if (!hostEl) return;
  hostEl.innerHTML = `<div class="sts-lab-shell" data-sts-lab-shell-placeholder>
    <div class="sts-lab-stage-wrap">
      <div class="sts-stage-shell-loader">
        <div class="ac3d-loader-ring" aria-hidden="true"></div>
        <div>${isEn ? 'INITIALIZING 3D QC/STS SPREADER LAB...' : 'ĐANG KHỞI TẠO PHÒNG LAB NGÁNG QC/STS 3D...'}</div>
        <div class="ac3d-loader-track"><div class="ac3d-loader-bar"></div></div>
      </div>
    </div>
    <aside class="sts-lab-panel" aria-hidden="true">
      <div class="sts-lab-sec-title">${isEn ? 'Loading STS Controls...' : 'Đang nạp bảng điều khiển STS...'}</div>
    </aside>
  </div>`;
}

/** Dựng & điều phối Khung Xem 3D Container/Hàng Dự Án cố định ngay đầu Tab 2 (0 pop-up trễ, đổi mẫu trực tiếp tại chỗ). */
export function createInlineContainerStageHost({ parentEl, beforeEl, lang = 'vi' } = {}) {
  let hostEl = null;
  let viewerHandle = null;
  let mountSeq = 0;

  const ensureMounted = async ({ isoCode = '42G1', projectCargoId = null } = {}) => {
    if (!parentEl || typeof document === 'undefined') return null;
    if (!hostEl) {
      hostEl = document.createElement('section');
      hostEl.className = 'ac3d-inline-host';
      hostEl.setAttribute('aria-label', lang === 'en' ? 'Interactive 3D Container Preview Stage' : 'Khung xem Container 3D Tương tác Cỡ Lớn');
      hostEl.innerHTML = `<div class="ac3d-inline-stage">
        <header class="ac3d-head"><div><h3>🧊 ${lang === 'en' ? '3D ISO Container Stage' : 'Không Gian Xem 3D Container Chuẩn ISO'}</h3></div></header>
        <div class="ac3d-body">
          <div class="ac3d-viewport"><div class="ac3d-loading"><div class="ac3d-loader-ring"></div><div>${lang === 'en' ? 'Loading 3D Stage...' : 'Đang khởi tạo khung 3D Container...'}</div><div class="ac3d-loader-track"><div class="ac3d-loader-bar"></div></div></div></div>
          <aside class="ac3d-sidebar" aria-hidden="true"></aside>
        </div>
      </div>`;
      if (beforeEl && beforeEl.parentElement === parentEl) parentEl.insertBefore(hostEl, beforeEl);
      else parentEl.appendChild(hostEl);
    }
    const mySeq = ++mountSeq;
    const { openAcademy3dViewer } = await import('./academy_3d_viewer.js');
    if (mySeq !== mountSeq || !hostEl) return viewerHandle;
    if (viewerHandle?.showTarget) {
      viewerHandle.showTarget({ isoCode, projectCargoId });
      return viewerHandle;
    }
    viewerHandle = await openAcademy3dViewer({ isoCode, projectCargoId, lang, hostEl });
    return viewerHandle;
  };

  const showTarget = async ({ isoCode = null, projectCargoId = null, scrollIntoView = false } = {}) => {
    await ensureMounted({ isoCode: isoCode || '42G1', projectCargoId });
    if (scrollIntoView) hostEl?.scrollIntoView?.({ behavior: 'smooth', block: 'nearest' });
    return viewerHandle;
  };

  const destroy = () => {
    mountSeq += 1;
    try { viewerHandle?.cleanup?.(); } catch (_) {}
    viewerHandle = null;
    hostEl?.remove?.();
    hostEl = null;
  };

  return { ensureMounted, showTarget, destroy, getHostEl: () => hostEl };
}
