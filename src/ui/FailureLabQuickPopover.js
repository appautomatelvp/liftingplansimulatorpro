// @purpose: Cụm 3 nút Thử Sự Cố Nhanh 1 chạm (Failure Lab) gắn gọn trong popover More: Đứt nhánh tải lớn nhất, Thả rơi tự do 3.5m & Kéo quên mở 1 gù RR, song ngữ VI/EN & Reset lành 100% (SafeLift3D v7.4)
import { pickMaxLoadLiveLeg, isDirectRigidStsMode } from './demo/choreography/PhysicsDrivenDemoAdapter.js';
import { computeAdaptiveTautHookY } from './demo/DemoSmoothTransitions.js';
import { getCachedTransferLayout } from '../graphics/TransportRigBuilder.js';
import {
  CONTRAST_PRESET_IDS,
  cancelContrastPresetTimer,
  getContrastPresetLabels,
  buildContrastPresetsMarkup,
  runFailureLabContrastPreset
} from './FailureLabContrastPresets.js';

function hasActiveTwistlockTrailer(state, win) {
  if (!state?.transportMode || state.transportMode === 'none') return false;
  const il = win?.__SAFELIFT_TWISTLOCK_INTERLOCK__?.getState?.();
  if (il?.rigs?.A) return true;
  const layout = getCachedTransferLayout(state);
  return Boolean(layout?.rigs?.some((r) => (Number(r?.trailer?.twCount) || 0) >= 4));
}

function getFailureLabLabels(isEn = false) {
  return isEn ? {
    title: '⚡ Failure Lab (1-Tap Physics)', snapMax: '✂ Snap Max-Load Sling',
    snapMaxTip: 'Sever the highest-tension sling/chain leg live', freeFall: '⬇ Free-Fall Drop Test',
    freeFallTip: 'Hoist to 3.5m if low, then release all suspension for impact physics',
    jammedRR: '🔒 Jammed Corner RR Lift', jammedRRTip: 'Lock corner RR (90°) while FL/FR/RL unlocked and lift',
    jammedRRDisabled: 'Requires an active container trailer with twistlocks'
  } : {
    title: '⚡ Thử Sự Cố Nhanh (Failure Lab)', snapMax: '✂ Đứt nhánh tải lớn nhất',
    snapMaxTip: 'Cắt đúng nhánh cáp/xích chịu tải cao nhất để xem văng mắt xích & lắc thật', freeFall: '⬇ Thả rơi tự do',
    freeFallTip: 'Tự kéo lên 3.5m nếu đang thấp rồi ngắt treo để thử bung cửa/vỡ thùng/móp vỏ',
    jammedRR: '🔒 Kéo quên mở 1 gù (RR)', jammedRRTip: 'Khóa riêng gù góc RR (90°), mở 3 góc còn lại rồi nhấc thử',
    jammedRRDisabled: 'Chỉ bật khi đang dùng Rơ-moóc có khóa gù Twistlock'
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

  let pendingTimer = null;
  let lastScenario = null;
  let nextContrastRegime = 'heavy';
  const getState = () => win?.__LIFTING_RUNTIME__?.state || win?.__LIFTING_RUNTIME__?.api?.getState?.() || null;
  const getPhy = () => win?.__LIFTING_RUNTIME__?.phy || win?.__LIFTING_RUNTIME__?.api?.getPhy?.() || null;

  const cancelPending = () => { if (pendingTimer !== null) { clearInterval(pendingTimer); pendingTimer = null; } cancelContrastPresetTimer(); };
  const syncUi = () => {
    const st = getState(), L = getFailureLabLabels(st?.lang === 'en');
    const titleEl = section.querySelector('[data-flab-title]'); if (titleEl) titleEl.textContent = L.title;
    const bSnap = doc.getElementById('btn-flab-snap-max'); if (bSnap) { bSnap.textContent = L.snapMax; bSnap.title = L.snapMaxTip; }
    const bFall = doc.getElementById('btn-flab-free-fall'); if (bFall) { bFall.textContent = L.freeFall; bFall.title = L.freeFallTip; }
    const bJam = doc.getElementById('btn-flab-jammed-rr');
    if (bJam) {
      const canJam = hasActiveTwistlockTrailer(st, win);
      bJam.textContent = L.jammedRR; bJam.disabled = !canJam;
      bJam.style.opacity = canJam ? '1' : '0.42'; bJam.style.cursor = canJam ? 'pointer' : 'not-allowed';
      bJam.title = canJam ? L.jammedRRTip : L.jammedRRDisabled;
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
    return { released: 'all_legs', cutIndices };
  };

  const runScenario = (scenarioId, opts = {}) => {
    const immediate = Boolean(opts?.immediate);
    cancelPending();
    const st = getState(), phy = getPhy();
    if (!st || !phy) return { ok: false, reason: 'no_runtime' };
    lastScenario = scenarioId;
    if (CONTRAST_PRESET_IDS.includes(scenarioId)) {
      const cRes = runFailureLabContrastPreset({
        scenarioId, st, phy, win, opts, cutAllAndRelease, nextContrastMode: nextContrastRegime
      });
      if (scenarioId === 'contrast_empty_2t_vs_heavy_30t') nextContrastRegime = (cRes?.regime === 'empty' ? 'heavy' : 'empty');
      return cRes;
    }

    if (scenarioId === 'snap_max_load') {
      if (isDirectRigidStsMode(st)) {
        st.stsAttachMode = 'cable';
        win?.applyStsAttachMode?.('cable');
      }
      st.poseLock = false; phy._setDownActive = false;
      const target = pickMaxLoadLiveLeg({ state: st, phy });
      if (!target) return { ok: false, reason: 'no_live_leg' };
      const idx = target.index;
      if ((phy.groundClearance || 0) < 0.6 && phy.hookTarget && !immediate) {
        phy.hookTarget.y += 1.5; phy.autoHoistActive = true;
      }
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
      return { ok: true, scenarioId, cutIndex: idx, material: matType };
    }

    if (scenarioId === 'free_fall_drop') {
      st.poseLock = false; phy._setDownActive = false;
      const curClr = Math.max(0, Number(phy.groundClearance) || 0);
      const api = win?.__LIFTING_RUNTIME__?.api;
      if (curClr < 2.5) {
        api?.pretensionRig?.();
        const tautY = computeAdaptiveTautHookY({ state: st, phy });
        if (phy.hookTarget) {
          phy.hookTarget.y = Math.max(Number(phy.hookTarget.y) || 0, tautY) + Math.max(0.5, 3.6 - curClr);
          phy.autoHoistActive = true;
        }
      }
      if (curClr >= 2.5 || immediate) {
        if (curClr < 2.5 && api?.stepPhysicsEngine) {
          for (let i = 0; i < 120; i++) {
            api.stepPhysicsEngine(1 / 60);
            win?.SafeLiftDestructionFx?.step?.(1 / 60, { state: st, phy, scene: win?.sceneRenderer?.scene });
          }
          win?.__SAFELIFT_AAA_WATCHDOG__?.markExpectedJump?.(2);
        }
        const res = cutAllAndRelease(st, phy);
        return { ok: true, scenarioId, ...res };
      }
      let ticks = 0;
      pendingTimer = setInterval(() => {
        if (++ticks >= 45 || (Number(getPhy()?.groundClearance) || 0) >= 3.25) { cancelPending(); cutAllAndRelease(getState(), getPhy()); }
      }, 60);
      return { ok: true, scenarioId, stagingHoist: true, targetClearanceM: 3.5 };
    }

    if (scenarioId === 'jammed_corner_rr') {
      if (!hasActiveTwistlockTrailer(st, win)) return { ok: false, reason: 'no_twistlock_trailer' };
      const ctrl = win?.__SAFELIFT_TWISTLOCK_INTERLOCK__;
      if (ctrl) {
        ['FL', 'FR', 'RL'].forEach((cid) => ctrl.toggleRigLock?.('A', false, { cornerId: cid, trailerMinY: 0 }));
        ctrl.toggleRigLock?.('A', true, { cornerId: 'RR', trailerMinY: 0 });
        ctrl.triggerBlockedPulse?.('A', st.lang === 'en');
      }
      st.poseLock = false; phy._setDownActive = false;
      if (phy.hookTarget) { phy.hookTarget.y += 2.2; phy.autoHoistActive = true; }
      return { ok: true, scenarioId, jammedCorner: 'RR', rigId: 'A' };
    }

    return { ok: false, reason: 'unknown_scenario' };
  };

  section.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-flab-act]');
    if (!btn || btn.disabled) return;
    runScenario(btn.getAttribute('data-flab-act'));
    syncUi();
  });

  win?.addEventListener?.('safelift:language-changed', syncUi);
  const moreBtn = doc.getElementById('btn-dock-more'); moreBtn?.addEventListener?.('click', () => setTimeout(syncUi, 15));
  const timer = setInterval(syncUi, 450); syncUi();
  const api = {
    section, syncUi, runScenario, cancelPending, getLastScenario: () => lastScenario,
    isJammedEnabled: () => !Boolean(doc.getElementById('btn-flab-jammed-rr')?.disabled),
    destroy: () => { cancelPending(); clearInterval(timer); win?.removeEventListener?.('safelift:language-changed', syncUi); section.remove(); }
  };
  if (win) win.__SAFELIFT_FAILURE_LAB__ = api;
  return api;
}
