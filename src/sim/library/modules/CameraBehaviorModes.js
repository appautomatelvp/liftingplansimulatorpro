// @purpose: Chuyển đổi 4 chế độ hành vi camera (Follow, Giữ/Lock, Xoay Góc, Flycam) và đồng bộ góc quỹ đạo Flycam
export function seedFlycamFromView(deps) {
    const { THREE, camera, controls, camRt, ensureCameraFollowState } = deps;
    const cf = ensureCameraFollowState();
    if (!camera || !controls) return;
    camRt.offset.copy(camera.position).sub(controls.target);
    const len = camRt.offset.length();
    if (len < 1e-6) {
        cf.flycamPhase = 0;
        cf.flycamPitch = 0.34;
        cf.flycamDist = 22;
        cf.flycamSeeded = true;
        return;
    }
    cf.flycamPhase = Math.atan2(camRt.offset.x, camRt.offset.z);
    cf.flycamPitch = Math.asin(THREE.MathUtils.clamp(camRt.offset.y / len, -0.95, 0.95));
    cf.flycamDist = len;
    cf.flycamSeeded = true;
}

export function setCameraBehavior(behavior, opts, deps) {
    const {
        camera, controls, ensureCameraFollowState, getCamCinema, setCamCinema,
        invalidateUiSafeNdcCache, ensureUiPanBias, cycleCargoAngleShot,
        startCinematicUiFrame, centerCameraOnFollowTarget
    } = deps;
    const cf = ensureCameraFollowState();
    let next = behavior;
    if (next === 'holdAngle') next = 'angleCycle';
    if (next !== 'lock' && next !== 'angleCycle' && next !== 'flycam') next = 'cinema';

    cf.userManual = false;
    cf.orbiting = false;
    cf.paused = false;
    cf.focusOverride = null;
    if (getCamCinema()) setCamCinema(null);
    invalidateUiSafeNdcCache();
    ensureUiPanBias(cf).set(0, 0, 0);

    if (next === 'lock') {
        cf.behavior = 'lock';
        cf.enabled = false;
        cf.smart = false;
        cf.suppressUiReframe = true;
        cf.stableView = true;
        if (camera && controls) {
            cf.lockedOffset = camera.position.clone().sub(controls.target);
        }
    } else if (next === 'angleCycle') {
        const alreadyCycling = cf.behavior === 'angleCycle';
        cf.behavior = 'angleCycle';
        cf.enabled = true;
        cf.smart = true;
        cf.mode = cf.mode || 'auto';
        cf.suppressUiReframe = false;
        cf.stableView = false;
        if (!alreadyCycling) cf.angleIndex = -1;
        cycleCargoAngleShot({ duration: (opts && opts.duration) || 0.7, advance: true });
    } else if (next === 'flycam') {
        cf.behavior = 'flycam';
        cf.enabled = true;
        cf.smart = true;
        cf.mode = cf.mode || 'auto';
        cf.lockedOffset = null;
        cf.suppressUiReframe = false;
        cf.stableView = false;
        if (opts && opts.yawRate != null) cf.flycamYawRate = opts.yawRate;
        if (cf.flycamYawRate == null) cf.flycamYawRate = 0.12;
        seedFlycamFromView(deps);
        if (typeof startCinematicUiFrame === 'function') {
            startCinematicUiFrame({ duration: (opts && opts.duration) || 0.45, force: true });
        }
    } else {
        cf.behavior = 'cinema';
        cf.enabled = true;
        cf.smart = false;
        cf.suppressUiReframe = true;
        cf.stableView = true;
        centerCameraOnFollowTarget();
        if (camera && controls) {
            cf.lockedOffset = camera.position.clone().sub(controls.target);
        }
    }
    if (typeof window !== 'undefined' && typeof window.syncCameraFollowUI === 'function') window.syncCameraFollowUI();
    return cf.behavior;
}
