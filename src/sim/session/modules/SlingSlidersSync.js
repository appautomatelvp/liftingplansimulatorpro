// @purpose: Đồng bộ toàn bộ thanh kéo chiều dài cáp (Upper/Lower/Hanger), chiều dài dầm, góc β/α/LAF, WLL và kích cỡ cáp lên UI
import { toDisplayLen, updateUnitDisplayElements } from './UnitConversionUi.js';

export function syncSlingSlidersFromState(deps) {
    const {
        THREE, CAE, state, phy, getRigSpec, isoTwistlockSpan, memberSpec,
        updateStsBeamDimUI, hasCascadedHangerTier, isStsDirectAttach,
        syncCableAutoBalanceVisibility, updateCableQuickSelector,
        syncCableControlsSelection, updateRiggingBOMUI
    } = deps;

    const spec = (typeof getRigSpec === 'function') ? getRigSpec() : null;
    updateUnitDisplayElements(deps);

    const upperM = state.upperSlingLength != null ? state.upperSlingLength : (spec ? spec.topLeg : 8.0);
    const lowerM = state.lowerSlingLength != null ? state.lowerSlingLength : (spec ? spec.lower : 2.0);
    const hangerM = state.hangerSlingLength != null ? state.hangerSlingLength : (spec ? (spec.hanger || 2.0) : 2.0);

    const dispUpper = toDisplayLen(upperM, state);
    const dispLower = toDisplayLen(lowerM, state);
    const dispHanger = toDisplayLen(hangerM, state);

    const inpUpper = document.getElementById('inp-upperL');
    const numUpper = document.getElementById('num-upperL');
    const vUpper = document.getElementById('v-upperL');
    if (inpUpper) inpUpper.value = dispUpper.toFixed(2);
    if (numUpper) numUpper.value = dispUpper.toFixed(2);
    if (vUpper) vUpper.textContent = dispUpper.toFixed(2);

    const inpLower = document.getElementById('inp-lowerL');
    const numLower = document.getElementById('num-lowerL');
    const vLower = document.getElementById('v-lowerL');
    if (inpLower) inpLower.value = dispLower.toFixed(2);
    if (numLower) numLower.value = dispLower.toFixed(2);
    if (vLower) vLower.textContent = dispLower.toFixed(2);

    const inpHanger = document.getElementById('inp-hangerL');
    const numHanger = document.getElementById('num-hangerL');
    const vHanger = document.getElementById('v-hangerL');
    if (inpHanger) inpHanger.value = dispHanger.toFixed(2);
    if (numHanger) numHanger.value = dispHanger.toFixed(2);
    if (vHanger) vHanger.textContent = dispHanger.toFixed(2);
    const lblHangerLen = document.getElementById('lbl-hanger-len-indicator');
    if (lblHangerLen) lblHangerLen.textContent = `${dispHanger.toFixed(2)} m`;

    let beamLenM = 12.2;
    if (state.beamType === 'container_spreader' && typeof isoTwistlockSpan === 'function') {
        beamLenM = isoTwistlockSpan(state.stsSizeFt || 40).spanX;
    } else if (typeof memberSpec === 'function') {
        const m = memberSpec('main');
        if (m && m.length) beamLenM = m.length;
    } else if (state.gear && state.gear.members && state.gear.members.main && state.gear.members.main.lengthM) {
        beamLenM = state.gear.members.main.lengthM;
    } else {
        beamLenM = Math.max(1.2, state.L || 12.2);
    }
    const inpBeamL = document.getElementById('inp-beamL');
    const numBeamL = document.getElementById('num-beamL');
    const vBeamL = document.getElementById('v-beamL');
    const vBeamMass = document.getElementById('v-beam-mass');
    if (inpBeamL) inpBeamL.value = beamLenM.toFixed(2);
    if (numBeamL) numBeamL.value = beamLenM.toFixed(2);
    if (vBeamL) vBeamL.textContent = beamLenM.toFixed(2);
    if (vBeamMass) {
        const massKg = Math.round(400 + beamLenM * 55);
        vBeamMass.textContent = `${state.lang === 'en' ? 'Tare' : 'Tự trọng'}: ~${massKg} kg`;
    }
    if (typeof updateStsBeamDimUI === 'function') updateStsBeamDimUI();

    const isStsVertical = state.beamType === 'container_spreader';
    const horizU = spec ? spec.horizU : Math.max(0.5, (state.L || 6.0) / 4);
    const cosBeta = isStsVertical ? 0 : THREE.MathUtils.clamp(horizU / Math.max(0.05, upperM), 0.01, 0.999);
    const betaDeg = isStsVertical ? 90.0 : (Math.acos(cosBeta) * 180 / Math.PI);
    const alphaDeg = 90 - betaDeg;
    const sinBeta = Math.sin(betaDeg * Math.PI / 180);
    const laf = isStsVertical ? 1.0 : (sinBeta > 0.01 ? (1 / sinBeta) : 1.0);

    const inpUpperAngle = document.getElementById('inp-upper-angle');
    const lblUpperAngleVal = document.getElementById('lbl-upper-angle-val');
    const vBetaTxt = document.getElementById('v-upper-beta-txt');
    const vAlphaTxt = document.getElementById('v-upper-alpha-txt');
    const vLafTxt = document.getElementById('v-upper-laf-txt');
    const lblUpperLenIndicator = document.getElementById('lbl-upper-len-indicator');
    if (inpUpperAngle) inpUpperAngle.value = betaDeg.toFixed(1);
    if (lblUpperAngleVal) lblUpperAngleVal.textContent = betaDeg.toFixed(1);
    if (vBetaTxt) vBetaTxt.textContent = `${betaDeg.toFixed(1)}°`;
    if (vAlphaTxt) vAlphaTxt.textContent = `${alphaDeg.toFixed(1)}°`;
    if (vLafTxt) vLafTxt.textContent = laf.toFixed(3);
    if (lblUpperLenIndicator) lblUpperLenIndicator.textContent = `${dispUpper.toFixed(2)} m`;

    const lblLowerLenIndicator = document.getElementById('lbl-lower-len-indicator');
    if (lblLowerLenIndicator) lblLowerLenIndicator.textContent = `${dispLower.toFixed(2)} m`;
    const lblLowerAngle = document.getElementById('lbl-lower-angle-indicator');
    if (lblLowerAngle) {
        const horizL = spec ? (spec.horizL || 0) : 0;
        if (horizL < 0.1) {
            lblLowerAngle.textContent = '🟢 Thẳng đứng 90° (Zero Lateral Shear)';
            lblLowerAngle.className = 'text-emerald-400 font-bold';
        } else {
            const deg = Math.atan2(dispLower, horizL) * 180 / Math.PI;
            lblLowerAngle.textContent = state.lang === 'en'
                ? `Angle from vertical α: ${deg.toFixed(1)}°`
                : `Góc nghiêng α: ${deg.toFixed(1)}°`;
            lblLowerAngle.className = 'text-amber-300 font-bold';
        }
    }

    const inpSlingL = document.getElementById('inp-slingL');
    const vSlingL = document.getElementById('v-slingL');
    if (inpSlingL) inpSlingL.value = upperM.toFixed(1);
    if (vSlingL) vSlingL.textContent = upperM.toFixed(1);

    const inpWll = document.getElementById('inp-wll');
    const numWll = document.getElementById('num-wll');
    const vWll = document.getElementById('v-wll');
    if (inpWll) inpWll.value = (state.wllPerLeg || 15.0).toFixed(1);
    if (numWll) numWll.value = (state.wllPerLeg || 15.0).toFixed(1);
    if (vWll) vWll.textContent = (state.wllPerLeg || 15.0).toFixed(1);

    const inpSlingDia = document.getElementById('inp-sling-dia');
    const numSlingDia = document.getElementById('num-sling-dia');
    const badgeSlingSize = document.getElementById('badge-sling-size');
    const readoutMass = document.getElementById('readout-sling-unit-mass');
    const getPhysSpec = (CAE && CAE.getSlingPhysicalSpec)
        || (typeof window !== 'undefined' && window.CAE && window.CAE.getSlingPhysicalSpec);
    if (getPhysSpec) {
        const pSpec = getPhysSpec(state.slingType || 'wire', state.wllPerLeg || 15.0, state.slingDiaMm);
        if (badgeSlingSize) badgeSlingSize.textContent = pSpec.specText;
        if (inpSlingDia && document.activeElement !== inpSlingDia) inpSlingDia.value = pSpec.diaMm;
        if (numSlingDia && document.activeElement !== numSlingDia) numSlingDia.value = pSpec.diaMm;
        if (readoutMass) {
            const singleMassKg = pSpec.computeMassKg(upperM, 1);
            readoutMass.textContent = state.lang === 'en'
                ? `~${pSpec.linearMassKgPerM.toFixed(2)} kg/m · ${singleMassKg.toFixed(1)} kg/leg`
                : `~${pSpec.linearMassKgPerM.toFixed(2)} kg/m · ${singleMassKg.toFixed(1)} kg/sợi`;
        }
    }

    const rowLower = document.getElementById('row-lower-sling');
    const rowHanger = document.getElementById('row-hanger-sling');
    const lblUpperTitle = document.getElementById('lbl-upper-title');
    const lblLowerTitle = document.getElementById('lbl-lower-title');
    const lblHangerTitle = document.getElementById('lbl-hanger-title');
    const angleUpper = spec ? spec.betaDeg : 50;
    const angleLower = (phy.legAngleDeg && phy.legAngleDeg[0] != null) ? phy.legAngleDeg[0] : 90.0;
    const showHanger = hasCascadedHangerTier();

    const stsDirectUi = state.beamType === 'container_spreader'
        && (typeof isStsDirectAttach === 'function'
            ? isStsDirectAttach()
            : (state.stsAttachMode || 'direct') !== 'cable');
    if (state.beamType === 'none' || stsDirectUi) {
        if (rowLower) rowLower.classList.add('hidden');
        if (rowHanger) rowHanger.classList.add('hidden');
        if (lblUpperTitle) {
            if (stsDirectUi) {
                lblUpperTitle.textContent = state.lang === 'en'
                    ? `Hoist falls (Headblock) [β: ${angleUpper.toFixed(0)}°]:`
                    : `Cáp tời → Headblock [β: ${angleUpper.toFixed(0)}°]:`;
            } else {
                lblUpperTitle.textContent = state.lang === 'en'
                    ? `Tier 1 (Direct Bridle: Hook ➔ Cargo) [β: ${angleUpper.toFixed(0)}°]:`
                    : `Tầng 1 (Cáp chùm trực tiếp — Móc ➔ Tai cẩu) [β: ${angleUpper.toFixed(0)}°]:`;
            }
        }
    } else {
        if (rowLower) rowLower.classList.remove('hidden');
        if (rowHanger) {
            if (showHanger) rowHanger.classList.remove('hidden');
            else rowHanger.classList.add('hidden');
        }
        if (lblUpperTitle) lblUpperTitle.textContent = state.lang === 'en'
            ? `Tier 1 (Top Bridle: Hook ➔ Beam) [β: ${angleUpper.toFixed(0)}°]:`
            : `Tầng 1 (Top Bridle — Móc ➔ Dầm) [β: ${angleUpper.toFixed(0)}°]:`;
        if (lblLowerTitle) lblLowerTitle.textContent = state.lang === 'en'
            ? (showHanger
                ? `Tier 3 (Lower Legs: Sub-beam ➔ Cargo) [α: ${angleLower.toFixed(0)}°]:`
                : `Tier 2 (Lower Legs: Beam ➔ Cargo) [α: ${angleLower.toFixed(0)}°]:`)
            : (showHanger
                ? `Tầng 3 (Lower Legs — Dầm phụ ➔ Tai Cẩu) [α: ${angleLower.toFixed(0)}°]:`
                : `Tầng 2 (Lower Legs — Dầm ➔ Tai Cẩu) [α: ${angleLower.toFixed(0)}°]:`);
        if (lblHangerTitle) lblHangerTitle.textContent = state.lang === 'en'
            ? `Tier 2 (Hanger: Main beam ➔ Sub-beam) [L: ${hangerM.toFixed(1)}m]:`
            : `Tầng 2 (Hanger — Dầm chính ➔ Dầm phụ) [L: ${hangerM.toFixed(1)}m]:`;
    }

    syncCableAutoBalanceVisibility();
    updateCableQuickSelector();
    syncCableControlsSelection();
    updateRiggingBOMUI();
}
