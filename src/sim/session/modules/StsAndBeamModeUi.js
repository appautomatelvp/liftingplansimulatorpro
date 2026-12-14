// @purpose: Cập nhật giao diện chọn chế độ dầm chữ H và bảng điều khiển Ngáng STS chuẩn ISO (20/30/40/45ft/Twin, Gắp trực tiếp/OHF/Đấu cáp, Flippers & Twistlock)
import { isStsOhfActive, getOhfSpecForFt, computeOogOverHeightAboveIsoRoofM, evaluateOhfClearance } from '../../../core/OhfSpecs.js';
import { STS_ISO_MODES, resolveStsIsoTargets } from '../../../core/StsSpreaderIsoSpecs.js';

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
    const isoTargets = resolveStsIsoTargets({ mode: state.stsIsoMode || (state.stsTwinLift ? '2x20ft_cell' : ft), hasTwinLift: true });
    const spanX = +(isoTargets.xOuter * 2).toFixed(3);
    const spanZ = 2.259;
    const pitchEl = document.getElementById('v-sts-pitch');
    const ftLbl = document.getElementById('v-sts-ft-label');
    const massEl = document.getElementById('v-sts-mass');
    if (pitchEl) pitchEl.textContent = `${spanX.toFixed(3)} × ${spanZ.toFixed(3)} m`;
    const modeSpec = STS_ISO_MODES[isoTargets.effMode];
    if (ftLbl) {
        ftLbl.textContent = modeSpec
            ? `· ${state.lang === 'en' ? modeSpec.labelEn : modeSpec.labelVi}`
            : (state.stsTwinLift ? '· Twin 2×20 ft' : `· ${ft} ft`);
    }
    const ohfOn = isStsOhfActive(state);
    if (massEl) {
        const massT = isoTargets.tareT;
        const swlT = isoTargets.swlT;
        const ohfSpec = ohfOn ? getOhfSpecForFt(isoTargets.sizeFt) : null;
        massEl.textContent = ohfSpec
            ? `Tự trọng: ${massT.toFixed(1)}t + OHF ${ohfSpec.tareT}t = ${(massT + ohfSpec.tareT).toFixed(1)}t · SWL ${swlT}t`
            : `Tự trọng: ${massT.toFixed(1)} t · SWL ${swlT} t`;
    }
    syncStsIsoControlsUi(stsPanel, state, isoTargets, deps);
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

function syncStsIsoControlsUi(stsPanel, state, isoTargets, deps) {
    if (!stsPanel || typeof document === 'undefined') return;
    const isEn = state.lang === 'en';
    let wrap = document.getElementById('sts-fleet-cad-selector-wrap');
    if (!wrap) {
        wrap = document.createElement('div');
        wrap.id = 'sts-fleet-cad-selector-wrap';
        wrap.className = 'flex flex-col gap-1.5 pt-1 border-t border-slate-800/80';
        wrap.innerHTML = `
            <label for="sts-fleet-cad-select" class="text-[10px] font-semibold uppercase tracking-wider text-amber-300/90">${
                isEn ? 'ISO QC/STS Telescopic Mode (6 Modes)' : 'Chế Độ Ngáng QC/STS Chuẩn ISO (6 Cỡ)'
            }</label>
            <select id="sts-fleet-cad-select" class="w-full h-8 px-2 rounded bg-slate-950/90 border border-slate-700 text-[11px] text-slate-100 focus:border-amber-500 outline-none"></select>
            <div class="grid grid-cols-2 gap-1.5">
                <button type="button" id="btn-sts-flippers-toggle" class="h-8 px-2 rounded border border-slate-700 bg-slate-950/90 text-[10px] font-bold text-slate-200 hover:border-amber-500"></button>
                <button type="button" id="btn-sts-locks-toggle" class="h-8 px-2 rounded border border-slate-700 bg-slate-950/90 text-[10px] font-bold text-slate-200 hover:border-amber-500"></button>
            </div>`;
        const sel = wrap.querySelector('#sts-fleet-cad-select');
        Object.values(STS_ISO_MODES).forEach((m) => {
            const opt = document.createElement('option');
            opt.value = m.code;
            opt.textContent = `${isEn ? m.labelEn : m.labelVi} (${m.tareT}t · SWL ${m.swlT}t)`;
            sel.appendChild(opt);
        });
        sel.addEventListener('change', () => {
            const t = resolveStsIsoTargets({ mode: sel.value, hasTwinLift: true });
            state.stsIsoMode = t.effMode;
            state.stsSizeFt = t.sizeFt;
            state.stsTwinLift = t.isTwin;
            state.stsFleetTareT = t.tareT;
            state.stsFleetSwlT = t.swlT;
            if (state.gear?.beam) {
                state.gear.beam.lengthM = +(t.xOuter * 2).toFixed(4);
                state.gear.beam.widthM = 2.259;
                state.gear.beam.weightT = t.tareT;
                state.gear.beam.swlT = t.swlT;
            }
            deps.rebuildSpreaderVisuals?.();
            deps.seatStsSpreaderToCargo?.();
            deps.updateRiggingBOMUI?.();
            updateStsBeamDimUI(deps);
        });
        wrap.querySelector('#btn-sts-flippers-toggle').addEventListener('click', () => {
            state.stsFlippersDown = !(state.stsFlippersDown === true);
            deps.rebuildSpreaderVisuals?.();
            updateStsBeamDimUI(deps);
        });
        wrap.querySelector('#btn-sts-locks-toggle').addEventListener('click', () => {
            state.stsTwistlocksLocked = state.stsTwistlocksLocked === false;
            deps.rebuildSpreaderVisuals?.();
            updateStsBeamDimUI(deps);
        });
        stsPanel.appendChild(wrap);
    }
    const sel = document.getElementById('sts-fleet-cad-select');
    if (sel && isoTargets && sel.value !== isoTargets.effMode) sel.value = isoTargets.effMode;
    const fBtn = document.getElementById('btn-sts-flippers-toggle');
    if (fBtn) {
        const down = state.stsFlippersDown === true;
        fBtn.textContent = down ? (isEn ? '🛡️ Flippers: DOWN 0°' : '🛡️ Flippers: MỞ 0°') : (isEn ? '🛡️ Flippers: UP 180°' : '🛡️ Flippers: GẬP 180°');
        fBtn.classList.toggle('border-amber-500/80', down);
        fBtn.classList.toggle('text-amber-300', down);
    }
    const lBtn = document.getElementById('btn-sts-locks-toggle');
    if (lBtn) {
        const lk = state.stsTwistlocksLocked !== false;
        lBtn.textContent = lk ? (isEn ? '🔒 STS Lock: 90°' : '🔒 Gù STS: KHÓA 90°') : (isEn ? '🔓 STS Lock: 0°' : '🔓 Gù STS: MỞ 0°');
        lBtn.classList.toggle('border-emerald-500/80', lk);
        lBtn.classList.toggle('text-emerald-300', lk);
    }
}
