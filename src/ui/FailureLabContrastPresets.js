// @purpose: Cụm 3 Preset Đối Chứng Trọng Lượng & Va Đập 1 chạm trong Failure Lab (2.25t Rỗng vs 30.48t Đầy, Đứt lệch tâm dây chuyền 32t, Sập hàng 28t xuống Rơ-moóc)
export const CONTRAST_PRESET_IDS = Object.freeze([
  'contrast_empty_2t_vs_heavy_30t',
  'eccentric_snap_32t',
  'heavy_drop_chassis_28t'
]);
let _contrastTimer = null;
export function cancelContrastPresetTimer() {
  if (_contrastTimer !== null) { clearInterval(_contrastTimer); _contrastTimer = null; }
}

export function getContrastPresetLabels(isEn = false, toggleState = 'heavy') {
  const nextMass = toggleState === 'empty' ? '2.25t' : '30.48t';
  return isEn ? {
    header: '⚖️ v9.3 Mass & Impact Contrast',
    contrastDrop: `📉 Contrast Drop (${nextMass})`,
    contrastDropTip: 'Alternate 2.25t Empty vs 30.48t Heavy 3.2m drop onto quay/dunnage',
    eccentric32: '💥 32t Eccentric Cascade Snap',
    eccentric32Tip: '32t off-center lift -> snap max leg -> nose-dive, cascade snap & corner dent',
    chassisDrop28: '🚛 28t Drop-on-Chassis Shock',
    chassisDrop28Tip: '28t free-fall onto trailer deck -> bump-stop bottom-out, tractor jerk & 125kN kingpin shear'
  } : {
    header: '⚖️ Đối Chứng Trọng Lượng & Va Đập (v9.3)',
    contrastDrop: `📉 Rơi Đối Chứng (${nextMass})`,
    contrastDropTip: 'Đổi luân phiên rơi 3.2m giữa 2.25t Rỗng và 30.48t Đầy tải xuống bãi/đà gỗ',
    eccentric32: '💥 Đứt 1 Cáp Lệch Tâm 32t',
    eccentric32Tip: 'Tải 32t lệch CoG -> chúi gục + đứt dây chuyền + móp góc thép',
    chassisDrop28: '🚛 Sập 28t Xuống Rơ-Moóc',
    chassisDrop28Tip: 'Thả rơi 28t xuống sàn moóc -> kịch gối cao su, giật đầu kéo, móp sàn & cắt Kingpin'
  };
}

export function buildContrastPresetsMarkup() {
  return `
    <div class="dock-more-title mt-1.5 pt-1 border-t border-slate-700/60" data-flab-contrast-title></div>
    <div class="dock-more-row" style="flex-wrap:wrap;gap:5px;">
      <button id="btn-flab-contrast-drop" type="button" class="pendant-btn !py-0.5 !px-1.5 text-[10px] font-bold text-cyan-200 whitespace-nowrap" data-flab-act="contrast_empty_2t_vs_heavy_30t"></button>
      <button id="btn-flab-eccentric-32t" type="button" class="pendant-btn !py-0.5 !px-1.5 text-[10px] font-bold text-red-200 whitespace-nowrap" data-flab-act="eccentric_snap_32t"></button>
      <button id="btn-flab-chassis-28t" type="button" class="pendant-btn !py-0.5 !px-1.5 text-[10px] font-bold text-amber-200 whitespace-nowrap" data-flab-act="heavy_drop_chassis_28t"></button>
    </div>
  `;
}

export function runFailureLabContrastPreset({
  scenarioId,
  st,
  phy,
  win,
  opts = {},
  cutAllAndRelease,
  nextContrastMode = 'empty'
} = {}) {
  if (!st || !phy || !CONTRAST_PRESET_IDS.includes(scenarioId)) return null;
  const api = win?.__LIFTING_RUNTIME__?.api;
  const tp = win?.__LIFTING_RUNTIME__?.transportPanel;

  const prepRaiseAndRelease = (targetClearM, afterRaiseFn) => {
    st.poseLock = false; phy._setDownActive = false;
    api?.pretensionRig?.();
    if (phy.hookTarget) {
      phy.hookTarget.y = Math.max(Number(phy.hookPos?.y) || 6, (Number(phy.hookTarget.y) || 6)) + targetClearM;
      phy.autoHoistActive = true;
    }
    if (opts.immediate && api?.stepPhysicsEngine) {
      for (let i = 0; i < 110; i++) {
        api.stepPhysicsEngine(1 / 60);
        win?.SafeLiftDestructionFx?.step?.(1 / 60, { state: st, phy, scene: win?.sceneRenderer?.scene });
      }
      win?.__SAFELIFT_AAA_WATCHDOG__?.markExpectedJump?.(2);
      return afterRaiseFn();
    }
    let ticks = 0;
    cancelContrastPresetTimer();
    _contrastTimer = setInterval(() => {
      if (++ticks >= 38 || (Number(phy.groundClearance) || 0) >= targetClearM - 0.35) {
        cancelContrastPresetTimer();
        afterRaiseFn();
      }
    }, 55);
    return { timerId: _contrastTimer, staged: true };
  };

  if (scenarioId === 'contrast_empty_2t_vs_heavy_30t') {
    const regime = opts.regime === 'empty' || opts.regime === 'heavy' ? opts.regime : nextContrastMode;
    st.cargoType = 'container'; st.isoCode = '22G1';
    st.L = 6.058; st.W = 2.438; st.H = 2.591;
    st.weight = regime === 'empty' ? 2.25 : 30.48;
    st.cogX = 0; st.cogZ = 0;
    st.transportMode = 'none';
    win?.dispatchEvent?.(new CustomEvent('safelift:cargo-changed', { detail: { cargoType: 'container', isoCode: '22G1' } }));
    tp?.syncAll?.({ resetCargoPose: true });
    const stageRes = prepRaiseAndRelease(3.2, () => cutAllAndRelease(st, phy));
    return { ok: true, scenarioId, regime, weightT: st.weight, ...stageRes };
  }

  if (scenarioId === 'eccentric_snap_32t') {
    st.cargoType = 'iso40'; st.isoCode = '42G1';
    st.L = 12.192; st.W = 2.438; st.H = 2.591;
    st.weight = 32.0; st.cogX = 0.65; st.cogZ = 0.25;
    st.wllPerLeg = 4.2; st.beamType = 'spreader'; st.transportMode = 'none';
    win?.dispatchEvent?.(new CustomEvent('safelift:cargo-changed', { detail: { cargoType: 'iso40', isoCode: '42G1' } }));
    tp?.syncAll?.({ resetCargoPose: true });
    const stageRes = prepRaiseAndRelease(3.0, () => {
      const legCable = (phy.cables || []).find((c) => c && c.role === 'leg' && !c.broken) || null;
      const idx = legCable ? (legCable.index ?? 0) : 0;
      if (legCable) legCable.broken = true;
      if (st.gear?.legs?.[idx]) st.gear.legs[idx].broken = true;
      win?.SafeLiftUnifiedPhysics?.cutCable?.(idx, 'leg');
      phy.shakeAmp = Math.max(phy.shakeAmp || 0, 0.25);
      return { snappedIndex: idx, weightT: 32.0 };
    });
    return { ok: true, scenarioId, weightT: 32.0, ...stageRes };
  }

  // heavy_drop_chassis_28t
  st.cargoType = 'iso40'; st.isoCode = '42G1';
  st.L = 12.192; st.W = 2.438; st.H = 2.591;
  st.weight = 28.0; st.cogX = 0.45; st.cogZ = 0.15;
  if (!st.transportMode || st.transportMode === 'none') st.transportMode = 'trailer_to_ground';
  win?.dispatchEvent?.(new CustomEvent('safelift:cargo-changed', { detail: { cargoType: 'iso40', isoCode: '42G1' } }));
  tp?.syncAll?.({ resetCargoPose: true });
  win?.__SAFELIFT_TWISTLOCK_INTERLOCK__?.toggleRigLock?.('A', false, { trailerMinY: 0 });
  const stageRes = prepRaiseAndRelease(2.8, () => cutAllAndRelease(st, phy));
  return { ok: true, scenarioId, weightT: 28.0, ...stageRes };
}
