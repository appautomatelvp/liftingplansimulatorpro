// @purpose: Gắn sự kiện chỉnh cáp đơn đã chọn, cáp tầng giữa Hanger, nút bước/preset và tác vụ nhanh chọn cáp
import { toDisplayLen, fromInputLen } from './UnitConversionUi.js';

export function bindSlingSelectionAndHangerControls(deps, tierApi) {
    const {
        state, gearRecord, getRigSpec, markCableAdjustMode, syncCableRest, syncHookToRigTaut,
        rebuildCargoAndRig, renderGearFields, syncSlingSlidersFromState, syncCableControlsSelection,
        updateRiggingBOMUI, updateGearSelectionRings, autoLevelTurnbuckles
    } = deps;
    const { inpUpper, numUpper, onUpperChange, inpLower, numLower, onLowerChange } = tierApi || {};

    // 3. Selected Single Cable Controls
    const inpSel = document.getElementById('inp-selectedL');
    const numSel = document.getElementById('num-selectedL');
    const onSelectedChange = (valDisplay, source) => {
        const sel = (state.gear && state.gear.selection) ? state.gear.selection.find(s => s.kind === 'sling') : null;
        if (!sel) return;
        const rec = (typeof gearRecord === 'function') ? gearRecord(sel) : null;
        if (!rec) return;

        const val = parseFloat(valDisplay);
        if (isNaN(val) || val <= 0) return;

        const spec = (typeof getRigSpec === 'function') ? getRigSpec() : null;
        let minDisp = 0.3;
        let maxDisp = 35.0;
        if (spec) {
            if (sel.role === 'upper') {
                minDisp = toDisplayLen(spec.minUpper, state);
                maxDisp = toDisplayLen(spec.maxUpper, state);
            } else if (sel.role === 'leg') {
                minDisp = toDisplayLen(spec.minLower, state);
                maxDisp = toDisplayLen(spec.maxLower, state);
            } else if (sel.role === 'hanger') {
                minDisp = toDisplayLen(spec.minHanger || 0.5, state);
                maxDisp = toDisplayLen(spec.maxHanger || 12, state);
            }
        }
        const clampedVal = Math.min(maxDisp, Math.max(minDisp, val));

        if (source === 'slider' && numSel) numSel.value = clampedVal.toFixed(2);
        if (source === 'number' && inpSel) inpSel.value = clampedVal.toFixed(2);

        const lenM = fromInputLen(clampedVal, state);
        const matchingSlings = (state.gear && state.gear.selection)
            ? state.gear.selection.filter(s => s.kind === 'sling' && s.role === sel.role)
            : [sel];
        (matchingSlings.length ? matchingSlings : [sel]).forEach(s => {
            const r = (typeof gearRecord === 'function') ? gearRecord(s) : null;
            if (r) {
                r.lengthM = lenM;
                r.userSet = true;
                r._nhomAutoLen = false;
                r._manualLengthOverride = true;
            }
            if (state.heldCableL0 && s.role && state.heldCableL0[s.role]) {
                state.heldCableL0[s.role][s.index] = null;
            }
        });
        state.slingUserSet = true;

        if (sel.role === 'upper') {
            state.upperSlingLength = lenM;
        } else if (sel.role === 'leg') {
            state.lowerSlingLength = lenM;
        } else if (sel.role === 'hanger') {
            state.hangerSlingLength = lenM;
            if (state.gear && state.gear.hangers) {
                state.gear.hangers.forEach(h => {
                    if (h) { h.lengthM = lenM; h.userSet = true; h._manualLengthOverride = true; }
                });
            }
        }
        markCableAdjustMode();

        if (typeof syncCableRest === 'function') syncCableRest(false);
        if (typeof syncHookToRigTaut === 'function') syncHookToRigTaut();
        rebuildCargoAndRig(false);
        if (typeof renderGearFields === 'function') renderGearFields();
        syncSlingSlidersFromState();
    };
    if (inpSel) inpSel.addEventListener('input', e => onSelectedChange(e.target.value, 'slider'));
    if (numSel) numSel.addEventListener('input', e => onSelectedChange(e.target.value, 'number'));

    // Mid-tier hanger controls (cascaded / truss 3-level)
    const inpHanger = document.getElementById('inp-hangerL');
    const numHanger = document.getElementById('num-hangerL');
    const onHangerChange = (valDisplay, source) => {
        const val = parseFloat(valDisplay);
        if (isNaN(val) || val <= 0) return;
        const minH = toDisplayLen(0.5, state);
        const maxH = toDisplayLen(20.0, state);
        const clampedVal = Math.min(maxH, Math.max(minH, val));
        if (source === 'slider' && numHanger) numHanger.value = clampedVal.toFixed(2);
        if (source === 'number' && inpHanger) inpHanger.value = clampedVal.toFixed(2);
        const vHanger = document.getElementById('v-hangerL');
        if (vHanger) vHanger.textContent = clampedVal.toFixed(2);
        const lblH = document.getElementById('lbl-hanger-len-indicator');
        if (lblH) lblH.textContent = `${clampedVal.toFixed(2)} m`;

        const mVal = fromInputLen(clampedVal, state);
        state.hangerSlingLength = mVal;
        state.slingUserSet = true;
        markCableAdjustMode();
        if (state.heldCableL0) state.heldCableL0.hanger = [];
        if (state.gear && state.gear.hangers) {
            state.gear.hangers.forEach(h => {
                if (h) { h.lengthM = mVal; h.userSet = true; }
            });
        }
        if (typeof syncHookToRigTaut === 'function') syncHookToRigTaut();
        rebuildCargoAndRig(false);
        syncCableControlsSelection();
        updateRiggingBOMUI();
    };
    if (inpHanger) inpHanger.addEventListener('input', e => onHangerChange(e.target.value, 'slider'));
    if (numHanger) numHanger.addEventListener('input', e => onHangerChange(e.target.value, 'number'));
    document.querySelectorAll('.btn-step-hanger').forEach(btn => {
        btn.addEventListener('click', () => {
            const delta = parseFloat(btn.dataset.delta || 0);
            const cur = parseFloat(numHanger ? numHanger.value : (inpHanger ? inpHanger.value : state.hangerSlingLength));
            onHangerChange(Math.max(0.5, +(cur + delta).toFixed(2)), 'number');
        });
    });
    document.querySelectorAll('.btn-preset-hanger').forEach(btn => {
        btn.addEventListener('click', () => {
            const val = parseFloat(btn.dataset.val);
            if (!isNaN(val)) onHangerChange(val, 'number');
        });
    });

    const btnCableAutoBal = document.getElementById('btn-cable-auto-balance');
    if (btnCableAutoBal) {
        btnCableAutoBal.addEventListener('click', () => { autoLevelTurnbuckles(); });
    }

    // Step & Preset Buttons for Tier 1, Tier 2, Selected Cable
    document.querySelectorAll('.btn-step-tier1').forEach(btn => {
        btn.addEventListener('click', () => {
            const delta = parseFloat(btn.dataset.delta || 0);
            const cur = parseFloat(numUpper ? numUpper.value : (inpUpper ? inpUpper.value : state.upperSlingLength));
            onUpperChange(Math.max(0.5, +(cur + delta).toFixed(2)), 'number');
        });
    });
    document.querySelectorAll('.btn-preset-tier1').forEach(btn => {
        btn.addEventListener('click', () => {
            const val = parseFloat(btn.dataset.val);
            if (!isNaN(val)) onUpperChange(val, 'number');
        });
    });
    document.querySelectorAll('.btn-step-tier2').forEach(btn => {
        btn.addEventListener('click', () => {
            const delta = parseFloat(btn.dataset.delta || 0);
            const cur = parseFloat(numLower ? numLower.value : (inpLower ? inpLower.value : state.lowerSlingLength));
            onLowerChange(Math.max(0.3, +(cur + delta).toFixed(2)), 'number');
        });
    });
    document.querySelectorAll('.btn-preset-tier2').forEach(btn => {
        btn.addEventListener('click', () => {
            const val = parseFloat(btn.dataset.val);
            if (!isNaN(val)) onLowerChange(val, 'number');
        });
    });
    document.querySelectorAll('.btn-step-selected').forEach(btn => {
        btn.addEventListener('click', () => {
            const delta = parseFloat(btn.dataset.delta || 0);
            const cur = parseFloat(numSel ? numSel.value : (inpSel ? inpSel.value : 3.8));
            onSelectedChange(Math.max(0.3, +(cur + delta).toFixed(2)), 'number');
        });
    });

    // 4. Quick Actions for Selected Cable
    const btnSyncTier = document.getElementById('btn-sync-to-tier');
    if (btnSyncTier) {
        btnSyncTier.addEventListener('click', () => {
            const sel = (state.gear && state.gear.selection) ? state.gear.selection.find(s => s.kind === 'sling') : null;
            if (!sel) return;
            const rec = (typeof gearRecord === 'function') ? gearRecord(sel) : null;
            if (!rec || rec.lengthM == null) return;

            const targetLenM = rec.lengthM;
            if (sel.role === 'upper') {
                state.upperSlingLength = targetLenM;
                state.slingLength = targetLenM;
                (state.gear.uppers || []).forEach(u => { u.lengthM = null; u.userSet = false; });
            } else if (sel.role === 'leg') {
                state.lowerSlingLength = targetLenM;
                (state.gear.legs || []).forEach(l => { l.lengthM = null; l.userSet = false; });
            } else if (sel.role === 'hanger') {
                state.hangerSlingLength = targetLenM;
                (state.gear.hangers || []).forEach(h => { h.lengthM = null; h.userSet = false; });
            }
            state.slingUserSet = true;
            markCableAdjustMode();
            if (typeof syncHookToRigTaut === 'function') syncHookToRigTaut();
            syncSlingSlidersFromState();
            rebuildCargoAndRig(false);
        });
    }

    const btnResetAuto = document.getElementById('btn-reset-to-auto');
    if (btnResetAuto) {
        btnResetAuto.addEventListener('click', () => {
            const sel = (state.gear && state.gear.selection) ? state.gear.selection.find(s => s.kind === 'sling') : null;
            if (!sel) return;
            const rec = (typeof gearRecord === 'function') ? gearRecord(sel) : null;
            if (rec) { rec.lengthM = null; rec.userSet = false; }
            if (sel.role === 'upper') state.upperSlingLength = null;
            else if (sel.role === 'leg') state.lowerSlingLength = null;
            else if (sel.role === 'hanger') state.hangerSlingLength = null;
            state.slingUserSet = false;
            if (typeof syncHookToRigTaut === 'function') syncHookToRigTaut();
            if (typeof syncCableRest === 'function') syncCableRest(false);
            syncSlingSlidersFromState();
            rebuildCargoAndRig(false);
            if (typeof renderGearFields === 'function') renderGearFields();
        });
    }

    const btnClearSel = document.getElementById('btn-clear-cable-selection');
    if (btnClearSel) {
        btnClearSel.addEventListener('click', () => {
            if (state.gear && state.gear.selection) {
                state.gear.selection = state.gear.selection.filter(s => s.kind !== 'sling');
            }
            syncCableControlsSelection();
            if (typeof updateGearSelectionRings === 'function') updateGearSelectionRings();
            if (typeof renderGearFields === 'function') renderGearFields();
        });
    }
}
