// @purpose: Lớp phủ SVG pattern chéo bán trong suốt + dòng ký tên góc dưới-phải tinh tế (pointer-events: none) bảo vệ viewport 3D
import { getTrialState, hasProAccess } from './trial_access.js';

export function resolveWatermarkMode(profile, nowMs = Date.now(), entitlements = null) {
  if (entitlements?.features?.hideWatermark === 'active') return 'pro';
  if (!profile) return 'free';
  const state = getTrialState(profile, nowMs);
  if (state.isPaidPro) return 'pro';
  if (state.inTrial) return 'trial';
  if (hasProAccess(profile, nowMs)) return 'pro';
  return 'free';
}

export function buildWatermarkSvgDataUrl(labelText = 'SAFELIFT3D.COM · LE VIET PHUONG') {
  const safe = String(labelText).replace(/[<>&"]/g, '');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="380" height="220" viewBox="0 0 380 220"><g transform="rotate(-24 190 110)"><text x="190" y="114" text-anchor="middle" fill="#e2e8f0" fill-opacity="0.92" font-family="Segoe UI, Arial, sans-serif" font-weight="700" font-size="14" letter-spacing="1.4">${safe}</text></g></svg>`;
  return `url("data:image/svg+xml;utf8,${encodeURIComponent(svg)}")`;
}

export function ensureViewportCornerSignature(doc = typeof document !== 'undefined' ? document : null) {
  if (!doc || !doc.body) return null;
  let sig = doc.getElementById('sl-viewport-corner-sig');
  if (!sig) {
    sig = doc.createElement('div');
    sig.id = 'sl-viewport-corner-sig';
    sig.setAttribute('aria-hidden', 'true');
    const host = doc.getElementById('canvas-wrap') || doc.getElementById('canvas-container') || doc.body;
    host.appendChild(sig);
  }
  sig.textContent = 'SAFELIFT3D.COM';
  Object.assign(sig.style, {
    position: 'fixed', top: '52px', right: '16px', bottom: 'auto', zIndex: '18',
    padding: '3px 9px', borderRadius: '6px', background: 'rgba(15, 23, 42, 0.58)',
    border: '1px solid rgba(245, 158, 11, 0.34)', fontSize: '11px', fontWeight: '700',
    letterSpacing: '0.06em', color: '#f8fafc', opacity: '0.86', pointerEvents: 'none',
    userSelect: 'none', textShadow: '0 1px 2px rgba(0, 0, 0, 0.65)'
  });
  return sig;
}

export function syncViewportWatermark(profile, { doc = typeof document !== 'undefined' ? document : null, nowMs = Date.now(), entitlements = null } = {}) {
  if (!doc || !doc.body) return { visible: false, mode: 'none' };
  ensureViewportCornerSignature(doc);
  const mode = resolveWatermarkMode(profile, nowMs, entitlements);
  const existing = doc.getElementById('saas-viewport-watermark');
  if (mode === 'pro') {
    existing?.remove();
    return { visible: false, mode };
  }

  let layer = existing;
  if (!layer) {
    layer = doc.createElement('div');
    layer.id = 'saas-viewport-watermark';
    layer.className = 'saas-viewport-watermark';
    layer.setAttribute('aria-hidden', 'true');
    const host = doc.getElementById('canvas-wrap') || doc.getElementById('canvas-container') || doc.body;
    host.appendChild(layer);
  }
  layer.dataset.watermarkMode = mode;
  layer.style.backgroundImage = buildWatermarkSvgDataUrl();
  layer.style.opacity = mode === 'trial' ? '0.09' : '0.075';
  return { visible: true, mode };
}
