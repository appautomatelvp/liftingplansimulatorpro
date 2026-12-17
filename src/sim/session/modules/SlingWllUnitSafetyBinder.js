// @purpose: Gắn sự kiện tải WLL, đường kính cáp, chuyển đổi hệ đo Metric/Imperial và bộ cấu hình an toàn tham khảo
export function bindSlingWllUnitSafetyControls(deps) {
    const {
        CAE, state, computeRiggingMassBreakdown, syncSlingSlidersFromState,
        updateRiggingBOMUI, renderGearFields,
        applyMinSafeRiggingPreset, applyAbsoluteSafeRiggingPreset
    } = deps;

    // 5. WLL / SWL Controls
    const inpWll = document.getElementById('inp-wll');
    const numWll = document.getElementById('num-wll');
    const onWllChange = (valRaw, source) => {
        const val = parseFloat(valRaw);
        if (isNaN(val) || val <= 0) return;

        if (source === 'slider' && numWll) numWll.value = val.toFixed(1);
        if (source === 'number' && inpWll) inpWll.value = val.toFixed(1);
        const vWll = document.getElementById('v-wll');
        if (vWll) vWll.textContent = val.toFixed(1);

        state.wllPerLeg = val;
        if (!state._manualSlingDia) {
            const mktSolve = (CAE && CAE.solveMarketRiggingDimensions) || (typeof window !== 'undefined' && window.CAE && window.CAE.solveMarketRiggingDimensions);
            const getSpec = (CAE && CAE.getSlingPhysicalSpec) || (typeof window !== 'undefined' && window.CAE && window.CAE.getSlingPhysicalSpec);
            const sType = state.slingType || 'wire';
            const legMkt = mktSolve ? mktSolve({ slingType: sType, swlT: val }) : null;
            const upVal = Math.max(25, val * 2);
            const upMkt = mktSolve ? mktSolve({ slingType: sType, swlT: upVal }) : null;
            const fbLeg = !legMkt && getSpec ? getSpec(sType, val) : null;
            const fbUp = !upMkt && getSpec ? getSpec(sType, upVal) : null;
            state.slingDiaMm = legMkt ? legMkt.diaMm : (fbLeg ? fbLeg.diaMm : state.slingDiaMm);
            if (state.gear) {
                (state.gear.legs || []).forEach(l => { l.swlT = val; l.diaMm = state.slingDiaMm; if (legMkt) { l.sf = legMkt.sf; l.mblT = legMkt.mblT; } });
                (state.gear.uppers || []).forEach(u => { u.swlT = upVal; u.diaMm = upMkt ? upMkt.diaMm : (fbUp ? fbUp.diaMm : state.slingDiaMm); if (upMkt) { u.sf = upMkt.sf; u.mblT = upMkt.mblT; } });
            }
        }
        computeRiggingMassBreakdown();
        syncSlingSlidersFromState();
        updateRiggingBOMUI();
    };
    if (inpWll) inpWll.addEventListener('input', e => onWllChange(e.target.value, 'slider'));
    if (numWll) numWll.addEventListener('input', e => onWllChange(e.target.value, 'number'));

    // 5.1. Sling Diameter / Width Controls
    const inpSlingDia = document.getElementById('inp-sling-dia');
    const numSlingDia = document.getElementById('num-sling-dia');
    const btnAutoSlingDia = document.getElementById('btn-auto-sling-dia');
    const onSlingDiaChange = (valRaw, source) => {
        const val = parseFloat(valRaw);
        if (isNaN(val) || val <= 0) return;
        state._manualSlingDia = true;
        state.slingDiaMm = val;
        if (source === 'slider' && numSlingDia) numSlingDia.value = val;
        if (source === 'number' && inpSlingDia) inpSlingDia.value = val;
        if (state.gear) {
            (state.gear.uppers || []).forEach(u => { u.diaMm = val; });
            (state.gear.legs || []).forEach(l => { l.diaMm = val; });
        }
        computeRiggingMassBreakdown();
        syncSlingSlidersFromState();
        updateRiggingBOMUI();
    };
    if (inpSlingDia) inpSlingDia.addEventListener('input', e => onSlingDiaChange(e.target.value, 'slider'));
    if (numSlingDia) numSlingDia.addEventListener('input', e => onSlingDiaChange(e.target.value, 'number'));
    if (btnAutoSlingDia) {
        btnAutoSlingDia.addEventListener('click', () => {
            state._manualSlingDia = false;
            state.slingDiaMm = null;
            const getSpec = (CAE && CAE.getSlingPhysicalSpec)
                || (typeof window !== 'undefined' && window.CAE && window.CAE.getSlingPhysicalSpec);
            if (getSpec) {
                const spec = getSpec(state.slingType || 'wire', state.wllPerLeg || 15.0);
                state.slingDiaMm = spec.diaMm;
                if (state.gear) {
                    (state.gear.uppers || []).forEach(u => { u.diaMm = spec.diaMm; });
                    (state.gear.legs || []).forEach(l => { l.diaMm = spec.diaMm; });
                }
            }
            computeRiggingMassBreakdown();
            syncSlingSlidersFromState();
            updateRiggingBOMUI();
        });
    }

    // 6. Metric ⇄ Imperial Unit System Switcher
    const toggleUnitSystem = () => {
        state.unitSystem = state.unitSystem === 'imperial' ? 'metric' : 'imperial';
        syncSlingSlidersFromState();
        if (typeof renderGearFields === 'function') renderGearFields();

        const status = document.getElementById('sim-status-text');
        if (status) {
            status.textContent = state.unitSystem === 'imperial'
                ? (state.lang === 'en' ? '📐 Unit switched to Imperial (feet / inches).' : '📐 Đã chuyển sang Hệ đo Feet (ft) & Inch.')
                : (state.lang === 'en' ? '📏 Unit switched to Metric (meters / mm).' : '📏 Đã chuyển sang Hệ đo Mét (m) & Milimét.');
        }
    };
    const btnUnitHeader = document.getElementById('btn-unit-toggle');
    if (btnUnitHeader) btnUnitHeader.addEventListener('click', toggleUnitSystem);
    const btnUnitPanel = document.getElementById('btn-unit-toggle-panel');
    if (btnUnitPanel) btnUnitPanel.addEventListener('click', toggleUnitSystem);

    // 7. Safety Presets (Minimum Safe vs Absolute Safe)
    const btnRigMinSafe = document.getElementById('btn-rig-min-safe');
    if (btnRigMinSafe) btnRigMinSafe.addEventListener('click', applyMinSafeRiggingPreset);
    const btnRigIdealSafe = document.getElementById('btn-rig-ideal-safe');
    if (btnRigIdealSafe) btnRigIdealSafe.addEventListener('click', applyAbsoluteSafeRiggingPreset);
}
