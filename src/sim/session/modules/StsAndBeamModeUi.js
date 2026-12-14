// @purpose: Cập nhật giao diện chọn chế độ dầm chữ H (Lifting Beam) và bảng kích thước/chế độ gắp ngáng STS ISO (Trực tiếp / OHF +2.0m / Cáp)
import { isStsOhfActive, getOhfSpecForFt, computeOogOverHeightAboveIsoRoofM, evaluateOhfClearance } from '../../../core/OhfSpecs.js';
import { listSelectableStsFleetModels, resolveStsFleetModelForState, getStsFleetModelById } from '../../../core/StsFleetCatalog.js';

export function updateLiftingBeamModeUI(state) {
    const isLb = state.beamType === 'lifting_beam';
    const lbPanel = document.getElementById('lifting-beam-mode-panel');
    if (lbPanel) {
        lbPanel.classList.toggle('hidden', !isLb);
        lbPanel.classList.toggle('flex', isLb);
    }
    if (!isLb) return;
    const topM = state.liftingBeamTopMode || 'bridle2';
    const botM = state.liftingBeamBottomMode || 'cable';
    const paintGroup = (sel, attr, activeVal) => {
        document.querySelectorAll(sel).forEach(btn => {
            const on = btn.getAttribute(attr) === activeVal;
            btn.classList.toggle('border-amber-500/80', on);
            btn.classList.toggle('bg-amber-950/50', on);
            btn.classList.toggle('border-slate-700', !on);
            btn.classList.toggle('bg-slate-950/90', !on);
        });
    };
    paintGroup('.btn-lb-top', 'data-lb-top', topM);
    paintGroup('.btn-lb-bot', 'data-lb-bot', botM);
}

export function updateStsBeamDimUI(deps) {
    const { state, isoTwistlockSpan } = deps;
    updateLiftingBeamModeUI(state);
    const isSts = state.beamType === 'container_spreader';
    const stsPanel = document.getElementById('sts-size-panel');
    const genPanel = document.getElementById('generic-beam-dim-panel');
    const autoFit = document.getElementById('btn-beam-auto-fit');
    const title = document.getElementById('lbl-beam-dim-title');
    if (stsPanel) {
        stsPanel.classList.toggle('hidden', !isSts);
        stsPanel.classList.toggle('flex', isSts);
    }
    if (genPanel) genPanel.classList.toggle('hidden', isSts);
    if (autoFit) autoFit.classList.toggle('hidden', isSts);
    if (title) {
        title.textContent = isSts
            ? '3.2 Cỡ Ngáng STS — Pitch Twistlock ISO'
            : '3.2 Kích Thước Dầm Ngáng (Spreader Span)';
    }
    if (!isSts) return;

    const ft = state.stsTwinLift ? 40 : (Number(state.stsSizeFt) || 40);
    const fleetEntry = resolveStsFleetModelForState(state, { ft });
    const iso = (typeof isoTwistlockSpan === 'function')
        ? isoTwistlockSpan(ft)
        : { spanX: 11.985, spanZ: 2.259 };
    const spanX = fleetEntry && state.stsFleetModelId ? fleetEntry.spanX : iso.spanX;
    const spanZ = fleetEntry && state.stsFleetModelId ? fleetEntry.spanZ : iso.spanZ;
    const pitchEl = document.getElementById('v-sts-pitch');
    const ftLbl = document.getElementById('v-sts-ft-label');
    const massEl = document.getElementById('v-sts-mass');
    if (pitchEl) pitchEl.textContent = `${spanX.toFixed(3)} × ${spanZ.toFixed(3)} m`;
    if (ftLbl) {
        ftLbl.textContent = fleetEntry
            ? `· ${state.lang === 'en' ? fleetEntry.labelEn : fleetEntry.labelVi}`
            : (state.stsTwinLift ? '· Twin 2×20 ft' : `· ${ft} ft`);
    }
    const ohfOn = isStsOhfActive(state);
    if (massEl) {
        const massT = fleetEntry ? fleetEntry.tareT : (ft <= 20 ? 8.5 : (ft >= 45 ? 11.2 : 9.5));
        const swlT = fleetEntry ? fleetEntry.swlT : 65;
        const ohfSpec = ohfOn ? getOhfSpecForFt(ft) : null;
        massEl.textContent = ohfSpec
            ? `Tự trọng: ${massT.toFixed(1)}t + OHF ${ohfSpec.tareT}t = ${(massT + ohfSpec.tareT).toFixed(1)}t · SWL ${swlT}t`
            : `Tự trọng: ${massT.toFixed(1)} t · SWL ${swlT} t`;
    }
    syncStsFleetCadSelectorUi(stsPanel, state, fleetEntry, deps);
    document.querySelectorAll('.btn-sts-size').forEach(btn => {
        const btnFt = parseInt(btn.dataset.stsFt, 10);
        const on = !state.stsTwinLift && btnFt === ft;
        btn.classList.toggle('border-amber-500/80', on);
        btn.classList.toggle('bg-amber-950/50', on);
        btn.classList.toggle('shadow-sm', on);
        btn.classList.toggle('border-slate-700', !on);
        btn.classList.toggle('bg-slate-950/90', !on);
        const first = btn.querySelector('div');
        if (first) {
            first.classList.toggle('text-amber-200', on);
            first.classList.toggle('text-white', !on);
        }
    });
    const attach = state.stsAttachMode === 'cable' ? 'cable' : (state.stsAttachMode === 'ohf' ? 'ohf' : 'direct');
    document.querySelectorAll('.btn-sts-attach').forEach(btn => {
        const key = btn.dataset.stsAttach;
        const on = key === attach;
        btn.classList.toggle('border-amber-500/80', on && key === 'direct');
        btn.classList.toggle('bg-amber-950/50', on && key === 'direct');
        btn.classList.toggle('border-yellow-400/80', on && key === 'ohf');
        btn.classList.toggle('bg-yellow-950/50', on && key === 'ohf');
        btn.classList.toggle('border-sky-500/80', on && key === 'cable');
        btn.classList.toggle('bg-sky-950/40', on && key === 'cable');
        btn.classList.toggle('shadow-sm', on);
        btn.classList.toggle('border-slate-700', !on);
        btn.classList.toggle('bg-slate-950/90', !on);
        const first = btn.querySelector('div');
        if (first) {
            first.classList.toggle('text-amber-200', on && key === 'direct');
            first.classList.toggle('text-yellow-300', on && key === 'ohf');
            first.classList.toggle('text-sky-200', on && key === 'cable');
            first.classList.toggle('text-white', !on);
        }
    });
    const ohfBar = document.getElementById('sts-ohf-status-bar');
    if (ohfBar) {
        ohfBar.classList.toggle('hidden', !ohfOn);
        if (ohfOn) {
            const evalRes = evaluateOhfClearance({
                ft,
                cargoWeightT: Number(state.weight) || 24,
                oogTopAboveRoofM: computeOogOverHeightAboveIsoRoofM(state)
            });
            ohfBar.textContent = state.lang === 'en' ? evalRes.messageEn : evalRes.messageVi;
            ohfBar.classList.toggle('border-rose-500/70', evalRes.statusLevel === 'danger');
            ohfBar.classList.toggle('bg-rose-950/60', evalRes.statusLevel === 'danger');
            ohfBar.classList.toggle('text-rose-200', evalRes.statusLevel === 'danger');
            ohfBar.classList.toggle('border-yellow-500/50', evalRes.statusLevel !== 'danger');
            ohfBar.classList.toggle('bg-yellow-950/40', evalRes.statusLevel !== 'danger');
            ohfBar.classList.toggle('text-yellow-200', evalRes.statusLevel !== 'danger');
        }
    }
    const ohfBtn = document.getElementById('btn-sts-attach-ohf');
    if (ohfBtn) {
        const blockOhf = !!state.stsTwinLift;
        ohfBtn.disabled = blockOhf;
        ohfBtn.classList.toggle('opacity-40', blockOhf);
        ohfBtn.classList.toggle('pointer-events-none', blockOhf);
    }
    const chkTwin = document.getElementById('chk-sts-twin');
    if (chkTwin) chkTwin.checked = !!state.stsTwinLift;
    const chkLink = document.getElementById('chk-sts-size-linked');
    if (chkLink) {
        const cableHang = (state.stsAttachMode || 'direct') === 'cable' && !state.stsTwinLift;
        if (cableHang) state.stsSizeLinked = false;
        chkLink.checked = state.stsSizeLinked !== false;
        chkLink.disabled = cableHang;
        chkLink.title = cableHang
            ? 'Chế độ cáp/xích: ngáng theo lựa chọn người dùng — không đồng bộ với container'
            : 'Bật: đổi ngáng ↔ container cùng cỡ ISO. Tắt: chỉnh riêng.';
        const linkLab = (typeof chkLink.closest === 'function') ? chkLink.closest('label') : null;
        if (linkLab && linkLab.classList) linkLab.classList.toggle('opacity-50', cableHang);
    }
    const cableBtn = document.getElementById('btn-sts-attach-cable');
    if (cableBtn) {
        const blockCable = !!state.stsTwinLift;
        cableBtn.disabled = blockCable;
        cableBtn.classList.toggle('opacity-40', blockCable);
        cableBtn.classList.toggle('pointer-events-none', blockCable);
        cableBtn.title = blockCable
            ? 'Twin-lift chỉ gắp twistlock (8 chốt) — không treo cáp 4 góc ngoài'
            : 'Ma ní + cáp/xích từ ngáng xuống tai kiện';
    }
}

export function applyLiftingBeamModes({ topMode, bottomMode } = {}, deps) {
    const {
        state, rebuildCargoAndRig, resetToInitialPreLiftState, syncHookToRigTaut,
        syncSlingSlidersFromState, updateRiggingBOMUI
    } = deps;
    if (topMode) state.liftingBeamTopMode = topMode === 'direct_hook' ? 'direct_hook' : 'bridle2';
    if (bottomMode) state.liftingBeamBottomMode = bottomMode === 'direct' ? 'direct' : 'cable';
    state.beamType = 'lifting_beam';
    if (state.liftingBeamTopMode === 'direct_hook') state.upperSlingLength = 0.14;
    else if (!state.upperSlingLength || state.upperSlingLength < 1.0) state.upperSlingLength = 4.0;
    if (state.liftingBeamBottomMode === 'direct') state.lowerSlingLength = 0.06;
    else if (!state.lowerSlingLength || state.lowerSlingLength < 0.5) state.lowerSlingLength = 2.0;
    if (typeof rebuildCargoAndRig === 'function') rebuildCargoAndRig(true);
    if (typeof resetToInitialPreLiftState === 'function') resetToInitialPreLiftState();
    else if (typeof syncHookToRigTaut === 'function') syncHookToRigTaut();
    syncSlingSlidersFromState();
    updateStsBeamDimUI(deps);
    updateRiggingBOMUI();
}

function syncStsFleetCadSelectorUi(stsPanel, state, activeEntry, deps) {
    if (!stsPanel || typeof document === 'undefined') return;
    let wrap = document.getElementById('sts-fleet-cad-selector-wrap');
    if (!wrap) {
        wrap = document.createElement('div');
        wrap.id = 'sts-fleet-cad-selector-wrap';
        wrap.className = 'flex flex-col gap-1 pt-1 border-t border-slate-800/80';
        const lbl = document.createElement('label');
        lbl.htmlFor = 'sts-fleet-cad-select';
        lbl.className = 'text-[10px] font-semibold uppercase tracking-wider text-amber-300/90';
        lbl.textContent = state.lang === 'en' ? '3D STS Fleet CAD Model (12 Variants)' : 'Mẫu Ngáng STS 3D CAD (12 Cấu Hình)';
        const sel = document.createElement('select');
        sel.id = 'sts-fleet-cad-select';
        sel.className = 'w-full h-8 px-2 rounded bg-slate-950/90 border border-slate-700 text-[11px] text-slate-100 focus:border-amber-500 outline-none';
        listSelectableStsFleetModels().forEach((m) => {
            const opt = document.createElement('option');
            opt.value = m.id;
            opt.textContent = `${state.lang === 'en' ? m.labelEn : m.labelVi} (${m.tareT}t · SWL ${m.swlT}t)`;
            sel.appendChild(opt);
        });
        sel.addEventListener('change', () => {
            const picked = getStsFleetModelById(sel.value);
            if (!picked) return;
            state.stsFleetModelId = picked.id;
            state.stsSizeFt = picked.ft;
            state.stsTwinLift = picked.mode.startsWith('twin_2x20');
            state.stsSingleLift = picked.mode === 'single';
            if (picked.mode === 'ohf') state.stsAttachMode = 'ohf';
            if (state.gear?.beam) {
                state.gear.beam.lengthM = picked.spanX;
                state.gear.beam.widthM = picked.spanZ;
                state.gear.beam.weightT = picked.tareT;
                state.gear.beam.swlT = picked.swlT;
            }
            state.stsFleetTareT = picked.tareT;
            state.stsFleetSwlT = picked.swlT;
            deps.rebuildSpreaderVisuals?.();
            deps.seatStsSpreaderToCargo?.();
            deps.updateRiggingBOMUI?.();
            updateStsBeamDimUI(deps);
        });
        wrap.append(lbl, sel);
        stsPanel.appendChild(wrap);
    }
    const sel = document.getElementById('sts-fleet-cad-select');
    if (sel && activeEntry && sel.value !== activeEntry.id) sel.value = activeEntry.id;
}
