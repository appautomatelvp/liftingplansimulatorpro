// @purpose: Gắn sự kiện xoay góc Yaw/Pitch/Roll, hướng kéo Pull Vector, chế độ 3D/2D Dual Projection và nút góc nhìn Camera Preset
export function bindOrientationAndDualProj(deps) {
    const {
        THREE, GFX, state, phy, controls,
        getDunnageGroup, getCamera, setCamera, getSceneRenderer, clearPrevFollowWorldPos,
        syncOrientationAndPullUI, applyLockedPose, parkHookSlack, syncPoseLockUI,
        seedBeamsFromKinematic, applyBeamVisuals, updateCargoGroundAngleIndicator3D,
        rebuildSpreaderVisuals
    } = deps;

    const applyYawChange = newYaw => {
        state.cargoYawDeg = THREE.MathUtils.clamp(newYaw, -180, 180);
        const dunnageGroup = typeof getDunnageGroup === 'function' ? getDunnageGroup() : null;
        if (dunnageGroup && phy.cargoPos) {
            dunnageGroup.position.set(phy.cargoPos.x, 0, phy.cargoPos.z);
            dunnageGroup.rotation.y = THREE.MathUtils.degToRad(state.cargoYawDeg);
        }
        syncOrientationAndPullUI();
        if (phy.groundClearance < 0.1 || state.poseLock) {
            state.poseLock = true;
            applyLockedPose();
            parkHookSlack();
            syncPoseLockUI();
        }
        if (typeof seedBeamsFromKinematic === 'function') seedBeamsFromKinematic();
        if (typeof applyBeamVisuals === 'function') applyBeamVisuals();
        if (typeof updateCargoGroundAngleIndicator3D === 'function') {
            updateCargoGroundAngleIndicator3D();
        }
    };
    window.applyYawChange = applyYawChange;

    // Header Yaw Controls
    const hdrInpYaw = document.getElementById('hdr-inp-cargo-yaw');
    if (hdrInpYaw) {
        hdrInpYaw.addEventListener('input', e => applyYawChange(parseFloat(e.target.value) || 0));
        hdrInpYaw.addEventListener('change', e => applyYawChange(parseFloat(e.target.value) || 0));
    }
    document.getElementById('hdr-btn-yaw-m5')?.addEventListener('click', () => applyYawChange(state.cargoYawDeg - 5));
    document.getElementById('hdr-btn-yaw-p5')?.addEventListener('click', () => applyYawChange(state.cargoYawDeg + 5));
    document.getElementById('hdr-btn-yaw-0')?.addEventListener('click', () => applyYawChange(0));
    document.getElementById('hdr-btn-yaw-45')?.addEventListener('click', () => applyYawChange(45));
    document.getElementById('hdr-btn-yaw-90')?.addEventListener('click', () => applyYawChange(90));

    // Tab 3 (Sự cố) Yaw Controls
    const inpCargoYaw = document.getElementById('inp-cargoYaw');
    if (inpCargoYaw) inpCargoYaw.addEventListener('input', e => applyYawChange(parseFloat(e.target.value)));
    document.getElementById('btn-yaw-minus')?.addEventListener('click', () => applyYawChange(state.cargoYawDeg - 5));
    document.getElementById('btn-yaw-plus')?.addEventListener('click', () => applyYawChange(state.cargoYawDeg + 5));
    document.querySelectorAll('.yaw-preset').forEach(btn => {
        btn.addEventListener('click', () => applyYawChange(parseFloat(btn.dataset.yaw)));
    });

    // Tab 1 (Kiện) Ground Cargo Yaw Controls
    const inpGroundYaw = document.getElementById('inp-groundCargoYaw');
    if (inpGroundYaw) inpGroundYaw.addEventListener('input', e => applyYawChange(parseFloat(e.target.value)));
    document.getElementById('btn-ground-yaw-m15')?.addEventListener('click', () => applyYawChange(state.cargoYawDeg - 15));
    document.getElementById('btn-ground-yaw-m5')?.addEventListener('click', () => applyYawChange(state.cargoYawDeg - 5));
    document.getElementById('btn-ground-yaw-p5')?.addEventListener('click', () => applyYawChange(state.cargoYawDeg + 5));
    document.getElementById('btn-ground-yaw-p15')?.addEventListener('click', () => applyYawChange(state.cargoYawDeg + 15));
    document.querySelectorAll('.ground-yaw-quick').forEach(btn => {
        btn.addEventListener('click', () => applyYawChange(parseFloat(btn.dataset.yaw)));
    });
    document.getElementById('btn-reset-ground-yaw')?.addEventListener('click', () => applyYawChange(0));

    // Spreader Alignment vs Skew & Hook Swivel Toggles
    const bindSpreaderAlign = (id, follow) => {
        document.getElementById(id)?.addEventListener('click', () => {
            state.spreaderAlignWithCargo = follow;
            syncOrientationAndPullUI();
            if (typeof seedBeamsFromKinematic === 'function') seedBeamsFromKinematic();
            if (typeof rebuildSpreaderVisuals === 'function') rebuildSpreaderVisuals();
        });
    };
    bindSpreaderAlign('btn-spreader-align-fixed', false);
    bindSpreaderAlign('btn-spreader-align-follow', true);

    const bindHookSwivel = (id, enabled) => {
        document.getElementById(id)?.addEventListener('click', () => {
            state.hookSwivelEnabled = enabled;
            syncOrientationAndPullUI();
            if (typeof seedBeamsFromKinematic === 'function') seedBeamsFromKinematic();
        });
    };
    bindHookSwivel('btn-hook-swivel-on', true);
    bindHookSwivel('btn-hook-swivel-off', false);

    // Pitch / Roll
    const bindTrimInput = (id, key) => {
        document.getElementById(id).addEventListener('input', e => {
            state[key] = parseFloat(e.target.value);
            syncOrientationAndPullUI();
            if (phy.groundClearance < 0.12) {
                state.poseLock = true;
                applyLockedPose();
                parkHookSlack();
                syncPoseLockUI();
            }
        });
    };
    bindTrimInput('inp-cargoPitch', 'cargoPitchTrimDeg');
    bindTrimInput('inp-cargoRoll', 'cargoRollTrimDeg');

    // Pull Vector & Hook X/Z
    const updateHookFromPullVector = () => {
        const azRad = THREE.MathUtils.degToRad(state.pullAzimuthDeg);
        const rotCoG = new THREE.Vector3(state.cogX, 0, state.cogZ).applyAxisAngle(
            new THREE.Vector3(0, 1, 0),
            THREE.MathUtils.degToRad(state.cargoYawDeg)
        );
        phy.autoHoistActive = false;
        phy.hookTarget.x = THREE.MathUtils.clamp(rotCoG.x + state.pullRadius * Math.cos(azRad), -6.5, 6.5);
        phy.hookTarget.z = THREE.MathUtils.clamp(rotCoG.z + state.pullRadius * Math.sin(azRad), -5.5, 5.5);
        syncOrientationAndPullUI();
    };
    document.getElementById('inp-pullAzimuth').addEventListener('input', e => {
        phy.autoHoistActive = false;
        state.pullAzimuthDeg = parseFloat(e.target.value);
        updateHookFromPullVector();
    });
    document.getElementById('inp-pullRadius').addEventListener('input', e => {
        phy.autoHoistActive = false;
        state.pullRadius = parseFloat(e.target.value);
        updateHookFromPullVector();
    });
    const syncPullFromHookXZ = () => {
        state.pullRadius = Math.hypot(phy.hookTarget.x, phy.hookTarget.z);
        state.pullAzimuthDeg = (Math.atan2(phy.hookTarget.z, phy.hookTarget.x) * 180 / Math.PI + 360) % 360;
        syncOrientationAndPullUI();
    };
    document.getElementById('inp-hookX').addEventListener('input', e => {
        phy.autoHoistActive = false;
        phy.hookTarget.x = parseFloat(e.target.value);
        syncPullFromHookXZ();
    });
    document.getElementById('inp-hookZ').addEventListener('input', e => {
        phy.autoHoistActive = false;
        phy.hookTarget.z = parseFloat(e.target.value);
        syncPullFromHookXZ();
    });
    document.getElementById('btn-reset-orient').addEventListener('click', () => {
        state.cargoYawDeg = 0;
        state.cargoPitchTrimDeg = 0;
        state.cargoRollTrimDeg = 0;
        state.pullAzimuthDeg = 0;
        state.pullRadius = 0;
        phy.hookTarget.x = 0;
        phy.hookTarget.z = 0;
        applyYawChange(0);
    });

    // Dual Projection 3D / 2D & Camera Preset Buttons
    const dualProj = (GFX && GFX.createDualProjectionController)
        ? GFX.createDualProjectionController({
            THREE, perspectiveCamera: getCamera(), controls,
            sceneRenderer: window.sceneRenderer || (typeof getSceneRenderer === 'function' ? getSceneRenderer() : null),
            onCameraSwap: (nextCam, projMode) => {
                setCamera(nextCam);
                document.getElementById('btn-proj-3d')?.classList.toggle('active', projMode === '3d');
                document.getElementById('btn-proj-2d')?.classList.toggle('active', projMode === '2d');
            }
        }) : null;
    const camAnim = (GFX && GFX.createSmoothCameraAnimator) ? GFX.createSmoothCameraAnimator() : null;
    window._dualProj = dualProj;
    if (controls && camAnim) controls.addEventListener('start', () => camAnim.cancel());
    document.getElementById('btn-proj-3d')?.addEventListener('click', () => dualProj?.setMode('3d'));
    document.getElementById('btn-proj-2d')?.addEventListener('click', () => dualProj?.setMode('2d'));

    document.querySelectorAll('.cam-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.cam-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            const cam = getCamera();
            const mode = btn.dataset.cam;
            const tPos = cam.position.clone();
            const tLook = controls.target.clone();
            if (mode === 'iso') { tPos.set(-13.5, 9.2, 19.5); tLook.set(3.2, 3.2, -0.6); }
            if (mode === 'hook') { tPos.set(phy.hookPos.x + 2.6, phy.hookPos.y - 0.5, phy.hookPos.z + 3.0); tLook.set(phy.hookPos.x, phy.hookPos.y - 1.0, phy.hookPos.z); }
            if (mode === 'front') { tPos.set(0, 3.4, 12.5); tLook.set(0, 2.6, 0); }
            if (mode === 'side') { tPos.set(12.5, 3.4, 0); tLook.set(0, 2.6, 0); }
            if (mode === 'top') { tPos.set(0, 18.5, 0.01); tLook.set(0, 1.0, 0); }
            if (mode === 'crane') { tPos.set(15.5, 9.5, 17.5); tLook.set(-2.0, 4.5, -2.0); }
            const finalizeCam = () => {
                if (state.cameraFollow) state.cameraFollow.lockedOffset = getCamera().position.clone().sub(controls.target);
            };
            if (camAnim) camAnim.animateTo({ getCamera, controls, targetPos: tPos, targetLookAt: tLook, durationMs: 360, onDone: finalizeCam });
            else { cam.position.copy(tPos); controls.target.copy(tLook); controls.update(); }
            if (typeof clearPrevFollowWorldPos === 'function') clearPrevFollowWorldPos();
            if (state.cameraFollow) {
                state.cameraFollow.userManual = true;
                state.cameraFollow.behavior = 'lock';
                state.cameraFollow.enabled = false;
                state.cameraFollow.smart = false;
                state.cameraFollow.suppressUiReframe = true;
                state.cameraFollow.stableView = true;
                state.cameraFollow.lockedOffset = tPos.clone().sub(tLook);
                state.cameraFollow.orbiting = false;
                state.cameraFollow.paused = false;
            }
            if (typeof window.syncCameraFollowUI === 'function') window.syncCameraFollowUI();
        });
    });
}
