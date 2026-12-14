// @purpose: Bảng điều khiển Phương án Xe Đầu Kéo + Rơ-Moóc (Đất ↔ Moóc, Moóc ↔ Đất, Moóc A ↔ Moóc B), ghép ngẫu nhiên & Khóa gù Twistlock trong Tab 6
import * as THREE from 'three';
import { syncTransportRigsInScene, getCachedTransferLayout } from '../graphics/TransportRigBuilder.js';
import { createTrailerTwistlockController } from '../graphics/TrailerTwistlockVisuals.js';
import { resolveTractorRealMassKg, resolveTrailerRealMassKg } from '../core/TransportPhysicsProfile.js';

const MODE_OPTIONS = Object.freeze([
  { id: 'none', vi: '🚫 Không xe', en: '🚫 No Truck' },
  { id: 'trailer_to_ground', vi: '🚛 Moóc → Đất', en: '🚛 Trailer → Ground' },
  { id: 'ground_to_trailer', vi: '🏗️ Đất → Moóc', en: '🏗️ Ground → Trailer' },
  { id: 'trailer_to_trailer', vi: '🔄 Moóc A → B', en: '🔄 Trailer A → B' }
]);

function esc(str) {
  return String(str ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

export function initTransportScenarioPanel(doc = typeof document !== 'undefined' ? document : null, win = typeof window !== 'undefined' ? window : null) {
  if (!doc || !win) return null;
  const mount = doc.getElementById('transport-scenario-mount');
  if (!mount) return null;

  const getApi = () => win.__LIFTING_RUNTIME__?.api || null;
  const getState = () => getApi()?.getState?.() || null;
  const getPhy = () => getApi()?.getPhy?.() || null;
  const getScene = () => win.sceneRenderer?.scene || null;
  const getLang = () => (getState()?.lang === 'en' ? 'en' : 'vi');

  const twistlockCtrl = createTrailerTwistlockController(win);
  const getTwistlockBridge = () => twistlockCtrl || win.__SAFELIFT_TWISTLOCK_INTERLOCK__ || null;

  const syncAll = ({ resetCargoPose = false } = {}) => {
    const st = getState();
    const scene = getScene();
    if (!st) return null;
    const layout = syncTransportRigsInScene({
      THREE,
      scene,
      state: st,
      twistlockVisuals: getTwistlockBridge()?.visuals || null
    });
    if (resetCargoPose) {
      win.resetToInitialPreLiftState?.();
      win.SafeLiftUnifiedPhysics?.reset?.();
    }
    win.sceneRenderer?.invalidateShadows?.();
    win.sceneRenderer?.render?.(1 / 60);
    return layout;
  };

  const renderRigSummary = (rig, isEn, cargoWeightT = 22) => {
    const label = rig.rigId === 'B' ? (isEn ? 'Rig B (Target)' : 'Xe B (Tiếp nhận)') : (isEn ? 'Rig A (Primary)' : 'Xe A (Chính)');
    const tName = rig.tractor?.labelEn || rig.tractor?.id || 'Prime Mover';
    const trName = isEn ? (rig.trailer?.en || rig.trailer?.id) : (rig.trailer?.vi || rig.trailer?.id);
    const tcT = +(resolveTractorRealMassKg(rig.tractor) / 1000).toFixed(1);
    const trT = +(resolveTrailerRealMassKg(rig.trailer) / 1000).toFixed(1);
    const cgT = +(Number(cargoWeightT) || 22).toFixed(1);
    const sumT = +(tcT + trT + cgT).toFixed(1);
    const kp = rig.transform.kpInRig;
    const massLine = rig.rigId === 'A'
      ? (isEn ? `⚖️ Tractor ${tcT}t + Trailer ${trT}t + Cargo ${cgT}t = ${sumT}t locked` : `⚖️ Đầu kéo ${tcT}t + Moóc ${trT}t + Hàng ${cgT}t = ${sumT}t nếu quên mở gù`)
      : (isEn ? `⚖️ Tractor ${tcT}t + Trailer ${trT}t (Target Lane)` : `⚖️ Đầu kéo ${tcT}t + Moóc ${trT}t (Làn tiếp nhận)`);
    return `
      <div class="bg-slate-900/90 border border-slate-800 rounded p-1.5 text-[9.5px] space-y-0.5">
        <div class="flex items-center justify-between text-amber-300 font-bold">
          <span>${esc(label)}</span>
          <span class="font-mono text-sky-300">${isEn ? 'Deck' : 'Sàn'} ${rig.transform.deckY.toFixed(2)}m · ${rig.trailer?.twCount || 0} ${isEn ? 'Locks' : 'Gù'}</span>
        </div>
        <div class="text-slate-200 truncate" title="${esc(tName)}">🚛 ${esc(tName)}</div>
        <div class="text-slate-400 truncate" title="${esc(trName)}">🛞 ${esc(trName)}</div>
        <div class="text-[8.5px] font-mono text-amber-200/95">${massLine}</div>
        <div class="text-[8.5px] font-mono text-emerald-400">Kingpin ↔ 5th-Wheel SI: (${kp[0].toFixed(2)}, ${kp[1].toFixed(2)}, ${kp[2].toFixed(2)}) m</div>
      </div>`;
  };

  const renderInterlockSlot = (st, layout, isEn) => {
    if (!layout || layout.mode === 'none') return '';
    const bridge = getTwistlockBridge();
    const lockState = bridge?.getUiStatus?.({ state: st, phy: getPhy() }) || null;
    if (!lockState || !lockState.applicable) {
      return `<div class="text-[9px] text-slate-400 bg-slate-900/70 px-2 py-1 rounded border border-slate-800">⛓️ ${isEn ? 'General Cargo — Chain/Strap Lashing Mode (No Container Twistlocks)' : 'Hàng rời/OOG — Chế độ chằng xích/cáp (Không dùng gù Container)'}</div>`;
    }
    const rigList = Object.values(lockState.rigs || {});
    const warnBanner = lockState.lastBlockedMsg
      ? `<div id="transport-twistlock-warning" class="text-[9.5px] font-bold text-rose-200 bg-rose-950/90 border border-rose-500 rounded px-2 py-1">${esc(lockState.lastBlockedMsg)}</div>`
      : '';
    const rowsHtml = rigList.map((r) => {
      const isLocked = r.status === 'LOCKED';
      const isPartial = r.status === 'PARTIAL_LOCK';
      const isAnim = r.status === 'UNLOCKING' || r.status === 'LOCKING';
      const lockedCnt = Object.values(r.locks || {}).filter((c) => c.status === 'LOCKED').length;
      const badgeCls = (isLocked || isPartial)
        ? 'bg-rose-500/20 text-rose-300 border-rose-500/60'
        : (isAnim ? 'bg-amber-500/20 text-amber-300 border-amber-500/60' : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50');
      const badgeTxt = isLocked
        ? (isEn ? '🔴 4/4 LOCKED' : '🔴 ĐANG KHÓA 4/4')
        : (isPartial ? (isEn ? `🟠 ${lockedCnt}/4 LOCKED` : `🟠 KHÓA LỆCH ${lockedCnt}/4`)
          : (isAnim ? (isEn ? '🟡 ROTATING 90°...' : '🟡 ĐANG XOAY GÙ 90°...') : (isEn ? '🟢 0/4 UNLOCKED' : '🟢 ĐÃ MỞ GÙ 4/4')));
      const idAttrU = r.rigId === 'A' ? 'id="btn-tw-unlock"' : '';
      const idAttrL = r.rigId === 'A' ? 'id="btn-tw-lock"' : '';
      const badgeId = r.rigId === 'A' ? 'id="transport-twistlock-badge"' : '';
      const cornerChips = ['FL', 'FR', 'RL', 'RR'].map((cid) => {
        const cLocked = r.locks?.[cid]?.status === 'LOCKED';
        const cCls = cLocked ? 'bg-rose-900/70 text-rose-200 border-rose-500/60' : 'bg-emerald-900/50 text-emerald-200 border-emerald-500/50';
        return `<button type="button" data-tw-rig="${r.rigId}" data-tw-corner="${cid}" data-tw-action="${cLocked ? 'unlock' : 'lock'}" class="py-0.5 rounded text-[8.5px] font-mono font-bold border ${cCls}" title="${cid}">${cid}:${cLocked ? '🔒' : '🔓'}</button>`;
      }).join('');
      return `
        <div class="space-y-1">
          <div class="flex items-center justify-between gap-1">
            <span class="text-[9.5px] font-bold text-slate-200">🔐 ${isEn ? `Chassis ${r.rigId} Twistlocks` : `Khóa Gù Moóc ${r.rigId}`}</span>
            <span ${badgeId} class="text-[8.5px] font-mono font-bold px-1.5 py-0.5 rounded border ${badgeCls}">${badgeTxt}</span>
          </div>
          <div class="grid grid-cols-2 gap-1.5">
            <button type="button" ${idAttrU} data-tw-rig="${r.rigId}" data-tw-action="unlock" class="py-1 px-2 rounded text-[9.5px] font-bold border ${(isLocked || isPartial) ? 'bg-amber-500 text-slate-950 border-amber-300' : 'bg-slate-900 text-slate-400 border-slate-700'}" ${!isLocked && !isPartial && !isAnim ? 'disabled' : ''}>🔓 ${isEn ? 'Unlock All 4' : 'Mở Khóa 4 Gù'}</button>
            <button type="button" ${idAttrL} data-tw-rig="${r.rigId}" data-tw-action="lock" class="py-1 px-2 rounded text-[9.5px] font-bold border ${!isLocked ? 'bg-sky-500/25 text-sky-200 border-sky-400/60' : 'bg-slate-900 text-slate-500 border-slate-800'}" ${isLocked ? 'disabled' : ''}>🔒 ${isEn ? 'Lock All 4' : 'Khóa 4 Gù'}</button>
          </div>
          <div class="grid grid-cols-4 gap-1">${cornerChips}</div>
        </div>`;
    }).join('');
    return `<div class="border-t border-slate-800 pt-1.5 space-y-1.5" id="transport-twistlock-box">${warnBanner}${rowsHtml}</div>`;
  };

  const renderPanel = () => {
    const st = getState();
    const isEn = getLang() === 'en';
    const mode = st?.transportMode || 'none';
    const layout = getCachedTransferLayout(st);

    const modeBtns = MODE_OPTIONS.map((opt) => {
      const on = opt.id === mode;
      const cls = on
        ? 'py-1 px-1.5 rounded text-[9.5px] font-bold border bg-amber-400 text-slate-950 border-amber-300 shadow'
        : 'py-1 px-1.5 rounded text-[9.5px] font-semibold border bg-slate-900 text-slate-300 border-slate-700 hover:border-slate-500';
      return `<button type="button" data-transport-mode="${opt.id}" class="${cls}">${esc(isEn ? opt.en : opt.vi)}</button>`;
    }).join('');

    const tel = win.__SAFELIFT_TRANSPORT_PHYSICS__?.getTelemetry?.() || null;
    const stressPct = Math.round(tel?.kingpinStressPct || 0);
    const breakableOn = win.__SAFELIFT_TRANSPORT_PHYSICS__?.isKingpinBreakable?.() !== false;
    const cargoW = Number(st?.weight) || 22;
    const rigsHtml = layout?.rigs?.length
      ? `${layout.rigs.map((r) => renderRigSummary(r, isEn, cargoW)).join('')}
         <div class="bg-slate-900/90 border border-slate-800 rounded p-1.5 space-y-1">
           <div class="flex items-center justify-between text-[9px] font-mono">
             <span class="text-slate-300 font-bold">🔩 ${isEn ? 'Kingpin Stress (125 kN)' : 'Ứng suất Chốt Kingpin (125 kN)'}</span>
             <span id="transport-kingpin-stress-val" class="${stressPct >= 75 ? 'text-rose-400 font-bold' : 'text-emerald-400'}">${tel?.kingpinSheared ? '💥 SHEARED' : `${stressPct}%`}</span>
           </div>
           <div class="w-full h-1.5 bg-slate-800 rounded overflow-hidden"><div id="transport-kingpin-stress-bar" class="h-full ${stressPct >= 75 ? 'bg-rose-500' : 'bg-amber-400'}" style="width:${Math.min(100, stressPct)}%"></div></div>
           <label class="flex items-center gap-1.5 text-[9px] text-slate-300 cursor-pointer"><input type="checkbox" id="chk-kingpin-breakable" ${breakableOn ? 'checked' : ''}><span>${isEn ? 'Breakable Kingpin on Overload' : 'Bứt gãy Kingpin khi quá tải'}</span></label>
         </div>
         <div class="grid grid-cols-2 gap-1.5">
           <button type="button" id="btn-transport-randomize" class="py-1 px-2 rounded text-[9.5px] font-bold bg-slate-800 hover:bg-slate-700 text-amber-300 border border-slate-600">🎲 ${isEn ? 'Random Pair' : 'Đổi cặp Xe'}</button>
           <button type="button" id="btn-transport-reset-rig" class="py-1 px-2 rounded text-[9.5px] font-bold bg-slate-800 hover:bg-slate-700 text-sky-300 border border-slate-600">↺ ${isEn ? 'Lower & Reset' : 'Hạ & Reset Xe'}</button>
         </div>`
      : `<div class="text-[9px] text-slate-400">${isEn ? 'Select Trailer → Ground / Ground → Trailer / Trailer A → B to spawn coupled 3D fleet.' : 'Chọn Moóc → Đất / Đất → Moóc / Moóc A → B để hiển thị tổ hợp Đầu kéo & Rơ-moóc 3D.'}</div>`;

    mount.innerHTML = `
      <div class="bg-slate-950/95 p-2.5 rounded-xl border border-amber-500/50 flex flex-col gap-2 shadow-xl mb-2">
        <div class="flex items-center justify-between border-b border-slate-800 pb-1">
          <span class="font-bold text-[10.5px] text-amber-300">🚛 ${isEn ? '6.0 Tractor + Trailer Transfer (SI 1:1)' : '6.0 Xe Đầu Kéo & Rơ-Moóc (Hệ Mét SI)'}</span>
          <span class="text-[8.5px] font-mono px-1.5 py-0.5 rounded bg-slate-900 text-sky-300 border border-slate-700">${isEn ? '18×32 Fleet' : 'Đội xe 18×32'}</span>
        </div>
        <div class="grid grid-cols-2 gap-1.5">${modeBtns}</div>
        ${rigsHtml}
        ${renderInterlockSlot(st, layout, isEn)}
      </div>
    `;

    mount.querySelectorAll('[data-transport-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const curSt = getState();
        if (!curSt) return;
        curSt.transportMode = btn.dataset.transportMode || 'none';
        syncAll({ resetCargoPose: true });
        renderPanel();
      });
    });
    mount.querySelector('#btn-transport-randomize')?.addEventListener('click', () => {
      const curSt = getState();
      if (!curSt) return;
      curSt.transportSeed = (((Number(curSt.transportSeed) || 101) * 1664525 + 1013904223) >>> 0) % 1000000;
      syncAll({ resetCargoPose: true });
      renderPanel();
    });
    mount.querySelector('#btn-transport-reset-rig')?.addEventListener('click', () => {
      win.resetToInitialPreLiftState?.();
      win.SafeLiftUnifiedPhysics?.reset?.();
      win.__SAFELIFT_TRANSPORT_PHYSICS__?.reset?.(getScene());
      renderPanel();
    });
    mount.querySelector('#chk-kingpin-breakable')?.addEventListener('change', (ev) => {
      win.__SAFELIFT_TRANSPORT_PHYSICS__?.setKingpinBreakable?.(Boolean(ev.target.checked));
    });
    mount.querySelectorAll('[data-tw-rig]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const targetLock = btn.dataset.twAction === 'lock';
        const cornerId = btn.dataset.twCorner || null;
        const trailerMinY = win.__SAFELIFT_TRANSPORT_PHYSICS__?.getTrailerMinY?.(btn.dataset.twRig || 'A') || 0;
        getTwistlockBridge()?.toggleRigLock?.(btn.dataset.twRig || 'A', targetLock, { onUpdate: renderPanel, cornerId, trailerMinY });
        renderPanel();
      });
    });
  };

  win.addEventListener('safelift:cargo-changed', () => {
    const st = getState();
    if (st?.transportMode && st.transportMode !== 'none') syncAll({ resetCargoPose: true });
    renderPanel();
  });
  win.addEventListener('safelift:language-changed', renderPanel);
  twistlockCtrl.setOnUpdate?.(renderPanel);
  renderPanel();
  return { refresh: renderPanel, syncAll };
}
