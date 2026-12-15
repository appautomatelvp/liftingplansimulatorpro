// @purpose: Bảng điều khiển Lộ trình A→B & Xoay hướng (Lift Mission Planner), Dây mồi Tagline (Line of Fire) & Vật cản Hàng hải trong Tab 6
import { DEFAULT_MISSION_PRESETS } from '../core/LiftMissionEngine.js';
import {
  PORT_OBSTACLE_PRESETS,
  evaluateTaglineSafety,
  computeMinObstacleClearance
} from '../core/TaglineAndObstacleEngine.js';
import { createLiftMission3DVisualizer } from './LiftMission3DVisualizer.js';

function esc(str) {
  return String(str ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

export function initLiftMissionUi(doc = typeof document !== 'undefined' ? document : null, win = typeof window !== 'undefined' ? window : null) {
  if (!doc || !win) return null;
  const mount = doc.getElementById('mission-tagline-mount');
  if (!mount) return null;

  const viz = createLiftMission3DVisualizer(win);
  const getState = () => win.__LIFTING_RUNTIME__?.api?.getState?.() || null;
  const getPhy = () => win.__LIFTING_RUNTIME__?.api?.getPhy?.() || null;
  const getLang = () => (getState()?.lang === 'en' ? 'en' : 'vi');

  let selectedPresetId = DEFAULT_MISSION_PRESETS[0].id;
  let customWaypoints = DEFAULT_MISSION_PRESETS[0].waypoints.map((w) => ({ ...w }));
  let customTargetYawDeg = 90;
  let taglineCount = 2;
  let handlerDistM = 8.0;
  const activeObstacleIds = new Set(['hatch_coaming']);
  let progressPct = 0;
  let activeStage = '';

  const localizeTagStatus = (s, isEn) => (isEn ? (s === 'LINE_OF_FIRE' ? 'LINE OF FIRE' : s) : (s === 'LINE_OF_FIRE' ? 'VÙNG NGUY HIỂM' : (s === 'CAUTION' ? 'CẨN TRỌNG' : 'AN TOÀN')));
  const localizeObsStatus = (s, isEn) => (isEn ? s : (s === 'COLLISION' ? 'VA CHẠM' : (s === 'CAUTION' ? 'SÁT BIÊN' : 'AN TOÀN')));

  const getActiveWaypoints = () => customWaypoints.map((wp, idx) => (idx >= 2 ? { ...wp, yawDeg: wp.yawDeg ?? customTargetYawDeg } : { ...wp }));
  const syncTaglineState = () => { const stNow = getState(); if (stNow) { stNow.taglineCount = taglineCount; stNow.taglineHandlerDistM = handlerDistM; } };

  const getActiveObstacles = () => PORT_OBSTACLE_PRESETS.filter((o) => activeObstacleIds.has(o.id));

  const sync3D = (showPath = true) => {
    viz.renderOverlay({
      waypoints: getActiveWaypoints(),
      showPath,
      tagline: { taglineCount, handlerDistM },
      obstacles: getActiveObstacles()
    });
  };

  const renderPanel = () => {
    const lang = getLang();
    const isEn = lang === 'en';
    const st = getState();
    const phy = getPhy();
    const cargoL = Number(st?.L) || 6.0;
    const cargoW = Number(st?.W) || 2.4;
    const cargoH = Number(st?.H) || 2.6;
    const tagEval = evaluateTaglineSafety({
      cargoAttachY: Math.max(1.5, Number(phy?.cargoPos?.y) || 2.5),
      cargoRadiusM: Math.hypot(cargoL, cargoW) * 0.5,
      handlerDistM,
      taglineCount,
      windSpeedMps: Number(st?.windSpeed) || 5.0
    });
    const obEval = computeMinObstacleClearance({
      cargoPos: { x: Number(phy?.cargoPos?.x) || 0, y: Math.max(1.5, Number(phy?.cargoPos?.y) || 2.0), z: Number(phy?.cargoPos?.z) || 0 },
      cargoSize: { x: cargoL, y: cargoH, z: cargoW },
      obstacles: getActiveObstacles()
    });

    const tagBadgeCls = tagEval.status === 'LINE_OF_FIRE'
      ? 'bg-rose-500/20 text-rose-300 border-rose-500/60'
      : (tagEval.status === 'CAUTION' ? 'bg-amber-500/20 text-amber-300 border-amber-500/50' : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40');
    const tagWarnHtml = tagEval.warnings.map((w) => `<div class="text-[10px] px-2 py-1 rounded border ${w.severity === 'CRITICAL' ? 'bg-rose-950/90 border-rose-500/70 text-rose-200 font-bold' : 'bg-amber-950/70 border-amber-500/50 text-amber-200'}">${esc(isEn ? w.en : w.vi)}</div>`).join('');

    const clrLabel = Number.isFinite(obEval.minClearanceM) ? `${obEval.minClearanceM.toFixed(2)} m (${localizeObsStatus(obEval.status, isEn)})` : '—';
    const stageText = activeStage || (isEn ? 'Ready at Point A' : 'Sẵn sàng tại điểm A');

    mount.innerHTML = `
      <div class="bg-slate-950/95 p-2.5 rounded-xl border border-cyan-500/45 flex flex-col gap-2 shadow-xl">
        <div class="flex items-center justify-between border-b border-slate-800 pb-1.5">
          <span class="font-bold text-xs text-cyan-300">🧭 ${isEn ? '6.3 Lift Mission A → B · Yaw · Tagline & Obstacles' : '6.3 Hành trình A → B · Xoay hướng · Dây mồi & Vật cản'}</span>
          <span id="mission-progress-badge" class="text-[9px] font-mono font-bold px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-300 border border-cyan-500/40">${progressPct.toFixed(0)}%</span>
        </div>

        <div class="space-y-1.5 text-[10px]">
          <label class="text-slate-300 font-semibold block">${isEn ? 'Mission Route Preset (A → Waypoints → B):' : 'Kịch bản lộ trình mẫu (A → Trung gian → B):'}</label>
          <select id="sel-mission-preset" class="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-slate-200 text-[10px]">
            ${DEFAULT_MISSION_PRESETS.map((p) => `<option value="${p.id}" ${p.id === selectedPresetId ? 'selected' : ''}>${esc(isEn ? p.titleEn : p.titleVi)}</option>`).join('')}
          </select>
          <div class="flex items-center justify-between gap-2 bg-slate-900 px-2 py-1 rounded border border-slate-800">
            <label for="inp-mission-yaw" class="text-slate-300">${isEn ? 'Target Rotation Yaw (°):' : 'Góc xoay kiện tại đích (°):'}</label>
            <input id="inp-mission-yaw" type="number" min="-180" max="180" step="15" value="${customTargetYawDeg}" class="w-16 bg-slate-950 border border-slate-700 rounded px-1.5 py-0.5 text-amber-300 font-mono text-right">
          </div>
          <div class="bg-slate-900/90 p-1.5 rounded border border-slate-800 space-y-1">
            <div class="flex items-center justify-between">
              <span class="text-[9px] font-bold text-cyan-300">📍 ${isEn ? 'Waypoints (X · Y · Z · Yaw°)' : 'Điểm dẫn hướng (X · Y · Z · Góc xoay°)'}</span>
              <button type="button" id="btn-wp-add" class="px-1.5 py-0.5 rounded bg-cyan-700/80 hover:bg-cyan-600 text-white text-[9px] font-bold">+ ${isEn ? 'Add WP' : 'Thêm điểm'}</button>
            </div>
            <div id="mission-wp-list" class="space-y-1 max-h-28 overflow-y-auto">
              ${customWaypoints.map((wp, i) => `
                <div class="grid grid-cols-5 gap-1 items-center text-[9px] font-mono">
                  <input type="number" step="0.5" data-wp-idx="${i}" data-wp-k="x" value="${wp.x}" title="X(m)" class="bg-slate-950 border border-slate-700 rounded px-1 py-0.5 text-slate-200">
                  <input type="number" step="0.5" data-wp-idx="${i}" data-wp-k="y" value="${wp.y}" title="Y(m)" class="bg-slate-950 border border-slate-700 rounded px-1 py-0.5 text-slate-200">
                  <input type="number" step="0.5" data-wp-idx="${i}" data-wp-k="z" value="${wp.z}" title="Z(m)" class="bg-slate-950 border border-slate-700 rounded px-1 py-0.5 text-slate-200">
                  <input type="number" step="15" data-wp-idx="${i}" data-wp-k="yawDeg" value="${wp.yawDeg || 0}" title="${isEn ? 'Yaw°' : 'Góc xoay°'}" class="bg-slate-950 border border-slate-700 rounded px-1 py-0.5 text-amber-300">
                  <button type="button" data-wp-del="${i}" class="px-1 py-0.5 rounded bg-rose-900/70 hover:bg-rose-700 text-rose-200 font-bold" ${customWaypoints.length <= 2 ? 'disabled' : ''}>✕</button>
                </div>
              `).join('')}
            </div>
          </div>
          <div class="grid grid-cols-3 gap-1.5 pt-0.5">
            <button type="button" id="btn-mission-play" class="py-1.5 rounded bg-emerald-600/80 hover:bg-emerald-500 text-white font-bold text-[10px]">▶ ${isEn ? 'Run A→B' : 'Chạy A→B'}</button>
            <button type="button" id="btn-mission-stop" class="py-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-600 font-bold text-[10px]">⏸ ${isEn ? 'Pause' : 'Dừng'}</button>
            <button type="button" id="btn-mission-reset" class="py-1.5 rounded bg-slate-800 hover:bg-slate-700 text-amber-300 border border-slate-600 font-bold text-[10px]">↺ ${isEn ? 'Reset A' : 'Về A'}</button>
          </div>
          <div id="mission-stage-lbl" class="text-[9px] font-mono text-cyan-300">${esc(stageText)}</div>
        </div>

        <div class="border-t border-slate-800 pt-2 space-y-1.5 text-[10px]">
          <div class="flex items-center justify-between">
            <span class="font-bold text-slate-200">🪢 ${isEn ? 'Tagline & Line of Fire' : 'Dây mồi & Vùng rơi nguy hiểm'}</span>
            <span id="tagline-status-badge" class="text-[9px] font-mono font-bold px-1.5 py-0.5 rounded border ${tagBadgeCls}">${localizeTagStatus(tagEval.status, isEn)} · ${tagEval.angleDeg}°</span>
          </div>
          <div class="grid grid-cols-2 gap-2">
            <div>
              <label class="text-slate-400 block mb-0.5">${isEn ? 'Taglines:' : 'Số dây mồi:'}</label>
              <select id="sel-tagline-count" class="w-full bg-slate-900 border border-slate-700 rounded px-1.5 py-1 text-slate-200">
                <option value="0" ${taglineCount === 0 ? 'selected' : ''}>0 (${isEn ? 'Off' : 'Tắt'})</option>
                <option value="1" ${taglineCount === 1 ? 'selected' : ''}>1 (${isEn ? 'Single' : '1 dây'})</option>
                <option value="2" ${taglineCount === 2 ? 'selected' : ''}>2 (${isEn ? 'Opposed' : '2 dây đối xứng'})</option>
              </select>
            </div>
            <div>
              <label class="text-slate-400 block mb-0.5">${isEn ? 'Stand-off (m):' : 'Cự ly đứng (m):'}</label>
              <input id="inp-tagline-dist" type="number" min="1" max="25" step="0.5" value="${handlerDistM}" class="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-amber-300 font-mono">
            </div>
          </div>
          <div class="text-[9px] text-slate-400 font-mono">${isEn ? 'Drop Zone R:' : 'Bán kính vùng rơi:'} ${tagEval.dropZoneRadiusM} m · ${isEn ? 'Sway damp:' : 'Ghìm lắc:'} ${Math.round((1 - tagEval.swayDampingFactor) * 100)}%</div>
          ${tagWarnHtml}
        </div>

        <div class="border-t border-slate-800 pt-2 space-y-1 text-[10px]">
          <div class="flex items-center justify-between">
            <span class="font-bold text-slate-200">🚢 ${isEn ? 'Marine & Port Obstacles' : 'Vật cản Hiện trường Hàng hải'}</span>
            <span id="obstacle-clearance-badge" class="text-[9px] font-mono font-bold text-amber-300">${clrLabel}</span>
          </div>
          <div class="grid grid-cols-1 gap-1">
            ${PORT_OBSTACLE_PRESETS.map((ob) => `
              <label class="flex items-center gap-1.5 text-slate-300 cursor-pointer">
                <input type="checkbox" data-obstacle-id="${ob.id}" ${activeObstacleIds.has(ob.id) ? 'checked' : ''} class="accent-amber-400">
                <span>${esc(isEn ? ob.titleEn : ob.titleVi)}</span>
              </label>
            `).join('')}
          </div>
        </div>
      </div>
    `;

    mount.querySelector('#sel-mission-preset')?.addEventListener('change', (e) => {
      selectedPresetId = e.target.value;
      const p = DEFAULT_MISSION_PRESETS.find((x) => x.id === selectedPresetId);
      if (p) {
        customWaypoints = p.waypoints.map((w) => ({ ...w }));
        customTargetYawDeg = p.waypoints[p.waypoints.length - 1].yawDeg;
      }
      sync3D(true);
      renderPanel();
    });
    mount.querySelector('#btn-wp-add')?.addEventListener('click', () => {
      const last = customWaypoints[customWaypoints.length - 1] || { x: 0, y: 8, z: 0, yawDeg: 0 };
      customWaypoints.push({ label: `WP${customWaypoints.length + 1}`, x: last.x + 2, y: last.y, z: last.z, yawDeg: last.yawDeg || 0 });
      sync3D(true);
      renderPanel();
    });
    mount.querySelectorAll('[data-wp-idx]').forEach((inp) => {
      inp.addEventListener('change', () => {
        const idx = Number(inp.dataset.wpIdx);
        const k = inp.dataset.wpK;
        if (customWaypoints[idx] && k) customWaypoints[idx][k] = Number(inp.value) || 0;
        sync3D(true);
      });
    });
    mount.querySelectorAll('[data-wp-del]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (customWaypoints.length <= 2) return;
        customWaypoints.splice(Number(btn.dataset.wpDel), 1);
        sync3D(true);
        renderPanel();
      });
    });
    mount.querySelector('#inp-mission-yaw')?.addEventListener('change', (e) => {
      customTargetYawDeg = Math.max(-180, Math.min(180, Number(e.target.value) || 0));
      sync3D(true);
    });
    mount.querySelector('#sel-tagline-count')?.addEventListener('change', (e) => {
      taglineCount = Number(e.target.value) || 0;
      syncTaglineState();
      sync3D(true);
      renderPanel();
    });
    mount.querySelector('#inp-tagline-dist')?.addEventListener('change', (e) => {
      handlerDistM = Math.max(1, Math.min(25, Number(e.target.value) || 8));
      syncTaglineState();
      sync3D(true);
      renderPanel();
    });
    mount.querySelectorAll('[data-obstacle-id]').forEach((cb) => {
      cb.addEventListener('change', () => {
        if (cb.checked) activeObstacleIds.add(cb.dataset.obstacleId);
        else activeObstacleIds.delete(cb.dataset.obstacleId);
        sync3D(true);
        renderPanel();
      });
    });

    mount.querySelector('#btn-mission-play')?.addEventListener('click', () => {
      syncTaglineState();
      viz.start({
        waypoints: getActiveWaypoints(),
        tagline: { taglineCount, handlerDistM },
        obstacles: getActiveObstacles(),
        onTick: ({ sample, clearance }) => {
          const tickEn = getLang() === 'en';
          progressPct = sample.progressPct;
          activeStage = `${sample.activeLabel} · ${tickEn ? 'Yaw' : 'Góc xoay'} ${sample.yawDeg.toFixed(0)}°`;
          const pb = doc.getElementById('mission-progress-badge');
          const sl = doc.getElementById('mission-stage-lbl');
          const ob = doc.getElementById('obstacle-clearance-badge');
          if (pb) pb.textContent = `${sample.progressPct.toFixed(0)}%`;
          if (sl) sl.textContent = activeStage;
          if (ob && Number.isFinite(clearance.minClearanceM)) ob.textContent = `${clearance.minClearanceM.toFixed(2)} m (${localizeObsStatus(clearance.status, tickEn)})`;
        }
      });
    });
    mount.querySelector('#btn-mission-stop')?.addEventListener('click', () => viz.stop());
    mount.querySelector('#btn-mission-reset')?.addEventListener('click', () => {
      viz.reset({ waypoints: getActiveWaypoints(), tagline: { taglineCount, handlerDistM }, obstacles: getActiveObstacles() });
      progressPct = 0;
      activeStage = isEn ? 'Reset to Point A' : 'Đã về điểm A';
      renderPanel();
    });
  };

  win.addEventListener('safelift:language-changed', renderPanel);
  renderPanel();
  return { refresh: renderPanel, sync3D };
}
