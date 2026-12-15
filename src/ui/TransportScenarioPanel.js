// @purpose: Bảng điều khiển Phương án Xe Đầu Kéo + Rơ-Moóc với bộ lọc 2 chiều 4/4 cổng (Ro-Ro 3 mảnh, SPMT 1-1), Trọng lượng thực, Ứng suất Kingpin & Khóa gù Twistlock
import * as THREE from 'three';
import { syncTransportRigsInScene, getCachedTransferLayout, applyTipperAngleInScene } from '../graphics/TransportRigBuilder.js';
import { createTrailerTwistlockController } from '../graphics/TrailerTwistlockVisuals.js';
import { resolveTractorRealMassKg, resolveTrailerRealMassKg } from '../core/TransportPhysicsProfile.js';
import { listContainerTrailers, listGeneralCargoTrailers, listCompatibleTractorsForTrailer } from '../core/TransportFleetCatalog.js';
import { resolveIsoSpecFromState } from '../core/IsoContainerCatalog.js';
import { resolveIsoLengthFt, isTrailerCompatibleWithCargo } from '../core/TractorTrailerCoupler.js';

const MODE_OPTIONS = Object.freeze([
  { id: 'none', vi: '🚫 Không xe', en: '🚫 No Truck' },
  { id: 'trailer_to_ground', vi: '🚛 Moóc → Đất', en: '🚛 Trailer → Ground' },
  { id: 'ground_to_trailer', vi: '🏗️ Đất → Moóc', en: '🏗️ Ground → Trailer' },
  { id: 'trailer_to_trailer', vi: '🔄 Moóc A → B', en: '🔄 Trailer A → B' }
]);

const esc = (str) => String(str ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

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
    if (!st) return null;
    const layout = syncTransportRigsInScene({ THREE, scene: getScene(), state: st, twistlockVisuals: getTwistlockBridge()?.visuals || null });
    if (resetCargoPose) { win.resetToInitialPreLiftState?.(); win.SafeLiftUnifiedPhysics?.reset?.(); }
    win.sceneRenderer?.invalidateShadows?.();
    win.__SAFELIFT_TRAILER_QUICKBAR__?.sync?.();
    return layout;
  };

  const renderRigSummary = (rig, isEn, cargoWeightT = 22) => {
    const label = rig.rigId === 'B' ? (isEn ? 'Rig B (Target)' : 'Xe B (Tiếp nhận)') : (isEn ? 'Rig A (Primary)' : 'Xe A (Chính)');
    const tName = rig.tractor?.labelEn || rig.tractor?.id || 'Prime Mover';
    const trName = isEn ? (rig.trailer?.en || rig.trailer?.id) : (rig.trailer?.vi || rig.trailer?.id);
    const tcT = +(resolveTractorRealMassKg(rig.tractor) / 1000).toFixed(1);
    const trT = +(resolveTrailerRealMassKg(rig.trailer) / 1000).toFixed(1);
    const cgT = +(Number(cargoWeightT) || 22).toFixed(1);
    const cc = rig.transform.couplingCheck || {};
    const chainNote = rig.adapter ? `<div class="text-[8.5px] font-mono text-sky-300">🔗 3-Piece Ro-Ro + ${esc(rig.adapter.id)}</div>` : '';
    const badge4 = cc.isPpuCoupling
      ? '⚙️ 1-1 SPMT PPU Flange · 0mm xuyên'
      : (cc.isRoro3Piece
        ? `🔗 3-Piece Ro-Ro · 4/4 · Lốp-Gầm +${(cc.wheelUndersideGapM || 0).toFixed(2)}m · 0mm xuyên`
        : `✅ 4/4 · Khe cua ${(cc.straightGapM || 0).toFixed(2)}m · Lốp-Gầm +${(cc.wheelUndersideGapM || 0).toFixed(2)}m · 0mm xuyên`);
    const massLine = rig.rigId === 'A'
      ? (isEn ? `⚖️ Tractor ${tcT}t + Trailer ${trT}t + Cargo ${cgT}t = ${(tcT + trT + cgT).toFixed(1)}t locked` : `⚖️ Đầu kéo ${tcT}t + Moóc ${trT}t + Hàng ${cgT}t = ${(tcT + trT + cgT).toFixed(1)}t nếu quên mở gù`)
      : (isEn ? `⚖️ Tractor ${tcT}t + Trailer ${trT}t (Target)` : `⚖️ Đầu kéo ${tcT}t + Moóc ${trT}t (Làn tiếp nhận)`);
    return `
      <div class="bg-slate-900/90 border border-slate-800 rounded p-1.5 text-[9.5px] space-y-0.5">
        <div class="flex items-center justify-between text-amber-300 font-bold">
          <span>${esc(label)}</span>
          <span class="font-mono text-sky-300">${isEn ? 'Deck' : 'Sàn'} ${rig.transform.deckY.toFixed(2)}m · ${rig.trailer?.twCount || 0} ${isEn ? 'Locks' : 'Gù'}</span>
        </div>
        <div class="text-slate-200 truncate" title="${esc(tName)}">🚛 ${esc(tName)}</div>
        ${chainNote}
        <div class="text-slate-400 truncate" title="${esc(trName)}">🛞 ${esc(trName)}</div>
        <div class="text-[8.5px] font-mono text-amber-200/95">${massLine}</div>
        <div ${rig.rigId === 'A' ? 'id="transport-coupling-badge"' : ''} class="text-[8.5px] font-mono text-emerald-400">${badge4}</div>
      </div>`;
  };

  const renderSelectorsHtml = (st, layout, isEn) => {
    const rigA = layout?.rigs?.[0];
    if (!rigA || !st) return '';
    const spec = resolveIsoSpecFromState(st);
    const isIso = Boolean(spec);
    const cargoLenM = Number(st.L) || spec?.ext?.L || 12.192;
    const ft = resolveIsoLengthFt(spec?.isoCode || '', cargoLenM);
    const isFlatRack = /^22P|^42P|^45P|^L5P|^29P/i.test(spec?.isoCode || '');
    const trailers = isIso
      ? listContainerTrailers(ft, { isoCode: spec?.isoCode || '', isTank: spec?.category === 'tank', isFlatRack }).filter((t) => isTrailerCompatibleWithCargo(t, cargoLenM))
      : listGeneralCargoTrailers({ lengthM: Number(st.L) || 6, widthM: Number(st.W) || 2.4 });
    const tractors = listCompatibleTractorsForTrailer(rigA.trailer);
    const trOpts = trailers.map((t) => `<option value="${esc(t.id)}" ${t.id === rigA.trailer?.id ? 'selected' : ''}>${esc(isEn ? t.en : t.vi)}</option>`).join('');
    const tcOpts = tractors.map((t) => `<option value="${esc(t.id)}" ${t.id === rigA.tractor?.id ? 'selected' : ''}>${esc(t.labelEn || t.id)}</option>`).join('');
    const tipAngle = Math.round(Number(st.transportTipperAngleDeg) || 0);
    const tipperHtml = rigA.trailer?.id === 'CONTAINER_TIPPER_40FT'
      ? `<label class="flex flex-col gap-0.5 pt-1 border-t border-slate-800"><div class="flex justify-between text-amber-300 font-bold"><span>🏗️ ${isEn ? 'Tipper Hydraulic Angle (0°–45°)' : 'Góc nâng Ti Ben (0°–45°)'}</span><span id="val-tipper-angle" class="font-mono">${tipAngle}°</span></div><input type="range" id="inp-tipper-angle" min="0" max="45" step="1" value="${tipAngle}" class="w-full accent-amber-400"></label>`
      : '';
    return `
      <div class="grid grid-cols-1 gap-1 bg-slate-900/70 p-1.5 rounded border border-slate-800 text-[9px]">
        <label class="flex flex-col gap-0.5"><span class="text-slate-400 font-bold">${isEn ? `Trailer A (${trailers.length} cargo-matched)` : `Chọn Rơ-moóc A (${trailers.length} mẫu chở được hàng này)`}</span>
          <select id="sel-transport-trailer-a" class="bg-slate-950 border border-slate-700 rounded px-1.5 py-1 text-[9.5px] text-slate-100">${trOpts}</select></label>
        <label class="flex flex-col gap-0.5"><span class="text-slate-400 font-bold">${isEn ? `Tractor A (${tractors.length} verified 4/4)` : `Chọn Đầu kéo A (${tractors.length} mẫu chuẩn khớp 4/4)`}</span>
          <select id="sel-transport-tractor-a" class="bg-slate-950 border border-slate-700 rounded px-1.5 py-1 text-[9.5px] text-slate-100">${tcOpts}</select></label>
        ${tipperHtml}
      </div>`;
  };

  const renderInterlockSlot = (st, layout, isEn) => {
    if (!layout || layout.mode === 'none') return '';
    const lockState = getTwistlockBridge()?.getUiStatus?.({ state: st, phy: getPhy() }) || null;
    if (!lockState || !lockState.applicable) {
      return `<div class="text-[9px] text-slate-400 bg-slate-900/70 px-2 py-1 rounded border border-slate-800">⛓️ ${isEn ? 'General Cargo — Chain/Strap Lashing Mode (No Twistlocks)' : 'Hàng rời/OOG — Chế độ chằng xích/cáp (Không dùng gù Container)'}</div>`;
    }
    const warnBanner = lockState.lastBlockedMsg
      ? `<div id="transport-twistlock-warning" class="text-[9.5px] font-bold text-rose-200 bg-rose-950/90 border border-rose-500 rounded px-2 py-1">${esc(lockState.lastBlockedMsg)}</div>` : '';
    const rowsHtml = Object.values(lockState.rigs || {}).map((r) => {
      const isLocked = r.status === 'LOCKED', isPartial = r.status === 'PARTIAL_LOCK', isAnim = r.status === 'UNLOCKING' || r.status === 'LOCKING';
      const lockedCnt = Object.values(r.locks || {}).filter((c) => c.status === 'LOCKED').length;
      const badgeCls = (isLocked || isPartial) ? 'bg-rose-500/20 text-rose-300 border-rose-500/60' : (isAnim ? 'bg-amber-500/20 text-amber-300 border-amber-500/60' : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50');
      const badgeTxt = isLocked ? (isEn ? '🔴 4/4 LOCKED' : '🔴 ĐANG KHÓA 4/4') : (isPartial ? (isEn ? `🟠 ${lockedCnt}/4 LOCKED` : `🟠 KHÓA LỆCH ${lockedCnt}/4`) : (isAnim ? (isEn ? '🟡 ROTATING 90°...' : '🟡 ĐANG XOAY GÙ 90°...') : (isEn ? '🟢 0/4 UNLOCKED' : '🟢 ĐÃ MỞ GÙ 4/4')));
      const cornerChips = ['FL', 'FR', 'RL', 'RR'].map((cid) => {
        const cL = r.locks?.[cid]?.status === 'LOCKED';
        return `<button type="button" data-tw-rig="${r.rigId}" data-tw-corner="${cid}" data-tw-action="${cL ? 'unlock' : 'lock'}" class="py-0.5 rounded text-[8.5px] font-mono font-bold border ${cL ? 'bg-rose-900/70 text-rose-200 border-rose-500/60' : 'bg-emerald-900/50 text-emerald-200 border-emerald-500/50'}">${cid}:${cL ? '🔒' : '🔓'}</button>`;
      }).join('');
      return `
        <div class="space-y-1">
          <div class="flex items-center justify-between gap-1">
            <span class="text-[9.5px] font-bold text-slate-200">🔐 ${isEn ? `Chassis ${r.rigId} Twistlocks` : `Khóa Gù Moóc ${r.rigId}`}</span>
            <span ${r.rigId === 'A' ? 'id="transport-twistlock-badge"' : ''} class="text-[8.5px] font-mono font-bold px-1.5 py-0.5 rounded border ${badgeCls}">${badgeTxt}</span>
          </div>
          <div class="grid grid-cols-2 gap-1.5">
            <button type="button" ${r.rigId === 'A' ? 'id="btn-tw-unlock"' : ''} data-tw-rig="${r.rigId}" data-tw-action="unlock" class="py-1 px-2 rounded text-[9.5px] font-bold border ${(isLocked || isPartial) ? 'bg-amber-500 text-slate-950 border-amber-300' : 'bg-slate-900 text-slate-400 border-slate-700'}" ${!isLocked && !isPartial && !isAnim ? 'disabled' : ''}>🔓 ${isEn ? 'Unlock All 4' : 'Mở Khóa 4 Gù'}</button>
            <button type="button" ${r.rigId === 'A' ? 'id="btn-tw-lock"' : ''} data-tw-rig="${r.rigId}" data-tw-action="lock" class="py-1 px-2 rounded text-[9.5px] font-bold border ${!isLocked ? 'bg-sky-500/25 text-sky-200 border-sky-400/60' : 'bg-slate-900 text-slate-500 border-slate-800'}" ${isLocked ? 'disabled' : ''}>🔒 ${isEn ? 'Lock All 4' : 'Khóa 4 Gù'}</button>
          </div>
          <div class="grid grid-cols-4 gap-1">${cornerChips}</div>
        </div>`;
    }).join('');
    return `<div class="border-t border-slate-800 pt-1.5 space-y-1.5" id="transport-twistlock-box">${warnBanner}${rowsHtml}</div>`;
  };

  const renderPanel = () => {
    const st = getState(), isEn = getLang() === 'en', mode = st?.transportMode || 'none', layout = getCachedTransferLayout(st);
    const modeBtns = MODE_OPTIONS.map((opt) => `<button type="button" data-transport-mode="${opt.id}" class="py-1 px-1.5 rounded text-[9.5px] font-bold border ${opt.id === mode ? 'bg-amber-400 text-slate-950 border-amber-300 shadow' : 'bg-slate-900 text-slate-300 border-slate-700'}">${esc(isEn ? opt.en : opt.vi)}</button>`).join('');
    const tel = win.__SAFELIFT_TRANSPORT_PHYSICS__?.getTelemetry?.() || null;
    const stressPct = Math.round(tel?.kingpinStressPct || 0);
    const breakableOn = win.__SAFELIFT_TRANSPORT_PHYSICS__?.isKingpinBreakable?.() !== false;
    const rigsHtml = layout?.rigs?.length
      ? `${renderSelectorsHtml(st, layout, isEn)}${layout.rigs.map((r) => renderRigSummary(r, isEn, Number(st?.weight) || 22)).join('')}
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
      : `<div class="text-[9px] text-slate-400">${isEn ? 'Select transfer mode to spawn verified 4/4 coupled 3D fleet.' : 'Chọn chế độ để hiển thị tổ hợp Đầu kéo & Rơ-moóc 3D chuẩn khớp 4/4.'}</div>`;

    mount.innerHTML = `<div class="bg-slate-950/95 p-2.5 rounded-xl border border-amber-500/50 flex flex-col gap-2 shadow-xl mb-2">
      <div class="flex items-center justify-between border-b border-slate-800 pb-1">
        <span class="font-bold text-[10.5px] text-amber-300">🚛 ${isEn ? '6.0 Strict Coupled Fleet (SI 1:1)' : '6.0 Xe Đầu Kéo & Rơ-Moóc (Khớp 4/4 SI)'}</span>
        <span class="text-[8.5px] font-mono px-1.5 py-0.5 rounded bg-slate-900 text-emerald-300 border border-slate-700">4/4 Strict</span>
      </div>
      <div class="grid grid-cols-2 gap-1.5">${modeBtns}</div>${renderInterlockSlot(st, layout, isEn)}${rigsHtml}</div>`;

    mount.querySelectorAll('[data-transport-mode]').forEach((b) => b.addEventListener('click', () => {
      const s = getState(); if (!s) return; s.transportMode = b.dataset.transportMode || 'none'; syncAll({ resetCargoPose: true }); renderPanel();
    }));
    mount.querySelector('#sel-transport-trailer-a')?.addEventListener('change', (ev) => {
      const s = getState(); if (!s) return; s.transportTrailerAId = ev.target.value || null; s.transportTractorAId = null; s.transportTipperAngleDeg = 0; syncAll({ resetCargoPose: true }); renderPanel();
    });
    mount.querySelector('#inp-tipper-angle')?.addEventListener('input', (ev) => {
      const s = getState(); if (!s) return;
      const deg = Number(ev.target.value) || 0;
      const lbl = mount.querySelector('#val-tipper-angle'); if (lbl) lbl.textContent = `${Math.round(deg)}°`;
      applyTipperAngleInScene({ scene: getScene(), state: s, phy: getPhy(), layout: getCachedTransferLayout(s), angleDeg: deg, rigId: 'A' });
      win.sceneRenderer?.invalidateShadows?.(); win.sceneRenderer?.render?.(1 / 60);
    });
    mount.querySelector('#sel-transport-tractor-a')?.addEventListener('change', (ev) => {
      const s = getState(); if (!s) return; s.transportTractorAId = ev.target.value || null; syncAll({ resetCargoPose: true }); renderPanel();
    });
    mount.querySelector('#btn-transport-randomize')?.addEventListener('click', () => {
      const s = getState(); if (!s) return;
      s.transportTrailerAId = null; s.transportTractorAId = null;
      s.transportSeed = (((Number(s.transportSeed) || 101) * 1664525 + 1013904223) >>> 0) % 1000000;
      syncAll({ resetCargoPose: true }); renderPanel();
    });
    mount.querySelector('#btn-transport-reset-rig')?.addEventListener('click', () => {
      win.resetToInitialPreLiftState?.(); win.SafeLiftUnifiedPhysics?.reset?.(); win.__SAFELIFT_TRANSPORT_PHYSICS__?.reset?.(getScene()); renderPanel();
    });
    mount.querySelector('#chk-kingpin-breakable')?.addEventListener('change', (ev) => win.__SAFELIFT_TRANSPORT_PHYSICS__?.setKingpinBreakable?.(Boolean(ev.target.checked)));
    mount.querySelectorAll('[data-tw-rig]').forEach((b) => b.addEventListener('click', () => {
      const minY = win.__SAFELIFT_TRANSPORT_PHYSICS__?.getTrailerMinY?.(b.dataset.twRig || 'A') || 0;
      getTwistlockBridge()?.toggleRigLock?.(b.dataset.twRig || 'A', b.dataset.twAction === 'lock', { onUpdate: renderPanel, cornerId: b.dataset.twCorner || null, trailerMinY: minY });
      renderPanel();
    }));
  };

  win.addEventListener('safelift:cargo-changed', () => {
    const s = getState();
    if (s) { s.transportTrailerAId = null; s.transportTractorAId = null; s.transportTrailerBId = null; s.transportTractorBId = null; }
    if (s?.transportMode && s.transportMode !== 'none') syncAll({ resetCargoPose: true });
    renderPanel();
  });
  win.addEventListener('safelift:language-changed', renderPanel);
  twistlockCtrl.setOnUpdate?.(renderPanel);
  renderPanel();
  return { refresh: renderPanel, syncAll };
}
