// @purpose: Giao diện điều khiển Kiểu buộc dây (Direct/Choker/Basket), Miếng lót góc bảo vệ cáp, Pa-lăng xích chỉnh CoG & 6 Bài mẫu Chuyên gia (Expert Playbooks) trong Tab 4
import {
  HITCH_MODES,
  evaluateHitchMode,
  computeChainHoistCoGTrim,
  EXPERT_RIGGING_PLAYBOOKS
} from '../core/HitchAndPlaybookEngine.js';
import { syncHitchGearVisuals3D } from '../rigging/RealHitchAndGear3D.js';

function esc(str) {
  return String(str ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

export function initHitchAndPlaybookUi(doc = typeof document !== 'undefined' ? document : null, win = typeof window !== 'undefined' ? window : null) {
  if (!doc || !win) return null;
  const mount = doc.getElementById('hitch-playbook-mount');
  if (!mount) return null;

  const getRuntime = () => win.__LIFTING_RUNTIME__?.api || null;
  const getState = () => getRuntime()?.getState?.() || null;
  const getLang = () => (getState()?.lang === 'en' ? 'en' : 'vi');

  let currentHitch = 'direct';
  let cornerProtectors = true;
  let chokeAngleDeg = 135;

  const renderPanel = () => {
    const lang = getLang();
    const isEn = lang === 'en';
    const st = getState();
    const baseWll = Number(st?.wllPerLeg) || 12.0;
    const slingType = st?.slingType || 'wire';
    const angleDeg = 60;
    const evalRes = evaluateHitchMode({
      hitchMode: currentHitch,
      verticalWllT: baseWll,
      slingAngleDeg: angleDeg,
      chokeAngleDeg,
      hasCornerProtector: cornerProtectors,
      slingType
    });

    const warnHtml = evalRes.warnings.map((w) => {
      const cls = w.severity === 'CRITICAL' ? 'bg-rose-950/80 border-rose-500/60 text-rose-200' : 'bg-amber-950/70 border-amber-500/50 text-amber-200';
      return `<div class="text-[10px] px-2 py-1 rounded border ${cls}">${esc(isEn ? w.en : w.vi)}</div>`;
    }).join('');

    const playbooksHtml = EXPERT_RIGGING_PLAYBOOKS.map((pb) => `
      <button type="button" data-playbook-id="${esc(pb.id)}" class="text-left p-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700/80 hover:border-amber-400/70 transition">
        <div class="text-[10px] font-bold text-amber-300 leading-tight">${esc(isEn ? pb.titleEn : pb.titleVi)}</div>
        <div class="text-[9px] text-slate-400 mt-0.5 leading-snug">${esc(isEn ? pb.noteEn : pb.noteVi)}</div>
      </button>
    `).join('');

    mount.innerHTML = `
      <div class="bg-slate-950/95 p-3 rounded-xl border border-sky-500/40 flex flex-col gap-2.5 shadow-xl mt-2">
        <div class="flex items-center justify-between border-b border-slate-800 pb-1.5">
          <span class="font-bold text-xs text-sky-300">🧰 ${isEn ? '4.4 Hitch Mode · Edge Pads · Chain Hoist & Playbooks' : '4.4 Kiểu buộc · Đệm góc · Pa-lăng & Bài Chuyên gia'}</span>
          <span id="hp-eff-badge" class="text-[9px] font-mono font-bold px-2 py-0.5 rounded bg-sky-500/20 text-sky-300 border border-sky-500/40">${evalRes.effectiveFactor.toFixed(2)}× · ${evalRes.effectiveWllT.toFixed(1)} T</span>
        </div>

        <div class="grid grid-cols-3 gap-1.5" role="group" aria-label="Hitch Mode">
          ${Object.values(HITCH_MODES).map((m) => `
            <button type="button" data-hitch-mode="${m.id}" class="py-1.5 px-1.5 rounded text-[10px] font-bold border transition ${currentHitch === m.id ? 'bg-amber-400 text-slate-950 border-amber-300' : 'bg-slate-900 text-slate-300 border-slate-700 hover:border-sky-400'}">
              ${m.id === 'direct' ? '🔗 Direct' : (m.id === 'choker' ? '🪢 Choker' : '🧺 Basket')}
            </button>
          `).join('')}
        </div>

        ${currentHitch === 'choker' ? `
          <div class="flex items-center justify-between gap-2 text-[10px] bg-slate-900 px-2 py-1 rounded border border-slate-800">
            <label for="inp-choke-angle" class="text-slate-300">${isEn ? 'Choke angle (°):' : 'Góc thắt cổ chó (°):'}</label>
            <input id="inp-choke-angle" type="number" min="30" max="180" step="5" value="${chokeAngleDeg}" class="w-16 bg-slate-950 border border-slate-700 rounded px-1.5 py-0.5 text-amber-300 font-mono text-right">
          </div>
        ` : ''}

        <div class="flex items-center justify-between gap-2 text-[10px]">
          <label class="flex items-center gap-1.5 text-slate-200 cursor-pointer select-none">
            <input id="chk-corner-protectors" type="checkbox" ${cornerProtectors ? 'checked' : ''} class="accent-amber-400">
            <span>🛡️ ${isEn ? 'Corner / Edge Protectors' : 'Miếng lót góc bảo vệ cáp'}</span>
          </label>
          <button type="button" id="btn-auto-chain-hoist-trim" class="px-2 py-1 rounded bg-sky-600/30 hover:bg-sky-600/50 border border-sky-400/50 text-sky-200 font-bold text-[10px]">
            ⛓️ ${isEn ? 'Chain Hoist CoG Trim' : 'Pa-lăng cân CoG'}
          </button>
        </div>

        ${warnHtml}
        <div id="hp-trim-status" class="text-[10px] text-slate-400 hidden"></div>

        <div class="border-t border-slate-800 pt-2">
          <div class="text-[10px] font-bold text-slate-300 mb-1.5">🎯 ${isEn ? 'Expert Rigging Playbooks (1-Click)' : 'Bài mẫu Chuyên gia Cảng biển (1 chạm)'}</div>
          <div class="grid grid-cols-1 gap-1.5">${playbooksHtml}</div>
        </div>
      </div>
    `;

    mount.querySelectorAll('[data-hitch-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        currentHitch = btn.dataset.hitchMode || 'direct';
        const s = getState();
        if (s) s.hitchMode = currentHitch;
        syncHitchGearVisuals3D({ scene: win.sceneRenderer?.scene, state: s, phy: getRuntime()?.getPhy?.() });
        win.sceneRenderer?.render?.(1 / 60);
        renderPanel();
      });
    });

    const chokeInp = mount.querySelector('#inp-choke-angle');
    if (chokeInp) {
      chokeInp.addEventListener('change', () => {
        chokeAngleDeg = Math.max(30, Math.min(180, Number(chokeInp.value) || 135));
        renderPanel();
      });
    }

    const cpChk = mount.querySelector('#chk-corner-protectors');
    if (cpChk) {
      cpChk.addEventListener('change', () => {
        cornerProtectors = Boolean(cpChk.checked);
        const s = getState();
        if (s) s.cornerProtectors = cornerProtectors;
        syncHitchGearVisuals3D({ scene: win.sceneRenderer?.scene, state: s, phy: getRuntime()?.getPhy?.() });
        win.sceneRenderer?.render?.(1 / 60);
        renderPanel();
      });
    }

    const trimBtn = mount.querySelector('#btn-auto-chain-hoist-trim');
    if (trimBtn) {
      trimBtn.addEventListener('click', () => {
        const api = getRuntime();
        const s = getState();
        if (!s || !api) return;
        const trim = computeChainHoistCoGTrim({
          cargoLengthM: s.L,
          cargoWidthM: s.W,
          cogX: s.cogX,
          cogZ: s.cogZ
        });
        s.legDeltaL = [...trim.deltasM];
        api.rebuildCargoAndRig?.(false);
        syncHitchGearVisuals3D({ scene: win.sceneRenderer?.scene, state: s, phy: api.getPhy?.() });
        win.sceneRenderer?.render?.(1 / 60);
        const out = mount.querySelector('#hp-trim-status');
        if (out) {
          out.classList.remove('hidden');
          const toolName = trim.recommendedTool === 'chain_hoist'
            ? (isEn ? 'Lever Chain Hoist' : 'Pa-lăng xích kéo tay')
            : (isEn ? 'Turnbuckle' : 'Tăng đơ');
          out.textContent = isEn
            ? `✅ Applied ${toolName} trim: [${trim.deltasM.map((d) => `${(d * 1000).toFixed(0)}mm`).join(', ')}]`
            : `✅ Đã áp dụng chỉnh ${toolName}: [${trim.deltasM.map((d) => `${(d * 1000).toFixed(0)}mm`).join(', ')}]`;
        }
      });
    }

    mount.querySelectorAll('[data-playbook-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const pb = EXPERT_RIGGING_PLAYBOOKS.find((p) => p.id === btn.dataset.playbookId);
        const api = getRuntime();
        const s = getState();
        if (!pb || !s || !api) return;
        const cfg = pb.config;
        s.cargoType = cfg.cargoType;
        s.beamType = cfg.beamType;
        s.slingType = cfg.slingType;
        s.weight = cfg.weight;
        s.hitchMode = cfg.hitchMode;
        s.cornerProtectors = Boolean(cfg.cornerProtectors);
        s.cogX = Number(cfg.cogX) || 0;
        s.cogZ = 0;
        currentHitch = cfg.hitchMode;
        cornerProtectors = Boolean(cfg.cornerProtectors);
        if (cfg.autoChainHoistTrim) {
          const trim = computeChainHoistCoGTrim({ cargoLengthM: s.L, cargoWidthM: s.W, cogX: s.cogX, cogZ: 0 });
          s.legDeltaL = [...trim.deltasM];
        } else {
          s.legDeltaL = [0, 0, 0, 0];
        }
        if (s.hookEnvelope) {
          s.hookEnvelope.hookSwlT = cfg.hookSwlT;
          s.hookEnvelope.maxHeadroomM = cfg.maxHeadroomM;
          s.hookEnvelope.daf = cfg.daf;
          win.SafeLiftHookEnvelope?.syncInputsFromState?.();
        }
        api.rebuildCargoAndRig?.(true);
        renderPanel();
        const stEl = doc.getElementById('sim-status-text');
        if (stEl) stEl.textContent = `🎯 ${isEn ? pb.titleEn : pb.titleVi}`;
      });
    });
  };

  win.addEventListener('safelift:language-changed', renderPanel);
  renderPanel();
  return { refresh: renderPanel };
}
