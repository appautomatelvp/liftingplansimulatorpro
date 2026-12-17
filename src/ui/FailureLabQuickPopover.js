// @purpose: Cụm nút Thử Sự Cố Nhanh 1 chạm (Failure Lab) & 5 lệnh Lab/Faults (đứt 1 nhánh tải lớn nhất, thả rơi 3.5m, kẹt 1 gù RR tự bật moóc, contrast presets) <= 245L
import { pickMaxLoadLiveLeg, isDirectRigidStsMode } from './demo/choreography/PhysicsDrivenDemoAdapter.js';
import { computeAdaptiveTautHookY } from './demo/DemoSmoothTransitions.js';
import { getCachedTransferLayout } from '../graphics/TransportRigBuilder.js';
import {
  CONTRAST_PRESET_IDS, cancelContrastPresetTimer, getContrastPresetLabels,
  buildContrastPresetsMarkup, runFailureLabContrastPreset
} from './FailureLabContrastPresets.js';

function hasActiveTwistlockTrailer(state) {
  if (!state?.transportMode || state.transportMode === 'none') return false;
  const il = typeof window !== 'undefined' ? window.__SAFELIFT_TWISTLOCK_INTERLOCK__?.getState?.() : null;
  if (il?.rigs?.A) return true;
  const layout = getCachedTransferLayout(state);
  return Boolean(layout?.rigs?.some((r) => (Number(r?.trailer?.twCount) || 0) >= 4));
}

function getFailureLabLabels(isEn = false) {
  return isEn ? {
    title: '⚡ Failure Lab (1-Tap Physics)', snapMax: '✂ Snap Max-Load Sling',
    snapMaxTip: 'Sever the highest-tension sling/chain leg while suspended', freeFall: '⬇ Free-Fall Drop Test',
    freeFallTip: 'Hoist to 3.5m if low, then release all suspension for impact physics',
    jammedRR: '🔒 Jammed Corner RR Lift', jammedRRTip: 'Lock corner RR (90°) while FL/FR/RL unlocked and lift',
    jammedRRAuto: 'Auto-enables container trailer when inactive'
  } : {
    title: '⚡ Thử Sự Cố Nhanh (Failure Lab)', snapMax: '✂ Đứt nhánh tải lớn nhất',
    snapMaxTip: 'Kéo nhấc nếu đang đặt đất rồi cắt đúng nhánh chịu tải lớn nhất', freeFall: '⬇ Thả rơi tự do',
    freeFallTip: 'Tự kéo lên 3.5m nếu đang thấp rồi ngắt treo để thử bung cửa/vỡ thùng/móp vỏ',
    jammedRR: '🔒 Kéo quên mở 1 gù (RR)', jammedRRTip: 'Khóa riêng gù góc RR (90°), mở 3 góc còn lại rồi nhấc thử',
    jammedRRAuto: 'Tự động bật Rơ-moóc nếu đang chưa gắn xe'
  };
}

export function initFailureLabQuickPopover(doc = typeof document !== 'undefined' ? document : null, win = typeof window !== 'undefined' ? window : null) {
  if (!doc || !doc.body) return null;
  const popover = doc.getElementById('dock-more-popover');
  if (!popover) return null;

  let section = doc.getElementById('sl-failure-lab-section');
  if (!section) {
    section = doc.createElement('div');
    section.id = 'sl-failure-lab-section';
    section.className = 'dock-more-section';
    section.setAttribute('data-testid', 'failure-lab-section');
    section.innerHTML = `
      <div class="dock-more-title" data-flab-title></div>
      <div class="dock-more-row" style="flex-wrap:wrap;gap:5px;">
        <button id="btn-flab-snap-max" type="button" class="pendant-btn !py-0.5 !px-1.5 text-[10px] font-bold text-rose-200 whitespace-nowrap" data-flab-act="snap_max_load"></button>
        <button id="btn-flab-free-fall" type="button" class="pendant-btn !py-0.5 !px-1.5 text-[10px] font-bold text-amber-200 whitespace-nowrap" data-flab-act="free_fall_drop"></button>
        <button id="btn-flab-jammed-rr" type="button" class="pendant-btn !py-0.5 !px-1.5 text-[10px] font-bold text-orange-200 whitespace-nowrap" data-flab-act="jammed_corner_rr"></button>
      </div>
      ${buildContrastPresetsMarkup()}
    `;
    popover.insertBefore(section, popover.firstChild);
  }

  let pendingTimer = null, lastScenario = null, nextContrastRegime = 'heavy';
  const getState = () => win?.__LIFTING_RUNTIME__?.state || win?.__LIFTING_RUNTIME__?.api?.getState?.() || null;
  const getPhy = () => win?.__LIFTING_RUNTIME__?.phy || win?.__LIFTING_RUNTIME__?.api?.getPhy?.() || null;
  const wakeViewport = () => { win?.__SAFELIFT_IDLE_GOVERNOR__?.wake?.(); win?.sceneRenderer?.requestWakeRender?.(4); };
  const setStatus = (msg) => { const el = doc.getElementById('sim-status-text'); if (el && msg) el.textContent = msg; };
  const cancelPending = () => { if (pendingTimer !== null) { clearInterval(pendingTimer); pendingTimer = null; } cancelContrastPresetTimer(); };

  const syncUi = () => {
    const st = getState(), L = getFailureLabLabels(st?.lang === 'en');
    const titleEl = section.querySelector('[data-flab-title]'); if (titleEl) titleEl.textContent = L.title;
    const bSnap = doc.getElementById('btn-flab-snap-max'); if (bSnap) { bSnap.textContent = L.snapMax; bSnap.title = L.snapMaxTip; }
    const bFall = doc.getElementById('btn-flab-free-fall'); if (bFall) { bFall.textContent = L.freeFall; bFall.title = L.freeFallTip; }
    const bJam = doc.getElementById('btn-flab-jammed-rr');
    if (bJam) {
      const canJam = hasActiveTwistlockTrailer(st);
      bJam.textContent = L.jammedRR; bJam.disabled = false;
      bJam.style.opacity = '1'; bJam.style.cursor = 'pointer';
      bJam.title = canJam ? L.jammedRRTip : L.jammedRRAuto;
    }
    const cL = getContrastPresetLabels(st?.lang === 'en', nextContrastRegime);
    const cTitle = section.querySelector('[data-flab-contrast-title]'); if (cTitle) cTitle.textContent = cL.header;
    const bCd = doc.getElementById('btn-flab-contrast-drop'); if (bCd) { bCd.textContent = cL.contrastDrop; bCd.title = cL.contrastDropTip; }
    const bEc = doc.getElementById('btn-flab-eccentric-32t'); if (bEc) { bEc.textContent = cL.eccentric32; bEc.title = cL.eccentric32Tip; }
    const bCh = doc.getElementById('btn-flab-chassis-28t'); if (bCh) { bCh.textContent = cL.chassisDrop28; bCh.title = cL.chassisDrop28Tip; }
  };

  const cutAllAndRelease = (st, phy) => {
    if (isDirectRigidStsMode(st)) {
      st.stsTwistlocksLocked = false;
      const sg = win?.spreaderRootGroup || win?.__LIFTING_RUNTIME__?.spreaderRootGroup || null;
      sg?.userData?.stsSuiteHandle?.setState?.({ locked: false, landed: false }, true);
      win?.SafeLiftUnifiedPhysics?.getSocketGraph?.()?.unlockByTag?.('sts');
      win?.SafeLiftUnifiedPhysics?.getBridge?.()?.removeJoint?.('joint_sts_twistlock');
      for (let i = 0; i < 4; i++) win?.SafeLiftUnifiedPhysics?.cutCable?.(i, 'leg');
      if (phy) phy.freeFall = true;
      return { released: 'sts_twistlocks' };
    }
    const cutIndices = [];
    (st?.gear?.legs || []).forEach((g, i) => {
      if (g && !g.broken) { g.broken = true; cutIndices.push(i); win?.SafeLiftUnifiedPhysics?.cutCable?.(i, 'leg'); }
    });
    (phy?.cables || []).forEach((c) => { if (c && c.role === 'leg') c.broken = true; });
    if (phy) { phy.freeFall = true; phy.shakeAmp = Math.max(phy.shakeAmp || 0, 0.28); }
    setStatus(st?.lang === 'en' ? '💥 Free-fall drop test active — suspension released!' : '💥 Thả rơi tự do mất phanh tời — đang kiểm tra va đập!');
    return { released: 'all_legs', cutIndices };
  };

  const executeSnapMaxLoad = (st, phy) => {
    const target = pickMaxLoadLiveLeg({ state: st, phy });
    if (!target) return { ok: false, reason: 'no_live_leg' };
    const idx = target.index;
    if (Array.isArray(st.gear?.legs) && st.gear.legs[idx]) st.gear.legs[idx].broken = true;
    if (target.simCable) target.simCable.broken = true;
    win?.SafeLiftUnifiedPhysics?.cutCable?.(idx, 'leg');
    const matType = String(st.gear?.legs?.[idx]?.type || st.slingType || 'chain').toLowerCase();
    const diaMm = Number(st.gear?.legs?.[idx]?.diaMm) || (matType === 'chain' ? 16 : 20);
    const cP = phy.cargoPos || { x: 0, y: 2.0, z: 0 }, hP = phy.hookPos || { x: 0, y: 6.5, z: 0 };
    win?.SafeLiftDestructionFx?.onSlingRupture?.({
      linkId: `leg_${idx}`, material: matType,
      breakPos: { x: 0.5 * (cP.x + hP.x), y: 0.5 * (cP.y + hP.y) + 0.3, z: 0.5 * (cP.z + hP.z) },
      tangentDir: { x: cP.x - hP.x, y: cP.y - hP.y, z: cP.z - hP.z },
      snapTensionN: Math.max(12000, (target.tensionT || 4) * 9810), diameterMm: diaMm
    });
    phy.shakeAmp = Math.max(phy.shakeAmp || 0, 0.25);
    setStatus(st?.lang === 'en' ? `⚡ Snapped highest-load sling leg #${idx + 1}!` : `⚡ Đã cắt đứt nhánh tải lớn nhất #${idx + 1} khi treo!`);
    return { ok: true, cutIndex: idx, material: matType };
  };

  const applyJammedCornerLift = (st, phy) => {
    const ctrl = win?.__SAFELIFT_TWISTLOCK_INTERLOCK__;
    if (ctrl) {
      ['FL', 'FR', 'RL'].forEach((cid) => ctrl.toggleRigLock?.('A', false, { cornerId: cid, trailerMinY: 0 }));
      ctrl.toggleRigLock?.('A', true, { cornerId: 'RR', trailerMinY: 0 });
      ctrl.triggerBlockedPulse?.('A', st.lang === 'en');
    }
    st.poseLock = false; phy._setDownActive = false;
    win?.__LIFTING_RUNTIME__?.api?.pretensionRig?.();
    const tautY = computeAdaptiveTautHookY({ state: st, phy });
    if (phy.hookTarget) { phy.hookTarget.y = Math.max(Number(phy.hookTarget.y) || 0, tautY) + 2.2; phy.autoHoistActive = true; }
    setStatus(st?.lang === 'en' ? '🔒 Jammed Corner RR (LOCKED) — hoisting asymmetrically!' : '🔒 Kẹt 1 góc gù moóc RR (KHÓA) — đang nhấc lệch gù!');
    wakeViewport();
  };

  const runScenario = (scenarioId, opts = {}) => {
    const immediate = Boolean(opts?.immediate);
    cancelPending();
    const st = getState(), phy = getPhy();
    if (!st || !phy) return { ok: false, reason: 'no_runtime' };
    lastScenario = scenarioId; wakeViewport();
    if (CONTRAST_PRESET_IDS.includes(scenarioId)) {
      const cRes = runFailureLabContrastPreset({ scenarioId, st, phy, win, opts, cutAllAndRelease, nextContrastMode: nextContrastRegime });
      if (scenarioId === 'contrast_empty_2t_vs_heavy_30t') nextContrastRegime = (cRes?.regime === 'empty' ? 'heavy' : 'empty');
      return cRes;
    }

    if (scenarioId === 'snap_max_load' || scenarioId === 'snap_one_leg') {
      if (isDirectRigidStsMode(st)) { st.stsAttachMode = 'cable'; win?.applyStsAttachMode?.('cable'); }
      st.poseLock = false; phy._setDownActive = false;
      const curClr = Math.max(0, Number(phy.groundClearance) || 0);
      const api = win?.__LIFTING_RUNTIME__?.api;
      if (curClr < 0.45 && !immediate) {
        api?.pretensionRig?.();
        const tautY = computeAdaptiveTautHookY({ state: st, phy });
        if (phy.hookTarget) { phy.hookTarget.y = Math.max(Number(phy.hookTarget.y) || 0, tautY) + 1.8; phy.autoHoistActive = true; }
        let ticks = 0;
        setStatus(st?.lang === 'en' ? '⚡ Hoisting load before snapping max-load leg...' : '⚡ Đang nhấc căng tải trước khi cắt đứt 1 nhánh...');
        pendingTimer = setInterval(() => {
          wakeViewport();
          if (++ticks >= 40 || (Number(getPhy()?.groundClearance) || 0) >= 0.45) {
            cancelPending(); executeSnapMaxLoad(getState(), getPhy());
          }
        }, 60);
        return { ok: true, scenarioId, stagingHoist: true };
      }
      const res = executeSnapMaxLoad(st, phy);
      return res.ok ? { ...res, scenarioId } : res;
    }

    if (scenarioId === 'free_fall_drop') {
      st.poseLock = false; phy._setDownActive = false;
      const curClr = Math.max(0, Number(phy.groundClearance) || 0), api = win?.__LIFTING_RUNTIME__?.api;
      if (curClr < 2.5) {
        api?.pretensionRig?.();
        const tautY = computeAdaptiveTautHookY({ state: st, phy });
        if (phy.hookTarget) { phy.hookTarget.y = Math.max(Number(phy.hookTarget.y) || 0, tautY) + Math.max(0.5, 3.6 - curClr); phy.autoHoistActive = true; }
      }
      if (curClr >= 2.5 || immediate) {
        if (curClr < 2.5 && api?.stepPhysicsEngine) {
          for (let i = 0; i < 120; i++) { api.stepPhysicsEngine(1 / 60); win?.SafeLiftDestructionFx?.step?.(1 / 60, { state: st, phy, scene: win?.sceneRenderer?.scene }); }
          win?.__SAFELIFT_AAA_WATCHDOG__?.markExpectedJump?.(2);
        }
        return { ok: true, scenarioId, ...cutAllAndRelease(st, phy) };
      }
      let ticks = 0;
      setStatus(st?.lang === 'en' ? '💥 Hoisting to 3.5m for free-fall drop...' : '💥 Đang nâng lên 3.5m chuẩn bị thả rơi tự do...');
      pendingTimer = setInterval(() => {
        wakeViewport();
        if (++ticks >= 45 || (Number(getPhy()?.groundClearance) || 0) >= 3.25) { cancelPending(); cutAllAndRelease(getState(), getPhy()); }
      }, 60);
      return { ok: true, scenarioId, stagingHoist: true, targetClearanceM: 3.5 };
    }

    if (scenarioId === 'jammed_corner_rr') {
      if (!hasActiveTwistlockTrailer(st)) {
        st.transportMode = 'trailer_to_ground';
        st.transportTrailerAId = st.transportTrailerAId || 'SKELETON_40FT_STRAIGHT';
        win?.__LIFTING_RUNTIME__?.transportPanel?.syncAll?.({ resetCargoPose: true });
        if (!immediate) {
          let ticks = 0;
          setStatus(st?.lang === 'en' ? '🔒 Mounting trailer & locking RR twistlock...' : '🔒 Đang gắn Rơ-moóc & khóa kẹt 1 góc gù (RR)...');
          pendingTimer = setInterval(() => {
            wakeViewport();
            if (++ticks >= 12 || hasActiveTwistlockTrailer(getState())) { cancelPending(); applyJammedCornerLift(getState(), getPhy()); }
          }, 60);
          return { ok: true, scenarioId, autoEnabledTrailer: true, jammedCorner: 'RR', rigId: 'A' };
        }
      }
      applyJammedCornerLift(st, phy);
      return { ok: true, scenarioId, jammedCorner: 'RR', rigId: 'A' };
    }
    return { ok: false, reason: 'unknown_scenario' };
  };

  section.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-flab-act]');
    if (!btn || btn.disabled) return;
    runScenario(btn.getAttribute('data-flab-act')); syncUi();
  });
  win?.addEventListener?.('safelift:language-changed', syncUi);
  doc.getElementById('btn-dock-more')?.addEventListener?.('click', () => setTimeout(syncUi, 15));
  const timer = setInterval(syncUi, 450); syncUi();
  const api = {
    section, syncUi, runScenario, cancelPending, getLastScenario: () => lastScenario,
    isJammedEnabled: () => !Boolean(doc.getElementById('btn-flab-jammed-rr')?.disabled),
    destroy: () => { cancelPending(); clearInterval(timer); win?.removeEventListener?.('safelift:language-changed', syncUi); section.remove(); }
  };
  if (win) win.__SAFELIFT_FAILURE_LAB__ = api;
  return api;
}
