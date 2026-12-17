// @purpose: Vòng lặp khung hình chính 60Hz (bước vật lý cố định, âm thanh, rung camera, thước đo cao độ, gizmo góc và render)
const SIM_STEP = 1 / 60;

export function runAnimateFrame(deps) {
    const {
        THREE, GFX, state, phy, replay, simClock, camRt,
        scene, camera, controls, renderer, sceneRenderer, envManager, simAudio,
        studioRenderer, studioControls, studioPreviewGroup, studioScene, studioCamera,
        cargoRootGroup, spreaderRootGroup, craneVehicleGroup, dunnageGroup,
        hookAssemblyGroup, padEyeMeshes, hwMeshes, jointLinks, sling3DPool, attachWorld, RIG,
        stepReplay, stepPhysicsEngine, pushReplaySample, updateSceneAndTelemetry,
        updateWeatherFx, updateCameraCinema, updateCameraFollowSystem, updateCableForceFlows
    } = deps;

    if (typeof window !== 'undefined' && window.__SAFELIFT_DETERMINISTIC_STEP_MODE__) {
        camRt.simAccumulator = 0;
        simClock?.getDelta?.();
        return;
    }
    const modal = typeof document !== 'undefined' ? document.getElementById('library-studio-modal') : null;
    const studioModalOpen = Boolean(modal && modal.classList.contains('open') && studioRenderer);
    if (GFX && GFX.createIdleFrameGovernor && typeof window !== 'undefined') {
        if (!camRt.idleGovernor) {
            camRt.idleGovernor = GFX.createIdleFrameGovernor();
            camRt.idleGovernor.attachWakeListeners({ canvas: renderer?.domElement || null, state });
            window.__SAFELIFT_IDLE_GOVERNOR__ = camRt.idleGovernor;
        }
        const gate = camRt.idleGovernor.shouldRenderFrame({
            state, phy, replay, camera, controls, camRt, studioModalOpen
        });
        if (!gate.shouldRun) {
            if (gate.sleeping) simClock.getDelta();
            return;
        }
    }

    const rawDelta = simClock.getDelta();
    if (!state.renderPerf) state.renderPerf = { level: 2, emaMs: 16.7, burstUntil: 0 };
    const rp = state.renderPerf;
    const budget = GFX?.consumeAssetSwapFrameBudget
        ? GFX.consumeAssetSwapFrameBudget(rawDelta, SIM_STEP, rp.level)
        : { dt: Math.min(0.05, rawDelta), maxCatchUp: rp.level < 1 ? SIM_STEP : SIM_STEP * 2 };
    const dt = budget.dt;
    if (typeof window !== 'undefined' && window.SafeLiftDemo?.onFrame) {
        window.SafeLiftDemo.onFrame(dt, { camera, controls, scene, envManager, state, phy, deferCamera: true });
    }
    const frameMs = Math.min(250, Math.max(dt, rawDelta) * 1000);
    rp.emaMs = rp.emaMs * 0.88 + frameMs * 0.12;
    const nowPerf = (typeof performance !== 'undefined') ? performance.now() : Date.now();
    if (nowPerf < (rp.burstUntil || 0)) rp.level = 0;
    else if (rp.emaMs > 22) rp.level = 0;
    else if (rp.emaMs > 17.8) rp.level = 1;
    else rp.level = 2;

    const deterministicFrozen = typeof window !== 'undefined' && Boolean(window.__SAFELIFT_DETERMINISTIC_STEP_MODE__);
    phy._rafFrameTick = ((phy._rafFrameTick || 0) + 1) | 0;
    phy._inRafStep = true;
    try {
        if (replay.playing) stepReplay(dt);
        else if (!deterministicFrozen) {
            const effMaxCatchUp = state.demoActive ? SIM_STEP * 1.25 : budget.maxCatchUp;
            camRt.simAccumulator = Math.min(camRt.simAccumulator + dt, effMaxCatchUp);
            while (camRt.simAccumulator >= SIM_STEP) {
                stepPhysicsEngine();
                camRt.simAccumulator -= SIM_STEP;
            }
            pushReplaySample();
        } else {
            camRt.simAccumulator = 0;
        }
        if (typeof updateWeatherFx === 'function') updateWeatherFx(dt);
        updateCameraCinema(dt);
        const cfNow = state.cameraFollow;
        const userDriving = !cfNow || cfNow.userManual || cfNow.behavior === 'lock' || !cfNow.enabled || cfNow.orbiting;
        if (controls) { controls.enableDamping = !!userDriving; controls.update(); }
        updateCameraFollowSystem(dt);
        if (state.demoActive && typeof window !== 'undefined' && window.SafeLiftDemo?.applyCameraFrame) {
            window.SafeLiftDemo.applyCameraFrame(dt, { camera, controls, state, phy });
        }
        if (phy.shakeOff) camera.position.sub(phy.shakeOff);
        if (!phy.shakeOff) phy.shakeOff = new THREE.Vector3();
        else phy.shakeOff.set(0, 0, 0);
        if ((phy.shakeAmp || 0) > 0.004) {
            phy.shakeOff.set((Math.random() - 0.5) * phy.shakeAmp, (Math.random() - 0.5) * phy.shakeAmp * 0.6, (Math.random() - 0.5) * phy.shakeAmp);
            camera.position.add(phy.shakeOff);
            phy.shakeAmp *= 0.86;
        }
        if (camera?.updateMatrixWorld) camera.updateMatrixWorld(true);
        if (!deterministicFrozen && typeof window !== 'undefined') window.SafeLiftDestructionFx?.step?.(dt, { state, phy, cargoRootGroup, scene });
        if (!deterministicFrozen && spreaderRootGroup?.userData?.stsSuiteHandle?.step?.(dt) && typeof window !== 'undefined') {
            window.sceneRenderer?.requestWakeRender?.(4);
        }
        updateSceneAndTelemetry();
    } finally { phy._inRafStep = false; }

    if (simAudio) {
        const winchSpeed = phy.hoistSpeed || 0;
        const isAuto = !!phy.autoHoistActive;
        const grossT = (phy.massBreakdown && phy.massBreakdown.grossCraneLoadT)
            ? phy.massBreakdown.grossCraneLoadT
            : (state.weight + (phy.gearWeight || 0));
        const loadRatio = Math.min(1.0, (grossT * 1000 * 9.81) / 650000);
        simAudio.updateWinch(winchSpeed, isAuto, loadRatio);

        let maxFallSpeed = 0;
        if (phy.groundClearance > 0.08 && phy.cargoVel && phy.cargoVel.y < -0.8) {
            maxFallSpeed = Math.max(maxFallSpeed, -phy.cargoVel.y);
        }
        if (phy.oogState && (phy.oogState.status === 'falling' || phy.oogState.status === 'sliding') && phy.oogState.worldVel && phy.oogState.worldVel.y < -0.8) {
            maxFallSpeed = Math.max(maxFallSpeed, -phy.oogState.worldVel.y);
        }
        simAudio.updateFallWind(maxFallSpeed);
    }

    [phy.sparkGroup, phy.dustGroup].forEach(group => {
        if (!group) return;
        for (let i = group.children.length - 1; i >= 0; i--) {
            const p = group.children[i];
            p.userData.life -= 1;
            p.userData.vel.y -= 9.8 * dt;
            p.position.addScaledVector(p.userData.vel, dt);
            if (p.material) p.material.opacity = Math.max(0, p.userData.life / 40);
            if (p.userData.life <= 0) group.remove(p);
        }
    });

    if (!state.demoActive && typeof updateCableForceFlows === 'function') updateCableForceFlows(dt);

    if (!phy._elevationRuler && GFX && GFX.createElevationRulerTool && scene && renderer?.domElement) {
        phy._elevationRuler = GFX.createElevationRulerTool({ THREE, scene });
        const onRulerMove = (ev) => {
            if (!phy._elevationRuler || !state.displayOptions?.showRuler) return;
            const hoverData = GFX.buildRulerHoverInputs
                ? GFX.buildRulerHoverInputs({
                    THREE, phy, cargoRootGroup, spreaderRootGroup, craneVehicleGroup,
                    dunnageGroup, hookAssemblyGroup, padEyeMeshes, hwMeshes, sling3DPool, attachWorld
                })
                : { targets: [cargoRootGroup, spreaderRootGroup, craneVehicleGroup, dunnageGroup], segments: [] };
            phy._elevationRuler.updateHover({
                clientX: ev.clientX, clientY: ev.clientY, domElement: renderer.domElement, camera,
                targets: hoverData.targets, segments: hoverData.segments
            });
        };
        renderer.domElement.addEventListener('pointermove', onRulerMove);
        renderer.domElement.addEventListener('pointerleave', () => phy._elevationRuler?.clearHover());
    }
    if (phy._elevationRuler) {
        phy._elevationRuler.update({ visible: Boolean(state.displayOptions?.showRuler), state, phy });
    }

    if (!phy._slingAngleGizmo && GFX && GFX.createSlingAngleGizmo && scene && renderer?.domElement) {
        phy._slingAngleGizmo = GFX.createSlingAngleGizmo({ THREE, scene });
        renderer.domElement.addEventListener('pointermove', (ev) => {
            const rect = renderer.domElement.getBoundingClientRect();
            const mx = ((ev.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
            const my = -((ev.clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1;
            let best = -1;
            let bestD = 0.08;
            (phy.cables || []).forEach((c, idx) => {
                if (!c || c.broken || typeof attachWorld !== 'function') return;
                const mid = attachWorld(c.a).clone().add(attachWorld(c.b)).multiplyScalar(0.5).project(camera);
                const d = Math.hypot(mid.x - mx, mid.y - my);
                if (mid.z <= 1 && d < bestD) { bestD = d; best = idx; }
            });
            phy._hoverSlingCableIdx = best;
        });
    }
    if (phy._slingAngleGizmo && (rp.level > 0 || (camRt.shadowTick & 1) === 0)) {
        const dOpt = state.displayOptions || {};
        const mode = state.demoActive ? 'off' : (dOpt.showSlingAngleGizmo || 'always');
        const gizmoOn = mode !== 'off';
        let idx = phy._hoverSlingCableIdx >= 0 ? phy._hoverSlingCableIdx : (phy._selectedSlingCableIdx ?? -1);
        if (idx < 0 && mode === 'always' && Array.isArray(phy.cables)) {
            idx = phy.cables.findIndex(cb => cb && !cb.broken && !cb.slack);
            if (idx < 0) idx = phy.cables.findIndex(cb => cb && !cb.broken);
        }
        const c = (idx >= 0 && phy.cables) ? phy.cables[idx] : null;
        phy._angleGizmoData = (c && !c.broken && gizmoOn && typeof attachWorld === 'function')
            ? phy._slingAngleGizmo.update({ visible: true, qualityTier: state.qualityTier || 'high', pointA: attachWorld(c.a), pointB: attachWorld(c.b) })
            : phy._slingAngleGizmo.update({ visible: false });
    }

    camRt.shadowTick++;
    if (camRt.shadowTick % 8 === 0 && GFX?.applyDistanceMicroLodCulling) GFX.applyDistanceMicroLodCulling(scene, camera, 22);
    if (envManager && (camRt.shadowTick % (rp.level === 0 ? 8 : 4) === 0)) {
        if (GFX?.updateTightFocusSunShadows) GFX.updateTightFocusSunShadows(THREE, { envManager, scene, phy, state, aoPass: sceneRenderer?.aoPass });
        else if (phy.cargoPos) envManager.updateShadowFrustum(phy.cargoPos);
        const rainVal = state.weather?.rainMmH ?? phy.liveRainMmH ?? 0;
        const quayKey = `${envManager?.currentPresetId || ''}|${state.sceneId || ''}|${camera?.isOrthographicCamera ? 1 : 0}|${state.groundId || 'flat'}|${state.cargoSoilType || 'concrete'}|${Math.round(rainVal * 10)}|${state.displayOptions?.showRuler ? 1 : 0}`;
        if (phy._lastQuayEnvKey !== quayKey) {
            phy._lastQuayEnvKey = quayKey;
            if (GFX?.syncPortQuayRainWetness) {
                const floorMat = scene?.children?.find?.((n) => n?.isMesh && n.material?.userData?.isPortQuayPbr)?.material;
                if (floorMat) {
                    GFX.syncPortQuayRainWetness(floorMat, rainVal);
                    GFX.syncPortQuayGeologyStyle?.(floorMat, { soilType: state.cargoSoilType || 'concrete', groundId: state.groundId || 'flat', rainMmH: rainVal });
                }
            }
            window._portJobsitePerimeterProps?.syncVisibility?.({ presetId: envManager?.currentPresetId, sceneId: state.sceneId, is2dCad: Boolean(camera?.isOrthographicCamera), groundId: state.groundId || 'flat' });
            window._portLivingEnvironmentRig?.syncVisibility?.({ presetId: envManager?.currentPresetId, sceneId: state.sceneId, is2dCad: Boolean(camera?.isOrthographicCamera), groundId: state.groundId || 'flat' });
            window._portQuayWaterfrontRig?.syncVisibility?.({ presetId: envManager?.currentPresetId, sceneId: state.sceneId, is2dCad: Boolean(camera?.isOrthographicCamera), groundId: state.groundId || 'flat', floorMaterial: window._quayFloorMaterial || null });
            window._techGridFloor?.syncOverlayVisibility?.({
                is2dCad: Boolean(camera?.isOrthographicCamera),
                showRuler: Boolean(state.displayOptions?.showRuler)
            });
        }
    }

    window._portQuayWaterfrontRig?.update?.(simClock?.elapsedTime || (performance.now() * 0.001), { envManager, scene });
    window._portLivingEnvironmentRig?.update?.(simClock?.elapsedTime || (performance.now() * 0.001), { windMps: state.wind?.speedMps ?? 3.5 });
    const fleetGrp = scene?.children?.find?.((c) => c.name === 'SafeLiftTransportFleetGroup') || null;
    if (fleetGrp) fleetGrp.matrixWorldAutoUpdate = Boolean(fleetGrp.visible);
    RIG?.syncRiggingChainCoherence?.({ THREE, state, phy, cargoRootGroup, spreaderRootGroup, hookAssemblyGroup, padEyeMeshes, hwMeshes, jointLinks, sling3DPool, attachWorld });
    if (sceneRenderer) {
        sceneRenderer.render(rawDelta, { state, phy });
    } else {
        renderer.render(scene, camera);
    }

    if (studioModalOpen) {
        studioControls.update();
        studioPreviewGroup.rotation.y += 0.0045;
        studioRenderer.render(studioScene, studioCamera);
    }

    if (camRt.idleGovernor) {
        camRt.idleGovernor.recordPose({ state, phy, camera, controls });
    }
}
