// @purpose: Gắn sự kiện chế độ bám Camera (Follow / Giữ / Góc / Flycam) và chọn điểm focus Camera
export function bindCameraModesControls(deps) {
    const { THREE, state, setCameraBehavior } = deps;

    const btnCamCinema = document.getElementById('btn-cam-cinema');
    const btnCamLock = document.getElementById('btn-cam-lock');
    const btnCamHoldAngle = document.getElementById('btn-cam-hold-angle');
    const btnCamFlycam = document.getElementById('btn-cam-flycam');
    const btnCamFollow = document.getElementById('btn-cam-follow');
    const lblCamFollow = document.getElementById('cam-follow-label');
    const selCamFollowMode = document.getElementById('sel-cam-follow-mode');

    const styleCamBehaviorBtn = (btn, on) => {
        if (!btn) return;
        btn.classList.toggle('!bg-sky-700', on);
        btn.classList.toggle('!border-sky-400', on);
        btn.classList.toggle('!text-white', on);
        btn.classList.toggle('active', on);
        if (!on) btn.classList.add('text-slate-300');
        else btn.classList.remove('text-slate-300');
    };

    const syncCameraFollowUI = () => {
        if (!state.cameraFollow) {
            state.cameraFollow = {
                enabled: true, behavior: 'cinema', mode: 'auto', smart: true,
                customOffset: new THREE.Vector3(), lockedOffset: null, angleIndex: 0,
                flycamPhase: 0, flycamPitch: 0.34, flycamDist: 22, flycamSeeded: false,
                flycamYawRate: 0.12,
                orbiting: false, paused: false, userManual: false,
                suppressUiReframe: true, stableView: true, focusOverride: null
            };
        }
        if (state.cameraFollow.behavior === 'holdAngle') state.cameraFollow.behavior = 'angleCycle';
        if (!state.cameraFollow.behavior) {
            state.cameraFollow.behavior = state.cameraFollow.enabled ? 'cinema' : 'lock';
        }
        if (state.cameraFollow.userManual == null) state.cameraFollow.userManual = false;
        if (state.cameraFollow.angleIndex == null) state.cameraFollow.angleIndex = 0;
        const behavior = state.cameraFollow.behavior;
        const mode = state.cameraFollow.mode || 'auto';
        const userManual = !!state.cameraFollow.userManual;
        const angleN = ((state.cameraFollow.angleIndex % 12) + 12) % 12 + 1;

        styleCamBehaviorBtn(btnCamCinema, !userManual && behavior === 'cinema');
        styleCamBehaviorBtn(btnCamLock, userManual || behavior === 'lock');
        styleCamBehaviorBtn(btnCamHoldAngle, !userManual && behavior === 'angleCycle');
        styleCamBehaviorBtn(btnCamFlycam, !userManual && behavior === 'flycam');

        if (lblCamFollow) {
            if (userManual) {
                lblCamFollow.textContent = state.lang === 'en' ? 'Mode: Manual' : 'Chế độ: Thủ công';
            } else if (behavior === 'cinema') {
                lblCamFollow.textContent = state.lang === 'en' ? 'Mode: Follow' : 'Chế độ: Follow';
            } else if (behavior === 'angleCycle') {
                lblCamFollow.textContent = state.lang === 'en'
                    ? `Mode: Angle ${angleN}/12`
                    : `Chế độ: Góc ${angleN}/12`;
            } else if (behavior === 'flycam') {
                lblCamFollow.textContent = state.lang === 'en' ? 'Mode: Flycam' : 'Chế độ: Flycam';
            } else {
                lblCamFollow.textContent = state.lang === 'en' ? 'Mode: Hold' : 'Chế độ: Giữ';
            }
        }
        if (selCamFollowMode) {
            const locked = userManual || behavior === 'lock';
            selCamFollowMode.classList.toggle('opacity-40', locked);
            selCamFollowMode.disabled = locked;
            selCamFollowMode.value = mode;
        }
    };

    if (typeof window !== 'undefined') window.syncCameraFollowUI = syncCameraFollowUI;

    const applyCamBehavior = (behavior) => {
        if (typeof window.setCameraBehavior === 'function') {
            window.setCameraBehavior(behavior);
        } else if (typeof setCameraBehavior === 'function') {
            setCameraBehavior(behavior);
        } else {
            state.cameraFollow = state.cameraFollow || {};
            state.cameraFollow.behavior = behavior;
            state.cameraFollow.enabled = behavior !== 'lock';
            syncCameraFollowUI();
        }
    };

    if (btnCamCinema) btnCamCinema.addEventListener('click', () => applyCamBehavior('cinema'));
    if (btnCamLock) btnCamLock.addEventListener('click', () => applyCamBehavior('lock'));
    if (btnCamHoldAngle) btnCamHoldAngle.addEventListener('click', () => applyCamBehavior('angleCycle'));
    if (btnCamFlycam) btnCamFlycam.addEventListener('click', () => applyCamBehavior('flycam'));

    if (btnCamFollow) {
        btnCamFollow.addEventListener('click', () => {
            const cur = (state.cameraFollow && state.cameraFollow.behavior) || 'cinema';
            applyCamBehavior(cur === 'lock' ? 'cinema' : 'lock');
        });
    }

    if (selCamFollowMode) {
        selCamFollowMode.addEventListener('change', e => {
            if (!state.cameraFollow) {
                state.cameraFollow = {
                    enabled: true, behavior: 'flycam', mode: 'auto', smart: true,
                    customOffset: new THREE.Vector3(), lockedOffset: null, angleIndex: 0,
                    flycamPhase: 0, flycamYawRate: 0.18,
                    orbiting: false, paused: false, userManual: false,
                    suppressUiReframe: false, stableView: false, focusOverride: null
                };
            }
            if (state.cameraFollow.userManual || state.cameraFollow.behavior === 'lock') {
                applyCamBehavior('angleCycle');
            }
            state.cameraFollow.userManual = false;
            state.cameraFollow.mode = e.target.value;
            state.cameraFollow.smart = state.cameraFollow.mode === 'auto'
                || state.cameraFollow.behavior === 'cinema'
                || state.cameraFollow.behavior === 'angleCycle'
                || state.cameraFollow.behavior === 'flycam';
            state.cameraFollow.paused = false;
            state.cameraFollow.orbiting = false;
            if (state.cameraFollow.mode === 'custom') {
                const px = prompt('Nhập tọa độ Offset X (m) trên kiện:', state.cameraFollow.customOffset?.x || 0);
                const py = prompt('Nhập tọa độ Offset Y (m) trên kiện:', state.cameraFollow.customOffset?.y || 0);
                const pz = prompt('Nhập tọa độ Offset Z (m) trên kiện:', state.cameraFollow.customOffset?.z || 0);
                if (px !== null && py !== null && pz !== null) {
                    state.cameraFollow.customOffset = new THREE.Vector3(parseFloat(px) || 0, parseFloat(py) || 0, parseFloat(pz) || 0);
                }
            }
            if (state.cameraFollow.behavior === 'angleCycle' && typeof window.cycleCargoAngleShot === 'function') {
                window.cycleCargoAngleShot({ duration: 0.65, advance: false });
            } else if (typeof window.startCinematicUiFrame === 'function') {
                window.startCinematicUiFrame({ duration: 0.75, force: true });
            }
            syncCameraFollowUI();
        });
    }

    syncCameraFollowUI();
}
