// @purpose: Bảng điều khiển Sandbox Vật lý 6-DOF & Bộ sinh Tình huống Ngẫu nhiên theo Seed (gắn Menu chính & Tab 6 + Hộp đen Chấm điểm)
import { generateStochasticScenario, evaluateSandboxTelemetryBlackBox } from '../core/StochasticScenarioEngine.js';

export function initRandomScenarioSandboxPanel(doc = typeof document !== 'undefined' ? document : null, win = typeof window !== 'undefined' ? window : null) {
  if (!doc || !doc.body) return null;

  const getState = () => win?.__LIFTING_RUNTIME__?.state || null;
  const getPhy = () => win?.__LIFTING_RUNTIME__?.phy || null;
  let activeScenario = null;
  let currentSeed = 101;
  let randomMode = 'realistic_ops';
  let checkLiftRevealed = false;
  let peakTiltDeg = 0;
  let peakUtilPct = 0;
  let collisionCount = 0;

  // 1. Mount Quick Random Sandbox button on Top Toolbar
  let topBtn = doc.getElementById('btn-top-random-sandbox');
  if (!topBtn) {
    const demoBtn = doc.getElementById('btn-start-demo');
    if (demoBtn?.parentElement) {
      topBtn = doc.createElement('button');
      topBtn.id = 'btn-top-random-sandbox';
      topBtn.type = 'button';
      topBtn.className = 'pendant-btn !py-1 !px-2 text-[10.5px] font-bold';
      topBtn.style.cssText = 'background:rgba(14,165,233,0.22);border:1px solid #38bdf8;color:#e0f2fe;border-radius:8px;cursor:pointer;white-space:nowrap;';
      const bootEn = getState()?.lang === 'en' || win?.SafeLift?.i18n?.getLang?.() === 'en';
      topBtn.textContent = bootEn ? '🎲 Random 6-DOF' : '🎲 Tình Huống 6-DOF';
      topBtn.title = bootEn ? 'Generate seeded random scenario (Unreal 6-DOF Sandbox)' : 'Sinh tình huống ngẫu nhiên theo Seed (Unreal 6-DOF Sandbox)';
      demoBtn.parentElement.insertBefore(topBtn, demoBtn);
    }
  }

  // 2. Mount dedicated Sandbox panel container inside Tab 6 right after #transport-scenario-mount
  const ensureMount = () => {
    let host = doc.getElementById('random-sandbox-mount');
    if (!host) {
      const tpMount = doc.getElementById('transport-scenario-mount');
      if (tpMount?.parentElement) {
        host = doc.createElement('div');
        host.id = 'random-sandbox-mount';
        tpMount.insertAdjacentElement('afterend', host);
      }
    }
    return host;
  };

  const applyScenarioToSim = (seed, opts = {}) => {
    const st = getState();
    if (!st) return null;
    currentSeed = Math.max(1, Math.floor(Math.abs(Number(seed) || 1)));
    if (opts.mode === 'stress_test' || opts.mode === 'realistic_ops') randomMode = opts.mode;
    const sc = generateStochasticScenario(currentSeed, { mode: randomMode });
    activeScenario = sc;
    checkLiftRevealed = false;
    peakTiltDeg = 0; peakUtilPct = 0; collisionCount = 0;

    st.autonomousSandboxMode = true;
    st.cargoType = sc.cargo.cargoType;
    if (sc.cargo.isoCode) st.isoCode = sc.cargo.isoCode;
    st.L = sc.cargo.L; st.W = sc.cargo.W; st.H = sc.cargo.H;
    st.weight = sc.cargo.massT;
    st.cogX = sc.hazards.hiddenCogOffsetM.x;
    st.cogZ = sc.hazards.hiddenCogOffsetM.z;
    st.wllPerLeg = sc.wllT || st.wllPerLeg;
    st.beamType = sc.beamType || sc.recommendedRigging || st.beamType;
    if (sc.stsFleet) st.stsFleetFamily = sc.stsFleet;
    st.transportMode = sc.transportMode;
    st.transportSeed = sc.seed * 31 + 17;
    st.transportTrailerAId = sc.preferredTrailerA || null;
    st.transportTractorAId = sc.preferredTractorA || null;
    st.groundSlopeDeg = sc.hazards.groundSlopeDeg;
    st.cornerProtector = !sc.hazards.sharpEdgeNoProtector;
    if (!st.wind) st.wind = {};
    st.wind.baseSpeedMps = sc.hazards.weather.windSpeedMps;
    st.wind.speedMps = sc.hazards.weather.windSpeedMps;
    st.wind.enabled = sc.hazards.weather.windSpeedMps > 0.5;
    if (!st.weather) st.weather = {};
    st.weather.rainBaseMmH = sc.hazards.weather.rainMmH;
    st.weather.rainMmH = sc.hazards.weather.rainMmH;

    win.dispatchEvent?.(new CustomEvent('safelift:cargo-changed', { detail: { cargoType: st.cargoType, isoCode: st.isoCode, seed: sc.seed } }));
    win.__LIFTING_RUNTIME__?.transportPanel?.syncAll?.({ resetCargoPose: true });
    // Apply jammed twistlocks on generated rig after sync
    if (sc.hazards.jammedTwistlocks.active) {
      const il = win.__SAFELIFT_TWISTLOCK_INTERLOCK__;
      const rid = sc.hazards.jammedTwistlocks.rigId;
      il?.toggleRigLock?.(rid, false, { trailerMinY: 0 });
      for (const cid of sc.hazards.jammedTwistlocks.jammedCorners) {
        il?.toggleRigLock?.(rid, true, { cornerId: cid, trailerMinY: 0 });
      }
    }
    win.__SAFELIFT_TRAILER_QUICKBAR__?.sync?.();
    render();
    return sc;
  };

  const render = () => {
    const host = ensureMount();
    const st = getState();
    const phy = getPhy();
    const isEn = st?.lang === 'en';
    if (topBtn) {
      topBtn.textContent = isEn ? `🎲 Sandbox #${currentSeed}` : `🎲 Tình Huống #${currentSeed}`;
      topBtn.title = isEn ? 'Generate seeded random scenario (Unreal 6-DOF Sandbox)' : 'Sinh tình huống ngẫu nhiên theo Seed (Unreal 6-DOF Sandbox)';
    }
    if (!host) return;

    if (phy) {
      const clr = Number(phy.groundClearance) || 0;
      if (clr >= 0.25) checkLiftRevealed = true;
      peakTiltDeg = Math.max(peakTiltDeg, Math.abs(Number(phy.tiltDeg) || 0));
      peakUtilPct = Math.max(peakUtilPct, Number(phy.maxLegUtilPct) || 0);
    }

    const antiSwayOn = win?.SafeLiftUnifiedPhysics?.isActiveAntiSway?.() !== false;
    const sandboxOn = Boolean(st?.autonomousSandboxMode);
    let blackBoxHtml = '';
    if (activeScenario) {
      const seatErrM = phy?.cargoPos ? Math.hypot((phy.cargoPos.x || 0) - activeScenario.missionTarget.x, (phy.cargoPos.z || 0) - activeScenario.missionTarget.z) : 0;
      const bb = evaluateSandboxTelemetryBlackBox({
        scenario: activeScenario,
        telemetry: {
          seatErrorM: seatErrM, maxTiltDeg: peakTiltDeg, maxWllUtilPct: peakUtilPct, collisionCount,
          cableSnapped: Boolean((phy?.cables || []).some((c) => c?.broken)),
          kingpinSheared: Boolean(phy?.transportTelemetry?.kingpinSheared),
          cargoTipped: peakTiltDeg >= 45
        }
      });
      const hz = activeScenario.hazards;
      const cogNote = checkLiftRevealed
        ? `CoG (${hz.hiddenCogOffsetM.x.toFixed(2)}m, ${hz.hiddenCogOffsetM.z.toFixed(2)}m)`
        : (isEn ? 'Hidden — perform 0.3m Check-Lift!' : 'Ẩn — cần Nhớm cáp 0.3m kiểm tra!');
      blackBoxHtml = `
        <div class="bg-slate-900/90 border border-sky-500/40 rounded p-1.5 text-[9px] space-y-0.5 font-mono">
          <div class="text-sky-300 font-bold">${isEn ? activeScenario.summaryEn : activeScenario.summaryVi}</div>
          <div class="text-cyan-300">⛓️ ${isEn ? 'Below-Hook Chain' : 'Chuỗi dưới móc'}: <b>${activeScenario.massChain?.belowHookMassT ?? activeScenario.cargo.massT}t</b> · ${activeScenario.loadRegime || 'heavy'} · WLL ${activeScenario.wllT || '-'}t</div>
          <div class="text-amber-300">⚖️ ${cogNote}</div>
          <div class="text-rose-300">${hz.jammedTwistlocks.active ? `🔐 ${isEn ? `Jammed Twistlocks Rig ${hz.jammedTwistlocks.rigId}:` : `Kẹt gù Moóc ${hz.jammedTwistlocks.rigId}:`} ${hz.jammedTwistlocks.jammedCorners.join(',')}` : (isEn ? '🔓 No jammed twistlocks' : '🔓 Không kẹt gù')}</div>
          <div class="flex justify-between pt-1 border-t border-slate-800 text-emerald-300">
            <span>📊 Black-Box: <b>${bb.score}/100 (${bb.grade})</b></span>
            <span>Max Tilt: ${peakTiltDeg.toFixed(1)}°</span>
          </div>
        </div>`;
    }

    host.innerHTML = `<div class="bg-slate-950/95 p-2.5 rounded-xl border border-sky-500/45 flex flex-col gap-1.5 shadow-xl mb-2">
      <div class="flex items-center justify-between border-b border-slate-800 pb-1">
        <span class="font-bold text-[10.5px] text-sky-300">🎲 ${isEn ? '6.0B Autonomous 6-DOF Random Sandbox' : '6.0B Sandbox 6-DOF & Tình Huống Ngẫu Nhiên'}</span>
        <span class="text-[8.5px] font-mono px-1.5 py-0.5 rounded bg-slate-900 text-sky-300 border border-slate-700">v7.0 AAA</span>
      </div>
      <div class="flex items-center gap-1.5">
        <input id="inp-sandbox-seed" type="number" min="1" max="999999" value="${currentSeed}" class="w-20 bg-slate-900 border border-slate-700 rounded px-1.5 py-1 text-[10px] font-mono text-slate-100" />
        <button type="button" id="btn-sandbox-apply" class="flex-1 py-1 px-2 rounded text-[9.5px] font-bold bg-sky-500/25 text-sky-200 border border-sky-400/60">▶ ${isEn ? 'Load Seed' : 'Chạy Seed'}</button>
        <button type="button" id="btn-sandbox-random" class="py-1 px-2 rounded text-[9.5px] font-bold bg-amber-400 text-slate-950 border border-amber-300">🎲 ${isEn ? 'Random' : 'Ngẫu nhiên'}</button>
      </div>
      <div class="flex items-center gap-1 text-[9px]">
        <button type="button" id="btn-sandbox-mode-ops" class="flex-1 py-0.5 px-1.5 rounded font-bold border ${randomMode === 'realistic_ops' ? 'bg-emerald-500/25 border-emerald-400 text-emerald-200' : 'bg-slate-900 border-slate-700 text-slate-400'}">${isEn ? 'Realistic Ops' : 'Vận hành chuẩn'}</button>
        <button type="button" id="btn-sandbox-mode-stress" class="flex-1 py-0.5 px-1.5 rounded font-bold border ${randomMode === 'stress_test' ? 'bg-rose-500/25 border-rose-400 text-rose-200' : 'bg-slate-900 border-slate-700 text-slate-400'}">${isEn ? 'Stress / Overload' : 'Sự cố quá tải'}</button>
      </div>
      <div class="grid grid-cols-2 gap-1.5 text-[9px]">
        <label class="flex items-center gap-1.5 text-slate-200 cursor-pointer"><input id="chk-sandbox-6dof" type="checkbox" ${sandboxOn ? 'checked' : ''}><span>${isEn ? 'Continuous 6-DOF' : '6-DOF Liên tục'}</span></label>
        <label class="flex items-center gap-1.5 text-slate-200 cursor-pointer"><input id="chk-sandbox-antisway" type="checkbox" ${antiSwayOn ? 'checked' : ''}><span>Active Anti-Sway</span></label>
      </div>
      ${blackBoxHtml}
    </div>`;

    host.querySelector('#btn-sandbox-apply')?.addEventListener('click', () => {
      const v = Number(host.querySelector('#inp-sandbox-seed')?.value) || currentSeed;
      applyScenarioToSim(v);
    });
    host.querySelector('#btn-sandbox-random')?.addEventListener('click', () => {
      applyScenarioToSim(((currentSeed * 1664525 + 1013904223) >>> 0) % 99999 + 1);
    });
    host.querySelector('#btn-sandbox-mode-ops')?.addEventListener('click', () => applyScenarioToSim(currentSeed, { mode: 'realistic_ops' }));
    host.querySelector('#btn-sandbox-mode-stress')?.addEventListener('click', () => applyScenarioToSim(currentSeed, { mode: 'stress_test' }));
    host.querySelector('#chk-sandbox-6dof')?.addEventListener('change', (ev) => {
      const s = getState();
      if (s) s.autonomousSandboxMode = Boolean(ev.target.checked);
    });
    host.querySelector('#chk-sandbox-antisway')?.addEventListener('change', (ev) => {
      win?.SafeLiftUnifiedPhysics?.setActiveAntiSway?.(Boolean(ev.target.checked));
    });
  };

  topBtn?.addEventListener('click', () => {
    const nextSeed = ((currentSeed * 1664525 + 1013904223) >>> 0) % 99999 + 1;
    applyScenarioToSim(nextSeed);
  });
  win?.addEventListener?.('safelift:language-changed', render);
  render();

  const api = { applyScenarioToSim, render, getActiveScenario: () => activeScenario, destroy: () => { topBtn?.remove(); doc.getElementById('random-sandbox-mount')?.remove(); } };
  if (win) win.__SAFELIFT_RANDOM_SANDBOX__ = api;
  return api;
}
