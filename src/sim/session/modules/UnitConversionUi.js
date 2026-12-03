// @purpose: Chuyển đổi đơn vị đo chiều dài Mét ⇄ Feet (SI/Imperial) và cập nhật giới hạn thanh kéo trên giao diện
export const M_TO_FT = 3.2808399;
export const FT_TO_M = 1 / 3.2808399;

export function isImperial(state) {
    return state.unitSystem === 'imperial';
}

export function toDisplayLen(m, state) {
    if (m == null || isNaN(m)) return 0;
    return isImperial(state) ? (m * M_TO_FT) : m;
}

export function fromInputLen(v, state) {
    if (v == null || isNaN(v)) return 0;
    return isImperial(state) ? (v * FT_TO_M) : v;
}

export function getLenUnit(state) {
    return isImperial(state) ? 'ft' : 'm';
}

export function updateUnitDisplayElements(deps) {
    const { state, getRigSpec } = deps;
    const isImp = isImperial(state);
    const unitStr = isImp ? 'ft' : 'm';

    const btnUnitHeader = document.getElementById('btn-unit-toggle');
    if (btnUnitHeader) {
        btnUnitHeader.innerHTML = isImp ? '📐 ft (Feet)' : (state.lang === 'en' ? '📏 m (Metric)' : '📏 m (Mét)');
        btnUnitHeader.title = isImp
            ? (state.lang === 'en' ? 'Switch to Metric (m)' : 'Chuyển sang Hệ Mét (m)')
            : (state.lang === 'en' ? 'Switch to Imperial (ft)' : 'Chuyển sang Hệ Feet/Inch (ft)');
    }

    const btnUnitPanel = document.getElementById('btn-unit-toggle-panel');
    const txtUnitBadge = document.getElementById('txt-unit-badge');
    if (txtUnitBadge) {
        txtUnitBadge.textContent = isImp
            ? (state.lang === 'en' ? 'Imperial (ft)' : 'Hệ Feet (ft)')
            : (state.lang === 'en' ? 'Metric (m)' : 'Hệ Mét (m)');
    }
    if (btnUnitPanel) {
        btnUnitPanel.classList.toggle('!bg-sky-700/60', isImp);
        btnUnitPanel.classList.toggle('!border-sky-400', isImp);
    }

    document.querySelectorAll('.unit-len').forEach(el => {
        el.textContent = unitStr;
    });

    const spec = (typeof getRigSpec === 'function') ? getRigSpec() : null;
    const minUpperM = spec ? spec.minUpper : (isImp ? 3.0 : 1.0);
    const maxUpperM = spec ? spec.maxUpper : (isImp ? 90.0 : 30.0);
    const minLowerM = spec ? spec.minLower : (isImp ? 1.5 : 0.5);
    const maxLowerM = spec ? spec.maxLower : (isImp ? 90.0 : 30.0);

    const maxUpper = toDisplayLen(maxUpperM, state);
    const stepUpper = isImp ? 0.1 : 0.05;
    const maxLower = toDisplayLen(maxLowerM, state);
    const stepLower = isImp ? 0.1 : 0.05;

    const minSel = isImp ? 1.0 : 0.3;
    const maxSel = isImp ? 100.0 : 35.0;
    const stepSel = isImp ? 0.1 : 0.05;

    const absMinUpper = toDisplayLen(0.35, state);
    const absMinLower = toDisplayLen(0.35, state);

    const inpUpper = document.getElementById('inp-upperL');
    const numUpper = document.getElementById('num-upperL');
    if (inpUpper) { inpUpper.min = absMinUpper.toFixed(2); inpUpper.max = Math.max(maxUpper, 35.0).toFixed(2); inpUpper.step = stepUpper; }
    if (numUpper) { numUpper.min = absMinUpper.toFixed(2); numUpper.max = Math.max(maxUpper, 50.0).toFixed(2); numUpper.step = stepUpper; }

    const inpLower = document.getElementById('inp-lowerL');
    const numLower = document.getElementById('num-lowerL');
    if (inpLower) { inpLower.min = absMinLower.toFixed(2); inpLower.max = Math.max(maxLower, 35.0).toFixed(2); inpLower.step = stepLower; }
    if (numLower) { numLower.min = absMinLower.toFixed(2); numLower.max = Math.max(maxLower, 50.0).toFixed(2); numLower.step = stepLower; }

    const inpSel = document.getElementById('inp-selectedL');
    const numSel = document.getElementById('num-selectedL');
    if (inpSel) { inpSel.min = minSel; inpSel.max = maxSel; inpSel.step = stepSel; }
    if (numSel) { numSel.min = minSel; numSel.max = maxSel; numSel.step = stepSel; }
}
