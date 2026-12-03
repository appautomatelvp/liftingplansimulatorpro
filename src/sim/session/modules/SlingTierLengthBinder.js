// @purpose: Gắn sự kiện thanh kéo chiều dài và góc cáp Tầng 1 (Upper Bridle) và Tầng 2 (Lower Legs)
import { toDisplayLen, fromInputLen } from './UnitConversionUi.js';

export function bindSlingTierLengthControls(deps) {
    const {
        THREE, state, markCableAdjustMode, getRigSpec, syncHookToRigTaut,
        rebuildCargoAndRig, syncCableControlsSelection, updateRiggingBOMUI
    } = deps;

    const inpUpper = document.getElementById('inp-upperL');
    const numUpper = document.getElementById('num-upperL');
    const inpUpperAngle = document.getElementById('inp-upper-angle');
    const lblUpperAngleVal = document.getElementById('lbl-upper-angle-val');

    const onUpperChange = (valDisplay, source) => {
        const val = parseFloat(valDisplay);
        if (isNaN(val) || val <= 0) return;
        const minUpperDisp = toDisplayLen(0.35, state);
        const maxUpperDisp = toDisplayLen(50.0, state);
        const clampedVal = Math.min(maxUpperDisp, Math.max(minUpperDisp, val));

        if (source === 'slider' && numUpper) numUpper.value = clampedVal.toFixed(2);
        if (source === 'number' && inpUpper) inpUpper.value = clampedVal.toFixed(2);
        if (source === 'angle') {
            if (numUpper) numUpper.value = clampedVal.toFixed(2);
            if (inpUpper) inpUpper.value = clampedVal.toFixed(2);
        }
        const vUpper = document.getElementById('v-upperL');
        if (vUpper) vUpper.textContent = clampedVal.toFixed(2);

        const mVal = fromInputLen(clampedVal, state);
        state.upperSlingLength = mVal;
        state.slingLength = mVal;
        state.slingUserSet = true;
        markCableAdjustMode();
        if (state.heldCableL0) state.heldCableL0.upper = [];

        if (state.gear && state.gear.uppers) {
            state.gear.uppers.forEach(u => {
                if (u) {
                    u.lengthM = mVal;
                    u.userSet = true;
                }
            });
        }

        const isStsVertical = state.beamType === 'container_spreader';
        const spec = (typeof getRigSpec === 'function') ? getRigSpec() : null;
        const horizU = spec ? spec.horizU : Math.max(0.5, (state.L || 6.0) / 4);
        const cosBeta = isStsVertical ? 0 : THREE.MathUtils.clamp(horizU / Math.max(0.05, mVal), 0.01, 0.999);
        const betaDeg = isStsVertical ? 90.0 : (Math.acos(cosBeta) * 180 / Math.PI);
        const alphaDeg = 90 - betaDeg;
        const sinBeta = Math.sin(betaDeg * Math.PI / 180);
        const laf = isStsVertical ? 1.0 : (sinBeta > 0.01 ? (1 / sinBeta) : 1.0);

        if (source !== 'angle' && inpUpperAngle) inpUpperAngle.value = betaDeg.toFixed(1);
        if (lblUpperAngleVal) lblUpperAngleVal.textContent = betaDeg.toFixed(1);
        const vBetaTxt = document.getElementById('v-upper-beta-txt');
        if (vBetaTxt) vBetaTxt.textContent = `${betaDeg.toFixed(1)}°`;
        const vAlphaTxt = document.getElementById('v-upper-alpha-txt');
        if (vAlphaTxt) vAlphaTxt.textContent = `${alphaDeg.toFixed(1)}°`;
        const vLafTxt = document.getElementById('v-upper-laf-txt');
        if (vLafTxt) vLafTxt.textContent = laf.toFixed(3);
        const lblUpperLenIndicator = document.getElementById('lbl-upper-len-indicator');
        if (lblUpperLenIndicator) lblUpperLenIndicator.textContent = `${clampedVal.toFixed(2)} m`;

        const inpSlingL = document.getElementById('inp-slingL');
        const vSlingL = document.getElementById('v-slingL');
        if (inpSlingL) inpSlingL.value = mVal;
        if (vSlingL) vSlingL.textContent = mVal.toFixed(1);

        const sel = (state.gear && state.gear.selection) ? state.gear.selection.find(s => s.kind === 'sling' && s.role === 'upper') : null;
        if (sel) {
            const inpSel = document.getElementById('inp-selectedL');
            const numSel = document.getElementById('num-selectedL');
            if (inpSel) inpSel.value = clampedVal.toFixed(2);
            if (numSel) numSel.value = clampedVal.toFixed(2);
        }
        if (typeof syncHookToRigTaut === 'function') syncHookToRigTaut();
        rebuildCargoAndRig(false);
        syncCableControlsSelection();
        updateRiggingBOMUI();
    };
    if (inpUpper) inpUpper.addEventListener('input', e => onUpperChange(e.target.value, 'slider'));
    if (numUpper) numUpper.addEventListener('input', e => onUpperChange(e.target.value, 'number'));

    const onUpperAngleChange = (betaDegVal) => {
        let beta = parseFloat(betaDegVal);
        if (isNaN(beta)) return;
        beta = Math.round(THREE.MathUtils.clamp(beta, 40, 55));
        const spec = (typeof getRigSpec === 'function') ? getRigSpec() : null;
        const horizU = spec ? spec.horizU : Math.max(0.5, (state.L || 6.0) / 4);
        const cosBeta = Math.cos(beta * Math.PI / 180);
        if (cosBeta <= 0.01) return;
        const newLengthM = horizU / cosBeta;
        if (inpUpperAngle) inpUpperAngle.value = beta;
        if (lblUpperAngleVal) lblUpperAngleVal.textContent = String(beta);
        onUpperChange(toDisplayLen(newLengthM, state), 'angle');
    };
    if (inpUpperAngle) inpUpperAngle.addEventListener('input', e => onUpperAngleChange(e.target.value));

    document.querySelectorAll('.btn-preset-upper-angle').forEach(btn => {
        btn.addEventListener('click', () => {
            const ang = parseFloat(btn.dataset.angle);
            if (!isNaN(ang)) onUpperAngleChange(ang);
        });
    });

    const inpLower = document.getElementById('inp-lowerL');
    const numLower = document.getElementById('num-lowerL');
    const onLowerChange = (valDisplay, source) => {
        const val = parseFloat(valDisplay);
        if (isNaN(val) || val <= 0) return;
        const minLowerDisp = toDisplayLen(0.35, state);
        const maxLowerDisp = toDisplayLen(50.0, state);
        const clampedVal = Math.min(maxLowerDisp, Math.max(minLowerDisp, val));

        if (source === 'slider' && numLower) numLower.value = clampedVal.toFixed(2);
        if (source === 'number' && inpLower) inpLower.value = clampedVal.toFixed(2);
        const vLower = document.getElementById('v-lowerL');
        if (vLower) vLower.textContent = clampedVal.toFixed(2);
        const lblLowerLenIndicator = document.getElementById('lbl-lower-len-indicator');
        if (lblLowerLenIndicator) lblLowerLenIndicator.textContent = `${clampedVal.toFixed(2)} m`;

        const mVal = fromInputLen(clampedVal, state);
        state.lowerSlingLength = mVal;
        state.slingUserSet = true;
        markCableAdjustMode();
        if (state.heldCableL0) state.heldCableL0.leg = [];

        if (state.gear && state.gear.legs) {
            state.gear.legs.forEach(l => {
                if (l) {
                    l.lengthM = mVal;
                    l.userSet = true;
                }
            });
        }

        const sel = (state.gear && state.gear.selection) ? state.gear.selection.find(s => s.kind === 'sling' && s.role === 'leg') : null;
        if (sel) {
            const inpSel = document.getElementById('inp-selectedL');
            const numSel = document.getElementById('num-selectedL');
            if (inpSel) inpSel.value = clampedVal.toFixed(2);
            if (numSel) numSel.value = clampedVal.toFixed(2);
        }
        if (typeof syncHookToRigTaut === 'function') syncHookToRigTaut();
        rebuildCargoAndRig(false);
        syncCableControlsSelection();
        updateRiggingBOMUI();
    };
    if (inpLower) inpLower.addEventListener('input', e => onLowerChange(e.target.value, 'slider'));
    if (numLower) numLower.addEventListener('input', e => onLowerChange(e.target.value, 'number'));

    return { inpUpper, numUpper, onUpperChange, inpLower, numLower, onLowerChange };
}
