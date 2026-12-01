// @purpose: Khởi tạo bám camera, tiếp quản điều khiển chuột thủ công, ổn định góc nhìn và xoay 12 góc quay quanh kiện hàng
export function bootstrapCameraFollow(deps) {
    const {
        camera, controls, ensureCameraFollowState, bakeCameraLockedOffset,
        seedFlycamFromView, ensureUiPanBias, invalidateUiSafeNdcCache
    } = deps;
    const cf = ensureCameraFollowState();
    if (!camera || !controls) return cf;
    bakeCameraLockedOffset();
    seedFlycamFromView();
    ensureUiPanBias(cf).set(0, 0, 0);
    cf.orbiting = false;
    cf.paused = false;
    cf.userManual = false;
    cf.behavior = 'cinema';
    cf.enabled = true;
    cf.smart = true;
    cf.stableView = true;
    cf.suppressUiReframe = true;
    cf.bootThirdsPending = true;
    invalidateUiSafeNdcCache();
    if (typeof window !== 'undefined' && typeof window.syncCameraFollowUI === 'function') window.syncCameraFollowUI();
    return cf;
}

export function takeManualCameraControl(opts, deps) {
    const { THREE, camera, controls, ensureCameraFollowState, ensureUiPanBias, setCamCinema } = deps;
    const cf = ensureCameraFollowState();
    cf.userManual = true;
    cf.orbiting = !(opts && opts.orbiting === false);
    cf.paused = false;
    cf.focusOverride = null;
    cf.suppressUiReframe = true;
    cf.stableView = true;
    cf.behavior = 'lock';
    cf.enabled = false;
    cf.smart = false;
    setCamCinema(null);
    ensureUiPanBias(cf).set(0, 0, 0);
    if (camera && controls) {
        if (!cf.lockedOffset) cf.lockedOffset = new THREE.Vector3();
        cf.lockedOffset.copy(camera.position).sub(controls.target);
    }
    if (typeof window !== 'undefined' && typeof window.syncCameraFollowUI === 'function') window.syncCameraFollowUI();
    return cf;
}

export function markCameraViewSettled(opts, deps) {
    const {
        camera, controls, ensureCameraFollowState, seedFlycamFromView,
        getCamCinema, setCamCinema
    } = deps;
    const cf = ensureCameraFollowState();
    if (cf.userManual || cf.behavior === 'lock') {
        cf.orbiting = !!(opts && opts.orbiting);
        if (camera && controls) {
            cf.lockedOffset = camera.position.clone().sub(controls.target);
        }
        if (getCamCinema() && !(opts && opts.keepTween)) {
            setCamCinema(null);
        }
        return cf;
    }
    cf.suppressUiReframe = true;
    cf.stableView = true;
    cf.orbiting = !!(opts && opts.orbiting);
    cf.paused = false;
    if (camera && controls) {
        cf.lockedOffset = camera.position.clone().sub(controls.target);
        if (cf.behavior === 'flycam') seedFlycamFromView();
    }
    if (cf.behavior === 'flycam') {
        cf.behavior = 'cinema';
        cf.enabled = true;
        cf.smart = true;
    }
    if (getCamCinema() && !(opts && opts.keepTween)) {
        setCamCinema(null);
    }
    if (typeof window !== 'undefined' && typeof window.syncCameraFollowUI === 'function') window.syncCameraFollowUI();
    return cf;
}

export function cycleCargoAngleShot(opts, deps) {
    const { THREE, state, phy, camera, controls, ensureCameraFollowState, getActivityCameraFocusWorld, cargoComNow } = deps;
    const cf = ensureCameraFollowState();
    const steps = 12;
    const advance = !(opts && opts.advance === false);
    if (advance) {
        cf.angleIndex = ((cf.angleIndex == null ? -1 : cf.angleIndex) + 1 + steps) % steps;
    } else {
        cf.angleIndex = ((cf.angleIndex % steps) + steps) % steps;
    }

    getActivityCameraFocusWorld();
    let cog = null;
    if (typeof cargoComNow === 'function') cog = cargoComNow();
    else if (phy && phy.cargoPos) cog = phy.cargoPos.clone();
    const hook = (phy && phy.hookPos) ? phy.hookPos.clone() : null;
    const span = (cog && hook) ? cog.distanceTo(hook) : Math.max(6, (state.H || 2.6) + 4);
    const footprint = Math.max(state.L || 6, state.W || 2.4);
    const dist = THREE.MathUtils.clamp(Math.max(span * 1.35, footprint * 1.55) + 6.5, 11, 44);

    const yaw = -cf.angleIndex * (Math.PI * 2 / steps);
    const elevBand = Math.floor(cf.angleIndex / 4) % 3;
    const pitch = elevBand === 0 ? 0.34 : (elevBand === 1 ? 0.46 : 0.28);

    const offset = new THREE.Vector3(
        Math.sin(yaw) * Math.cos(pitch),
        Math.sin(pitch),
        Math.cos(yaw) * Math.cos(pitch)
    ).multiplyScalar(dist);
    cf.lockedOffset = offset.clone();

    if (opts && opts.apply === false) return offset;
    if (!camera || !controls) return offset;

    const curOff = camera.position.clone().sub(controls.target);
    if (curOff.lengthSq() < 1e-6) curOff.copy(offset);
    cf.angleBlend = {
        fromOffset: curOff,
        toOffset: offset.clone(),
        t: 0,
        dur: Math.max(0.25, (opts && opts.duration != null) ? opts.duration : 0.55)
    };
    cf.paused = false;
    return offset;
}

export function bakeCinematicHoldAngle(opts, deps) {
    return cycleCargoAngleShot({ ...opts, advance: false }, deps);
}
