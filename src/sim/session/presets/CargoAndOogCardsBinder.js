// @purpose: Gắn sự kiện X-Ray, chọn Cẩu 3D, thẻ Thư viện Kiện hàng và bảng điều khiển OOG/Bạt phủ
export function bindCargoAndOogCards(deps) {
    const {
        THREE, state, cargoRootGroup, applyXRayToCargo, buildCraneVehicle,
        releaseBeamLengthOverrides, libraryCatalog, setDimAndCoG, calibratedWeight,
        syncOogCargoUI, syncOrientationAndPullUI, stsSpreaderSizeIndependent,
        resolveStsFitToCargo, applyStsSpreaderSize, updateStsBeamDimUI,
        autoSizeGearForLoad, rebuildCargoAndRig, resetToInitialPreLiftState,
        seatStsSpreaderToCargo, resolveDeckOogGeometry, applyCombinedOogCoGDefault,
        syncCoGSlidersFromState
    } = deps;

    if (typeof window !== 'undefined') {
        window.syncOogCargoUI = syncOogCargoUI;
    }

    // 3. X-Ray Cargo Toggle
    const btnXray = document.getElementById('btn-xray');
    if (btnXray) {
        btnXray.addEventListener('click', () => {
            state.xrayCargo = !state.xrayCargo;
            if (typeof applyXRayToCargo === 'function') {
                applyXRayToCargo(cargoRootGroup, state.xrayCargo);
            }
            if (typeof window.syncDisplayOptionsUI === 'function') window.syncDisplayOptionsUI();
        });
    }

    // 4. Crane Vehicle Selector
    const craneCards = document.querySelectorAll('#crane-store .card-btn');
    craneCards.forEach(card => {
        card.addEventListener('click', () => {
            craneCards.forEach(c => c.classList.remove('active'));
            card.classList.add('active');
            state.craneType = card.dataset.crane;
            buildCraneVehicle();
        });
    });

    // 5. Cargo Library Cards
    const cargoCards = document.querySelectorAll('#cargo-library .card-btn');
    cargoCards.forEach(card => {
        card.addEventListener('click', () => {
            cargoCards.forEach(c => c.classList.remove('active'));
            card.classList.add('active');
            const type = card.dataset.cargo;
            state.cargoType = type;
            state.slingUserSet = false;
            state.upperSlingLength = null;
            state.lowerSlingLength = null;
            releaseBeamLengthOverrides();
            state.legDeltaL = [0, 0, 0, 0];
            state.cargoYawDeg = 0;
            state.cargoPitchTrimDeg = 0;
            state.cargoRollTrimDeg = 0;
            state.poseLock = true;
            const preset = libraryCatalog.cargo.find(item => item.id === type);
            if (preset && preset.L) {
                state.weightUserSet = false;
                state.isoCode = preset.isoCode || null;
                state.tareT = preset.tareT != null ? preset.tareT : null;
                state.maxPayloadT = preset.maxPayloadT != null ? preset.maxPayloadT : null;
                state.maxGrossT = preset.maxGrossT != null ? preset.maxGrossT : null;
                setDimAndCoG({
                    L: preset.L, W: preset.W, H: preset.H,
                    weight: calibratedWeight(type, preset.L, preset.W, preset.H) || preset.weight,
                    cogX: preset.cogX || 0, cogY: preset.cogY || 0, cogZ: preset.cogZ || 0
                });
            } else {
                state.isoCode = null;
                state.tareT = null;
                state.maxPayloadT = null;
                state.maxGrossT = null;
            }
            syncOogCargoUI(true);
            syncOrientationAndPullUI();
            if (state.beamType === 'container_spreader' && !state.stsTwinLift) {
                const indep = (typeof stsSpreaderSizeIndependent === 'function')
                    ? stsSpreaderSizeIndependent()
                    : (state.stsSizeLinked === false || (state.stsAttachMode || 'direct') === 'cable');
                if (!indep
                    && typeof resolveStsFitToCargo === 'function'
                    && typeof applyStsSpreaderSize === 'function') {
                    resolveStsFitToCargo();
                    applyStsSpreaderSize(state.stsSizeFt || 40, { skipCargo: true });
                } else if (typeof updateStsBeamDimUI === 'function') {
                    updateStsBeamDimUI();
                }
            }
            if (typeof autoSizeGearForLoad === 'function') {
                autoSizeGearForLoad(state.weight, { betaWorstDeg: 40 });
            }
            rebuildCargoAndRig(true);
            resetToInitialPreLiftState();
            if (typeof window !== 'undefined') {
                window.SafeLiftUnifiedPhysics?.reset?.();
                window.dispatchEvent(new CustomEvent('safelift:cargo-changed', {
                    detail: { cargoType: state.cargoType, isoCode: state.isoCode }
                }));
            }
            if (typeof seatStsSpreaderToCargo === 'function') seatStsSpreaderToCargo();
        });
    });

    // 5B. OOG Cargo & Tarpaulin Controls (Open Top / Flat Rack)
    const btnOogCargo = document.getElementById('btn-oog-has-cargo');
    if (btnOogCargo) {
        btnOogCargo.addEventListener('click', () => {
            state.oogHasCargo = !state.oogHasCargo;
            if (!state.weightUserSet) {
                const tare = state.tareT != null ? state.tareT
                    : ((state.cargoType === 'flatrack' || state.cargoType === 'flatrack20') ? 4.8
                        : ((state.cargoType === 'platform' || state.cargoType === 'platform20') ? 5.5 : 2.4));
                const loadedW = calibratedWeight(state.cargoType, state.L, state.W, state.H) || 20;
                const evenW = Math.max(2, Math.round(loadedW / 2) * 2);
                const evenTare = Math.max(2, Math.round((Number(tare) || 2) / 2) * 2);
                state.weight = state.oogHasCargo ? evenW : evenTare;
                const wEl = document.getElementById('inp-Weight');
                const wv = document.getElementById('v-Weight');
                if (wEl) wEl.value = state.weight;
                if (wv) wv.textContent = String(state.weight);
                if (typeof autoSizeGearForLoad === 'function') {
                    autoSizeGearForLoad(state.weight, { betaWorstDeg: 40 });
                }
            }
            syncOogCargoUI(false);
            rebuildCargoAndRig(false);
        });
    }
    const btnOogTarp = document.getElementById('btn-oog-tarp');
    if (btnOogTarp) {
        btnOogTarp.addEventListener('click', () => {
            state.oogTarp = !state.oogTarp;
            syncOogCargoUI(false);
            rebuildCargoAndRig(false);
        });
    }
    const applyDeckOogDeltaChange = () => {
        if (typeof resolveDeckOogGeometry === 'function') {
            const g = resolveDeckOogGeometry(state.L, state.W, state.H);
            if (typeof applyCombinedOogCoGDefault === 'function') {
                applyCombinedOogCoGDefault(state.L, state.W, state.H, g);
            }
        }
        if (typeof syncCoGSlidersFromState === 'function') syncCoGSlidersFromState();
        syncOogCargoUI(false);
        rebuildCargoAndRig(false);
    };

    const bindOogSlider = (id, key) => {
        const el = document.getElementById(`inp-${id}`);
        const vEl = document.getElementById(`v-${id}`);
        if (!el) return;
        el.addEventListener('input', e => {
            let val = parseFloat(e.target.value);
            const isOT = state.cargoType === 'opentop' || state.cargoType === 'opentop40'
                || state.cargoType === 'opentop40hc' || state.cargoType === 'halfheight'
                || state.cargoType === 'hardtop20' || state.cargoType === 'hardtop40' || state.cargoType === 'hardtop40hc';
            if (isOT && key === 'oogCargoW') val = Math.min(val, Math.max(0.85, state.W - 0.40));
            if (isOT && key === 'oogCargoL') val = Math.min(val, Math.max(1.2, state.L - 0.40));
            state[key] = val;
            if (vEl) vEl.textContent = state[key].toFixed(2);
            syncOogCargoUI(false);
            rebuildCargoAndRig(false);
        });
    };
    bindOogSlider('oogH', 'oogCargoH');
    bindOogSlider('oogW', 'oogCargoW');
    bindOogSlider('oogL', 'oogCargoL');

    const fmtOogSigned = (v, digits = 2) => {
        const n = Math.round((Number(v) || 0) * 100) / 100;
        const s = n.toFixed(digits);
        return n > 0 ? `+${s}` : s;
    };
    const clampOogDeltaInput = (key, raw) => {
        const el = document.getElementById(`inp-${key}`);
        const lo = el ? parseFloat(el.min) : -5;
        const hi = el ? parseFloat(el.max) : 6;
        const v = parseFloat(raw);
        if (!Number.isFinite(v)) return 0;
        return THREE.MathUtils.clamp(Math.round(v * 100) / 100, lo, hi);
    };
    const bindOogDeltaSlider = (key) => {
        const el = document.getElementById(`inp-${key}`);
        const vEl = document.getElementById(`v-${key}`);
        const numEl = document.getElementById(`num-${key}`);
        if (!el) return;
        el.addEventListener('input', e => {
            state[key] = clampOogDeltaInput(key, e.target.value);
            if (vEl) vEl.textContent = fmtOogSigned(state[key]);
            if (numEl && document.activeElement !== numEl) numEl.value = state[key].toFixed(2);
            applyDeckOogDeltaChange();
        });
        if (numEl) {
            numEl.addEventListener('change', e => {
                const val = clampOogDeltaInput(key, e.target.value);
                state[key] = val;
                el.value = val;
                if (vEl) vEl.textContent = fmtOogSigned(val);
                applyDeckOogDeltaChange();
            });
        }
    };
    ['oogOh', 'oogOwL', 'oogOwR', 'oogOlF', 'oogOlR'].forEach(bindOogDeltaSlider);

    document.querySelectorAll('.btn-step-oog-delta').forEach(btn => {
        btn.addEventListener('click', () => {
            const key = btn.dataset.key;
            const delta = parseFloat(btn.dataset.delta || 0);
            if (!key) return;
            state[key] = clampOogDeltaInput(key, (state[key] || 0) + delta);
            applyDeckOogDeltaChange();
        });
    });
}
