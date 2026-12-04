// @purpose: Bảng điều khiển Chế độ 2 Móc Cẩu (Dual-Hook / Tandem & Upending 0°→90°) với 2 Biên Móc độc lập trong Tab 5
import { DEFAULT_DUAL_HOOK_CONFIG, evaluateDualHookLift } from '../core/DualHookTandemEngine.js';
import { createDualHook3DVisualizer } from './DualHook3DVisualizer.js';

function esc(str) {
  return String(str ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

export function initDualHookUi(doc = typeof document !== 'undefined' ? document : null, win = typeof window !== 'undefined' ? window : null) {
  if (!doc || !win) return null;
  const mount = doc.getElementById('dual-hook-mount');
  if (!mount) return null;

  const viz = createDualHook3DVisualizer(win);
  const getState = () => win.__LIFTING_RUNTIME__?.api?.getState?.() || null;
  const getLang = () => (getState()?.lang === 'en' ? 'en' : 'vi');

  let enabled = false;
  let mode = DEFAULT_DUAL_HOOK_CONFIG.mode;
  let pitchDeg = 0;
  let mainSwlT = DEFAULT_DUAL_HOOK_CONFIG.mainHookEnv.hookSwlT;
  let tailSwlT = DEFAULT_DUAL_HOOK_CONFIG.tailHookEnv.hookSwlT;
  let mainHeadroomM = DEFAULT_DUAL_HOOK_CONFIG.mainHookEnv.maxHeadroomM;

  const evaluateCurrent = () => {
    const st = getState();
    return evaluateDualHookLift({
      mode,
      cargoWeightT: Number(st?.weight) || 42.0,
      riggingWeightT: 2.5,
      cargoLengthM: Number(st?.L) || 12.0,
      cargoDiameterM: Math.max(Number(st?.W) || 2.4, Number(st?.H) || 2.6),
      cogOffsetM: Number(st?.cogX) || 0,
      pitchDeg,
      mainHookHeightM: Math.min(mainHeadroomM, 18.0),
      mainHookEnv: { hookSwlT: mainSwlT, maxHeadroomM: mainHeadroomM, daf: 1.10 },
      tailHookEnv: { hookSwlT: tailSwlT, maxHeadroomM: 18.0, daf: 1.10 }
    });
  };

  const sync3D = () => {
    const st = getState();
    if (!enabled) {
      if (st) st.hookCount = 1;
      viz.clear();
      return;
    }
    viz.renderDualHook({
      enabled: true,
      mode,
      pitchDeg,
      cargoLengthM: Number(st?.L) || 12.0,
      cargoDiameterM: Math.max(Number(st?.W) || 2.4, Number(st?.H) || 2.6),
      mainHookHeightM: Math.min(mainHeadroomM, 18.0)
    });
  };

  const renderPanel = () => {
    const lang = getLang();
    const isEn = lang === 'en';
    const res = evaluateCurrent();
    const statusCls = res.status === 'OVERLOAD'
      ? 'bg-rose-500/20 text-rose-300 border-rose-500/50'
      : (res.status === 'CAUTION' ? 'bg-amber-500/20 text-amber-300 border-amber-500/50' : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40');
    const warnHtml = res.warnings.map((w) => `<div class="text-[10px] px-2 py-1 rounded border ${w.severity === 'CRITICAL' ? 'bg-rose-950/90 border-rose-500/60 text-rose-200' : 'bg-amber-950/70 border-amber-500/50 text-amber-200'}">${esc(isEn ? w.en : w.vi)}</div>`).join('');

    mount.innerHTML = `
      <div class="bg-slate-950/95 p-3 rounded-xl border border-cyan-500/45 flex flex-col gap-2.5 shadow-xl mt-2">
        <div class="flex items-center justify-between border-b border-slate-800 pb-1.5">
          <label class="flex items-center gap-1.5 font-bold text-xs text-cyan-300 cursor-pointer select-none">
            <input id="chk-dual-hook-enable" type="checkbox" ${enabled ? 'checked' : ''} class="accent-cyan-400">
            <span>🪝🪝 ${isEn ? '5.2 Dual-Hook (Tandem & Upending)' : '5.2 Chế độ 2 Móc (Tandem & Dựng đứng)'}</span>
          </label>
          <span id="dh-status-badge" class="text-[9px] font-mono font-bold px-2 py-0.5 rounded border ${statusCls}">${enabled ? res.status : (isEn ? 'SINGLE' : '1 MÓC')}</span>
        </div>

        ${enabled ? `
          <div class="grid grid-cols-2 gap-1.5">
            <button type="button" data-dh-mode="tandem" class="py-1.5 rounded text-[10px] font-bold border ${mode === 'tandem' ? 'bg-amber-400 text-slate-950 border-amber-300' : 'bg-slate-900 text-slate-300 border-slate-700'}">⚖️ ${isEn ? 'Tandem Lift' : 'Cẩu song song'}</button>
            <button type="button" data-dh-mode="upending" class="py-1.5 rounded text-[10px] font-bold border ${mode === 'upending' ? 'bg-cyan-400 text-slate-950 border-cyan-300' : 'bg-slate-900 text-slate-300 border-slate-700'}">📐 ${isEn ? 'Upending 0°→90°' : 'Dựng đứng 0°→90°'}</button>
          </div>

          <div class="grid grid-cols-2 gap-2 text-[10px]">
            <div>
              <label class="text-amber-300 font-semibold block mb-0.5">${isEn ? 'Main Hook #1 SWL (t):' : 'SWL Móc Chính #1 (T):'}</label>
              <input id="inp-dh-main-swl" type="number" min="1" max="5000" step="5" value="${mainSwlT}" class="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-amber-300 font-mono">
            </div>
            <div>
              <label class="text-cyan-300 font-semibold block mb-0.5">${isEn ? 'Tail Hook #2 SWL (t):' : 'SWL Móc Phụ #2 (T):'}</label>
              <input id="inp-dh-tail-swl" type="number" min="1" max="5000" step="5" value="${tailSwlT}" class="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-cyan-300 font-mono">
            </div>
          </div>

          <div class="space-y-1.5 text-[10px] bg-slate-900/90 p-2 rounded border border-slate-800">
            <div class="flex justify-between font-mono">
              <span class="text-amber-300">Móc #1 (${res.mainSharePct}%):</span>
              <b id="dh-main-load" class="${res.mainUtilPct > 100 ? 'text-rose-400' : 'text-white'}">${res.mainFactoredT} T / ${mainSwlT} T (${res.mainUtilPct}%)</b>
            </div>
            <div class="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">
              <div style="width:${Math.min(100, res.mainUtilPct)}%" class="h-full ${res.mainUtilPct > 100 ? 'bg-rose-500' : (res.mainUtilPct > 75 ? 'bg-amber-400' : 'bg-emerald-400')}"></div>
            </div>
            <div class="flex justify-between font-mono pt-1">
              <span class="text-cyan-300">Móc #2 (${res.tailSharePct}%):</span>
              <b id="dh-tail-load" class="${res.tailUtilPct > 100 ? 'text-rose-400' : 'text-white'}">${res.tailFactoredT} T / ${tailSwlT} T (${res.tailUtilPct}%)</b>
            </div>
            <div class="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">
              <div style="width:${Math.min(100, res.tailUtilPct)}%" class="h-full ${res.tailUtilPct > 100 ? 'bg-rose-500' : (res.tailUtilPct > 75 ? 'bg-amber-400' : 'bg-cyan-400')}"></div>
            </div>
          </div>

          ${mode === 'upending' ? `
            <div class="space-y-1.5 text-[10px] bg-slate-900/90 p-2 rounded border border-cyan-500/30">
              <div class="flex justify-between font-mono">
                <span class="text-slate-300">${isEn ? 'Upending Pitch Angle θ:' : 'Góc dựng đứng θ:'}</span>
                <b id="dh-pitch-val" class="text-cyan-300">${pitchDeg.toFixed(0)}°</b>
              </div>
              <input id="inp-dh-pitch" type="range" min="0" max="90" step="1" value="${pitchDeg}" class="w-full accent-cyan-400">
              <div class="grid grid-cols-3 gap-1">
                <button type="button" id="btn-dh-upend-play" class="py-1 rounded bg-cyan-600/80 hover:bg-cyan-500 text-white font-bold text-[10px]">▶ 0°→90°</button>
                <button type="button" id="btn-dh-upend-stop" class="py-1 rounded bg-slate-800 text-slate-200 border border-slate-600 font-bold text-[10px]">⏸ ${isEn ? 'Pause' : 'Dừng'}</button>
                <button type="button" id="btn-dh-upend-reset" class="py-1 rounded bg-slate-800 text-amber-300 border border-slate-600 font-bold text-[10px]">↺ 0°</button>
              </div>
              <div class="text-[9px] font-mono text-slate-400">${isEn ? 'Tail ground clearance:' : 'Khoảng hở đuôi–sàn:'} <b class="text-emerald-400">${res.tailGroundClearanceM} m</b></div>
            </div>
          ` : ''}

          ${warnHtml}
        ` : `<p class="text-[10px] text-slate-400 leading-snug">${isEn ? 'Enable Dual-Hook mode to simulate 2-hook Tandem Lift load sharing or 0°→90° Upending of pressure vessels & wind towers.' : 'Bật chế độ 2 Móc Cẩu để mô phỏng chia tải cẩu song song (Tandem) hoặc xoay dựng đứng 0°→90° (Upending) cho bồn áp lực & trụ điện gió.'}</p>`}
      </div>
    `;

    mount.querySelector('#chk-dual-hook-enable')?.addEventListener('change', (e) => {
      enabled = Boolean(e.target.checked);
      sync3D();
      renderPanel();
    });
    mount.querySelectorAll('[data-dh-mode]').forEach((b) => {
      b.addEventListener('click', () => {
        mode = b.dataset.dhMode || 'tandem';
        if (mode === 'tandem') pitchDeg = 0;
        sync3D();
        renderPanel();
      });
    });
    mount.querySelector('#inp-dh-main-swl')?.addEventListener('change', (e) => {
      mainSwlT = Math.max(1, Number(e.target.value) || 60);
      renderPanel();
    });
    mount.querySelector('#inp-dh-tail-swl')?.addEventListener('change', (e) => {
      tailSwlT = Math.max(1, Number(e.target.value) || 35);
      renderPanel();
    });
    mount.querySelector('#inp-dh-pitch')?.addEventListener('input', (e) => {
      pitchDeg = Number(e.target.value) || 0;
      sync3D();
      renderPanel();
    });
    mount.querySelector('#btn-dh-upend-play')?.addEventListener('click', () => {
      viz.animateUpending({
        startDeg: pitchDeg >= 89 ? 0 : pitchDeg,
        targetDeg: 90,
        speedDegPerSec: 22,
        onFrame: (deg) => {
          pitchDeg = deg;
          sync3D();
          const lbl = doc.getElementById('dh-pitch-val');
          const sl = doc.getElementById('inp-dh-pitch');
          if (lbl) lbl.textContent = `${deg.toFixed(0)}°`;
          if (sl) sl.value = String(Math.round(deg));
        },
        onDone: () => renderPanel()
      });
    });
    mount.querySelector('#btn-dh-upend-stop')?.addEventListener('click', () => { viz.stop(); renderPanel(); });
    mount.querySelector('#btn-dh-upend-reset')?.addEventListener('click', () => {
      viz.stop();
      pitchDeg = 0;
      sync3D();
      renderPanel();
    });
  };

  win.addEventListener('safelift:language-changed', renderPanel);
  renderPanel();
  return { refresh: renderPanel, sync3D };
}
