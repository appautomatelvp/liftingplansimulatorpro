// @purpose: Hệ thống bám camera theo mục tiêu (CoG/Hook/LP/Auto), căn lệch khung UI và cập nhật Follow/Góc/Flycam mỗi khung hình
export function getCameraFollowTargetWorld(deps) {
    const { THREE, state, phy, ensureCameraFollowState, getActivityCameraFocusWorld, cargoComNow } = deps;
    const cf = ensureCameraFollowState();
    const mode = cf.mode || 'cog';
    if (mode === 'auto') return getActivityCameraFocusWorld();
    if (mode === 'hook') {
        return (phy && phy.hookPos) ? phy.hookPos.clone() : new THREE.Vector3(0, 5, 0);
    }
    if (mode === 'center') {
        return (phy && phy.cargoPos) ? phy.cargoPos.clone() : new THREE.Vector3(0, 1.3, 0);
    }
    if (mode === 'top') {
        const topLocal = new THREE.Vector3(0, (state.H || 2.59) * 0.5, 0);
        return (phy && phy.cargoPos && phy.cargoQuat)
            ? topLocal.applyQuaternion(phy.cargoQuat).add(phy.cargoPos)
            : new THREE.Vector3(0, 2.5, 0);
    }
    if (typeof mode === 'string' && mode.startsWith('lp')) {
        const idx = parseInt(mode.replace('lp', ''), 10) - 1;
        if (state.lugs && state.lugs[idx] && phy && phy.cargoPos && phy.cargoQuat) {
            return state.lugs[idx].clone().applyQuaternion(phy.cargoQuat).add(phy.cargoPos);
        }
    }
    if (mode === 'custom') {
        const off = cf.customOffset || new THREE.Vector3();
        return (phy && phy.cargoPos && phy.cargoQuat)
            ? off.clone().applyQuaternion(phy.cargoQuat).add(phy.cargoPos)
            : new THREE.Vector3(0, 1.3, 0);
    }
    if (typeof cargoComNow === 'function') return cargoComNow();
    if (phy && phy.cargoPos && phy.cargoQuat) {
        const cogLocal = new THREE.Vector3(state.cogX || 0, state.cogY || 0, state.cogZ || 0);
        return cogLocal.applyQuaternion(phy.cargoQuat).add(phy.cargoPos);
    }
    return new THREE.Vector3(0, 1.3, 0);
}

export function centerCameraOnFollowTarget(deps) {
    const { camera, controls, ensureCameraFollowState, getActivityCameraFocusWorld, setPrevFollowWorldPos } = deps;
    const cf = ensureCameraFollowState();
    const worldTarget = (cf.mode === 'auto' || cf.smart)
        ? getActivityCameraFocusWorld()
        : getCameraFollowTargetWorld(deps);
    if (!worldTarget || !controls || !camera) return;
    const shift = worldTarget.clone().sub(controls.target);
    controls.target.copy(worldTarget);
    camera.position.add(shift);
    setPrevFollowWorldPos(worldTarget.clone());
}

export function ensureUiPanBias(cf, THREE) {
    if (!cf.uiPanBias) cf.uiPanBias = new THREE.Vector3();
    return cf.uiPanBias;
}

export function refreshUiPanBias(worldTarget, force, deps) {
    const { THREE, camera, controls, camRt, ensureCameraFollowState, panVectorToPlaceWorldAtNdc, getUiSafeNdcCenter } = deps;
    if (!force) return;
    const cf = ensureCameraFollowState();
    const bias = ensureUiPanBias(cf, THREE);
    if (!camera || !controls || !worldTarget) return;
    camera.updateMatrixWorld(true);
    camRt.v2.copy(worldTarget).add(bias);
    const pan = panVectorToPlaceWorldAtNdc(camRt.v2, getUiSafeNdcCenter(true), camRt.pan);
    if (pan.lengthSq() < 1e-10) return;
    bias.add(pan);
    const maxBias = 14;
    if (bias.lengthSq() > maxBias * maxBias) bias.setLength(maxBias);
}

export function updateCameraFollowSystem(dt, deps) {
    const {
        THREE, state, phy, camera, controls, camRt, ensureCameraFollowState,
        getActivityCameraFocusWorld, getCinematicFocusWorld, getCameraFollowMarker,
        getDragTarget, cycleCargoAngleShot, seedFlycamFromView,
        getPrevFollowWorldPos, setPrevFollowWorldPos
    } = deps;
    const cf = ensureCameraFollowState();
    if (!controls || !camera) return;

    const cameraFollowMarker = getCameraFollowMarker();
    if (cf.userManual || cf.behavior === 'lock' || !cf.enabled) {
        setPrevFollowWorldPos(null);
        if (cameraFollowMarker) cameraFollowMarker.visible = false;
        return;
    }

    if (camRt.camCinema) {
        if (cameraFollowMarker) cameraFollowMarker.visible = false;
        return;
    }

    const smart = cf.smart || cf.mode === 'auto'
        || cf.behavior === 'cinema'
        || cf.behavior === 'angleCycle'
        || cf.behavior === 'flycam'
        || cf.behavior === 'holdAngle';
    const worldTarget = smart
        ? (getActivityCameraFocusWorld() || getCinematicFocusWorld(camRt.focus))
        : (getCameraFollowTargetWorld(deps) || getCinematicFocusWorld(camRt.focus));
    if (!worldTarget) return;

    camRt.camFollowFrame++;
    if (cameraFollowMarker) {
        cameraFollowMarker.visible = true;
        cameraFollowMarker.position.copy(worldTarget);
        if ((camRt.camFollowFrame & 3) === 0) {
            cameraFollowMarker.scale.setScalar(1.0 + Math.sin(performance.now() * 0.007) * 0.12);
        }
    }

    let prev = getPrevFollowWorldPos();
    if (cf.orbiting || cf.paused) {
        if (!prev) { prev = new THREE.Vector3(); setPrevFollowWorldPos(prev); }
        prev.copy(worldTarget);
        return;
    }

    const dtClamped = Math.min(0.05, Math.max(0, dt || 0.016));
    const editing = !!getDragTarget();
    const bias = ensureUiPanBias(cf, THREE);
    camRt.v2.copy(worldTarget).add(bias);

    // --- Góc: smoothly rotate around LIVE moving subject without freezing/jerking during hoist ---
    if (cf.behavior === 'angleCycle' || cf.behavior === 'holdAngle') {
        if (!cf.lockedOffset || cf.lockedOffset.lengthSq() < 1e-6) {
            cycleCargoAngleShot({ apply: false, advance: false });
        }
        if (cf.angleBlend) {
            cf.angleBlend.t += dtClamped;
            const u = Math.min(1, cf.angleBlend.t / cf.angleBlend.dur);
            const e = u * u * u * (u * (u * 6 - 15) + 10);
            const lenA = Math.max(1e-4, cf.angleBlend.fromOffset.length());
            const lenB = Math.max(1e-4, cf.angleBlend.toOffset.length());
            camRt.offset.copy(cf.angleBlend.fromOffset).normalize().lerp(
                camRt.v1.copy(cf.angleBlend.toOffset).normalize(), e
            ).normalize().multiplyScalar(THREE.MathUtils.lerp(lenA, lenB, e));
            cf.lockedOffset.copy(camRt.offset);
            if (u >= 1) cf.angleBlend = null;
        }
        if (!prev) { prev = worldTarget.clone(); setPrevFollowWorldPos(prev); }
        // Track live moving worldTarget delta + smooth settle onto target
        const kT = 1 - Math.exp(-8.5 * dtClamped);
        controls.target.lerp(camRt.v2, kT);
        camera.position.copy(controls.target).add(cf.lockedOffset);
        prev.copy(worldTarget);
        return;
    }

    // --- Flycam: calm continuous orbit (always seeded from current view) ---
    if (cf.behavior === 'flycam') {
        if (!cf.flycamSeeded) seedFlycamFromView();

        let span = Math.max(6, (state.H || 2.6) + 4);
        if (phy && phy.cargoPos && phy.hookPos) {
            span = phy.cargoPos.distanceTo(phy.hookPos);
        }
        const footprint = Math.max(state.L || 6, state.W || 2.4);
        const wantDist = THREE.MathUtils.clamp(Math.max(span * 1.35, footprint * 1.55) + 6.5, 11, 44);
        const distBase = (cf.flycamDist != null) ? cf.flycamDist : wantDist;
        cf.flycamDist = THREE.MathUtils.lerp(distBase, wantDist, 1 - Math.exp(-0.35 * dtClamped));

        const yawRate = (cf.flycamYawRate != null ? cf.flycamYawRate : 0.12);
        cf.flycamPhase = (cf.flycamPhase || 0) - yawRate * dtClamped;
        if (cf.flycamPhase < -Math.PI * 2 || cf.flycamPhase > Math.PI * 2) {
            cf.flycamPhase = ((cf.flycamPhase % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
            if (cf.flycamPhase > Math.PI) cf.flycamPhase -= Math.PI * 2;
        }

        const t = performance.now() * 0.001;
        const pitchBase = (cf.flycamPitch != null) ? cf.flycamPitch : 0.34;
        const pitch = pitchBase + Math.sin(t * 0.19) * 0.028 + Math.sin(t * 0.07) * 0.012;
        const dist = cf.flycamDist * (1 + Math.sin(t * 0.14) * 0.02);
        const yaw = cf.flycamPhase;
        const cosP = Math.cos(pitch);
        camRt.offset.set(
            Math.sin(yaw) * cosP,
            Math.sin(pitch),
            Math.cos(yaw) * cosP
        ).multiplyScalar(dist);

        const kT = 1 - Math.exp(-(editing ? 3.2 : 1.8) * dtClamped);
        const kP = 1 - Math.exp(-(editing ? 2.4 : 1.4) * dtClamped);
        controls.target.lerp(camRt.v2, kT);
        camRt.desPos.copy(controls.target).add(camRt.offset);
        camera.position.lerp(camRt.desPos, kP);

        if (!prev) { prev = new THREE.Vector3(); setPrevFollowWorldPos(prev); }
        prev.copy(worldTarget);
        return;
    }

    if (!smart) {
        if (!prev) { setPrevFollowWorldPos(worldTarget.clone()); return; }
        camRt.v1.copy(worldTarget).sub(prev);
        if (camRt.v1.lengthSq() > 1e-9) {
            camera.position.add(camRt.v1);
            controls.target.add(camRt.v1);
            prev.copy(worldTarget);
        }
        return;
    }

    // --- Follow: track cargo world displacement cleanly without changing user zoom or angle ---
    if (!prev) { setPrevFollowWorldPos(worldTarget.clone()); return; }
    camRt.v1.copy(worldTarget).sub(prev);
    if (camRt.v1.lengthSq() > 1e-9) {
        controls.target.add(camRt.v1);
        camera.position.add(camRt.v1);
        prev.copy(worldTarget);
    }
}
