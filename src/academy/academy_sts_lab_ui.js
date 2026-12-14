// @purpose: Giao diện HTML song ngữ VI/EN, lưới container mẫu & liên kết mở /app/ cho Tab 3 Phòng thí nghiệm Ngáng QC/STS 3D
import * as THREE from 'three';
import { STS_ISO, STS_ISO_MODES, STS_FLIPPER_KEYS, resolveStsIsoTargets } from '../core/StsSpreaderIsoSpecs.js';

export function buildSampleContainerGroup(modeKey) {
  const grp = new THREE.Group();
  grp.name = 'STS_Lab_Sample_Containers';
  const t = resolveStsIsoTargets({ mode: modeKey, hasTwinLift: true });
  const matBody = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, metalness: 0.35, roughness: 0.52 });
  const matCast = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.72, roughness: 0.36 });
  const H = 2.591, W = STS_ISO.WIDTH_EXT;

  const addBox = (len, cx) => {
    const body = new THREE.Mesh(new THREE.BoxGeometry(len, H, W), matBody);
    body.position.set(cx, -H * 0.5, 0);
    body.castShadow = true;
    body.receiveShadow = true;
    grp.add(body);
    const xOff = len * 0.5 - STS_ISO.END_OFFSET_X;
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const cc = new THREE.Mesh(new THREE.BoxGeometry(0.178, 0.118, 0.162), matCast);
        cc.position.set(cx + sx * xOff, -0.059, sz * STS_ISO.Z_TWISTLOCK);
        grp.add(cc);
      }
    }
  };

  if (t.isTwin) {
    const len20 = STS_ISO_MODES['20ft'].len;
    const cx = t.gap * 0.5 + len20 * 0.5;
    addBox(len20, -cx);
    addBox(len20, cx);
  } else {
    addBox(STS_ISO_MODES[t.effMode]?.len || 12.192, 0);
  }
  return grp;
}

export function disposeGroupMeshes(grp) {
  if (!grp) return;
  const geos = new Set(), mats = new Set();
  grp.traverse((o) => {
    if (o.isMesh) {
      if (o.geometry) geos.add(o.geometry);
      const ms = Array.isArray(o.material) ? o.material : [o.material];
      ms.forEach((m) => m && mats.add(m));
    }
  });
  geos.forEach((g) => g.dispose?.());
  mats.forEach((m) => m.dispose?.());
}

export function buildStsLabToAppUrl(state, lang = 'vi') {
  const t = resolveStsIsoTargets({ mode: state.mode, hasTwinLift: true });
  const iso = STS_ISO_MODES[t.effMode]?.defaultIsoCode || '42G1';
  const cargo = t.sizeFt >= 45 ? 'iso45' : (t.sizeFt <= 20 ? 'iso20' : 'iso40');
  const qs = new URLSearchParams({
    lang: lang === 'en' ? 'en' : 'vi',
    cargo,
    iso,
    beam: 'container_spreader',
    stsMode: t.effMode,
    stsAttach: state.highlightLiftingPoints ? 'cable' : 'direct',
    stsLocks: state.locked ? '1' : '0',
    stsFlippers: Object.values(state.flippers).some((d) => d < 90) ? 'down' : 'up'
  });
  return `/app/?${qs.toString()}`;
}

export function renderStsLabHtml(isEn) {
  return `<div class="sts-lab-shell" data-sts-lab-root>
    <div class="sts-lab-stage-wrap">
      <div class="sts-lab-canvas" data-sts-canvas></div>
      <div class="sts-lab-stage-hud">
        <span class="sts-lab-badge">🏗️ ISO 668 / ISO 1161 · QC/STS SPREADER 3D LAB</span>
        <span class="sts-lab-badge" data-sts-status-pill></span>
      </div>
      <div class="sts-lab-cams">
        <button type="button" class="sts-lab-cam-btn" data-sts-cam="hero">${isEn ? '🎥 Hero 3/4' : '🎥 Góc 3/4'}</button>
        <button type="button" class="sts-lab-cam-btn" data-sts-cam="top">${isEn ? '⬇️ Top ISO' : '⬇️ Chiếu bằng'}</button>
        <button type="button" class="sts-lab-cam-btn" data-sts-cam="end">${isEn ? '🔍 Endbeam & Flipper' : '🔍 Cận Đầu Ngáng'}</button>
        <button type="button" class="sts-lab-cam-btn" data-sts-cam="lug">${isEn ? '🪝 Lifting Pad-Eyes' : '🪝 Soi Tai Cẩu OOG'}</button>
      </div>
    </div>
    <aside class="sts-lab-panel">
      <div>
        <h4 class="sts-lab-sec-title">${isEn ? '1. Telescopic Size & Twin Mode' : '1. Đổi Cỡ Ống Lồng & Twin-Lift'}</h4>
        <div class="sts-lab-grid-3">
          <button type="button" class="sts-lab-btn" data-sts-mode="20ft">20ft</button>
          <button type="button" class="sts-lab-btn" data-sts-mode="30ft">30ft</button>
          <button type="button" class="sts-lab-btn" data-sts-mode="40ft">40ft</button>
          <button type="button" class="sts-lab-btn" data-sts-mode="45ft">45ft</button>
          <button type="button" class="sts-lab-btn" data-sts-mode="2x20ft_cell">Twin 76mm</button>
          <button type="button" class="sts-lab-btn" data-sts-mode="2x20ft_sep">Twin 400mm</button>
        </div>
      </div>
      <div>
        <h4 class="sts-lab-sec-title">${isEn ? '2. Twistlocks & Corner Flippers' : '2. Khóa Gù & Cánh Dẫn Hướng Flippers'}</h4>
        <div class="sts-lab-grid-2" style="margin-bottom:6px;">
          <button type="button" class="sts-lab-btn" data-sts-lock-toggle></button>
          <button type="button" class="sts-lab-btn" data-sts-flippers-all></button>
        </div>
        <div class="sts-lab-grid-4">
          ${STS_FLIPPER_KEYS.map((k) => `<button type="button" class="sts-lab-btn" data-sts-flip="${k}">${k}</button>`).join('')}
        </div>
      </div>
      <div>
        <h4 class="sts-lab-sec-title">${isEn ? '3. Fit Check & OOG Lifting Points' : '3. Thử Chụp Container & Tai Cẩu Cáp'}</h4>
        <div class="sts-lab-grid-2">
          <button type="button" class="sts-lab-btn" data-sts-cargo-toggle></button>
          <button type="button" class="sts-lab-btn" data-sts-lugs-toggle></button>
        </div>
      </div>
      <div class="sts-lab-metrics" data-sts-metrics></div>
      <a class="sts-lab-launch" data-sts-launch href="/app/?beam=container_spreader">${
        isEn ? '🚀 Open This STS Config in 3D Studio (/app/) →' : '🚀 Đưa cấu hình STS này vào Xưởng 3D (/app/) →'
      }</a>
    </aside>
  </div>`;
}
