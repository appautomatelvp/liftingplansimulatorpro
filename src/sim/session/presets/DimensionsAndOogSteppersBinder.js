// @purpose: Gắn sự kiện thanh kéo, nút bước/preset kích thước L/W/H/Khối lượng/CoG, OOG steppers và khởi tạo bộ chỉnh cáp
export function bindDimensionsAndOogSteppers(deps) {
    const {
        state, cargoIsoFamily, isoSiblingPresets, applyIsoCargoPresetFromEditor,
        autoSizeGearForLoad, calibratedWeight, applyCombinedOogCoGDefault,
        syncCoGSlidersFromState, syncOogCargoUI, rebuildCargoAndRig,
        initSlingControls, syncSlingSlidersFromState, applyLockedPose,
        syncHookToRigTaut, resetToInitialPreLiftState
    } = deps;

    const roundWeightT = (v) => Math.max(1, Math.round(v * 2) / 2);

    const syncPostResizePhysics = (resizedDims = false) => {
        if (resizedDims && state.poseLock) {
            if (typeof applyLockedPose === 'function') applyLockedPose();
            if (typeof resetToInitialPreLiftState === 'function') resetToInitialPreLiftState();
            else if (typeof syncHookToRigTaut === 'function') syncHookToRigTaut();
        } else if (state.poseLock && typeof applyLockedPose === 'function') {
            applyLockedPose();
        }
        if (typeof window !== 'undefined') window.SafeLiftUnifiedPhysics?.reset?.();
    };

    const snapMainDimToIso = (key, rawVal) => {
        if (!(key === 'L' || key === 'W' || key === 'H')) return false;
        if (typeof cargoIsoFamily !== 'function' || !cargoIsoFamily()) return false;
        if (typeof isoSiblingPresets !== 'function' || typeof applyIsoCargoPresetFromEditor !== 'function') return false;
        const siblings = isoSiblingPresets(state.cargoType);
        if (siblings.length <= 1) return false;
        // Only snap when user clicked a near-exact ISO sibling dimension; allow free custom resizing otherwise
        let best = null;
        let bestScore = Infinity;
        siblings.forEach(p => {
            const dL = Math.abs(p.L - (key === 'L' ? rawVal : state.L));
            const dW = Math.abs(p.W - (key === 'W' ? rawVal : state.W));
            const dH = Math.abs(p.H - (key === 'H' ? rawVal : state.H));
            const primaryDiff = key === 'L' ? dL : (key === 'H' ? dH : dW);
            if (primaryDiff > 0.12) return;
            const score = key === 'L' ? (dL * 12 + dH) : key === 'H' ? (dH * 12 + dL) : (dW * 12 + dL);
            if (score < bestScore) { bestScore = score; best = p; }
        });
        if (best && best.id && best.id !== state.cargoType) {
            applyIsoCargoPresetFromEditor(best.id);
            syncPostResizePhysics(true);
            return true;
        }
        return false;
    };

    const bindSlider = (id, key, dec, resetSymLugs = false) => {
        const el = document.getElementById(`inp-${id}`);
        const vEl = document.getElementById(`v-${id}`);
        const numEl = document.getElementById(`num-${id}`);
        if (el) {
            el.addEventListener('input', e => {
                const val = parseFloat(e.target.value);
                if (snapMainDimToIso(key, val)) return;
                state[key] = val;
                if (key === 'slingLength') {
                    state.slingUserSet = true;
                    if (state.heldCableL0) state.heldCableL0.upper = [];
                }
                if (key === 'weight') {
                    state.weightUserSet = true;
                    state.weight = roundWeightT(val);
                    if (el) el.value = state.weight;
                    if (vEl) vEl.textContent = String(state.weight);
                    if (numEl && document.activeElement !== numEl) numEl.value = String(state.weight);
                    if (typeof autoSizeGearForLoad === 'function') {
                        autoSizeGearForLoad(state.weight, { betaWorstDeg: 40 });
                    }
                }
                if ((key === 'L' || key === 'W' || key === 'H') && !state.weightUserSet) {
                    const w = calibratedWeight(state.cargoType, state.L, state.W, state.H);
                    if (w) {
                        state.weight = roundWeightT(w);
                        const wEl = document.getElementById('inp-Weight');
                        const wv = document.getElementById('v-Weight');
                        const wn = document.getElementById('num-Weight');
                        if (wEl) wEl.value = state.weight;
                        if (wv) wv.textContent = String(state.weight);
                        if (wn) wn.value = String(state.weight);
                        if (typeof autoSizeGearForLoad === 'function') {
                            autoSizeGearForLoad(state.weight, { betaWorstDeg: 40 });
                        }
                    }
                }
                if ((key === 'L' || key === 'W' || key === 'H')
                    && (state.cargoType === 'flatrack' || state.cargoType === 'flatrack20'
                        || state.cargoType === 'platform' || state.cargoType === 'platform20')
                    && state.oogHasCargo !== false
                    && typeof applyCombinedOogCoGDefault === 'function') {
                    applyCombinedOogCoGDefault(state.L, state.W, state.H);
                    if (typeof syncCoGSlidersFromState === 'function') syncCoGSlidersFromState();
                    if (typeof syncOogCargoUI === 'function') syncOogCargoUI(false);
                }
                if (key !== 'weight') {
                    if (vEl) vEl.textContent = val.toFixed(dec);
                    if (numEl && document.activeElement !== numEl) numEl.value = val.toFixed(dec);
                }
                rebuildCargoAndRig(resetSymLugs);
                syncPostResizePhysics(resetSymLugs);
            });
        }
        if (numEl) {
            numEl.addEventListener('change', e => {
                let val = parseFloat(e.target.value);
                if (isNaN(val) || val <= 0) return;
                if (key === 'weight') {
                    state.weightUserSet = true;
                    val = roundWeightT(val);
                    if (typeof autoSizeGearForLoad === 'function') {
                        autoSizeGearForLoad(val, { betaWorstDeg: 40 });
                    }
                }
                state[key] = val;
                if (el) el.value = val;
                if (vEl) vEl.textContent = key === 'weight' ? String(val) : val.toFixed(dec);
                if (numEl) numEl.value = key === 'weight' ? String(val) : val.toFixed(dec);
                if ((key === 'L' || key === 'W' || key === 'H')
                    && (state.cargoType === 'flatrack' || state.cargoType === 'flatrack20'
                        || state.cargoType === 'platform' || state.cargoType === 'platform20')
                    && state.oogHasCargo !== false && typeof applyCombinedOogCoGDefault === 'function') {
                    applyCombinedOogCoGDefault(state.L, state.W, state.H);
                    if (typeof syncCoGSlidersFromState === 'function') syncCoGSlidersFromState();
                    if (typeof syncOogCargoUI === 'function') syncOogCargoUI(false);
                }
                rebuildCargoAndRig(resetSymLugs);
                syncPostResizePhysics(resetSymLugs);
            });
        }
    };
    bindSlider('L', 'L', 2, true);
    bindSlider('W', 'W', 2, true);
    bindSlider('H', 'H', 2, true);
    bindSlider('Weight', 'weight', 0, false);
    bindSlider('cogX', 'cogX', 2, false);
    bindSlider('cogZ', 'cogZ', 2, false);
    bindSlider('cogY', 'cogY', 2, false);

    // Stepper and Preset Buttons for Cargo Dimensions & Weight
    const applyCargoStepOrPreset = (target, rawNext) => {
        let next = rawNext;
        if (target === 'weight') {
            state.weightUserSet = true;
            next = roundWeightT(next);
        }
        if (snapMainDimToIso(target, next)) return;
        state[target] = next;
        const domKey = target === 'weight' ? 'Weight' : target;
        const numEl = document.getElementById(`num-${domKey}`);
        const inpEl = document.getElementById(`inp-${domKey}`);
        const vEl = document.getElementById(`v-${domKey}`);
        if (numEl) numEl.value = target === 'weight' ? String(next) : next.toFixed(2);
        if (inpEl) inpEl.value = next;
        if (vEl) vEl.textContent = target === 'weight' ? String(next) : next.toFixed(2);
        if (target === 'weight' && typeof autoSizeGearForLoad === 'function') {
            autoSizeGearForLoad(next, { betaWorstDeg: 40 });
        }
        const isDim = target === 'L' || target === 'W' || target === 'H';
        rebuildCargoAndRig(isDim);
        syncPostResizePhysics(isDim);
    };
    document.querySelectorAll('.btn-step-cargo').forEach(btn => {
        btn.addEventListener('click', () => {
            const target = btn.dataset.target;
            const delta = parseFloat(btn.dataset.delta || 0);
            applyCargoStepOrPreset(target, Math.max(0.2, +((state[target] || 0) + delta).toFixed(2)));
        });
    });
    document.querySelectorAll('.btn-preset-cargo').forEach(btn => {
        btn.addEventListener('click', () => {
            const val = parseFloat(btn.dataset.val);
            if (!isNaN(val)) applyCargoStepOrPreset(btn.dataset.target, val);
        });
    });

    // OOG Steppers and Inputs
    const bindOogField = (id, key) => {
        const numEl = document.getElementById(`num-${id}`);
        const inpEl = document.getElementById(`inp-${id}`);
        const vEl = document.getElementById(`v-${id}`);
        if (numEl) {
            numEl.addEventListener('change', e => {
                const val = parseFloat(e.target.value);
                if (isNaN(val) || val <= 0) return;
                state[key] = val;
                if (inpEl) inpEl.value = val;
                if (vEl) vEl.textContent = val.toFixed(2);
                rebuildCargoAndRig(false);
                syncPostResizePhysics(true);
            });
        }
    };
    bindOogField('oogH', 'oogCargoH');
    bindOogField('oogW', 'oogCargoW');
    bindOogField('oogL', 'oogCargoL');

    document.querySelectorAll('.btn-step-oog').forEach(btn => {
        btn.addEventListener('click', () => {
            const target = btn.dataset.target;
            const delta = parseFloat(btn.dataset.delta || 0);
            const stateKey = target === 'oogH' ? 'oogCargoH' : (target === 'oogW' ? 'oogCargoW' : 'oogCargoL');
            let next = Math.max(0.5, +((state[stateKey] || 0) + delta).toFixed(2));
            const isOT = state.cargoType === 'opentop' || state.cargoType === 'opentop40';
            if (isOT && stateKey === 'oogCargoW') next = Math.min(next, Math.max(0.85, state.W - 0.40));
            if (isOT && stateKey === 'oogCargoL') next = Math.min(next, Math.max(1.2, state.L - 0.40));
            state[stateKey] = next;
            const numEl = document.getElementById(`num-${target}`);
            const inpEl = document.getElementById(`inp-${target}`);
            const vEl = document.getElementById(`v-${target}`);
            if (numEl) numEl.value = next.toFixed(2);
            if (inpEl) inpEl.value = next;
            if (vEl) vEl.textContent = next.toFixed(2);
            rebuildCargoAndRig(false);
            syncPostResizePhysics(true);
        });
    });

    initSlingControls();
    syncSlingSlidersFromState();
}
