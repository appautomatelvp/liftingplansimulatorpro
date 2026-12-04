// @purpose: Các bộ cấu hình an toàn cáp treo theo nguyên lý cơ học nâng hạ (góc kéo, an toàn tối thiểu & an toàn tối ưu)
export function applyPullAnglePreset(betaDeg, deps) {
    const { THREE, state, getRigSpec, markCableAdjustMode } = deps;
    const beta = THREE.MathUtils.clamp(Number(betaDeg) || 50, 40, 55);
    const spec = (typeof getRigSpec === 'function') ? getRigSpec() : null;
    const horizU = spec ? spec.horizU : Math.max(0.5, (state.L || 6.0) / 4);
    const cosB = Math.cos(beta * Math.PI / 180);
    if (cosB <= 0.01) return beta;
    let len = horizU / cosB;
    len = Math.max(2, Math.ceil(len / 2) * 2);
    state.upperSlingLength = len;
    state.slingLength = len;
    state.slingUserSet = true;
    markCableAdjustMode();
    if (state.heldCableL0) state.heldCableL0.upper = [];
    if (state.gear && state.gear.uppers) {
        state.gear.uppers.forEach(u => {
            if (u) { u.lengthM = len; u.userSet = true; }
        });
    }
    const inp = document.getElementById('inp-upper-angle');
    const lbl = document.getElementById('lbl-upper-angle-val');
    if (inp) inp.value = beta;
    if (lbl) lbl.textContent = String(beta);
    return beta;
}

export function applyMinSafeRiggingPreset(deps) {
    const {
        state, getRigSpec, markCableAdjustMode, hasCascadedHangerTier,
        autoSizeGearForLoad, syncHookToRigTaut, rebuildCargoAndRig,
        syncSlingSlidersFromState, syncCableControlsSelection, updateRiggingBOMUI
    } = deps;
    const spec = (typeof getRigSpec === 'function') ? getRigSpec() : null;
    const evenInt = (raw, lo, hi) => {
        let e = Math.round(raw / 2) * 2;
        if (e < lo) e = lo;
        if (e > hi) e = Math.ceil(raw / 2) * 2;
        return Math.max(lo, e);
    };
    const beta = applyPullAnglePreset(40, deps);
    const minSafeUpper = evenInt(state.upperSlingLength || (spec ? spec.recUpper : 8), 8, 14);
    const minSafeLower = evenInt(spec ? spec.recLower : 2, 2, 4);
    const minSafeHanger = evenInt(spec ? (spec.recHanger || 2) : 2, 2, 4);

    state.upperSlingLength = minSafeUpper;
    state.slingLength = minSafeUpper;
    state.slingUserSet = true;
    markCableAdjustMode();
    if (state.heldCableL0) state.heldCableL0.upper = [];

    if (state.gear && state.gear.uppers) {
        state.gear.uppers.forEach(u => {
            if (u) { u.lengthM = minSafeUpper; u.userSet = true; }
        });
    }

    if (state.beamType !== 'none') {
        state.lowerSlingLength = minSafeLower;
        if (state.heldCableL0) state.heldCableL0.leg = [];
        if (state.gear && state.gear.legs) {
            state.gear.legs.forEach(l => {
                if (l) { l.lengthM = minSafeLower; l.userSet = true; }
            });
        }
    }
    if (hasCascadedHangerTier()) {
        state.hangerSlingLength = minSafeHanger;
        if (state.heldCableL0) state.heldCableL0.hanger = [];
        if (state.gear && state.gear.hangers) {
            state.gear.hangers.forEach(h => {
                if (h) { h.lengthM = minSafeHanger; h.userSet = true; }
            });
        }
    }

    if (typeof autoSizeGearForLoad === 'function') autoSizeGearForLoad(state.weight, { betaWorstDeg: 40 });
    if (typeof syncHookToRigTaut === 'function') syncHookToRigTaut();
    rebuildCargoAndRig(false);
    syncSlingSlidersFromState();
    syncCableControlsSelection();
    updateRiggingBOMUI();

    const status = document.getElementById('sim-status-text');
    if (status) {
        status.textContent = state.lang === 'en'
            ? `🛡️ Preset: β = ${beta}°, upper ${minSafeUpper} m, lower ${minSafeLower} m (even). Gear auto-sized for load.`
            : `🛡️ Đã áp dụng: góc kéo β = ${beta}°, cáp trên ${minSafeUpper} m, cáp dưới ${minSafeLower} m (số chẵn). Gear tự chọn theo tải.`;
    }
}

export function applyAbsoluteSafeRiggingPreset(deps) {
    const {
        state, getRigSpec, evenTon, markCableAdjustMode, hasCascadedHangerTier,
        autoSizeGearForLoad, syncHookToRigTaut, rebuildCargoAndRig,
        syncSlingSlidersFromState, syncCableControlsSelection, updateRiggingBOMUI
    } = deps;
    const spec = (typeof getRigSpec === 'function') ? getRigSpec() : null;
    const beta = applyPullAnglePreset(50, deps);
    const idealUpper = (typeof evenTon === 'function')
        ? evenTon(state.upperSlingLength || (spec && spec.recUpper) || 8, 8)
        : Math.max(8, Math.ceil((state.upperSlingLength || 8) / 2) * 2);
    const idealLower = (spec && spec.recLower) ? spec.recLower : 2;
    const idealHanger = (spec && spec.recHanger) ? spec.recHanger : 2;

    state.upperSlingLength = idealUpper;
    state.slingLength = idealUpper;
    state.slingUserSet = true;
    markCableAdjustMode();
    if (state.heldCableL0) state.heldCableL0.upper = [];

    if (state.gear && state.gear.uppers) {
        state.gear.uppers.forEach(u => {
            if (u) { u.lengthM = idealUpper; u.userSet = true; }
        });
    }

    if (state.beamType !== 'none') {
        state.lowerSlingLength = idealLower;
        if (state.heldCableL0) state.heldCableL0.leg = [];
        if (state.gear && state.gear.legs) {
            state.gear.legs.forEach(l => {
                if (l) { l.lengthM = idealLower; l.userSet = true; }
            });
        }
    }
    if (hasCascadedHangerTier()) {
        state.hangerSlingLength = idealHanger;
        if (state.heldCableL0) state.heldCableL0.hanger = [];
        if (state.gear && state.gear.hangers) {
            state.gear.hangers.forEach(h => {
                if (h) { h.lengthM = idealHanger; h.userSet = true; }
            });
        }
    }

    if (typeof autoSizeGearForLoad === 'function') autoSizeGearForLoad(state.weight, { betaWorstDeg: 40 });
    if (typeof syncHookToRigTaut === 'function') syncHookToRigTaut();
    rebuildCargoAndRig(false);
    syncSlingSlidersFromState();
    syncCableControlsSelection();
    updateRiggingBOMUI();

    const status = document.getElementById('sim-status-text');
    if (status) {
        status.textContent = state.lang === 'en'
            ? `⭐ Default plan: β = ${beta}°, upper ${idealUpper} m, lower ${idealLower} m` + (hasCascadedHangerTier() ? `, hanger ${idealHanger} m` : '') + '. Gear auto-sized (WLL/SWL/MBL).'
            : `⭐ Mặc định: góc kéo β = ${beta}°, cáp trên ${idealUpper} m, cáp dưới ${idealLower} m` + (hasCascadedHangerTier() ? `, treo ${idealHanger} m` : '') + '. Gear tự chọn (WLL/SWL/MBL).';
    }
}
