// @purpose: Tạo ô nhập Auto/Manual và dựng Mục 2 của Sling Inspector (chiều dài, SWL, khối lượng, SF, tăng đơ & độ giãn Hooke)
import { gearRecord } from './GearCoreAndOverrides.js';
import { createSliderRow } from './GearAutoMathAndWidgets.js';

export function createAutoField({ label, unit = '', isAuto, value, autoValue, decimals = 1, onManualChange, onResetAuto }) {
    const wrap = document.createElement('div');
    wrap.className = 'flex flex-col gap-0.5';

    const top = document.createElement('div');
    top.className = 'flex items-center justify-between text-[10px] font-medium text-slate-300';
    top.innerHTML = `<span>${label}${unit ? ` (${unit})` : ''}:</span>`;

    if (isAuto) {
        const autoBadge = document.createElement('span');
        autoBadge.className = 'text-[9px] px-1.5 py-0.2 rounded bg-emerald-950 text-emerald-400 border border-emerald-600/40 font-mono font-bold leading-tight';
        autoBadge.textContent = 'Auto';
        autoBadge.title = 'Tự động tính toán theo tiêu chuẩn quốc tế ASME / EN';
        top.appendChild(autoBadge);
    } else {
        const resetBtn = document.createElement('button');
        resetBtn.type = 'button';
        resetBtn.className = 'text-[9px] px-1.5 py-0.2 rounded bg-amber-950/80 hover:bg-amber-900 text-amber-300 border border-amber-600/40 font-mono font-semibold transition-colors flex items-center gap-0.5';
        resetBtn.innerHTML = '<span>↺</span><span>Auto</span>';
        resetBtn.title = 'Khôi phục tính tự động theo tiêu chuẩn';
        resetBtn.addEventListener('click', onResetAuto);
        top.appendChild(resetBtn);
    }

    const input = document.createElement('input');
    input.type = 'number';
    input.step = decimals === 2 ? '0.01' : '0.1';
    input.className = `w-full bg-slate-900 border ${isAuto ? 'border-slate-700 text-emerald-300' : 'border-amber-600/60 text-amber-200'} rounded px-2 py-0.5 text-right font-mono text-[11px] focus:outline-none focus:border-sky-400`;
    input.value = Number(isAuto ? autoValue : value).toFixed(decimals);

    input.addEventListener('change', () => {
        const v = parseFloat(input.value);
        if (!isFinite(v)) return;
        onManualChange(v);
    });

    wrap.appendChild(top);
    wrap.appendChild(input);
    return { wrap, input };
}

export function appendSlingSpecsAndSwlSection(box, sel, ctx, deps) {
    const {
        isImp, primary, rec, activeL0, curSf, minStdSf,
        isAutoSwl, autoSwlVal, isAutoMass, autoMassVal
    } = ctx;
    const {
        THREE, state, phy, syncCableRest, syncHookToRigTaut, applyBeamVisuals,
        syncCableControlsSelection, syncSlingSlidersFromState,
        computeRiggingMassBreakdown, scheduleRebuildSpreaderVisuals, renderGearFields
    } = deps;

    const sec2 = document.createElement('div');
    sec2.className = 'bg-slate-900/60 p-2 rounded-lg border border-slate-800/80 flex flex-col gap-1.5';

    const sec2Header = document.createElement('div');
    sec2Header.className = 'flex items-center justify-between text-[11px] font-bold text-sky-300';
    sec2Header.innerHTML = '<span>2. Kích Thước & Tải Trọng Định Mức</span><span class="text-[9px] font-mono text-emerald-400">Tự Động Tính Toán</span>';
    sec2.appendChild(sec2Header);

    const grid2 = document.createElement('div');
    grid2.className = 'space-y-1.5 text-[10px]';

    // 2.1 Chiều dài làm việc
    const isManualLen = rec.lengthM != null;
    const lenDisplayVal = isImp ? (activeL0 * 3.28084) : activeL0;
    const lenUnit = isImp ? 'ft' : 'm';
    const lenStep = isImp ? 0.5 : 0.1;
    const applyInspectorCableLengths = (meters, refreshPanel) => {
        sel.forEach(s => {
            const r = gearRecord(s, deps);
            if (r) {
                r.lengthM = meters;
                r.userSet = true;
                r._nhomAutoLen = false;
                r._manualLengthOverride = true;
            }
            if (state.heldCableL0 && s.role && state.heldCableL0[s.role]) {
                state.heldCableL0[s.role][s.index] = null;
            }
        });
        state.slingUserSet = true;
        if (sel.every(s => s.role === 'upper')) state.upperSlingLength = meters;
        else if (sel.every(s => s.role === 'leg')) state.lowerSlingLength = meters;
        else if (sel.every(s => s.role === 'hanger')) state.hangerSlingLength = meters;
        if (typeof syncCableRest === 'function') syncCableRest(false);
        if (state.poseLock && typeof syncHookToRigTaut === 'function') syncHookToRigTaut();
        if (typeof applyBeamVisuals === 'function') applyBeamVisuals();
        if (typeof syncCableControlsSelection === 'function') syncCableControlsSelection();
        if (typeof syncSlingSlidersFromState === 'function') syncSlingSlidersFromState();
        if (refreshPanel) {
            if (typeof computeRiggingMassBreakdown === 'function') computeRiggingMassBreakdown();
            if (typeof renderGearFields === 'function') renderGearFields();
        }
    };
    const lenRow = createSliderRow({
        label: `Chiều dài làm việc${!isManualLen ? ' · Auto' : ''}`,
        value: lenDisplayVal,
        min: isImp ? 1.0 : 0.3,
        max: isImp ? 130.0 : 40.0,
        step: lenStep,
        decimals: 2,
        unit: ` ${lenUnit}`,
        accent: isManualLen ? 'amber' : 'sky',
        onInput: (newVal) => applyInspectorCableLengths(isImp ? (newVal / 3.28084) : newVal, false),
        onChange: (newVal) => applyInspectorCableLengths(isImp ? (newVal / 3.28084) : newVal, true)
    });
    grid2.appendChild(lenRow.wrap);

    const refreshAll = () => {
        if (typeof computeRiggingMassBreakdown === 'function') computeRiggingMassBreakdown();
        if (typeof scheduleRebuildSpreaderVisuals === 'function') scheduleRebuildSpreaderVisuals();
        if (typeof renderGearFields === 'function') renderGearFields();
    };

    // 2.2 SWL / WLL (t)
    const swlCol = createAutoField({
        label: 'SWL / WLL định mức', unit: 't', isAuto: isAutoSwl,
        value: rec.swlT != null ? rec.swlT : autoSwlVal, autoValue: autoSwlVal, decimals: 2,
        onManualChange: (val) => { sel.forEach(s => { const r = gearRecord(s, deps); if (r) r.swlT = val; }); refreshAll(); },
        onResetAuto: () => { sel.forEach(s => { const r = gearRecord(s, deps); if (r) r.swlT = null; }); refreshAll(); }
    });
    grid2.appendChild(swlCol.wrap);

    // 2.3 Khối lượng sợi cáp (kg)
    const massCol = createAutoField({
        label: 'Khối lượng sợi cáp', unit: 'kg', isAuto: isAutoMass,
        value: rec.massKg != null ? rec.massKg : autoMassVal, autoValue: autoMassVal, decimals: 1,
        onManualChange: (val) => { sel.forEach(s => { const r = gearRecord(s, deps); if (r) r.massKg = val; }); refreshAll(); },
        onResetAuto: () => { sel.forEach(s => { const r = gearRecord(s, deps); if (r) r.massKg = null; }); refreshAll(); }
    });
    grid2.appendChild(massCol.wrap);

    // 2.4 Hệ số an toàn SF
    const sfRow = createSliderRow({
        label: 'Hệ số an toàn SF · MBL/SWL', value: curSf, min: minStdSf || 2, max: 15, step: 0.5, decimals: 1, unit: '', accent: 'amber',
        onInput: (newSf) => {
            sel.forEach(s => { const r = gearRecord(s, deps); if (r) { r.sf = newSf; r.swlT = null; } });
            if (typeof computeRiggingMassBreakdown === 'function') computeRiggingMassBreakdown();
            if (typeof scheduleRebuildSpreaderVisuals === 'function') scheduleRebuildSpreaderVisuals();
        },
        onChange: (newSf) => { sel.forEach(s => { const r = gearRecord(s, deps); if (r) { r.sf = newSf; r.swlT = null; } }); refreshAll(); }
    });
    grid2.appendChild(sfRow.wrap);

    // 2.5 Tăng đơ ΔL & 2.6 Hooke strain
    if (primary.role === 'leg') {
        const curTurn = (state.legDeltaL[primary.index] || 0);
        const applyTurn = (newTurn, syncSel) => {
            const clamped = THREE.MathUtils.clamp(newTurn, -1.5, 2.5);
            sel.forEach(s => {
                if (s.role !== 'leg') return;
                while (state.legDeltaL.length <= s.index) state.legDeltaL.push(0);
                state.legDeltaL[s.index] = clamped;
                if (state.heldCableL0 && state.heldCableL0.leg) state.heldCableL0.leg[s.index] = null;
            });
            if (typeof syncCableRest === 'function') syncCableRest(false);
            if (typeof applyBeamVisuals === 'function') applyBeamVisuals();
            if (syncSel && typeof syncCableControlsSelection === 'function') syncCableControlsSelection();
        };
        const turnRow = createSliderRow({
            label: 'Tăng đơ ΔL', value: curTurn, min: -1.5, max: 2.5, step: 0.02, decimals: 2, unit: ' m', accent: 'sky',
            onInput: (v) => applyTurn(v, false),
            onChange: (v) => applyTurn(v, true)
        });
        grid2.appendChild(turnRow.wrap);

        const hookeCol = document.createElement('div');
        hookeCol.className = 'flex flex-col gap-0.5';
        const deltaM = (phy.cables && phy.cables[primary.index] && phy.cables[primary.index].deltaL) || 0;
        hookeCol.innerHTML = `
            <div class="flex items-center justify-between">
                <span class="text-slate-300 font-medium">Độ giãn Hooke:</span>
                <span class="text-[9px] text-emerald-400 font-mono">Đàn hồi</span>
            </div>
            <div class="h-6 flex items-center justify-between px-2 bg-slate-900 border border-slate-700 rounded text-[11px] font-mono text-emerald-300">
                <span>ΔL_Hooke:</span>
                <span class="font-bold">+${(deltaM * 1000).toFixed(1)} mm</span>
            </div>
        `;
        grid2.appendChild(hookeCol);
    }

    sec2.appendChild(grid2);
    box.appendChild(sec2);
}
