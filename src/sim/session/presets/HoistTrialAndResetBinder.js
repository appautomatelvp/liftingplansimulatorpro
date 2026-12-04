// @purpose: Gắn sự kiện nút Nhớm cáp, Nhấc thử, Đong đưa, Cân bằng, Hạ đất, Reset, Replay Ghi/Xem/Dừng và Bối cảnh/Góc sự cố
export function bindHoistTrialAndReset(deps) {
    const {
        THREE, RIG, state, phy, L, replay, getActiveCargoVisual, sling3DPool,
        pretensionRig, cargoAabbClearance, seatStsSpreaderToCargo, syncPoseLockUI,
        relieveCableOverstretch, autoPositionHookForLift, autoLevelTurnbuckles,
        beginSmoothSetDown, resetToUserInitialBaselineState, resetToInitialPreLiftState,
        saveUserInitialBaselineState, buildWorld, applyLockedPose,
        syncOrientationAndPullUI, parkHookSlack
    } = deps;

    // Unified Simulation Controls
    const handlePretension = () => { pretensionRig(); };
    document.querySelectorAll('#btn-pretension, .btn-action-pretension').forEach(btn => btn.addEventListener('click', handlePretension));

    const handleTestLift = () => {
        const curClearance = Math.max(
            phy.groundClearance || 0,
            (typeof cargoAabbClearance === 'function') ? cargoAabbClearance() : 0
        );
        if (phy._trialLiftActive) {
            const st = document.getElementById('sim-status-text');
            if (st) {
                st.textContent = (typeof L === 'function')
                    ? L('Trial lift in progress — lifting smoothly to 3.0 m above ground...',
                        'Đang tiếp tục nhấc thử — nâng êm đến 3.0 m cách đất...')
                    : 'Đang tiếp tục nhấc thử — nâng êm đến 3.0 m cách đất...';
            }
            return;
        }
        if (curClearance >= 2.95) {
            const st = document.getElementById('sim-status-text');
            if (st) {
                st.textContent = (typeof L === 'function')
                    ? L('Cargo is already at 3.0 m trial height and stably suspended.',
                        'Kiện hàng đã cách đất 3.0 m và đang giữ treo ổn định.')
                    : 'Kiện hàng đã cách đất 3.0 m và đang giữ treo ổn định.';
            }
            return;
        }
        phy._setDownActive = false;
        phy._nhomFreezeSpreader = false;

        if (state.poseLock || curClearance < 0.05) {
            if (state.beamType === 'container_spreader' && typeof seatStsSpreaderToCargo === 'function') {
                seatStsSpreaderToCargo();
            }
            state.poseLock = false;
            syncPoseLockUI();
        }

        if (typeof relieveCableOverstretch === 'function') {
            relieveCableOverstretch({ rising: true, margin: 0.025 });
        }
        state.holdCableLength = false;
        state.heldCableL0 = null;
        // Drop only Nhớm auto-snug locks — preserve manual user-entered cable lengths!
        if (state.gear) {
            const unlock = (rec) => {
                if (!rec || !rec.userSet || rec._manualLengthOverride) return;
                rec.userSet = false;
                rec.lengthM = null;
            };
            (state.gear.uppers || []).forEach(unlock);
            (state.gear.legs || []).forEach(unlock);
            (state.gear.hangers || []).forEach(unlock);
        }
        if (Array.isArray(sling3DPool)) {
            sling3DPool.forEach(s => { if (s) s.ropeSim = null; });
        }
        phy._stsPinsSnug = true;
        phy.hoistSpeed = 0;
        phy._trialLiftActive = true;
        phy._autoTargetClearanceM = 3.0;
        phy.autoHoistActive = true;
        autoPositionHookForLift(3.0);
        if (RIG?.computeCargoTrueBounds && phy.hookTarget && phy.hookPos) {
            const minSpanDrop = (state.L || 6) * 0.42 + (state.H || 2.5) + 3.2;
            if (phy.hookTarget.y < minSpanDrop) phy.hookTarget.y = minSpanDrop;
        }

        const st = document.getElementById('sim-status-text');
        if (st) {
            st.textContent = (typeof L === 'function')
                ? L('Trial lift — raising cargo smoothly to 3.0 m above ground, then hold.',
                    'Nhấc thử — nâng kiện êm ái đến 3.0 m cách đất rồi giữ treo.')
                : 'Nhấc thử — nâng kiện êm ái đến 3.0 m cách đất rồi giữ treo.';
        }
    };
    document.querySelectorAll('#btn-test-lift, .btn-action-test-lift').forEach(btn => btn.addEventListener('click', handleTestLift));

    const handleSwingTest = () => {
        if (phy.groundClearance < 0.15) autoPositionHookForLift(0.85);
        const massScale = THREE.MathUtils.clamp(Math.sqrt(16 / Math.max(4, state.weight)), 0.45, 1.15);
        phy.cargoVel.x += 0.38 * massScale;
        phy.cargoVel.z += 0.24 * massScale;
        phy.cargoOmega.y += 0.08 * massScale;
        document.getElementById('sim-status-text').textContent = '💨 Đang thử đung đưa...';
    };
    document.querySelectorAll('#btn-swing-test, .btn-action-swing-test').forEach(btn => btn.addEventListener('click', handleSwingTest));

    const handleAutoLevel = () => { autoLevelTurnbuckles(); };
    document.querySelectorAll('#btn-auto-level, .btn-action-auto-level').forEach(btn => btn.addEventListener('click', handleAutoLevel));

    const handleResetInitial = () => { beginSmoothSetDown(); };
    document.querySelectorAll('#btn-reset-initial, .btn-action-reset-initial').forEach(btn => btn.addEventListener('click', handleResetInitial));

    const handleResetAll = () => {
        if (state.userBaselineState && state.userBaselineState.cargoType === state.cargoType) {
            resetToUserInitialBaselineState();
        } else {
            resetToInitialPreLiftState();
        }
    };
    document.querySelectorAll('#btn-hard-reset, #btn-reset-all, .btn-action-reset-all').forEach(btn => btn.addEventListener('click', handleResetAll));

    const handleSetBaseline = () => { saveUserInitialBaselineState(); };
    document.querySelectorAll('#btn-set-baseline, #hdr-btn-set-baseline, .btn-action-set-baseline').forEach(btn => btn.addEventListener('click', handleSetBaseline));

    const holdBtn = (id, onDown, onUp) => {
        const el = document.getElementById(id);
        el.addEventListener('pointerdown', e => { e.preventDefault(); onDown(); });
        el.addEventListener('pointerup', onUp);
        el.addEventListener('pointerleave', onUp);
    };
    holdBtn('btn-slew-left', () => { phy.slewRate = -32; }, () => { if (phy.slewRate < 0) phy.slewRate = 0; });
    holdBtn('btn-slew-right', () => { phy.slewRate = 32; }, () => { if (phy.slewRate > 0) phy.slewRate = 0; });

    document.getElementById('btn-rec').addEventListener('click', () => {
        const activeCargoVisual = typeof getActiveCargoVisual === 'function' ? getActiveCargoVisual() : null;
        if (RIG && RIG.startReplayRecording) {
            RIG.startReplayRecording({ replay, state, phy, activeCargoVisual });
        } else {
            replay.recording = true;
            replay.playing = false;
            replay.frames = [];
            replay.t0 = performance.now() / 1000;
        }
        document.getElementById('lbl-replay').textContent = 'REC 0.0s/60s';
        document.getElementById('btn-rec')?.classList.add('ring-2', 'ring-rose-400', 'animate-pulse');
        document.getElementById('btn-replay')?.classList.remove('ring-2', 'ring-sky-400');
        document.getElementById('sim-status-text').textContent = '⏺ Đang ghi toàn bộ trạng thái (tối đa 60 giây)...';
    });
    document.getElementById('btn-replay').addEventListener('click', () => {
        const activeCargoVisual = typeof getActiveCargoVisual === 'function' ? getActiveCargoVisual() : null;
        document.getElementById('btn-rec')?.classList.remove('ring-2', 'ring-rose-400', 'animate-pulse');
        if (!replay.frames.length) {
            document.getElementById('lbl-replay').textContent = 'Chưa có bản ghi';
            return;
        }
        replay.recording = false;
        replay.playing = true;
        replay.cursor = 0;
        phy.slewRate = 0;
        phy.hoistSpeed = 0;
        phy.autoHoistActive = false;
        phy._setDownActive = false;
        phy._trialLiftActive = false;
        phy._autoTargetClearanceM = 0;
        if (RIG && RIG.applyReplayFrame) {
            RIG.applyReplayFrame({ THREE, replay, state, phy, activeCargoVisual, a: replay.frames[0], b: replay.frames[0], u: 0 });
        }
        document.getElementById('btn-replay')?.classList.add('ring-2', 'ring-sky-400');
        document.getElementById('sim-status-text').textContent = '▶ Đang quay lại quá khứ toàn bộ tình huống đã ghi...';
    });
    document.getElementById('btn-replay-stop').addEventListener('click', () => {
        const activeCargoVisual = typeof getActiveCargoVisual === 'function' ? getActiveCargoVisual() : null;
        if (replay.recording && RIG && RIG.captureReplayFrame) {
            RIG.captureReplayFrame({ replay, state, phy, activeCargoVisual, force: true });
        }
        replay.recording = false;
        replay.playing = false;
        if (phy?.hookPos && phy?.hookTarget) phy.hookTarget.copy(phy.hookPos);
        document.getElementById('btn-rec')?.classList.remove('ring-2', 'ring-rose-400', 'animate-pulse');
        document.getElementById('btn-replay')?.classList.remove('ring-2', 'ring-sky-400');
        document.getElementById('lbl-replay').textContent = replay.frames.length ? `Đã dừng (${replay.frames[replay.frames.length - 1].t.toFixed(1)}s)` : 'Đã dừng';
    });

    document.querySelectorAll('#left-tabs button').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('#left-tabs button').forEach(b => b.classList.toggle('active', b === btn));
            document.querySelectorAll('.left-page').forEach(page => page.classList.toggle('active', page.dataset.page === btn.dataset.page));
        });
    });
    document.querySelectorAll('#scene-store .card-btn').forEach(card => {
        card.addEventListener('click', () => {
            document.querySelectorAll('#scene-store .card-btn').forEach(c => c.classList.remove('active'));
            card.classList.add('active');
            state.sceneId = card.dataset.scene;
            const sceneToPreset = { studio: 'industrial_daylight', yard: 'overcast', sheet: 'print_plan' };
            const selGfxPreset = document.getElementById('sel-gfx-preset');
            if (selGfxPreset) selGfxPreset.value = sceneToPreset[state.sceneId] || 'industrial_daylight';
            buildWorld();
            if (state.poseLock) applyLockedPose();
        });
    });
    document.querySelectorAll('#ground-store .card-btn').forEach(card => {
        card.addEventListener('click', () => {
            document.querySelectorAll('#ground-store .card-btn').forEach(c => c.classList.remove('active'));
            card.classList.add('active');
            state.groundId = card.dataset.ground;
            buildWorld();
            if (state.poseLock) applyLockedPose();
        });
    });
    document.querySelectorAll('.pose-preset').forEach(btn => {
        btn.addEventListener('click', () => {
            state.cargoPitchTrimDeg = parseFloat(btn.dataset.pitch);
            state.cargoRollTrimDeg = parseFloat(btn.dataset.roll);
            state.poseLock = true;
            syncOrientationAndPullUI();
            applyLockedPose();
            parkHookSlack();
            syncPoseLockUI();
            document.getElementById('sim-status-text').textContent = 'Đã đặt góc sự cố trên nền. Bắt cáp rồi kéo — khi cáp căng, hàng xoay theo vật lý.';
        });
    });
    document.getElementById('btn-pose-lock').addEventListener('click', () => {
        state.poseLock = true;
        applyLockedPose();
        parkHookSlack();
        syncPoseLockUI();
    });
}
