// @purpose: Gắn sự kiện điều khiển chiều dài dầm ngáng, nút cỡ/gắp STS, nút chế độ dầm chữ H và Auto-fit dầm
export function bindSlingBeamAndStsControls(deps) {
    const {
        state, rebuildCargoAndRig, syncHookToRigTaut, seedBeamsFromKinematic,
        syncSlingSlidersFromState, updateRiggingBOMUI,
        applyStsSpreaderSize, applyStsAttachMode, applyLiftingBeamModes, updateStsBeamDimUI
    } = deps;

    const inpBeamL = document.getElementById('inp-beamL');
    const numBeamL = document.getElementById('num-beamL');
    const onBeamLengthChange = (valRaw, source) => {
        if (state.beamType === 'container_spreader') return;
        const val = parseFloat(valRaw);
        if (isNaN(val) || val <= 0) return;
        const clampedVal = Math.min(30.0, Math.max(1.0, val));

        if (source === 'slider' && numBeamL) numBeamL.value = clampedVal.toFixed(2);
        if (source === 'number' && inpBeamL) inpBeamL.value = clampedVal.toFixed(2);
        const vBeamL = document.getElementById('v-beamL');
        if (vBeamL) vBeamL.textContent = clampedVal.toFixed(2);

        const vBeamMass = document.getElementById('v-beam-mass');
        if (vBeamMass) {
            const massKg = Math.round(400 + clampedVal * 55);
            vBeamMass.textContent = `Tự trọng: ~${massKg} kg`;
        }

        if (!state.gear.members) state.gear.members = {};
        if (!state.gear.members.main) state.gear.members.main = { lengthM: null, aM: null, bM: null, swlT: null, massT: null };
        state.gear.members.main.lengthM = clampedVal;
        state.customBeamLengthMode = true;

        rebuildCargoAndRig(false);
        if (typeof syncHookToRigTaut === 'function') syncHookToRigTaut();
        if (state.poseLock && typeof seedBeamsFromKinematic === 'function') seedBeamsFromKinematic();
        syncSlingSlidersFromState();
        updateRiggingBOMUI();
    };

    if (inpBeamL) inpBeamL.addEventListener('input', e => onBeamLengthChange(e.target.value, 'slider'));
    if (numBeamL) numBeamL.addEventListener('input', e => onBeamLengthChange(e.target.value, 'number'));

    document.querySelectorAll('.btn-step-beam').forEach(btn => {
        btn.addEventListener('click', () => {
            if (state.beamType === 'container_spreader') return;
            const delta = parseFloat(btn.dataset.delta || 0);
            const cur = parseFloat(numBeamL ? numBeamL.value : (inpBeamL ? inpBeamL.value : 12.2));
            const next = Math.max(1.0, +(cur + delta).toFixed(2));
            onBeamLengthChange(next, 'number');
        });
    });

    document.querySelectorAll('.btn-preset-beam').forEach(btn => {
        btn.addEventListener('click', () => {
            if (state.beamType === 'container_spreader') return;
            const val = parseFloat(btn.dataset.val);
            if (!isNaN(val)) onBeamLengthChange(val, 'number');
        });
    });

    document.querySelectorAll('.btn-sts-size').forEach(btn => {
        btn.addEventListener('click', () => {
            const ft = parseInt(btn.dataset.stsFt, 10);
            if (!ft) return;
            const skipCargo = state.stsSizeLinked === false || (state.stsAttachMode || 'direct') === 'cable';
            applyStsSpreaderSize(ft, { skipCargo });
        });
    });
    document.querySelectorAll('.btn-sts-attach').forEach(btn => {
        btn.addEventListener('click', () => {
            applyStsAttachMode(btn.dataset.stsAttach || 'direct');
        });
    });
    document.querySelectorAll('.btn-lb-top').forEach(btn => {
        btn.addEventListener('click', () => applyLiftingBeamModes({ topMode: btn.dataset.lbTop }));
    });
    document.querySelectorAll('.btn-lb-bot').forEach(btn => {
        btn.addEventListener('click', () => applyLiftingBeamModes({ bottomMode: btn.dataset.lbBot }));
    });

    const chkTwin = document.getElementById('chk-sts-twin');
    if (chkTwin) {
        chkTwin.addEventListener('change', () => {
            applyStsSpreaderSize(chkTwin.checked ? 'twin' : (state.stsSizeFt || 40));
        });
    }
    const chkLink = document.getElementById('chk-sts-size-linked');
    if (chkLink) {
        chkLink.addEventListener('change', () => {
            state.stsSizeLinked = !!chkLink.checked;
            updateStsBeamDimUI();
            const status = document.getElementById('sim-status-text');
            if (status) {
                status.textContent = state.stsSizeLinked
                    ? 'Đồng bộ: đổi ngáng ↔ container cùng cỡ ISO.'
                    : 'Tách độc lập: chỉnh ngáng hoặc container riêng, cái kia giữ nguyên.';
            }
        });
    }

    const btnBeamAutoFit = document.getElementById('btn-beam-auto-fit');
    if (btnBeamAutoFit) {
        btnBeamAutoFit.addEventListener('click', () => {
            if (state.beamType === 'container_spreader') return;
            if (state.gear && state.gear.members && state.gear.members.main) {
                state.gear.members.main.lengthM = null;
            }
            state.customBeamLengthMode = false;
            if (typeof syncHookToRigTaut === 'function') syncHookToRigTaut();
            rebuildCargoAndRig(false);
            syncSlingSlidersFromState();
            updateRiggingBOMUI();
        });
    }
}
