// @purpose: Hiển thị nút chọn nhanh từng sợi cáp theo tầng và đồng bộ thông số lực căng/góc/chiều dài của cáp đang chọn
import { getRiggingTopology } from './RiggingTopologyResolver.js';
import { toDisplayLen } from './UnitConversionUi.js';

export function updateCableQuickSelector(deps) {
    const { state, updateGearSelectionRings, syncCableControlsSelection, renderGearFields } = deps;
    const topo = getRiggingTopology(state);
    const currentSel = state.gear && state.gear.selection ? state.gear.selection.find(s => s.kind === 'sling') : null;

    const renderPills = (containerId, items) => {
        const container = document.getElementById(containerId);
        if (!container) return;
        container.innerHTML = '';

        items.forEach(item => {
            const btn = document.createElement('button');
            btn.type = 'button';
            const isSelected = currentSel && currentSel.role === item.role && currentSel.index === item.index;
            btn.className = `px-2 py-0.5 rounded text-[9.5px] font-mono font-bold border transition ${
                isSelected
                    ? 'bg-sky-500 text-white border-sky-300 shadow-sm ring-1 ring-sky-300'
                    : 'bg-slate-800 text-slate-300 hover:text-white border-slate-700 hover:border-slate-500'
            }`;
            btn.textContent = item.shortLabel;
            btn.title = state.lang === 'en' ? item.titleEn : item.titleVi;
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                if (isSelected) {
                    state.gear.selection = (state.gear.selection || []).filter(s => s.kind !== 'sling');
                } else {
                    state.gear.selection = [{ kind: 'sling', role: item.role, index: item.index }];
                }
                if (typeof updateGearSelectionRings === 'function') updateGearSelectionRings();
                syncCableControlsSelection();
                if (typeof renderGearFields === 'function') renderGearFields();
            });
            container.appendChild(btn);
        });
    };

    renderPills('tier1-quick-selector', topo.tier1);
    renderPills('hanger-quick-selector', topo.hangers);
    renderPills('tier2-quick-selector', topo.tier2);

    const legacyCont = document.getElementById('cable-quick-selector');
    if (legacyCont) legacyCont.innerHTML = '';
}

export function syncCableControlsSelection(deps) {
    const { state, phy, gearRecord, getRigSpec } = deps;
    const box = document.getElementById('box-selected-cable');
    if (!box) return;

    const sel = (state.gear && state.gear.selection) ? state.gear.selection.find(s => s.kind === 'sling') : null;
    if (!sel) {
        box.classList.add('hidden');
        document.querySelectorAll('#tier1-quick-selector button, #tier2-quick-selector button, #hanger-quick-selector button').forEach(p => {
            p.classList.remove('bg-sky-500', 'text-white', 'border-sky-300', 'shadow-sm', 'ring-1', 'ring-sky-300');
            p.classList.add('bg-slate-800', 'text-slate-300', 'border-slate-700');
        });
        return;
    }

    box.classList.remove('hidden');

    const topo = getRiggingTopology(state);
    const allItems = [...topo.tier1, ...topo.hangers, ...topo.tier2];
    const matched = allItems.find(it => it.role === sel.role && it.index === sel.index);

    const lbl = document.getElementById('lbl-selected-cable');
    if (lbl) {
        if (matched) {
            lbl.textContent = `🎯 ${state.lang === 'en' ? 'Selected:' : 'Đang chọn:'} ${state.lang === 'en' ? matched.titleEn : matched.titleVi}`;
        } else {
            lbl.textContent = `🎯 ${state.lang === 'en' ? 'Selected Cable' : 'Đang chọn cáp'}`;
        }
    }

    const spec = (typeof getRigSpec === 'function') ? getRigSpec() : null;
    let tensionT = 0;
    let angleDeg = 60.0;
    if (sel.role === 'leg') {
        tensionT = (phy.legTensions && phy.legTensions[sel.index]) || 0;
        angleDeg = (phy.legAngleDeg && phy.legAngleDeg[sel.index]) || 60.0;
    } else if (sel.role === 'upper') {
        tensionT = (phy.upperTensions && phy.upperTensions[sel.index]) || 0;
        angleDeg = (phy.upperAngleDeg && phy.upperAngleDeg[sel.index] != null) ? phy.upperAngleDeg[sel.index] : (spec ? spec.betaDeg : 60.0);
    } else if (sel.role === 'hanger') {
        tensionT = (phy.hangerTensions && phy.hangerTensions[sel.index]) || 0;
        angleDeg = 90.0;
    }

    const rec = (typeof gearRecord === 'function') ? gearRecord(sel) : null;
    const wllT = (rec && rec.swlT != null) ? rec.swlT : (state.wllPerLeg || 15.0);

    const elTen = document.getElementById('v-sel-tension');
    const elAng = document.getElementById('v-sel-angle');
    const elSwl = document.getElementById('v-sel-swl');
    if (elTen) elTen.textContent = state.lang === 'en'
        ? `Leg tension: ${tensionT.toFixed(2)} t`
        : `Lực căng T: ${tensionT.toFixed(2)} T`;
    if (elAng) elAng.textContent = `Góc α: ${angleDeg.toFixed(1)}°`;
    if (elSwl) elSwl.textContent = `WLL: ${wllT.toFixed(1)} T`;

    let lenM = null;
    if (rec && rec.lengthM != null) {
        lenM = rec.lengthM;
    } else if (sel.role === 'upper') {
        lenM = state.upperSlingLength != null ? state.upperSlingLength : (spec ? spec.topLeg : (state.slingLength || 8.0));
    } else if (sel.role === 'leg') {
        lenM = state.lowerSlingLength != null ? state.lowerSlingLength : (spec ? spec.lower : 2.0);
    } else if (sel.role === 'hanger') {
        lenM = state.hangerSlingLength != null ? state.hangerSlingLength : (spec ? (spec.hanger || 2.0) : 2.0);
    } else {
        lenM = 2.0;
    }

    const dispVal = toDisplayLen(lenM, state);
    const inpSel = document.getElementById('inp-selectedL');
    const numSel = document.getElementById('num-selectedL');
    if (inpSel) inpSel.value = dispVal.toFixed(2);
    if (numSel) numSel.value = dispVal.toFixed(2);

    document.querySelectorAll('#tier1-quick-selector button, #tier2-quick-selector button, #hanger-quick-selector button').forEach(p => {
        const isCurrent = matched && p.textContent.trim() === matched.shortLabel;
        if (isCurrent) {
            p.classList.add('bg-sky-500', 'text-white', 'border-sky-300', 'shadow-sm', 'ring-1', 'ring-sky-300');
            p.classList.remove('bg-slate-800', 'text-slate-300', 'border-slate-700');
        } else {
            p.classList.remove('bg-sky-500', 'text-white', 'border-sky-300', 'shadow-sm', 'ring-1', 'ring-sky-300');
            p.classList.add('bg-slate-800', 'text-slate-300', 'border-slate-700');
        }
    });
}
