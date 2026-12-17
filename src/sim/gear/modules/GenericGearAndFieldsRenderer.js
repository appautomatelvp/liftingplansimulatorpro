// @purpose: Dựng form chỉnh thông số thiết bị chung (Hook/Shackle/Beam/Member) và bộ điều phối renderGearFields (hỗ trợ multi-select đồng bộ)
import { gearRecord, gearItemLabel, gearItemKey } from './GearCoreAndOverrides.js';
import { appendSpreaderInspector } from './SpreaderInspectorAndRigLib.js';
import { syncGearEditorActionLabels } from './CutToolActionsAndRepair.js';
import { createSliderRow } from './GearAutoMathAndWidgets.js';
import { renderCargoInspector } from './CargoInspectorIsoAndCog.js';
import { renderSlingInspector as _renderSlingInspector } from './SlingInspectorFieldSync.js';

export function renderGenericGearFields(box, sel, deps) {
    const {
        state, phy, bi, GEAR_FORMS, G_EARTH,
        computeRiggingMassBreakdown, renderGearFields, commitGearField
    } = deps;
    if (sel[0] && sel[0].kind === 'cargo') {
        renderCargoInspector(box, deps);
        return;
    }

    const isImp = state.unitSystem === 'imperial';
    const form = (GEAR_FORMS && GEAR_FORMS[sel[0].kind]) || [];

    const grid = document.createElement('div');
    grid.className = 'space-y-1.5 text-[10px] bg-slate-900/60 p-2 rounded-lg border border-slate-800/80';

    form.forEach(field => {
        const values = sel.map(s => {
            const r = gearRecord(s, deps);
            return r ? r[field.key] : null;
        });
        const same = values.every(v => v === values[0]);
        const isLenField = field.unit === 'm' || field.key === 'lengthM' || field.key === 'widthM' || field.key === 'depthM' || field.key === 'aM' || field.key === 'bM';
        const unitStr = isLenField ? (isImp ? 'ft' : 'm') : field.unit;
        const labelText = (field.labelKey ? bi(field.labelKey) : field.label);

        if (sel[0].kind === 'shackle' && field.key === 'massKg') {
            const r = gearRecord(sel[0], deps);
            const isAuto = r && r.massKg == null;
            const swl = (r && r.swlT) || 12;
            const autoMass = Number((0.45 + 0.24 * Math.pow(swl, 1.18)).toFixed(1));
            const row = createSliderRow({
                label: 'Khối lượng ma ní',
                value: isAuto ? autoMass : (r.massKg != null ? r.massKg : autoMass),
                min: field.min, max: field.max, step: field.step, decimals: 1,
                unit: ' kg', accent: isAuto ? 'emerald' : 'amber',
                placeholder: 'Auto',
                onInput: (val) => {
                    sel.forEach(s => { const rec = gearRecord(s, deps); if (rec) rec.massKg = val; });
                    if (typeof computeRiggingMassBreakdown === 'function') computeRiggingMassBreakdown();
                },
                onChange: (val) => {
                    sel.forEach(s => { const rec = gearRecord(s, deps); if (rec) rec.massKg = val; });
                    if (typeof computeRiggingMassBreakdown === 'function') computeRiggingMassBreakdown();
                    if (typeof renderGearFields === 'function') renderGearFields();
                }
            });
            grid.appendChild(row.wrap);
            return;
        }

        let dispMin = field.min;
        let dispMax = field.max;
        let dispStep = field.step;
        const rawVal = same && values[0] != null ? values[0] : null;
        let dispVal = rawVal;
        if (isImp && isLenField) {
            dispMin = field.min * 3.28084;
            dispMax = field.max * 3.28084;
            dispStep = Math.max(0.05, field.step * 3.28084);
            if (dispVal != null) dispVal = dispVal * 3.2808399;
        }
        const decimals = (field.step < 0.1 || isLenField) ? 2 : (field.step < 1 ? 1 : 0);
        const accent = field.key === 'swlT' || field.key === 'massT' || field.key === 'massKg' ? 'amber' : 'sky';

        const commitDisp = (disp, refresh) => {
            const input = document.createElement('input');
            input.dataset.key = field.key;
            input.dataset.nullable = field.nullable ? '1' : '0';
            if (sel.length === 1) {
                input.dataset.scope = '1';
                input.dataset.kind = sel[0].kind;
                input.dataset.role = sel[0].role || '';
                input.dataset.index = String(sel[0].index || 0);
                input.dataset.memberId = sel[0].memberId || '';
            }
            if (disp == null && field.nullable) {
                input.value = '';
            } else {
                input.value = String(disp);
            }
            if (typeof commitGearField === 'function') commitGearField(input, refresh !== false);
        };

        const row = createSliderRow({
            label: labelText,
            value: dispVal,
            min: dispMin,
            max: dispMax,
            step: dispStep,
            decimals,
            unit: unitStr ? ` ${unitStr}` : '',
            accent,
            nullable: !!field.nullable,
            placeholder: same ? bi('autoVal') : bi('mixedVal'),
            onInput: (v) => commitDisp(v, false),
            onChange: (v) => commitDisp(v, true)
        });
        grid.appendChild(row.wrap);
    });

    box.appendChild(grid);

    if (sel.length === 1 && (sel[0].kind === 'member' || sel[0].kind === 'beam')) appendSpreaderInspector(box, deps);
    if (sel.length === 1 && (sel[0].kind === 'hook' || sel[0].kind === 'beam' || sel[0].kind === 'shackle' || sel[0].kind === 'member')) {
        const rec = gearRecord(sel[0], deps);
        const isEn = state.lang === 'en';
        const note = document.createElement('div');
        note.className = 'text-[10px] font-mono text-slate-400 leading-snug bg-slate-900/60 p-2 rounded border border-slate-800';
        if (sel[0].kind === 'shackle' && rec) {
            const mKg = rec.massKg != null ? rec.massKg : (0.45 + 0.24 * Math.pow(rec.swlT, 1.18)).toFixed(1);
            note.textContent = `Forged Shackle WLL ${rec.swlT.toFixed(1)} t · chốt ${rec.pinMm} mm · má ${rec.jawMm} mm · tự trọng ${mKg} kg · MBL ${(rec.swlT * (rec.sf || 6)).toFixed(1)} t`;
            box.appendChild(note);
            const syncShBtn = document.createElement('button');
            syncShBtn.type = 'button';
            syncShBtn.id = 'btn-sync-all-shackles';
            syncShBtn.className = 'w-full text-[10px] font-bold rounded bg-sky-950 hover:bg-sky-900 border border-sky-600/50 text-sky-200 py-1 px-2 flex items-center justify-center gap-1.5 transition-colors shadow';
            syncShBtn.innerHTML = isEn ? '<span>⇋</span><span>Apply spec to all shackles</span>' : '<span>⇋</span><span>Áp dụng quy cách này cho toàn bộ ma ní</span>';
            syncShBtn.addEventListener('click', () => {
                (state.gear.shackles || []).forEach((s, idx) => {
                    if (!s) return;
                    s.swlT = rec.swlT; s.pinMm = rec.pinMm; s.jawMm = rec.jawMm; s.massKg = rec.massKg; s.sf = rec.sf || 6; s.mblT = rec.mblT;
                    const hm = deps.hwMeshes?.[idx];
                    if (hm && deps.THREE) {
                        const jawS = (s.jawMm || 44) / 44, rateS = Math.pow(Math.max(0.4, (s.swlT || 12) / 12), 0.33);
                        hm.scale.setScalar(deps.THREE.MathUtils.clamp(jawS * rateS, 0.45, 2.6));
                    }
                });
                computeRiggingMassBreakdown?.(); renderGearFields?.();
                const st = document.getElementById('sim-status-text');
                if (st) st.textContent = isEn ? 'Applied spec to all shackles.' : 'Đã đồng bộ quy cách cho toàn bộ ma ní.';
            });
            box.appendChild(syncShBtn);
        } else if (sel[0].kind === 'hook' && rec) {
            note.textContent = `SWL móc ${rec.swlT.toFixed(1)} t · tự trọng ${rec.massKg} kg · MBL ${(rec.swlT * (rec.sf || 4)).toFixed(1)} t`;
            box.appendChild(note);
        } else if ((sel[0].kind === 'beam' || sel[0].kind === 'member') && rec) {
            const D = state.gear.beam.depthM || 0.28;
            const wall = 0.012;
            const inner = Math.max(0.02, D - 2 * wall);
            const I = Math.PI / 64 * (Math.pow(D, 4) - Math.pow(inner, 4));
            const span = Math.max(0.8, (rec.lengthM || state.L || 4));
            const gEarth = G_EARTH || 9.81;
            const pcr = (Math.PI * Math.PI * 210e9 * I) / (span * span) / (1000 * gEarth);
            note.textContent = `OD×thành ${(D * 1000).toFixed(0)}×${(wall * 1000).toFixed(0)} mm · Pcr Euler ${(Math.min(400, pcr)).toFixed(1)} t · nén hiện tại ${phy.beamCompression.toFixed(1)} t`;
            box.appendChild(note);
        }
    }
}

export function renderGearFields(deps) {
    const { state, L, closeGearEditor, openGearEditor, updateGearSelectionRings } = deps;
    const renderSlingInspector = (b, it) => _renderSlingInspector(b, it, deps);
    const box = document.getElementById('gear-editor-fields');
    const sel = state.gear.selection;
    if (!box) return;
    syncGearEditorActionLabels(deps);
    box.innerHTML = '';
    if (!sel || !sel.length) return;

    // Multi-select: group similar kinds together so editing any spec updates all selected peers at once
    if (sel.length > 1) {
        const groups = [];
        const groupMap = new Map();
        sel.forEach(item => {
            const gk = item.kind || 'other';
            if (!groupMap.has(gk)) {
                const bucket = [];
                groupMap.set(gk, bucket);
                groups.push({ kind: gk, items: bucket });
            }
            groupMap.get(gk).push(item);
        });

        const hint = document.createElement('div');
        hint.className = 'text-[10px] text-emerald-300/90 mb-1.5 px-1 py-1 rounded bg-emerald-950/40 border border-emerald-500/30';
        hint.textContent = L(
            `Selected ${sel.length} items — changing a setting updates all matching items simultaneously.`,
            `Đang chọn ${sel.length} thiết bị — chỉnh thông số sẽ tự động áp dụng đồng thời cho các thiết bị cùng loại.`
        );
        box.appendChild(hint);

        groups.forEach(({ kind, items }) => {
            const card = document.createElement('section');
            card.className = 'gear-item-card mb-2.5';
            const head = document.createElement('div');
            head.className = 'gear-item-card-head';
            const title = document.createElement('div');
            title.className = 'text-[11px] font-bold text-sky-300 uppercase tracking-wide';
            title.textContent = items.length > 1
                ? `${gearItemLabel(items[0], deps).replace(/\s*#?\d+$/, '')} (×${items.length} đồng bộ)`
                : gearItemLabel(items[0], deps);
            const rm = document.createElement('button');
            rm.type = 'button';
            rm.className = 'text-slate-400 hover:text-rose-300 text-[11px] px-1';
            rm.title = L('Remove group from selection', 'Bỏ nhóm khỏi lựa chọn');
            rm.textContent = '✕';
            rm.addEventListener('click', () => {
                const rmKeys = new Set(items.map(gearItemKey));
                state.gear.selection = state.gear.selection.filter(s => !rmKeys.has(gearItemKey(s)));
                if (!state.gear.selection.length) {
                    if (typeof closeGearEditor === 'function') closeGearEditor();
                } else {
                    if (typeof openGearEditor === 'function') openGearEditor();
                    if (typeof updateGearSelectionRings === 'function') updateGearSelectionRings();
                }
            });
            head.appendChild(title);
            head.appendChild(rm);
            card.appendChild(head);
            const body = document.createElement('div');
            body.className = 'gear-item-card-body';
            if (kind === 'sling') renderSlingInspector(body, items);
            else renderGenericGearFields(body, items, deps);
            card.appendChild(body);
            box.appendChild(card);
        });
        return;
    }

    if (sel[0].kind === 'sling') {
        renderSlingInspector(box, sel);
        return;
    }
    if (sel[0].kind === 'cargo') {
        renderCargoInspector(box, deps);
        return;
    }
    renderGenericGearFields(box, sel, deps);
}
