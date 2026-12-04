// @purpose: Điều khiển giao diện Tab 5 "Biên Móc Cẩu Tham Khảo" (User-Defined Hook Reference Envelope: Hook SWL, Max Headroom, DAF, Hook Tare — thay thế hoàn toàn xe cẩu 3D & bảng tải hãng cẩu)
import { evaluateHookEnvelope, normalizeHookEnvelope } from '../core/HookEnvelopeEngine.js';

function isVi(state) {
  return (state?.lang || (typeof window !== 'undefined' && window.__SAFELIFT_BOOT_LANG__) || 'vi') !== 'en';
}

export function syncHookEnvelopeTelemetry({ state, phy, mb, doc = typeof document !== 'undefined' ? document : null } = {}) {
  if (!state || !phy) return null;
  const env = normalizeHookEnvelope(state.hookEnvelope);
  state.hookEnvelope = env;

  const cargoT = mb && Number.isFinite(mb.cargoNetT) ? mb.cargoNetT : Math.max(0, Number(state.weight) || 0);
  const rigT = mb && Number.isFinite(mb.belowHookRiggingT) ? mb.belowHookRiggingT : Math.max(0, Number(phy.gearWeight) || 0);
  const hookY = Number(phy.hookPos?.y) || 0;

  const res = evaluateHookEnvelope({
    envelope: env,
    cargoWeightT: cargoT,
    riggingWeightT: rigT,
    actualHookHeightM: hookY
  });

  phy.hookEnvelopeEval = res;
  phy.craneUtilPct = res.utilizationPct;
  phy.craneOverloaded = res.status === 'OVERLOAD';

  if (!doc) return res;
  const vi = isVi(state);
  const setTxt = (id, txt) => { const el = doc.getElementById(id); if (el) el.textContent = txt; };

  setTxt('he-static-load', `${res.staticUnderHookT.toFixed(2)} T`);
  setTxt('he-factored-load', `${res.factoredUnderHookT.toFixed(2)} T`);
  setTxt('he-gross-hook', `${res.grossWithHookT.toFixed(2)} T`);
  setTxt('he-headroom-used', `${res.actualHookHeightM.toFixed(2)} m`);

  const marginEl = doc.getElementById('he-headroom-margin');
  if (marginEl) {
    marginEl.textContent = res.headroomOk
      ? `+${res.headroomMarginM.toFixed(2)} m`
      : `${res.headroomMarginM.toFixed(2)} m`;
    marginEl.className = `font-mono font-bold ${
      !res.headroomOk ? 'text-rose-400' : (res.headroomMarginM < 0.5 ? 'text-amber-300' : 'text-emerald-400')
    }`;
  }

  const utilEl = doc.getElementById('he-util-pct');
  if (utilEl) {
    utilEl.textContent = `${res.utilizationPct.toFixed(1)}%`;
    utilEl.className = `font-extrabold ${
      !res.loadOk ? 'text-rose-400' : (res.utilizationPct >= 85 ? 'text-amber-300' : 'text-emerald-400')
    }`;
  }

  const barEl = doc.getElementById('he-util-bar');
  if (barEl) {
    barEl.style.width = `${Math.min(100, Math.max(0, res.utilizationPct)).toFixed(1)}%`;
    barEl.className = `h-full transition-all duration-100 ${
      !res.loadOk ? 'bg-rose-500' : (res.utilizationPct >= 85 ? 'bg-amber-500' : 'bg-emerald-500')
    }`;
  }

  const badgeEl = doc.getElementById('he-status-badge');
  if (badgeEl) {
    if (res.status === 'OVERLOAD') {
      badgeEl.textContent = vi ? '🔴 VƯỢT BIÊN MÓC' : '🔴 ENVELOPE EXCEEDED';
      badgeEl.className = 'text-[9px] font-mono font-bold px-2 py-0.5 rounded bg-rose-500/20 text-rose-400 border border-rose-500/50 animate-pulse';
    } else if (res.status === 'CAUTION') {
      badgeEl.textContent = vi ? '🟡 CẦN GIÁM SÁT' : '🟡 ELEVATED CHECK';
      badgeEl.className = 'text-[9px] font-mono font-bold px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/50';
    } else {
      badgeEl.textContent = vi ? '🟢 TRONG BIÊN AN TOÀN' : '🟢 WITHIN ENVELOPE';
      badgeEl.className = 'text-[9px] font-mono font-bold px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400 border border-emerald-500/40';
    }
  }

  const warnBox = doc.getElementById('he-warning-box');
  if (warnBox) {
    if (res.warnings.length === 0) {
      warnBox.classList.add('hidden');
      warnBox.textContent = '';
    } else {
      warnBox.classList.remove('hidden');
      warnBox.textContent = res.warnings.map((w) => (vi ? w.vi : w.en)).join(' ');
    }
  }
  return res;
}

export function bindHookEnvelopeControls({ state, onUpdate, doc = typeof document !== 'undefined' ? document : null } = {}) {
  if (!doc || !state) return;
  state.hookEnvelope = normalizeHookEnvelope(state.hookEnvelope);
  const env = state.hookEnvelope;

  const wireNum = (id, key, min, max) => {
    const el = doc.getElementById(id);
    if (!el) return;
    el.value = String(env[key]);
    const commit = () => {
      const n = parseFloat(el.value);
      if (Number.isFinite(n)) {
        state.hookEnvelope[key] = Math.max(min, Math.min(max, n));
        if (key === 'hookSwlT' && state.gear?.hook) state.gear.hook.swlT = state.hookEnvelope[key];
        if (key === 'hookTareT' && state.gear?.hook) state.gear.hook.massKg = Math.round(state.hookEnvelope[key] * 1000);
        if (typeof onUpdate === 'function') onUpdate();
      }
    };
    el.addEventListener('input', commit);
    el.addEventListener('change', commit);
  };

  wireNum('inp-he-swl', 'hookSwlT', 1, 5000);
  wireNum('inp-he-headroom', 'maxHeadroomM', 2, 120);
  wireNum('inp-he-daf', 'daf', 1.0, 2.5);
  wireNum('inp-he-tare', 'hookTareT', 0, 80);

  doc.querySelectorAll('[data-he-daf-preset]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const val = parseFloat(btn.getAttribute('data-he-daf-preset'));
      if (!Number.isFinite(val)) return;
      state.hookEnvelope.daf = val;
      const inp = doc.getElementById('inp-he-daf');
      if (inp) inp.value = String(val);
      if (typeof onUpdate === 'function') onUpdate();
    });
  });
}

export function initHookEnvelopeBridge() {
  if (typeof window !== 'undefined') {
    window.SafeLiftHookEnvelope = {
      syncTelemetry: syncHookEnvelopeTelemetry,
      bindControls: bindHookEnvelopeControls
    };
  }
}
