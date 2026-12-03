// @purpose: Dựng phần chỉnh kiện hàng quá khổ OOG (Flat Rack / Open Top / Platform) trong Cargo Inspector của Gear Editor
import { createSliderRow } from './GearAutoMathAndWidgets.js';
import {
    toggleOogHasCargoFromEditor,
    applyOogFieldFromEditor
} from './CargoIsoAndOogActions.js';

export function appendCargoOogSection(box, ctx, deps) {
    const { deckOog, isOpenTop, hasDeckCargo } = ctx;
    const { state, L, syncOogCargoUI, rebuildCargoAndRig, renderGearFields, resolveDeckOogGeometry } = deps;

    const oogSec = document.createElement('div');
    oogSec.className = 'bg-slate-900/70 p-2 rounded-lg border border-amber-500/35 space-y-1.5 mt-1.5';
    const oogHead = document.createElement('div');
    oogHead.className = 'flex items-center justify-between gap-1';
    oogHead.innerHTML = `
        <span class="text-[10px] font-bold text-amber-300 uppercase tracking-wide">Kiện hàng trên cont</span>
        <span class="text-[9px] font-mono font-bold px-1.5 py-0.5 rounded ${hasDeckCargo ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40' : 'bg-slate-700 text-slate-300 border border-slate-500'}">${hasDeckCargo ? 'OOG / LOADED' : 'EMPTY TARE'}</span>
    `;
    oogSec.appendChild(oogHead);

    const togRow = document.createElement('div');
    togRow.className = 'flex gap-1';
    const btnCargo = document.createElement('button');
    btnCargo.type = 'button';
    btnCargo.className = hasDeckCargo
        ? 'flex-1 py-1 px-2 rounded text-[10px] font-bold bg-emerald-600 text-white border border-emerald-400 shadow'
        : 'flex-1 py-1 px-2 rounded text-[10px] font-bold bg-slate-800 text-slate-300 border border-slate-600';
    btnCargo.textContent = hasDeckCargo
        ? L('📦 Cargo on deck: ON', '📦 Có hàng trên cont: BẬT')
        : L('📦 Empty frame (tare)', '📦 Không hàng (rỗng)');
    btnCargo.addEventListener('click', () => toggleOogHasCargoFromEditor(deps));
    togRow.appendChild(btnCargo);

    if (isOpenTop) {
        const btnTarp = document.createElement('button');
        btnTarp.type = 'button';
        btnTarp.className = state.oogTarp
            ? 'flex-1 py-1 px-2 rounded text-[10px] font-bold bg-sky-600 text-white border border-sky-400 shadow'
            : 'flex-1 py-1 px-2 rounded text-[10px] font-bold bg-slate-800 text-slate-300 border border-slate-600';
        btnTarp.textContent = state.oogTarp
            ? L('⛺ Tarpaulin: ON', '⛺ Phủ bạt: BẬT')
            : L('⛺ Tarpaulin: OFF', '⛺ Phủ bạt: TẮT');
        btnTarp.addEventListener('click', () => {
            state.oogTarp = !state.oogTarp;
            if (typeof syncOogCargoUI === 'function') syncOogCargoUI(false);
            if (typeof rebuildCargoAndRig === 'function') rebuildCargoAndRig(false);
            if (typeof renderGearFields === 'function') renderGearFields();
        });
        togRow.appendChild(btnTarp);
    }
    oogSec.appendChild(togRow);

    if (hasDeckCargo) {
        const subHint = document.createElement('div');
        subHint.className = 'text-[9px] text-slate-400 leading-snug';
        if (deckOog) {
            subHint.textContent = L(
                'Cargo size vs ISO frame: + over-gauge (OOG), − inset. Frame L×W×H stay ISO.',
                'Kích thước kiện so với khung ISO: + quá khổ (OOG), − thụt vào. Khung L×W×H giữ ISO.'
            );
            oogSec.appendChild(subHint);

            const isFlat = state.cargoType === 'flatrack' || state.cargoType === 'flatrack20';
            const minCrate = 0.50;
            const maxInsetL = Math.max(0.15, (state.L - minCrate) * 0.5);
            const maxInsetW = Math.max(0.15, (state.W - minCrate) * 0.5);
            const deltaDefs = [
                { key: 'oogOh', label: 'OH — so với nóc/sàn', min: -2, max: 4, accent: 'amber' },
                { key: 'oogOwL', label: 'OW trái (−Z)', min: -maxInsetW, max: isFlat ? 2.5 : 0.40, accent: 'sky' },
                { key: 'oogOwR', label: 'OW phải (+Z)', min: -maxInsetW, max: isFlat ? 2.5 : 0.40, accent: 'sky' },
                { key: 'oogOlF', label: isFlat ? 'ΔL trước (≥40cm cánh)' : 'OL trước (+X)', min: -maxInsetL, max: isFlat ? -0.40 : 4, accent: 'emerald' },
                { key: 'oogOlR', label: isFlat ? 'ΔL sau (≥40cm cánh)' : 'OL sau (−X)', min: -maxInsetL, max: isFlat ? -0.40 : 4, accent: 'emerald' }
            ];
            deltaDefs.forEach(def => {
                const row = createSliderRow({
                    label: def.label,
                    value: Number(state[def.key]) || 0,
                    min: def.min, max: def.max, step: 0.05, decimals: 2, unit: ' m',
                    accent: def.accent,
                    onInput: (v) => applyOogFieldFromEditor(def.key, v, deps),
                    onChange: (v) => applyOogFieldFromEditor(def.key, v, deps)
                });
                oogSec.appendChild(row.wrap);
            });

            if (typeof resolveDeckOogGeometry === 'function') {
                const geom = resolveDeckOogGeometry(state.L, state.W, state.H);
                if (geom) {
                    const derived = document.createElement('div');
                    derived.className = 'text-[9px] font-mono text-slate-400 bg-slate-950/50 px-1.5 py-1 rounded border border-slate-800';
                    const crateFormatter = (typeof window !== 'undefined' && window.SafeLift && window.SafeLift.i18n)
                        ? window.SafeLift.i18n.formatCargoCrateLabel
                        : null;
                    derived.textContent = typeof crateFormatter === 'function'
                        ? crateFormatter({ lang: state.lang, geom })
                        : L(
                            `Cargo crate ${geom.cL.toFixed(2)}×${geom.cW.toFixed(2)}×${geom.cH.toFixed(2)} m`,
                            `Kiện quy đổi ${geom.cL.toFixed(2)}×${geom.cW.toFixed(2)}×${geom.cH.toFixed(2)} m`
                        );
                    oogSec.appendChild(derived);
                }
            }
        } else {
            subHint.textContent = L(
                'Cargo inside Open Top bay (absolute). Container outer size stays ISO.',
                'Kiện trong hầm Open Top (kích thước tuyệt đối). Khung ngoài vẫn ISO.'
            );
            oogSec.appendChild(subHint);
            const fitN = state.L > 9 ? 3 : 2;
            const maxDiaByL = (state.L - 0.44 - 0.08 * (fitN - 1)) / fitN;
            [
                { key: 'oogCargoH', label: 'Cao hàng (Ø)', min: 0.8, max: Math.max(state.H * 1.35, maxDiaByL), accent: 'amber' },
                { key: 'oogCargoW', label: 'Rộng hàng', min: 0.5, max: Math.max(0.85, state.W - 0.40), accent: 'sky' },
                { key: 'oogCargoL', label: 'Dài hàng', min: 1.0, max: Math.max(1.5, state.L - 0.40), accent: 'emerald' }
            ].forEach(def => {
                const row = createSliderRow({
                    label: def.label,
                    value: Number(state[def.key]) || def.min,
                    min: def.min, max: def.max, step: 0.05, decimals: 2, unit: ' m',
                    accent: def.accent,
                    onInput: (v) => applyOogFieldFromEditor(def.key, v, deps),
                    onChange: (v) => applyOogFieldFromEditor(def.key, v, deps)
                });
                oogSec.appendChild(row.wrap);
            });
        }
    } else {
        const emptyNote = document.createElement('div');
        emptyNote.className = 'text-[9px] text-slate-400 bg-slate-950/40 px-1.5 py-1 rounded border border-slate-800';
        emptyNote.textContent = L(
            'Empty container — only tare / frame. Turn cargo ON to size the load on deck.',
            'Cont rỗng — chỉ tare/khung. Bật hàng để chỉnh kích thước kiện trên sàn.'
        );
        oogSec.appendChild(emptyNote);
    }
    box.appendChild(oogSec);
}
