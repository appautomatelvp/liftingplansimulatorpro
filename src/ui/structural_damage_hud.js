// @purpose: Cầu nối runtime vật lý phá hủy chi tiết 3D, nút công tắc bật/tắt 1 chạm (1A), âm thanh gãy nhẹ và thẻ báo cáo Tổn hại Kiện hàng + gợi ý khắc phục (3A)
import { tagCargoStructuralParts } from '../graphics/CargoPartStrengthRegistry.js';
import { detectStructuralPartContacts } from '../rigging/PartContactDetector.js';
import { createFractureDebrisManager } from '../rigging/FractureDebrisPhysics.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function playSnapCrackCue() {
  try {
    if (typeof window === 'undefined' || localStorage.getItem('lifting_sim_audio_muted') === 'true') return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(240, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(52, ctx.currentTime + 0.14);
    gain.gain.setValueAtTime(0.12, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.16);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.17);
    setTimeout(() => ctx.close?.().catch?.(() => {}), 260);
  } catch { /* audio optional */ }
}

export function installStructuralDamageRuntimeBridge() {
  if (typeof window === 'undefined') return null;
  if (window.SafeLiftStructuralDamage) return window.SafeLiftStructuralDamage;

  let enabled = true;
  let manager = null;
  let currentCargo = null;
  let currentParts = [];
  let hudEl = null;
  let toggleBtn = null;

  const getLang = () => window.SafeLift?.i18n?.getLang?.() || document.documentElement.lang || 'vi';

  const ensureHud = () => {
    if (hudEl && hudEl.isConnected) return hudEl;
    hudEl = document.createElement('aside');
    hudEl.id = 'safelift-structural-damage-hud';
    hudEl.setAttribute('role', 'status');
    hudEl.hidden = true;
    hudEl.style.cssText = [
      'position:fixed', 'top:62px', 'right:16px', 'z-index:48', 'max-width:360px',
      'background:rgba(20,14,18,0.94)', 'border:1px solid #ef4444', 'border-radius:10px',
      'padding:10px 12px', 'color:#fef2f2', 'font-family:Inter,system-ui,sans-serif',
      'font-size:12px', 'box-shadow:0 12px 32px rgba(220,38,38,0.35)', 'backdrop-filter:blur(6px)'
    ].join(';');
    hudEl.addEventListener('click', (e) => {
      if (e.target.closest('[data-dmg-reset]')) {
        api.reset(currentCargo);
      } else if (e.target.closest('[data-dmg-close]')) {
        hudEl.hidden = true;
      }
    });
    document.body.append(hudEl);
    return hudEl;
  };

  const renderHud = (liveWarnings = []) => {
    const summary = manager ? manager.getDamageSummary() : { hasDamage: false, events: [] };
    if (!summary.hasDamage && !liveWarnings.length) {
      if (hudEl) hudEl.hidden = true;
      return;
    }
    const el = ensureHud();
    const vi = getLang() !== 'en';
    const seen = new Set();
    const uniqEvents = summary.events.filter((ev) => {
      const k = `${ev.partId || ev.labelEn}|${ev.sourceLabel || ''}`;
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    });
    const latest = uniqEvents[uniqEvents.length - 1];
    const rowsHtml = uniqEvents.slice(-3).reverse().map((ev) => `
      <div style="margin-top:6px;padding:6px 8px;border-radius:7px;background:rgba(239,68,68,0.14);border:1px solid rgba(239,68,68,0.35)">
        <div style="font-weight:800;color:#fca5a5">${ev.mode === 'detach' ? '💥' : '⚠️'} ${esc(vi ? ev.labelVi : ev.labelEn)}</div>
        <div style="font-size:11px;color:#fecaca">${vi ? 'Lực ép' : 'Contact'}: <b>${ev.contactForceT} T</b> / ${vi ? 'Ngưỡng' : 'Limit'} ${ev.breakForceT} T (${ev.utilizationPct}%) · ${esc(ev.sourceLabel)}</div>
        <div style="font-size:11px;color:#fde68a;margin-top:3px">💡 ${esc(vi ? ev.fixVi : ev.fixEn)}</div>
      </div>`).join('');

    const warnHtml = !summary.hasDamage && liveWarnings.length ? `
      <div style="margin-top:4px;font-size:11px;color:#fde68a">
        ⚠️ ${esc(vi ? liveWarnings[0].spec.labelVi : liveWarnings[0].spec.labelEn)}: ${liveWarnings[0].eval.contactForceT} T / ${liveWarnings[0].spec.breakForceT} T (${liveWarnings[0].eval.utilizationPct}%)
      </div>` : '';

    el.style.borderColor = summary.hasDamage ? '#ef4444' : '#f59e0b';
    el.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px">
        <strong style="font-size:12px;color:${summary.hasDamage ? '#f87171' : '#fbbf24'}">
          ${summary.hasDamage
            ? (vi ? `💥 TỔN HẠI KIỆN HÀNG (${summary.totalEvents} chi tiết)` : `💥 CARGO STRUCTURAL DAMAGE (${summary.totalEvents})`)
            : (vi ? '⚠️ CẢNH BÁO ÉP CHI TIẾT NHÔ RA' : '⚠️ PROTRUDING PART STRESS')}
        </strong>
        <div style="display:flex;gap:4px">
          ${summary.hasDamage ? `<button type="button" data-dmg-reset style="background:#334155;border:1px solid #64748b;color:#fff;border-radius:5px;padding:2px 6px;font-size:10.5px;cursor:pointer">↺ ${vi ? 'Gắn lại' : 'Repair'}</button>` : ''}
          <button type="button" data-dmg-close style="background:none;border:none;color:#cbd5e1;cursor:pointer;font-size:13px">✕</button>
        </div>
      </div>
      ${rowsHtml || warnHtml}
      ${latest ? `<div style="margin-top:5px;font-size:10px;color:#94a3b8">${vi ? 'Đã lưu vào Báo cáo Rủi Ro PDF (JSA/HSE).' : 'Logged to JSA/HSE Risk Assessment PDF.'}</div>` : ''}`;
    el.hidden = false;
  };

  const ensureToggleButton = () => {
    if (toggleBtn && toggleBtn.isConnected) return;
    const cutGroup = document.querySelector('[data-testid="dock-cut"]');
    const cogBtn = document.getElementById('btn-qt-cog') || document.querySelector('[data-qt="cog"]');
    const host = cutGroup || cogBtn?.parentElement;
    if (!host) return;
    toggleBtn = document.createElement('button');
    toggleBtn.id = 'btn-toggle-structural-damage';
    toggleBtn.type = 'button';
    toggleBtn.className = 'pendant-btn !py-0.5 !px-1.5 text-[10px] font-bold whitespace-nowrap';
    toggleBtn.style.marginLeft = '2px';
    const syncBtn = () => {
      const vi = getLang() !== 'en';
      toggleBtn.classList.toggle('active', enabled);
      toggleBtn.textContent = `💥 ${vi ? 'Va chạm' : 'Fracture'}`;
      toggleBtn.title = vi
        ? 'Bật/tắt vật lý va chạm gãy/móp chi tiết 3D (VD: gương ô tô, sứ biến áp)'
        : 'Toggle 3D protruding-part crush & fracture physics';
    };
    toggleBtn.addEventListener('click', () => { api.setEnabled(!enabled); syncBtn(); });
    window.addEventListener('safelift:language-changed', syncBtn);
    syncBtn();
    host.append(toggleBtn);
  };

  const api = {
    get enabled() { return enabled; },
    setEnabled(flag) {
      enabled = Boolean(flag);
      if (!enabled && hudEl) hudEl.hidden = true;
      if (toggleBtn) toggleBtn.classList.toggle('active', enabled);
    },
    onCargoRebuilt(cargoVisual, cargoType, dims, scene) {
      currentCargo = cargoVisual;
      if (!manager && scene) manager = createFractureDebrisManager({ scene });
      if (manager) manager.resetAll(null);
      currentParts = cargoVisual ? tagCargoStructuralParts(cargoVisual, cargoType, dims) : [];
      if (hudEl) hudEl.hidden = true;
      ensureToggleButton();
      return currentParts.length;
    },
    stepDebrisOnly(dt = 1 / 60, floorY = 0) {
      if (manager) manager.stepDebris(dt, floorY);
    },
    stepFrame({ cables = [], beams = [], cargoVelY = 0, cargoMassT = 10, floorY = 0, camera = null, onRebakeShell = null } = {}) {
      if (!manager) return;
      manager.stepDebris(1 / 60, floorY);
      if (!enabled || !currentParts.length) return;
      const contacts = detectStructuralPartContacts({
        parts: currentParts, cables, beams, cargoVelY, cargoMassT, floorY
      });
      let snappedNow = false;
      const warnings = manager.processContacts({
        contacts, camera,
        onPartBroken: () => {
          snappedNow = true;
          playSnapCrackCue();
          onRebakeShell?.();
        }
      });
      if (snappedNow || warnings.length) renderHud(warnings);
    },
    reset(cargoVisual = currentCargo) {
      if (manager) manager.resetAll(cargoVisual);
      if (hudEl) hudEl.hidden = true;
      if (typeof window !== 'undefined' && window.__LIFTING_RUNTIME__?.phy) {
        window.__LIFTING_RUNTIME__.phy.damagePct = 0;
      }
    },
    getParts: () => currentParts,
    getSummary() {
      const base = manager ? manager.getDamageSummary() : { hasDamage: false, brokenCount: 0, crushedCount: 0, totalEvents: 0, activeDebrisCount: 0, events: [] };
      return { ...base, enabled };
    }
  };

  window.SafeLiftStructuralDamage = api;
  return api;
}
