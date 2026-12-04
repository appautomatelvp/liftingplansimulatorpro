// @purpose: Đồng bộ bảng điều khiển hàng quá khổ OOG (Open Top, Half-Height, Hard-Top OpenRoof, Flat Rack, Platform) và giới hạn thanh kéo
import { applyOogDefaultDimensions, syncOogCargoBadges } from './LpCogAndOogDefaults.js';
import { resolveIsoSpecFromState, isOpenTopTarpIsoSpec, isHardTopIsoSpec } from '../../../core/IsoContainerCatalog.js';

export function syncOogCargoUI(initDefaults = false, deps) {
    const {
        THREE, state, L, clampDeckOogDeltas, resolveDeckOogGeometry,
        applyCombinedOogCoGDefault, syncCoGSlidersFromState
    } = deps;
    const panel = document.getElementById('oog-cargo-panel');
    if (!panel) return;
    const spec = resolveIsoSpecFromState(state);
    const isTarpOt = isOpenTopTarpIsoSpec(spec) || state.cargoType === 'opentop' || state.cargoType === 'opentop40' || state.cargoType === 'opentop40hc' || state.cargoType === 'halfheight';
    const isHardTopOpen = isHardTopIsoSpec(spec) && state.isoVariant === 'openRoof';
    const isOpenTop = isTarpOt || isHardTopOpen;
    const isFlatRack = spec?.category === 'flatrack' || state.cargoType === 'flatrack' || state.cargoType === 'flatrack20';
    const isPlatform = spec?.category === 'platform' || state.cargoType === 'platform' || state.cargoType === 'platform20';
    const isDeckOog = isFlatRack || isPlatform;
    if (!isOpenTop && !isDeckOog) {
        panel.classList.add('hidden');
        return;
    }
    panel.classList.remove('hidden');

    if (initDefaults) {
        applyOogDefaultDimensions(isOpenTop, isPlatform, deps);
    }

    const titleEl = document.getElementById('lbl-oog-title');
    if (titleEl) {
        titleEl.textContent = isHardTopOpen
            ? L('2B. Hard-Top Open Roof Cargo (OOG)', '2B. Hàng Quá Khổ Hard-Top (Đang mở nắp thép)')
            : (isTarpOt
                ? L('2B. Open Top Cargo & Tarpaulin', '2B. Hàng Open Top & Vải Bạt Nóc')
                : (isPlatform
                    ? L('2B. Platform Deck Cargo (OOG)', '2B. Hàng Trên Sàn Platform (OOG)')
                    : L('2B. Flat Rack OOG Cargo', '2B. Hàng Quá Khổ Flat Rack (OOG)')));
    }

    const btnCargo = document.getElementById('btn-oog-has-cargo');
    if (btnCargo) {
        btnCargo.textContent = state.oogHasCargo
            ? L('📦 Cargo Loaded: ON', '📦 Có Hàng: BẬT')
            : L('📦 Empty Container (Tare)', '📦 Không Hàng (Rỗng)');
        btnCargo.className = state.oogHasCargo
            ? 'flex-1 py-1 px-2 rounded text-[10px] font-bold bg-emerald-600 text-white border border-emerald-400 shadow'
            : 'flex-1 py-1 px-2 rounded text-[10px] font-bold bg-slate-800 text-slate-300 border border-slate-600';
    }

    const btnTarp = document.getElementById('btn-oog-tarp');
    if (btnTarp) {
        // 1.1A ISO panel right above #oog-cargo-panel already provides unified Tarp & Roof Bows controls — avoid duplicate button!
        const hasUnifiedIsoTarp = Boolean(spec && isTarpOt);
        const showLegacyTarp = isTarpOt && !hasUnifiedIsoTarp;
        btnTarp.classList.toggle('hidden', !showLegacyTarp);
        if (showLegacyTarp) {
            btnTarp.textContent = state.oogTarp
                ? L('⛺ Tarpaulin Cover: ON', '⛺ Phủ Bạt Nóc: BẬT')
                : L('⛺ Open Roof (Inspect)', '⛺ Mở Bạt (Xem Hàng)');
            btnTarp.className = state.oogTarp
                ? 'flex-1 py-1 px-2 rounded text-[10px] font-bold bg-sky-600 text-white border border-sky-400 shadow'
                : 'flex-1 py-1 px-2 rounded text-[10px] font-bold bg-slate-800 text-slate-300 border border-slate-600';
        }
    }

    const dimsWrap = document.getElementById('oog-dims-wrap');
    if (dimsWrap) {
        dimsWrap.classList.toggle('opacity-40', !state.oogHasCargo);
        dimsWrap.classList.toggle('pointer-events-none', !state.oogHasCargo);
    }

    const absWrap = document.getElementById('oog-dims-absolute');
    const deltaWrap = document.getElementById('oog-dims-delta');
    if (absWrap) absWrap.classList.toggle('hidden', isDeckOog);
    if (deltaWrap) deltaWrap.classList.toggle('hidden', !isDeckOog);

    if (isDeckOog) {
        if (typeof clampDeckOogDeltas === 'function') clampDeckOogDeltas(state.L, state.W);

        const fmtSigned = (v, digits = 2) => {
            const n = Math.round((Number(v) || 0) * 100) / 100;
            const s = n.toFixed(digits);
            return n > 0 ? `+${s}` : s;
        };

        const minCrate = 0.50;
        const maxInsetL = Math.max(0.15, (state.L - minCrate) * 0.5);
        const maxInsetW = Math.max(0.15, (state.W - minCrate) * 0.5);
        const setRange = (key, lo, hi, step) => {
            const inp = document.getElementById(`inp-${key}`);
            const num = document.getElementById(`num-${key}`);
            if (inp) { inp.min = lo; inp.max = hi; if (step != null) inp.step = step; }
            if (num) { num.min = lo; num.max = hi; if (step != null) num.step = step; }
        };
        setRange('oogOh', -2, 4, 0.05);
        if (isFlatRack) {
            setRange('oogOwL', -maxInsetW, 2.5, 0.05);
            setRange('oogOwR', -maxInsetW, 2.5, 0.05);
            setRange('oogOlF', -maxInsetL, -0.40, 0.05);
            setRange('oogOlR', -maxInsetL, -0.40, 0.05);
        } else {
            setRange('oogOwL', -maxInsetW, 0.40, 0.05);
            setRange('oogOwR', -maxInsetW, 0.40, 0.05);
            setRange('oogOlF', -maxInsetL, 4, 0.1);
            setRange('oogOlR', -maxInsetL, 4, 0.1);
        }

        const lblOlF = document.getElementById('lbl-oog-olF');
        const lblOlR = document.getElementById('lbl-oog-olR');
        const lblOwL = document.getElementById('lbl-oog-owL');
        const lblOwR = document.getElementById('lbl-oog-owR');
        if (isFlatRack) {
            if (lblOlF) lblOlF.textContent = L('ΔL front (gap ≥40cm to wing):', 'ΔL trước (cách cánh ≥40cm):');
            if (lblOlR) lblOlR.textContent = L('ΔL rear (gap ≥40cm to wing):', 'ΔL sau (cách cánh ≥40cm):');
            if (lblOwL) lblOwL.textContent = L('OW left (−Z):', 'OW trái (−Z):');
            if (lblOwR) lblOwR.textContent = L('OW right (+Z):', 'OW phải (+Z):');
        } else {
            if (lblOlF) lblOlF.textContent = L('OL front (+X):', 'OL trước (+X):');
            if (lblOlR) lblOlR.textContent = L('OL rear (−X):', 'OL sau (−X):');
            if (lblOwL) lblOwL.textContent = L('OW left (≤ +40cm):', 'OW trái (≤ +40cm):');
            if (lblOwR) lblOwR.textContent = L('OW right (≤ +40cm):', 'OW phải (≤ +40cm):');
        }

        const syncDeltaField = (key, digits = 2) => {
            const inp = document.getElementById(`inp-${key}`);
            const lo = inp ? parseFloat(inp.min) : -5;
            const hi = inp ? parseFloat(inp.max) : 6;
            let v = Number(state[key]);
            if (!Number.isFinite(v)) v = 0;
            v = THREE.MathUtils.clamp(v, lo, hi);
            state[key] = Math.round(v * 100) / 100;
            const num = document.getElementById(`num-${key}`);
            const lab = document.getElementById(`v-${key}`);
            if (inp) inp.value = state[key];
            if (num && document.activeElement !== num) num.value = state[key].toFixed(digits);
            if (lab) lab.textContent = fmtSigned(state[key], digits);
        };
        ['oogOh', 'oogOwL', 'oogOwR', 'oogOlF', 'oogOlR'].forEach(k => syncDeltaField(k));

        const geom = (typeof resolveDeckOogGeometry === 'function')
            ? resolveDeckOogGeometry(state.L, state.W, state.H) : null;
        if (initDefaults && typeof applyCombinedOogCoGDefault === 'function') {
            applyCombinedOogCoGDefault(state.L, state.W, state.H, geom);
            if (typeof syncCoGSlidersFromState === 'function') syncCoGSlidersFromState();
        }

        const derived = document.getElementById('lbl-oog-derived');
        if (derived && geom) {
            const gapF = isFlatRack ? Math.max(0, -geom.olF) : null;
            const gapR = isFlatRack ? Math.max(0, -geom.olR) : null;
            derived.dataset.i18nDynamic = 'cargo-derived';
            const payload = {
                lang: state.lang,
                geom: { cL: geom.cL, cW: geom.cW, cH: geom.cH },
                state: { cogX: state.cogX, cogY: state.cogY, cogZ: state.cogZ },
                isFlatRack, gapF, gapR
            };
            if (typeof window !== 'undefined' && window.SafeLift) window.SafeLift.cargoDerivedLast = payload;
            const formatter = (typeof window !== 'undefined' && window.SafeLift && window.SafeLift.i18n)
                ? window.SafeLift.i18n.formatCargoDerivedLabel : null;
            if (typeof formatter === 'function') {
                derived.textContent = formatter(payload);
            } else {
                const gapNote = (isFlatRack && gapF != null)
                    ? L(` · End gaps ${gapF.toFixed(2)} / ${gapR.toFixed(2)} m`, ` · Khe cánh ${gapF.toFixed(2)} / ${gapR.toFixed(2)} m`)
                    : '';
                derived.textContent = L(
                    `Derived crate ${geom.cL.toFixed(2)}×${geom.cW.toFixed(2)}×${geom.cH.toFixed(2)} m · Envelope CoG (${state.cogX.toFixed(2)}, ${state.cogY.toFixed(2)}, ${state.cogZ.toFixed(2)})`,
                    `Kiện quy đổi ${geom.cL.toFixed(2)}×${geom.cW.toFixed(2)}×${geom.cH.toFixed(2)} m · CoG bao (${state.cogX.toFixed(2)}, ${state.cogY.toFixed(2)}, ${state.cogZ.toFixed(2)})`
                ) + gapNote;
            }
        }

        const hint = document.getElementById('lbl-oog-delta-hint');
        if (hint) {
            hint.textContent = isFlatRack
                ? L(
                    'Flat Rack: end wings block over-length. ΔL front/rear adjust cargo length/position but each end keeps ≥40 cm clear of the wing. OW may go OOG. OH subtracts deck thickness.',
                    'Flat Rack: 2 cánh chặn quá dài. ΔL trước/sau chỉnh dài & lệch kiện nhưng mỗi đầu cách cánh ≥40 cm. OW vẫn được OOG. OH trừ thớt đáy.'
                )
                : L(
                    'Platform: no end walls — OL may overhang. OW left/right adjustable but ≤ +40 cm past each side edge. OH subtracts deck thickness.',
                    'Platform: không có cánh đầu — OL được thò dài. OW trái/phải chỉnh được nhưng ≤ +40 cm quá mép mỗi bên. OH trừ thớt đáy.'
                );
        }
    } else {
        const inpH = document.getElementById('inp-oogH');
        const inpW = document.getElementById('inp-oogW');
        const inpL = document.getElementById('inp-oogL');
        const numH = document.getElementById('num-oogH');
        const numW = document.getElementById('num-oogW');
        const numL = document.getElementById('num-oogL');
        if (inpH) {
            const fitN = state.L > 9 ? 3 : 2;
            const maxDiaByL = (state.L - 0.44 - 0.08 * (fitN - 1)) / fitN;
            inpH.max = Math.max(state.H * 1.35, maxDiaByL).toFixed(2);
            if (state.oogCargoH > maxDiaByL) state.oogCargoH = Math.round(maxDiaByL * 100) / 100;
            inpH.value = state.oogCargoH;
            if (numH && document.activeElement !== numH) numH.value = state.oogCargoH.toFixed(2);
            document.getElementById('v-oogH').textContent = state.oogCargoH.toFixed(2);
        }
        if (inpW) {
            const otMaxW = Math.max(0.85, state.W - 0.40);
            inpW.max = otMaxW.toFixed(2);
            if (state.oogCargoW > otMaxW) state.oogCargoW = Math.min(0.95, otMaxW);
            inpW.value = state.oogCargoW;
            if (numW && document.activeElement !== numW) numW.value = state.oogCargoW.toFixed(2);
            document.getElementById('v-oogW').textContent = state.oogCargoW.toFixed(2);
        }
        if (inpL) {
            inpL.max = (state.L - 0.40).toFixed(1);
            if (state.oogCargoL > state.L - 0.40) state.oogCargoL = Math.max(1.5, state.L - 0.40);
            inpL.value = state.oogCargoL;
            if (numL && document.activeElement !== numL) numL.value = state.oogCargoL.toFixed(2);
            document.getElementById('v-oogL').textContent = state.oogCargoL.toFixed(2);
        }
    }

    syncOogCargoBadges(isDeckOog, deps);
}
