// @purpose: Cập nhật giao diện chọn chế độ dầm chữ H và bảng điều khiển Ngáng STS 6 dòng chuẩn ISO (đọc trực tiếp từ StsSuiteSpecs.js)
import { isStsOhfActive, computeOogOverHeightAboveIsoRoofM, evaluateOhfClearance } from '../../../core/OhfSpecs.js';
import {
  STS_SUITE_MODES, computeStsTargets, getStsEquipmentMassSummary, normalizeStsFleet
} from '../../../core/sts/StsSuiteSpecs.js';
import { syncStsSuiteControlsUi } from './StsSuiteControlsUi.js';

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
    const { state } = deps;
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
        const en = state.lang === 'en';
        title.textContent = isSts
            ? (en ? '3.2 QC / STS Equipment Suite — ISO 668 / 1161' : '3.2 Hệ Thiết Bị QC / STS — Chuẩn ISO 668 / 1161')
            : (en ? '3.2 Spreader Beam Span' : '3.2 Kích Thước Dầm Ngáng (Spreader Span)');
    }
    if (!isSts) return;

    const fleet = normalizeStsFleet(state.stsFleetFamily || (isStsOhfActive(state) ? 'ohf' : 'twin_sts'));
    const ft = state.stsTwinLift ? 40 : (Number(state.stsSizeFt) || 40);
    const modeRaw = state.stsIsoMode || (state.stsTwinLift ? '2x20ft_cell' : ft);
    const isoTargets = computeStsTargets(fleet, modeRaw, state.stsTwinGapM, state.stsTandemGapM);
    const massInfo = getStsEquipmentMassSummary(fleet, isoTargets.effMode, state.stsIncludeHeadblock !== false);

    const spanX = +(isoTargets.xOuter * 2).toFixed(3);
    const spanZ = 2.259;
    const pitchEl = document.getElementById('v-sts-pitch');
    const ftLbl = document.getElementById('v-sts-ft-label');
    const massEl = document.getElementById('v-sts-mass');
    if (pitchEl) pitchEl.textContent = `${spanX.toFixed(3)} × ${spanZ.toFixed(3)} m`;
    const modeSpec = STS_SUITE_MODES[isoTargets.effMode];
    if (ftLbl) {
        const mLabel = modeSpec ? (state.lang === 'en' ? modeSpec.labelEn : modeSpec.labelVi) : `${ft} ft`;
        ftLbl.textContent = `· ${isoTargets.equipmentSpec.code} · ${mLabel}`;
    }
    const ohfOn = isStsOhfActive(state) || fleet === 'ohf';
    if (massEl) {
        const hbTxt = massInfo.headblockTareT > 0 ? ` + HB ${massInfo.headblockTareT.toFixed(1)}t` : '';
        const tareLbl = state.lang === 'en' ? 'Tare' : 'Tự trọng';
        massEl.textContent = `${tareLbl}: ${massInfo.gearTareT.toFixed(1)}t${hbTxt} = ${massInfo.totalTareT.toFixed(1)}t · SWL ${massInfo.swlT}t`;
    }

    syncStsSuiteControlsUi(stsPanel, state, isoTargets, deps, () => updateStsBeamDimUI(deps));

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
    const attach = state.stsAttachMode === 'cable' ? 'cable' : (ohfOn ? 'ohf' : 'direct');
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
                ft: isoTargets.sizeFt,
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
    const fixedQc = fleet === 'hook_beam' || fleet === 'headblock';
    const dirBtn = document.getElementById('btn-sts-attach-direct');
    if (dirBtn) {
        dirBtn.disabled = fixedQc;
        dirBtn.classList.toggle('opacity-40', fixedQc);
        dirBtn.classList.toggle('pointer-events-none', fixedQc);
    }
    const ohfBtn = document.getElementById('btn-sts-attach-ohf');
    if (ohfBtn) {
        const blockOhf = !!state.stsTwinLift || fixedQc;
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
        const linkLab = (typeof chkLink.closest === 'function') ? chkLink.closest('label') : null;
        if (linkLab && linkLab.classList) linkLab.classList.toggle('opacity-50', cableHang);
    }
    const cableBtn = document.getElementById('btn-sts-attach-cable');
    if (cableBtn) {
        const blockCable = !!state.stsTwinLift;
        cableBtn.disabled = blockCable;
        cableBtn.classList.toggle('opacity-40', blockCable);
        cableBtn.classList.toggle('pointer-events-none', blockCable);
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
