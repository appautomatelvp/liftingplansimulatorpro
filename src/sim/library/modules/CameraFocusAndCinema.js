// @purpose: Xác định đối tượng lấy nét camera (Hook/CoG/LP/Cargo), ghi đè tiêu điểm tạm và chuyển cảnh tween điện ảnh
export function resolveCameraFocusKind(kind, index, deps) {
    const { THREE, state, phy, cargoComNow, groundSurfaceY, getCinematicFocusWorld } = deps;
    const i = index || 0;
    if (kind === 'hook' && phy && phy.hookPos) return phy.hookPos.clone();
    if (kind === 'cog') {
        if (typeof cargoComNow === 'function') return cargoComNow();
        if (phy && phy.cargoPos) return phy.cargoPos.clone();
    }
    if (kind === 'cargo' && phy && phy.cargoPos) return phy.cargoPos.clone();
    if (kind === 'lp' && state.lugs && state.lugs[i] && phy && phy.cargoPos && phy.cargoQuat) {
        return state.lugs[i].clone().applyQuaternion(phy.cargoQuat).add(phy.cargoPos);
    }
    if (kind === 'yaw' || kind === 'cargoYaw') {
        const base = (phy && phy.cargoPos) ? phy.cargoPos.clone() : new THREE.Vector3();
        base.y = (typeof groundSurfaceY === 'function') ? groundSurfaceY(base.x, base.z) + 0.15 : 0.15;
        return base;
    }
    return getCinematicFocusWorld();
}

export function getActivityCameraFocusWorld(deps) {
    const { phy, camRt, ensureCameraFollowState, getCinematicFocusWorld, getCameraFollowTargetWorld, getDragTarget } = deps;
    const cf = ensureCameraFollowState();
    const now = (typeof performance !== 'undefined') ? performance.now() : Date.now();
    if (cf.focusOverride && cf.focusOverride.until > now) {
        const ov = resolveCameraFocusKind(cf.focusOverride.kind, cf.focusOverride.index, deps);
        return ov ? camRt.focus.copy(ov) : getCinematicFocusWorld(camRt.focus);
    }
    if (cf.focusOverride) cf.focusOverride = null;

    const dragTarget = getDragTarget();
    if (dragTarget) {
        let ov = null;
        if (dragTarget.type === 'hook') ov = resolveCameraFocusKind('hook', 0, deps);
        else if (dragTarget.type === 'cog') ov = resolveCameraFocusKind('cog', 0, deps);
        else if (dragTarget.type === 'lp') ov = resolveCameraFocusKind('lp', dragTarget.index, deps);
        else if (dragTarget.type === 'cargoYaw') ov = resolveCameraFocusKind('cargoYaw', 0, deps);
        if (ov) return camRt.focus.copy(ov);
    }

    const hoistActive = Math.abs(phy.hoistSpeed || 0) > 0.025 || !!phy.autoHoistActive;
    const airborne = (phy.groundClearance || 0) > 0.06;
    if (hoistActive || airborne || cf.mode === 'auto') {
        return getCinematicFocusWorld(camRt.focus);
    }
    const tgt = getCameraFollowTargetWorld();
    return tgt ? camRt.focus.copy(tgt) : getCinematicFocusWorld(camRt.focus);
}

export function startCinematicFocusSubject(kind, index, opts, deps) {
    const {
        camera, controls, ensureCameraFollowState, panVectorToPlaceWorldAtNdc,
        getUiSafeNdcCenter, setCamCinema, setPrevFollowWorldPos
    } = deps;
    if (!camera || !controls) return;
    const cf = ensureCameraFollowState();
    if (cf.orbiting || cf.userManual || cf.behavior === 'lock') return;
    const focus = resolveCameraFocusKind(kind, index, deps);
    const duration = (opts && opts.duration != null) ? opts.duration : 0.7;
    const tight = (kind === 'lp' || kind === 'cog') ? 0.52 : (kind === 'hook' ? 0.68 : 0.88);
    const fromPos = camera.position.clone();
    const fromTarget = controls.target.clone();
    const offset = fromPos.clone().sub(fromTarget);
    if (offset.lengthSq() < 1e-6) offset.set(10, 7, 12);
    const midTarget = focus.clone();
    const midPos = midTarget.clone().add(offset.clone().setLength(Math.max(4.5, offset.length() * tight)));

    const savePos = camera.position.clone();
    const saveTarget = controls.target.clone();
    camera.position.copy(midPos);
    controls.target.copy(midTarget);
    camera.lookAt(midTarget);
    camera.updateMatrixWorld(true);
    const pan = panVectorToPlaceWorldAtNdc(focus, getUiSafeNdcCenter());
    const toTarget = midTarget.clone().add(pan);
    const toPos = midPos.clone().add(pan);
    camera.position.copy(savePos);
    controls.target.copy(saveTarget);
    camera.updateMatrixWorld(true);

    setCamCinema({ t: 0, dur: Math.max(0.28, duration), fromPos, fromTarget, toPos, toTarget });
    cf.paused = true;
    setPrevFollowWorldPos(null);
}

export function setCameraFocusOverride(kind, index, holdMs, deps) {
    const { ensureCameraFollowState, syncCameraFollowUI } = deps;
    const cf = ensureCameraFollowState();
    if (cf.userManual || cf.behavior === 'lock') return;
    cf.enabled = true;
    cf.paused = false;
    cf.orbiting = false;
    cf.focusOverride = {
        kind: kind || 'lift',
        index: index || 0,
        until: ((typeof performance !== 'undefined') ? performance.now() : Date.now()) + (holdMs != null ? holdMs : 2800)
    };
    startCinematicFocusSubject(kind, index, { duration: 0.65 }, deps);
    if (typeof syncCameraFollowUI === 'function') syncCameraFollowUI();
}

export function startCinematicUiFrame(opts, deps) {
    const {
        state, camera, controls, camRt, invalidateUiSafeNdcCache, getCinematicFocusWorld,
        getUiSafeNdcCenter, panVectorToPlaceWorldAtNdc, setCamCinema, setPrevFollowWorldPos
    } = deps;
    if (!camera || !controls) return;
    if (state.cameraFollow && (state.cameraFollow.orbiting || state.cameraFollow.userManual)) return;
    if (state.cameraFollow && state.cameraFollow.behavior === 'lock' && !(opts && opts.force)) return;
    if (state.cameraFollow && state.cameraFollow.suppressUiReframe && !(opts && opts.force)) return;
    const duration = (opts && opts.duration != null) ? opts.duration : 0.95;
    invalidateUiSafeNdcCache();
    const focus = getCinematicFocusWorld(camRt.focus);
    const fromPos = camera.position.clone();
    const fromTarget = controls.target.clone();
    camRt.offset.copy(fromPos).sub(fromTarget);
    if (camRt.offset.lengthSq() < 1e-6) camRt.offset.set(8, 6, 10);
    const midTarget = focus.clone();
    const midPos = midTarget.clone().add(camRt.offset);

    const savePos = camRt.v3.copy(camera.position);
    const saveTarget = camRt.v4.copy(controls.target);
    camera.position.copy(midPos);
    controls.target.copy(midTarget);
    camera.lookAt(midTarget);
    camera.updateMatrixWorld(true);

    const desired = getUiSafeNdcCenter(true);
    const pan = panVectorToPlaceWorldAtNdc(focus, desired, camRt.pan);
    const toTarget = midTarget.clone().add(pan);
    let toPos = midPos.clone().add(pan);

    const drawerOpen = document.body.classList.contains('drawer-open');
    const gearOpen = document.body.classList.contains('gear-editor-open');
    const dolly = (drawerOpen || gearOpen) ? 1.05 : 0.96;
    camRt.v1.copy(toPos).sub(toTarget);
    toPos = toTarget.clone().addScaledVector(camRt.v1, dolly);

    camera.position.copy(savePos);
    controls.target.copy(saveTarget);
    camera.updateMatrixWorld(true);

    setCamCinema({
        t: 0,
        dur: Math.max(0.35, duration),
        fromPos,
        fromTarget,
        toPos,
        toTarget
    });
    if (state.cameraFollow) state.cameraFollow.paused = true;
    setPrevFollowWorldPos(null);
}

export function updateCameraCinema(dt, deps) {
    const {
        state, camera, controls, camRt, getCamCinema, setCamCinema, setPrevFollowWorldPos,
        getCinematicFocusWorld, getUiSafeNdcCenter, applyUiSafePanNow, ensureUiPanBias
    } = deps;
    const camCinema = getCamCinema();
    if (!camCinema || !camera || !controls) return;
    if (state.cameraFollow && (state.cameraFollow.orbiting || state.cameraFollow.userManual)) {
        setCamCinema(null);
        if (state.cameraFollow) state.cameraFollow.paused = false;
        return;
    }
    camCinema.t += Math.max(0, dt || 0);
    const u = Math.min(1, camCinema.t / camCinema.dur);
    const e = u * u * u * (u * (u * 6 - 15) + 10);
    camera.position.lerpVectors(camCinema.fromPos, camCinema.toPos, e);
    controls.target.lerpVectors(camCinema.fromTarget, camCinema.toTarget, e);
    if (u >= 1) {
        setCamCinema(null);
        if (state.cameraFollow) {
            state.cameraFollow.paused = false;
            state.cameraFollow.lockedOffset = camera.position.clone().sub(controls.target);
        }
        setPrevFollowWorldPos(null);
        if (!(state.cameraFollow && (state.cameraFollow.userManual || state.cameraFollow.behavior === 'lock'))) {
            const focus = getCinematicFocusWorld(camRt.focus);
            camera.updateMatrixWorld(true);
            camRt.ndc.copy(focus).project(camera);
            const desired = getUiSafeNdcCenter(true);
            const dx = desired.x - camRt.ndc.x;
            const dy = desired.y - camRt.ndc.y;
            if ((dx * dx + dy * dy) > 0.0025) {
                applyUiSafePanNow(focus);
            } else if (state.cameraFollow) {
                ensureUiPanBias(state.cameraFollow).copy(controls.target).sub(focus);
            }
        }
    }
}
