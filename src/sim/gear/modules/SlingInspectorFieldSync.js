// @purpose: Điều phối Sling Inspector đầy đủ (Sections 1–3), hiển thị đo đạc thực địa và nút đồng bộ toàn bộ cáp cùng tầng
import { gearRecord } from './GearCoreAndOverrides.js';
import { calculateAutoSlingSWL, calculateAutoSlingMass } from './GearAutoMathAndWidgets.js';
import { appendSlingTypeAndDiaSection } from './SlingInspectorTypeAndDia.js';
import { appendSlingSpecsAndSwlSection } from './SlingInspectorSpecsAndSwl.js';

export function appendSlingTelemetryAndSyncSection(box, ctx, deps) {
    const { primary, cable, activeL0, spanNow, mbl, EA, slingSpec } = ctx;
    const { state, phy, syncCableRest, applyBeamVisuals, computeRiggingMassBreakdown, scheduleRebuildSpreaderVisuals, renderGearFields } = deps;
    const isEn = state.lang === 'en';

    const sec3 = document.createElement('div');
    sec3.className = 'bg-slate-900/60 p-2 rounded-lg border border-slate-800/80 flex flex-col gap-1.5';

    const fitNote = (cable && spanNow > cable.L0 + 0.08)
        ? `<span class="text-rose-400 font-bold"> · Thiếu ${(spanNow - cable.L0).toFixed(2)} m</span>`
        : '';
    const tele = document.createElement('div');
    tele.className = 'text-[10px] font-mono text-slate-300 flex flex-wrap gap-x-2.5 gap-y-1 bg-slate-950/80 p-1.5 rounded border border-slate-800';
    tele.innerHTML = `
        <span>Đang dùng: <b class="text-sky-300">${activeL0.toFixed(2)} m</b></span>
        <span>Khoảng cách 2 đầu: <b class="text-sky-300">${spanNow.toFixed(2)} m</b>${fitNote}</span>
        <span>MBL: <b class="text-amber-300">${mbl.toFixed(1)} t</b></span>
        <span>EA: <b class="text-emerald-300">${(EA / 1e6).toFixed(0)} MN</b></span>
        <span>Quy tắc: <b class="text-sky-200">${slingSpec ? slingSpec.standard : 'Tham chiếu dây cẩu'}</b></span>
    `;
    if (slingSpec && slingSpec.warnings && slingSpec.warnings.length) {
        const warnDiv = document.createElement('div');
        warnDiv.className = 'w-full text-[10px] text-amber-300 bg-amber-950/60 border border-amber-600/40 rounded p-1 mt-0.5';
        warnDiv.textContent = '⚠️ ' + slingSpec.warnings.map(w => w.message).join(' | ');
        tele.appendChild(warnDiv);
    }
    sec3.appendChild(tele);

    const tierName = primary.role === 'upper' ? (isEn ? 'all upper bridle slings' : 'cáp treo dầm') : (primary.role === 'hanger' ? (isEn ? 'all hanger slings' : 'cáp treo tầng dầm') : (isEn ? 'all lower LP slings' : 'cáp nhánh LP'));
    const syncBtn = document.createElement('button');
    syncBtn.type = 'button';
    syncBtn.id = 'btn-sync-sling-tier';
    syncBtn.className = 'w-full text-[10px] font-bold rounded bg-sky-950 hover:bg-sky-900 border border-sky-600/50 text-sky-200 py-1 px-2 flex items-center justify-center gap-1.5 transition-colors shadow';
    syncBtn.innerHTML = isEn ? `<span>⇋</span><span>Apply spec &amp; length to ${tierName}</span>` : `<span>⇋</span><span>Áp dụng quy cách &amp; chiều dài cho toàn bộ ${tierName}</span>`;
    syncBtn.addEventListener('click', () => {
        const src = gearRecord(primary, deps);
        if (!src) return;
        const cableNow = (phy.cables || []).find(c => c.role === primary.role && c.index === primary.index);
        const syncLen = src.lengthM != null ? src.lengthM : (cableNow?.L0 || activeL0);
        const tierList = primary.role === 'upper' ? state.gear.uppers : (primary.role === 'hanger' ? state.gear.hangers : state.gear.legs);
        if (tierList) {
            tierList.forEach(item => {
                if (!item) return;
                item.slingType = src.slingType; item.parts = src.parts; item.grade = src.grade;
                item.diaMm = src.diaMm; item.sf = src.sf; item.swlT = src.swlT; item.mblT = src.mblT;
                item.massKg = src.massKg; item._manualDiaOverride = src._manualDiaOverride;
                item.lengthM = syncLen; item.userSet = true; item._manualLengthOverride = true; item._nhomAutoLen = false;
            });
        }
        if (state.heldCableL0?.[primary.role]) state.heldCableL0[primary.role] = [];
        if (primary.role === 'upper') state.upperSlingLength = syncLen;
        else if (primary.role === 'leg') state.lowerSlingLength = syncLen;
        else if (primary.role === 'hanger') state.hangerSlingLength = syncLen;
        syncCableRest?.(false); applyBeamVisuals?.();
        computeRiggingMassBreakdown?.(); scheduleRebuildSpreaderVisuals?.(); renderGearFields?.();
        const status = document.getElementById('sim-status-text');
        if (status) status.textContent = isEn ? `Synchronized specs & ${syncLen.toFixed(2)}m to ${tierName}.` : `Đã đồng bộ quy cách & dài ${syncLen.toFixed(2)} m cho toàn bộ ${tierName}.`;
    });
    sec3.appendChild(syncBtn);
    box.appendChild(sec3);
}

export function renderSlingInspector(box, sel, deps) {
    const { state, phy, CAE, attachWorld } = deps;
    const isImp = state.unitSystem === 'imperial';
    const primary = sel[0];
    const rec = gearRecord(primary, deps) || {};
    const cable = (phy.cables || []).find(c => c.role === primary.role && c.index === primary.index);
    const activeL0 = cable ? cable.L0 : (rec.lengthM != null ? rec.lengthM : (primary.role === 'upper' ? (state.upperSlingLength || 4.0) : (state.slingLength || 3.0)));
    const spanNow = (cable && typeof attachWorld === 'function') ? attachWorld(cable.a).distanceTo(attachWorld(cable.b)) : activeL0;

    const resolver = (CAE && CAE.resolveSling)
        || (typeof window !== 'undefined' && window.CAE && window.CAE.resolveSling);
    const slingSpec = resolver ? resolver(rec, { globalType: state.slingType, lengthMFallback: activeL0 }) : null;

    const curType = slingSpec ? slingSpec.slingType : (rec.slingType || state.slingType || 'wire');
    const curGrade = slingSpec ? slingSpec.grade : (rec.grade || (curType === 'chain' ? 'g80' : 'iwrc_1960'));
    const curParts = slingSpec ? slingSpec.parts : Math.max(1, Math.min(4, rec.parts || 1));
    const curDia = slingSpec ? slingSpec.diameterMm : (rec.diaMm || (curType === 'web' ? 60 : (curType === 'round_sling' ? 40 : (curType === 'chain' ? 16 : 22))));
    const curSf = slingSpec ? slingSpec.sf : (rec.sf || (curType === 'chain' ? 4 : (curType === 'web' || curType === 'round_sling' ? 7 : 5)));
    const minStdSf = slingSpec ? slingSpec.minStdSf : (curType === 'chain' ? 4 : (curType === 'web' || curType === 'round_sling' ? 7 : 5));

    const isAutoSwl = rec.swlT == null;
    const autoSwlVal = slingSpec ? slingSpec.autoSwlT : calculateAutoSlingSWL(rec, deps);
    const displaySwl = isAutoSwl ? autoSwlVal : rec.swlT;

    const isAutoMass = rec.massKg == null;
    const autoMassVal = slingSpec ? slingSpec.autoMassKg : calculateAutoSlingMass(rec, activeL0, deps);

    const mbl = (slingSpec && isAutoSwl) ? slingSpec.mblT : (displaySwl * curSf);
    const EA = slingSpec ? (slingSpec.EA_MN * 1e6) : (100e9 * Math.PI * (curDia / 1000) * (curDia / 1000) * 0.25 * 0.52 * curParts);

    const ctx = {
        isImp, primary, rec, cable, activeL0, spanNow, slingSpec,
        curType, curGrade, curParts, curDia, curSf, minStdSf,
        isAutoSwl, autoSwlVal, isAutoMass, autoMassVal, mbl, EA
    };

    appendSlingTypeAndDiaSection(box, sel, ctx, deps);
    appendSlingSpecsAndSwlSection(box, sel, ctx, deps);
    appendSlingTelemetryAndSyncSection(box, ctx, deps);
}
