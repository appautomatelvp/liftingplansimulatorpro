/**
 * library/reconstruction_export — 2D→3D, OBJ export, render loop
 * Split from legacy god-file (strangler Phase 2). Shared scope via assemble.
 */
        // --- 2D IMAGE TO 3D CONTOUR & RELIEF RECONSTRUCTION ENGINE ---
        function drawDefaultSampleSilhouetteAndExtrude() {
            return GFX.LibraryModules.drawDefaultSampleSilhouetteAndExtrude({
                setLastUploadedImage: (v) => { lastUploadedImage = v; },
                rebuild3DFromUploadedImage
            });
        }

        function handle2DImageUploadFor3D(e) {
            return GFX.LibraryModules.handle2DImageUploadFor3D(e, {
                setLastUploadedImage: (v) => { lastUploadedImage = v; },
                rebuild3DFromUploadedImage
            });
        }

        function rebuild3DFromUploadedImage(img) {
            return GFX.LibraryModules.rebuild3DFromUploadedImage(img, {
                THREE, applyCADFeatureEdges,
                setPendingCustomGroup: (v) => { pendingCustomGroup = v; },
                showPendingGroupInPreview
            });
        }

        async function runAIVision3DReconstruction() {
            return GFX.LibraryModules.runAIVision3DReconstruction();
        }

        function showPendingGroupInPreview(group, statsText) {
            return GFX.LibraryModules.showPendingGroupInPreview(group, statsText, {
                studioPreviewGroup, addScaleReferenceVisuals, autoFrameStudioCamera
            });
        }

        function savePendingCustom3DToLibrary() {
            return GFX.LibraryModules.savePendingCustom3DToLibrary({
                THREE, state, libraryCatalog, customCargoMeshes, customBeamMeshes, customCraneMeshes, customHwMeshes,
                getPendingCustomGroup: () => pendingCustomGroup,
                getCurrentUploaded3DResult: () => currentUploaded3DResult,
                generateDemoSTLMechanicalPart,
                setActiveLibraryCategory: (v) => { activeLibraryCategory = v; },
                setSelectedLibraryItem: (v) => { selectedLibraryItem = v; },
                saveCustomAssetsToLocalStorage, render3DLibraryGrid, previewLibraryItemIn3D, applyLibraryAssetToSimulation
            });
        }

        function downloadTextFile(filename, text) {
            return GFX.LibraryModules.downloadTextFile(filename, text);
        }

        function exportCurrentActive3DToOBJ() {
            return GFX.LibraryModules.exportCurrentActive3DToOBJ({
                AssemblyEngine: typeof AssemblyEngine !== 'undefined' ? AssemblyEngine : null,
                getAssemblyEngine: () => assemblyEngine,
                setAssemblyEngine: (v) => { assemblyEngine = v; },
                getCurrentStudioMode: () => currentStudioMode,
                getPendingCustomGroup: () => pendingCustomGroup,
                getSelectedLibraryItem: () => selectedLibraryItem,
                studioPreviewGroup, buildAssemblyPartMesh
            });
        }

        function buildAssemblyPartMesh(type, L, W, H, color) {
            return GFX.LibraryModules.buildAssemblyPartMesh(type, L, W, H, color, {
                THREE, customCargoMeshes, buildCargoMesh
            });
        }

        function updateAssembly3DPreview() {
            return GFX.LibraryModules.updateAssembly3DPreview({
                getAssemblyEngine: () => assemblyEngine,
                HullOptimizer: typeof HullOptimizer !== 'undefined' ? HullOptimizer : null,
                studioPreviewGroup, buildAssemblyPartMesh,
                setPendingCustomGroup: (v) => { pendingCustomGroup = v; },
                addScaleReferenceVisuals, autoFrameStudioCamera
            });
        }

        function renderAssemblyPartsUI() {
            return GFX.LibraryModules.renderAssemblyPartsUI({
                getAssemblyEngine: () => assemblyEngine,
                updateAssembly3DPreview
            });
        }

        function saveAssemblyToLibraryAndSim() {
            return GFX.LibraryModules.saveAssemblyToLibraryAndSim({
                THREE, getAssemblyEngine: () => assemblyEngine,
                buildAssemblyPartMesh, customCargoMeshes, libraryCatalog,
                setActiveLibraryCategory: (v) => { activeLibraryCategory = v; },
                setSelectedLibraryItem: (v) => { selectedLibraryItem = v; },
                saveCustomAssetsToLocalStorage, render3DLibraryGrid, applyLibraryAssetToSimulation
            });
        }

        function saveCustomAssetsToLocalStorage() {
            return GFX.LibraryModules.saveCustomAssetsToLocalStorage({ libraryCatalog, LOCAL_STORAGE_CUSTOM_3D_KEY });
        }

        function restoreCustomAssetsFromLocalStorage() {
            return GFX.LibraryModules.restoreCustomAssetsFromLocalStorage({
                LOCAL_STORAGE_CUSTOM_3D_KEY,
                AssemblyEngine: typeof AssemblyEngine !== 'undefined' ? AssemblyEngine : null,
                buildAssemblyPartMesh, customCargoMeshes, libraryCatalog
            });
        }

        function switchStudioMode(mode) {
            return GFX.LibraryModules.switchStudioMode(mode, {
                setCurrentStudioMode: (v) => { currentStudioMode = v; },
                getCurrentUploaded3DResult: () => currentUploaded3DResult,
                getSelectedLibraryItem: () => selectedLibraryItem,
                getActiveLibraryCategory: () => activeLibraryCategory,
                getLastUploadedImage: () => lastUploadedImage,
                showPendingGroupInPreview, previewLibraryItemIn3D,
                drawDefaultSampleSilhouetteAndExtrude, renderAssemblyPartsUI, updateAssembly3DPreview
            });
        }

        function calibratedWeight(type, L, W, H) {
            return GFX.LibraryModules.calibratedWeight(type, L, W, H, { THREE });
        }

        function setDimAndCoG(vals) {
            return GFX.LibraryModules.setDimAndCoG(vals, { state, syncCoGSlidersFromState });
        }

        function onWindowResize() {
            return GFX.LibraryModules.onWindowResize({
                GFX: typeof GFX !== 'undefined' ? GFX : null,
                camera, sceneRenderer, renderer
            });
        }

        function pushReplaySample() {
            return GFX.LibraryModules.pushReplaySample({
                RIG: typeof RIG !== 'undefined' ? RIG : null,
                replay, state, phy, activeCargoVisual
            });
        }

        function stepReplay(dt) {
            return GFX.LibraryModules.stepReplay(dt, {
                THREE, RIG: typeof RIG !== 'undefined' ? RIG : null,
                replay, state, phy, activeCargoVisual
            });
        }

        const camRt = GFX.LibraryModules.createCameraRuntimeState(THREE);
        let prevFollowWorldPos = null;
        let camCinema = null;

        // —— Camera hot-path scratch (zero per-frame alloc) ——
        const _camV1 = camRt.v1;
        const _camV2 = camRt.v2;
        const _camV3 = camRt.v3;
        const _camV4 = camRt.v4;
        const _camRight = camRt.right;
        const _camUp = camRt.up;
        const _camNdc = camRt.ndc;
        const _camFocus = camRt.focus;
        const _camOffset = camRt.offset;
        const _camDesPos = camRt.desPos;
        const _camPan = camRt.pan;
        const _uiNdc = camRt.uiNdc;
        let _uiNdcStamp = -1e9;
        let _uiNdcDirty = true;
        let _uiNdcLayoutKey = '';
        let _camFollowFrame = 0;
        const UI_NDC_TTL_MS = 220;

        function easeInOutCubic(t) {
            return GFX.LibraryModules.easeInOutCubic(t);
        }

        function _camDeps() {
            return {
                THREE, state, phy, camera, controls, camRt,
                cargoComNow: typeof cargoComNow === 'function' ? cargoComNow : null,
                groundSurfaceY: typeof groundSurfaceY === 'function' ? groundSurfaceY : null,
                getDragTarget: () => (typeof dragTarget !== 'undefined' ? dragTarget : null),
                getCameraFollowMarker: () => (typeof cameraFollowMarker !== 'undefined' ? cameraFollowMarker : null),
                getPrevFollowWorldPos: () => prevFollowWorldPos,
                setPrevFollowWorldPos: (v) => { prevFollowWorldPos = v; camRt.prevFollowWorldPos = v; },
                getCamCinema: () => camCinema,
                setCamCinema: (v) => { camCinema = v; camRt.camCinema = v; },
                getCinematicFocusWorld, ensureCameraFollowState, ensureUiPanBias,
                startCinematicUiFrame: typeof startCinematicUiFrame === 'function' ? startCinematicUiFrame : null,
                syncCameraFollowUI: typeof syncCameraFollowUI === 'function' ? syncCameraFollowUI : null,
                getActivityCameraFocusWorld, getCameraFollowTargetWorld, centerCameraOnFollowTarget,
                bakeCameraLockedOffset, seedFlycamFromView, cycleCargoAngleShot,
                applyUiSafePanNow, panVectorToPlaceWorldAtNdc, getUiSafeNdcCenter, invalidateUiSafeNdcCache
            };
        }

        function invalidateUiSafeNdcCache() { return GFX.LibraryModules.invalidateUiSafeNdcCache(camRt); }
        if (typeof window !== 'undefined') {
            window.invalidateUiSafeNdcCache = invalidateUiSafeNdcCache;
            if (typeof window.addEventListener === 'function') {
                window.addEventListener('resize', invalidateUiSafeNdcCache, { passive: true });
            }
        }
        function computeUiSafeNdcCenter() { return GFX.LibraryModules.computeUiSafeNdcCenter(camRt); }
        function getUiSafeNdcCenter(force) { return GFX.LibraryModules.getUiSafeNdcCenter(force, camRt); }
        function applyUiSafePanNow(focusWorld) { return GFX.LibraryModules.applyUiSafePanNow(focusWorld, _camDeps()); }
        function reframeAutoToUiSafeCenter(opts) { return GFX.LibraryModules.reframeAutoToUiSafeCenter(opts, _camDeps()); }
        if (typeof window !== 'undefined') {
            window.getUiSafeNdcCenter = getUiSafeNdcCenter;
            window.reframeAutoToUiSafeCenter = reframeAutoToUiSafeCenter;
            window.applyUiSafePanNow = applyUiSafePanNow;
        }

        function getCinematicFocusWorld(out) { return GFX.LibraryModules.getCinematicFocusWorld(out, _camDeps()); }
        function ensureCameraFollowState() { return GFX.LibraryModules.ensureCameraFollowState(_camDeps()); }
        function bakeCameraLockedOffset() { return GFX.LibraryModules.bakeCameraLockedOffset(_camDeps()); }
        function getHeroCameraOffset() { return GFX.LibraryModules.getHeroCameraOffset(THREE); }
        function computeCinematicHeroPose(opts) { return GFX.LibraryModules.computeCinematicHeroPose(opts, _camDeps()); }
        function frameCinematicHeroShot(opts) { return GFX.LibraryModules.frameCinematicHeroShot(opts, _camDeps()); }
        if (typeof window !== 'undefined') {
            window.frameCinematicHeroShot = frameCinematicHeroShot;
            window.playBootThirdsIntro = frameCinematicHeroShot;
            window.computeCinematicHeroPose = computeCinematicHeroPose;
        }

        function bootstrapCameraFollow() { return GFX.LibraryModules.bootstrapCameraFollow(_camDeps()); }
        if (typeof window !== 'undefined') window.bootstrapCameraFollow = bootstrapCameraFollow;

        function takeManualCameraControl(opts) { return GFX.LibraryModules.takeManualCameraControl(opts, _camDeps()); }
        if (typeof window !== 'undefined') window.takeManualCameraControl = takeManualCameraControl;

        function markCameraViewSettled(opts) { return GFX.LibraryModules.markCameraViewSettled(opts, _camDeps()); }
        if (typeof window !== 'undefined') window.markCameraViewSettled = markCameraViewSettled;

        function cycleCargoAngleShot(opts) { return GFX.LibraryModules.cycleCargoAngleShot(opts, _camDeps()); }
        function bakeCinematicHoldAngle(opts) { return GFX.LibraryModules.bakeCinematicHoldAngle(opts, _camDeps()); }
        function seedFlycamFromView() { return GFX.LibraryModules.seedFlycamFromView(_camDeps()); }
        function setCameraBehavior(behavior, opts) { return GFX.LibraryModules.setCameraBehavior(behavior, opts, _camDeps()); }
        if (typeof window !== 'undefined') {
            window.setCameraBehavior = setCameraBehavior;
            window.bakeCinematicHoldAngle = bakeCinematicHoldAngle;
            window.cycleCargoAngleShot = cycleCargoAngleShot;
        }

        function resolveCameraFocusKind(kind, index) { return GFX.LibraryModules.resolveCameraFocusKind(kind, index, _camDeps()); }
        function getActivityCameraFocusWorld() { return GFX.LibraryModules.getActivityCameraFocusWorld(_camDeps()); }
        function startCinematicFocusSubject(kind, index, opts) { return GFX.LibraryModules.startCinematicFocusSubject(kind, index, opts, _camDeps()); }
        function setCameraFocusOverride(kind, index, holdMs) { return GFX.LibraryModules.setCameraFocusOverride(kind, index, holdMs, _camDeps()); }
        if (typeof window !== 'undefined') {
            window.setCameraFocusOverride = setCameraFocusOverride;
            window.startCinematicFocusSubject = startCinematicFocusSubject;
        }

        function panVectorToPlaceWorldAtNdc(worldPoint, desiredNdc, out) {
            return GFX.LibraryModules.panVectorToPlaceWorldAtNdc(worldPoint, desiredNdc, out, _camDeps());
        }
        function startCinematicUiFrame(opts) { return GFX.LibraryModules.startCinematicUiFrame(opts, _camDeps()); }
        function updateCameraCinema(dt) { return GFX.LibraryModules.updateCameraCinema(dt, _camDeps()); }
        if (typeof window !== 'undefined') window.startCinematicUiFrame = startCinematicUiFrame;

        function getCameraFollowTargetWorld() {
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
            // Default: 'cog' (Trọng tâm CoG)
            if (typeof cargoComNow === 'function') {
                return cargoComNow();
            }
            if (phy && phy.cargoPos && phy.cargoQuat) {
                const cogLocal = new THREE.Vector3(state.cogX || 0, state.cogY || 0, state.cogZ || 0);
                return cogLocal.applyQuaternion(phy.cargoQuat).add(phy.cargoPos);
            }
            return new THREE.Vector3(0, 1.3, 0);
        }

        function centerCameraOnFollowTarget() {
            const worldTarget = (ensureCameraFollowState().mode === 'auto' || ensureCameraFollowState().smart)
                ? getActivityCameraFocusWorld()
                : getCameraFollowTargetWorld();
            if (!worldTarget || !controls || !camera) return;
            const shift = worldTarget.clone().sub(controls.target);
            controls.target.copy(worldTarget);
            camera.position.add(shift);
            prevFollowWorldPos = worldTarget.clone();
        }

        /**
         * Persistent UI-stage bias: cargo stays in free viewport without fighting
         * subject-track every frame (that fight caused hitching).
         * Updated only on reframe / occasionally while menus are open.
         */
        function ensureUiPanBias(cf) {
            if (!cf.uiPanBias) cf.uiPanBias = new THREE.Vector3();
            return cf.uiPanBias;
        }

        function refreshUiPanBias(worldTarget, force) {
            // Continuous chase while drawer slides caused boot chaos — only explicit reframes
            if (!force) return;
            const cf = ensureCameraFollowState();
            const bias = ensureUiPanBias(cf);
            if (!camera || !controls || !worldTarget) return;
            camera.updateMatrixWorld(true);
            _camV2.copy(worldTarget).add(bias);
            const pan = panVectorToPlaceWorldAtNdc(_camV2, getUiSafeNdcCenter(true), _camPan);
            if (pan.lengthSq() < 1e-10) return;
            bias.add(pan);
            const maxBias = 14;
            if (bias.lengthSq() > maxBias * maxBias) bias.setLength(maxBias);
        }

        function updateCameraFollowSystem(dt) {
            const cf = ensureCameraFollowState();
            if (!controls || !camera) return;

            // Manual drag / Giữ: user owns the lens — zero auto motion
            if (cf.userManual || cf.behavior === 'lock' || !cf.enabled) {
                prevFollowWorldPos = null;
                if (cameraFollowMarker) cameraFollowMarker.visible = false;
                return;
            }

            // Don't fight an active cinematic tween
            if (camCinema) {
                if (cameraFollowMarker) cameraFollowMarker.visible = false;
                return;
            }

            const smart = cf.smart || cf.mode === 'auto'
                || cf.behavior === 'cinema'
                || cf.behavior === 'angleCycle'
                || cf.behavior === 'flycam'
                || cf.behavior === 'holdAngle';
            const worldTarget = smart
                ? (getActivityCameraFocusWorld() || getCinematicFocusWorld(_camFocus))
                : (getCameraFollowTargetWorld() || getCinematicFocusWorld(_camFocus));
            if (!worldTarget) return;

            _camFollowFrame++;
            if (cameraFollowMarker) {
                cameraFollowMarker.visible = true;
                cameraFollowMarker.position.copy(worldTarget);
                if ((_camFollowFrame & 3) === 0) {
                    cameraFollowMarker.scale.setScalar(1.0 + Math.sin(performance.now() * 0.007) * 0.12);
                }
            }

            if (cf.orbiting || cf.paused) {
                if (!prevFollowWorldPos) prevFollowWorldPos = new THREE.Vector3();
                prevFollowWorldPos.copy(worldTarget);
                return;
            }

            const dtClamped = Math.min(0.05, Math.max(0, dt || 0.016));
            const hoistActive = Math.abs(phy.hoistSpeed || 0) > 0.025 || !!phy.autoHoistActive;
            const editing = !!(typeof dragTarget !== 'undefined' && dragTarget);
            const bias = ensureUiPanBias(cf);
            // Framed look-at = subject + stable UI bias (bias only changes on explicit reframe)
            _camV2.copy(worldTarget).add(bias);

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
                    _camOffset.copy(cf.angleBlend.fromOffset).normalize().lerp(
                        _camV1.copy(cf.angleBlend.toOffset).normalize(), e
                    ).normalize().multiplyScalar(THREE.MathUtils.lerp(lenA, lenB, e));
                    cf.lockedOffset.copy(_camOffset);
                    if (u >= 1) cf.angleBlend = null;
                }
                if (!prevFollowWorldPos) prevFollowWorldPos = worldTarget.clone();
                // Track live moving worldTarget delta + smooth settle onto target
                const kT = 1 - Math.exp(-8.5 * dtClamped);
                controls.target.lerp(_camV2, kT);
                camera.position.copy(controls.target).add(cf.lockedOffset);
                prevFollowWorldPos.copy(worldTarget);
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
                // Softly approach framing distance — never snap from boot pose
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
                _camOffset.set(
                    Math.sin(yaw) * cosP,
                    Math.sin(pitch),
                    Math.cos(yaw) * cosP
                ).multiplyScalar(dist);

                // Slower follow blend = no boot whip
                const kT = 1 - Math.exp(-(editing ? 3.2 : 1.8) * dtClamped);
                const kP = 1 - Math.exp(-(editing ? 2.4 : 1.4) * dtClamped);
                controls.target.lerp(_camV2, kT);
                _camDesPos.copy(controls.target).add(_camOffset);
                camera.position.lerp(_camDesPos, kP);

                if (!prevFollowWorldPos) prevFollowWorldPos = new THREE.Vector3();
                prevFollowWorldPos.copy(worldTarget);
                return;
            }

            if (!smart) {
                if (!prevFollowWorldPos) {
                    prevFollowWorldPos = worldTarget.clone();
                    return;
                }
                _camV1.copy(worldTarget).sub(prevFollowWorldPos);
                if (_camV1.lengthSq() > 1e-9) {
                    camera.position.add(_camV1);
                    controls.target.add(_camV1);
                    prevFollowWorldPos.copy(worldTarget);
                }
                return;
            }

            // --- Follow: track cargo world displacement cleanly without changing user zoom or angle ---
            if (!prevFollowWorldPos) {
                prevFollowWorldPos = worldTarget.clone();
                return;
            }
            _camV1.copy(worldTarget).sub(prevFollowWorldPos);
            if (_camV1.lengthSq() > 1e-9) {
                controls.target.add(_camV1);
                camera.position.add(_camV1);
                prevFollowWorldPos.copy(worldTarget);
            }
        }

        const SIM_STEP = 1 / 60;
        let simAccumulator = 0;

        function animate() {
            requestAnimationFrame(animate);
            const dt = Math.min(0.05, simClock.getDelta());
            // Adaptive 1080p budget: keep ~60 FPS after beam/cable edits
            if (!state.renderPerf) state.renderPerf = { level: 2, emaMs: 16.7, burstUntil: 0 };
            const rp = state.renderPerf;
            const frameMs = dt * 1000;
            rp.emaMs = rp.emaMs * 0.88 + frameMs * 0.12;
            const nowPerf = (typeof performance !== 'undefined') ? performance.now() : Date.now();
            if (nowPerf < (rp.burstUntil || 0)) {
                rp.level = 0;
            } else if (rp.emaMs > 22) {
                rp.level = 0;
            } else if (rp.emaMs > 17.8) {
                rp.level = 1;
            } else {
                rp.level = 2;
            }

            if (replay.playing) stepReplay(dt);
            else {
                // Fixed 60 Hz physics step driven by real elapsed time (accumulator):
                // sim speed is identical on 30/60/144 Hz displays instead of scaling with FPS.
                // Under FPS pressure, drop to one physics tick per frame to recover smoothness.
                const maxCatchUp = rp.level < 1 ? SIM_STEP : SIM_STEP * 2;
                simAccumulator = Math.min(simAccumulator + dt, maxCatchUp);
                while (simAccumulator >= SIM_STEP) {
                    stepPhysicsEngine();
                    simAccumulator -= SIM_STEP;
                }
                pushReplaySample();
            }
            updateSceneAndTelemetry();
            if (typeof updateWeatherFx === 'function') updateWeatherFx(dt);
            updateCameraCinema(dt);
            // OrbitControls first; cinematic follow overwrites after — avoids fight/jitter
            const cfNow = state.cameraFollow;
            const userDriving = !cfNow || cfNow.userManual || cfNow.behavior === 'lock'
                || !cfNow.enabled || cfNow.orbiting;
            if (controls) {
                controls.enableDamping = !!userDriving;
                controls.update();
            }
            updateCameraFollowSystem(dt);

            // Procedural Audio Engine Update (Winch drive & Falling air whoosh)
            if (typeof simAudio !== 'undefined') {
                const winchSpeed = phy.hoistSpeed || 0;
                const isAuto = !!phy.autoHoistActive;
                const grossT = (phy.massBreakdown && phy.massBreakdown.grossCraneLoadT) ? phy.massBreakdown.grossCraneLoadT : (state.weight + (phy.gearWeight || 0));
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
            if (phy.shakeOff) camera.position.sub(phy.shakeOff);
            if (!phy.shakeOff) phy.shakeOff = new THREE.Vector3();
            else phy.shakeOff.set(0, 0, 0);
            if ((phy.shakeAmp || 0) > 0.004) {
                phy.shakeOff.set((Math.random() - 0.5) * phy.shakeAmp, (Math.random() - 0.5) * phy.shakeAmp * 0.6, (Math.random() - 0.5) * phy.shakeAmp);
                camera.position.add(phy.shakeOff);
                phy.shakeAmp *= 0.86;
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
            // Red force-flow pulses along cables that just went taut under hoist
            if (typeof updateCableForceFlows === 'function') updateCableForceFlows(dt);

            if (!phy._elevationRuler && typeof GFX !== 'undefined' && GFX.createElevationRulerTool && scene && renderer?.domElement) {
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
            if (!phy._slingAngleGizmo && typeof GFX !== 'undefined' && GFX.createSlingAngleGizmo && scene && renderer?.domElement) {
                phy._slingAngleGizmo = GFX.createSlingAngleGizmo({ THREE, scene });
                renderer.domElement.addEventListener('pointermove', (ev) => {
                    const rect = renderer.domElement.getBoundingClientRect();
                    const mx = ((ev.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
                    const my = -((ev.clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1;
                    let best = -1, bestD = 0.08;
                    (phy.cables || []).forEach((c, idx) => {
                        if (!c || c.broken || typeof attachWorld !== 'function') return;
                        const mid = attachWorld(c.a).clone().add(attachWorld(c.b)).multiplyScalar(0.5).project(camera);
                        const d = Math.hypot(mid.x - mx, mid.y - my);
                        if (mid.z <= 1 && d < bestD) { bestD = d; best = idx; }
                    });
                    phy._hoverSlingCableIdx = best;
                });
            }
            if (phy._slingAngleGizmo) {
                const dOpt = state.displayOptions || {};
                const mode = dOpt.showSlingAngleGizmo || 'always';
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

            // Shadow frustum: every ~4 frames is enough at 1080p
            if (!animate._shadowTick) animate._shadowTick = 0;
            animate._shadowTick++;
            if (envManager && phy.cargoPos && (animate._shadowTick % 4 === 0)) {
                envManager.updateShadowFrustum(phy.cargoPos);
            }

            // Photorealistic Post-Processing EffectComposer or Direct Render
            if (sceneRenderer) {
                sceneRenderer.render(dt);
            } else {
                renderer.render(scene, camera);
            }

            const modal = document.getElementById('library-studio-modal');
            if (modal && modal.classList.contains('open') && studioRenderer) {
                studioControls.update();
                studioPreviewGroup.rotation.y += 0.0045;
                studioRenderer.render(studioScene, studioCamera);
            }
        }
