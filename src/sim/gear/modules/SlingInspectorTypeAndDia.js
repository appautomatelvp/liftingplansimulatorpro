// @purpose: Dựng Mục 1 của Sling Inspector (chủng loại dây cẩu, cấp bền, số sợi chập & đường kính/bản rộng) trong Gear Editor
import { gearRecord } from './GearCoreAndOverrides.js';
import { createSliderRow } from './GearAutoMathAndWidgets.js';

export function appendSlingTypeAndDiaSection(box, sel, ctx, deps) {
    const { slingSpec, curType, curGrade, curParts, curDia } = ctx;
    const { computeRiggingMassBreakdown, scheduleRebuildSpreaderVisuals, renderGearFields } = deps;

    const sec1 = document.createElement('div');
    sec1.className = 'bg-slate-900/60 p-2 rounded-lg border border-slate-800/80 flex flex-col gap-1.5';

    const sec1Header = document.createElement('div');
    sec1Header.className = 'flex items-center justify-between text-[11px] font-bold text-sky-300';
    sec1Header.innerHTML = `<span>1. Quy Cách & Chủng Loại Cáp</span><span class="text-[9px] font-mono text-emerald-400 font-bold">${slingSpec ? slingSpec.label : 'Tham chiếu dây cẩu'}</span>`;
    sec1.appendChild(sec1Header);

    const grid1 = document.createElement('div');
    grid1.className = 'grid grid-cols-2 gap-2 text-[10px]';

    // 1.1 Loại cáp
    const typeCol = document.createElement('div');
    typeCol.className = 'flex flex-col gap-0.5';
    typeCol.innerHTML = '<span class="text-slate-300 font-medium">Chủng loại dây cẩu:</span>';
    const typeSelect = document.createElement('select');
    typeSelect.className = 'w-full bg-slate-900 border border-slate-700 hover:border-sky-500 rounded px-1.5 py-1 text-[11px] text-sky-200 font-semibold focus:outline-none focus:border-sky-400';
    [
        ['chain', '⛓️ Xích cẩu (Alloy Chain · G80/G100/G120)'],
        ['wire', '🔩 Cáp thép (Wire Rope · IWRC/FC)'],
        ['web', '🎗️ Cáp bẹ dẹt (Webbing · Mã màu tham chiếu)'],
        ['round_sling', '⭕ Cáp vải tròn (Round · Lõi chịu lực)'],
        ['grommet', '🔄 Cáp vòng kín (Grommet)']
    ].forEach(([val, label]) => {
        const opt = document.createElement('option');
        opt.value = val;
        opt.textContent = label;
        if (curType === val) opt.selected = true;
        typeSelect.appendChild(opt);
    });
    typeSelect.addEventListener('change', () => {
        const newType = typeSelect.value;
        sel.forEach(s => {
            const r = gearRecord(s, deps);
            if (!r) return;
            r.slingType = newType;
            r.slingTypeUserSet = true;
            r.swlT = null;
            r.massKg = null;
            if (newType === 'chain') {
                r.grade = 'g80';
                r.sf = 4;
                if (!r.diaMm || r.diaMm > 36 || r.diaMm < 10) r.diaMm = 16;
            } else if (newType === 'wire') {
                r.grade = 'iwrc_1960';
                r.sf = 5;
                if (!r.diaMm || r.diaMm > 52 || r.diaMm < 12) r.diaMm = 22;
            } else if (newType === 'web') {
                r.grade = 'poly';
                r.sf = 7;
                if (!r.diaMm || r.diaMm < 30) r.diaMm = 60;
            } else if (newType === 'round_sling') {
                r.grade = 'poly';
                r.sf = 7;
                if (!r.diaMm || r.diaMm < 25) r.diaMm = 40;
            } else if (newType === 'grommet') {
                r.grade = 'iwrc_1960';
                r.sf = 5;
                if (!r.diaMm || r.diaMm < 14) r.diaMm = 22;
            }
        });
        if (typeof computeRiggingMassBreakdown === 'function') computeRiggingMassBreakdown();
        if (typeof scheduleRebuildSpreaderVisuals === 'function') scheduleRebuildSpreaderVisuals();
        if (typeof renderGearFields === 'function') renderGearFields();
    });
    typeCol.appendChild(typeSelect);
    grid1.appendChild(typeCol);

    // 1.2 Cấp bền / Lõi (Grade)
    const gradeCol = document.createElement('div');
    gradeCol.className = 'flex flex-col gap-0.5';
    gradeCol.innerHTML = '<span class="text-slate-300 font-medium">Cấp bền / Tiêu chuẩn:</span>';
    const gradeSelect = document.createElement('select');
    gradeSelect.className = 'w-full bg-slate-900 border border-slate-700 hover:border-sky-500 rounded px-1.5 py-1 text-[11px] text-sky-200 focus:outline-none focus:border-sky-400';
    let gradeOptions = [];
    if (curType === 'chain') {
        gradeOptions = [
            ['g80', 'Grade 80 · Thép hợp kim · SF 4:1'],
            ['g100', 'Grade 100 · Siêu cường (+25% WLL)'],
            ['g120', 'Grade 120 · Cường lực (+50% WLL)']
        ];
    } else if (curType === 'web') {
        gradeOptions = [
            ['poly', 'Polyester PES · Tham chiếu SF 7:1'],
            ['hmpe', 'HMPE Dyneema siêu chịu tải']
        ];
    } else if (curType === 'round_sling') {
        gradeOptions = [
            ['poly', 'Polyester Core · Tham chiếu SF 7:1'],
            ['hmpe', 'HMPE Dyneema Core · Siêu nhẹ']
        ];
    } else if (curType === 'grommet') {
        gradeOptions = [
            ['iwrc_1960', 'IWRC 1960 N/mm² · Cáp vòng kín'],
            ['iwrc_2160', 'IWRC 2160 N/mm² · Siêu cường']
        ];
    } else {
        gradeOptions = [
            ['iwrc_1960', 'IWRC 1960 N/mm² · Lõi thép'],
            ['iwrc_2160', 'IWRC 2160 N/mm² · Cường độ cao'],
            ['fc_1770', 'Fiber Core (FC) 1770 N/mm² · Lõi đay']
        ];
    }
    gradeOptions.forEach(([val, label]) => {
        const opt = document.createElement('option');
        opt.value = val;
        opt.textContent = label;
        const matches = (curGrade === val)
            || (val.startsWith('iwrc') && String(curGrade).startsWith('iwrc'))
            || (val.startsWith('fc') && String(curGrade).startsWith('fc'));
        if (matches) opt.selected = true;
        gradeSelect.appendChild(opt);
    });
    gradeSelect.addEventListener('change', () => {
        sel.forEach(s => {
            const r = gearRecord(s, deps);
            if (r) {
                r.grade = gradeSelect.value;
                r.swlT = null;
                r.massKg = null;
            }
        });
        if (typeof computeRiggingMassBreakdown === 'function') computeRiggingMassBreakdown();
        if (typeof scheduleRebuildSpreaderVisuals === 'function') scheduleRebuildSpreaderVisuals();
        if (typeof renderGearFields === 'function') renderGearFields();
    });
    gradeCol.appendChild(gradeSelect);
    grid1.appendChild(gradeCol);

    // 1.3 Số sợi ghép / chập (Parts)
    const partsCol = document.createElement('div');
    partsCol.className = 'flex flex-col gap-0.5';
    partsCol.innerHTML = '<span class="text-slate-300 font-medium">Số sợi chập (Parts):</span>';
    const partsSelect = document.createElement('select');
    partsSelect.className = 'w-full bg-slate-900 border border-slate-700 hover:border-sky-500 rounded px-1.5 py-1 text-[11px] text-sky-200 font-mono focus:outline-none focus:border-sky-400';
    [
        [1, '1 sợi (Đơn - Single)'],
        [2, '2 sợi (Chập đôi - 2-Part)'],
        [3, '3 sợi (Chập 3 - 3-Part)'],
        [4, '4 sợi (Chập 4 - 4-Part)']
    ].forEach(([val, label]) => {
        const opt = document.createElement('option');
        opt.value = val;
        opt.textContent = label;
        if (curParts === val) opt.selected = true;
        partsSelect.appendChild(opt);
    });
    partsSelect.addEventListener('change', () => {
        const pVal = parseInt(partsSelect.value, 10) || 1;
        sel.forEach(s => {
            const r = gearRecord(s, deps);
            if (r) {
                r.parts = pVal;
                r.swlT = null;
                r.massKg = null;
            }
        });
        if (typeof computeRiggingMassBreakdown === 'function') computeRiggingMassBreakdown();
        if (typeof scheduleRebuildSpreaderVisuals === 'function') scheduleRebuildSpreaderVisuals();
        if (typeof renderGearFields === 'function') renderGearFields();
    });
    partsCol.appendChild(partsSelect);
    grid1.appendChild(partsCol);

    // 1.4 Đường kính ⌀ / Bản rộng W (mm)
    const diaLabel = curType === 'web' ? 'Bản rộng W' : (curType === 'round_sling' ? 'Đường kính vỏ' : 'Đường kính ⌀');
    const diaStep = (curType === 'web') ? 10 : (curType === 'round_sling' ? 5 : 2);
    const diaMin = (curType === 'web') ? 25 : (curType === 'round_sling' ? 20 : 6);
    const diaMax = (curType === 'web') ? 350 : (curType === 'round_sling' ? 150 : 90);
    const diaRow = createSliderRow({
        label: diaLabel,
        value: curDia,
        min: diaMin,
        max: diaMax,
        step: diaStep,
        decimals: 0,
        unit: ' mm',
        accent: 'sky',
        onInput: (newDia) => {
            sel.forEach(s => {
                const r = gearRecord(s, deps);
                if (r) { r.diaMm = newDia; r.swlT = null; r.massKg = null; }
            });
            if (typeof computeRiggingMassBreakdown === 'function') computeRiggingMassBreakdown();
            if (typeof scheduleRebuildSpreaderVisuals === 'function') scheduleRebuildSpreaderVisuals();
        },
        onChange: (newDia) => {
            sel.forEach(s => {
                const r = gearRecord(s, deps);
                if (r) { r.diaMm = newDia; r.swlT = null; r.massKg = null; }
            });
            if (typeof computeRiggingMassBreakdown === 'function') computeRiggingMassBreakdown();
            if (typeof scheduleRebuildSpreaderVisuals === 'function') scheduleRebuildSpreaderVisuals();
            if (typeof renderGearFields === 'function') renderGearFields();
        }
    });
    grid1.appendChild(diaRow.wrap);

    sec1.appendChild(grid1);
    box.appendChild(sec1);
}
