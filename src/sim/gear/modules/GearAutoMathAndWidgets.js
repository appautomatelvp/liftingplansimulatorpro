// @purpose: Tính toán tự động SWL/khối lượng cáp cẩu và tạo widget Stepper/Slider chuẩn cho Gear Editor

export function calculateAutoSlingSWL(rec, deps) {
    const { CAE, state, autoSlingWll } = deps;
    const resolver = (CAE && CAE.resolveSling)
        || (typeof window !== 'undefined' && window.CAE && window.CAE.resolveSling);
    if (resolver) {
        const spec = resolver(rec, { globalType: state.slingType });
        if (spec && isFinite(spec.wllEffectiveT)) return spec.wllEffectiveT;
        if (spec && isFinite(spec.wllT)) return spec.wllT;
    }
    if (typeof autoSlingWll === 'function') {
        return autoSlingWll(rec, state.wllPerLeg || 15.0);
    }
    const parts = Math.max(1, Math.min(4, (rec && rec.parts) || 1));
    const type = (rec && rec.slingType) || state.slingType || 'wire';
    const d = (rec && rec.diaMm) || 22;
    const singleWll = (type === 'chain') ? 0.0315 * d * d : 0.0163 * d * d;
    return Math.max(0.2, Number((singleWll * parts).toFixed(2)));
}

export function calculateAutoSlingMass(rec, lengthM, deps) {
    const { CAE, state } = deps;
    const resolver = (CAE && CAE.resolveSling)
        || (typeof window !== 'undefined' && window.CAE && window.CAE.resolveSling);
    if (resolver) {
        const spec = resolver(rec, {
            globalType: state.slingType,
            lengthMFallback: lengthM || (rec && rec.lengthM) || state.slingLength || 2.5
        });
        if (spec && isFinite(spec.massKg)) return spec.massKg;
    }
    const parts = Math.max(1, Math.min(4, (rec && rec.parts) || 1));
    const look = (rec && rec.slingType) || state.slingType || 'wire';
    const d = Math.max(6, (rec && rec.diaMm) || (look === 'web' || look === 'round_sling' ? 60 : 20));
    const len = Math.max(0.3, Number(lengthM) || (rec && rec.lengthM) || state.slingLength || 2.5);
    const baseKg = (look === 'chain')
        ? (0.0218 * d * d * len + 0.0085 * d * d)
        : (0.0040 * d * d * len + 0.0028 * d * d);
    return Number((baseKg * parts).toFixed(1));
}

export function createStepperControl({ value, min, max, step, decimals = 2, onChange }) {
    const wrap = document.createElement('div');
    wrap.className = 'flex items-center gap-1';

    const decBtn = document.createElement('button');
    decBtn.type = 'button';
    decBtn.className = 'w-6 h-6 flex items-center justify-center rounded bg-slate-800 hover:bg-sky-700 active:bg-sky-800 text-slate-200 border border-slate-700 text-xs font-bold leading-none select-none transition-colors';
    decBtn.textContent = '−';

    const input = document.createElement('input');
    input.type = 'number';
    input.step = String(step);
    if (min != null) input.min = String(min);
    if (max != null) input.max = String(max);
    input.value = Number(value).toFixed(decimals);
    input.className = 'flex-1 min-w-0 bg-slate-900 border border-slate-700 hover:border-sky-500 rounded px-1.5 py-0.5 text-right font-mono text-[11px] text-sky-200 focus:outline-none focus:border-sky-400';

    const incBtn = document.createElement('button');
    incBtn.type = 'button';
    incBtn.className = 'w-6 h-6 flex items-center justify-center rounded bg-slate-800 hover:bg-sky-700 active:bg-sky-800 text-slate-200 border border-slate-700 text-xs font-bold leading-none select-none transition-colors';
    incBtn.textContent = '+';

    decBtn.addEventListener('click', () => {
        let cur = parseFloat(input.value) || 0;
        cur = Math.max(min != null ? min : -Infinity, cur - step);
        input.value = cur.toFixed(decimals);
        onChange(cur);
    });

    incBtn.addEventListener('click', () => {
        let cur = parseFloat(input.value) || 0;
        cur = Math.min(max != null ? max : Infinity, cur + step);
        input.value = cur.toFixed(decimals);
        onChange(cur);
    });

    input.addEventListener('change', () => {
        let cur = parseFloat(input.value);
        if (!isFinite(cur)) return;
        if (min != null) cur = Math.max(min, cur);
        if (max != null) cur = Math.min(max, cur);
        input.value = cur.toFixed(decimals);
        onChange(cur);
    });

    wrap.appendChild(decBtn);
    wrap.appendChild(input);
    wrap.appendChild(incBtn);
    return { wrap, input, decBtn, incBtn };
}

/**
 * Unified horizontal slider + live readout (matches main drawer §1.2 / §1.3).
 * Prefer this for all dimension / CoG / capacity edits in popups.
 */
export function createSliderRow({
    label, value, min, max, step = 0.05, decimals = 2, unit = '',
    accent = 'sky', showNumber = true, nullable = false, placeholder = '',
    onInput, onChange
}) {
    const wrap = document.createElement('div');
    wrap.className = `param-slider-row accent-${accent || 'sky'}`;

    const head = document.createElement('div');
    head.className = 'param-slider-head';
    const lab = document.createElement('span');
    lab.textContent = label;
    const right = document.createElement('div');
    right.className = 'flex items-center gap-1';
    const valEl = document.createElement('span');
    valEl.className = `param-slider-val ${accent === 'amber' ? 'text-amber-300' : accent === 'yellow' ? 'text-yellow-400' : accent === 'emerald' ? 'text-emerald-300' : 'text-sky-300'}`;
    const fmt = (v) => {
        if (v == null || !isFinite(v)) return placeholder || '—';
        return decimals <= 0 ? String(Math.round(v)) : Number(v).toFixed(decimals);
    };
    valEl.textContent = `${fmt(value)}${unit ? unit : ''}`;

    const num = document.createElement('input');
    num.type = 'number';
    num.className = 'param-slider-num';
    num.step = String(step);
    if (min != null) num.min = String(min);
    if (max != null) num.max = String(max);
    if (value != null && isFinite(value)) num.value = fmt(value);
    else num.placeholder = placeholder || 'Auto';
    if (!showNumber) num.style.display = 'none';

    right.appendChild(valEl);
    if (showNumber) right.appendChild(num);
    head.appendChild(lab);
    head.appendChild(right);

    const range = document.createElement('input');
    range.type = 'range';
    range.min = String(min != null ? min : 0);
    range.max = String(max != null ? max : 100);
    range.step = String(step);
    range.value = String(value != null && isFinite(value) ? value : (min != null ? min : 0));

    const emit = (raw, final) => {
        let v = parseFloat(raw);
        if (!isFinite(v)) {
            if (nullable && final && String(raw).trim() === '') {
                valEl.textContent = `${placeholder || 'Auto'}${unit || ''}`;
                if (onChange) onChange(null);
            }
            return;
        }
        if (min != null) v = Math.max(min, v);
        if (max != null) v = Math.min(max, v);
        range.value = String(v);
        num.value = fmt(v);
        valEl.textContent = `${fmt(v)}${unit || ''}`;
        if (final) {
            if (onChange) onChange(v);
        } else if (onInput) onInput(v);
        else if (onChange) onChange(v);
    };

    range.addEventListener('input', () => emit(range.value, false));
    range.addEventListener('change', () => emit(range.value, true));
    num.addEventListener('change', () => emit(num.value, true));
    num.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') { e.preventDefault(); emit(num.value, true); num.blur(); }
    });

    wrap.appendChild(head);
    wrap.appendChild(range);
    return {
        wrap, range, num, valEl,
        setValue: (v) => {
            if (v == null || !isFinite(v)) {
                valEl.textContent = `${placeholder || 'Auto'}${unit || ''}`;
                num.value = '';
                return;
            }
            range.value = String(v);
            num.value = fmt(v);
            valEl.textContent = `${fmt(v)}${unit || ''}`;
        }
    };
}
