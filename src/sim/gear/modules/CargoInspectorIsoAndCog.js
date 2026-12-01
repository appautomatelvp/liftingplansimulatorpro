// @purpose: Dựng Cargo Inspector phần khung container ISO/kích thước tự do, trọng lượng/tare và cụm chỉnh trọng tâm CoG trong Gear Editor
import { gearRecord } from './GearCoreAndOverrides.js';
import { createSliderRow } from './GearAutoMathAndWidgets.js';
import {
    cargoIsoFamily,
    isOogCapableCargo,
    isDeckOogCargo,
    isoSiblingPresets,
    shortIsoChipLabel,
    applyIsoCargoPresetFromEditor,
    applyCargoDimFromEditor,
    bindGearCogMapCanvas
} from './CargoIsoAndOogActions.js';
import { appendCargoOogSection } from './CargoInspectorOogSection.js';

export function renderCargoInspector(box, deps) {
    try {
        renderCargoInspectorBody(box, deps);
    } catch (err) {
        console.error('[renderCargoInspector]', err);
        const fallback = document.createElement('div');
        fallback.className = 'text-[10px] text-rose-300 bg-rose-950/40 border border-rose-700/50 rounded p-2';
        fallback.textContent = 'Không tải được form chỉnh kiện — xem console. Thử chọn lại kiện hàng.';
        box.appendChild(fallback);
    }
}

export function renderCargoInspectorBody(box, deps) {
    const {
        state, L, libraryCatalog, syncCoGSlidersFromState,
        renderGearFields, draw2DFootprintMap, draw2DFootprintMapOn
    } = deps;
    gearRecord({ kind: 'cargo' }, deps);
    const dimL = state.L;
    const dimW = state.W;
    const dimH = state.H;
    const weight = state.weight;
    const isoFam = cargoIsoFamily(null, state);
    const siblings = isoSiblingPresets(state.cargoType, deps);
    const oogCapable = isOogCapableCargo(null, state);
    const deckOog = isDeckOogCargo(null, state);
    const isOpenTop = state.cargoType === 'opentop' || state.cargoType === 'opentop40';
    const hasDeckCargo = state.oogHasCargo !== false;
    const cat = (libraryCatalog && libraryCatalog.cargo) ? libraryCatalog.cargo : [];
    const preset = cat.find(item => item.id === state.cargoType);
    const tareVal = state.tareT != null ? state.tareT
        : (preset && preset.tareT != null ? preset.tareT : Math.max(0.5, weight * 0.12));

    // --- A. Container / ISO frame ---
    const frameSec = document.createElement('div');
    frameSec.className = 'bg-slate-900/70 p-2 rounded-lg border border-sky-500/30 space-y-1.5';
    const frameHead = document.createElement('div');
    frameHead.className = 'flex items-center justify-between gap-1';
    frameHead.innerHTML = `
        <span class="text-[10px] font-bold text-sky-300 uppercase tracking-wide">${isoFam ? 'Khung container ISO' : 'Kích thước kiện'}</span>
        <span class="text-[9px] font-mono font-bold px-1.5 py-0.5 rounded bg-sky-500/15 text-sky-300 border border-sky-500/40">${preset && preset.isoCode ? ('ISO ' + preset.isoCode) : (isoFam ? 'ISO 668' : 'FREE')}</span>
    `;
    frameSec.appendChild(frameHead);

    if (isoFam && siblings.length) {
        const hint = document.createElement('div');
        hint.className = 'text-[9px] text-slate-400 leading-snug';
        hint.textContent = L(
            'Outer box follows world ISO sizes (ISO 668 / 1496). Pick a standard — L×W×H are locked.',
            'Khung ngoài theo chuẩn ISO thế giới (ISO 668 / 1496). Chọn cỡ chuẩn — L×W×H bị khóa.'
        );
        frameSec.appendChild(hint);

        const chips = document.createElement('div');
        chips.className = 'flex flex-wrap gap-1';
        siblings.forEach(p => {
            const btn = document.createElement('button');
            btn.type = 'button';
            const active = p.id === state.cargoType;
            btn.className = active
                ? 'text-[9px] font-bold px-1.5 py-0.5 rounded bg-sky-600 text-white border border-sky-400'
                : 'text-[9px] font-medium px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-600 hover:bg-slate-700';
            btn.textContent = shortIsoChipLabel(p);
            btn.title = `${p.name}\n${p.L}×${p.W}×${p.H} m`;
            btn.addEventListener('click', () => applyIsoCargoPresetFromEditor(p.id, deps));
            chips.appendChild(btn);
        });
        frameSec.appendChild(chips);

        const readouts = document.createElement('div');
        readouts.className = 'grid grid-cols-3 gap-1 text-[10px] font-mono';
        [['L', dimL, 'm'], ['W', dimW, 'm'], ['H', dimH, 'm']].forEach(([lab, val, u]) => {
            const cell = document.createElement('div');
            cell.className = 'bg-slate-950/70 rounded border border-slate-800 px-1.5 py-1 text-center';
            cell.innerHTML = `<div class="text-[8px] text-slate-400 uppercase">${lab}</div><div class="text-sky-200 font-bold">${Number(val).toFixed(3)} ${u}</div>`;
            readouts.appendChild(cell);
        });
        frameSec.appendChild(readouts);
    } else {
        [
            { key: 'L', label: 'Chiều dài (L)', value: dimL, min: 0.5, max: 30, step: 0.05, unit: 'm', accent: 'sky', decimals: 2 },
            { key: 'W', label: 'Chiều rộng (W)', value: dimW, min: 0.4, max: 12, step: 0.05, unit: 'm', accent: 'sky', decimals: 2 },
            { key: 'H', label: 'Chiều cao (H)', value: dimH, min: 0.2, max: 12, step: 0.05, unit: 'm', accent: 'sky', decimals: 2 }
        ].forEach(def => {
            const row = createSliderRow({
                ...def,
                onInput: (v) => applyCargoDimFromEditor({ [def.key]: v }, deps),
                onChange: (v) => applyCargoDimFromEditor({ [def.key]: v }, deps)
            });
            frameSec.appendChild(row.wrap);
        });
    }

    const weightRow = createSliderRow({
        label: 'Tổng trọng lượng (Gross)',
        value: weight,
        min: 0.5, max: 500, step: 0.5, decimals: 1, unit: ' t', accent: 'amber',
        onInput: (v) => applyCargoDimFromEditor({ weight: v }, deps),
        onChange: (v) => applyCargoDimFromEditor({ weight: v }, deps)
    });
    frameSec.appendChild(weightRow.wrap);

    const tareRow = createSliderRow({
        label: 'Tare (khung rỗng)',
        value: tareVal,
        min: 0, max: 80, step: 0.1, decimals: 2, unit: ' t', accent: 'emerald',
        onInput: (v) => applyCargoDimFromEditor({ tareT: v }, deps),
        onChange: (v) => applyCargoDimFromEditor({ tareT: v }, deps)
    });
    frameSec.appendChild(tareRow.wrap);
    box.appendChild(frameSec);

    // --- B. Cargo on container (Flat Rack / Open Top / Platform) ---
    if (oogCapable) {
        appendCargoOogSection(box, { deckOog, isOpenTop, hasDeckCargo }, deps);
    }

    // --- C. CoG (same as main §1.3) ---
    const cogSec = document.createElement('div');
    cogSec.className = 'gear-cog-block mt-1.5';
    const cogHead = document.createElement('div');
    cogHead.className = 'flex items-center justify-between mb-1';
    cogHead.innerHTML = `
        <span class="text-[10px] font-bold text-yellow-400 uppercase tracking-wide">Trọng tâm CoG</span>
        <button type="button" class="text-[9px] bg-slate-800 hover:bg-slate-700 text-slate-200 px-1.5 py-0.5 rounded border border-slate-600" data-gear-reset-cog>Đưa về tâm 0</button>
    `;
    cogSec.appendChild(cogHead);

    const cogBody = document.createElement('div');
    cogBody.className = 'flex gap-2 items-start';
    const mapCol = document.createElement('div');
    mapCol.className = 'flex flex-col items-center flex-none';
    const mapCanvas = document.createElement('canvas');
    mapCanvas.id = 'gear-cog-map-canvas';
    mapCanvas.width = 88;
    mapCanvas.height = 64;
    mapCanvas.className = 'rounded border border-slate-700 bg-slate-950 cursor-crosshair';
    mapCanvas.title = 'Kéo để đặt CoG trên mặt bằng';
    mapCol.appendChild(mapCanvas);
    const mapLbl = document.createElement('span');
    mapLbl.className = 'text-[8px] text-slate-400 mt-0.5';
    mapLbl.textContent = 'Mặt bằng LP & CoG';
    mapCol.appendChild(mapLbl);
    cogBody.appendChild(mapCol);

    const sliderCol = document.createElement('div');
    sliderCol.className = 'flex-1 space-y-1 min-w-0';
    const halfL = Math.max(0.5, dimL * 0.45);
    const halfW = Math.max(0.4, dimW * 0.45);
    [
        { key: 'cogX', label: 'Lệch dọc X (eX)', value: state.cogX, min: -halfL, max: halfL },
        { key: 'cogZ', label: 'Lệch ngang Z (eZ)', value: state.cogZ, min: -halfW, max: halfW },
        { key: 'cogY', label: 'Độ cao CoG (eY)', value: state.cogY, min: -1.0, max: Math.max(1.5, dimH * 0.55) }
    ].forEach(def => {
        const row = createSliderRow({
            ...def,
            step: 0.05, decimals: 2, unit: 'm', accent: 'yellow', showNumber: true,
            onInput: (v) => {
                applyCargoDimFromEditor({ [def.key]: v }, deps);
                if (typeof syncCoGSlidersFromState === 'function') syncCoGSlidersFromState();
            },
            onChange: (v) => {
                applyCargoDimFromEditor({ [def.key]: v }, deps);
                if (typeof syncCoGSlidersFromState === 'function') syncCoGSlidersFromState();
            }
        });
        row.wrap.setAttribute('data-gear-cog-key', def.key);
        row.wrap.addEventListener('gear-sync', (e) => row.setValue(e.detail));
        sliderCol.appendChild(row.wrap);
    });
    cogBody.appendChild(sliderCol);
    cogSec.appendChild(cogBody);

    const tip = document.createElement('div');
    tip.className = 'text-[9px] text-yellow-300/90 bg-yellow-500/10 px-1.5 py-1 rounded border border-yellow-500/20 mt-1.5';
    tip.innerHTML = isoFam
        ? '💡 Khung ISO cố định · chỉnh kiện trên cont / CoG · đồng bộ bảng chính.'
        : '💡 Kéo quả cầu <b>CoG</b> trên 3D hoặc thanh kéo — đồng bộ bảng chính.';
    cogSec.appendChild(tip);

    cogHead.querySelector('[data-gear-reset-cog]').addEventListener('click', () => {
        applyCargoDimFromEditor({ cogX: 0, cogY: 0, cogZ: 0 }, deps);
        if (typeof syncCoGSlidersFromState === 'function') syncCoGSlidersFromState();
        if (typeof renderGearFields === 'function') renderGearFields();
    });

    box.appendChild(cogSec);
    bindGearCogMapCanvas(mapCanvas, deps);
    if (typeof draw2DFootprintMap === 'function') draw2DFootprintMap();
    else if (typeof draw2DFootprintMapOn === 'function') draw2DFootprintMapOn(mapCanvas);
}
