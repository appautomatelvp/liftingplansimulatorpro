// @purpose: Quản lý trạng thái bám camera, điểm lấy nét điện ảnh và tư thế khung hình Hero chuẩn tỷ lệ 1/3
import { invalidateUiSafeNdcCache, getUiSafeNdcCenter, panVectorToPlaceWorldAtNdc } from './CameraUiSafeFrame.js';

export function getCinematicFocusWorld(out, deps) {
    const { phy, camRt, cargoComNow } = deps;
    const dest = out || camRt.focus;
    if (typeof cargoComNow === 'function') {
        const cog = cargoComNow();
        if (cog) dest.copy(cog);
        else dest.set(0, 1.4, 0);
    } else if (phy && phy.cargoPos) {
        dest.copy(phy.cargoPos);
    } else {
        dest.set(0, 1.4, 0);
    }
    if (phy && phy.hookPos) {
        camRt.v1.copy(phy.hookPos);
    } else {
        camRt.v1.copy(dest).y += 4;
    }
    dest.lerp(camRt.v1, 0.22);
    dest.y += 0.35;
    return dest;
}

export function ensureCameraFollowState(deps) {
    const { THREE, state } = deps;
    if (!state.cameraFollow) {
        state.cameraFollow = {
            enabled: true,
            behavior: 'cinema',
            mode: 'auto',
            smart: true,
            customOffset: new THREE.Vector3(),
            lockedOffset: null,
            angleIndex: 0,
            flycamPhase: 0,
            flycamPitch: 0.34,
            flycamDist: 22,
            flycamSeeded: false,
            flycamYawRate: 0.12,
            orbiting: false,
            paused: false,
            suppressUiReframe: true,
            stableView: true,
            userManual: false,
            focusOverride: null
        };
    }
    if (state.cameraFollow.smart == null) state.cameraFollow.smart = true;
    if (!state.cameraFollow.behavior) state.cameraFollow.behavior = state.cameraFollow.enabled ? 'cinema' : 'lock';
    if (state.cameraFollow.behavior === 'holdAngle') state.cameraFollow.behavior = 'angleCycle';
    if (state.cameraFollow.angleIndex == null) state.cameraFollow.angleIndex = 0;
    if (state.cameraFollow.flycamPhase == null) state.cameraFollow.flycamPhase = 0;
    if (state.cameraFollow.flycamPitch == null) state.cameraFollow.flycamPitch = 0.34;
    if (state.cameraFollow.flycamDist == null) state.cameraFollow.flycamDist = 22;
    if (state.cameraFollow.flycamSeeded == null) state.cameraFollow.flycamSeeded = false;
    if (state.cameraFollow.flycamYawRate == null) state.cameraFollow.flycamYawRate = 0.12;
    if (state.cameraFollow.suppressUiReframe == null) state.cameraFollow.suppressUiReframe = true;
    if (state.cameraFollow.stableView == null) state.cameraFollow.stableView = true;
    if (state.cameraFollow.userManual == null) state.cameraFollow.userManual = false;
    if (state.cameraFollow.bootThirdsPending == null) state.cameraFollow.bootThirdsPending = false;
    return state.cameraFollow;
}

export function bakeCameraLockedOffset(deps) {
    const { THREE, camera, controls } = deps;
    const cf = ensureCameraFollowState(deps);
    if (!camera || !controls) return null;
    if (!cf.lockedOffset) cf.lockedOffset = new THREE.Vector3();
    cf.lockedOffset.copy(camera.position).sub(controls.target);
    return cf.lockedOffset;
}

export function getHeroCameraOffset(THREE) {
    return new THREE.Vector3(-16.7, 6.0, 20.1);
}

export function computeCinematicHeroPose(opts, deps) {
    const { THREE, camera, controls, camRt } = deps;
    if (!camera || !controls) return null;
    invalidateUiSafeNdcCache(camRt);
    const focus = getCinematicFocusWorld(camRt.focus, deps).clone();
    const useHero = !(opts && opts.keepAngle);
    let offset;
    if (opts && opts.offset) {
        offset = opts.offset.clone();
    } else if (useHero) {
        offset = getHeroCameraOffset(THREE);
    } else {
        offset = camera.position.clone().sub(controls.target);
    }
    if (offset.lengthSq() < 1e-6) offset = getHeroCameraOffset(THREE);

    const midTarget = focus.clone();
    const midPos = midTarget.clone().add(offset);

    const savePos = camera.position.clone();
    const saveTarget = controls.target.clone();
    camera.position.copy(midPos);
    controls.target.copy(midTarget);
    camera.lookAt(midTarget);
    camera.updateMatrixWorld(true);

    const desired = getUiSafeNdcCenter(true, camRt);
    const pan = panVectorToPlaceWorldAtNdc(focus, desired, camRt.pan, deps);
    const toTarget = midTarget.clone().add(pan);
    let toPos = midPos.clone().add(pan);
    const dolly = (opts && opts.dolly != null) ? opts.dolly : 1.04;
    camRt.v1.copy(toPos).sub(toTarget);
    toPos = toTarget.clone().addScaledVector(camRt.v1, dolly);

    camera.position.copy(savePos);
    controls.target.copy(saveTarget);
    camera.updateMatrixWorld(true);

    return { focus, offset, toPos, toTarget, desired };
}

export function frameCinematicHeroShot(opts, deps) {
    const { camera, controls, ensureUiPanBias, setCamCinema, setPrevFollowWorldPos } = deps;
    const cf = ensureCameraFollowState(deps);
    if (!camera || !controls) return false;
    if (cf.orbiting && !(opts && opts.force)) return false;

    cf.userManual = false;
    cf.orbiting = false;
    cf.behavior = 'cinema';
    cf.enabled = true;
    cf.smart = true;
    cf.stableView = true;
    cf.suppressUiReframe = true;
    cf.paused = false;
    ensureUiPanBias(cf).set(0, 0, 0);
    setCamCinema(null);

    const pose = computeCinematicHeroPose(opts, deps);
    if (!pose) return false;

    cf.lockedOffset = pose.offset.clone();

    if (opts && opts.immediate) {
        camera.position.copy(pose.toPos);
        controls.target.copy(pose.toTarget);
        camera.lookAt(pose.toTarget);
        camera.updateMatrixWorld(true);
        cf.lockedOffset.copy(camera.position).sub(controls.target);
        ensureUiPanBias(cf).copy(controls.target).sub(pose.focus);
        cf.paused = false;
        setPrevFollowWorldPos(null);
        if (controls) controls.update();
        if (typeof window !== 'undefined' && typeof window.syncCameraFollowUI === 'function') window.syncCameraFollowUI();
        return true;
    }

    const duration = (opts && opts.duration != null) ? opts.duration : 0.95;
    setCamCinema({
        t: 0,
        dur: Math.max(0.45, duration),
        fromPos: camera.position.clone(),
        fromTarget: controls.target.clone(),
        toPos: pose.toPos,
        toTarget: pose.toTarget
    });
    cf.paused = true;
    setPrevFollowWorldPos(null);
    if (typeof window !== 'undefined' && typeof window.syncCameraFollowUI === 'function') window.syncCameraFollowUI();
    return true;
}
